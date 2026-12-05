// Política restablecida por OWNER-LICENSED-EXTERNAL-DATA-2026-12-04:
 // solo entrypoints de fuente enumerados aquí pueden acceder a sus adaptadores
 // verificados. Los demás entrypoints heredados permanecen cerrados por defecto.

export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04";

// These exact entry points are backed by Tatoeba's per-sentence CC0/CC BY
// license checks, attribution retention, private staging and verified reader.
// Every other legacy third-party ingestion/training operation remains blocked.
const LICENSE_AWARE_TATOEBA_OPERATIONS = new Set([
  "acquire-tatoeba-corpus.mjs",
  "audit-tatoeba-corpus.mjs",
  "prepare-private-external-training-data.mjs",
  "audit-external-corpus-quality.mjs",
  "prepare-external-training-manifest.mjs",
  "read-external-training-manifest.mjs",
  "train-character-ngram-profiles.mjs",
  "prepare-and-train-external-corpus-profiles.mjs"
]);

export function assertExternalCorpusOperationDisabled(operation = "external corpus operation") {
  if (LICENSE_AWARE_TATOEBA_OPERATIONS.has(operation)) return;
  const error = new Error(
    "BLOCKED: " + operation + " has no approved license-aware source adapter. " +
    "The owner authorizes external data for training/evaluation only when each source license permits the exact operation. " +
    "Tatoeba's allowlisted path validates per-sentence CC0 1.0 / CC BY 2.0 FR, attribution and provenance. " +
    "See PROJECT_PERMISSIONS.md (" + EXTERNAL_CORPUS_POLICY_ID + ")."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}
