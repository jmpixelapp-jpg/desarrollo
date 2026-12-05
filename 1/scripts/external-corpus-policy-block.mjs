#!/usr/bin/env node
/**
 * Legacy generic third-party corpus commands remain disabled until a
 * source-specific, license-reviewed DATA-159 adapter is implemented.
 * This block does not govern the separate DATA-185 allowlist in Folder 2.
 */
const message = [
  "EXTERNAL CORPUS OPERATION BLOCKED: this generic legacy command has not been migrated to a source-specific, license-reviewed DATA-159 workflow.",
  "Tatoeba, Common Voice and generic training/import commands remain suspended; DATA-185 only authorizes its five individually reviewed PD/CC0 sources for internal component development.",
  "The historical legacy-guard identifier OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03 remains in force for these unmigrated entrypoints, not as a blanket ban on the DATA-159 development scope.",
  "Do not bypass this guard or infer authorization for another provider, dataset, purpose, language tag, training, product or redistribution.",
  "See PROJECT_PERMISSIONS.md, AGENTS.md and 2/docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
