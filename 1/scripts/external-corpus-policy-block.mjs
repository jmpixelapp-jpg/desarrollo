/**
 * Hold only this legacy entrypoint until its source-specific review is complete.
 * The owner has authorized human corpus acquisition for DATA-30 and validation.
 */
const message = [
  "SOURCE PIPELINE HELD: this particular legacy entrypoint has not completed its source-specific review.",
  "This is not a blanket prohibition: human-written public-domain/CC0 or otherwise licensed texts may be acquired and processed when the work, edition, transcription, jurisdiction, terms, privacy and attribution are verified.",
  "Use the reviewed DATA-163 PD/CC0 acquisition route, or complete the source-specific manifest and safeguards before enabling another adapter.",
  "See PROJECT_PERMISSIONS.md (OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05)."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
