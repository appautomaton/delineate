"""The loop, its tools and its rooms.

Time is a circle of 960 000 samples (12 bars at 144 BPM, 48 kHz; a sixteenth is
exactly 5000 samples). Every process here is circular: notes that ring past the end
are folded onto the start, filters are run to their steady state, and rooms and
echoes are computed as circular convolutions. The seam therefore does not exist
anywhere in the signal, and nothing has to be crossfaded to hide it.
"""
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.ndimage import minimum_filter1d

SR = 48000
STEP = 5000
BEAT = 4 * STEP
BAR = 16 * STEP
BARS = 12
N = BARS * BAR
HERE = Path(__file__).resolve().parent
PATCHES = HERE / "patches"


# ---------------------------------------------------------------- small helpers
def g(db):
    return 10 ** (np.asarray(db, dtype=float) / 20)


def hz(note):
    return 440.0 * 2 ** ((note - 69) / 12)


def at(bar, step=0.0):
    """Sample position of a step (sixteenths, may be fractional) in a bar counted from 1."""
    return int(round((bar - 1) * BAR + step * STEP))


def curve(points, smooth_ms=0.0):
    """A control over the whole loop from (bar, value) points; bar 1.0 is the start, 13.0 the end."""
    b, v = np.array(points, dtype=float).T
    y = np.interp(np.arange(N) / BAR + 1, b, v)
    if smooth_ms:
        k = signal.windows.hann(int(SR * smooth_ms / 1000) | 1)
        y = np.real(np.fft.irfft(np.fft.rfft(y) * np.fft.rfft(np.roll(np.pad(k / k.sum(), (0, N - len(k))), -(len(k) // 2))), N))
    return y


def stereo(x):
    x = np.asarray(x, dtype=float)
    return x if x.ndim == 2 else np.column_stack((x, x))


def mul(x, c):
    return x * (c[:, None] if x.ndim == 2 else c)


def place(buf, x, start, gain=1.0, pan=0.0):
    """Add a sound to the circle; what passes the end comes round to the start."""
    if buf.ndim == 2:
        a = (np.clip(pan, -1, 1) + 1) * np.pi / 4
        x = stereo(x) * np.array([np.cos(a), np.sin(a)]) * np.sqrt(2)
    while len(x):
        start %= N
        n = min(len(x), N - start)
        buf[start : start + n] += gain * x[:n]
        x, start = x[n:], start + n
    return buf


def fold(x):
    out = np.zeros((N,) + x.shape[1:])
    return place(out, x, 0) if x.ndim == 1 else _fold2(out, x)


def _fold2(out, x):
    for i in range(0, len(x), N):
        out[: len(x[i : i + N])] += x[i : i + N]
    return out


# ---------------------------------------------------------------- circular DSP
def _apply(h, x):
    return np.fft.irfft(np.fft.rfft(x, axis=0) * (h[:, None] if x.ndim == 2 else h), N, axis=0)


@lru_cache(64)
def _response(kind, order, lo, hi):
    f = np.fft.rfftfreq(N, 1 / SR)
    wn = [lo, hi] if kind == "bandpass" else (lo or hi)
    return signal.sosfreqz(signal.butter(order, wn, fs=SR, btype=kind, output="sos"), f, fs=SR)[1]


def lp(x, f, order=2):
    return _apply(_response("lowpass", order, None, f), x)


def hp(x, f, order=2):
    return _apply(_response("highpass", order, f, None), x)


def bp(x, lo, hi, order=2):
    return hp(lp(x, hi, order), lo, order)


def shelf(x, f, db, high=True):
    """First-order shelf."""
    w = np.fft.rfftfreq(N, 1 / SR) / f * 1j
    a = g(db)
    return _apply((1 + a * w) / (1 + w) if high else (a + w) / (1 + w), x)


def bell(x, f, db, q=1.0):
    w = np.fft.rfftfreq(N, 1 / SR) / f * 1j
    a = g(db / 2)
    return _apply((1 + w * a / q + w * w) / (1 + w / (a * q) + w * w), x)


def split_low(x, f=120.0):
    """Linkwitz-Riley split: (low, high) that sum flat."""
    low = lp(lp(x, f), f)
    high = hp(hp(x, f), f)
    return low, high


def mono_low(x, f=120.0):
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2
    s = hp(s, f, 4)
    return np.column_stack((m + s, m - s))


def widen(x, amount, above=250.0):
    """Scale the side signal above a frequency."""
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2
    s = s + (amount - 1) * hp(s, above)
    return np.column_stack((m + s, m - s))


def conv(x, ir):
    """Circular convolution with a stereo room; the tail of bar 12 is already in bar 1."""
    x = stereo(x)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * np.fft.rfft(ir, N, axis=0), N, axis=0)


def echo(x, steps, feedback, lo=250.0, hi=2500.0, cross=True, skew=0.0):
    """A dub delay, solved for its steady state. Each pass is filtered again and changes side."""
    f = np.fft.rfftfreq(N, 1 / SR)
    loop = _response("lowpass", 1, None, hi) * _response("highpass", 1, lo, None) * feedback
    dl = np.exp(-2j * np.pi * f * (steps * STEP) / SR)
    dr = np.exp(-2j * np.pi * f * ((steps + skew) * STEP) / SR)
    s = np.fft.rfft(stereo(x), axis=0)
    a, b = s[:, 0], s[:, 1]
    if cross:  # left feeds right feeds left
        l = loop * dl * (a + loop * dr * b) / (1 - loop * loop * dl * dr)
        r = loop * dr * (b + loop * dl * a) / (1 - loop * loop * dl * dr)
    else:
        l, r = loop * dl * a / (1 - loop * dl), loop * dr * b / (1 - loop * dr)
    return np.fft.irfft(np.column_stack((l, r)), N, axis=0) / feedback


def drive(x, amount, bias=0.0, os=4):
    """Soft saturation at 4x rate, unity gain for small signals, circular."""
    pad = 2048
    y = np.concatenate((x[-pad:], x, x[:pad]))
    y = signal.resample_poly(y, os, 1, axis=0)
    y = (np.tanh(y * amount + bias) - np.tanh(bias)) / (amount * (1 - np.tanh(bias) ** 2))
    return signal.resample_poly(y, 1, os, axis=0)[pad : pad + N]


# ---------------------------------------------------------------- rooms
@lru_cache(4)
def room(rt=(1.6, 1.2, 0.5), pre_ms=8.0, bloom_ms=12.0, seconds=None, early=14, spread_ms=60.0, lowcut=150.0, seed=1):
    """A synthetic room: early reflections, then noise whose decay time depends on frequency.

    ``rt`` holds the seconds to -60 dB at 120 Hz, 1 kHz and 8 kHz. ``bloom_ms`` is how
    slowly the diffuse field arrives, which the ear reads as size.
    """
    rng = np.random.default_rng(seed)
    n = int((seconds or max(rt) * 1.05) * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for c in 62.5 * 2.0 ** np.arange(9):
        r = np.interp(np.log2(c), np.log2([120, 1000, 8000]), rt)
        lo, hi = c / 2**0.5, min(c * 2**0.5, SR * 0.48)
        sos = signal.butter(2, [lo, hi], fs=SR, btype="bandpass", output="sos")
        z = signal.sosfilt(sos, rng.standard_normal((n + 4096, 2)), axis=0)[4096:]
        z /= np.sqrt((z**2).mean(0))
        out += z * (np.exp(-6.91 * t / r) * (1 - np.exp(-t / (bloom_ms / 1000))))[:, None] * (c / 1000) ** 0.5
    e = np.zeros((n, 2))
    for k in range(early):
        d = int((2 + spread_ms * ((k + rng.random()) / early) ** 1.3) * SR / 1000)
        a = rng.choice([-1, 1]) * np.exp(-2.2 * k / early)
        p = rng.uniform(0.1, 0.9)
        e[d] += [a * np.cos(p * np.pi / 2), a * np.sin(p * np.pi / 2)]
    e = signal.sosfilt(signal.butter(1, 5200, fs=SR, output="sos"), e, axis=0)
    out = out / np.sqrt((out**2).sum(0)) + 0.55 * e / np.sqrt((e**2).sum(0))
    out = signal.sosfilt(signal.butter(2, lowcut, fs=SR, btype="highpass", output="sos"), out, axis=0)
    fade = int(0.1 * n)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    out = np.concatenate((np.zeros((int(pre_ms * SR / 1000), 2)), out))
    return out / np.sqrt((out**2).sum(0))


# ---------------------------------------------------------------- the kick and what it leaves
def kick(note, sweep=((180, 0.018), (900, 0.0032)), hold=0.05, decay=0.11, length=0.36, push=1.6, bias=0.15,
         click=(900, 4200, 0.0035, 0.10), seed=3, attack=0.0006):
    """One hit. The tail lands on ``note``; ``sweep`` is (Hz above it, time constant) pairs."""
    n = int(length * SR)
    t = np.arange(n) / SR
    f = hz(note) + sum(a * np.exp(-t / tau) for a, tau in sweep)
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.where(t < hold, 1.0, np.exp(-(t - hold) / decay)) * (1 - np.exp(-t / attack))
    e *= 0.5 + 0.5 * np.cos(np.pi * np.clip((t - length + 0.05) / 0.05, 0, 1))
    x = np.sin(ph) * e
    x = (np.tanh(push * x + bias) - np.tanh(bias)) / np.tanh(push)
    lo, hi, d, a = click
    z = np.random.default_rng(seed).standard_normal(n + 2000)
    z = signal.sosfilt(signal.butter(2, [lo, hi], fs=SR, btype="bandpass", output="sos"), z)[2000:]
    x = x + a * z / z.std() * np.exp(-t / d) * (1 - np.exp(-t / 0.00025))
    x = signal.sosfiltfilt(signal.butter(1, 18, fs=SR, btype="highpass", output="sos"), np.pad(x, 4800))[4800:-4800]
    return x / np.abs(x).max()


def rumble(hits, sound, target, level_db=-8.0, gate=(-4, -2, 0, -1), top=100.0, bottom=32.0, push=2.4, bias=0.25,
           depth=30.0, hold_ms=45.0, release_ms=200.0, shape=1.2, seeds=160, gate_ms=40.0, **space):
    """The room under the kick: convolved, darkened, saturated, then opened between the hits.

    A room is noise, and noise has holes. The low end of a straight kick repeats every
    beat, so one beat of kick plus rumble can be solved exactly for each candidate room
    and polarity. The room that refills the beat along ``target`` (percent, dB) is kept.
    """
    tail = np.pad(sound, (0, 2 * BEAT))[:BEAT] + np.pad(sound, (0, 2 * BEAT))[BEAT : 2 * BEAT]
    f = np.fft.rfftfreq(BEAT, 1 / SR)
    dark = (signal.sosfreqz(signal.butter(4, top, fs=SR, output="sos"), f, fs=SR)[1]
            * signal.sosfreqz(signal.butter(2, bottom, fs=SR, btype="highpass", output="sos"), f, fs=SR)[1])
    see = np.abs(signal.sosfreqz(signal.butter(3, [28, 125], fs=SR, btype="bandpass", output="sos"), f, fs=SR)[1]) ** 2
    motion = duck([(0, 1.0)], depth, hold_ms, release_ms, attack_ms=12, shape=shape)
    motion = np.minimum(motion[:BEAT], np.roll(motion, BEAT)[:BEAT]) * gate16(gate, gate_ms)[:BEAT]
    x = np.linspace(0, 100, 80, endpoint=False)
    want = np.interp(x, *np.array(target, dtype=float).T)
    kern = np.fft.rfft(np.roll(np.pad(np.hanning(1200), (0, BEAT - 1200)), -600) / 600)
    best = None
    for seed in range(seeds):
        ir = room(seed=seed, **space).mean(1)
        ring = np.zeros(BEAT)
        for i in range(0, len(ir), BEAT):
            ring[: len(ir[i : i + BEAT])] += ir[i : i + BEAT]
        r = np.fft.irfft(np.fft.rfft(tail) * np.fft.rfft(ring) * dark, BEAT)
        r = np.tanh(r / np.sqrt((r**2).mean()) * 0.22 * push + bias) - np.tanh(bias)
        r = (r - r.mean()) * motion
        r *= g(level_db) * np.sqrt((tail**2).mean() / (r**2).mean())
        for sign in (1, -1):
            low = np.fft.irfft(np.fft.rfft(tail + sign * r) * see, BEAT)
            e = 10 * np.log10(np.maximum(np.fft.irfft(np.fft.rfft(low**2) * kern, BEAT), 1e-12))
            e = e[(x / 100 * BEAT).astype(int)]
            err = np.sqrt(np.mean((e - e.max() - want) ** 2))
            if best is None or err < best[0]:
                best = (err, seed, sign, ir)
    err, seed, sign, ir = best
    dry = train(hits, sound)
    r = np.fft.irfft(np.fft.rfft(dry) * np.fft.rfft(ir, N), N)
    r = lp(r, top, 4)
    r = drive(r / np.sqrt((r[hits[2][0] : hits[2][0] + 2 * BEAT] ** 2).mean()) * 0.22, push, bias)
    r = hp(r, bottom, 2) * gate16(gate, gate_ms) * duck(hits, depth, hold_ms, release_ms, attack_ms=12, shape=shape)
    ref = slice(hits[2][0], hits[2][0] + 4 * BEAT)
    r *= sign * g(level_db) * np.sqrt((dry[ref] ** 2).mean() / (r[ref] ** 2).mean())
    return r, dict(seed=seed, polarity=sign, error_db=round(float(err), 2))


def train(hits, sound):
    """Place ``sound`` (or sound(strength, position)) at every (sample, strength)."""
    out = np.zeros(N)
    for s, v in hits:
        place(out, sound(v, s) if callable(sound) else sound, s, v)
    return out


def duck(hits, depth_db, hold_ms=20.0, release_ms=180.0, attack_ms=2.0, shape=1.6, scale=True):
    """A gain that falls just before each hit and comes back along a designed curve."""
    a, h, r = (int(SR * v / 1000) for v in (attack_ms, hold_ms, release_ms))
    env = np.concatenate((0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a), np.ones(h),
                          (0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)) ** shape))
    out = np.zeros(N)
    for s, v in hits:
        i = (np.arange(len(env)) + s - a) % N
        out[i] = np.maximum(out[i], env * (min(1.0, v) if scale else 1.0))
    return g(-depth_db * out)


def gate16(levels_db, smooth_ms=12.0, bars=None):
    """A sixteenth-note contour; ``levels_db`` repeats from the start of the loop."""
    v = np.array([levels_db[i % len(levels_db)] for i in range(BARS * 16)], dtype=float)
    y = np.repeat(v, STEP)
    k = signal.windows.hann(int(SR * smooth_ms / 1000) | 1)
    y = signal.fftconvolve(np.concatenate((y[-5000:], y, y[:5000])), k / k.sum(), mode="same")[5000:-5000]
    return g(y)


# ---------------------------------------------------------------- struck and shaken things
def modes(freqs, decays, gains, length, noise=(2000, 9000, 0.004, 0.2), seed=0, attack=0.0004):
    """A small struck body: decaying partials and the noise of the contact."""
    rng = np.random.default_rng(seed)
    n = int(length * SR)
    t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * np.exp(-t / d) for f, d, a in zip(freqs, decays, gains))
    lo, hi, d, a = noise
    z = signal.sosfilt(signal.butter(2, [lo, hi], fs=SR, btype="bandpass", output="sos"), rng.standard_normal(n + 1000))[1000:]
    x = x + a * z / z.std() * np.exp(-t / d)
    return x * (1 - np.exp(-t / attack)) * np.minimum(1, (n - np.arange(n)) / 240)


def grain(rng, lo, hi, decay, attack=0.001, density=1.0, length=None):
    """Noise with holes in it: at low density single particles are heard, as sand or cloth."""
    n = int((length or decay * 6) * SR)
    t = np.arange(n) / SR
    z = rng.standard_normal(n + 1000)
    if density < 1:
        z = z * (rng.random(n + 1000) < density) / np.sqrt(density)
    z = signal.sosfilt(signal.butter(2, [lo, hi], fs=SR, btype="bandpass", output="sos"), z)[1000:]
    return z / z.std() * np.exp(-t / decay) * (1 - np.exp(-t / attack)) * np.minimum(1, (n - np.arange(n)) / 480)


# ---------------------------------------------------------------- Surge XT
_loaded = {}


def play(name, notes, **controls):
    """Play notes through a patch and fold the result onto the circle.

    A key that is struck again before its release is over is given to another pass,
    because the first note's end would silence the second.
    """
    passes = []
    for note in sorted(notes):
        for p in passes:
            if all(q[2] != note[2] or q[0] + q[1] + 200 < note[0] for q in p):
                p.append(note)
                break
        else:
            passes.append([note])
    return sum(_play(name, p, **controls) for p in passes)


def _play(name, notes, wheel=None, expression=None, bend=None, tail=4.0, lead=0.0):
    """``notes`` are (sample, length in samples, key, velocity). ``wheel`` and
    ``expression`` are controls over the loop in 0..1, ``bend`` in -1..1; past the end
    of the loop they continue from its start.
    """
    from setloom.surge import load_surge_patch

    synth, _ = load_surge_patch(PATCHES / f"{name}.fxp", sr=SR, bypass_time_fx=False)
    dur = max(N, max(int(a + n) for a, n, _, _ in notes)) / SR + tail
    ev = [(120, bytes([0xB0, 123, 0]))]
    base = int(0.1 * SR)  # settle the controllers before the first note
    for ctl, c in ((1, wheel), (11, expression)):
        if c is not None:
            last = -1
            for i in range(0, int(dur * SR), 256):
                v = int(round(127 * float(np.clip(c[i % N], 0, 1))))
                if v != last:
                    ev.append((base + i if i else 0, bytes([0xB0, ctl, v])))
                    last = v
    if bend is not None:
        last = -1
        for i in range(0, int(dur * SR), 128):
            v = int(np.clip(round((float(bend[i % N]) + 1) * 8191.5), 0, 16383))
            if v != last:
                ev.append((base + i if i else 0, bytes([0xE0, v & 127, v >> 7])))
                last = v
    for s, n, k, v in notes:
        ev.append((base + int(s), bytes([0x90, int(k), int(np.clip(round(v), 1, 127))])))
        ev.append((base + int(s + n), bytes([0x80, int(k), 0])))
    ev.sort(key=lambda e: (e[0], (e[1][0] & 0xF0) != 0xB0, (e[1][0] & 0xF0) != 0x80))
    x = synth([(m, s / SR) for s, m in ev], duration=dur + base / SR, sample_rate=SR, buffer_size=64, reset=True).T
    x = np.asarray(x[base + LATENCY :], dtype=float)
    assert np.isfinite(x).all()
    return fold(x)


LATENCY = 0  # samples, measured with a single click-like note after a reset


def balance(parts, faders):
    """Bring every part to its fader. A fader is an RMS level in dBFS over the bars the part is
    judged in: ``level`` or ``(level, first bar, last bar)``; the default is every bar with a kick.
    The rumble was built against the kick and follows its fader."""
    out = {}
    for name, x in parts.items():
        f = faders[name]
        if f is None:  # already set against the kick
            continue
        db, a, b = f if isinstance(f, tuple) else (f, None, None)
        out[name] = stereo(level(x, a, b)) * g(db)
    if "rumble" in parts:
        gain = np.sqrt((out["kick"] ** 2).mean() / (stereo(parts["kick"]) ** 2).mean())
        out["rumble"] = stereo(parts["rumble"]) * gain
    return {n: out[n] for n in parts}


def level(x, a=None, b=None):
    """The part scaled to unit RMS, so that sends into a shared room are comparable."""
    ref = np.concatenate((x[: 8 * BAR], x[9 * BAR :])) if a is None else x[(a - 1) * BAR : b * BAR]
    return x / np.sqrt((stereo(ref) ** 2).mean() + 1e-20)


# ---------------------------------------------------------------- master
def master(x, gain_db, ceiling=-1.4, clip=0.5):
    """Low end to mono, a soft clip for the kick's crest, then a look-ahead limiter at 4x."""
    x = mono_low(hp(x, 24, 2)) * g(gain_db)
    pad = SR
    y = np.concatenate((x[-pad:], x, x[:pad]))
    y = signal.resample_poly(y, 4, 1, axis=0)
    c = g(ceiling)
    if clip:  # above the knee the curve bends to the ceiling; below it nothing is touched
        knee = c * (1 - clip)
        a = np.abs(y)
        over = a > knee
        y = np.where(over, np.sign(y) * (knee + (c * 1.12 - knee) * np.tanh((a - knee) / (c * 1.12 - knee))), y)
    peak = np.abs(y).max(1)
    look = int(0.0025 * SR * 4)
    need = np.minimum(1, c / np.maximum(peak, 1e-9))
    need = minimum_filter1d(need, 2 * look + 1)
    rel = np.exp(-1 / (0.05 * SR * 4))
    red = -np.log(need)
    red = _release(red, rel)
    k = signal.windows.hann(2 * look + 1)
    gain = np.exp(-signal.fftconvolve(red, k / k.sum(), mode="same"))
    y = signal.resample_poly(y * gain[:, None], 1, 4, axis=0)[pad : pad + N]
    return y, float(20 * np.log10(gain[4 * pad : -4 * pad].min())), float(-20 * np.log10(np.exp(-red[4 * pad:-4 * pad].mean())))


def _release(red, rel):
    from numba import njit

    @njit(cache=False)
    def run(a, r):
        s = 0.0
        out = np.empty_like(a)
        for i in range(len(a)):
            s = max(a[i], s * r)
            out[i] = s
        return out

    return run(red, rel)
