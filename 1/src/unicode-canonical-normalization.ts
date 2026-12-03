/**
 * Project-owned Unicode canonical normalization (NFC/NFD), pinned to UCD 18.0.0.
 * It never mutates source text and does not delegate normalization to ICU/CLDR
 * or platform-provided normalization engines.
 */
import {
  CANONICAL_COMPOSITION_ENTRIES,
  CANONICAL_DECOMPOSITION_ENTRIES,
  COMBINING_CLASS_ENTRIES,
  UNICODE_NORMALIZATION_DATA_VERSION
} from "./unicode-normalization-data.js";

export { UNICODE_NORMALIZATION_DATA_VERSION };
export type UnicodeCanonicalNormalizationForm = "NFC" | "NFD";

const S_BASE = 0xac00;
const L_BASE = 0x1100;
const V_BASE = 0x1161;
const T_BASE = 0x11a7;
const L_COUNT = 19;
const V_COUNT = 21;
const T_COUNT = 28;
const N_COUNT = V_COUNT * T_COUNT;
const S_COUNT = L_COUNT * N_COUNT;
const CODE_POINT_CHUNK_SIZE = 0x2000;

function canonicalDecomposition(codePoint: number): readonly number[] | undefined {
  let low = 0;
  let high = CANONICAL_DECOMPOSITION_ENTRIES.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const entry = CANONICAL_DECOMPOSITION_ENTRIES[middle]!;
    if (codePoint < entry[0]) high = middle - 1;
    else if (codePoint > entry[0]) low = middle + 1;
    else return entry[1];
  }
  return undefined;
}

function canonicalCombiningClass(codePoint: number): number {
  let low = 0;
  let high = COMBINING_CLASS_ENTRIES.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const entry = COMBINING_CLASS_ENTRIES[middle]!;
    if (codePoint < entry[0]) high = middle - 1;
    else if (codePoint > entry[0]) low = middle + 1;
    else return entry[1];
  }
  return 0;
}

function canonicalComposition(starter: number, combining: number): number | undefined {
  // Hangul composition is algorithmic and is not listed in UnicodeData.txt.
  const lIndex = starter - L_BASE;
  const vIndex = combining - V_BASE;
  if (lIndex >= 0 && lIndex < L_COUNT && vIndex >= 0 && vIndex < V_COUNT) {
    return S_BASE + (lIndex * V_COUNT + vIndex) * T_COUNT;
  }

  const sIndex = starter - S_BASE;
  const tIndex = combining - T_BASE;
  if (sIndex >= 0 && sIndex < S_COUNT && sIndex % T_COUNT === 0 &&
      tIndex > 0 && tIndex < T_COUNT) {
    return starter + tIndex;
  }

  let low = 0;
  let high = CANONICAL_COMPOSITION_ENTRIES.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const entry = CANONICAL_COMPOSITION_ENTRIES[middle]!;
    if (starter < entry[0] || (starter === entry[0] && combining < entry[1])) {
      high = middle - 1;
    } else if (starter > entry[0] || (starter === entry[0] && combining > entry[1])) {
      low = middle + 1;
    } else {
      return entry[2];
    }
  }
  return undefined;
}

function appendCanonicalDecomposition(codePoint: number, output: number[]): void {
  // Hangul syllables have algorithmic canonical decompositions.
  const sIndex = codePoint - S_BASE;
  if (sIndex >= 0 && sIndex < S_COUNT) {
    output.push(L_BASE + Math.floor(sIndex / N_COUNT));
    output.push(V_BASE + Math.floor((sIndex % N_COUNT) / T_COUNT));
    const tIndex = sIndex % T_COUNT;
    if (tIndex !== 0) output.push(T_BASE + tIndex);
    return;
  }

  const mapping = canonicalDecomposition(codePoint);
  if (mapping === undefined) {
    output.push(codePoint);
    return;
  }
  for (const mappedCodePoint of mapping) {
    appendCanonicalDecomposition(mappedCodePoint, output);
  }
}

/**
 * Canonical ordering is stable within each run of non-starters. Bucketing by
 * combining class keeps pathological long mark runs O(n + 255), not O(n²).
 */
function canonicalOrder(codePoints: readonly number[]): number[] {
  const output: number[] = [];
  let buckets: Map<number, number[]> | null = null;

  const flush = (): void => {
    if (buckets === null) return;
    const classes = [...buckets.keys()].sort((a, b) => a - b);
    for (const combiningClass of classes) {
      const values = buckets.get(combiningClass)!;
      for (const codePoint of values) output.push(codePoint);
    }
    buckets = null;
  };

  for (const codePoint of codePoints) {
    const combiningClass = canonicalCombiningClass(codePoint);
    if (combiningClass === 0) {
      flush();
      output.push(codePoint);
      continue;
    }
    if (buckets === null) buckets = new Map();
    const values = buckets.get(combiningClass);
    if (values === undefined) buckets.set(combiningClass, [codePoint]);
    else values.push(codePoint);
  }
  flush();
  return output;
}

function canonicalCompose(codePoints: readonly number[]): number[] {
  const output: number[] = [];
  let starterPosition = -1;
  let starterCodePoint = 0;
  let previousCombiningClass = 0;

  for (const codePoint of codePoints) {
    const currentCombiningClass = canonicalCombiningClass(codePoint);
    if (starterPosition >= 0 &&
        (previousCombiningClass === 0 || previousCombiningClass < currentCombiningClass)) {
      const composite = canonicalComposition(starterCodePoint, codePoint);
      if (composite !== undefined) {
        output[starterPosition] = composite;
        starterCodePoint = composite;
        // A successful composition does not change the blocking class.
        continue;
      }
    }

    output.push(codePoint);
    if (currentCombiningClass === 0) {
      starterPosition = output.length - 1;
      starterCodePoint = codePoint;
    }
    previousCombiningClass = currentCombiningClass;
  }
  return output;
}

function codePointsToString(codePoints: readonly number[]): string {
  let output = "";
  for (let offset = 0; offset < codePoints.length; offset += CODE_POINT_CHUNK_SIZE) {
    output += String.fromCodePoint(...codePoints.slice(offset, offset + CODE_POINT_CHUNK_SIZE));
  }
  return output;
}

/**
 * Returns NFC or NFD using the project's pinned Unicode 18.0.0 data.
 * Ill-formed UTF-16 code units are preserved unchanged; callers that require
 * well-formed source text must validate it at their document boundary.
 */
export function normalizeUnicodeCanonical(
  value: string,
  form: UnicodeCanonicalNormalizationForm = "NFC"
): string {
  if (typeof value !== "string") throw new TypeError("value debe ser una cadena.");
  if (form !== "NFC" && form !== "NFD") {
    throw new RangeError("Solo se admiten las formas canónicas NFC y NFD.");
  }

  const decomposed: number[] = [];
  for (const character of value) {
    appendCanonicalDecomposition(character.codePointAt(0)!, decomposed);
  }
  const ordered = canonicalOrder(decomposed);
  return codePointsToString(form === "NFC" ? canonicalCompose(ordered) : ordered);
}
