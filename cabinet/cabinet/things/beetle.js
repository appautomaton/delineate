// A jewel beetle. Its green is not a pigment but the light itself, sorted by thin layers in the shell, so it slides to
// blue as the shell turns away, and the copper bands slide to green. Touched, it opens its cases, lets out its wings,
// and folds them away again.
import { load, texture } from "../gl.js?316b76f7";
import { Solid, clamp, mix, smooth } from "../shape.js?316b76f7";
import { LOW, REACH, SPAN, TALL, front, hind } from "../wing.js?316b76f7";
// Parts, by the number in aSkin.z.
const CASE = 1, BODY = 2, SHIELD = 3, HEAD = 4, EYE = 5, LEG = 6, WING = 7, FEELER = 8, PIN = 9;
const PLACE = `
uniform vec4 uPose; uniform vec3 uSeat; uniform vec2 uOpen;      // turned, pitched, rolled and its scale; where; how open its cases and its wings are
give vec3 vO; give float vSide;
void place(out vec3 p, out vec3 n) {
  p = aAt; n = aNormal; vO = aAt; vSide = aSkin.w;
  float part = aSkin.z, side = sign(aSkin.w);
  if (part == ${CASE}.) {                                         // a wing case, on its hinge at the shoulder
    vec3 hinge = vec3(side * .20, .50, .20); float o = uOpen.x;
    mat3 t = about(normalize(vec3(.10, side * -.26, side)), o * 2.60); mat3 lift = about(vec3(1, 0, 0), -o * .34);
    p = hinge + t * (lift * (p - hinge)); n = t * (lift * n);
  } else if (part == ${WING}.) {                                  // a wing, swept back along the body until it is let out
    vec3 hinge = vec3(side * .24, .42, .17); float o = uOpen.y; vec3 q = p; q.x *= side;
    // Folded, its outer third lies back over the rest.
    float fold = (1. - o) * 2.9, crease = .92 - q.y * .10; if (q.x > crease) { float d = q.x - crease; q.x = crease + d * cos(fold); q.z += d * sin(fold) * .22; }
    q.y *= mix(.42, 1.12, o); q.z += .02 * sin(q.x * 5.) * o;
    float a = mix(-1.44, -.30, smoothstep(0., 1., o)); mat3 t = about(vec3(0, 0, 1), a); q = t * q; vec3 m = t * vec3(0, 0, 1);
    q.z += .20 * o * clamp(q.x, 0., 1.5) - .05; q.x *= side; p = hinge + q; n = normalize(m + vec3(-.18 * side * o, 0., 0.));
  } else if (part == ${PIN}.) { }
  if (part != ${PIN}.) {
    float cy = cos(uPose.x), sy = sin(uPose.x), cp = cos(uPose.y), sp = sin(uPose.y), cr = cos(uPose.z), sr = sin(uPose.z);
    mat3 yaw = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy), pitch = mat3(1, 0, 0, 0, cp, sp, 0, -sp, cp), roll = mat3(cr, sr, 0, -sr, cr, 0, 0, 0, 1);
    mat3 all = roll * yaw * pitch; p = all * p; n = all * n;
  }
  p = p * uPose.w + uSeat;
}`;
const SHELL = `
in vec3 vO; in float vSide; uniform float uRoomScale;
// The colour a stack of thin layers sends back, by the wavelength it is tuned to and the slant it is seen at.
vec3 layers(float nm, float c) {
  nm *= sqrt(1. - (1. - c * c) / 4.6);
  vec3 band = exp(-pow((vec3(614., 545., 466.) - nm) / vec3(56., 50., 60.), vec3(2.)));
  return band * vec3(.95, .74, .80) + vec3(.010, .016, .022);
}`;
const MATTER = {
    place: PLACE,
    skin: `${SHELL}
Skin skin() {
  float part = floor(vSkin.z + .5), u = vSkin.x, w = vSkin.y; Skin s = plain(vec3(.1)); vec3 v = toReader();
  float px = length(fwidth(vO.xy)) + 1e-5;
  if (part == ${CASE}. || part == ${SHIELD}. || part == ${HEAD}. || part == ${BODY}. || part == ${LEG}.) {
    float nm = 552., height = 0., deep = 1., groove = 0.; vec2 pits = vO.xy * vec2(46., 40.);
    // On a case they are laid out along its curve, so that they keep their shape down its side.
    if (part == ${CASE}.) pits.x = 46. * vSide * u * .66 * mix(1., .62, smoothstep(.5, 1., w));
    float pit = 0.;
    { vec2 g = pits; g.x += floor(g.y) * .5; vec2 id = floor(g); vec2 c = fract(g) - .5 + (vec2(hash(id), hash(id + 7.)) - .5) * .5; pit = smoothstep(.34, .08, length(c)) * smoothstep(.62, .22, px * 46.); }
    if (part == ${CASE}.) {
      // Four long ribs to a case and a raised edge along the seam: how steep their sides are is worked out, not measured
      // from pixel to pixel.
      float fine = smoothstep(.9, .3, px * 20.), inner = smoothstep(.99, .93, u), near = 9.;
      for (int k = 0; k < 5; k++) {
        float at = k == 0 ? .012 : .19 * float(k) - .01, by = k == 0 ? .022 : .026, x = (u - at) / by, run = smoothstep(0., .12, w) * smoothstep(1.02, .86 - .05 * float(k), w); near = min(near, abs(x) + (1. - run) * 3.);
        groove += -2. * x / by * exp(-x * x) * (k == 0 ? .008 : .0125) * run;
      }
      groove *= -fine * inner; height = -.0045 * pit * smoothstep(1.0, 2.0, near) * inner; deep = mix(1., .80, exp(-pow(near - 1.9, 2.) * 1.6) * fine * inner);
      // Two bands of copper down each case, soft at the edges.
      float band = smoothstep(.20, .07, abs(u - .50 + .10 * w * w)) * smoothstep(1.02, .84, w) * smoothstep(-.02, .10, w);
      nm = mix(537., 611., band) - 16. * smoothstep(.8, 1., u) + 10. * (noise(vO.xy * vec2(9., 5.)) - .5) - 14. * smoothstep(.1, .0, u);
    } else if (part == ${SHIELD}.) {
      float side = abs(u - .5) * 2.; nm = mix(540., 606., smoothstep(.36, .74, side) * smoothstep(1.02, .9, side)) + 12. * (noise(vO.xy * 11.) - .5);
      height = -.0055 * pit; deep = mix(1., .8, pit * .6) * mix(.72, 1., smoothstep(.0, .10, abs(u - .5)));
    } else if (part == ${BODY}.) {                                // under the cases: copper and violet, in rings
      float ring = fract(w * 7.); nm = mix(584., 612., smoothstep(.1, .8, ring)) - 26. * w; height = -.02 * smoothstep(.10, .0, min(ring, 1. - ring)); deep = mix(.55, 1., smoothstep(.0, .16, min(ring, 1. - ring)));
    } else if (part == ${HEAD}.) { height = -.004 * pit; nm = 544.; }
    else { nm = 556.; }
    if (groove != 0.) s.n = tipped(s.n, u, groove * uRoomScale);
    s.n = bump(s.n, height * uRoomScale);
    float c = clamp(dot(s.n, v), 0., 1.); vec3 tint = layers(nm, c);
    s.body = tint * mix(1., .55, float(part == ${LEG}.)); s.metal = .88; s.rough = .27 + .08 * pit; s.coat = .7; s.deep = deep; s.sheen = 0.;
    // The inside of a case is not a mirror: plain brown horn.
    if (part == ${CASE}. && vSide * vSide > 2.) { s.body = hex(0x3B2416); s.metal = 0.; s.rough = .5; s.coat = .3; }
    return s;
  }
  if (part == ${EYE}.) {
    vec2 g = vec2(u * 60., w * 34.); g.x += floor(g.y) * .5; float cell = smoothstep(.5, .3, length(fract(g) - .5));
    s.body = mix(hex(0x1A0E0A), hex(0x5C2A14), pow(max(dot(s.n, v), 0.), 3.)); s.rough = .2; s.coat = 1.; s.n = bump(s.n, .0014 * cell * smoothstep(.9, .3, px * 90.)); return s;
  }
  if (part == ${PIN}.) { s.body = hex(0xD8D2C4); s.metal = 1.; s.rough = .16; return s; }
  s.body = hex(0x17120F); s.rough = .35; s.coat = .6; return s;
}`,
};
// The wings are glass-thin and drawn last, over the rest.
const GAUZE = {
    place: PLACE,
    skin: `${SHELL}
#define GAUZE
float gauze;
uniform sampler2D uWing;
Skin skin() {
  vec2 q = vec2(abs(vO.x), vO.y); Skin s = plain(vec3(0)); vec3 v = toReader();
  vec3 drawn = texture(uWing, vec2(q.x / ${SPAN.toFixed(3)}, 1. - (q.y - (${LOW.toFixed(3)})) / ${TALL.toFixed(3)})).rgb; float vein = smoothstep(.15, .7, drawn.r);
  float c = abs(dot(s.n, v)), thick = drawn.g + .5 * noise(q * vec2(3., 6.)) + .15 * noise(q * vec2(30., 12.)) + q.x * .35;
  vec3 film = .5 + .5 * cos(6.283 * (vec3(0., .33, .67) + 1.3 * c + 1.7 * thick));
  s.body = mix(hex(0xC79A55), hex(0x2A150B), vein); s.rough = .22; s.thin = .5; s.n = bump(s.n, .014 * vein + .010 * noise(q * vec2(24., 9.)));
  s.glow = film * mix(.24, .10, uNight) * (1. - vein);
  float rim = smoothstep(.0, .03, vSkin.y) * smoothstep(1., .97, vSkin.y);
  gauze = mix(mix(.34, .66, pow(1. - c, 2.)) + .16 * (1. - q.x / 1.5), .96, max(vein, (1. - rim) * .4));
  return s;
}`,
};
const lens = (c, r, u, v) => {
    const a = u * Math.PI * 2, p = v * Math.PI;
    return [c[0] + r[0] * Math.cos(a) * Math.sin(p), c[1] - r[1] * Math.cos(p), c[2] + r[2] * Math.sin(a) * Math.sin(p)];
};
const swell = (v, at, by) => Math.exp(-(((v - at) / by) ** 2));
const LENGTH = 2.04, SHOULDER = 0.56;
/** Half the width of a case from shoulder to tip: square at the shoulder, a little drawn in behind it, then full, then
    run out to a point with a few fine teeth, as this family's are. */
const wide = (v) => {
    const side = 0.462 + 0.034 * swell(v, 0.07, 0.07) + 0.03 * swell(v, 0.52, 0.26), t = clamp((v - 0.4) / 0.6);
    const teeth = 0.007 * smooth(0.84, 0.9, v) * (1 - smooth(0.985, 1, v)) * Math.abs((((v * 34) % 1) + 1) % 1 - 0.5) * 2;
    return side * Math.pow(1 - Math.pow(t, 2.15), 0.86) * Math.pow(smooth(-0.09, 0.05, v), 0.6) + 0.012 * (1 - v) + teeth;
};
const high = (v) => (0.3 + 0.075 * smooth(0, 0.28, v) - 0.05 * smooth(0.45, 0.8, v)) * Math.pow(1 - Math.pow(v, 4.2) * 0.82, 0.7) * Math.sqrt(1 - Math.pow(v, 9) * 0.99) * Math.pow(smooth(-0.14, 0.06, v), 0.5);
function body() {
    const s = new Solid();
    for (const side of [-1, 1]) {
        const shell = (inner) => (u, v) => {
            const a = u * Math.PI * (0.53 - inner * 0.05), k = 1 - inner * 0.05;
            // The knob of the shoulder, and the thin rim along the outer edge.
            const knob = 0.032 * swell(u, 0.66, 0.15) * swell(v, 0.075, 0.055), rim = smooth(0.9, 1, u) * 0.014 * (1 - inner) * (1 - smooth(0.9, 1, v));
            return [
                side * (0.004 + Math.pow(Math.sin(a), 0.86) * wide(v) * k + rim + knob * 0.5),
                SHOULDER - v * LENGTH - 0.03 * Math.sin(a) * (1 - v) * (1 - v),
                Math.pow(Math.max(0, Math.cos(a)), 0.8) * high(v) * k + knob + 0.03 - inner * 0.012,
            ];
        };
        s.sheet(40, 76, shell(0), { part: CASE, spare: side, flip: side > 0 });
        s.sheet(14, 30, shell(1), { part: CASE, spare: side * 2, flip: side < 0 });
    }
    // The small shield between the shoulders.
    s.sheet(16, 12, (u, v) => {
        const a = u * Math.PI * 2, p = v * Math.PI, r = Math.sin(p);
        return [Math.cos(a) * r * 0.052 * (1 + 0.35 * Math.sin(a)), 0.545 + Math.sin(a) * r * 0.05, 0.33 + Math.cos(Math.PI - p) * 0.03];
    }, { part: SHIELD });
    // What the cases cover.
    s.sheet(40, 44, (u, v) => {
        const a = (u - 0.5) * Math.PI * 1.9, r = Math.pow(Math.sin(Math.PI * clamp(v * 0.93 + 0.07)), 0.42), ring = 1 + 0.02 * Math.cos(v * 7 * Math.PI * 2);
        return [Math.sin(a) * 0.43 * r * ring, 0.5 - v * 1.86, Math.cos(a) * 0.235 * r * ring - 0.02];
    }, { part: BODY });
    // The waist, which joins the shield to the rest and shows only as the dark of the seam.
    s.sheet(36, 18, (u, v) => lens([0, 0.6, 0.02], [0.45, 0.17, 0.245], u, v), { part: HEAD });
    // The shield behind the head. Its sides bow and draw in to the front; its hind edge runs in a double curve, with a
    // lobe that lies between the shoulders; and it is sunk along the middle and in a dimple to either side.
    s.sheet(64, 34, (u, v) => {
        const l = (u - 0.5) * 2, a = l * Math.PI * 0.555, across = Math.sin(a), up = Math.pow(Math.max(0, Math.cos(a)), 0.78);
        const w = (0.472 - 0.15 * Math.pow(v, 1.7) + 0.026 * Math.sin(Math.PI * Math.pow(v, 0.8))) * Math.pow(1 - smooth(0.93, 1.03, v) * 0.9, 0.7);
        const h = (0.35 - 0.055 * v) * Math.pow(smooth(-0.1, 0.09, v), 0.45) * (1 - 0.72 * Math.pow(smooth(0.8, 1.02, v), 1.6));
        const sunk = 0.026 * swell(across, 0, 0.075) * Math.sin(Math.PI * clamp(v * 1.05)) + 0.036 * swell(Math.abs(across), 0.56, 0.15) * swell(v, 0.36, 0.2);
        const back = (0.066 * swell(across, 0, 0.24) - 0.006 * swell(Math.abs(across), 0.52, 0.2) + 0.03 * swell(Math.abs(across), 1, 0.16)) * (1 - v) ** 2;
        return [across * w * (1 + 0.02 * smooth(0.86, 1, Math.abs(l))), 0.572 + v * 0.43 - back + 0.035 * across * across * v, up * h - sunk * up + 0.032];
    }, { part: SHIELD, flip: true });
    // The head, sunk into it: a brow with a cleft, a lip, and jaws.
    s.sheet(36, 24, (u, v) => {
        const p = lens([0, 1.015, 0.115], [0.235, 0.165, 0.185], u, v), brow = smooth(1.03, 1.15, p[1]);
        return [p[0] * (1 - 0.16 * brow), p[1] - 0.045 * swell(p[0], 0, 0.06) * brow, p[2] - 0.05 * swell(p[0], 0, 0.045) * smooth(0.15, 0.24, p[2]) + 0.012 * swell(Math.abs(p[0]), 0.1, 0.05) * brow];
    }, { part: HEAD });
    s.sheet(20, 12, (u, v) => lens([0, 1.165, 0.06], [0.105, 0.045, 0.06], u, v), { part: HEAD });
    for (const side of [-1, 1]) {
        s.tube([[side * 0.075, 1.18, 0.045], [side * 0.082, 1.225, 0.04], [side * 0.05, 1.255, 0.035], [side * 0.012, 1.262, 0.03]], (t) => 0.026 * (1 - 0.8 * t), 8, { part: FEELER });
        // Eyes like beans, set along the sides of the head and leaning in toward the front.
        s.sheet(30, 24, (u, v) => {
            const p = lens([0, 0, 0], [0.078, 0.152, 0.118], u, v), bend = p[1] * p[1] * 1.5, c = Math.cos(0.2 * side), k = Math.sin(0.2 * side), x = p[0] - side * bend * 0.5;
            return [side * 0.226 + x * c - p[1] * k, 1.01 + x * k + p[1] * c, 0.135 + p[2]];
        }, { part: EYE });
        // Feelers: a club at the root, then a row of small triangles like a saw.
        const line = Array.from({ length: 56 }, (_, k) => {
            const t = k / 55;
            return [side * (0.105 + 0.54 * t + 0.1 * Math.sin(t * 2.6)), 1.125 + 0.47 * t - 0.34 * t * t, 0.13 + 0.12 * Math.sin(t * 3) - 0.1 * t];
        });
        s.tube(line, (t) => {
            const k = t * 11, f = k % 1;
            return k < 1 ? 0.017 + 0.011 * Math.sin(Math.PI * f) : k < 3 ? 0.012 + 0.006 * f : (0.009 + 0.026 * Math.pow(f, 1.4) * (1 - smooth(0.86, 1, f))) * (1 - 0.32 * t);
        }, 8, { part: FEELER });
        // Three legs a side: a thigh like a spindle, a shin that bows and carries thorns, five small heart-shaped joints,
        // and two claws.
        const legs = [
            [[0.25, 0.77, 0.0], [0.57, 1.0, 0.14], [0.83, 1.27, 0.0], [0.94, 1.6, -0.15]],
            [[0.34, 0.25, 0.0], [0.72, 0.31, 0.16], [1.04, 0.13, 0.0], [1.31, -0.06, -0.15]],
            [[0.34, -0.13, 0.0], [0.7, -0.35, 0.15], [0.93, -0.83, 0.0], [1.05, -1.22, -0.15]],
        ];
        for (const joints of legs) {
            const [hip, knee, ankle, toe] = joints.map(([x, y, z]) => [x * side, y, z]);
            const along = (p, q, n, bow = 0) => {
                const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
                return Array.from({ length: n + 1 }, (_, k) => {
                    const t = k / n, o = bow * Math.sin(Math.PI * t);
                    return [mix(p[0], q[0], t) - (dy / l) * o * side, mix(p[1], q[1], t) + (dx / l) * o * side, mix(p[2], q[2], t) + o * 0.3];
                });
            };
            s.tube(along(hip, knee, 14), (t) => (0.026 + 0.047 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t * 0.96 + 0.02), 0.82)), 1.15)) * Math.sqrt(clamp((1 - t) * 16 + 0.06)), 14, { part: LEG });
            const shin = along(knee, ankle, 14, 0.035);
            s.tube(shin, (t) => (0.016 + 0.012 * t + 0.012 * swell(t, 0.03, 0.06)) * Math.sqrt(clamp(Math.min(t * 12 + 0.2, (1 - t) * 14 + 0.05))), 12, { part: LEG });
            for (let k = 4; k < 14; k += 1.6) {
                const p = shin[Math.round(k)], q = shin[Math.min(14, Math.round(k) + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
                s.tube([p, [p[0] + (dx / l) * 0.03 + (dy / l) * 0.034 * side, p[1] + (dy / l) * 0.03 - (dx / l) * 0.034 * side, p[2] - 0.012]], (t) => 0.0075 * (1 - 0.86 * t), 5, { part: FEELER });
            }
            const foot = along(ankle, toe, 5, 0.02);
            for (let k = 0; k < 5; k++) {
                const p = foot[k], q = foot[k + 1], fat = 0.029 - k * 0.0026;
                s.tube(along(p, q, 8), (t) => (k === 4 ? 0.01 + 0.007 * t : (0.008 + fat * Math.pow(t, 1.3)) * Math.sqrt(clamp((1 - t) * 7 + 0.03))), 10, { part: LEG });
            }
            const dx = toe[0] - foot[4][0], dy = toe[1] - foot[4][1], l = Math.hypot(dx, dy);
            for (const c of [-1, 1]) {
                const at = (f, o, z) => [toe[0] + (dx / l) * f + (dy / l) * o * c, toe[1] + (dy / l) * f - (dx / l) * o * c, toe[2] + z];
                s.tube([toe, at(0.028, 0.03, 0.014), at(0.056, 0.042, 0.004), at(0.078, 0.036, -0.03)], (t) => 0.0125 * (1 - 0.82 * t), 7, { part: FEELER });
            }
        }
    }
    return s;
}
function wings() {
    const s = new Solid();
    for (const side of [-1, 1]) {
        s.sheet(48, 14, (u, v) => {
            const x = u * REACH;
            return [side * x, mix(hind(x), front(x), v), 0];
        }, { part: WING, spare: side });
    }
    return s;
}
class Beetle {
    #kits;
    #body;
    #wings;
    #veins;
    #calm;
    #room = { w: 3.3, h: 4, d: 1.25 };
    #want = 0;
    #cases = 0;
    #casesV = 0;
    #out = 0;
    #outV = 0;
    #turn = { x: 0, y: 0, toX: 0, toY: 0 };
    #hold = null;
    constructor(gl, kits, prints, calm) {
        this.#kits = kits;
        this.#calm = calm;
        this.#veins = texture(gl, prints.wing, gl.CLAMP_TO_EDGE);
        const b = body().mesh(), w = wings().mesh();
        this.#body = load(gl, b.vertices, b.indices);
        this.#wings = load(gl, w.vertices, w.indices);
    }
    fit(room) {
        this.#room = room;
    }
    step(dt) {
        let moved = false;
        const spring = (at, speed, to, stiff, damp) => {
            if (Math.abs(to - at) < 0.0015 && Math.abs(speed) < 0.004)
                return [to, 0];
            moved = true;
            if (this.#calm)
                return [to, 0];
            // Small steps, so a slow frame does not throw it.
            for (let left = dt; left > 1e-6; left -= 0.008) {
                const h = Math.min(left, 0.008);
                speed += ((to - at) * stiff - speed * damp) * h;
                at += speed * h;
            }
            return [at, speed];
        };
        // The cases lift first and the wings follow; closing, the wings go in first.
        const cases = this.#want ? 1 : this.#out > 0.35 ? 1 : 0, out = this.#want && this.#cases > 0.45 ? 1 : 0;
        [this.#cases, this.#casesV] = spring(this.#cases, this.#casesV, cases, 95, 13);
        [this.#out, this.#outV] = spring(this.#out, this.#outV, out, 70, 12.5);
        const t = this.#turn, ease = 1 - Math.exp(-dt * 7);
        for (const [at, to] of [["x", "toX"], ["y", "toY"]]) {
            const gap = t[to] - t[at];
            if (Math.abs(gap) < 0.0015)
                t[at] = t[to];
            else {
                t[at] += gap * ease;
                moved = true;
            }
        }
        return moved;
    }
    pass(aim) {
        if (this.#hold)
            return;
        if (!aim) {
            this.#turn.toX = this.#turn.toY = 0;
            return;
        }
        const p = aim.at(0.4), { w, h } = this.#room;
        this.#turn.toX = clamp(p[0] / (w / 2), -1, 1) * 0.34;
        this.#turn.toY = clamp((h / 2 - p[1]) / (h / 2), -1, 1) * 0.24;
    }
    press(aim) {
        this.#hold = aim.at(0.4);
    }
    drag(aim) {
        if (!this.#hold)
            return;
        const p = aim.at(0.4);
        this.#turn.toX = clamp((p[0] - this.#hold[0]) * 0.75, -0.95, 0.95);
        this.#turn.toY = clamp((this.#hold[1] - p[1]) * 0.6, -0.6, 0.6);
    }
    release(tapped) {
        this.#hold = null;
        this.#turn.toX = this.#turn.toY = 0;
        if (tapped)
            this.act();
    }
    greet(here) {
        this.#want = here ? 1 : 0;
    }
    act() {
        this.#want = this.#want ? 0 : 1;
    }
    nudge(x, y) {
        this.#turn.toX = clamp(this.#turn.toX + x * 0.25, -0.9, 0.9);
        this.#turn.toY = clamp(this.#turn.toY - y * 0.2, -0.6, 0.6);
    }
    draw(pass) {
        const { gl } = pass, { w, h } = this.#room, scale = Math.min(w / 3.72, h / 3.9);
        const tell = (kit) => {
            const at = pass.use(kit);
            gl.uniform4f(at.uPose, this.#turn.x, this.#turn.y, 0.16 - 0.13 * this.#cases, scale);
            gl.uniform3f(at.uSeat, -0.04, h / 2 + 0.02 * scale, 0.36);
            gl.uniform2f(at.uOpen, this.#cases, this.#out);
            gl.uniform1f(at.uRoomScale, scale);
        };
        tell(this.#kits[0]);
        pass.draw(this.#body);
        if (this.#out < 0.01 || pass.dark)
            return;
        tell(this.#kits[1]);
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, this.#veins);
        gl.uniform1i(this.#kits[1].body.at.uWing, 4);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        pass.draw(this.#wings);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
    }
}
export const beetle = {
    slug: "beetle",
    name: "Beetle",
    verb: "Touch it",
    says: "A jewel beetle, green and copper. Turned, its colours slide to blue; touched, it opens its cases and lets out its wings.",
    room: [3.3, 3.9, 1.2],
    lining: { paper: "#E3AFA0", ink: "#CC8677", print: "sprig", across: 0.66 },
    needs: ["wing"],
    matters: [MATTER, GAUZE],
    make: (studio, kits, prints, calm) => new Beetle(studio.gl, kits, prints, calm),
};
