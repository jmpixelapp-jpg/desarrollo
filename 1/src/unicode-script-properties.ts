import {
  UNICODE_LETTER_CODE_POINT_RANGES,
  UNICODE_SUPPORTED_SCRIPT_CODE_POINT_RANGES,
  UNICODE_SCRIPT_PROFILE_DATA_VERSION,
  type UnicodeSupportedScriptCode
} from "./unicode-script-profile-data.js";

export const UNICODE_SCRIPT_PROPERTY_DATA_VERSION = UNICODE_SCRIPT_PROFILE_DATA_VERSION;

export function isUnicodeLetterCodePoint(codePoint: number): boolean {
  if (!Number.isSafeInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) return false;
  let low = 0;
  let high = UNICODE_LETTER_CODE_POINT_RANGES.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const range = UNICODE_LETTER_CODE_POINT_RANGES[middle]!;
    if (codePoint < range[0]) high = middle - 1;
    else if (codePoint > range[1]) low = middle + 1;
    else return true;
  }
  return false;
}

export function getUnicodeScriptForCodePoint(codePoint: number): UnicodeSupportedScriptCode | null {
  if (!Number.isSafeInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) return null;
  let low = 0;
  let high = UNICODE_SUPPORTED_SCRIPT_CODE_POINT_RANGES.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const range = UNICODE_SUPPORTED_SCRIPT_CODE_POINT_RANGES[middle]!;
    if (codePoint < range[0]) high = middle - 1;
    else if (codePoint > range[1]) low = middle + 1;
    else return range[2];
  }
  return null;
}
