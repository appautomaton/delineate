// A font as WOFF2, the form the web takes it in: the same tables, one after another, in one Brotli stream. The format
// can also rewrite outlines before packing them; that saves 2% here, since most of these fonts is variation data, so
// the tables go in as they are (https://www.w3.org/TR/WOFF2/).

import { brotliCompressSync, constants } from "node:zlib";

// Tables WOFF2 knows by number; any other is named in full.
const KNOWN =
  "cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill"
    .match(/.{4}(?: |$)/g)!.map((t) => t.slice(0, 4));
const [NAMED, AS_IS, HEADER] = [63, 3 << 6, 48];

// A number in as few bytes as it needs, seven bits to a byte.
function base128(n: number): number[] {
  const out = [n & 0x7f];
  while ((n = Math.floor(n / 128))) out.unshift((n & 0x7f) | 0x80);
  return out;
}

export function woff2(sfnt: Uint8Array): Uint8Array {
  const at = new DataView(sfnt.buffer, sfnt.byteOffset, sfnt.byteLength);
  const tables = Array.from({ length: at.getUint16(4) }, (_, k) => {
    const row = 12 + k * 16, from = at.getUint32(row + 8);
    return { tag: String.fromCharCode(...sfnt.subarray(row, row + 4)), bytes: sfnt.slice(from, from + at.getUint32(row + 12)) };
  });
  // loca is read by way of glyf, and has to follow it.
  const loca = tables.splice(tables.findIndex((t) => t.tag === "loca"), 1);
  tables.splice(tables.findIndex((t) => t.tag === "glyf") + 1, 0, ...loca);
  // head says that the font has been through a lossless packing.
  const head = tables.find((t) => t.tag === "head")!.bytes;
  head[16] |= 0x08;

  const directory: number[] = [];
  for (const { tag, bytes } of tables) {
    const known = KNOWN.indexOf(tag);
    directory.push((known < 0 ? NAMED : known) | (tag === "glyf" || tag === "loca" ? AS_IS : 0));
    if (known < 0) directory.push(...[...tag].map((c) => c.charCodeAt(0)));
    directory.push(...base128(bytes.length));
  }
  const whole = Buffer.concat(tables.map((t) => t.bytes));
  const packed = brotliCompressSync(whole, {
    params: { [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT, [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: whole.length },
  });

  const length = Math.ceil((HEADER + directory.length + packed.length) / 4) * 4;
  const out = new Uint8Array(length), put = new DataView(out.buffer);
  put.setUint32(0, 0x774f4632);
  put.setUint32(4, at.getUint32(0));
  put.setUint32(8, length);
  put.setUint16(12, tables.length);
  put.setUint32(16, tables.reduce((sum, t) => sum + Math.ceil(t.bytes.length / 4) * 4, 12 + tables.length * 16));
  put.setUint32(20, packed.length);
  put.setUint16(24, 1);
  out.set(directory, HEADER);
  out.set(packed, HEADER + directory.length);
  return out;
}
