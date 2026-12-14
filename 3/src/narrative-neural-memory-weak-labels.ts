/**
 * Project-owned weak supervision for lexical continuity across explicit chapters.
 *
 * This is a lexical-recurrence proxy, not semantic entity resolution or human gold.
 * It operates only on source text already admitted by the repository rights gate.
 */
const NO_SPACE_SCRIPTS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const LETTER_OR_NUMBER = /[\p{L}\p{N}]/u;

function normalizedCharacters(text: string): string[] {
  return [...text.normalize("NFKC").toLowerCase()].filter(character => LETTER_OR_NUMBER.test(character));
}

function countNgrams(characters: string[], size: number): Map<string, number> {
  const counts = new Map();
  for (let index = 0; index + size <= characters.length; index += 1) {
    const gram = characters.slice(index, index + size).join("");
    counts.set(gram, Math.min(4, (counts.get(gram) ?? 0) + 1));
  }
  return counts;
}

function countWords(text: string): Map<string, number> {
  const counts = new Map();
  for (const word of text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]{5,}/gu) ?? []) {
    counts.set(word, Math.min(4, (counts.get(word) ?? 0) + 1));
  }
  return counts;
}

/**
 * Returns true only when the current span repeats a distinctive lexical anchor
 * from an explicitly ordered prior chapter. The thresholds are fixed in code
 * and are not fitted against calibration or test outcomes.
 */
export function hasCrossChapterLexicalAnchor(priorText: string | null | undefined, currentText: string | null | undefined): boolean {
  if (typeof priorText !== "string" || typeof currentText !== "string" ||
      priorText.trim().length === 0 || currentText.trim().length === 0) return false;

  const prior = priorText.slice(-50000);
  const current = currentText.slice(0, 20000);
  const priorWords = countWords(prior);
  const currentWords = countWords(current);
  let sharedLongWords = 0;
  for (const [word, currentCount] of currentWords) {
    const priorCount = priorWords.get(word) ?? 0;
    if (currentCount <= 2 && priorCount > 0 && priorCount <= 2) {
      sharedLongWords += 1;
      if (word.length >= 8 || sharedLongWords >= 2) return true;
    }
  }

  const noSpaceScript = NO_SPACE_SCRIPTS.test(current);
  const ngramSize = noSpaceScript ? 2 : 3;
  const maximumFrequency = noSpaceScript ? 1 : 2;
  const minimumSharedNgrams = noSpaceScript ? 2 : 4;
  const priorNgrams = countNgrams(normalizedCharacters(prior), ngramSize);
  const currentNgrams = countNgrams(normalizedCharacters(current), ngramSize);
  let sharedNgrams = 0;
  for (const [gram, currentCount] of currentNgrams) {
    const priorCount = priorNgrams.get(gram) ?? 0;
    if (currentCount <= maximumFrequency && priorCount > 0 && priorCount <= maximumFrequency) {
      sharedNgrams += 1;
      if (sharedNgrams >= minimumSharedNgrams) return true;
    }
  }
  return false;
}
