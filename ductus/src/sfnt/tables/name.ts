/**
 * name table, format 0, Windows Unicode English names only.
 *
 * API: new NameBook(); book.set(id, text) fixes a predefined ID; book.add(text) returns an ID
 * of 256 or more, reusing one already holding the same text; book.build(): Uint8Array.
 * Contract: records (3, 1, 0x409) in UTF-16BE, sorted by name ID.
 */

import { Writer } from '../binary.ts';

export class NameBook {
  #names = new Map<number, string>();
  #next = 256;

  set(id: number, text: string): number {
    this.#names.set(id, text);
    return id;
  }

  add(text: string): number {
    for (const [id, t] of this.#names) if (id >= 256 && t === text) return id;
    return this.set(this.#next++, text);
  }

  build(): Uint8Array {
    const records = [...this.#names].sort((a, b) => a[0] - b[0]);
    const storage = new Writer();
    const w = new Writer();
    w.u16(0).u16(records.length).u16(6 + 12 * records.length);
    for (const [id, text] of records) {
      const at = storage.length;
      for (let i = 0; i < text.length; i++) storage.u16(text.charCodeAt(i));
      w.u16(3).u16(1).u16(0x409).u16(id).u16(storage.length - at).u16(at);
    }
    return w.bytes(storage.finish()).finish();
  }
}
