/**
 * Resolve whether the pinned IndicCorpV2 CC0 subset should be included.
 * The default is enabled: the immutable public subset is independent of
 * Tatoeba/Wikisource. Set DATA30_ENABLE_INDICCORP_V2_TRAINING=0 to opt out.
 * Legacy combined runs remain compatible without requiring the other sources.
 */
export function isIndicCorpV2TrainingRequested(environment = process.env) {
  const requested = environment.DATA30_ENABLE_INDICCORP_V2_TRAINING;
  if (requested !== undefined && requested !== "" && requested !== "0" && requested !== "1") {
    throw new TypeError("DATA30_ENABLE_INDICCORP_V2_TRAINING debe ser 0 o 1.");
  }
  return requested !== "0";
}
