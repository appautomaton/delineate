// The film's words as shapes. Each is set once in the page's own type, and kept as the distance from every place to the
// edge of its letters, so it can be cut sharp at any size, given a body, or taken apart.
const FACES = "https://api.fontshare.com/v2/css?f[]=general-sans@500,600&display=block";
/** Fetches the type. Wait for it before setting a word. */
export async function type() {
    if (!document.querySelector("link[data-type]")) {
        const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FACES });
        link.dataset.type = "";
        await new Promise((done) => ((link.onload = link.onerror = done), document.head.append(link)));
    }
    await Promise.all([500, 600].map((w) => document.fonts.load(`${w} 64px "General Sans"`)));
}
/** The squared distance to the nearest place where `on` is 0, a row or a column at a time (Felzenszwalb). */
function nearest(f, n, out, v, z) {
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    for (let q = 1, k = 0; q < n; q++) {
        let s;
        do
            s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
        while (s <= z[k] && --k > -1);
        k++;
        v[k] = q;
        z[k] = s;
        z[k + 1] = 1e20;
    }
    for (let q = 0, k = 0; q < n; q++) {
        while (z[k + 1] < q)
            k++;
        out[q] = (q - v[k]) ** 2 + f[v[k]];
    }
}
/** `em` is how many pixels the type is set at; `room` the empty margin round it, in ems. The texture is R16F: the
    distance to the edge in ems, more than 0 inside the letters. The first row is the bottom one. */
export function word(gl, text, { weight = 600, em = 220, room = 0.25, tracking = -0.03 } = {}) {
    const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const set = () => { pen.font = `${weight} ${em}px "General Sans"`; pen.letterSpacing = `${tracking * em}px`; pen.textBaseline = "alphabetic"; };
    set();
    const w = Math.ceil(pen.measureText(text).width + 2 * room * em), h = Math.ceil((1.2 + 2 * room) * em);
    Object.assign(pen.canvas, { width: w, height: h });
    set();
    pen.fillText(text, room * em, (0.95 + room) * em);
    const seen = pen.getImageData(0, 0, w, h).data;
    const [inside, outside] = [new Float64Array(w * h), new Float64Array(w * h)];
    for (let i = 0; i < w * h; i++) {
        const a = seen[i * 4 + 3] / 255;
        inside[i] = a >= 1 ? 1e12 : Math.max(0, a - 0.5) ** 2;
        outside[i] = a <= 0 ? 1e12 : Math.max(0, 0.5 - a) ** 2;
    }
    const n = Math.max(w, h), [f, o, v, z] = [new Float64Array(n), new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
    for (const grid of [inside, outside]) {
        for (let x = 0; x < w; x++) {
            for (let y = 0; y < h; y++)
                f[y] = grid[y * w + x];
            nearest(f, h, o, v, z);
            for (let y = 0; y < h; y++)
                grid[y * w + x] = o[y];
        }
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++)
                f[x] = grid[y * w + x];
            nearest(f, w, o, v, z);
            for (let x = 0; x < w; x++)
                grid[y * w + x] = o[x];
        }
    }
    const far = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
            far[(h - 1 - y) * w + x] = (Math.sqrt(inside[y * w + x]) - Math.sqrt(outside[y * w + x])) / em;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, far);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { texture, aspect: w / h, ems: h / em };
}
