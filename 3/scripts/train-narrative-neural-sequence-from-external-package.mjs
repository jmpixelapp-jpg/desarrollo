/**
 * COMPRENSIÓN-30 Area 3 policy gate (2026-12-12).
 * External-corpus ingestion/training is disabled for this area. Keep this
 * executable fail-closed so stale workflows or direct imports cannot process
 * external text, even if an older package carries rights-review metadata.
 */
import path from "node:path";
import { pathToFileURL } from "node:url";

export const COMPREHENSION30_EXTERNAL_SEQUENCE_TRAINING_ENABLED = false;
export const COMPREHENSION30_EXTERNAL_SEQUENCE_TRAINING_BLOCK_MESSAGE =
  "COMPRENSIÓN-30 mantiene deshabilitada la ingesta y el entrenamiento con corpus externos según la adenda operativa vigente del 2026-12-12.";

export function assertComprehension30ExternalSequenceTrainingDisabled() {
  throw new Error(COMPREHENSION30_EXTERNAL_SEQUENCE_TRAINING_BLOCK_MESSAGE);
}

export function parseNarrativeExternalPackageJsonl(_source) {
  return assertComprehension30ExternalSequenceTrainingDisabled();
}

export function trainNarrativeSequenceFromExternalPackage(_rows, _config = {}) {
  return assertComprehension30ExternalSequenceTrainingDisabled();
}

export async function runNarrativeExternalSequenceTraining(_options = {}) {
  return assertComprehension30ExternalSequenceTrainingDisabled();
}

const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invoked && import.meta.url === invoked) {
  try {
    await runNarrativeExternalSequenceTraining();
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\\n");
    process.exitCode = 1;
  }
}
