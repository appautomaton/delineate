// Two strands of beads hung from two brass pegs, a tassel at the foot of the longer. Each bead is a weight on a cord:
// lift one and the rest follow, let go and they fall, knock on the wall and on one another, and come to rest. Every
// stone is solid, its bands and flecks worked out where the light meets it, so no two beads are alike.
import { load } from "../gl.js?316b76f7";
import { Solid, clamp, dice } from "../shape.js?316b76f7";
const STONES = ["lapis", "coral", "pearl", "carnelian", "malachite", "turquoise", "gold", "bone", "agate", "chevron"];
const MATTER = {
    place: `
layout(location=3) in vec4 iAt; layout(location=4) in vec4 iAlong; layout(location=5) in vec4 iKind;
uniform vec4 uTie, uSway; uniform float uHall;
give vec3 vO; give vec4 vKind;
void place(out vec3 p, out vec3 n) {
  if (aSkin.z > 1.5) { p = aAt + vec3(0, uHall, 0); n = aNormal; vO = aAt; vKind = vec4(18. + aSkin.z, 0., 0., 0.); return; } // the pegs, and the ends of the cords
  if (aSkin.z > .5) {                                             // the tassel: threads that lag behind the bead they hang from
    vec3 q = aAt; float t = clamp(-aAt.y / 1.25, 0., 1.);
    q.xz *= 1. + .10 * t * (1. - uSway.w) ; vec3 s = uSway.xyz * pow(t, 1.5);
    p = uTie.xyz + q + s; p.y += dot(s, s) * .28; p.z = max(p.z, .012 + .02 * aSkin.w); n = aNormal; vO = aAt; vKind = vec4(29. + aSkin.z, aSkin.w, 0., 0.); return;
  }
  // A bead: a circle turned about its cord, drawn out or squared off by iKind.z.
  vec3 y = iAlong.xyz, x = normalize(cross(y, vec3(.02, .05, 1.))), z = cross(x, y);
  float turn = aSkin.x * 6.28318 + iKind.w, phi = clamp(aSkin.y, .004, .996) * 3.14159, e = iKind.z;
  float s = sin(phi), r = iAt.w * pow(s, e), h = -iAlong.w * cos(phi);
  vec2 slope = normalize(vec2(iAlong.w * s, iAt.w * e * pow(s, e - 1.) * -cos(phi)));
  vec3 out_ = x * cos(turn) + z * sin(turn);
  p = iAt.xyz + out_ * r + y * h; n = normalize(out_ * slope.x + y * slope.y);
  vO = vec3(cos(turn) * r, h, sin(turn) * r); vKind = vec4(iKind.xy, aSkin.y, iAt.w);
}`,
    skin: `
in vec3 vO; in vec4 vKind;
Skin skin() {
  float kind = floor(vKind.x + .5), seed = vKind.y, r = vKind.w; vec3 q = vO / max(r, .01) + seed * 17.3;
  Skin s = plain(vec3(.5)); s.rough = .24; s.coat = .55; vec3 v = toReader(); float face_ = max(dot(s.n, v), 0.);
  if (kind > 20.5 && kind < 21.5) { s.body = hex(0x8C2A1E); s.rough = .8; s.coat = 0.; return s; }
  if (kind > 19.5 && kind < 20.5) { s.body = hex(0xF0C26A); s.metal = .85; s.rough = .24; s.coat = 0.; return s; }
  if (kind > 20.5) {                                              // silk: the shine runs across the threads
    float shade = hash(vec2(seed * 91., 3.)); s.body = mix(hex(0xB5241C), hex(0xE4553A), shade) * mix(.55, 1.05, smoothstep(0., -.5, vO.y));
    if (vO.y > -.17) { s.body = hex(0xD9A441); s.metal = .8; s.rough = .4; s.n = bump(s.n, .006 * sin(vO.y * 260.)); s.coat = 0.; return s; }
    vec3 along = normalize(vec3(0, 1, 0)), l = normalize(vec3(uLight[0].xy, 1.)); float a = dot(along, normalize(l + v));
    s.glow = s.body * .55 * pow(max(1. - a * a, 0.), 24.) * keyColour() * (.4 + .6 * shade) * mix(1., .4, uNight); s.rough = .7; s.coat = 0.; s.thin = .3; s.sheen = .25; return s;
  }
  if (kind < .5) {                                                // lapis: night blue, a white cloud, sparks of gold
    float m = fbm(q * 1.7), w = smoothstep(.58, .74, fbm(q * 1.1 + 5.));
    s.body = mix(hex(0x14246E), hex(0x2B55C4), smoothstep(.3, .7, m)); s.body = mix(s.body, hex(0x9FB2D8), w * .55);
    float fleck = smoothstep(.80, .86, noise3(q * 9.)) * smoothstep(.45, .6, fbm(q * 2.3 + 9.)); s.body = mix(s.body, hex(0xF0C566), fleck); s.metal = fleck; s.coat = .8;
  } else if (kind < 1.5) {                                        // coral: grown in fine ribs
    float rib = noise(vec2(atan(q.z, q.x) * 9., q.y * 1.4)), spot = smoothstep(.66, .78, noise3(q * 3.1));
    s.body = mix(hex(0xC9331C), hex(0xF0644A), .35 * rib + .5 * fbm(q * 1.3)); s.body = mix(s.body, hex(0xF6A088), spot * .22); s.thin = .22; s.coat = .7; s.n = bump(s.n, .003 * rib * r * 6.);
  } else if (kind < 2.5) {                                        // pearl: rose where it faces, green where it turns away
    float o = fbm(q * .8) * .35; s.body = mix(hex(0xB3A298), hex(0xFFF6EA), pow(face_, 1.2)); vec3 sheen = mix(vec3(.62, .96, .84), vec3(1., .80, .87), smoothstep(.25, .85, face_ + o - .15));
    s.body *= mix(vec3(1.), sheen, .6); s.metal = .42; s.rough = .27; s.coat = 1.; s.thin = .2; s.sheen = .6; s.n = bump(s.n, .0014 * noise3(q * 2.2));
  } else if (kind < 3.5) {                                        // carnelian: the light goes in and comes out red
    float b = fbm(q * vec3(1.1, 1.9, 1.1)); s.body = mix(hex(0x9E2A0C), hex(0xE9772A), smoothstep(.25, .75, b)); s.thin = 1.3; s.coat = 1.; s.rough = .12;
    vec3 l = normalize(vec3(uLight[0].xy, 1.)); s.glow = s.body * s.body * pow(max(dot(refract(-v, s.n, .65), -l) , 0.), 2.) * keyColour() * mix(1.1, .55, uNight);
  } else if (kind < 4.5) {                                        // malachite: rings about a centre that is not the bead's
    float d = length(q - (seed * 17.3 + vec3(.9, .3, .5))) + .22 * fbm(q * 1.6); float band = .5 + .5 * sin(d * 21.) ; float fine = .5 + .5 * sin(d * 63. + 1.);
    s.body = mix(hex(0x0B4B39), hex(0x4DB488), band * .75 + fine * .2); s.coat = .9;
  } else if (kind < 5.5) {                                        // turquoise: a web of rust in it
    float a = abs(fbm(q * 1.55) - .5), b = abs(fbm(q * 2.1 + 4.) - .48); float web = 1. - smoothstep(.006, .032, min(a, b * 1.3));
    s.body = mix(hex(0x2A9C9A), hex(0x6CCFC0), fbm(q * 1.2 + 2.)); s.body = mix(s.body, hex(0x4A2E1C), web * .85); s.rough = .4; s.coat = .4; s.n = bump(s.n, -.003 * web);
  } else if (kind < 6.5) {                                        // gold: cast, with a row of grains about it
    float a = atan(vO.z, vO.x) / 6.28318, n = 12.; float g = length(vec2((fract(a * n) - .5) * 6.28318 / n, vO.y / r)); float grain = smoothstep(.22, .12, g);
    s.body = hex(0xF6C76C); s.metal = .80; s.rough = .27; s.coat = 0.; s.n = bump(s.n, r * .10 * grain + .0015 * noise3(q * 14.)); s.deep = mix(.7, 1., smoothstep(.0, .3, abs(g - .24) * 3.));
  } else if (kind < 7.5) {                                        // bone: cut with rings and dots, and the cuts inked
    float a = atan(vO.z, vO.x) / 6.28318, h = vO.y / r; vec2 c = vec2((fract(a * 5.) - .5) * 6.28318 / 5., h); float d = length(c);
    float cut = smoothstep(.05, .025, abs(d - .28)) + smoothstep(.08, .055, d) + smoothstep(.045, .02, abs(abs(h) - .62));
    s.body = mix(hex(0xE6D3AE), hex(0xF4E8CC), noise(vec2(a * 60., h * 2.))); s.body = mix(s.body, hex(0x2E1D16), min(cut, 1.) * .9); s.rough = .45; s.coat = .35; s.thin = .15; s.n = bump(s.n, -.005 * min(cut, 1.));
  } else if (kind < 8.5) {                                        // agate: layers laid down one on another
    float d = q.y - seed * 17.3 + .35 * fbm(q * .9); float b = fract(d * 1.5); vec3 c = mix(hex(0x2A1712), hex(0x7B3A1E), smoothstep(.2, .9, b));
    s.body = mix(c, hex(0xEADCC6), smoothstep(.40, .44, b) * smoothstep(.62, .58, b)); s.body = mix(s.body, hex(0xEADCC6), smoothstep(.05, .02, abs(b - .76)) * .8); s.coat = 1.; s.thin = .25;
  } else {                                                        // drawn glass: a star of blue, white and red
    float a = atan(vO.z, vO.x) / 6.28318, h = abs(vO.y / r); float zig = abs(fract(a * 6.) - .5) * 2.; float k = h * 1.15 + zig * .42;
    s.body = hex(0x203E9A); s.body = mix(s.body, hex(0xF2EADA), smoothstep(.62, .66, k)); s.body = mix(s.body, hex(0xC93824), smoothstep(.78, .82, k)); s.body = mix(s.body, hex(0xF2EADA), smoothstep(.96, 1., k));
    s.body = mix(s.body, hex(0x5FA6C8), smoothstep(.62, .60, k) * smoothstep(.5, .2, abs(fract(a * 24.) - .5)) * .5); s.coat = 1.; s.thin = .2;
  }
  // The hole, and the cord in it.
  float end = min(vKind.z, 1. - vKind.z); float hole = smoothstep(.075, .05, end * (r / .17));
  s.body *= 1. - .85 * hole; s.coat *= 1. - hole; s.deep *= 1. - .5 * smoothstep(.16, .06, end); s.metal *= 1. - hole;
  return s;
}`,
};
// Half of each strand, from the peg down to the middle; the other half is its mirror, but no stone is the same twice.
const LONG = "g p g c g t g a g l g x g c g m g b g r g".split(" ");
const SHORT = "s p s p s p s c s p s p s p s t s p s p s p s l s p s p s".split(" ");
const KINDS = {
    g: ["gold", 0.105, 0.062, 0.75], p: ["pearl", 0.17, 0.16, 1], c: ["coral", 0.185, 0.2, 0.72], l: ["lapis", 0.215, 0.215, 1], t: ["turquoise", 0.225, 0.19, 0.82],
    k: ["carnelian", 0.18, 0.26, 1.18], b: ["bone", 0.19, 0.27, 0.6], a: ["agate", 0.2, 0.31, 0.95], m: ["malachite", 0.225, 0.225, 1], x: ["chevron", 0.215, 0.27, 0.62],
    r: ["carnelian", 0.205, 0.205, 1], s: ["gold", 0.062, 0.05, 0.9],
};
const SMALL = 0.56; // the inner strand's stones, to the outer's
function beads(half, middle, scale, seed) {
    const roll = dice(seed);
    const side = (list) => list.map((k) => {
        const [stone, r, h, e] = KINDS[k], s = (k === "s" ? 1 : scale) * (0.94 + roll() * 0.12);
        return { stone, r: r * s, h: h * s * (0.97 + roll() * 0.06), e, seed: roll(), turn: roll() * 6.28 };
    });
    return [...side(half), middle, ...side(half.toReversed())];
}
const GRAVITY = 34, SUB = 1 / 480;
// A pair of pegs to each strand, the shorter one inside the longer, so neither hides the other.
const PEGS = [[[-0.74, 0, 0.3], [0.74, 0, 0.3]], [[-0.34, 0.1, 0.3], [0.34, 0.1, 0.3]]];
class Strand {
    #kit;
    #fine;
    #rough;
    #tassel;
    #bundle;
    #ropes;
    #each;
    #total;
    #calm;
    #room = { w: 2.3, h: 7.8, d: 1.3 };
    #top = 7.1;
    #sway = [0, 0, 0];
    #swing = [0, 0, 0];
    #held = null;
    #quiet = 0;
    #moving = false;
    #last = null;
    constructor(gl, kit, calm) {
        this.#kit = kit;
        this.#calm = calm;
        const middle = (stone, r, h, e) => ({ stone, r, h, e, seed: 0.37, turn: 0.4 });
        const ropes = [beads(LONG, middle("turquoise", 0.33, 0.3, 0.86), 1, 7), beads(SHORT, middle("carnelian", 0.17, 0.2, 1.05), SMALL, 23)];
        let first = 0;
        this.#ropes = ropes.map((list, k) => {
            const rope = { beads: list, x: new Float32Array(list.length * 3), was: new Float32Array(list.length * 3), first };
            first += list.length;
            this.#hang(rope, k);
            return rope;
        });
        this.#total = first;
        this.#each = new Float32Array(first * 12);
        const ball = (round, high) => new Solid().sheet(round, high, (u, v) => {
            const a = u * Math.PI * 2, p = v * Math.PI;
            return [Math.cos(a) * Math.sin(p), -Math.cos(p), Math.sin(a) * Math.sin(p)];
        }).mesh();
        const each = [4, 4, 4];
        const fine = ball(36, 24), rough = ball(12, 8);
        this.#fine = load(gl, fine.vertices, fine.indices, each);
        this.#rough = load(gl, rough.vertices, rough.indices, each);
        // The tassel: a bound head and a skirt of threads.
        const roll = dice(5), threads = new Solid();
        threads.lathe([[0.03, 0.05], [0.085, 0.03], [0.1, -0.03], [0.092, -0.1], [0.07, -0.15], [0.082, -0.18]], 20, { part: 1, spare: 0.5 });
        const bundle = new Solid().lathe([[0.03, 0.05], [0.095, 0.02], [0.095, -0.1], [0.08, -0.18], [0.12, -0.5], [0.14, -0.9], [0.15, -1.28]], 14, { part: 1, spare: 0.5 });
        for (let k = 0; k < 230; k++) {
            const a = roll() * 6.283, r0 = Math.sqrt(roll()) * 0.075, r1 = r0 * (1.6 + roll() * 0.6), long = 1.12 + roll() * 0.1, bend = (roll() - 0.5) * 0.06;
            const line = Array.from({ length: 6 }, (_, j) => {
                const t = j / 5, r = r0 + (r1 - r0) * Math.sqrt(t);
                return [Math.cos(a) * r + bend * t * t, -0.14 - t * long, Math.sin(a) * r];
            });
            threads.tube(line, (t) => 0.0085 * (1 - 0.55 * t * t), 4, { part: 1, spare: roll() });
        }
        // Brass pegs with round heads, and the cord tied to each.
        for (const [x, y] of PEGS.flat())
            for (const tassel of [threads, bundle]) {
                const peg = [[0.12, 0], [0.12, 0.02], [0.1, 0.035], [0.05, 0.045], [0.044, 0.1], [0.042, 0.42], [0.05, 0.46], [0.08, 0.48], [0.098, 0.52], [0.09, 0.565], [0.055, 0.6], [0, 0.61]];
                tassel.sheet(24, 33, (u, v) => {
                    const k = Math.min(10, Math.floor(v * 11)), f = v * 11 - k, r = peg[k][0] + (peg[k + 1][0] - peg[k][0]) * f, a = -u * Math.PI * 2;
                    return [x + Math.cos(a) * r * 0.86, y + 0.055 + Math.sin(a) * r * 0.86, peg[k][1] + (peg[k + 1][1] - peg[k][1]) * f];
                }, { part: 2 });
                tassel.tube(Array.from({ length: 15 }, (_, k) => [x + Math.cos((k / 14) * 6.283) * 0.056, y + 0.055 + Math.sin((k / 14) * 6.283) * 0.056, 0.29 + k * 0.002]), () => 0.016, 8, { part: 3 });
                tassel.tube([[x, y, 0.3], [x, y - 0.1, 0.3]], () => 0.014, 8, { part: 3 });
            }
        const t = threads.mesh(), b = bundle.mesh();
        this.#tassel = load(gl, t.vertices, t.indices);
        this.#bundle = load(gl, b.vertices, b.indices); // what the lights see of it
    }
    /** A first guess at how a strand hangs, near enough that it settles at once. */
    #hang({ beads, x, was }, which) {
        const n = beads.length, long = beads.reduce((sum, b) => sum + b.h * 2 + 0.012, 0);
        const [left, right] = PEGS[which], wide = right[0] - left[0], deep = (long - wide * 1.28) / 2;
        let along = 0;
        for (let k = 0; k < n; k++) {
            along += beads[k].h + 0.006;
            const s = along / long, side = s < 0.5 ? -1 : 1, t = Math.min(s, 1 - s) * 2;
            const down = Math.min(1, t * 1.06) * deep, turn = clamp((t - 0.86) / 0.14);
            x[k * 3] = side * (wide / 2) * Math.cos(turn * Math.PI / 2) * (1 - 0.1 * t);
            x[k * 3 + 1] = left[1] - down - Math.sin(turn * Math.PI / 2) * 0.16;
            x[k * 3 + 2] = beads[k].r + 0.02;
            along += beads[k].h + 0.006;
        }
        was.set(x);
    }
    fit(room) {
        this.#room = room;
        this.#top = room.h - 0.6;
    }
    /** Lets everything come to rest before it is first seen. */
    settle(seconds) {
        for (let t = 0; t < seconds; t += SUB)
            this.#sub(3.2);
        for (const { x, was } of this.#ropes)
            was.set(x);
        this.#sway = [0, 0, 0];
        this.#swing = [0, 0, 0];
    }
    #sub(drag) {
        let fastest = 0;
        const keep = Math.exp(-drag * SUB), fall = GRAVITY * SUB * SUB;
        for (const { beads, x, was } of this.#ropes) {
            for (let k = 0; k < beads.length; k++) {
                const i = k * 3;
                for (let c = 0; c < 3; c++) {
                    const v = (x[i + c] - was[i + c]) * keep;
                    was[i + c] = x[i + c];
                    x[i + c] += v - (c === 1 ? fall : 0);
                    fastest = Math.max(fastest, Math.abs(v));
                }
            }
        }
        if (this.#held) {
            const { rope, k, to } = this.#held, i = k * 3;
            for (let c = 0; c < 3; c++)
                rope.x[i + c] += clamp((to[c] - rope.x[i + c]) * 0.09, -0.02, 0.02);
        }
        for (let round = 0; round < 3; round++) {
            for (const [which, { beads, x }] of this.#ropes.entries()) {
                const n = beads.length, [left, right] = PEGS[which];
                const pull = (i, px, py, pz, rest) => {
                    const dx = x[i] - px, dy = x[i + 1] - py, dz = x[i + 2] - pz, d = Math.hypot(dx, dy, dz) || 1e-6, by = (d - rest) / d;
                    x[i] -= dx * by;
                    x[i + 1] -= dy * by;
                    x[i + 2] -= dz * by;
                };
                pull(0, ...left, beads[0].h + 0.05);
                pull((n - 1) * 3, ...right, beads[n - 1].h + 0.05);
                for (let k = 0; k < n - 1; k++) {
                    const i = k * 3, j = i + 3, rest = beads[k].h + beads[k + 1].h + 0.012;
                    const dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
                    // The heavier bead gives less.
                    const a = beads[k].r ** 2, b = beads[k + 1].r ** 2, by = (d - rest) / d / (a + b);
                    x[i] += dx * by * b;
                    x[i + 1] += dy * by * b;
                    x[i + 2] += dz * by * b;
                    x[j] -= dx * by * a;
                    x[j + 1] -= dy * by * a;
                    x[j + 2] -= dz * by * a;
                }
            }
        }
        // They cannot pass through one another, nor through the wall.
        const [long, short] = this.#ropes, edge = this.#room.w / 2;
        for (let a = 0; a < short.beads.length; a++) {
            const i = a * 3, ra = short.beads[a].r;
            for (let b = 0; b < long.beads.length; b++) {
                const j = b * 3, dy = long.x[j + 1] - short.x[i + 1], reach = ra + long.beads[b].r;
                if (dy > reach || dy < -reach)
                    continue;
                const dx = long.x[j] - short.x[i], dz = long.x[j + 2] - short.x[i + 2], d = Math.hypot(dx, dy, dz);
                if (d >= reach || d < 1e-6)
                    continue;
                const by = ((reach - d) / d) * 0.5;
                short.x[i] -= dx * by * 1.5;
                short.x[i + 1] -= dy * by * 1.5;
                short.x[i + 2] -= dz * by * 1.5;
                long.x[j] += dx * by * 0.5;
                long.x[j + 1] += dy * by * 0.5;
                long.x[j + 2] += dz * by * 0.5;
            }
        }
        for (const { beads, x, was } of this.#ropes) {
            for (let k = 0; k < beads.length; k++) {
                const i = k * 3, r = beads[k].r;
                if (x[i + 2] < r) {
                    x[i + 2] = r;
                    was[i + 2] = r + (was[i + 2] - r) * -0.25;
                    for (const c of [0, 1])
                        was[i + c] += (x[i + c] - was[i + c]) * 0.012;
                }
                if (Math.abs(x[i]) > edge - r)
                    x[i] = Math.sign(x[i]) * (edge - r);
                if (x[i + 1] < r - this.#top)
                    x[i + 1] = r - this.#top;
            }
        }
        return fastest / SUB;
    }
    step(dt) {
        if (!this.#moving)
            return false;
        const long = this.#ropes[0], mid = ((long.beads.length - 1) / 2) * 3;
        const before = [long.x[mid], long.x[mid + 1], long.x[mid + 2]];
        let fastest = 0;
        for (let left = Math.min(dt, 0.04); left > 1e-5; left -= SUB)
            fastest = Math.max(fastest, this.#sub(this.#calm ? 5 : 0.85));
        // The tassel is dragged after its bead, and swings.
        for (let c = 0; c < 3; c++) {
            this.#swing[c] += (-(long.x[mid + c] - before[c]) * 13 - this.#sway[c] * 120 * dt - this.#swing[c] * 5 * dt);
            this.#sway[c] = clamp(this.#sway[c] + this.#swing[c] * dt, -0.6, 0.6);
        }
        const quiet = !this.#held && fastest < 0.05 && Math.hypot(...this.#swing) < 0.05;
        this.#quiet = quiet ? this.#quiet + dt : 0;
        if (this.#quiet > 0.35) {
            this.#moving = false;
            for (const { x, was } of this.#ropes)
                was.set(x);
            this.#swing = [0, 0, 0];
        }
        return true;
    }
    #near(aim, within) {
        let best = null;
        for (const rope of this.#ropes)
            for (let k = 0; k < rope.beads.length; k++) {
                const i = k * 3, p = aim.at(rope.x[i + 2]);
                const d = Math.hypot(p[0] - rope.x[i], p[1] - this.#top - rope.x[i + 1]) - rope.beads[k].r;
                if (d < within && (!best || d < best.d))
                    best = { rope, k, d };
            }
        return best;
    }
    pass(aim) {
        if (!aim) {
            this.#last = null;
            return;
        }
        const now = aim.at(0.3), last = this.#last;
        this.#last = now;
        if (!last || this.#held || this.#calm)
            return;
        const by = [clamp(now[0] - last[0], -0.3, 0.3), clamp(now[1] - last[1], -0.3, 0.3), 0];
        if (Math.hypot(...by) < 0.004)
            return;
        for (const { beads, was, x } of this.#ropes)
            for (let k = 0; k < beads.length; k++) {
                const i = k * 3, d = Math.hypot(now[0] - x[i], now[1] - this.#top - x[i + 1]);
                const near = Math.max(0, 1 - d / 0.42);
                if (!near)
                    continue;
                was[i] -= by[0] * near * 0.03;
                was[i + 1] -= by[1] * near * 0.012;
                was[i + 2] -= Math.hypot(...by) * near * 0.012;
                this.#wake();
            }
    }
    #wake() {
        this.#moving = true;
        this.#quiet = 0;
    }
    press(aim) {
        const found = this.#near(aim, 0.6);
        if (!found)
            return;
        this.#held = { rope: found.rope, k: found.k, to: [0, 0, 0] };
        this.drag(aim);
    }
    drag(aim) {
        if (!this.#held)
            return;
        const p = aim.at(0.72);
        this.#held.to = [p[0], Math.min(p[1] - this.#top, 0.2), 0.72];
        this.#wake();
    }
    release(tapped) {
        if (tapped && this.#held) {
            const { rope, k } = this.#held;
            for (let j = Math.max(0, k - 3); j <= Math.min(rope.beads.length - 1, k + 3); j++) {
                rope.was[j * 3] -= 0.012;
                rope.was[j * 3 + 2] -= 0.02;
            }
        }
        this.#held = null;
        this.#wake();
    }
    act() {
        this.nudge(1, 0);
    }
    nudge(x, y) {
        for (const { beads, was } of this.#ropes)
            for (let k = 0; k < beads.length; k++) {
                const far = Math.sin((k / (beads.length - 1)) * Math.PI) ** 2;
                was[k * 3] -= x * far * 0.011;
                was[k * 3 + 1] -= y * far * 0.008;
                was[k * 3 + 2] -= far * 0.009;
            }
        this.#wake();
    }
    draw(pass) {
        const { gl } = pass, at = pass.use(this.#kit), each = this.#each;
        const long = this.#ropes[0], mid = (long.beads.length - 1) / 2;
        if (!pass.dark || this.#fresh !== pass) {
            let o = 0;
            for (const { beads, x } of this.#ropes)
                for (let k = 0; k < beads.length; k++, o += 12) {
                    const i = k * 3, b = beads[k], a = Math.max(0, k - 1) * 3, z = Math.min(beads.length - 1, k + 1) * 3;
                    const dx = x[z] - x[a], dy = x[z + 1] - x[a + 1], dz = x[z + 2] - x[a + 2], l = Math.hypot(dx, dy, dz) || 1;
                    each.set([x[i], x[i + 1] + this.#top, x[i + 2], b.r, dx / l, dy / l, dz / l, b.h, STONES.indexOf(b.stone), b.seed, b.e, b.turn], o);
                }
            const mesh = pass.dark ? this.#rough : this.#fine;
            gl.bindBuffer(gl.ARRAY_BUFFER, mesh.instances);
            gl.bufferData(gl.ARRAY_BUFFER, each, gl.DYNAMIC_DRAW);
            this.#fresh = pass;
        }
        gl.uniform4f(at.uTie, long.x[mid * 3], long.x[mid * 3 + 1] + this.#top - long.beads[mid].r - 0.06, long.x[mid * 3 + 2], 0);
        gl.uniform4f(at.uSway, ...this.#sway, 0);
        gl.uniform1f(at.uHall, this.#top);
        pass.draw(pass.dark ? this.#rough : this.#fine, this.#total);
        pass.draw(pass.dark ? this.#bundle : this.#tassel);
    }
    #fresh = null;
}
export const strand = {
    slug: "strand",
    name: "Strand",
    verb: "Lift it",
    says: "Two strands of stone, pearl and gold beads hung from brass pegs, with a red silk tassel. Lift a bead and let it fall.",
    room: [2.1, 7.7, 1.3],
    lining: { paper: "#27407F", ink: "#4B69AE", print: "stars", across: 0.72 },
    matters: [MATTER],
    make(studio, [kit], _, calm) {
        const made = new Strand(studio.gl, kit, calm);
        made.settle(1.2);
        return made;
    },
};
