/**
 * Compatible cubic-to-quadratic conversion of one glyph across its masters.
 *
 * API: cubicToQuadratic(masters, tolerance = 1): QuadContour[][], where masters[m] lists master m's
 * contours. Contract: segment j of contour i is converted jointly in every master with
 * curvesToQuadratic, so all masters share one on/off pattern; lines stay lines; start points and
 * contour direction are kept. Tolerance is the maximum deviation in font units (fontmake uses
 * UPM / 1000). Throws when masters differ in contour count, segment count or segment type, or when
 * a contour does not end exactly at its start.
 */

import type { CubicContour, Point, QuadContour } from '../sfnt/types.ts';
import { appendCurvesOffPoints, type Cubic } from './cu2qu.ts';

/** Per contour, marks segments that collapse to `p0 == c1 == c2 == to` across every master. */
export function zeroSegments(masters: readonly (readonly CubicContour[])[]): Uint8Array[] {
  const masterCount = masters.length;
  const contourCount = masters[0]?.length ?? 0;
  const masks: Uint8Array[] = new Array(contourCount);
  for (let c = 0; c < contourCount; c++) {
    const segmentCount = masters[0][c].segments.length;
    const mask = new Uint8Array(segmentCount);
    let active = 0;
    for (let s = 0; s < segmentCount; s++) {
      let allZero = true;
      for (let m = 0; m < masterCount; m++) {
        const segs = masters[m][c].segments;
        const p0 = s === 0 ? masters[m][c].start : segs[s - 1].to;
        const seg = segs[s];
        if (
          seg.type !== 'cubic' ||
          Math.abs(seg.c1.x - p0.x) > 1e-9 ||
          Math.abs(seg.c1.y - p0.y) > 1e-9 ||
          Math.abs(seg.c2.x - p0.x) > 1e-9 ||
          Math.abs(seg.c2.y - p0.y) > 1e-9 ||
          Math.abs(seg.to.x - p0.x) > 1e-9 ||
          Math.abs(seg.to.y - p0.y) > 1e-9
        ) {
          allZero = false;
          break;
        }
      }
      if (allZero) mask[s] = 1;
      else active++;
    }
    if (active === 0) mask.fill(0);
    masks[c] = mask;
  }
  return masks;
}

export function cubicToQuadratic(masters: readonly (readonly CubicContour[])[], tolerance = 1): QuadContour[][] {
  const masterCount = masters.length;
  const contourCount = masters[0]?.length ?? 0;
  for (let m = 0; m < masterCount; m++) {
    const contours = masters[m];
    if (contours.length !== contourCount) {
      throw new Error(`cubicToQuadratic: master ${m} has ${contours.length} contours, master 0 has ${contourCount}`);
    }
  }
  const masks = zeroSegments(masters);
  const errors = new Array<number>(masterCount).fill(tolerance);
  const result: QuadContour[][] = Array.from({ length: masterCount }, () => new Array<QuadContour>(contourCount));
  const pens = new Array<Point>(masterCount);
  const zeroPt: Point = { x: 0, y: 0 };
  const curves = Array.from({ length: masterCount }, (): [Point, Point, Point, Point] => [zeroPt, zeroPt, zeroPt, zeroPt]);

  for (let c = 0; c < contourCount; c++) {
    const segmentCount = masters[0][c].segments.length;
    const quads = new Array<QuadContour>(masterCount);
    for (let m = 0; m < masterCount; m++) {
      const { start, segments } = masters[m][c];
      if (segments.length !== segmentCount) {
        throw new Error(`cubicToQuadratic: contour ${c} has ${segments.length} segments in master ${m}, ${segmentCount} in master 0`);
      }
      const end = segments.length ? segments[segments.length - 1].to : start;
      if (end.x !== start.x || end.y !== start.y) {
        throw new Error(`cubicToQuadratic: contour ${c} of master ${m} does not end at its start point`);
      }
      quads[m] = [{ x: start.x, y: start.y, on: true }];
      pens[m] = start;
    }

    const zeroCubic = masks[c];
    let lastActive = -1;
    for (let s = 0; s < segmentCount; s++) if (!zeroCubic[s]) lastActive = s;

    for (let s = 0; s < segmentCount; s++) {
      if (zeroCubic[s] && lastActive >= 0) continue;
      const type0 = masters[0][c].segments[s].type;
      const isCubic = type0 === 'cubic';
      for (let m = 0; m < masterCount; m++) {
        const segment = masters[m][c].segments[s];
        if (segment.type !== type0) {
          throw new Error(
            `cubicToQuadratic: segment ${s} of contour ${c} is a ${segment.type} in master ${m}, a ${type0} in master 0`,
          );
        }
        if (segment.type === 'cubic') {
          const slot = curves[m];
          slot[0] = pens[m];
          slot[1] = segment.c1;
          slot[2] = segment.c2;
          slot[3] = segment.to;
        }
      }
      if (isCubic) appendCurvesOffPoints(curves as unknown as Cubic[], errors, quads);
      const closing = lastActive >= 0 ? s === lastActive : s === segmentCount - 1;
      for (let m = 0; m < masterCount; m++) {
        const to = masters[m][c].segments[s].to;
        if (!closing) quads[m].push({ x: to.x, y: to.y, on: true });
        pens[m] = to;
      }
    }
    for (let m = 0; m < masterCount; m++) result[m][c] = quads[m];
  }
  return result;
}
