/**
 * Owner authorization for RUNTIME-30 statistical and private neural training
 * from an expandable, individually verified CC0/public-domain source registry.
 * Raw source text remains transient; generic and legacy corpus adapters remain blocked.
 */
export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-CC0-PD-TRAINING-2026-12-05";
export const LEGACY_REFERENCE_ONLY_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03";

const DENIED_LICENSES = new Set([
  "CC-BY-2.0","CC-BY-2.0-FR","CC-BY-3.0","CC-BY-4.0",
  "CC-BY-SA","CC-BY-NC","CC-BY-ND","PROBLEM","unknown","unverified"
]);
const CC0_REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
const CC0_COMMIT = "9b46e42725b2a7409d057eed93498682a3801099";
const COMMON_VOICE_REPOSITORY = "common-voice/common-voice";
const COMMON_VOICE_COMMIT = "f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8";
const COMMON_VOICE_LOCALE_LANGUAGE = new Map([
  ["en","en"],["zh-CN","zh"],["es","es"],["fr","fr"],["de","de"],["ru","ru"],
  ["ja","ja"],["pt","pt"],["it","it"],["ar","ar"],["ko","ko"],["nl","nl"],
  ["hi","hi"],["bn","bn"],["ur","ur"],["tr","tr"],["pl","pl"],["sv-SE","sv"],
  ["fa","fa"],["id","id"],["vi","vi"],["el","el"],["he","he"],["uk","uk"],
  ["ro","ro"],["cs","cs"],["th","th"],["da","da"],["nb-NO","no"],["nn-NO","no"],
  ["ta","ta"]
]);
const GUTENBERG = new Map([
  ["project-gutenberg-fr-voyage-centre-terre-4791", {
    ebookId:4791,title:"Voyage au Centre de la Terre",author:"Jules Verne",
    expectedLanguage:"French",authorDeathYear:1905,
    sourceUrl:"https://www.gutenberg.org/ebooks/4791.txt.utf-8"
  }],
  ["project-gutenberg-es-don-quijote-2000", {
    ebookId:2000,title:"Don Quijote",author:"Miguel de Cervantes Saavedra",
    expectedLanguage:"Spanish",authorDeathYear:1616
  }],
  ["project-gutenberg-pt-papeis-avulsos-57001", {
    ebookId:57001,title:"Papeis Avulsos",author:"Machado de Assis",
    expectedLanguage:"Portuguese",authorDeathYear:1908
  }],
  ["project-gutenberg-it-divina-commedia-1012", {
    ebookId:1012,title:"La Divina Commedia di Dante",author:"Dante Alighieri",
    expectedLanguage:"Italian",authorDeathYear:1321
  }],
  ["project-gutenberg-nl-specialiteiten-10664", {
    ebookId:10664,title:"Specialiteiten",author:"Multatuli",
    expectedLanguage:"Dutch",authorDeathYear:1887
  }],
  ["project-gutenberg-ro-nuvele-64597", {
    ebookId:64597,title:"Nuvele",author:"Ion Luca Caragiale",
    expectedLanguage:"Romanian",authorDeathYear:1912
  }],
  ["project-gutenberg-da-hans-raaskov-41956", {
    ebookId:41956,title:"Hans Råskov",author:"Knud Hjortø",
    expectedLanguage:"Danish",authorDeathYear:1931
  }]
]);
const ELTEC_ROM_REPOSITORY = "COST-ELTeC/ELTeC-rom";
const ELTEC_ROM_COMMIT = "d88f336cbe1606d804621f8c7a5d5eb7b1e3176d";
const ELTEC_ROM_README = "https://raw.githubusercontent.com/COST-ELTeC/ELTeC-rom/" + ELTEC_ROM_COMMIT + "/README.md";
const ELTEC_ROM_DOI = "https://doi.org/10.5281/zenodo.4662599";
const INDONESIAN_SOURCE_ID = "commons-id-si-djamin-dan-si-djohan-1918";
const INDONESIAN_SOURCE_URL = "https://upload.wikimedia.org/wikipedia/commons/3/33/Si_Djamin_dan_si_Djohan.pdf";

function rejectSource(sourceId, code, message) {
  const error = new Error(message + " (source: " + sourceId + ")");
  error.code = code;
  throw error;
}

/** Reject generic legacy routes; the dedicated RUNTIME-30 registry is expandable by source count. */
export function assertExternalTrainingDisabled(operation = "generic external text model training") {
  const error = new Error(
    "BLOCKED: " + operation + " is not permitted through generic adapters. Use only the dedicated RUNTIME-30 trainer and its individually verified, expandable CC0/public-domain source registry."
  );
  error.code = "EXTERNAL_TRAINING_DISABLED";
  throw error;
}

/** Block broad legacy adapters; this does not cap the dedicated registry's source count. */
export function assertExternalCorpusOperationDisabled(operation = "legacy external corpus operation") {
  const error = new Error(
    "BLOCKED: " + operation + " is outside the source-by-source RUNTIME-30 owner grant " +
    EXTERNAL_CORPUS_POLICY_ID + ". The dedicated statistical and privately authorized project-owned neural trainers may use any number of individually verified CC0/public-domain works recorded in the versioned registry. Generic Tatoeba/UD, LitBank, StorySparkQA and historical adapters remain disabled; only the explicitly pinned Common Voice CC0 sentence-collector adapter is admitted; raw source text must never be persisted, printed, uploaded or committed."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}

/** Verify exact identity, source family, licence and per-work provenance. */
export function assertApprovedTestValidationSource(source) {
  const id = source && typeof source === "object" && typeof source.sourceId === "string"
    ? source.sourceId : "unspecified";
  if (!source || typeof source !== "object" ||
      typeof source.languageBase !== "string" || !/^[a-z]{2,3}$/u.test(source.languageBase)) {
    rejectSource(id,"SOURCE_NOT_ALLOWLISTED","Invalid source identity or language.");
  }
  const license = String(source.collectionLicense ?? source.workLicense ?? "");
  if (DENIED_LICENSES.has(license)) {
    rejectSource(id,"SOURCE_LICENSE_DENIED","This licence is explicitly excluded.");
  }
  if (source.sourceType === "cc0-repository-file") {
    if (source.collectionLicense !== "CC0-1.0" ||
        source.workLicense !== "Public domain in the United States" ||
        source.publicDomainVerified !== true ||
        source.sourceRepo !== CC0_REPOSITORY ||
        source.sourceCommit !== CC0_COMMIT ||
        typeof source.path !== "string" || !source.path.startsWith("books/") ||
        !source.licenseProofUrl?.includes("/" + CC0_COMMIT + "/LICENSE-CONTENT.md")) {
      rejectSource(id,"SOURCE_NOT_ALLOWLISTED","CC0 source is not pinned or lacks per-work rights evidence.");
    }
    return true;
  }
  if (source.sourceType === "common-voice-sentence-collector") {
    const expectedPath = "server/data/" + String(source.locale ?? "") + "/sentence-collector.txt";
    const expectedBase = "https://github.com/" + COMMON_VOICE_REPOSITORY + "/blob/" + COMMON_VOICE_COMMIT + "/";
    if (source.collectionLicense !== "CC0-1.0" ||
        source.workLicense !== "CC0-1.0" ||
        source.cc0Verified !== true ||
        source.sourceRepo !== COMMON_VOICE_REPOSITORY ||
        source.sourceCommit !== COMMON_VOICE_COMMIT ||
        COMMON_VOICE_LOCALE_LANGUAGE.get(source.locale) !== source.languageBase ||
        source.sourceId !== "common-voice-sentence-collector-" + String(source.locale).toLowerCase() ||
        source.path !== expectedPath ||
        !/^[a-f0-9]{40}$/u.test(String(source.blobSha ?? "")) ||
        !Number.isSafeInteger(source.blobSize) || source.blobSize < 4000 || source.blobSize > 70 * 1024 * 1024 ||
        source.licenseProofUrl !== expectedBase + "server/data/LICENSE" ||
        source.sourceProofUrl !== expectedBase + "README.md" ||
        source.sentencePolicyUrl !== "https://common-voice.github.io/common-voice-docs/en/contribute/guidelines/sentences/" ||
        source.termsProofUrl !== "https://commonvoice.mozilla.org/terms/en.html" ||
        source.rightsJurisdiction !== "Worldwide") {
      rejectSource(id,"SOURCE_NOT_ALLOWLISTED","Common Voice sentence source is not pinned to the CC0 sentence-collector file and its proof documents.");
    }
    return true;
  }
  if (source.sourceType === "project-gutenberg") {
    const approved = GUTENBERG.get(id);
    if (!approved || source.ebookId !== approved.ebookId ||
        source.title !== approved.title || source.author !== approved.author ||
        source.expectedLanguage !== approved.expectedLanguage ||
        source.authorDeathYear !== approved.authorDeathYear ||
        source.workLicense !== "Public domain in the USA" ||
        source.rightsJurisdiction !== "United States" ||
        source.sourceUrl !== (approved.sourceUrl ?? ("https://www.gutenberg.org/cache/epub/" + approved.ebookId +
          "/pg" + approved.ebookId + ".txt")) ||
        source.rightsProofUrl !== "https://www.gutenberg.org/ebooks/" + approved.ebookId) {
      rejectSource(id,"SOURCE_NOT_ALLOWLISTED","Project Gutenberg source does not match a specifically verified book and rights record.");
    }
    return true;
  }
  if (source.sourceType === "eltec-rom-xml") {
    const match = /^level1\/(ROM\d{3})\.xml$/u.exec(String(source.path ?? ""));
    const id = match?.[1];
    const expectedSourceId = id ? "eltec-rom-" + id.toLowerCase() : "";
    const expectedUrl = id
      ? "https://raw.githubusercontent.com/" + ELTEC_ROM_REPOSITORY + "/" + ELTEC_ROM_COMMIT + "/level1/" + id + ".xml"
      : "";
    if (source.languageBase !== "ro" || source.languageName !== "Romanian" ||
        source.iso6393 !== "ron" || source.locale !== "ro" ||
        (source.languageTag !== undefined && source.languageTag !== "ro") ||
        source.sourceId !== expectedSourceId ||
        source.sourceRepo !== ELTEC_ROM_REPOSITORY || source.sourceCommit !== ELTEC_ROM_COMMIT ||
        source.sourceUrl !== expectedUrl ||
        source.rightsProofUrl !== ELTEC_ROM_README || source.sourceProofUrl !== ELTEC_ROM_DOI ||
        source.workLicense !== "Public domain (ELTeC-rom v0.9.0 release declaration)" ||
        source.collectionLicense !== "CC-BY-4.0 (TEI markup only; not used as training text)" ||
        source.publicDomainVerified !== true || source.rightsJurisdiction !== "not-specified-by-release" ||
        !/^[a-f0-9]{40}$/u.test(String(source.blobSha ?? "")) ||
        !Number.isSafeInteger(source.blobSize) || source.blobSize < 1 || source.blobSize > 2 * 1024 * 1024 ||
        source.trainingSampleCodePointLimit !== 4000) {
      rejectSource(id ?? "unknown", "SOURCE_NOT_ALLOWLISTED",
        "ELTeC-rom entry is not pinned to a verified Romanian public-domain TEI work and the v0.9.0 release.");
    }
    return true;
  }
  if (source.sourceType === "commons-public-domain-scan") {
    if (id !== INDONESIAN_SOURCE_ID ||
        source.workLicense !== "Public domain in Indonesia" ||
        source.rightsJurisdiction !== "Indonesia" ||
        source.publicationYear !== 1918 || source.author !== "Merari Siregar" ||
        source.authorDeathYear !== 1941 || source.sourceUrl !== INDONESIAN_SOURCE_URL ||
        source.pdfPageRange?.from !== 15 || source.pdfPageRange?.to !== 45 ||
        source.ocrLanguage !== "ind" ||
        source.rightsProofUrl !== "https://commons.wikimedia.org/wiki/File:Si_Djamin_dan_si_Djohan.pdf" ||
        source.authorProofUrl !== "https://id.wikisource.org/wiki/Pengarang:Merari_Siregar" ||
        source.lawProofUrl !== "https://www.wipo.int/wipolex/en/legislation/details/15600") {
      rejectSource(id,"SOURCE_NOT_ALLOWLISTED","Indonesian scan does not match its specifically verified source and rights record.");
    }
    return true;
  }
  rejectSource(id,"SOURCE_NOT_ALLOWLISTED","This source family has no verified RUNTIME-30 acquisition adapter.");
}

/** Explicit alias used by the dedicated allowlisted training pipeline. */
export const assertApprovedTrainingSource = assertApprovedTestValidationSource;
