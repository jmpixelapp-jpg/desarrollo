/**
 * Central hard stop for external corpus ingestion and training.
 * Current owner policy: external materials may be consulted as references for
 * independent development only. No external corpus ingestion, model training,
 * product incorporation, or redistribution is authorized by the general policy.
 */
const message = [
  "BLOCKED BY PROJECT POLICY.",
  "External corpus acquisition, import, preparation, and training are disabled.",
  "External sources may be consulted lawfully as references for independent original development only.",
  "See PROJECT_PERMISSIONS.md (OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03).",
  "Do not bypass this guard by invoking a legacy workflow or script directly."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
