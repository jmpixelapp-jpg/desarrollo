/**
 * Resolve whether the pinned IndicCorpV2 CC0 subset should be included.
 * It can run independently of Tatoeba/Wikisource; legacy combined runs remain
 * compatible when either prepared corpus is explicitly supplied.
 */
export function isIndicCorpV2TrainingRequested(environment = process.env) {
  return environment.DATA30_ENABLE_INDICCORP_V2_TRAINING === "1" ||
    Boolean(environment.COMPRENSION30_TATOEBA_PREPARED ||
      environment.COMPRENSION30_TATOEBA_REPORT ||
      environment.COMPRENSION30_EXTERNAL_PACKAGE);
}
