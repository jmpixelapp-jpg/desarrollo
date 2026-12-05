/**
 * Generic third-party corpus entrypoints remain blocked because they do not
 * have a reviewed source-specific license-aware adapter and manifest.
 * The owner authorizes lawful external data use only when each exact source,
 * work and operation is covered; this guard prevents bypassing that review.
 */
const message = [
  "EXTERNAL CORPUS OPERATION BLOCKED: this legacy entrypoint has no approved source-specific license-aware adapter.",
  "The owner authorizes lawful acquisition, preparation, training and evaluation only where the exact source license permits the intended operation.",
  "Do not bypass the guard or infer permission from another provider. Use only a reviewed source-specific adapter and manifest.",
  "See PROJECT_PERMISSIONS.md (OWNER-LICENSED-EXTERNAL-DATA-2026-12-04)."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
