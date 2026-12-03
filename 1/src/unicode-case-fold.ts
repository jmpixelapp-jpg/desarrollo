import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
/**
 * Project-owned Unicode Full Case Folding (Unicode 18.0.0).
 * Matching keys only: callers retain the original graphemes and source offsets.
 */
import {
  DEFAULT_CASE_FOLD_ENTRIES,
  TURKIC_CASE_FOLD_OVERRIDES,
  UNICODE_CASE_FOLD_DATA_VERSION
} from "./unicode-case-fold-data.js";

export { UNICODE_CASE_FOLD_DATA_VERSION };
export type UnicodeCaseFoldMode = "default" | "turkic";

function lookup(codePoint: number, entries: readonly (readonly [number, string])[]): string | undefined {
  let low = 0;
  let high = entries.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const entry = entries[middle]!;
    if (codePoint < entry[0]) high = middle - 1;
    else if (codePoint > entry[0]) low = middle + 1;
    else return entry[1];
  }
  return undefined;
}

/**
 * Applies Unicode full case folding. The Turkic mode applies only the two
 * locale-specific T mappings; all other code points use the default C/F map.
 * NFC is applied at the boundary for stable matching across canonically
 * equivalent spellings. This result must never replace the original source.
 */
export function foldUnicodeCase(value: string, mode: UnicodeCaseFoldMode = "default"): string {
  if (mode !== "default" && mode !== "turkic") {
    throw new RangeError("El modo de Full Case Folding debe ser default o turkic.");
  }
  let output = "";
  for (const character of normalizeUnicodeCanonical(value, "NFC")) {
    const codePoint = character.codePointAt(0)!;
    const mapping = mode === "turkic"
      ? lookup(codePoint, TURKIC_CASE_FOLD_OVERRIDES) ?? lookup(codePoint, DEFAULT_CASE_FOLD_ENTRIES)
      : lookup(codePoint, DEFAULT_CASE_FOLD_ENTRIES);
    output += mapping ?? character;
  }
  return normalizeUnicodeCanonical(output, "NFC");
}
