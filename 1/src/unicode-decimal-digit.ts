import {
  UNICODE_DECIMAL_DIGIT_CODE_POINT_RANGES,
  UNICODE_DECIMAL_DIGIT_DATA_VERSION
} from "./unicode-decimal-digit-data.js";

export const UNICODE_DECIMAL_DIGIT_UNICODE_VERSION = UNICODE_DECIMAL_DIGIT_DATA_VERSION;

export function isUnicodeDecimalDigitCodePoint(codePoint: number): boolean {
  if (!Number.isSafeInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) return false;
  let low = 0;
  let high = UNICODE_DECIMAL_DIGIT_CODE_POINT_RANGES.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const range = UNICODE_DECIMAL_DIGIT_CODE_POINT_RANGES[middle]!;
    if (codePoint < range[0]) high = middle - 1;
    else if (codePoint > range[1]) low = middle + 1;
    else return true;
  }
  return false;
}

export function isUnicodeDecimalDigitSequence(value: string): boolean {
  if (typeof value !== "string" || value.length === 0) return false;
  for (const scalar of value) {
    const codePoint = scalar.codePointAt(0);
    if (codePoint === undefined || !isUnicodeDecimalDigitCodePoint(codePoint)) return false;
  }
  return true;
}
