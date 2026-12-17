import { createHash } from "node:crypto";

const MODEL_FIELDS = Object.freeze({
  embeddingSize: { env: "DATA30_NATIVE_EMBEDDING_SIZE", fallback: 8, min: 4, max: 32 },
  hiddenSize: { env: "DATA30_NATIVE_HIDDEN_SIZE", fallback: 16, min: 8, max: 64 },
  contextLength: { env: "DATA30_NATIVE_CONTEXT_LENGTH", fallback: 4, min: 2, max: 8 },
  epochs: { env: "DATA30_NATIVE_EPOCHS", fallback: 2, min: 1, max: 100 },
  maxSamples: { env: "DATA30_NATIVE_MAX_SAMPLES", fallback: 2400, min: 100, max: 250000 },
  perDocumentLimit: { env: "DATA30_NATIVE_PER_DOCUMENT_LIMIT", fallback: 20, min: 1, max: 100000 },
  perLocaleSampleLimit: { env: "DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT", fallback: 48, min: 1, max: 100000 },
  perLanguageSampleLimit: { env: "DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT", fallback: 120, min: 1, max: 100000 }
});

const TOKENIZER_FIELDS = Object.freeze({
  maxVocabulary: { env: "DATA30_NATIVE_TOKENIZER_MAX_VOCABULARY", fallback: 768, min: 300, max: 8192 },
  maxMergeOperations: { env: "DATA30_NATIVE_TOKENIZER_MAX_MERGE_OPERATIONS", fallback: 128, min: 0, max: 8000 },
  minPairFrequency: { env: "DATA30_NATIVE_TOKENIZER_MIN_PAIR_FREQUENCY", fallback: 2, min: 2, max: 1000000 }
});

const NATIVE_OPTIMIZER_DEFAULTS = Object.freeze({
  mlpSeed: 30121511,
  transformerSeed: 30121512,
  balanceSourceFamilies: true
});

const RATE_FIELDS = Object.freeze({
  mlpLearningRate: { env: "DATA30_NATIVE_MLP_LEARNING_RATE", fallback: 0.025, min: 0.000001, max: 0.1 },
  transformerLearningRate: { env: "DATA30_NATIVE_TRANSFORMER_LEARNING_RATE", fallback: 0.015, min: 0.000001, max: 0.1 }
});

function readBoundedInteger(environment, key, spec) {
  const raw = environment[spec.env];
  if (raw === undefined || raw === null || raw === "") return spec.fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < spec.min || value > spec.max) {
    throw new RangeError(spec.env + " debe ser un entero entre " + spec.min + " y " + spec.max + ".");
  }
  return value;
}

function readBoundedRate(environment, spec) {
  const raw = environment[spec.env];
  if (raw === undefined || raw === null || raw === "") return spec.fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < spec.min || value > spec.max) {
    throw new RangeError(spec.env + " debe ser un número finito entre " + spec.min + " y " + spec.max + ".");
  }
  return value;
}

function validateOverride(name, value, spec) {
  if (!Number.isSafeInteger(value) || value < spec.min || value > spec.max) {
    throw new RangeError(name + " debe ser un entero entre " + spec.min + " y " + spec.max + ".");
  }
  return value;
}

function validateRateOverride(name, value, spec) {
  if (!Number.isFinite(value) || value < spec.min || value > spec.max) {
    throw new RangeError(name + " debe ser un número finito entre " + spec.min + " y " + spec.max + ".");
  }
  return value;
}

/**
 * Resolve a reproducible native BPE training profile.
 * The fingerprint covers every exposed optimizer setting and the named
 * experiment, allowing stable checkpoint resumption without mixing profiles.
 */
export function resolveData30NativeTrainingConfig(environment = process.env, overrides = {}) {
  if (!environment || typeof environment !== "object" || Array.isArray(environment)) {
    throw new TypeError("La configuración de entorno DATA-30 debe ser un objeto.");
  }
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new TypeError("Las opciones de entrenamiento DATA-30 deben ser un objeto.");
  }

  const modelOverrides = overrides.model ?? {};
  if (!modelOverrides || typeof modelOverrides !== "object" || Array.isArray(modelOverrides)) {
    throw new TypeError("trainingOptions.model debe ser un objeto.");
  }
  const unknownModelOverrides = Object.keys(modelOverrides).filter(key => !Object.hasOwn(MODEL_FIELDS, key));
  if (unknownModelOverrides.length > 0) {
    throw new TypeError("trainingOptions.model contains options that are not fingerprinted: " + unknownModelOverrides.join(", ") + ".");
  }
  const unsupportedOverrides = Object.keys(overrides).filter(key =>
    !["model", "tokenizer", "mlpLearningRate", "transformerLearningRate"].includes(key));
  if (unsupportedOverrides.length > 0) {
    throw new TypeError("Unsupported DATA-30 options are not fingerprinted: " + unsupportedOverrides.join(", ") + ".");
  }

  const model = {};
  for (const [key, spec] of Object.entries(MODEL_FIELDS)) {
    const configured = modelOverrides[key] === undefined
      ? readBoundedInteger(environment, key, spec)
      : validateOverride(key, modelOverrides[key], spec);
    model[key] = configured;
  }

  const tokenizerOverrides = overrides.tokenizer ?? {};
  if (!tokenizerOverrides || typeof tokenizerOverrides !== "object" || Array.isArray(tokenizerOverrides)) {
    throw new TypeError("trainingOptions.tokenizer debe ser un objeto.");
  }
  const unknownTokenizerOverrides = Object.keys(tokenizerOverrides)
    .filter(key => !Object.hasOwn(TOKENIZER_FIELDS, key));
  if (unknownTokenizerOverrides.length > 0) {
    throw new TypeError("trainingOptions.tokenizer contains options that are not fingerprinted: " +
      unknownTokenizerOverrides.join(", ") + ".");
  }
  const tokenizer = {};
  for (const [key, spec] of Object.entries(TOKENIZER_FIELDS)) {
    const configured = tokenizerOverrides[key] === undefined
      ? readBoundedInteger(environment, key, spec)
      : validateOverride(key, tokenizerOverrides[key], spec);
    tokenizer[key] = configured;
  }

  const rates = {};
  for (const [key, spec] of Object.entries(RATE_FIELDS)) {
    const configured = overrides[key] === undefined
      ? readBoundedRate(environment, spec)
      : validateRateOverride(key, overrides[key], spec);
    rates[key] = configured;
  }

  const rawExperimentId = environment.DATA30_NATIVE_EXPERIMENT_ID;
  const experimentId = rawExperimentId === undefined || rawExperimentId === null || rawExperimentId === ""
    ? "default"
    : String(rawExperimentId);
  if (!/^[a-z0-9][a-z0-9._-]{0,47}$/iu.test(experimentId)) {
    throw new RangeError("DATA30_NATIVE_EXPERIMENT_ID debe usar 1-48 caracteres alfanuméricos, punto, guion o guion bajo.");
  }

  const profile = Object.freeze({
    experimentId,
    model: Object.freeze({ ...model }),
    tokenizer: Object.freeze({ ...tokenizer }),
    optimizer: NATIVE_OPTIMIZER_DEFAULTS,
    mlpLearningRate: rates.mlpLearningRate,
    transformerLearningRate: rates.transformerLearningRate
  });
  const profileFingerprint = createHash("sha256")
    .update(JSON.stringify(profile), "utf8")
    .digest("hex");

  return Object.freeze({
    ...profile,
    profileFingerprint
  });
}

export const DATA30_NATIVE_TRAINING_DEFAULTS = Object.freeze({
  ...Object.fromEntries(Object.entries(MODEL_FIELDS).map(([key, spec]) => [key, spec.fallback])),
  ...Object.fromEntries(Object.entries(TOKENIZER_FIELDS).map(([key, spec]) => [key, spec.fallback])),
  ...Object.fromEntries(Object.entries(RATE_FIELDS).map(([key, spec]) => [key, spec.fallback])),
  ...NATIVE_OPTIMIZER_DEFAULTS,
  experimentId: "default"
});
