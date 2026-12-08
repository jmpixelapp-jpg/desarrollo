import { createHash } from "node:crypto";

function fail(message) {
  throw new TypeError("Common Voice neural adapter: " + message);
}
function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
function safeId(value) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(value);
}
function https(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

export function adaptCommonVoicePreparedRecords(rows, report, targetVariantsByLanguage, verifiedLocales) {
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 500000 ||
      !report || report.datasetId !== "mozilla-common-voice" || report.datasetVersion !== "v27.0" ||
      report.trainingOnly !== true || report.audioIncluded !== false ||
      report.speakerIdentifiersIncluded !== false || report.demographicMetadataIncluded !== false ||
      report.sourceTextIncludedInReport !== false || report.data30InventoryEffect !== "none" ||
      report.productRuntimeEffect !== "none" || report.gateEffect !== "none" ||
      report.acceptedDocuments !== rows.length || !Array.isArray(report.selectedTags) ||
      report.selectedTags.length < 1 || report.selectedTags.length > 7 ||
      new Set(report.selectedTags).size !== report.selectedTags.length ||
      !Array.isArray(report.importedTags) || !Array.isArray(report.sourceFiles) ||
      report.datasetCount !== report.sourceFiles.length || report.sourceFiles.length !== report.selectedTags.length ||
      !targetVariantsByLanguage || typeof targetVariantsByLanguage !== "object" ||\n      !Array.isArray(verifiedLocales) || verifiedLocales.length < 1) {
    fail("recibo v27.0 incompleto, no train-only o incompatible con los límites de privacidad.");
  }
  const selected = new Set(report.selectedTags);
  const imported = new Set(report.importedTags);
  if ([...imported].some(tag => !selected.has(tag))) fail("el recibo incluye tags no seleccionados.");
  const verifiedByTag = new Map(verifiedLocales.filter(item => item?.release === "v27.0").map(item => [item.languageTag, item]));\n  const sources = new Map();
  for (const source of report.sourceFiles) {
    const verified = source ? verifiedByTag.get(source.languageTag) : null;
    if (!source || !verified || !selected.has(source.languageTag) ||
        typeof source.baseLanguage !== "string" ||
        !targetVariantsByLanguage[source.baseLanguage]?.includes(source.languageTag) ||
        source.baseLanguage !== verified.baseLanguage ||
        source.datasetId !== verified.datasetId || source.datasetUrl !== verified.datasetUrl ||
        source.license !== verified.license || source.release !== verified.release ||
        !safeId(source.datasetId) ||
        source.datasetUrl !== "https://mozilladatacollective.com/datasets/" + source.datasetId ||
        source.license !== "CC0-1.0" || source.release !== "v27.0" ||
        !Number.isSafeInteger(source.archiveBytes) || source.archiveBytes <= 0 ||
        !/^[a-f0-9]{64}$/u.test(source.archiveSha256 ?? "") ||
        (typeof source.validatedSentencesMember !== "string" || source.validatedSentencesMember.split("/").at(-1) !== "validated_sentences.tsv" || source.validatedSentencesMember.startsWith("/") || source.validatedSentencesMember.includes("\\") || source.validatedSentencesMember.split("/").includes("..")) ||
        !Number.isSafeInteger(source.validatedSentencesBytes) || source.validatedSentencesBytes <= 0 ||
        !Number.isSafeInteger(source.eligibleSentences) || source.eligibleSentences < 0 ||
        source.audioImported !== false || source.speakerMetadataImported !== false ||
        !https(source.datasetUrl) || sources.has(source.languageTag)) {
      fail("receipt de fuente no coincide con dataset CC0, release, locale exacto o hash de archivo.");
    }
    sources.set(source.languageTag, source);
  }
  const rowTags = new Set();
  const seenSourceRecords = new Set();
  const seenDocuments = new Set();
  const documents = [];
  for (const row of rows) {
    const source = sources.get(row?.languageTag);
    if (!source || !imported.has(row.languageTag) ||
        row.datasetId !== "mozilla-common-voice" || row.datasetVersion !== "v27.0" ||
        row.baseLanguage !== source.baseLanguage || row.languageTagWasExplicit !== true ||
        row.sourceLanguageCode !== row.languageTag || row.textType !== "sentence" ||
        row.license !== "cc0-1.0" || row.attributionRequired !== false || row.attribution !== null ||
        row.audioIncluded !== false || row.speakerMetadataIncluded !== false ||
        row.sourceUrl !== source.datasetUrl || !https(row.sourceUrl) ||
        !safeId(row.sourceRecordId) || !safeId(row.documentId) ||
        typeof row.text !== "string" || !row.text.trim() || Array.from(row.text).length > 10000 ||
        !/^[a-f0-9]{64}$/u.test(row.textSha256 ?? "") || sha256(row.text) !== row.textSha256 ||
        !targetVariantsByLanguage[row.baseLanguage]?.includes(row.languageTag)) {
      fail("registro preparado no conserva licencia CC0, locale explícito, procedencia, privacidad o SHA-256.");
    }
    if (seenSourceRecords.has(row.sourceRecordId) || seenDocuments.has(row.documentId)) {
      fail("sourceRecordId o documentId duplicado.");
    }
    seenSourceRecords.add(row.sourceRecordId);
    seenDocuments.add(row.documentId);
    rowTags.add(row.languageTag);
    documents.push({
      text: row.text,
      language: row.baseLanguage,
      variant: row.languageTag,
      split: "train",
      documentId: row.documentId,
      sourceId: "mozilla-common-voice",
      sampleLimit: 2
    });
  }
  if (rowTags.size !== imported.size || [...imported].some(tag => !rowTags.has(tag))) {
    fail("los tags importados no coinciden exactamente con los registros preparados.");
  }
  for (const tag of imported) {
    const count = documents.filter(item => item.variant === tag).length;
    if (report.languageTagCounts[tag] !== count) fail("el conteo de frases admitidas por locale no coincide con el recibo.");
  }
  return {
    documents,
    metadata: {
      datasetId: "mozilla-common-voice",
      datasetVersion: "v27.0",
      license: "CC0-1.0",
      selectedTags: [...selected].sort(),
      importedTags: [...imported].sort(),
      datasetCount: sources.size,
      acceptedDocuments: documents.length,
      sourceFiles: [...sources.values()].map(source => ({
        languageTag: source.languageTag,
        baseLanguage: source.baseLanguage,
        datasetId: source.datasetId,
        datasetUrl: source.datasetUrl,
        license: source.license,
        release: source.release,
        archiveBytes: source.archiveBytes,
        archiveSha256: source.archiveSha256,
        validatedSentencesBytes: source.validatedSentencesBytes,
        eligibleSentences: source.eligibleSentences
      }))
    }
  };
}
