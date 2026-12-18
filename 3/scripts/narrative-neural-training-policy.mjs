export const COMPREHENSION30_EXTERNAL_NARRATIVE_TRAINING_BLOCK_MESSAGE =
  "COMPRENSIÓN-30 bloquea Callas y cualquier paquete de corpus externo; el entrenador multitarea solo admite originales propios del proyecto.";

/** Fail before any corpus file is read when an external package is requested. */
export function assertComprehension30NoExternalNarrativePackage(environment = process.env) {
  if (environment && Object.prototype.hasOwnProperty.call(environment, "COMPRENSION30_EXTERNAL_PACKAGE") &&
      environment.COMPRENSION30_EXTERNAL_PACKAGE) {
    throw new TypeError(COMPREHENSION30_EXTERNAL_NARRATIVE_TRAINING_BLOCK_MESSAGE);
  }
}
