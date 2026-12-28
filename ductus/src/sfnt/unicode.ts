/**
 * OS/2 coverage bits for a set of code points.
 *
 * API: unicodeRangeBits(codePoints) and codePageBits(codePoints) return bit numbers for
 * ulUnicodeRange1–4 and ulCodePageRange1–2. Contract: ports of fontTools' intersectUnicodeRanges
 * (OpenType 1.7 block ranges; bit 57 for any non-BMP code point) and calcCodePageRanges (FontForge's
 * marker-character heuristic), the latter falling back to bit 0 (Latin 1) when nothing matches.
 */

// Block ranges as [start, end, bit] triples, sorted by start and non-overlapping.
const RANGES = [
  0x0, 0x7F, 0, 0x80, 0xFF, 1, 0x100, 0x17F, 2, 0x180, 0x24F, 3, 0x250, 0x2AF, 4,
  0x2B0, 0x2FF, 5, 0x300, 0x36F, 6, 0x370, 0x3FF, 7, 0x400, 0x4FF, 9, 0x500, 0x52F, 9,
  0x530, 0x58F, 10, 0x590, 0x5FF, 11, 0x600, 0x6FF, 13, 0x700, 0x74F, 71,
  0x750, 0x77F, 13, 0x780, 0x7BF, 72, 0x7C0, 0x7FF, 14, 0x900, 0x97F, 15,
  0x980, 0x9FF, 16, 0xA00, 0xA7F, 17, 0xA80, 0xAFF, 18, 0xB00, 0xB7F, 19,
  0xB80, 0xBFF, 20, 0xC00, 0xC7F, 21, 0xC80, 0xCFF, 22, 0xD00, 0xD7F, 23,
  0xD80, 0xDFF, 73, 0xE00, 0xE7F, 24, 0xE80, 0xEFF, 25, 0xF00, 0xFFF, 70,
  0x1000, 0x109F, 74, 0x10A0, 0x10FF, 26, 0x1100, 0x11FF, 28, 0x1200, 0x137F, 75,
  0x1380, 0x139F, 75, 0x13A0, 0x13FF, 76, 0x1400, 0x167F, 77, 0x1680, 0x169F, 78,
  0x16A0, 0x16FF, 79, 0x1700, 0x171F, 84, 0x1720, 0x173F, 84, 0x1740, 0x175F, 84,
  0x1760, 0x177F, 84, 0x1780, 0x17FF, 80, 0x1800, 0x18AF, 81, 0x1900, 0x194F, 93,
  0x1950, 0x197F, 94, 0x1980, 0x19DF, 95, 0x19E0, 0x19FF, 80, 0x1A00, 0x1A1F, 96,
  0x1B00, 0x1B7F, 27, 0x1B80, 0x1BBF, 112, 0x1C00, 0x1C4F, 113, 0x1C50, 0x1C7F, 114,
  0x1D00, 0x1D7F, 4, 0x1D80, 0x1DBF, 4, 0x1DC0, 0x1DFF, 6, 0x1E00, 0x1EFF, 29,
  0x1F00, 0x1FFF, 30, 0x2000, 0x206F, 31, 0x2070, 0x209F, 32, 0x20A0, 0x20CF, 33,
  0x20D0, 0x20FF, 34, 0x2100, 0x214F, 35, 0x2150, 0x218F, 36, 0x2190, 0x21FF, 37,
  0x2200, 0x22FF, 38, 0x2300, 0x23FF, 39, 0x2400, 0x243F, 40, 0x2440, 0x245F, 41,
  0x2460, 0x24FF, 42, 0x2500, 0x257F, 43, 0x2580, 0x259F, 44, 0x25A0, 0x25FF, 45,
  0x2600, 0x26FF, 46, 0x2700, 0x27BF, 47, 0x27C0, 0x27EF, 38, 0x27F0, 0x27FF, 37,
  0x2800, 0x28FF, 82, 0x2900, 0x297F, 37, 0x2980, 0x29FF, 38, 0x2A00, 0x2AFF, 38,
  0x2B00, 0x2BFF, 37, 0x2C00, 0x2C5F, 97, 0x2C60, 0x2C7F, 29, 0x2C80, 0x2CFF, 8,
  0x2D00, 0x2D2F, 26, 0x2D30, 0x2D7F, 98, 0x2D80, 0x2DDF, 75, 0x2DE0, 0x2DFF, 9,
  0x2E00, 0x2E7F, 31, 0x2E80, 0x2EFF, 59, 0x2F00, 0x2FDF, 59, 0x2FF0, 0x2FFF, 59,
  0x3000, 0x303F, 48, 0x3040, 0x309F, 49, 0x30A0, 0x30FF, 50, 0x3100, 0x312F, 51,
  0x3130, 0x318F, 52, 0x3190, 0x319F, 59, 0x31A0, 0x31BF, 51, 0x31C0, 0x31EF, 61,
  0x31F0, 0x31FF, 50, 0x3200, 0x32FF, 54, 0x3300, 0x33FF, 55, 0x3400, 0x4DBF, 59,
  0x4DC0, 0x4DFF, 99, 0x4E00, 0x9FFF, 59, 0xA000, 0xA48F, 83, 0xA490, 0xA4CF, 83,
  0xA500, 0xA63F, 12, 0xA640, 0xA69F, 9, 0xA700, 0xA71F, 5, 0xA720, 0xA7FF, 29,
  0xA800, 0xA82F, 100, 0xA840, 0xA87F, 53, 0xA880, 0xA8DF, 115, 0xA900, 0xA92F, 116,
  0xA930, 0xA95F, 117, 0xAA00, 0xAA5F, 118, 0xAC00, 0xD7AF, 56, 0xD800, 0xDFFF, 57,
  0xE000, 0xF8FF, 60, 0xF900, 0xFAFF, 61, 0xFB00, 0xFB4F, 62, 0xFB50, 0xFDFF, 63,
  0xFE00, 0xFE0F, 91, 0xFE10, 0xFE1F, 65, 0xFE20, 0xFE2F, 64, 0xFE30, 0xFE4F, 65,
  0xFE50, 0xFE6F, 66, 0xFE70, 0xFEFF, 67, 0xFF00, 0xFFEF, 68, 0xFFF0, 0xFFFF, 69,
  0x10000, 0x1007F, 101, 0x10080, 0x100FF, 101, 0x10100, 0x1013F, 101,
  0x10140, 0x1018F, 102, 0x10190, 0x101CF, 119, 0x101D0, 0x101FF, 120,
  0x10280, 0x1029F, 121, 0x102A0, 0x102DF, 121, 0x10300, 0x1032F, 85,
  0x10330, 0x1034F, 86, 0x10380, 0x1039F, 103, 0x103A0, 0x103DF, 104,
  0x10400, 0x1044F, 87, 0x10450, 0x1047F, 105, 0x10480, 0x104AF, 106,
  0x10800, 0x1083F, 107, 0x10900, 0x1091F, 58, 0x10920, 0x1093F, 121,
  0x10A00, 0x10A5F, 108, 0x12000, 0x123FF, 110, 0x12400, 0x1247F, 110,
  0x1D000, 0x1D0FF, 88, 0x1D100, 0x1D1FF, 88, 0x1D200, 0x1D24F, 88,
  0x1D300, 0x1D35F, 109, 0x1D360, 0x1D37F, 111, 0x1D400, 0x1D7FF, 89,
  0x1F000, 0x1F02F, 122, 0x1F030, 0x1F09F, 122, 0x20000, 0x2A6DF, 59,
  0x2F800, 0x2FA1F, 61, 0xE0000, 0xE007F, 92, 0xE0100, 0xE01EF, 91,
  0xF0000, 0xFFFFD, 90, 0x100000, 0x10FFFD, 90,
];

export function unicodeRangeBits(codePoints: ReadonlySet<number>): Set<number> {
  const bits = new Set<number>();
  for (const cp of codePoints) {
    // Last range starting at or before cp.
    let lo = 0;
    let hi = RANGES.length / 3;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (RANGES[mid * 3] <= cp) lo = mid;
      else hi = mid;
    }
    if (cp <= RANGES[lo * 3 + 1]) bits.add(RANGES[lo * 3 + 2]);
    if (cp >= 0x10000 && cp < 0x110000) bits.add(57);
  }
  return bits;
}

export function codePageBits(codePoints: ReadonlySet<number>): Set<number> {
  const has = (char: string) => codePoints.has(char.codePointAt(0)!);
  const bits = new Set<number>();
  let hasAscii = true;
  for (let cp = 0x20; cp < 0x7e; cp++) hasAscii &&= codePoints.has(cp);
  const hasLineart = has('┤');

  for (const cp of codePoints) {
    const is = (char: string) => cp === char.codePointAt(0);
    if (is('Þ') && hasAscii) {
      bits.add(0); // Latin 1
    } else if (is('Ľ') && hasAscii) {
      bits.add(1); // Latin 2: Eastern Europe
      if (hasLineart) bits.add(58); // Latin 2
    } else if (is('Б')) {
      bits.add(2); // Cyrillic
      if (has('Ѕ') && hasLineart) bits.add(57); // IBM Cyrillic
      if (has('╜') && hasLineart) bits.add(49); // MS-DOS Russian
    } else if (is('Ά')) {
      bits.add(3); // Greek
      if (hasLineart && has('½')) bits.add(48); // IBM Greek
      if (hasLineart && has('√')) bits.add(60); // Greek, former 437 G
    } else if (is('İ') && hasAscii) {
      bits.add(4); // Turkish
      if (hasLineart) bits.add(56); // IBM Turkish
    } else if (is('א')) {
      bits.add(5); // Hebrew
      if (hasLineart && has('√')) bits.add(53); // Hebrew
    } else if (is('ر')) {
      bits.add(6); // Arabic
      if (has('√')) bits.add(51); // Arabic
      if (hasLineart) bits.add(61); // Arabic; ASMO 708
    } else if (is('ŗ') && hasAscii) {
      bits.add(7); // Windows Baltic
      if (hasLineart) bits.add(59); // MS-DOS Baltic
    } else if (is('₫') && hasAscii) {
      bits.add(8); // Vietnamese
    } else if (is('ๅ')) {
      bits.add(16); // Thai
    } else if (is('エ')) {
      bits.add(17); // JIS/Japan
    } else if (is('ㄅ')) {
      bits.add(18); // Chinese: Simplified
    } else if (is('ㄱ')) {
      bits.add(19); // Korean Wansung
    } else if (is('央')) {
      bits.add(20); // Chinese: Traditional
    } else if (is('곴')) {
      bits.add(21); // Korean Johab
    } else if (is('♥') && hasAscii) {
      bits.add(30); // OEM character set
    } else if (is('þ') && hasAscii && hasLineart) {
      bits.add(54); // MS-DOS Icelandic
    } else if (is('╚') && hasAscii) {
      bits.add(62); // WE/Latin 1
      bits.add(63); // US
    } else if (hasAscii && hasLineart && has('√')) {
      if (is('Å')) bits.add(50); // MS-DOS Nordic
      else if (is('é')) bits.add(52); // MS-DOS Canadian French
      else if (is('õ')) bits.add(55); // MS-DOS Portuguese
    }
  }
  if (hasAscii && has('‰') && has('∑')) bits.add(29); // Macintosh character set (US Roman)
  if (bits.size === 0) bits.add(0); // Latin 1 keeps the font usable in MS Word
  return bits;
}
