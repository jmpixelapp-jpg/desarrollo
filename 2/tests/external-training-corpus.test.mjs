import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  mapExternalLanguage, findCommonVoiceValidatedTsvFiles, classifyExternalLicense, normalizeCommonCorpusRows,
  parseCommonVoiceTsv, parseCommonVoiceValidatedSentencesTsv,
  parseTatoebaCc0Tsv, parseTatoebaExportIndex, resolveTatoebaDatasetVersion,
  prepareExternalTrainingRecords, buildExternalTargetCoverage,
  trainCharacterNgramProfiles, evaluateCharacterNgramHoldout, scoreTextAgainstNgramProfile
} from "../scripts/prepare-external-training-corpus.mjs";

const sha256 = value => createHash("sha256").update(value).digest("hex");

const targets = [
  { baseLanguage: "en", languageTag: "en" }, { baseLanguage: "en", languageTag: "en-US" },
  { baseLanguage: "zh", languageTag: "zh" }, { baseLanguage: "bn", languageTag: "bn" }, { baseLanguage: "no", languageTag: "no" },
  { baseLanguage: "no", languageTag: "nb" }, { baseLanguage: "no", languageTag: "nn" },
  { baseLanguage: "pt", languageTag: "pt" }, { baseLanguage: "pt", languageTag: "pt-BR" }
];
const catalog = {
  targets,
  packages: new Map([
    ["en", { targetVariantTags: ["en", "en-US"] }], ["zh", { targetVariantTags: ["zh"] }], ["bn", { targetVariantTags: ["bn"] }],
    ["no", { targetVariantTags: ["no", "nb", "nn"] }], ["pt", { targetVariantTags: ["pt", "pt-BR"] }]
  ])
};

test("maps ISO-639-1/3 and never invents a regional tag", () => {
  assert.deepEqual(mapExternalLanguage("eng_Latn", catalog), { baseLanguage: "en", languageTag: "en", exactTag: false });
  assert.deepEqual(mapExternalLanguage("pt-BR", catalog), { baseLanguage: "pt", languageTag: "pt-BR", exactTag: true });
  assert.deepEqual(mapExternalLanguage("nob", catalog), { baseLanguage: "no", languageTag: "no", exactTag: false });
  assert.equal(mapExternalLanguage("xx", catalog), null);
});

test("license screening defaults to Public Domain and CC0 only", () => {
  assert.equal(classifyExternalLicense("Public Domain").status, "approved");
  assert.equal(classifyExternalLicense("CC0-1.0").status, "approved");
  assert.equal(classifyExternalLicense("CC-BY-4.0").status, "blocked");
  assert.equal(classifyExternalLicense("CC-BY-NC-4.0", { allowAttribution: true }).status, "blocked");
  assert.equal(classifyExternalLicense("unknown").status, "blocked");
  assert.equal(classifyExternalLicense("https://creativecommons.org/publicdomain/zero/1.0/").licenseId, "cc0-1.0");
  assert.equal(classifyExternalLicense("https://creativecommons.org/licenses/by/4.0/").status, "blocked");
  assert.equal(classifyExternalLicense("https://opendatacommons.org/licenses/by/1-0/", { allowAttribution: true }).licenseId, "odc-by-1.0");
});

test("explicit attribution switch accepts CC-BY/ODC-By only with attribution", () => {
  assert.equal(classifyExternalLicense("CC BY 4.0", { allowAttribution: true }).attributionRequired, true);
  assert.equal(classifyExternalLicense("ODC-By-1.0", { allowAttribution: true }).licenseId, "odc-by-1.0");
});

test("normalizes Common Corpus metadata and hashes long IDs to safe deterministic IDs", () => {
  const rows = normalizeCommonCorpusRows([{
    identifier: "https://example.org/archive/document-1", license: "Public Domain",
    language: "English", creator: "Archive", title: "Historical notice", text: "An openly licensed example document."
  }], "snapshot-3");
  assert.match(rows[0].sourceRecordId, /^record-[a-f0-9]{32}$/);
  assert.equal(rows[0].sourceUrl, "https://example.org/archive/document-1");
});

test("Tatoeba CC0 TSV maps ISO-639-3 IDs and retains only CC0 sentence provenance", () => {
  const tsv = [
    "1001\teng\tA short sentence from a CC0 contributor.\t2026-11-28",
    "1002\tcmn\t这是一句简短的中文句子。\t2026-11-28",
    "1003\tben\tএটি একটি ছোট বাক্য।\t2026-11-28"
  ].join("\n");
  const rows = parseTatoebaCc0Tsv(tsv, { datasetVersion: "2026-11-28" });
  assert.equal(rows.length, 3);
  assert.equal(rows[0].sourceRecordId, "1001");
  assert.equal(rows[0].sourceUrl, "https://tatoeba.org/en/sentences/show/1001");
  assert.equal(rows[0].license, "CC0-1.0");
  assert.equal(rows[1].language, "cmn");
  assert.equal(rows[2].language, "ben");
  const prepared = prepareExternalTrainingRecords(rows, { datasetId: "tatoeba-cc0", datasetVersion: "2026-11-28", catalog });
  assert.equal(prepared.accepted.length, 3);
  assert.deepEqual(prepared.report.licenses, { "cc0-1.0": 3 });
  assert.equal(prepared.accepted[1].baseLanguage, "zh");
  assert.equal(prepared.accepted[2].baseLanguage, "bn");
  assert.equal(prepared.accepted[0].textType, "sentence");
});

test("Tatoeba TSV treats quotes inside unquoted sentences as literal punctuation", () => {
  const tsv = [
    '1004\teng\tHe said "hello" and left.\t2026-11-28',
    '1005\teng\t"Text with\ta tab and ""escaped quotes""."\t2026-11-28'
  ].join("\n");
  const rows = parseTatoebaCc0Tsv(tsv, { datasetVersion: "2026-11-28" });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].text, 'He said "hello" and left.');
  assert.equal(rows[1].text, 'Text with\ta tab and "escaped quotes".');
});

test("Tatoeba parser preserves an opening literal quote without a CSV closing delimiter", () => {
  const tsv = '1006\teng\t"An opening quotation used as literal sentence text.\t2026-11-28';
  const rows = parseTatoebaCc0Tsv(tsv, { datasetVersion: "2026-11-28" });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].text, '"An opening quotation used as literal sentence text.');
});


test("Tatoeba CC0 parser rejects malformed rows and repeated sentence IDs", () => {
  assert.throws(() => parseTatoebaCc0Tsv("1\teng\tOnly three columns", { datasetVersion: "2026-11-28" }), /cuatro campos TSV/u);
  assert.throws(() => parseTatoebaCc0Tsv("1\teng\tFirst sentence text.\t2026-11-28\n1\teng\tSecond sentence text.\t2026-11-28", { datasetVersion: "2026-11-28" }), /ID duplicado/u);
});

test("official Tatoeba index pins the CC0 release date and exact byte length", () => {
  const row = '<a href="sentences_CC0.csv">sentences_CC0.csv</a> 28-Nov-2026 06:13 41873338';
  const html = ["<html><body>", row, "</body></html>"].join("\n");
  const release = parseTatoebaExportIndex(html);

  assert.equal(release.filename, "sentences_CC0.csv");
  assert.equal(release.datasetVersion, "2026-11-28");
  assert.equal(release.publishedAtText, "28-Nov-2026 06:13");
  assert.equal(release.expectedBytes, 41873338);
  assert.equal(release.indexUrl, "https://downloads.tatoeba.org/exports/");
});

test("Tatoeba index rejects missing, duplicate, malformed and oversized entries", () => {
  const row = '<a href="sentences_CC0.csv">sentences_CC0.csv</a> 28-Nov-2026 06:13 41873338';
  assert.throws(() => parseTatoebaExportIndex(""), /HTML no vacío/u);
  assert.throws(() => parseTatoebaExportIndex("<html>no export</html>"), /exactamente una entrada/u);
  assert.throws(() => parseTatoebaExportIndex(row + row), /exactamente una entrada/u);
  assert.throws(() => parseTatoebaExportIndex(row.replace("28-Nov-2026", "31-Feb-2026")), /fecha o el tamaño/u);
  assert.throws(() => parseTatoebaExportIndex(row.replace("41873338", "9999999999")), /fecha o el tamaño/u);
});

test("Tatoeba snapshot labels must match the release date observed in the official index", () => {
  const release = {
    datasetVersion: "2026-11-28",
    expectedBytes: 41873338
  };
  assert.equal(resolveTatoebaDatasetVersion("latest", release), "2026-11-28");
  assert.equal(resolveTatoebaDatasetVersion("2026-11-28", release), "2026-11-28");
  assert.throws(() => resolveTatoebaDatasetVersion("2026-11-21", release), /no coincide con el export oficial/u);
  assert.throws(() => resolveTatoebaDatasetVersion("latest", null), /metadato verificado/u);
});

test("coverage distinguishes base-language evidence from exact regional-tag evidence", () => {
  const records = [
    { baseLanguage: "en", languageTag: "en", languageTagWasExplicit: false },
    { baseLanguage: "no", languageTag: "no", languageTagWasExplicit: false },
    { baseLanguage: "pt", languageTag: "pt", languageTagWasExplicit: false },
    { baseLanguage: "pt", languageTag: "pt-BR", languageTagWasExplicit: true }
  ];
  const coverage = buildExternalTargetCoverage(records, catalog);

  assert.equal(coverage.status, "partial");
  assert.equal(coverage.requiredLanguageCount, 5);
  assert.equal(coverage.presentLanguageCount, 3);
  assert.deepEqual(coverage.presentLanguages, ["en", "no", "pt"]);
  assert.deepEqual(coverage.missingLanguages, ["bn", "zh"]);
  assert.equal(coverage.requiredTargetTagCount, 9);
  assert.equal(coverage.presentTargetTagCount, 4);
  assert.deepEqual(coverage.presentTargetTags, ["en", "no", "pt", "pt-BR"]);
  assert.deepEqual(coverage.missingTargetTags, ["bn", "en-US", "nb", "nn", "zh"]);
  assert.equal(coverage.requiredRegionalVariantCount, 4);
  assert.equal(coverage.presentRegionalVariantCount, 1);
  assert.deepEqual(coverage.presentRegionalTargetTags, ["pt-BR"]);
  assert.deepEqual(coverage.missingRegionalTargetTags, ["en-US", "nb", "nn"]);
  assert.equal(coverage.regionalTagsInferred, false);
  assert.equal(coverage.baseLanguageCoveragePercent, 60);
  assert.equal(coverage.targetTagCoveragePercent, 44.44);
  assert.equal(coverage.regionalVariantCoveragePercent, 25);
});

test("coverage rejects malformed target catalogs instead of silently miscounting tags", () => {
  assert.throws(() => buildExternalTargetCoverage([], null), /Catálogo de targets obligatorio/u);
  assert.throws(() => buildExternalTargetCoverage([], {
    packages: new Map([["en", {}]]),
    targets: [{ baseLanguage: "en", languageTag: "en" }, { baseLanguage: "en", languageTag: "en" }]
  }), /tag ausente, duplicado/u);
});

test("Common Voice multi-locale scanner prefers validated sentence corpora and falls back by locale", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-commonvoice-"));
  try {
    const englishDir = join(root, "cv-corpus-27.0-2026-09-05", "en");
    const portugueseDir = join(root, "cv-corpus-27.0-2026-09-05", "pt-BR");
    const ignoredDir = join(root, "cv-corpus-27.0-2026-09-05", "xx");
    await Promise.all([englishDir, portugueseDir, ignoredDir].map(path => mkdir(path, { recursive: true })));
    const header = "client_id\\tpath\\tsentence\\tage\\tgender\\taccents";
    await writeFile(join(englishDir, "validated.tsv"), header + "\\nspk-1\\tclip.mp3\\tA short sentence for the English corpus.\\tadult\\tunknown\\t\\n");
    await writeFile(join(portugueseDir, "validated.tsv"), header + "\\nspk-2\\tclip.mp3\\tUma frase curta para o corpus em português.\\tadult\\tunknown\\t\\n");
    const textHeader = "sentence_id\\tsentence\\tvariant\\tsentence_domain\\tsource\\tis_used\\tclips_count";
    await writeFile(join(portugueseDir, "validated_sentences.tsv"),
      textHeader + "\\n9001\\tUma frase validada independente do áudio.\\tpt-BR\\tgeneral\\tcommunity\\ttrue\\t2\\n");
    await writeFile(join(ignoredDir, "validated.tsv"), header + "\\nspk-3\\tclip.mp3\\tThis unsupported locale is ignored.\\tadult\\tunknown\\t\\n");
    const found = await findCommonVoiceValidatedTsvFiles(root, catalog);
    assert.equal(found.length, 2);
    assert.deepEqual(found.map(item => item.languageTag), ["en", "pt-BR"]);
    assert.deepEqual(found.map(item => item.fileType), ["validated-clips", "validated-sentences"]);
    assert.ok(found[0].relativePath.endsWith("validated.tsv"));
    assert.ok(found[1].relativePath.endsWith("validated_sentences.tsv"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("Common Voice validated_sentences.tsv preserves only exact catalog variants and drops all other metadata", () => {
  const variantCatalog = {
    targets: [
      { baseLanguage: "ur", languageTag: "ur" },
      { baseLanguage: "ur", languageTag: "ur-PK" },
      { baseLanguage: "ur", languageTag: "ur-IN" }
    ],
    packages: new Map([["ur", { targetVariantTags: ["ur", "ur-PK", "ur-IN"] }]])
  };
  const tsv = [
    "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count",
    "101\tیہ جملہ پاکستان کے لیے واضح مثال ہے۔\tur-PK\tgeneral\tcommunity\ttrue\t4",
    "102\tاین جمله تنها به زبان پایه نسبت داده می‌شود۔\tPakistan Urdu\tgeneral\tcommunity\ttrue\t2",
    "103\tاین جمله با tag زبان دیگر نباید منطقه را اثبات کند۔\tpt-BR\tgeneral\tcommunity\ttrue\t1"
  ].join("\n");
  const rows = parseCommonVoiceValidatedSentencesTsv(tsv, {
    language: "ur", datasetVersion: "v27.0", catalog: variantCatalog, sourceNamespace: "cv-corpus-27.0-2026-09-11/ur"
  });
  assert.equal(rows.length, 3);
  assert.equal(rows[0].sourceRecordId, "cv-v27.0-ur-e2d76f95b7-sentence-101");
  assert.equal(rows[0].language, "ur");
  assert.equal(rows[0].sourceLanguageCode, "ur");
  assert.equal(rows[0].sourceVariantTag, "ur-PK");
  assert.equal(rows[1].sourceVariantTag, null);
  assert.equal(rows[2].sourceVariantTag, null);
  assert.equal(rows[0].text, "یہ جملہ پاکستان کے لیے واضح مثال ہے۔");
  assert.equal(Object.hasOwn(rows[0], "client_id"), false);
  assert.equal(Object.hasOwn(rows[0], "path"), false);
  assert.equal(Object.hasOwn(rows[0], "age"), false);
  assert.equal(Object.hasOwn(rows[0], "gender"), false);

  const prepared = prepareExternalTrainingRecords(rows, {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", catalog: variantCatalog
  });
  assert.deepEqual(prepared.accepted.map(item => item.languageTag), ["ur-PK", "ur", "ur"]);
  assert.deepEqual(prepared.accepted.map(item => item.languageTagWasExplicit), [true, true, true]);
  const coverage = buildExternalTargetCoverage(prepared.accepted, variantCatalog);
  assert.deepEqual(coverage.presentRegionalTargetTags, ["ur-PK"]);
  assert.deepEqual(coverage.missingRegionalTargetTags, ["ur-IN"]);
  assert.equal(coverage.regionalTagsInferred, false);
});

test("Common Voice validated sentence parser rejects duplicate sentence IDs", () => {
  const variantCatalog = {
    targets: [{ baseLanguage: "ur", languageTag: "ur" }],
    packages: new Map([["ur", { targetVariantTags: ["ur"] }]])
  };
  const header = "sentence_id\tsentence\tvariant";
  const row = "7\tایک مختصر جملہ\tur";
  assert.throws(() => parseCommonVoiceValidatedSentencesTsv(
    [header, row, row].join("\n"),
    { language: "ur", datasetVersion: "v27.0", catalog: variantCatalog }
  ), /sentence_id duplicado/u);
});

test("Common Voice deduplication remains independent between language tags", () => {
  const sharedSentence = "A sentence that can legitimately appear in two language releases.";
  const rows = [
    { sourceRecordId: "en-1", sourceUrl: "https://common-voice.github.io/common-voice-docs/en/datasets/", language: "en", license: "CC0-1.0", text: sharedSentence },
    { sourceRecordId: "pt-1", sourceUrl: "https://common-voice.github.io/common-voice-docs/en/datasets/", language: "pt-BR", license: "CC0-1.0", text: sharedSentence }
  ];
  const prepared = prepareExternalTrainingRecords(rows, { datasetId: "mozilla-common-voice", datasetVersion: "v27.0", catalog });
  assert.equal(prepared.accepted.length, 2);
  assert.equal(prepared.duplicates.length, 0);
});

test("Common Voice TSV imports only sentence and drops speaker/audio/demographic fields", () => {
  const tsv = [
    "client_id\tpath\tsentence\tup_votes\tage\tgender\taccents",
    "speaker-secret\tclips/a.mp3\tA short public sentence.\t4\ttwenties\tfemale\tregion"
  ].join("\n");
  const rows = parseCommonVoiceTsv(tsv, { language: "en-US", datasetVersion: "v27.0" });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].text, "A short public sentence.");
  assert.equal(rows[0].license, "CC0-1.0");
  assert.equal(rows[0].sourceRecordId, "cv-v27.0-en-US-row-00000002");
  assert.equal(Object.hasOwn(rows[0], "client_id"), false);
  assert.equal(Object.hasOwn(rows[0], "path"), false);
  assert.equal(Object.hasOwn(rows[0], "age"), false);
  const prepared = prepareExternalTrainingRecords(rows, {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", catalog
  });
  const coverage = buildExternalTargetCoverage(prepared.accepted, catalog);
  assert.deepEqual(coverage.presentLanguages, ["en"]);
  assert.deepEqual(coverage.presentTargetTags, ["en", "en-US"]);
  assert.deepEqual(coverage.presentRegionalTargetTags, ["en-US"]);
  assert.deepEqual(coverage.missingRegionalTargetTags, ["nb", "nn", "pt-BR"]);
  assert.equal(coverage.regionalTagsInferred, false);
});

test("rejects unknown rights, missing source URL and likely direct identifiers", () => {
  const rows = [
    { sourceRecordId: "a", sourceUrl: "https://example.org/a", language: "en", license: "Public Domain", creator: "X", title: "A", text: "A safe document with enough words." },
    { sourceRecordId: "b", sourceUrl: "https://example.org/b", language: "en", license: "all rights reserved", creator: "X", title: "B", text: "Another document that is not approved." },
    { sourceRecordId: "c", sourceUrl: "not-a-url", language: "en", license: "CC0-1.0", creator: "X", title: "C", text: "This document has a clear source missing." },
    { sourceRecordId: "d", sourceUrl: "https://example.org/d", language: "en", license: "CC0-1.0", creator: "X", title: "D", text: "Contact test@example.com for this document." }
  ];
  const result = prepareExternalTrainingRecords(rows, { datasetId: "pleias-common-corpus", datasetVersion: "v1", catalog });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.report.rejectedDocuments, 3);
  assert.equal(result.report.trainingOnly, true);
  assert.equal(result.report.sourceTextIncludedInReport, false);
});

test("deduplicates exact text and maps coverage by base language", () => {
  const text = "A unique and reusable public domain sample document.";
  const rows = [
    { sourceRecordId: "id-one", sourceUrl: "https://example.org/1", language: "eng", license: "Public Domain", creator: "Archive", title: "One", text },
    { sourceRecordId: "id-two", sourceUrl: "https://example.org/2", language: "en", license: "CC0-1.0", creator: "Archive", title: "Two", text }
  ];
  const result = prepareExternalTrainingRecords(rows, { datasetId: "pleias-common-corpus", datasetVersion: "v1", catalog });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.duplicates.length, 1);
  assert.equal(result.report.languageCount, 1);
});

test("CC-BY/ODC-By records retain attribution metadata when explicitly enabled", () => {
  const result = prepareExternalTrainingRecords([{
    sourceRecordId: "by-1", sourceUrl: "https://example.org/by-1", language: "en",
    license: "CC BY 4.0", creator: "Author", title: "Open text",
    text: "This licensed text has sufficient length for the training intake."
  }], { datasetId: "pleias-common-corpus", datasetVersion: "v1", allowAttribution: true, catalog });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].attributionRequired, true);
  assert.equal(result.accepted[0].attribution.sourceUrl, "https://example.org/by-1");
});

test("character n-gram trainer builds a provisional profile and scores text without retaining source text", () => {
  const records = [];
  for (let i = 0; i < 40; i += 1) {
    const text = ("The quiet library opens each morning and welcomes readers. ").repeat(5) + String(i);
    records.push({ schemaVersion: "1.0.0", documentId: "doc-" + i, baseLanguage: "en",
      license: "cc0-1.0", textSha256: sha256(text), text });
  }
  const model = trainCharacterNgramProfiles(records);
  assert.equal(model.modelType, "character-ngram-frequency-profile");
  assert.equal(model.languages.en.trainDocuments + model.languages.en.holdoutDocuments, 40);
  assert.ok(model.languages.en.uniqueNgrams > 0);
  assert.equal(model.textIncluded, false);
  const score = scoreTextAgainstNgramProfile("The quiet library welcomes readers.", model.languages.en);
  assert.equal(score.status, "scored-provisional");
  assert.ok(Number.isFinite(score.score));
});

test("evaluates only deterministic holdout samples and reports language-level metrics without text", () => {
  const records = [];
  for (const language of ["en", "es"]) {
    for (let index = 0; index < 40; index += 1) {
      const sentence = language === "en"
        ? `The quiet library opens each morning and welcomes readers near shelf ${index}. `
        : `La biblioteca tranquila abre cada mañana y recibe lectores junto al estante ${index}. `;
      const text = sentence.repeat(5) + String(index);
      records.push({
        schemaVersion: "1.0.0",
        documentId: language + "-sentence-" + index,
        baseLanguage: language,
        license: "cc0-1.0",
        textSha256: sha256(text),
        text
      });
    }
  }
  const model = trainCharacterNgramProfiles(records);
  const evaluation = model.holdoutEvaluation;
  assert.equal(evaluation.status, "evaluated-provisional");
  assert.equal(model.trainingDocuments + model.holdoutDocuments, 80);
  assert.equal(evaluation.eligibleHoldoutDocuments, 7);
  assert.equal(evaluation.overall.evaluatedDocuments, 7);
  assert.equal(evaluation.overall.top1Accuracy, 1);
  assert.equal(evaluation.overall.macroAverageTop1Accuracy, 1);
  assert.deepEqual(Object.keys(evaluation.byLanguage), ["en", "es"]);
  assert.equal(evaluation.byLanguage.en.holdoutDocuments, 3);
  assert.equal(evaluation.byLanguage.es.holdoutDocuments, 4);
  assert.equal(evaluation.byLanguage.en.status, "evaluated-provisional");
  assert.equal(evaluation.privacy.sourceTextIncluded, false);
  assert.equal(evaluation.privacy.documentIdsIncluded, false);
  assert.equal(evaluation.privacy.sourceHashesIncluded, false);
  const serializedModel = JSON.stringify(model);
  assert.equal(serializedModel.includes("The quiet library opens"), false);
  assert.equal(serializedModel.includes("doc-en-"), false);
  assert.equal(serializedModel.includes("en-sentence-0"), false);
  assert.deepEqual(trainCharacterNgramProfiles(records).holdoutEvaluation, evaluation);
});

test("holdout evaluation excludes records assigned to the training partition", () => {
  const records = [];
  for (const language of ["en", "es"]) {
    for (let index = 0; index < 40; index += 1) {
      const text = (language === "en"
        ? "A quiet library welcomes readers every morning. "
        : "Una biblioteca tranquila recibe lectores cada mañana. ").repeat(7) + String(index);
      records.push({
        schemaVersion: "1.0.0",
        documentId: language + "-split-" + index,
        baseLanguage: language,
        license: "cc0-1.0",
        textSha256: sha256(text),
        text
      });
    }
  }
  const model = trainCharacterNgramProfiles(records);
  const trainingRecord = records.find(record =>
    Number.parseInt(sha256(record.documentId + ":" + record.textSha256).slice(0, 2), 16) % 10 !== 0);
  assert.ok(trainingRecord);
  const result = evaluateCharacterNgramHoldout([trainingRecord], model);
  assert.equal(result.eligibleHoldoutDocuments, 0);
  assert.equal(result.excluded.nonHoldoutRecords, 1);
  assert.equal(result.overall.top1Accuracy, null);
  assert.equal(result.status, "no-evaluable-holdout-samples");
});

test("does not claim trained status or validation accuracy for insufficient data", () => {
  const text = "A very short test example.";
  const model = trainCharacterNgramProfiles([{
    schemaVersion: "1.0.0", documentId: "one", baseLanguage: "en", license: "cc0-1.0",
    textSha256: sha256(text), text
  }]);
  assert.equal(model.languages.en.status, "pilot-insufficient-volume");
  assert.equal(model.holdoutEvaluation.status, "insufficient-trained-language-profiles");
  assert.equal(model.holdoutEvaluation.overall.top1Accuracy, null);
});
