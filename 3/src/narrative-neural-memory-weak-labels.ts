/**
 * Project-owned weak supervision for lexical continuity across explicitly
 * ordered prior narrative context. Inputs are the exact tokens selected by the model sampler.
 *
 * This is a lexical-recurrence proxy, not semantic entity resolution or human gold.
 * It operates only on source text already admitted by the repository rights gate.
 */
const NO_SPACE_LANGUAGES = new Set(["zh", "ja", "th", "lo", "km", "my"]);

function lexicalLength(token: string): number {
  // Count Unicode letters/numbers, not UTF-16 code units or combining marks.
  return [...token.replace(/\p{M}/gu, "")].length;
}

function normalizeToken(token: string, locale: string): string {
  const normalized = token.normalize("NFKC");
  let folded: string;
  try {
    const canonicalLocale = Intl.getCanonicalLocales(locale)[0];
    folded = canonicalLocale ? normalized.toLocaleLowerCase(canonicalLocale) : normalized.toLowerCase();
  } catch {
    // Invalid locale tags fall back deterministically without blocking the package.
    folded = normalized.toLowerCase();
  }
  return folded.replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

/**
 * Returns true only when sampled current tokens repeat a distinctive token
 * from the exact sampled prior context used by the recurrent encoder. Word boundaries come from the engine's own
 * Intl.Segmenter tokenizer, so CJK/Thai do not need whitespace assumptions.
 */
export function hasPriorContextLexicalAnchor(
  priorTokens: readonly string[],
  currentTokens: readonly string[],
  locale: string
): boolean {
  if (!Array.isArray(priorTokens) || !Array.isArray(currentTokens) ||
      priorTokens.length === 0 || currentTokens.length === 0) return false;

  const baseLanguage = locale.toLowerCase().split("-")[0] ?? locale.toLowerCase();
  const noSpaceScript = NO_SPACE_LANGUAGES.has(baseLanguage);
  const minimumLength = noSpaceScript ? 2 : 5;
  const maximumFrequency = noSpaceScript ? 1 : 2;
  const priorCounts = new Map<string, number>();
  const currentCounts = new Map<string, number>();

  for (const rawToken of priorTokens) {
    const token = normalizeToken(rawToken, locale);
    if (lexicalLength(token) < minimumLength) continue;
    priorCounts.set(token, Math.min(4, (priorCounts.get(token) ?? 0) + 1));
  }
  for (const rawToken of currentTokens) {
    const token = normalizeToken(rawToken, locale);
    if (lexicalLength(token) < minimumLength) continue;
    currentCounts.set(token, Math.min(4, (currentCounts.get(token) ?? 0) + 1));
  }

  let sharedDistinctiveTokens = 0;
  for (const [token, currentCount] of currentCounts) {
    const priorCount = priorCounts.get(token) ?? 0;
    if (currentCount > maximumFrequency || priorCount === 0 || priorCount > maximumFrequency) continue;
    sharedDistinctiveTokens += 1;
    // One long token may be a generic name or topic word. Require two
    // independent, distinctive anchors before weakly asserting continuity.
    if (sharedDistinctiveTokens >= 2) return true;
  }
  return false;
}
