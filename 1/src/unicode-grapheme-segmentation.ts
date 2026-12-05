/**
 * Project-owned Extended Grapheme Cluster segmentation.
 * Implements UAX #29 rules GB3–GB13 using pinned Unicode 18.0.0 data.
 * Offsets are UTF-16 code units; source text is never normalized or modified.
 */
import {
  EXTENDED_PICTOGRAPHIC_RANGES,
  GCB,
  GRAPHEME_BREAK_RANGES,
  INCB,
  INDIC_CONJUNCT_BREAK_RANGES,
  UNICODE_GRAPHEME_DATA_VERSION
} from "./unicode-grapheme-data.js";

export const UNICODE_GRAPHEME_SEGMENTATION_ENGINE_VERSION = "0.1.1" as const;
export const UNICODE_GRAPHEME_SEGMENTATION_UNICODE_VERSION = UNICODE_GRAPHEME_DATA_VERSION;

export interface UnicodeGraphemeSegmentation {
  readonly boundariesUtf16: readonly number[];
  readonly graphemeCount: number;
  readonly codePointCount: number;
  readonly maxGraphemeLengthUtf16: number;
}

function lookupRangeProperty(codePoint: number, ranges: readonly number[]): number {
  let low = 0;
  let high = ranges.length / 3 - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const offset = middle * 3;
    const start = ranges[offset]!;
    const end = ranges[offset + 1]!;
    if (codePoint < start) high = middle - 1;
    else if (codePoint > end) low = middle + 1;
    else return ranges[offset + 2]!;
  }
  return 0;
}

function isExtendedPictographic(codePoint: number): boolean {
  const ranges = EXTENDED_PICTOGRAPHIC_RANGES;
  let low = 0;
  let high = ranges.length / 2 - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const offset = middle * 2;
    const start = ranges[offset]!;
    const end = ranges[offset + 1]!;
    if (codePoint < start) high = middle - 1;
    else if (codePoint > end) low = middle + 1;
    else return true;
  }
  return false;
}

function isControl(value: number): boolean {
  return value === GCB.CR || value === GCB.LF || value === GCB.Control;
}

function shouldBreak(
  index: number,
  gcb: Uint8Array,
  incb: Uint8Array,
  pictographic: Uint8Array,
  regionalIndicatorsBefore: number
): boolean {
  const previous = gcb[index - 1]!;
  const current = gcb[index]!;

  // GB3: CR × LF. GB4/GB5: break around controls.
  if (previous === GCB.CR && current === GCB.LF) return false;
  if (isControl(previous) || isControl(current)) return true;

  // GB6–GB8: Hangul syllable composition.
  if (previous === GCB.L && (current === GCB.L || current === GCB.V || current === GCB.LV || current === GCB.LVT)) return false;
  if ((previous === GCB.LV || previous === GCB.V) && (current === GCB.V || current === GCB.T)) return false;
  if ((previous === GCB.LVT || previous === GCB.T) && current === GCB.T) return false;

  // GB9/GB9a/GB9b.
  if (current === GCB.Extend || current === GCB.ZWJ || current === GCB.SpacingMark) return false;
  if (previous === GCB.Prepend) return false;

  // GB9c (UAX #29 revision 49): InCB=Linker InCB=Extend* × InCB=Consonant.
  // Unicode 18 removed the previous requirement for an earlier consonant.
  if (incb[index] === INCB.Consonant) {
    let cursor = index - 1;
    while (cursor >= 0 && incb[cursor] === INCB.Extend) cursor--;
    if (cursor >= 0 && incb[cursor] === INCB.Linker) return false;
  }

  // GB11: Extended_Pictographic Extend* ZWJ × Extended_Pictographic.
  if (pictographic[index] === 1 && previous === GCB.ZWJ) {
    let cursor = index - 2;
    while (cursor >= 0 && gcb[cursor] === GCB.Extend) cursor--;
    if (cursor >= 0 && pictographic[cursor] === 1) return false;
  }

  // GB12/GB13: pair regional indicators from the start of each RI run.
  // The caller maintains this count incrementally, avoiding a backwards scan
  // for every RI in long flag sequences.
  if (previous === GCB.RegionalIndicator && current === GCB.RegionalIndicator &&
      regionalIndicatorsBefore % 2 === 1) {
    return false;
  }

  // GB999.
  return true;
}

/** Segment a well-formed UTF-16 string; the caller owns text and grapheme budgets. */
export function segmentExtendedGraphemes(text: string, maxClusters: number): UnicodeGraphemeSegmentation | null {
  if (typeof text !== "string" || !Number.isSafeInteger(maxClusters) || maxClusters < 0) return null;
  let codePointCount = 0;
  for (let offset = 0; offset < text.length; ) {
    const first = text.charCodeAt(offset);
    if (first >= 0xd800 && first <= 0xdbff) {
      const second = text.charCodeAt(offset + 1);
      if (!(second >= 0xdc00 && second <= 0xdfff)) return null;
      offset += 2;
    } else {
      if (first >= 0xdc00 && first <= 0xdfff) return null;
      offset += 1;
    }
    codePointCount++;
  }
  if (codePointCount === 0) {
    return Object.freeze({
      boundariesUtf16: Object.freeze([0]), graphemeCount: 0, codePointCount: 0, maxGraphemeLengthUtf16: 0
    });
  }

  const offsets = new Uint32Array(codePointCount);
  const gcb = new Uint8Array(codePointCount);
  const incb = new Uint8Array(codePointCount);
  const pictographic = new Uint8Array(codePointCount);

  let index = 0;
  for (let offset = 0; offset < text.length; ) {
    const point = text.codePointAt(offset)!;
    offsets[index] = offset;
    gcb[index] = lookupRangeProperty(point, GRAPHEME_BREAK_RANGES);
    incb[index] = lookupRangeProperty(point, INDIC_CONJUNCT_BREAK_RANGES);
    pictographic[index] = isExtendedPictographic(point) ? 1 : 0;
    offset += point > 0xffff ? 2 : 1;
    index++;
  }

  const boundaries = [0];
  // Number of contiguous Regional_Indicator code points immediately before
  // the current position. Maintaining it once makes GB12/GB13 linear-time.
  let regionalIndicatorsBefore = gcb[0] === GCB.RegionalIndicator ? 1 : 0;
  for (let current = 1; current < codePointCount; current++) {
    if (shouldBreak(current, gcb, incb, pictographic, regionalIndicatorsBefore)) {
      boundaries.push(offsets[current]!);
      if (boundaries.length > maxClusters) return null;
    }

    if (gcb[current] === GCB.RegionalIndicator) {
      regionalIndicatorsBefore = gcb[current - 1] === GCB.RegionalIndicator
        ? regionalIndicatorsBefore + 1
        : 1;
    } else {
      regionalIndicatorsBefore = 0;
    }
  }
  boundaries.push(text.length);

  const graphemeCount = boundaries.length - 1;
  if (graphemeCount > maxClusters) return null;
  let maxGraphemeLengthUtf16 = 0;
  for (let i = 1; i < boundaries.length; i++) {
    maxGraphemeLengthUtf16 = Math.max(maxGraphemeLengthUtf16, boundaries[i]! - boundaries[i - 1]!);
  }

  return Object.freeze({
    boundariesUtf16: Object.freeze(boundaries),
    graphemeCount,
    codePointCount,
    maxGraphemeLengthUtf16
  });
}
