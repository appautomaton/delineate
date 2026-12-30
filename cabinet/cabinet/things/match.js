// A box of matches, and one match to strike. Rub its head along the side of the box and it lights: the flame is a
// light like any other here, so it throws the box's shadow on the wall, burns down the stick, and goes out by itself.
import { load, texture } from "../gl.js?316b76f7";
import { Solid, add, clamp, dice, mix, smooth, unit } from "../shape.js?316b76f7";
// The box, by its halves: how wide, how high, how deep; where it stands; and how it is turned.
const W = 0.72, H = 1.08, T = 0.27, SEAT = [0.86, 0, 0.54], YAW = 0.5, RAISED = 0.46;
const LONG = 1.72; // a match
const BOX = {
    place: `
uniform vec4 uSeat; give vec3 vO; give float vPart;
void place(out vec3 p, out vec3 n) {
  float c = cos(uSeat.w), s = sin(uSeat.w); vO = aAt; vPart = aSkin.z;
  p = vec3(aAt.x * c + aAt.z * s, aAt.y, aAt.z * c - aAt.x * s) + uSeat.xyz; n = vec3(aNormal.x * c + aNormal.z * s, aNormal.y, aNormal.z * c - aNormal.x * s);
}`,
    skin: `
in vec3 vO; in float vPart; uniform sampler2D uLabel;
Skin skin() {
  vec2 q = vO.xy * 30. + vO.z * 21.; float fibre = noise(q * vec2(3., 1.)) * .5 + noise(q * vec2(7., 9.)) * .5;
  Skin s = plain(hex(0x23406F) * (.9 + .2 * fibre)); s.rough = .72; s.sheen = .04;
  if (vPart > 1.5) { s.body = mix(hex(0xCDBE9C), hex(0xE2D5B6), fibre); return s; }   // the tray, of grey board
  vec2 at = vec2(vO.x / ${(W * 2).toFixed(3)} + .5, vO.y / ${(H * 2).toFixed(3)});
  if (vPart > .5 && vPart < 1.2) {                                // the label
    s.body = lin(texture(uLabel, vec2(at.x, 1. - at.y)).rgb) * (.95 + .08 * fibre); s.rough = .5; s.coat = .22;
    vec2 e = min(at, 1. - at) * vec2(${(W * 2).toFixed(3)}, ${(H * 2).toFixed(3)}); float worn = smoothstep(.030, .0, min(e.x, e.y)) * smoothstep(.35, .75, noise(vO.xy * 16.) * .6 + .4 * noise(vO.xy * 50.));
    s.body = mix(s.body, hex(0xD9CDB2), worn); s.coat *= 1. - worn;
  } else if (vPart > 1.2) {                                       // the side to strike on: a red-brown grit, printed in dots
    vec2 g = vec2(vO.z, vO.y) * 21.; g.x += floor(g.y) * .5; float d = length(fract(g) - .5); float grit = noise(vec2(vO.z, vO.y) * 190.);
    float on = smoothstep(.46, .38, d) * step(abs(vO.z), ${(T * 0.8).toFixed(3)}) * step(abs(vO.y - ${H.toFixed(2)}), ${(H * 0.93).toFixed(3)});
    s.body = mix(s.body, mix(hex(0x3A1D18), hex(0x6B3A2E), grit), on); s.rough = .8; s.n = bump(s.n, .004 * on * (.5 + grit));
    // Where matches have been struck before.
    float used = smoothstep(.62, .8, noise(vec2(vO.z * 26., vO.y * 1.6))) * on; s.body = mix(s.body, hex(0xC9A98C), used * .55);
  }
  return s;
}`,
};
const STICK = {
    place: `
layout(location=3) in vec4 iFoot; layout(location=4) in vec4 iAlong; // where it stands and how burnt; which way, and its own number
give vec3 vO; give vec4 vBurn;
void place(out vec3 p, out vec3 n) {
  vec3 y = iAlong.xyz, x = normalize(cross(y, vec3(.04, .02, 1.))), z = cross(x, y); vec3 a = aAt; float burnt = ${LONG.toFixed(2)} * (1. - iFoot.w * .62) - .02;
  // Burnt wood shrinks and curls.
  float past = max(a.y - burnt, 0.) * step(.01, iFoot.w), thin = 1. - .42 * smoothstep(0., .12, past); a.xz *= thin;
  a.x += past * past * (.55 + .5 * fract(iAlong.w * 7.)) ; a.z += past * past * .2;
  p = iFoot.xyz + x * a.x + y * a.y + z * a.z; n = normalize(x * aNormal.x + y * aNormal.y + z * aNormal.z); vO = aAt; vBurn = vec4(iFoot.w, burnt, iAlong.w, aSkin.z);
}`,
    skin: `
in vec3 vO; in vec4 vBurn; uniform float uEmber;
Skin skin() {
  float seed = vBurn.z, past = (vO.y - vBurn.y) * step(.01, vBurn.x); vec2 g = vec2((vO.x + vO.z) * 60. + seed * 40., vO.y * 3.);
  float grain = noise(g) * .6 + noise(g * vec2(3., 4.)) * .4;
  Skin s = plain(mix(hex(0xD9B27C), hex(0xF1DDB2), grain) * (.94 + .1 * fract(seed * 13.))); s.rough = .7; s.thin = .12;
  if (vBurn.w > .5) { float g2 = noise3(vO * 60. + seed * 9.); s.body = mix(hex(0xB8281A), hex(0xDB4A30), g2); s.rough = .66; s.sheen = .12; s.n = bump(s.n, .006 * g2); }
  if (vBurn.x > .01) {
    float char_ = smoothstep(-.10, .02, past + .03 * (noise(vec2(vO.x * 60., seed * 9.)) - .5)); vec3 black = mix(vec3(.010), vec3(.052, .048, .046), noise(vec2(vO.y * 40., vO.x * 60.)));
    s.body = mix(mix(s.body, hex(0x8A5226), smoothstep(-.22, -.04, past)), black, char_); s.rough = mix(s.rough, .55, char_); s.n = bump(s.n, .007 * char_ * noise(vec2(vO.y * 46., (vO.x + vO.z) * 50.)));
    float ember = uEmber * smoothstep(.05, .0, abs(past - .03)) + uEmber * .5 * char_ * smoothstep(.6, .8, noise(vec2(vO.y * 21., vO.x * 40.))) * smoothstep(.45, .0, past); s.glow = vec3(3.2, .72, .10) * ember;
  }
  return s;
}`,
};
// The fire itself, on a card that always faces the reader.
const FIRE = {
    place: `
uniform vec4 uFire, uAir; give vec2 vCard;                        // where, how big; time, how strong, smoke, draught
void place(out vec3 p, out vec3 n) { vCard = aAt.xy; n = vec3(0, 0, 1); p = uFire.xyz + vec3(aAt.x * .62, aAt.y * 1.5 - .22, 0.) * uFire.w; }`,
    skin: `
#define RAW
in vec2 vCard; uniform vec4 uAir;
vec4 raw() {
  float t = uAir.x, y = vCard.y; vec4 sum = vec4(0);
  if (uAir.y > .001) {
    // A flame is a drop of gas: wide where it is fed, drawn out above, and swayed most at its tip.
    float h = (y - .06) / .60; float sway = (noise(vec2(y * 3. - t * 2.6, t * .7)) - .5) * .34 * h * h + uAir.w * h * h * .5;
    float x = (vCard.x - sway) * 1.0, w = .30 * pow(clamp(h + .02, 0., 1.), .42) * pow(clamp(1. - h, 0., 1.), .78) * (1. + .05 * sin(t * 6.));
    float d = abs(x) / max(w, .004); float edge = smoothstep(1.02, .55, d) * step(0., h) * step(h, 1.);
    float core = smoothstep(.86, .0, d) * smoothstep(-.02, .22, h) * smoothstep(1.0, .35, h);
    // The gas has not caught yet about the head: that part is clear, and blue at its foot.
    float dark = smoothstep(.26, .02, length(vec2(x * 2.3, h - .15))); 
    vec3 c = mix(vec3(1., .42, .07), vec3(1., .74, .30), smoothstep(.0, .6, core)); c = mix(c, vec3(1., .95, .78), smoothstep(.35, .95, core));
    float a = edge * mix(.92, .42, dark); vec3 blue = vec3(.10, .22, .75) * smoothstep(.16, .0, h) * smoothstep(1.1, .7, d) * smoothstep(-.02, .05, h) * .5;
    float halo = exp(-length(vec2(vCard.x * 1.5, (h - .42) * .82)) * 3.8) * .20;
    sum = vec4(c * a * (1. - dark * .5) + blue, a * .80) * uAir.y + vec4(vec3(1., .50, .16) * halo * uAir.y, 0.);
  }
  if (uAir.z > .001) {
    float h = y; float curl = (noise(vec2(h * 2.4 - t * .9, 3.)) - .5) * .9 * h + sin(h * 7. - t * 2.2) * .07 * h; float w = .014 + .10 * h;
    float a = exp(-pow((vCard.x - curl) / w, 2.)) * smoothstep(0., .08, h) * smoothstep(1., .35, h) * uAir.z * .34; vec3 c = mix(vec3(.86, .87, .90), vec3(.50, .52, .58), uNight);
    sum = vec4(c * a, a) + sum * (1. - a);
  }
  return sum;
}`,
};
const REST = (() => {
    const foot = [-1.02, 0.03, 1.02], head = [0.16, 1.27, 0.74];
    return { foot, along: unit(add(head, foot, -1)) };
})();
const inRoom = ([x, y, z]) => {
    const c = Math.cos(YAW), s = Math.sin(YAW);
    return [x * c + z * s + SEAT[0], y + SEAT[1], z * c - x * s + SEAT[2]];
};
const headed = (head, along) => ({ foot: add(head, along, -LONG), along });
const HOLD = headed([-0.40, 1.70, 1.14], unit([0.2, 1, -0.05]));
const LASTS = 9.5;
class Matches {
    #kits;
    #box;
    #stick;
    #card;
    #label;
    #calm;
    #each;
    #room = { w: 4.6, h: 3, d: 1.7 };
    #left = []; // in the tray
    #spent = []; // on the floor
    #one;
    #state = "rest";
    #t = 0;
    #from = REST;
    #strong = 0;
    #clock = 0;
    #rubbed = 0;
    #moving = false;
    #to = null;
    #held = false;
    #air = 0;
    #roll = dice(11);
    constructor(gl, kits, prints, calm) {
        this.#kits = kits;
        this.#calm = calm;
        this.#label = texture(gl, prints.label, gl.CLAMP_TO_EDGE);
        const box = new Solid(), thick = 0.018;
        // The sleeve: four walls, open above and below.
        box.box([0, H, T - thick], [W, H, thick], 0.012, { part: 1 });
        box.box([0, H, -T + thick], [W, H, thick], 0.012, { part: 0 });
        box.box([-W + thick, H, 0], [thick, H, T - thick], 0.012, { part: 1.4 });
        box.box([W - thick, H, 0], [thick, H, T - thick], 0.012, { part: 1.4 });
        // The tray, raised.
        const w = W - 0.05, t = T - 0.05, y = H + RAISED;
        box.box([0, y, -t + 0.016], [w, H, 0.016], 0.008, { part: 2 });
        for (const s of [-1, 1])
            box.box([s * (w - 0.016), y, 0], [0.016, H, t], 0.008, { part: 2 });
        const m = box.mesh();
        this.#box = load(gl, m.vertices, m.indices);
        const stick = new Solid(), r = 0.036;
        stick.sheet(4, 40, (u, v) => {
            const k = clamp(Math.floor(u * 4 - 1e-6), 0, 3), f = u * 4 - k, c = [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1]];
            return [mix(c[k][0], c[k + 1][0], f) * r, v * (LONG - 0.09), mix(c[k][1], c[k + 1][1], f) * r];
        });
        stick.sheet(1, 1, (u, v) => [(u * 2 - 1) * r, 0, (v * 2 - 1) * r]);
        stick.lathe([[0, LONG - 0.2], [0.05, LONG - 0.185], [0.06, LONG - 0.13], [0.064, LONG - 0.07], [0.056, LONG - 0.02], [0.036, LONG + 0.008], [0, LONG + 0.018]], 18, { part: 1 });
        const s = stick.mesh();
        this.#stick = load(gl, s.vertices, s.indices, [4, 4]);
        const card = new Solid().sheet(1, 1, (u, v) => [u * 2 - 1, v, 0]).mesh();
        this.#card = load(gl, card.vertices, card.indices);
        this.#fill();
        this.#one = { ...REST, burnt: 0, seed: 0.42 };
        // Two that were struck before you came.
        this.#spent.push(this.#fallen(0, 0.72, 0.13), this.#fallen(1, 0.55, 0.77));
        this.#each = new Float32Array(8 * 40);
    }
    #fill() {
        const roll = this.#roll;
        this.#left = [];
        for (let row = 0; row < 3; row++)
            for (let k = 0; k < 9; k++) {
                const x = (k - 4 + (row % 2) * 0.5 - 0.25) * 0.140 + (roll() - 0.5) * 0.02, z = (row - 1) * 0.125 + (roll() - 0.5) * 0.02, up = RAISED + 0.33 + roll() * 0.05;
                const foot = inRoom([x, up, z]), head = inRoom([x + (roll() - 0.5) * 0.05, up + LONG, z + (roll() - 0.5) * 0.03]);
                this.#left.push({ foot, along: unit(add(head, foot, -1)), burnt: 0, seed: roll() });
            }
        this.#left.sort((a, b) => a.foot[2] - b.foot[2]);
    }
    #fallen(k, burnt, seed) {
        const spots = [[-1.72, 0.52, -0.22], [-1.5, 0.9, 0.3], [-1.86, 1.16, 0.06], [-1.3, 0.62, -0.46], [-1.66, 1.3, 0.24], [-1.45, 0.4, 0.12]];
        const [x, z, a] = spots[k % spots.length];
        return { foot: [x, 0.036, z], along: [Math.cos(a), 0.004, -Math.sin(a)], burnt, seed };
    }
    fit(room) {
        this.#room = room;
    }
    /** Moves the match toward a pose, by a share of the way. */
    #go(to, t, arc = 0) {
        const f = this.#from;
        this.#one.foot = [mix(f.foot[0], to.foot[0], t), mix(f.foot[1], to.foot[1], t) + Math.sin(Math.PI * t) * arc, mix(f.foot[2], to.foot[2], t)];
        this.#one.along = unit([mix(f.along[0], to.along[0], t), mix(f.along[1], to.along[1], t), mix(f.along[2], to.along[2], t)]);
    }
    #begin(state) {
        this.#state = state;
        this.#t = 0;
        this.#from = { foot: this.#one.foot, along: this.#one.along };
        this.#moving = true;
    }
    get #head() {
        return add(this.#one.foot, this.#one.along, LONG - 0.08);
    }
    #light() {
        if (this.#one.burnt)
            return;
        this.#one.burnt = 0.02;
        this.#clock = 0;
    }
    step(dt) {
        if (!this.#moving)
            return false;
        this.#t += dt;
        if (!this.#calm)
            this.#air += dt;
        const t = this.#t, one = this.#one;
        // The grit on the box's side, from its lower end to its upper.
        const low = headed(inRoom([-W - 0.075, 0.55, 0.06]), unit([0.62, 1, -0.42])), high = headed(inRoom([-W - 0.075, 1.78, 0.02]), unit([0.5, 1, -0.4]));
        if (this.#state === "held" && this.#to) {
            // The hand has it by the foot, and the head goes where the pointer is, but not into the box.
            const before = this.#head, to = this.#to, c = Math.cos(YAW), s = Math.sin(YAW);
            const local = (p) => [(p[0] - SEAT[0]) * c - (p[2] - SEAT[2]) * s, p[1], (p[0] - SEAT[0]) * s + (p[2] - SEAT[2]) * c];
            const l = local(to);
            const touching = l[0] > -W - 0.075 && l[1] < H * 2 + 0.05;
            if (touching)
                l[0] = -W - 0.075;
            l[2] = clamp(l[2], -0.1, 0.16);
            const head = inRoom([l[0], Math.max(0.12, l[1]), l[2]]), ease = 1 - Math.exp(-dt * 24);
            const now = [mix(before[0], head[0], ease), mix(before[1], head[1], ease), mix(before[2], head[2], ease)];
            const along = unit([mix(one.along[0], 0.42, ease), mix(one.along[1], 1, ease), mix(one.along[2], -0.3, ease)]);
            one.along = along;
            one.foot = add(now, along, 0.08 - LONG);
            const by = Math.hypot(...add(now, before, -1));
            this.#rubbed = touching && by / dt > 1.1 ? this.#rubbed + by : this.#rubbed * Math.exp(-dt * 3);
            if (this.#rubbed > 0.32)
                this.#light();
            if (!this.#held && one.burnt)
                this.#begin("burn");
            else if (!this.#held)
                this.#begin("next");
        }
        else if (this.#state === "strike") {
            if (t < 0.34)
                this.#go(low, smooth(0, 0.34, t), 0.1);
            else {
                if (this.#from.foot !== low.foot)
                    this.#from = low;
                const k = clamp((t - 0.34) / 0.19);
                this.#go(high, k * k * (2 - k));
                if (k > 0.55)
                    this.#light();
                if (k === 1)
                    this.#begin("burn");
            }
        }
        else if (this.#state === "burn")
            this.#go(HOLD, smooth(0, 0.75, t), 0.06);
        else if (this.#state === "smoke") {
            if (t > 1.7)
                this.#begin("drop");
        }
        else if (this.#state === "drop") {
            const k = clamp(t / 0.5), to = this.#fallen(this.#spent.length, 0, 0);
            this.#go(to, k * k, 0.12);
            if (k === 1) {
                if (this.#spent.length > 5)
                    this.#spent.shift();
                this.#spent.push({ ...one, foot: to.foot, along: to.along });
                if (!this.#left.length)
                    this.#fill();
                // The next one comes up out of the box.
                const next = this.#left.splice(Math.floor(this.#roll() * this.#left.length), 1)[0];
                this.#one = { ...next };
                this.#begin("next");
            }
        }
        else if (this.#state === "next") {
            const k = clamp(t / 0.8), up = this.#from.foot[1] > 0.5;
            const over = { foot: add(this.#from.foot, [0, up ? 1.05 : 0.2, 0.1]), along: this.#from.along };
            if (k < 0.42 && up)
                this.#go(over, smooth(0, 0.42, k));
            else {
                if (up && this.#from.foot[1] < over.foot[1])
                    this.#from = over;
                this.#go(REST, smooth(up ? 0.42 : 0, 1, k), up ? -0.12 : 0.05);
            }
            if (k === 1) {
                this.#one = { ...this.#one, foot: REST.foot, along: REST.along };
                this.#state = "rest";
                this.#rubbed = 0;
            }
        }
        // The fire: it flares as the head catches, settles, and starves.
        if (one.burnt && (this.#state === "burn" || this.#state === "held" || this.#state === "strike")) {
            this.#clock += dt;
            const c = this.#clock, flare = 1 + 0.9 * Math.exp(-c * 5) * smooth(0, 0.05, c);
            this.#strong = smooth(0, 0.08, c) * flare * smooth(LASTS, LASTS - 1.6, c);
            one.burnt = Math.max(0.02, Math.min(0.66, 0.02 + (c / LASTS) * 0.62));
            if (c >= LASTS || (this.#calm && c > 2.5))
                this.#out();
        }
        else
            this.#strong = Math.max(0, this.#strong - dt * 9);
        if (this.#state === "rest")
            this.#moving = false;
        return true;
    }
    #out() {
        this.#held = false;
        this.#begin("smoke");
    }
    press(aim) {
        if (this.#state === "burn")
            return;
        if (this.#state !== "rest")
            return;
        this.#held = true;
        this.#start = aim.at(0.95);
    }
    #start = null;
    drag(aim) {
        if (!this.#held || !this.#start)
            return;
        const p = aim.at(0.9);
        if (this.#state === "rest") {
            if (Math.hypot(...add(p, this.#start, -1)) < 0.08)
                return;
            this.#begin("held");
        }
        this.#to = p;
        this.#moving = true;
    }
    release(tapped) {
        const was = this.#held;
        this.#held = false;
        this.#start = null;
        if (tapped)
            this.act();
        else if (was)
            this.#moving = true;
    }
    greet(here) {
        if (here && this.#state === "rest")
            this.act();
    }
    act() {
        if (this.#state === "rest")
            this.#begin("strike");
        else if (this.#state === "burn")
            this.#out(); // blown out
    }
    flame() {
        if (this.#strong < 0.004)
            return null;
        const p = this.#seat, a = this.#air;
        const waver = 1 + 0.045 * Math.sin(a * 7.3) + 0.03 * Math.sin(a * 11.9 + 1);
        return [p[0], p[1] + 0.16, Math.min(p[2] + 0.02, this.#room.d * 0.86), Math.min(1.5, this.#strong) * waver * 0.82];
    }
    /** Where the flame sits: about the place the fire has got to. */
    get #seat() {
        return add(this.#one.foot, this.#one.along, LONG * (1 - Math.max(0, this.#one.burnt - 0.10) * 0.62) - 0.10);
    }
    draw(pass) {
        const { gl } = pass, box = pass.use(this.#kits[0]);
        gl.uniform4f(box.uSeat, ...SEAT, YAW);
        if (!pass.dark) {
            gl.activeTexture(gl.TEXTURE4);
            gl.bindTexture(gl.TEXTURE_2D, this.#label);
            gl.uniform1i(box.uLabel, 4);
        }
        pass.draw(this.#box);
        const all = [...this.#left, ...this.#spent, this.#one];
        all.forEach((m, k) => this.#each.set([...m.foot, m.burnt, ...m.along, m.seed], k * 8));
        gl.bindBuffer(gl.ARRAY_BUFFER, this.#stick.instances);
        gl.bufferData(gl.ARRAY_BUFFER, this.#each, gl.DYNAMIC_DRAW);
        const at = pass.use(this.#kits[1]);
        if (!pass.dark)
            gl.uniform1f(at.uEmber, this.#state === "smoke" ? Math.max(0, 1 - this.#t / 1.2) : Math.min(1, this.#strong));
        pass.draw(this.#stick, all.length);
        const smoke = this.#state === "smoke" ? Math.sin(Math.PI * clamp(this.#t / 1.7)) : 0;
        if (pass.dark || (this.#strong < 0.004 && !smoke))
            return;
        const fire = pass.use(this.#kits[2]), p = this.#seat;
        gl.uniform4f(fire.uFire, p[0], p[1], p[2] + 0.05, 0.62 + 0.22 * Math.min(1.7, this.#strong));
        gl.uniform4f(fire.uAir, this.#air, Math.min(1, this.#strong), smoke, 0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        pass.draw(this.#card);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
    }
}
export const match = {
    slug: "match",
    name: "Match",
    verb: "Strike it",
    says: "A box of matches with one leaning on it. Rubbed on the side of the box it lights, burns down and goes out.",
    room: [4.5, 2.95, 1.6],
    lining: { paper: "#2F6353", ink: "#4E8873", print: "lattice", across: 0.78 },
    needs: ["label"],
    matters: [BOX, STICK, FIRE],
    make: (studio, kits, prints, calm) => new Matches(studio.gl, kits, prints, calm),
};
