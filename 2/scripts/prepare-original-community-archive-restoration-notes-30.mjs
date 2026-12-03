#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireSourceText } from "./observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = resolve(HERE, "../data/original-written-community-archive-restoration-notes-30/community-archive-restoration-notes-data136.jsonl");
const REPORT = resolve(HERE, "../reports/data136-community-archive-restoration-acquisition.json");
const DATASET_ID = "AREA2-DATA136-ORIGINAL-COMMUNITY-ARCHIVE-RESTORATION-NOTES-30";
const GENRE = "original-community-archive-restoration-notes-136";
const LANGUAGES = Object.freeze(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
const SCRIPT_DIRECTION = Object.freeze({
  en:["Latn","ltr"], zh:["Hans","ltr"], es:["Latn","ltr"], fr:["Latn","ltr"], de:["Latn","ltr"],
  ru:["Cyrl","ltr"], ja:["Jpan","ltr"], pt:["Latn","ltr"], it:["Latn","ltr"], ar:["Arab","rtl"],
  ko:["Kore","ltr"], nl:["Latn","ltr"], hi:["Deva","ltr"], bn:["Beng","ltr"], ur:["Arab","rtl"],
  tr:["Latn","ltr"], pl:["Latn","ltr"], sv:["Latn","ltr"], fa:["Arab","rtl"], id:["Latn","ltr"],
  vi:["Latn","ltr"], el:["Grek","ltr"], he:["Hebr","rtl"], uk:["Cyrl","ltr"], ro:["Latn","ltr"],
  cs:["Latn","ltr"], th:["Thai","ltr"], da:["Latn","ltr"], no:["Latn","ltr"], ta:["Taml","ltr"]
});
const fail = message => { throw new Error("DATA-136: " + message); };

export async function prepareOriginalCommunityArchiveRestorationNotes30({
  writeReport = true,
  reportPath = REPORT
} = {}) {
  const bytes = await readFile(DATA);
  let source;
  try { source = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { fail("el JSONL no contiene UTF-8 válido."); }
  if (source.startsWith("\uFEFF")) fail("no se admite BOM UTF-8.");
  const lines = source.replace(/\n+$/u, "").split("\n");
  if (lines.length !== 30 || lines.some(line => !line.trim())) {
    fail("se requieren exactamente 30 registros JSONL no vacíos.");
  }
  const records = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { fail("JSON inválido en la línea " + (index + 1) + "."); }
  });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  if (catalog.baseLanguageCount !== 30 || catalog.targetVariantCount !== 97) {
    fail("el catálogo local debe mantener 30 idiomas y 97 tags.");
  }
  const seenLanguages = new Set();
  const seenDocuments = new Set();
  const seenSources = new Set();
  const seenTexts = new Set();
  const metrics = [];
  let completeDocuments = 0;
  let partialDocuments = 0;
  let codePoints = 0;
  let graphemes = 0;
  let textUnits = 0;
  let unresolvedGraphemes = 0;

  for (const [index, record] of records.entries()) {
    const language = record?.baseLanguage;
    const expected = SCRIPT_DIRECTION[language];
    const paragraphs = typeof record?.text === "string"
      ? record.text.split(/\r?\n\s*\r?\n/u).filter(item => item.trim().length > 0)
      : [];
    if (!expected || !LANGUAGES.includes(language) || seenLanguages.has(language) ||
        record.variantTag !== language || record.scriptTag !== expected[0] ||
        record.direction !== expected[1]) {
      fail("idioma, tag base, escritura o dirección incorrectos en la línea " + (index + 1) + ".");
    }
    if (record.schemaVersion !== "1.0.0" || record.datasetId !== DATASET_ID ||
        record.family !== "literary-corpus" || record.genre !== GENRE ||
        typeof record.text !== "string" || record.text.trim() !== record.text ||
        Array.from(record.text).length < 150 || paragraphs.length !== 3 ||
        paragraphs.some(item => item.includes("\n") || item.trim() !== item)) {
      fail("esquema, longitud o estructura de tres párrafos inválida para " + language + ".");
    }
    if (record.documentId !== "A2-DATA136-" + language + "-ARCHIVE-001" ||
        record.sourceId !== "A2-DATA136-" + language + "-SRC-ARCHIVE-001" ||
        seenDocuments.has(record.documentId) || seenSources.has(record.sourceId)) {
      fail("ID de documento/fuente ausente o duplicado para " + language + ".");
    }
    const textHash = createHash("sha256").update(record.text, "utf8").digest("hex");
    if (seenTexts.has(textHash)) fail("texto idéntico repetido dentro del lote para " + language + ".");
    if (record.authorshipClass !== "assistant-generated-original-project-writing" ||
        record.creatorReference !== "assistant:openai-gpt-6" || record.origin !== "project-created" ||
        record.humanAuthored !== false || record.thirdPartyContentUsed !== false ||
        record.translationSource !== null || record.sharedSeedReference !== null ||
        record.goldStatus !== "not-gold" || record.productIntakeEligible !== false ||
        record.baseWritingStatus !== "original-base-language-draft") {
      fail("procedencia no conforme para " + language + ".");
    }
    if (!catalog.packages.get(language)?.targetVariantTags.includes(language)) {
      fail("el idioma base no tiene su propio tag canónico: " + language + ".");
    }

    const observation = await acquireSourceText({
      language, variantTag: language, projectId: DATASET_ID,
      documentId: record.documentId, revision: record.revision,
      text: record.text, includeSpans: false, catalog
    });
    if (observation.status !== "complete" ||
        observation.languageFit.scriptStatus === "mismatch" ||
        observation.languageFit.directionStatus === "mismatch" ||
        observation.processedTextUnits !== record.text.length ||
        observation.variantAssessment?.baseLanguageOrthographicEvidence?.language !== language) {
      fail("adquisición incompleta o discordante para " + language + ".");
    }

    seenLanguages.add(language);
    seenDocuments.add(record.documentId);
    seenSources.add(record.sourceId);
    seenTexts.add(textHash);
    completeDocuments += 1;
    codePoints += observation.signals.source.codePoints;
    graphemes += observation.signals.graphemes.clusterCount;
    textUnits += observation.signals.textUnits.units;
    unresolvedGraphemes += observation.signals.textUnits.unresolvedGraphemeCount;
    metrics.push({
      language, documents: 1, status: observation.status,
      codePoints: observation.signals.source.codePoints,
      graphemes: observation.signals.graphemes.clusterCount,
      textUnits: observation.signals.textUnits.units,
      unresolvedGraphemes: observation.signals.textUnits.unresolvedGraphemeCount,
      orthographicEvidence: {
        profileId: observation.variantAssessment.baseLanguageOrthographicEvidence.profileId,
        evidenceMode: observation.variantAssessment.baseLanguageOrthographicEvidence.evidenceMode,
        assessmentStatus: observation.variantAssessment.baseLanguageOrthographicEvidence.status,
        observedMarkerCount: observation.variantAssessment.baseLanguageOrthographicEvidence.observedMarkerCount
      }
    });
  }

  const missingLanguages = LANGUAGES.filter(language => !seenLanguages.has(language));
  if (records.length !== 30 || seenLanguages.size !== 30 || missingLanguages.length !== 0 ||
      seenDocuments.size !== 30 || seenSources.size !== 30 || seenTexts.size !== 30) {
    fail("la conciliación final 30/30 o la unicidad no coincide.");
  }
  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA136-COMMUNITY-ARCHIVE-RESTORATION-ACQUISITION",
    createdAt: new Date().toISOString(),
    datasetId: DATASET_ID,
    documentCount: records.length,
    representedLanguageCount: seenLanguages.size,
    representedBaseTagCount: seenLanguages.size,
    missingLanguages,
    uniqueDocumentIds: seenDocuments.size,
    uniqueSourceIds: seenSources.size,
    uniqueTexts: seenTexts.size,
    acquisition: {
      completeDocuments, partialDocuments, codePoints, graphemes, textUnits,
      unresolvedGraphemes,
      byLanguage: metrics.sort((a, b) => LANGUAGES.indexOf(a.language) - LANGUAGES.indexOf(b.language))
    },
    provenance: {
      authorshipClass: "assistant-generated-original-project-writing",
      humanAuthored: false, thirdPartyContentUsed: false,
      goldStatus: "not-gold", nativeSpeakerReviewed: false
    },
    privacy: {
      sourceTextIncluded: false, sourceSurfacesIncluded: false,
      documentIdsIncluded: false, sourceIdsIncluded: false,
      individualTextHashesIncluded: false
    },
    mainData30Modified: false,
    gateEffect: "none",
    productIntakeEligible: false,
    interpretation: "not-started"
  };
  if (writeReport) {
    await mkdir(dirname(resolve(reportPath)), { recursive: true });
    await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", "utf8");
  }
  return report;
}

async function main() {
  const report = await prepareOriginalCommunityArchiveRestorationNotes30();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(() => { process.exitCode = 0; }).catch(error => {
    const message = error instanceof Error ? error.message : "Error desconocido.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
