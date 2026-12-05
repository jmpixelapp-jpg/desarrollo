export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05";
export const LEGACY_REFERENCE_ONLY_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03";

const DENIED_LICENSES = new Set([
  "CC-BY-2.0","CC-BY-2.0-FR","CC-BY-3.0","CC-BY-4.0",
  "CC-BY-SA","CC-BY-NC","CC-BY-ND","PROBLEM","unknown","unverified"
]);

// Old broad adapters remain blocked. The new pipeline has its own strict source guard.
export function assertExternalCorpusOperationDisabled(operation = "legacy external corpus operation") {
  const error = new Error(
    "BLOCKED: " + operation + " is not allowlisted by " + EXTERNAL_CORPUS_POLICY_ID +
    ". Only the dedicated CC0/public-domain literature pipeline may acquire and process its registered sources."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}

export function assertLicensedTrainingSource(source) {
  if (!source || typeof source !== "object" || typeof source.sourceId !== "string" ||
      typeof source.languageBase !== "string" || !/^[a-z]{2,3}$/u.test(source.languageBase)) {
    throw Object.assign(new TypeError("Fuente sin identificador/idioma válidos."), { code:"SOURCE_NOT_ALLOWLISTED" });
  }
  const license = String(source.collectionLicense ?? source.workLicense ?? "");
  if (DENIED_LICENSES.has(license)) {
    throw Object.assign(new Error("Licencia explícitamente no admitida: " + source.sourceId), { code:"SOURCE_LICENSE_DENIED" });
  }
  if (source.sourceType === "cc0-repository-file") {
    if (source.collectionLicense !== "CC0-1.0" ||
        source.workLicense !== "Public domain in the United States" ||
        source.publicDomainVerified !== true ||
        source.sourceRepo !== "tideswellgroup/multilingual-classics-markdown" ||
        source.sourceCommit !== "9b46e42725b2a7409d057eed93498682a3801099" ||
        !/^[a-f0-9]{40}$/u.test(source.sourceCommit) ||
        typeof source.path !== "string" || !source.path.startsWith("books/") ||
        typeof source.licenseProofUrl !== "string" || !source.licenseProofUrl.includes("LICENSE-CONTENT.md")) {
      throw Object.assign(new Error("Fuente CC0/PD no fijada o con procedencia incompleta: " + source.sourceId), { code:"SOURCE_NOT_ALLOWLISTED" });
    }
    return true;
  }
  if (source.sourceType === "project-gutenberg") {
    if (source.workLicense !== "Public domain in the USA" ||
        source.rightsJurisdiction !== "United States" ||
        !Number.isSafeInteger(source.ebookId) || !Number.isSafeInteger(source.authorDeathYear) ||
        typeof source.expectedLanguage !== "string" ||
        !source.sourceUrl?.startsWith("https://www.gutenberg.org/cache/epub/") ||
        !source.rightsProofUrl?.startsWith("https://www.gutenberg.org/ebooks/")) {
      throw Object.assign(new Error("Fuente Project Gutenberg sin prueba de dominio público: " + source.sourceId), { code:"SOURCE_NOT_ALLOWLISTED" });
    }
    return true;
  }
  if (source.sourceType === "commons-public-domain-scan") {
    if (source.workLicense !== "Public domain in Indonesia" ||
        source.rightsJurisdiction !== "Indonesia" ||
        source.publicationYear !== 1918 || source.authorDeathYear !== 1941 ||
        source.pdfPageRange?.from !== 15 || source.pdfPageRange?.to !== 45 ||
        source.ocrLanguage !== "ind" ||
        !source.sourceUrl?.startsWith("https://upload.wikimedia.org/") ||
        !source.rightsProofUrl?.startsWith("https://commons.wikimedia.org/wiki/File:") ||
        !source.authorProofUrl?.startsWith("https://id.wikisource.org/wiki/Pengarang:") ||
        !source.lawProofUrl?.startsWith("https://www.wipo.int/wipolex/")) {
      throw Object.assign(new Error("Escaneo sin prueba territorial/autoría verificable: " + source.sourceId), { code:"SOURCE_NOT_ALLOWLISTED" });
    }
    return true;
  }
  throw Object.assign(new Error("Tipo de fuente no autorizado: " + String(source.sourceType)), { code:"SOURCE_NOT_ALLOWLISTED" });
}
