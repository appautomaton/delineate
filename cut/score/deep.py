"""Deep. An eleven-step figure under water, and a floor that turns out not to be the floor.

G sharp, no third: G#, D#, F#, A#. The figure takes 11 sixteenths against the kick's 16.
The loop has 11 bars with a kick, 176 sixteenths, which is 16 whole turns: started at bar
10 and run through the seam, it lands on a different place in every bar and closes exactly
where the kick leaves. In bar 10 the ground drops from G#1 to E1 and the same four notes
become the third, the seventh, the ninth and the sharp eleventh of something much larger.
"""
import numpy as np

import kit as k
from kit import BAR, BEAT, N, STEP, at, curve, duck, g, mul

GS, E = 32, 28  # kick and ground
RETURN = at(10)

#        step: key, velocity, length in steps
FIGURE = {0: (56, 112, 1.5), 2: (56, 46, 0.7), 3: (51, 98, 1.4), 5: (54, 66, 0.9), 6: (56, 104, 1.6),
          8: (58, 78, 1.0), 9: (51, 94, 1.3), 10: (54, 40, 0.6)}


def kicks():
    out = []
    for bar in range(1, 13):
        if bar != 9:
            for b in range(4):
                out.append((at(bar, 4 * b), (1.0, 0.95, 0.98, 0.94)[b]))
    return out


def figure():
    rng = np.random.default_rng(11)
    notes = []
    for i in range(176 + 11):  # sixteen turns, and one more that nothing answers
        if i % 11 not in FIGURE:
            continue
        key, vel, length = FIGURE[i % 11]
        turn = i // 11
        sway = 4.0 * np.sin(2 * np.pi * i / 176 * 3) + (5.0 if vel < 60 else 0.0) + rng.normal(0, 1.2)
        v = vel + 9 * np.sin(2 * np.pi * (i / 44 + 0.2)) + rng.normal(0, 3)
        if i >= 176:
            v *= 0.80 - 0.035 * (i - 176)
        notes.append((RETURN + i * STEP + sway * k.SR / 1000, length * STEP, key, v))
    return [(s % N, n, key, v) for s, n, key, v in notes]


def render():
    hits = kicks()
    low = [(s, v) for s, v in hits if s >= RETURN]
    first = [(s, v) for s, v in hits if s < RETURN]
    p = {}

    # -- the low end: one soft strike and the room it leaves behind
    shape = dict(sweep=((120, 0.020), (520, 0.0045)), hold=0.055, decay=0.085, length=0.33, push=1.35, click=(700, 2600, 0.004, 0.05))
    high = k.kick(GS, **shape)
    deep = k.kick(E, **{**shape, "decay": 0.105, "sweep": ((130, 0.022), (560, 0.0048))})
    p["kick"] = k.train(first, high) + k.train(low, deep)
    space = dict(rt=(1.1, 0.5, 0.2), pre_ms=0, bloom_ms=70, early=4, lowcut=28, seconds=1.2)
    want = [(0, 0), (25, -2), (45, -8), (60, -7), (80, -7), (94, -9), (100, -14)]
    a, _ = k.rumble(first, high, want, level_db=-7.5, **space)
    b, _ = k.rumble(low, deep, want, level_db=-9.5, **space)
    p["rumble"] = a + b
    ground = k.play("Ground", [(RETURN, 2.9 * BAR, E, 110)])
    p["ground"] = mul(ground, duck(hits, 26, hold_ms=60, release_ms=230, attack_ms=12) * curve([(1, 0), (9.99, 0), (10, 1), (12.6, 1), (13, 0)]))

    # -- the figure
    wheel = curve([(1, 0.30), (4, 0.42), (6, 0.52), (9, 0.66), (9.02, 0.42), (9.8, 0.12), (9.98, 0.12), (10, 0.80), (11.5, 0.84), (12.6, 0.50), (13, 0.30)])
    body = curve([(1, 0.10), (5, 0.35), (9, 0.60), (9.8, 0.2), (10, 0.9), (12, 0.8), (13, 0.10)])
    eel = k.play("Eel", figure(), wheel=wheel, expression=body)
    eel = mul(eel, duck(hits, 4, hold_ms=15, release_ms=120, attack_ms=6))
    drift = np.sin(2 * np.pi * np.arange(N) / N * 7) * 0.30  # it leans to one side and back, seven times a loop
    eel = np.column_stack((eel[:, 0] * (1 - drift), eel[:, 1] * (1 + drift)))
    p["figure"] = k.bell(k.bell(eel, 210, -2.5, 1.2), 720, 4.0, 0.7)
    send = curve([(1, 0.35), (9, 0.75), (9.6, 0.9), (10, 1.0), (12.3, 0.9), (13, 0.35)])
    d = k.echo(mul(eel, send), 3, 0.62, lo=420, hi=1900, skew=0.06) + 0.7 * k.echo(mul(eel, send), 5, 0.45, lo=520, hi=2600, skew=-0.05)
    p["echo"] = mul(d, duck(hits, 5, hold_ms=20, release_ms=200, attack_ms=8))

    # -- the hulls: beating that slows down in bar 9 until nothing moves
    still = [(9 + 0.62 * q, 0.92 * (1 - q) ** 1.4) for q in np.linspace(0, 1, 12)]
    gap = curve([(1, 0.34), (5, 0.48), (8.6, 0.80)] + still + [(9.99, 0.0), (10.0, 0.85), (12, 0.7), (13, 0.34)], smooth_ms=20)
    dark = curve([(1, 0.10), (5, 0.24), (8.5, 0.36), (9, 0.46), (9.62, 0.34), (9.95, 0.22), (10, 0.60), (11, 0.66), (12.4, 0.40), (13, 0.10)])
    long = [(at(12, 6), 4.0 * BAR), (at(4, 4), 4.4 * BAR), (at(8, 4), 1.30 * BAR), (at(10) - 1200, 2.6 * BAR)]
    h = np.zeros((N, 2))
    for key, vel, pan, w in ((44, 96, -0.55, 1.0), (51, 86, 0.62, 1.27)):
        x = k.play("Hull", [(q, n, key, vel) for q, n in long], wheel=np.minimum(1, gap * w), expression=dark)
        k.place(h, x.mean(1), 0, pan=pan)
    # A small loudspeaker cannot play E1, so the new ground is also said where it can be heard.
    for key, vel, pan, w in ((40, 100, 0.0, 0.8), (52, 104, -0.15, 0.6), (59, 84, 0.35, 0.7)):
        x = k.play("Hull", [(RETURN, 2.55 * BAR, key, vel)], wheel=np.minimum(1, gap * w), expression=np.minimum(1, dark * 1.15))
        k.place(h, x.mean(1) * 1.25, 0, pan=pan)
    p["hulls"] = mul(h, duck(hits, 9, hold_ms=30, release_ms=260, attack_ms=15))

    # -- the ceiling of bar 10
    chord = [(56, 80), (59, 70), (63, 84), (66, 60), (70, 66)]
    v = k.play("Vault", [(RETURN, 2.2 * BAR, key, vel) for key, vel in chord], expression=curve([(1, 0.1), (9.9, 0.2), (10, 0.75), (11, 0.6), (12, 0.35), (13, 0.1)]))
    p["vault"] = mul(k.hp(v, 220), duck(hits, 10, hold_ms=20, release_ms=280, attack_ms=12))

    # -- percussion: silt, a wooden tick with a cycle of three, a breath on the off-beat
    rng = np.random.default_rng(4)
    silt, wood, breath = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
    for i in range(192):
        bar = 1 + i / 16
        if 9 <= bar < 10:
            continue
        big = bar >= 10
        a = (0.30, 0.55, 0.85, 0.62)[i % 4] * (1 + 0.25 * np.sin(2 * np.pi * i / 24)) * rng.uniform(0.8, 1.15)
        z = k.grain(rng, 5200, 10500, 0.016 + 0.012 * rng.random() + 0.01 * big, density=0.35)
        k.place(silt, z, int(i * STEP + rng.normal(60, 50)), 0.10 * a, 0.35 * np.sin(i * 2.4))
        if i % 3 == 0 and i % 24 not in (0, 9):
            z = k.modes([466, 1286, 2516], [0.020, 0.008, 0.004], [0.8, 0.9, 0.4], 0.09, noise=(1500, 6000, 0.003, 0.20), seed=i)
            k.place(wood, z, int(i * STEP + 180 + rng.normal(0, 40)), 0.10 * rng.uniform(0.6, 1.1), 0.5 * np.sin(i * 0.7))
        if i % 4 == 2:
            z = k.grain(rng, 2600, 8200, 0.045 + 0.05 * big, attack=0.012, density=0.6)
            k.place(breath, z, i * STEP, 0.05 * (1.9 if big else 0.55 + 0.05 * bar), -0.2)
    p["silt"], p["wood"], p["breath"] = silt, wood, breath

    # -- rooms. A chamber for the first eight bars; in bar 10 its walls are gone.
    sends = {"figure": 0, "echo": -3, "wood": -14, "breath": -15, "silt": -22, "hulls": -6}
    dry = sum(k.stereo(k.level(p[n])) * g(v) for n, v in sends.items())
    near = k.room(rt=(1.2, 1.6, 0.7), pre_ms=9, bloom_ms=15, lowcut=270, seed=21)
    far = k.room(rt=(6.5, 6.0, 2.0), pre_ms=52, bloom_ms=110, early=8, spread_ms=140, lowcut=180, seed=22)
    p["chamber"] = k.widen(mul(k.lp(k.conv(dry, near), 5200), duck(hits, 5, release_ms=160, attack_ms=10)), 2.0)
    open_ = curve([(1, 0.0), (8, 0.06), (9, 0.10), (9.6, 0.16), (9.99, 0.05), (10, 1.0), (12, 0.8), (12.8, 0.05), (13, 0.0)])
    boom = k.level(k.bp(p["kick"], 150, 900))[:, None] * g(-2)
    p["hall"] = mul(k.conv(mul(dry + k.level(p["vault"], 10, 12) * g(-3) + boom, open_), far), duck(hits, 7, hold_ms=10, release_ms=250, attack_ms=12))
    # The figure and its room come closer over eight bars, a decibel and a half in all.
    near_ = g(curve([(1, -1.5), (9, 0), (9.01, 0), (10, 0.0), (12.2, 0), (13, -1.5)]))
    for n in ("figure", "echo", "chamber", "hulls"):
        p[n] = mul(k.stereo(p[n]), near_)
    return p


# RMS level in dBFS over the bars where the part is judged; the kick alone is about -10.
FADERS = {"kick": -10, "rumble": None, "ground": (-14, 10, 12), "figure": -22, "echo": -26, "hulls": (-24, 1, 8), "vault": (-23, 10, 12),
          "silt": -38, "wood": -38, "breath": (-31, 10, 12), "chamber": -26, "hall": (-20, 10, 12)}
GAIN = -1.2
