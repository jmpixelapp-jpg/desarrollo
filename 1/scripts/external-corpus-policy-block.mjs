#!/usr/bin/env node
/**
 * Legacy hard-stop for generic third-party corpus commands that have not been
 * migrated to a source-specific, license-reviewed DATA-159 acquisition path.
 * This guard does not govern DATA-185's explicit allowlist in Folder 2.
 */
const message = [
  "LEGACY EXTERNAL CORPUS ENTRYPOINT BLOCKED: this generic command has not been migrated to a source-specific, license-reviewed DATA-159 workflow.",
  "Tatoeba, Common Voice and generic training/import commands remain suspended; DATA-185 only authorizes its five reviewed PD/CC0 sources for internal component development.",
  "Do not bypass this guard or infer authorization for another provider, dataset, purpose, language tag, training, product or redistribution.",
  "See PROJECT_PERMISSIONS.md, DATA-159 and 2/docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
