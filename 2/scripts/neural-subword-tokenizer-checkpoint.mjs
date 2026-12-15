import { createHash } from "node:crypto";

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 multilingual tokenizer cache: " + message);
}

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function fingerprintMultilingualTokenizerTraining(documents, config) {
  invariant(Array.isArray(documents) && documents.length > 0 &&
    documents.every(item => item && typeof item.text === "string" &&
      typeof item.language === "string" && typeof item.variant === "string"),
  "documentos de entrenamiento de tokenizador inválidos.");
  invariant(config && typeof config === "object" && Number.isSafeInteger(config.maxVocabulary) &&
    Number.isSafeInteger(config.maxMergeOperations) && Number.isSafeInteger(config.minPairFrequency),
  "configuración BPE del tokenizador inválida.");
  const hash = createHash("sha256");
  hash.update(JSON.stringify({ schemaVersion: "data30-tokenizer-fingerprint/1.0.0", config }));
  for (const document of documents) {
    hash.update("\n").update(JSON.stringify({
      text: document.text.normalize("NFC"),
      documentId: document.documentId ?? null,
      language: document.language,
      variant: document.variant,
      split: document.split ?? null,
      sourceId: document.sourceId ?? "unspecified",
      sourceVersion: document.sourceVersion ?? null,
      sourceLicense: document.sourceLicense ?? null,
      sourceSha256: document.sourceSha256 ?? null,
      provenanceId: document.provenanceId ?? null,
      sampleLimit: document.sampleLimit ?? null
    }));
  }
  return hash.digest("hex");
}

export function createMultilingualTokenizerCheckpoint(tokenizer, documents, config) {
  invariant(tokenizer?.format === "data30-multilingual-character-bpe-byte-fallback" &&
    tokenizer.version === "0.3.0-experimental",
  "modelo de tokenizador no admitido para checkpoint.");
  validateMultilingualTokenizerArtifact(tokenizer, config, documents.length);
  return {
    schemaVersion: "data30-multilingual-tokenizer-checkpoint/1.0.0",
    trainingFingerprint: fingerprintMultilingualTokenizerTraining(documents, config),
    config: { ...config },
    tokenizerSha256: sha256(JSON.stringify({
      vocabulary: tokenizer.vocabulary,
      merges: tokenizer.merges,
      tokenText: tokenizer.tokenText
    })),
    tokenizer
  };
}

export function restoreMultilingualTokenizerCheckpoint(checkpoint, documents, config) {
  if (checkpoint === null || checkpoint === undefined) return null;
  invariant(checkpoint && typeof checkpoint === "object" &&
    checkpoint.schemaVersion === "data30-multilingual-tokenizer-checkpoint/1.0.0",
  "schema del checkpoint del tokenizador inválido.");
  const fingerprint = fingerprintMultilingualTokenizerTraining(documents, config);
  invariant(checkpoint.trainingFingerprint === fingerprint &&
    JSON.stringify(checkpoint.config) === JSON.stringify(config),
  "el checkpoint del tokenizador no coincide con los documentos, procedencia o configuración.");
  const tokenizer = checkpoint.tokenizer;
  validateMultilingualTokenizerArtifact(tokenizer, config, documents.length);
  const actualSha256 = sha256(JSON.stringify({
    vocabulary: tokenizer.vocabulary,
    merges: tokenizer.merges,
    tokenText: tokenizer.tokenText
  }));
  invariant(checkpoint.tokenizerSha256 === actualSha256,
    "integridad SHA-256 del tokenizador no válida.");
  return tokenizer;
}

function validateMultilingualTokenizerArtifact(tokenizer, config, expectedDocuments) {
  invariant(Array.isArray(tokenizer.vocabulary) &&
    tokenizer.vocabulary.length >= 300 &&
    tokenizer.vocabulary.length <= config.maxVocabulary &&
    tokenizer.vocabulary.every(item => typeof item === "string" || Number.isSafeInteger(item)) &&
    new Set(tokenizer.vocabulary).size === tokenizer.vocabulary.length,
  "vocabulario del tokenizador vacío, duplicado o fuera de presupuesto.");
  invariant(Array.isArray(tokenizer.merges) &&
    tokenizer.merges.length <= config.maxMergeOperations &&
    tokenizer.merges.every(item => item && typeof item.left === "string" &&
      typeof item.right === "string" && typeof item.token === "string" &&
      tokenizer.vocabulary.includes(item.token)),
  "lista de merges BPE inválida.");
  invariant(tokenizer.tokenText && typeof tokenizer.tokenText === "object" &&
    !Array.isArray(tokenizer.tokenText) &&
    Object.entries(tokenizer.tokenText).every(([token, text]) =>
      tokenizer.vocabulary.includes(token) && typeof text === "string"),
  "tabla tokenText del tokenizador inválida.");
  invariant(tokenizer.training && tokenizer.training.documents === expectedDocuments &&
    tokenizer.training.maxVocabulary === config.maxVocabulary &&
    tokenizer.training.mergeOperations === tokenizer.merges.length &&
    tokenizer.training.characterTokens >= 0 &&
    tokenizer.training.byteFallbackTokens === 256,
  "metadatos de entrenamiento del tokenizador inconsistentes.");
  return true;
}
