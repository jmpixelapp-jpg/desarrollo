#!/usr/bin/env node
/**
 * Generic legacy commands remain disabled until migrated to a source-specific,
 * license-reviewed DATA-159 intake. This does not govern DATA-185.
 */
const message = [
  "EXTERNAL CORPUS OPERATION BLOCKED: this generic legacy command has not been migrated to a source-specific, license-reviewed DATA-159 workflow.",
  "Tatoeba, Common Voice and generic training/import commands remain suspended; DATA-185 only authorizes its five individually reviewed PD/CC0 sources for internal component development.",
  "The historical guard ID OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03 remains active for these unmigrated entrypoints, not as a blanket ban on DATA-159 development.",
  "Do not bypass this guard or infer authorization for another provider, dataset, purpose, language tag, training, product or redistribution.",
  "See PROJECT_PERMISSIONS.md, AGENTS.md and 2/docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
