// A painted top. It is not animated but simulated: a rigid body on a point, held up by its spin, that precesses, slows,
// falls onto its rim and rolls to rest. The paint is a pattern of petals; as it turns they blur into one another by as
// much as they pass in a frame, so the colours mix by light, as they do on the real thing, and part again as it slows.
import { load } from "../gl.js?316b76f7";
import { Solid, add, clamp, cross, dot, mix, smooth, unit } from "../shape.js?316b76f7";
const MATTER = {
    place: `
uniform vec4 uTurn; uniform vec3 uAt; give vec3 vO;
void place(out vec3 p, out vec3 n) { vO = aAt; p = turned(uTurn, aAt) + uAt; n = turned(uTurn, aNormal); }`,
    skin: `
in vec3 vO; uniform vec4 uTurn; uniform float uSpin;
// How much of the arc about x, in turns of a petal and \`wide\` across, a petal \`w\` wide covers.
float petals(float x, float w, float wide) {
  vec2 e = vec2(x - wide * .5, x + wide * .5) + .5 * w; vec2 f = floor(e) * w + min(fract(e), vec2(w));
  return clamp((f.y - f.x) / wide, 0., 1.);
}
// A shape on the turning face is said by how far it reaches to either side at each radius: \`half_\` of arc, \`n\` times round.
float round_(float turn, float n, float off, float half_, float r, float blur) { return petals(turn * n + off, clamp(half_ * n / (3.14159 * r), 0., 1.), blur * n) * step(1e-4, half_); }
float leaf(float r, float a, float b, float wide, float full) { float t = (r - a) / (b - a); return t <= 0. || t >= 1. ? 0. : wide * pow(sin(3.14159 * pow(t, full)), .72); }
Skin skin() {
  float r = length(vO.xz), y = vO.y, turn = atan(vO.x, vO.z) / 6.28318;
  float px = max(length(vec2(dFdx(r), dFdy(r))), 1e-5), py = max(fwidth(y), 1e-5);
  vec2 ring = vec2(vO.x, vO.z) / max(r, 1e-4); float arc = length(vec2(length(dFdx(ring)), length(dFdy(ring)))) / 6.28318;
  float blur = max(arc * 1.2, abs(uSpin) / 60. * .62 / 6.28318);
  vec3 cream = hex(0xF6EAD0), red = hex(0xD63D26), dark = hex(0x9C2418), blue = hex(0x2A4FA8), ink = hex(0x18223F), sun = hex(0xF0B638), leaf_ = hex(0x2B7F78), pale = hex(0x8FC0B2);
  if (y < .108) { Skin s = plain(hex(0xE6C27A)); s.metal = 1.; s.rough = .22; return s; }
  float grain = noise(vec2(turn * 40., y * 3.)) * .5 + noise(vec2(turn * 160., y * 7.)) * .5; vec3 wood = mix(hex(0xC88F50), hex(0xE9C48C), grain);
  if (y > 1.028 && r < .19) {                                     // the stem, bare boxwood under varnish
    vec3 c = wood * (.9 + .2 * noise(vec2(y * 34., turn * 2.)));
    c = mix(c, ink, smoothstep(py, -py, abs(y - 1.082) - .040)); c = mix(c, red, smoothstep(py, -py, abs(y - 1.862) - .062)); float ring_ = smoothstep(py, -py, abs(y - 1.762) - .016);
    Skin s = plain(mix(c, hex(0xEFC56E), ring_)); s.metal = ring_; s.rough = mix(.42, .28, ring_); s.coat = .8 * (1. - ring_); return s;
  }
  vec3 c = cream; float gold = 0.;
  if (y > .783) {                                                 // the face: tulips and leaves, each outlined with a fine brush
    float A = leaf(r, .285, .625, .098, .86), B = leaf(r, .355, .695, .058, 1.15);
    c = mix(c, ink, round_(turn, 8., .5, B > 0. ? B + .007 : leaf(r, .347, .703, .012, 1.), r, blur)); c = mix(c, leaf_, round_(turn, 8., .5, B, r, blur)); c = mix(c, pale, round_(turn, 8., .5, leaf(r, .39, .66, .009, 1.), r, blur));
    c = mix(c, ink, round_(turn, 8., 0., A > 0. ? A + .007 : leaf(r, .277, .633, .012, 1.), r, blur)); c = mix(c, red, round_(turn, 8., 0., A, r, blur));
    float vein = leaf(r, .33, .575, .0045, 1.); for (float k = -1.; k < 1.5; k += 2.) { c = mix(c, dark, round_(turn, 8., k * A * .50 * 8. / (6.28318 * r), vein, r, blur)); }
    c = mix(c, sun, round_(turn, 8., 0., leaf(r, .315, .53, .019, .8), r, blur));
    float bud = sqrt(max(.026 * .026 - (r - .672) * (r - .672), 0.)); for (float k = .25; k < 1.; k += .5) { c = mix(c, blue, round_(turn, 8., k, bud, r, blur)); c = mix(c, blue, round_(turn, 8., k, leaf(r, .52, .652, .008, 1.4), r, blur)); }
    c = mix(c, ink, smoothstep(px, -px, abs(r - .232) - .042)); float dots = sqrt(max(.0125 * .0125 - (r - .232) * (r - .232), 0.)); c = mix(c, sun, round_(turn, 20., .0, dots, r, blur));
    c = mix(c, ink, smoothstep(-px, px, r - .716)); float beads = sqrt(max(.0135 * .0135 - (r - .748) * (r - .748), 0.)); c = mix(c, cream, round_(turn, 48., 0., beads, r, blur));
    gold = smoothstep(px, -px, abs(r - .714) - .0065) + smoothstep(px, -px, abs(r - .279) - .005) + smoothstep(px, -px, abs(r - .776) - .004);
  } else {                                                        // below: bands, laid on while it turned on the lathe
    float h = (y - .108) / .675, ph = py / .675;
    c = mix(leaf_, ink, smoothstep(-ph, ph, h - .845)); c = mix(c, red, smoothstep(ph, -ph, abs(h - .60) - .062));
    c = mix(c, cream, smoothstep(ph, -ph, abs(abs(h - .60) - .085) - .010)); c = mix(c, sun, smoothstep(ph, -ph, abs(h - .845) - .008));
    float dots = sqrt(max(.017 * .017 - pow((h - .60) * .675, 2.) , 0.)); c = mix(c, cream, round_(turn, 34., 0., dots, r, blur));
    c = mix(c, ink, smoothstep(ph, -ph, h - .235)); c = mix(c, wood, smoothstep(ph, -ph, h - .215));
  }
  Skin s = plain(c * (.95 + .09 * grain));
  s.metal = gold; s.body = mix(s.body, hex(0xEFC56E), gold); s.rough = mix(.5, .3, gold); s.coat = 1. - gold;
  s.n = bump(s.n, .0014 * noise(vec2(turn * 60., r * 40.)));      // brushed on by hand
  return s;
}`,
};
// The solid, from its point up: radius and height.
const PROFILE = [
    [0, 0], [0.021, 0.005], [0.034, 0.026], [0.04, 0.065], [0.046, 0.108],
    [0.08, 0.11], [0.094, 0.122], [0.096, 0.136], [0.092, 0.152], [0.08, 0.162], // the collar the point is set in
    [0.115, 0.172], [0.2, 0.206], [0.32, 0.286], [0.45, 0.396], [0.57, 0.514], [0.65, 0.606],
    [0.668, 0.624], [0.69, 0.626], [0.71, 0.638], [0.718, 0.655], [0.71, 0.671], // a bead under the rim
    [0.716, 0.682], [0.75, 0.696], [0.782, 0.725], [0.798, 0.762], [0.8, 0.798], [0.791, 0.826], [0.773, 0.844], [0.748, 0.852],
    [0.727, 0.852], [0.719, 0.841], [0.709, 0.841], [0.701, 0.853], // a groove for the gold
    [0.6, 0.87], [0.46, 0.892], [0.35, 0.92], [0.284, 0.95], [0.276, 0.968], [0.28, 0.982], [0.27, 0.994], [0.235, 0.998],
    [0.198, 1.004], [0.172, 1.024], [0.162, 1.046], [0.172, 1.06], [0.18, 1.08], [0.178, 1.1], [0.164, 1.118], [0.14, 1.128], // the foot of the stem
    [0.116, 1.146], [0.09, 1.19], [0.074, 1.26], [0.068, 1.36], [0.072, 1.46], [0.084, 1.56], [0.092, 1.635], [0.086, 1.69], [0.068, 1.726],
    [0.066, 1.742], [0.096, 1.748], [0.106, 1.762], [0.096, 1.776], [0.08, 1.784],
    [0.1, 1.806], [0.116, 1.846], [0.116, 1.886], [0.102, 1.924], [0.074, 1.95], [0.038, 1.964], [0, 1.968],
];
const HEAVY = 0.78; // how high the weight sits
const RIM = 0.776, RIM_AT = 0.72, KNOB = 1.86; // where it meets the floor, lying down
const TURN = 0.21, TILT = 0.15; // moments of inertia about the axis and across it
const G = [0, -50, 0];
const STEP = 1 / 1600;
const WAY = -0.42; // which way its face is turned at rest: to the left of straight at the reader
const spun = (q, v) => {
    const u = [q[0], q[1], q[2]], t = add(cross(u, v), v, q[3]);
    return add(v, cross(u, t), 2);
};
const times = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const norm = (q) => {
    const l = Math.hypot(...q);
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};
const about = (axis, a) => {
    const s = Math.sin(a / 2);
    return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(a / 2)];
};
class Top {
    #kit;
    #mesh;
    #calm;
    #room = { w: 3, h: 3, d: 2.4 };
    // Where its weight is, how it is turned, how it moves, and its angular momentum.
    #x = [0, HEAVY, 1.2];
    #q = [0, 0, 0, 1];
    #v = [0, 0, 0];
    #l = [0, 0, 0];
    #spin = 0;
    #still = 0;
    #moving = false;
    // Being stood up, from 0 to 1; what it was turned from; and the spin it will be let go with.
    #lift = -1;
    #from = null;
    #give = 0;
    #held = false;
    #twist = 0;
    #last = null;
    constructor(kit, mesh, calm) {
        this.#kit = kit;
        this.#mesh = mesh;
        this.#calm = calm;
        this.#lay();
    }
    /** At rest on its rim, its face to the reader. */
    #lay() {
        const lean = Math.atan2(RIM_AT - 0.036, RIM) + Math.asin(0.036 / Math.hypot(RIM, RIM_AT - 0.036));
        this.#q = norm(times(about([Math.cos(WAY), 0, -Math.sin(WAY)], lean), about([0, 1, 0], 0.3)));
        const tip = [0.24, 0.036, 0.72];
        this.#x = add(tip, spun(this.#q, [0, HEAVY - 0.036, 0]));
        this.#v = [0, 0, 0];
        this.#l = [0, 0, 0];
        this.#spin = 0;
        this.#moving = false;
    }
    fit(room) {
        this.#room = room;
    }
    #sub() {
        const { w } = this.#room;
        const a = spun(this.#q, [0, 1, 0]);
        // The angular velocity, from the momentum: slower about the heavy axis.
        const along = dot(this.#l, a);
        let o = add([this.#l[0] / TILT, this.#l[1] / TILT, this.#l[2] / TILT], a, along / TURN - along / TILT);
        let f = [G[0], G[1], G[2]], torque = [0, 0, 0];
        let down = false, against = false;
        const touch = (p, n, deep, grip, roll) => {
            if (deep <= 0)
                return;
            const r = add(p, this.#x, -1);
            const vp = add(this.#v, cross(o, r)), vn = dot(vp, n);
            const push = Math.max(0, deep * 16000 - vn * 60);
            const slide = add(vp, n, -vn), speed = Math.hypot(...slide);
            const force = add([n[0] * push, n[1] * push, n[2] * push], slide, (-grip * push) / (speed + 0.12));
            f = add(f, force);
            torque = add(torque, cross(r, force));
            if (roll)
                down = true;
            else if (n[1] === 0)
                against = true;
        };
        const tip = add(this.#x, a, 0.036 - HEAVY), rim = add(this.#x, a, RIM_AT - HEAVY), knob = add(this.#x, a, KNOB - HEAVY);
        const planes = [[[0, 1, 0], 0], [[0, 0, 1], 0], [[1, 0, 0], w / 2], [[-1, 0, 0], w / 2]];
        planes.forEach(([n, d], k) => {
            const low = add([-n[0], -n[1], -n[2]], a, dot(n, a)), l = Math.hypot(...low);
            const p = l > 1e-4 ? add(rim, low, RIM / l) : rim;
            touch(add(tip, n, -0.036), n, 0.036 - dot(tip, n) - d, k ? 0.05 : 0.10, false);
            touch(p, n, -dot(p, n) - d, k ? 0.05 : 0.34, k === 0);
            touch(add(knob, n, -0.11), n, 0.11 - dot(knob, n) - d, k ? 0.04 : 0.2, k === 0);
        });
        // The floor is worn a little hollow, which keeps it in the middle.
        f = add(f, [-(tip[0] - 0.12) * 7 - this.#v[0] * 0.5, 0, -(tip[2] - 0.95) * 9 - this.#v[2] * 0.5]);
        // The air and the point take the spin away.
        const s = dot(o, a);
        torque = add(torque, a, -TURN * (s * 0.045 + Math.sign(s) * 2.1));
        torque = add(torque, add(o, a, -s), -0.05);
        // On its rim it loses all of it soon, and the hollow of the floor rolls it round until its face is to the reader:
        // always by the front, where there is room, and far enough from a wall for the knob to pass.
        if (down)
            torque = add(torque, o, -0.2 - 0.3 / (1 + Math.hypot(...o) * 0.7));
        if (down || against) {
            // It is heaviest at its point, so it never goes on over from its rim to its knob.
            if (a[1] < 0.66)
                torque = add(torque, cross(a, [0, 1, 0]), (0.66 - a[1]) * 160);
            torque[1] += clamp(WAY - Math.atan2(a[0], a[2]), -1, 1) * 5 - o[1] * 2;
            const x = Math.min(0.2, w / 2 - 0.2 - a[0] * KNOB), z = Math.max(0.72, 0.2 - a[2] * KNOB);
            f = add(f, [-(tip[0] - x) * 8 - this.#v[0] * 8, 0, -(tip[2] - z) * 8 - this.#v[2] * 8]);
        }
        this.#v = add(this.#v, f, STEP);
        this.#x = add(this.#x, this.#v, STEP);
        this.#l = add(this.#l, torque, STEP);
        const t2 = dot(this.#l, a);
        o = add([this.#l[0] / TILT, this.#l[1] / TILT, this.#l[2] / TILT], a, t2 / TURN - t2 / TILT);
        const turn = Math.hypot(...o) * STEP;
        if (turn > 1e-7)
            this.#q = norm(times(about(unit(o), turn), this.#q));
        this.#spin = s;
        this.#still = down && Math.hypot(...o) < 0.07 && Math.hypot(...this.#v) < 0.06 ? this.#still + STEP : 0;
    }
    #stand(give) {
        this.#from = { x: this.#x, q: this.#q };
        this.#lift = 0;
        this.#give = give;
        this.#moving = true;
    }
    step(dt) {
        if (!this.#moving)
            return false;
        if (this.#lift >= 0 && this.#from) {
            // A hand takes it by the stem and stands it on its point.
            this.#lift = Math.min(1, this.#lift + dt / 0.42);
            const t = smooth(0, 1, this.#lift), { x, q } = this.#from;
            const a = spun(q, [0, 1, 0]), axis = cross(a, [0, 1, 0]), angle = Math.acos(clamp(a[1], -1, 1));
            const spinning = this.#held ? this.#twist : this.#give * t * t;
            this.#spin = mix(this.#spin, spinning, 1 - Math.exp(-dt * 14));
            if (this.#held)
                this.#twist *= Math.exp(-dt * 7);
            this.#from.q = norm(times(q, about([0, 1, 0], this.#spin * dt)));
            this.#q = Math.hypot(...axis) > 1e-5 ? norm(times(about(unit(axis), angle * t), this.#from.q)) : this.#from.q;
            const to = [0.12, HEAVY + 0.03, 0.95];
            this.#x = [mix(x[0], to[0], t), mix(x[1], to[1], t) + Math.sin(Math.PI * t) * 0.16, mix(x[2], to[2], t)];
            if (this.#lift === 1 && !this.#held) {
                this.#lift = -1;
                const up = unit([0.05 * Math.sign(this.#give), 1, 0.035]);
                this.#q = norm(times(about(unit(cross([0, 1, 0], up)), Math.acos(up[1])), this.#q));
                this.#v = [this.#give * 0.004, 0, 0.1];
                this.#l = [up[0] * TURN * this.#give, up[1] * TURN * this.#give, up[2] * TURN * this.#give];
                this.#still = 0;
            }
            return true;
        }
        for (let left = Math.min(dt, 0.05); left > 0; left -= STEP)
            this.#sub();
        if (this.#still > 0.25 || this.#x[1] < -1 || !Number.isFinite(this.#x[0])) {
            if (!(this.#still > 0.25))
                this.#lay();
            this.#spin = 0;
            this.#v = [0, 0, 0];
            this.#l = [0, 0, 0];
            this.#moving = false;
            this.#still = 0;
        }
        return true;
    }
    /** For a reader who asks for less motion it lies where it is and is turned by hand, no further than the hand goes. */
    #turn(by) {
        this.#q = norm(times(this.#q, about([0, 1, 0], by)));
    }
    press(aim) {
        this.#last = aim.at(1);
        if (this.#calm)
            return;
        this.#held = true;
        if (this.#lift < 0)
            this.#stand(0);
    }
    drag(aim, dt) {
        const now = aim.at(1);
        if (this.#calm && this.#last)
            this.#turn((now[0] - this.#last[0]) * 1.3);
        else if (this.#last && dt > 0)
            this.#twist = clamp(mix(this.#twist, ((now[0] - this.#last[0]) / dt) * 9, 0.5), -130, 130);
        this.#last = now;
    }
    release(tapped) {
        if (this.#calm)
            return tapped ? this.act() : undefined;
        this.#held = false;
        this.#give = Math.sign(this.#twist || 1) * clamp(Math.abs(this.#twist) * 1.3, 74, tapped ? 96 : 125);
        if (tapped)
            this.#give = 96;
    }
    greet(here) {
        if (here && !this.#moving)
            this.act();
    }
    act() {
        if (this.#calm)
            return this.#turn(Math.PI / 4);
        this.#held = false;
        this.#stand(96);
    }
    draw(pass) {
        const at = pass.use(this.#kit), { gl } = pass;
        gl.uniform4f(at.uTurn, ...this.#q);
        gl.uniform3f(at.uAt, ...add(this.#x, spun(this.#q, [0, -HEAVY, 0])));
        gl.uniform1f(at.uSpin, this.#spin);
        pass.draw(this.#mesh);
    }
}
export const top = {
    slug: "top",
    name: "Top",
    verb: "Spin it",
    says: "A painted wooden top lying on its rim. Spun, it stands on its point until it slows, and its petals blur into rings.",
    room: [2.5, 3.0, 1.9],
    lining: { paper: "#E0A83C", ink: "#F0C468", print: "grain", across: 0.6 },
    matters: [MATTER],
    make(studio, [kit], _, calm) {
        const solid = new Solid().lathe(PROFILE, 112);
        const { vertices, indices } = solid.mesh();
        return new Top(kit, load(studio.gl, vertices, indices), calm);
    },
};
