import { createHash } from "node:crypto";

/** Canonical serialization makes the provenance digest independent of object key order. */
function stableSerialize(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(stableSerialize).join(",") + "]";
  return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stableSerialize(value[key])).join(",") + "}";
}

export function fingerprintNarrativeNeuralModelArtifact(model) {
  if (!model || typeof model !== "object" || Array.isArray(model)) {
    throw new TypeError("La huella del modelo requiere un artefacto neuronal.");
  }
  return createHash("sha256").update(stableSerialize(model), "utf8").digest("hex");
}

export function fingerprintNarrativeNeuralTrainingExamples(trainingExamples) {
  if (!Array.isArray(trainingExamples) || trainingExamples.length === 0) {
    throw new TypeError("La huella de procedencia requiere ejemplos de entrenamiento.");
  }
  const canonicalRows = trainingExamples.map(stableSerialize);
  return createHash("sha256").update(canonicalRows.join("\n"), "utf8").digest("hex");
}

/** Work IDs use the same FNV-1a 32-bit hash as the sequence engine. */
function workHash(workId) {
  let hash = 2166136261;
  for (let index = 0; index < workId.length; index += 1) {
    hash ^= workId.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function sameStrings(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length &&
    actual.every((value, index) => value === expected[index]);
}

export function assessNarrativeNeuralCheckpointProvenance({
  bundle,
  trainingExamples,
  sourceDataset,
  sourceRelease
}) {
  const reasons = [];
  const model = bundle?.model;
  const metadata = bundle?.metadata;
  if (!model || !metadata || !Array.isArray(trainingExamples) || trainingExamples.length === 0) {
    return Object.freeze({ compatible: false, reasons: Object.freeze(["missing-checkpoint-or-training-provenance"]) });
  }
  const workIds = new Set();
  const languages = new Set();
  const variants = new Set();
  const languageVariants = new Set();
  for (const example of trainingExamples) {
    const workId = example?.provenance?.workId;
    const language = example?.language;
    const variant = example?.variant;
    if (typeof workId !== "string" || !workId || typeof language !== "string" ||
        !language || typeof variant !== "string" || !variant) {
      reasons.push("invalid-current-training-provenance");
      break;
    }
    workIds.add(workId);
    languages.add(language);
    variants.add(variant);
    languageVariants.add(language + "/" + variant);
  }
  const expectedWorkHashes = [...workIds].map(workHash).sort();
  const expectedLanguages = [...languages].sort();
  const expectedVariants = [...variants].sort();
  const expectedLanguageVariants = [...languageVariants].sort();
  if (!sameStrings(model.trainingWorkHashes, expectedWorkHashes)) reasons.push("training-work-hashes-mismatch");
  if (!sameStrings(model.training?.languages, expectedLanguages)) reasons.push("training-languages-mismatch");
  if (!sameStrings(model.training?.variants, expectedVariants)) reasons.push("training-variants-mismatch");
  if (!sameStrings(model.training?.languageVariants, expectedLanguageVariants)) reasons.push("training-language-variants-mismatch");
  if (metadata.sourceDataset !== sourceDataset) reasons.push("source-dataset-mismatch");
  if (metadata.sourceRelease !== sourceRelease) reasons.push("source-release-mismatch");
  if (metadata.dataProvenance?.externalExamples !== 0) reasons.push("checkpoint-contains-unapproved-external-examples");
  const expectedFingerprint = fingerprintNarrativeNeuralTrainingExamples(trainingExamples);
  if (metadata.dataProvenance?.trainingFingerprint !== expectedFingerprint) reasons.push("training-content-fingerprint-mismatch");
  const expectedModelFingerprint = fingerprintNarrativeNeuralModelArtifact(model);
  if (metadata.modelSha256 !== expectedModelFingerprint) reasons.push("model-content-fingerprint-mismatch");
  return Object.freeze({ compatible: reasons.length === 0, reasons: Object.freeze(reasons) });
}
