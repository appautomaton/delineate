/**
 * Big-endian growable writer for sfnt data.
 *
 * API: `new Writer()`; u8 / u16 / i16 / u32 / i32 / fixed / f2dot14 / tag / bytes append and chain;
 * `align(n)` zero-pads to a multiple of n; `length` is the write position; patchU16 / patchU32
 * overwrite a slot written earlier (offsets known late); `finish()` returns a copy of the bytes.
 * The buffer may be replaced when it grows, so every write reserves first and then writes.
 * Contract: integers are range-checked and throw RangeError instead of wrapping. fixed (16.16) and
 * f2dot14 (2.14) quantize with otRound, as fontTools' floatToFixed does.
 */

/** fontTools.misc.roundTools.otRound: round half up. */
export function otRound(value: number): number {
  return Math.floor(value + 0.5);
}

function checkRange(value: number, min: number, max: number, kind: string): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${kind} out of range: ${value}`);
  }
}

export class Writer {
  #data: Uint8Array;
  #view: DataView;
  #length = 0;

  constructor(initialCapacity = 1024) {
    this.#data = new Uint8Array(initialCapacity);
    this.#view = new DataView(this.#data.buffer);
  }

  get length(): number {
    return this.#length;
  }

  #reserve(size: number): number {
    const at = this.#length;
    const end = at + size;
    if (end > this.#data.length) {
      let capacity = this.#data.length * 2;
      while (capacity < end) capacity *= 2;
      const data = new Uint8Array(capacity);
      data.set(this.#data.subarray(0, at));
      this.#data = data;
      this.#view = new DataView(data.buffer);
    }
    this.#length = end;
    return at;
  }

  u8(value: number): this {
    checkRange(value, 0, 0xff, 'u8');
    const at = this.#reserve(1);
    this.#data[at] = value;
    return this;
  }

  u16(value: number): this {
    checkRange(value, 0, 0xffff, 'u16');
    const at = this.#reserve(2);
    this.#view.setUint16(at, value);
    return this;
  }

  i16(value: number): this {
    checkRange(value, -0x8000, 0x7fff, 'i16');
    const at = this.#reserve(2);
    this.#view.setInt16(at, value);
    return this;
  }

  u32(value: number): this {
    checkRange(value, 0, 0xffffffff, 'u32');
    const at = this.#reserve(4);
    this.#view.setUint32(at, value);
    return this;
  }

  i32(value: number): this {
    checkRange(value, -0x80000000, 0x7fffffff, 'i32');
    const at = this.#reserve(4);
    this.#view.setInt32(at, value);
    return this;
  }

  fixed(value: number): this {
    return this.i32(otRound(value * 0x10000));
  }

  f2dot14(value: number): this {
    return this.i16(otRound(value * 0x4000));
  }

  tag(tag: string): this {
    if (!/^[\x20-\x7e]{4}$/.test(tag)) throw new RangeError(`Invalid tag: "${tag}"`);
    const at = this.#reserve(4);
    for (let i = 0; i < 4; i++) this.#data[at + i] = tag.charCodeAt(i);
    return this;
  }

  bytes(bytes: Uint8Array): this {
    const at = this.#reserve(bytes.length);
    this.#data.set(bytes, at);
    return this;
  }

  align(multiple: number): this {
    const pad = (multiple - (this.#length % multiple)) % multiple;
    const at = this.#reserve(pad);
    this.#data.fill(0, at, this.#length);
    return this;
  }

  patchU16(at: number, value: number): this {
    checkRange(at, 0, this.#length - 2, 'patch position');
    checkRange(value, 0, 0xffff, 'u16');
    this.#view.setUint16(at, value);
    return this;
  }

  patchU32(at: number, value: number): this {
    checkRange(at, 0, this.#length - 4, 'patch position');
    checkRange(value, 0, 0xffffffff, 'u32');
    this.#view.setUint32(at, value);
    return this;
  }

  reset(): this {
    this.#length = 0;
    return this;
  }

  view(): Uint8Array {
    return this.#data.subarray(0, this.#length);
  }

  finish(): Uint8Array {
    return this.#data.slice(0, this.#length);
  }
}
