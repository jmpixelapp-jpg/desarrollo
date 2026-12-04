function assertExternalCorpusOperationDisabled(operation) {
  throw new Error(
    "BLOCKED BY PROJECT POLICY: " + operation + ". " +
    "External corpus material is quarantined and cannot be read, analyzed, tested, trained on, or integrated. " +
    "See PROJECT_PERMISSIONS.md (OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03)."
  );
}

export async function analyzePublicDomainHumanCorpus() {
  assertExternalCorpusOperationDisabled("analyze-public-domain-human-corpus.mjs");
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    await analyzePublicDomainHumanCorpus();
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\\n");
    process.exitCode = 9;
  }
}
