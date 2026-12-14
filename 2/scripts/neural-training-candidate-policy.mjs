/**
 * Decide whether the paired neural-capacity experiment has any external
 * training source to compare. Keep every authorized source family in scope.
 */
export function shouldRunNeuralCapacityCandidate({
  tatoebaDocuments = [],
  commonVoiceDocuments = [],
  externalDocuments = [],
  motDocuments = [],
  indicDocuments = []
} = {}) {
  const groups = { tatoebaDocuments, commonVoiceDocuments, externalDocuments, motDocuments, indicDocuments };
  for (const [name, documents] of Object.entries(groups)) {
    if (!Array.isArray(documents)) {
      throw new TypeError(name + " must be an array.");
    }
  }
  return Object.values(groups).some(documents => documents.length > 0);
}


/**
 * Confirm a paired neural candidate used the identical sample count and
 * provenance/locale allocation. Architecture comparisons must not silently
 * become data-mixture comparisons.
 */
export function hasSameNeuralTrainingSampleDistribution(left, right) {
  if (!left || !right || !Number.isSafeInteger(left.samples) || left.samples < 1 ||
      left.samples !== right.samples) return false;
  const canonicalMap = value => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return JSON.stringify(Object.fromEntries(
      Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
    ));
  };
  return ["samplesBySource", "samplesByLocale", "samplesByLocaleAndSource"]
    .every(key => {
      const leftMap = canonicalMap(left[key]);
      const rightMap = canonicalMap(right[key]);
      return leftMap !== null && rightMap !== null && leftMap === rightMap;
    });
}


/**
 * Verify that the intermediate external-data dose actually respects its
 * declared cap and covers every base language. This is a training receipt
 * check, not a performance claim.
 */
export function verifyIntermediateExternalDose(training, {
  expectedLanguages = 30,
  expectedLanguageCodes = null,
  perLanguageSampleLimit = 1600,
  globalSampleLimit = expectedLanguages * perLanguageSampleLimit
} = {}) {
  if (!training || typeof training !== "object" || Array.isArray(training)) {
    throw new TypeError("training debe ser un recibo de entrenamiento.");
  }
  if (!Number.isSafeInteger(expectedLanguages) || expectedLanguages < 1 ||
      !Number.isSafeInteger(perLanguageSampleLimit) || perLanguageSampleLimit < 1 ||
      !Number.isSafeInteger(globalSampleLimit) || globalSampleLimit < 1) {
    throw new RangeError("Los límites de dosis deben ser enteros positivos.");
  }
  const byLanguage = training.samplesByLanguage;
  if (!byLanguage || typeof byLanguage !== "object" || Array.isArray(byLanguage)) {
    throw new TypeError("samplesByLanguage debe ser un objeto.");
  }
  const languageCodes = Object.keys(byLanguage).sort();
  const counts = Object.values(byLanguage);
  const expectedCodesValid = expectedLanguageCodes === null ||
    (Array.isArray(expectedLanguageCodes) && expectedLanguageCodes.length === expectedLanguages &&
     [...expectedLanguageCodes].sort().every((code, index) => code === languageCodes[index]));
  if (languageCodes.length !== expectedLanguages || !expectedCodesValid ||
      counts.some(count => !Number.isSafeInteger(count) || count < 1 || count > perLanguageSampleLimit)) {
    throw new Error("La dosis intermedia debe cubrir todos los idiomas con muestras dentro del límite.");
  }
  const actualSamples = counts.reduce((sum, count) => sum + count, 0);
  if (training.samples !== actualSamples || actualSamples > globalSampleLimit) {
    throw new Error("El total de muestras no concilia con el desglose por idioma o supera el límite global.");
  }
  const families = training.samplesBySourceFamily;
  const familyKeys = families && typeof families === "object" && !Array.isArray(families)
    ? Object.keys(families).sort()
    : [];
  const expectedFamilyKeys = ["licensed-external", "project-original"];
  if (familyKeys.length !== expectedFamilyKeys.length ||
      familyKeys.some((key, index) => key !== expectedFamilyKeys[index]) ||
      !Number.isSafeInteger(families["project-original"]) || families["project-original"] < 1 ||
      !Number.isSafeInteger(families["licensed-external"]) || families["licensed-external"] < 1 ||
      families["project-original"] + families["licensed-external"] !== actualSamples) {
    throw new Error("La dosis intermedia debe conciliar exclusivamente las familias originales y externas autorizadas.");
  }
  return {
    verified: true,
    perLanguageSampleLimit,
    globalSampleLimit,
    languagesCovered: counts.length,
    actualSamples,
    actualSamplesBySourceFamily: { ...families }
  };
}
