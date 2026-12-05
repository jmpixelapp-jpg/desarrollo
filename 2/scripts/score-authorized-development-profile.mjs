/**
 * DATA-195 — private statistical comparison against an audited DATA-194 profile.
 * This is a diagnostic reference score, never an automatic language/variant decision.
 */
import { createHash } from "node:crypto";

const REQUIRED_ORDERS = Object.freeze([1, 2, 3]);
const ORDER_WEIGHTS = Object.freeze({ 1: 0.2, 2: 0.3, 3: 0.5 });
const DEFAULT_ALPHA = 0.1;
const MAX_SCORE_CODE_POINTS = 250_000;

function sha256Ngram(order, gram) {
  return createHash("sha256")
    .update(String(order) + "\u0000" + gram, "utf8")
    .digest("hex");
}
function validateModel(model) {
  if (model?.schemaVersion !== "data30-authorized-character-ngram-profile/0.1.0" ||
      model?.modelType !== "hashed-unicode-character-ngram-frequency-profile" ||
      model?.privacy?.rawTextStored !== false ||
      model?.privacy?.literalNgramStringsStored !== false ||
      !Array.isArray(model.ngramOrders) ||
      REQUIRED_ORDERS.some(order => !model.ngramOrders.includes(order)) ||
      !Array.isArray(model.languages) || model.languages.length === 0) {
    throw new TypeError("El perfil DATA-194 no cumple el contrato de comparación DATA-195.");
  }
  const seen = new Set();
  for (const language of model.languages) {
    if (typeof language.languageBase !== "string" ||
        !/^[a-z]{2,3}$/u.test(language.languageBase) ||
        seen.has(language.languageBase)) {
      throw new TypeError("El perfil DATA-194 contiene un idioma duplicado o no válido.");
    }
    seen.add(language.languageBase);
    for (const order of REQUIRED_ORDERS) {
      const profile = language.orders?.[String(order)];
      if (!profile || profile.order !== order ||
          !Number.isSafeInteger(profile.totalNgrams) || profile.totalNgrams < 0 ||
          !Number.isSafeInteger(profile.vocabularySize) || profile.vocabularySize < 0 ||
          !profile.countsBySha256 || typeof profile.countsBySha256 !== "object") {
        throw new TypeError("El perfil DATA-194 contiene un bucket incompleto.");
      }
    }
  }
}
function scoreOneLanguage(language, text, alpha) {
  const normalized = text.normalize("NFC").toLocaleLowerCase(language.languageBase);
  const characters = Array.from(normalized);
  const perOrder = {};
  let weightedTotal = 0;
  let weightTotal = 0;
  let totalWindows = 0;
  for (const order of REQUIRED_ORDERS) {
    const profile = language.orders[String(order)];
    const denominator = profile.totalNgrams + alpha * (profile.vocabularySize + 1);
    let logTotal = 0;
    let windows = 0;
    for (let index = 0; index + order <= characters.length; index += 1) {
      const gram = characters.slice(index, index + order).join("");
      const key = sha256Ngram(order, gram);
      const count = profile.countsBySha256[key] ?? 0;
      logTotal += Math.log((count + alpha) / denominator);
      windows += 1;
    }
    if (windows > 0) {
      const average = logTotal / windows;
      perOrder[String(order)] = average;
      weightedTotal += average * ORDER_WEIGHTS[order];
      weightTotal += ORDER_WEIGHTS[order];
      totalWindows += windows;
    }
  }
  return Object.freeze({
    languageBase: language.languageBase,
    score: weightTotal > 0 ? weightedTotal / weightTotal : null,
    perOrder: Object.freeze(perOrder),
    codePoints: characters.length,
    ngramWindows: totalWindows
  });
}

/**
 * Returns comparable baseline scores for profiles that exist in the private
 * model. Higher (less negative) values are more compatible with the profile's
 * observed character distribution, but are not calibrated probabilities.
 */
export function scoreAuthorizedDevelopmentText(model, text, options = {}) {
  validateModel(model);
  if (typeof text !== "string" || text.trim().length === 0) {
    throw new TypeError("El texto para comparar debe ser una cadena no vacía.");
  }
  const codePoints = Array.from(text).length;
  if (codePoints > MAX_SCORE_CODE_POINTS) {
    throw new RangeError("El texto supera el máximo de puntos de código permitido para DATA-195.");
  }
  const alpha = options.alpha ?? DEFAULT_ALPHA;
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha > 10) {
    throw new RangeError("alpha debe ser mayor que 0 y hasta 10.");
  }
  const comparisons = model.languages
    .map(language => scoreOneLanguage(language, text, alpha))
    .filter(item => Number.isFinite(item.score))
    .sort((a, b) => b.score - a.score || a.languageBase.localeCompare(b.languageBase))
    .map((item, index) => Object.freeze({ rank: index + 1, ...item }));
  if (comparisons.length === 0) {
    throw new Error("El texto no contiene suficientes puntos de código para comparar.");
  }
  return Object.freeze({
    status: "reference-profile-comparison-only",
    method: "smoothed-weighted-unicode-character-ngram-log-score",
    modelScope: "DATA-30 private orthographic acquisition/source-quality diagnostics",
    languageDetection: false,
    languageAssignment: false,
    regionalVariantInference: false,
    dialectInference: false,
    nativeValidation: false,
    calibratedProbability: false,
    alpha,
    inputCodePoints: codePoints,
    comparedLanguageCount: comparisons.length,
    comparisons: Object.freeze(comparisons)
  });
}
