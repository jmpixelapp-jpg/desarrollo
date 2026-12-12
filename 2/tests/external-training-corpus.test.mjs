import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  mapExternalLanguage, findCommonVoiceValidatedSentencesTsvFiles, validateCommonVoiceLicenseManifest, classifyExternalLicense, normalizeCommonCorpusRows,
  parseCommonVoiceValidatedSentencesTsv, parseTatoebaCc0Tsv, parseTatoebaCc0ExportIndex,
  reconstructTatoebaCc0Snapshot, prepareExternalTrainingRecords,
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

test("Tatoeba snapshot reconstruction filters only post-snapshot rows and requires exact bytes and digest", () => {
  const before = "1001\teng\tA sentence from the pinned weekly CC0 export.\t2026-12-03\n";
  const boundary = "1002\tesp\tOtra oración con fecha límite.\t2026-12-05\n";
  const after = "1003\teng\tA sentence added in a later weekly export.\t2026-12-12\n";
  const expected = before + boundary;
  const result = reconstructTatoebaCc0Snapshot(before + boundary + after, {
    snapshotDate: "2026-12-05",
    snapshotTimestamp: "2026-12-05T06:10:00.000Z",
    expectedSha256: sha256(expected),
    expectedBytes: Buffer.byteLength(expected, "utf8")
  });
  assert.equal(result.text, expected);
  assert.equal(result.includedRows, 2);
  assert.equal(result.excludedRows, 1);
  assert.equal(result.status, "reconstructed-exact-pinned-snapshot-from-current-official-cc0-export");
  assert.throws(() => reconstructTatoebaCc0Snapshot(before + boundary + after, {
    snapshotDate: "2026-12-05",
    snapshotTimestamp: "2026-12-05T06:10:00.000Z",
    expectedSha256: "0".repeat(64),
    expectedBytes: Buffer.byteLength(expected, "utf8")
  }), /cannot be reconstructed exactly/u);
  assert.throws(() => reconstructTatoebaCc0Snapshot("1004\teng\tBad date.\tunknown\n", {
    snapshotDate: "2026-12-05",
    snapshotTimestamp: "2026-12-05T06:10:00.000Z",
    expectedSha256: sha256("x"),
    expectedBytes: 1
  }), /invalid last-modified date/u);
});

test("Tatoeba snapshot reconstruction compares SQL timestamps against the exact UTC export cutoff", () => {
  const before = "2001\teng\tBefore cutoff.\t2026-12-05 06:09:59\n";
  const boundary = "2002\teng\tAt cutoff.\t2026-12-05 06:10:00\n";
  const after = "2003\teng\tAfter cutoff.\t2026-12-05 06:10:01\n";
  const expected = before + boundary;
  const result = reconstructTatoebaCc0Snapshot(before + boundary + after, {
    snapshotDate: "2026-12-05",
    snapshotTimestamp: "2026-12-05T06:10:00.000Z",
    snapshotTimestamp: "2026-12-05T06:10:00.000Z",
    expectedSha256: sha256(expected),
    expectedBytes: Buffer.byteLength(expected, "utf8")
  });
  assert.equal(result.text, expected);
  assert.equal(result.includedRows, 2);
  assert.equal(result.excludedRows, 1);
});

test("Tatoeba export index pins exact CC0 snapshot date, UTC time and byte size", () => {
  const html = '<html><body><a href="sentences_CC0.csv">sentences_CC0.csv</a> 12-Dec-2026 06:12 41878100</body></html>';
  const result = parseTatoebaCc0ExportIndex(html, { expectedSnapshotDate: "2026-12-12" });
  assert.deepEqual(result, {
    sourceFile: "sentences_CC0.csv",
    snapshotDate: "2026-12-12",
    snapshotTimeUtc: "06:12",
    snapshotTimestamp: "2026-12-12T06:12:00.000Z",
    sizeBytes: 41878100,
    indexUrl: "https://downloads.tatoeba.org/exports/"
  });
});

test("Tatoeba index parsing can inspect the latest snapshot without relabeling it to a requested version", () => {
  const html = '<tr><td><a href="sentences_CC0.csv">sentences_CC0.csv</a></td><td>12-Dec-2026 06:12</td><td>41878100</td></tr>';
  const result = parseTatoebaCc0ExportIndex(html);
  assert.equal(result.snapshotDate, "2026-12-12");
  assert.equal(result.sizeBytes, 41878100);
});

test("Tatoeba parser accepts Apache autoindex table cells around the CC0 file entry", () => {
  const html = [
    "<html><body><table>",
    '<tr><td><a href="sentences.csv">sentences.csv</a></td><td align="right">12-Dec-2026 06:01</td><td align="right">764238891</td></tr>',
    '<tr><td><a href="sentences_CC0.csv">sentences_CC0.csv</a></td><td align="right">12-Dec-2026 06:12</td><td align="right">41,878,100</td></tr>',
    "</table></body></html>"
  ].join("");
  const result = parseTatoebaCc0ExportIndex(html, { expectedSnapshotDate: "2026-12-12" });
  assert.equal(result.snapshotTimestamp, "2026-12-12T06:12:00.000Z");
  assert.equal(result.sizeBytes, 41878100);
});

test("Tatoeba export index rejects stale dates, missing CC0 files, invalid dates and unsafe sizes", () => {
  const row = (date, time = "06:12", bytes = "41878100") =>
    '<a href="sentences_CC0.csv">sentences_CC0.csv</a> ' + date + " " + time + " " + bytes;
  assert.throws(() => parseTatoebaCc0ExportIndex(row("05-Dec-2026"), {
    expectedSnapshotDate: "2026-12-12"
  }), /does not match requested dataset version/u);
  assert.throws(() => parseTatoebaCc0ExportIndex('<a href="sentences.csv">sentences.csv</a> 12-Dec-2026 06:12 100', {
    expectedSnapshotDate: "2026-12-12"
  }), /does not contain the exact sentences_CC0.csv/u);
  assert.throws(() => parseTatoebaCc0ExportIndex(row("32-Dec-2026"), {
    expectedSnapshotDate: "2026-12-12"
  }), /invalid CC0 snapshot date/u);
  assert.throws(() => parseTatoebaCc0ExportIndex(row("12-Dec-2026", "25:00"), {
    expectedSnapshotDate: "2026-12-12"
  }), /invalid CC0 snapshot date/u);
  assert.throws(() => parseTatoebaCc0ExportIndex(row("12-Dec-2026", "06:12", "0"), {
    expectedSnapshotDate: "2026-12-12"
  }), /size is invalid/u);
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

test("Common Voice scanner selects only validated_sentences.tsv for catalogued locale folders", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-commonvoice-"));
  try {
    const englishDir = join(root, "cv-corpus-27.0-2026-09-05", "en");
    const portugueseDir = join(root, "cv-corpus-27.0-2026-09-05", "pt-BR");
    const ignoredDir = join(root, "cv-corpus-27.0-2026-09-05", "xx");
    await Promise.all([englishDir, portugueseDir, ignoredDir].map(path => mkdir(path, { recursive: true })));
    const header = "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count";
    const englishRow = "cv-1\tA short validated sentence for testing.\ten\tgeneral\tmanual\ttrue\t2";
    await writeFile(join(englishDir, "validated_sentences.tsv"), header + "\n" + englishRow + "\n");
    await writeFile(join(portugueseDir, "validated_sentences.tsv"), header + "\n" + "cv-2\tUma frase validada para o teste.\tpt-BR\tgeneral\tmanual\ttrue\t1\n");
    await writeFile(join(ignoredDir, "validated_sentences.tsv"), header + "\n" + englishRow + "\n");
    // The retired validated.tsv layout must not be mistaken for the v27 sentence export.
    await writeFile(join(englishDir, "validated.tsv"), "client_id\tpath\tsentence\nlegacy\tclip.mp3\tLegacy row.\n");
    const found = await findCommonVoiceValidatedSentencesTsvFiles(root, catalog);
    assert.equal(found.length, 2);
    assert.deepEqual(found.map(item => item.languageTag), ["en", "pt-BR"]);
    assert.ok(found.every(item => item.relativePath.endsWith("validated_sentences.tsv")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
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

test("Common Voice v27 imports only eligible sentence values and discards control metadata", () => {
  const tsv = [
    "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count",
    "cvs-1\tA short public sentence.\ten-US\tgeneral\tmanual\ttrue\t2",
    "cvs-2\tAn unused sentence is excluded.\ten-US\tgeneral\tmanual\tfalse\t5",
    "cvs-3\tA sentence without clips is excluded.\ten-US\tgeneral\tmanual\ttrue\t0"
  ].join("\n");
  const rows = parseCommonVoiceValidatedSentencesTsv(tsv, {
    language: "en-US", datasetVersion: "v27.0",
    sourceUrl: "https://mozilladatacollective.com/datasets/cmu621h7g00nhnq07sd8d8xat"
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].text, "A short public sentence.");
  assert.equal(rows[0].license, "CC0-1.0");
  assert.equal(rows[0].sourceRecordId, "cv-v27.0-en-US-row-00000002");
  assert.equal(rows[0].sourceUrl, "https://mozilladatacollective.com/datasets/cmu621h7g00nhnq07sd8d8xat");
  for (const field of ["sentence_id", "variant", "sentence_domain", "source", "is_used", "clips_count", "client_id", "path", "age", "gender"]) {
    assert.equal(Object.hasOwn(rows[0], field), false, field + " must not be retained");
  }
});

test("Common Voice v27 parser rejects incomplete schemas, malformed controls and duplicate sentence IDs", () => {
  assert.throws(() => parseCommonVoiceValidatedSentencesTsv("sentence\ntext", { language: "en", datasetVersion: "v27.0" }), /requiere las columnas/u);
  const header = "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count";
  assert.throws(() => parseCommonVoiceValidatedSentencesTsv(header + "\n1\tText here.\ten\tg\ts\tmaybe\t1", { language: "en", datasetVersion: "v27.0" }), /is_used inválido/u);
  assert.throws(() => parseCommonVoiceValidatedSentencesTsv(header + "\n1\tText here.\ten\tg\ts\ttrue\t1\n1\tOther text.\ten\tg\ts\tfalse\t0", { language: "en", datasetVersion: "v27.0" }), /sentence_id duplicado/u);
});

test("Common Voice v27 requires a per-locale CC0 attestation from Mozilla Data Collective", () => {
  const manifest = {
    schemaVersion: "1.0.0",
    provider: "Mozilla Data Collective",
    release: "v27.0",
    datasets: [
      { languageTag: "en-US", datasetUrl: "https://mozilladatacollective.com/datasets/cmu621h7g00nhnq07sd8d8xat", license: "CC0-1.0", verifiedAt: "2026-12-03" },
      { languageTag: "pt-BR", datasetUrl: "https://mozilladatacollective.com/datasets/cmu621h7g00nhnq07sd8d8xat", license: "CC0-1.0", verifiedAt: "2026-12-03" }
    ]
  };
  const attestations = validateCommonVoiceLicenseManifest(manifest, { catalog, datasetVersion: "v27.0", requiredTags: ["en-US", "pt-BR"] });
  assert.equal(attestations.get("en-US").license, "CC0-1.0");
  assert.throws(() => validateCommonVoiceLicenseManifest({ ...manifest, datasets: manifest.datasets.slice(0, 1) }, {
    catalog, datasetVersion: "v27.0", requiredTags: ["en-US", "pt-BR"]
  }), /Falta la confirmación CC0-1.0/u);
  assert.throws(() => validateCommonVoiceLicenseManifest({ ...manifest, datasets: [{ ...manifest.datasets[0], license: "CC-BY-4.0" }] }, {
    catalog, datasetVersion: "v27.0", requiredTags: ["en-US"]
  }), /attestation CC0-1.0 exacta/u);
  assert.throws(() => validateCommonVoiceLicenseManifest({ ...manifest, datasets: [{ ...manifest.datasets[0], datasetUrl: "https://example.org/dataset" }] }, {
    catalog, datasetVersion: "v27.0", requiredTags: ["en-US"]
  }), /página HTTPS oficial/u);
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
  assert.deepEqual(result.report.languageTags, { en: 1 });
  assert.equal(result.report.explicitLanguageTagDocuments, 0);
  assert.equal(result.report.explicitRegionalVariantDocuments, 0);
  assert.equal(result.report.baseLanguageFallbackDocuments, 1);
  assert.equal(result.report.representedTargetLanguageTagCount, 1);
  assert.ok(result.report.missingTargetLanguageTags.includes("en-US"));
});

test("reports exact regional-tag coverage separately from base-language fallback", () => {
  const rows = [
    { sourceRecordId: "en-fallback", sourceUrl: "https://example.org/en", language: "eng", license: "CC0-1.0",
      creator: "Archive", title: "English base", text: "An original English base-language record with enough words." },
    { sourceRecordId: "en-us-exact", sourceUrl: "https://example.org/en-us", language: "en-US", license: "CC0-1.0",
      creator: "Archive", title: "US English", text: "An independently sourced United States English regional record." },
    { sourceRecordId: "pt-br-exact", sourceUrl: "https://example.org/pt-br", language: "pt-BR", license: "CC0-1.0",
      creator: "Archive", title: "Brazilian Portuguese", text: "Um registro original em português brasileiro com conteúdo distinto." }
  ];
  const result = prepareExternalTrainingRecords(rows, {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", catalog
  });
  assert.equal(result.accepted.length, 3);
  assert.deepEqual(result.report.languageTags, { en: 1, "en-US": 1, "pt-BR": 1 });
  assert.equal(result.report.explicitLanguageTagDocuments, 2);
  assert.equal(result.report.explicitRegionalVariantDocuments, 2);
  assert.equal(result.report.baseLanguageFallbackDocuments, 1);
  assert.equal(result.report.representedTargetLanguageTagCount, 3);
  assert.ok(result.report.missingTargetLanguageTags.includes("pt"));
  assert.equal(result.report.missingTargetLanguageTags.includes("en-US"), false);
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

test("deduplicates normalized text across source datasets before train/holdout splitting", () => {
  const records = [];
  for (let index = 0; index < 40; index += 1) {
    const text = ("The archive opens its doors to readers every morning. ").repeat(5) + String(index);
    records.push({
      schemaVersion: "1.0.0", documentId: "mozilla-" + index, datasetId: "mozilla-common-voice",
      datasetVersion: "v27.0", baseLanguage: "en", license: "cc0-1.0",
      textSha256: sha256(text), text
    });
  }
  const duplicateText = records[0].text.toLowerCase();
  const duplicate = {
    schemaVersion: "1.0.0", documentId: "pleias-copy", datasetId: "pleias-common-corpus",
    datasetVersion: "v1", baseLanguage: "en", license: "cc-by-4.0",
    attributionRequired: true, textSha256: sha256(duplicateText), text: duplicateText
  };
  const model = trainCharacterNgramProfiles([...records, duplicate]);
  const reversedModel = trainCharacterNgramProfiles([duplicate, ...records.slice().reverse()]);

  assert.equal(model.inputRecords, 41);
  assert.equal(model.uniqueLanguageTextRecords, 40);
  assert.equal(model.duplicateLanguageTextRecordsExcluded, 1);
  assert.equal(model.trainingDocuments + model.holdoutDocuments, 40);
  assert.equal(model.deduplicationKey, "baseLanguage+SHA-256(NFC+lowercase(text))");
  assert.equal(model.attributionRequired, false);
  assert.deepEqual(model.holdoutEvaluation, reversedModel.holdoutEvaluation);
  assert.equal(model.trainingDocuments, reversedModel.trainingDocuments);
  assert.equal(model.holdoutDocuments, reversedModel.holdoutDocuments);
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
  assert.equal(evaluation.eligibleHoldoutDocuments, 15);
  assert.equal(evaluation.overall.evaluatedDocuments, 15);
  assert.equal(evaluation.overall.top1Accuracy, 1);
  assert.equal(evaluation.overall.macroAverageTop1Accuracy, 1);
  assert.deepEqual(Object.keys(evaluation.byLanguage), ["en", "es"]);
  assert.equal(evaluation.byLanguage.en.holdoutDocuments, 4);
  assert.equal(evaluation.byLanguage.es.holdoutDocuments, 11);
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
  const trainingRecord = records.find(record => {
    const normalizedHash = sha256(record.text.normalize("NFC").toLowerCase());
    const languageTextKey = record.baseLanguage + ":" + normalizedHash;
    return Number.parseInt(sha256(languageTextKey).slice(0, 2), 16) % 10 !== 0;
  });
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
