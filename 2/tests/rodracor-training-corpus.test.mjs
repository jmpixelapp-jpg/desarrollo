import test from "node:test";
import assert from "node:assert/strict";
import {
  DATASET_ID,
  DATASET_VERSION,
  SOURCE_COMMIT,
  prepareRoDraCorTrainingRecords,
  validateRoDraCorTrainingRecords
} from "../scripts/prepare-rodracor-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const ARCHIVE_SHA = "a".repeat(64);
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const PD = "https://creativecommons.org/share-your-work/public-domain/";
const BODY = "Un fragment de text românesc pentru teatru, cu replici și indicații scenice. " +
  "Personajul continuă să vorbească despre cetate, familie, oameni și alegerile lor.";

function tei({
  id = "ro000021",
  language = "ro",
  corpusTarget = CC0,
  corpusText = "CC0 1.0",
  originalTarget = PD,
  originalText = "public domain",
  digitalTarget = "https://creativecommons.org/licenses/by/3.0/ro/legalcode",
  body = BODY
} = {}) {
  const bodyText = body.replace(/&/gu, "&amp;");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<TEI xmlns="http://www.tei-c.org/ns/1.0" xml:id="' + id + '" xml:lang="' + language + '">',
    '  <teiHeader>',
    '    <fileDesc>',
    '      <titleStmt><title>Farmazonul din Hârlău</title><author><persName>Vasile Alecsandri</persName></author></titleStmt>',
    '      <publicationStmt><publisher>DraCor</publisher><availability><licence target="' + corpusTarget + '">' + corpusText + '</licence></availability></publicationStmt>',
    '      <sourceDesc>',
    '        <bibl type="digitalSource">',
    '          <ref target="https://example.org/digital-source">Biblioteca Metropolitană</ref>',
    '          <availability><licence target="' + digitalTarget + '">CC-BY-3.0</licence></availability>',
    '        </bibl>',
    '        <bibl type="originalSource">',
    '          <title>La Cantora Foaiei Sătești</title>',
    '          <date when="1840"/>',
    '          <availability><licence target="' + originalTarget + '">' + originalText + '</licence></availability>',
    '        </bibl>',
    '        <listEvent><event type="print" when="1840"/></listEvent>',
    '      </sourceDesc>',
    '    </fileDesc>',
    '    <profileDesc><langUsage><language ident="ro"/></langUsage></profileDesc>',
    '  </teiHeader>',
    '  <text><body><div type="act"><head>ACTUL I</head><sp><speaker>Personaj</speaker><p>' + bodyText + '</p><stage>Intră în cameră.</stage></sp></div></body></text>',
    '</TEI>'
  ].join("\n");
}
function file(path = "tei/test-play.xml", raw = tei()) {
  return { path, raw };
}
async function catalog() {
  return loadArea2SourceCorpusTargetCatalog();
}

test("prepares RoDraCor as exact Romanian base tag ro and retains source provenance", async () => {
  const targetCatalog = await catalog();
  const result = prepareRoDraCorTrainingRecords([file()], targetCatalog, ARCHIVE_SHA);
  assert.equal(result.records.length, 1);
  const row = result.records[0];
  assert.equal(row.datasetId, DATASET_ID);
  assert.equal(row.datasetVersion, DATASET_VERSION);
  assert.equal(row.sourceCommit, SOURCE_COMMIT);
  assert.equal(row.baseLanguage, "ro");
  assert.equal(row.languageTag, "ro");
  assert.equal(row.languageTagWasExplicit, true);
  assert.equal(row.origin, "external-corpus");
  assert.equal(row.syntheticText, false);
  assert.equal(row.split, "train");
  assert.equal(row.trainingOnly, true);
  assert.equal(row.repositoryContentLicense, "CC0-1.0");
  assert.equal(row.originalWorkLicenseStatement, "public domain");
  assert.equal(row.digitalSourceLicenseStatement, "CC-BY-3.0");
  assert.equal(row.sourceEditionYear, 1840);
  assert.match(row.text, /ACTUL I/u);
  assert.match(row.text, /Personaj/u);
  assert.equal(result.report.representedBaseLanguageCount, 1);
  assert.equal(result.report.representedExactTagCount, 1);
  assert.deepEqual(result.report.representedExactTags, ["ro"]);
  assert.equal(result.report.usage.evaluationOrCalibrationUse, false);
  assert.equal(result.report.usage.targetVariantInference, false);
  assert.equal(result.report.privacy.sourceTextIncludedInReport, false);
});

test("does not infer ro-RO from a TEI file labeled only ro", async () => {
  const targetCatalog = await catalog();
  const result = prepareRoDraCorTrainingRecords([file()], targetCatalog, ARCHIVE_SHA);
  assert.deepEqual(result.report.representedExactTags, ["ro"]);
  const fakeRegionalTarget = {
    ...targetCatalog,
    targets: targetCatalog.targets.filter(item => item.languageTag !== "ro")
      .concat([{ baseLanguage: "ro", languageTag: "ro-ZZ" }])
  };
  assert.equal(fakeRegionalTarget.targets.length, 97);
  assert.throws(() => prepareRoDraCorTrainingRecords([file()], fakeRegionalTarget, ARCHIVE_SHA), /par exacto ro\/ro/u);
  assert.throws(() => prepareRoDraCorTrainingRecords([file("tei/ro-ro.xml", tei({ language: "ro-RO" }))], targetCatalog, ARCHIVE_SHA), /xml:lang="ro"/u);
});

test("requires both the corpus TEI CC0 and a per-work public-domain original", async () => {
  const targetCatalog = await catalog();
  const files = [
    file("tei/good.xml", tei()),
    file("tei/no-cc0.xml", tei({ corpusTarget: "https://creativecommons.org/licenses/by/4.0/", corpusText: "CC-BY-4.0" })),
    file("tei/no-pd.xml", tei({ originalTarget: "https://creativecommons.org/licenses/by/4.0/", originalText: "CC-BY-4.0" }))
  ];
  const result = prepareRoDraCorTrainingRecords(files, targetCatalog, ARCHIVE_SHA);
  assert.equal(result.records.length, 1);
  assert.equal(result.report.excludedByReason["tei-publication-license-not-cc0"], 1);
  assert.equal(result.report.excludedByReason["original-work-not-explicitly-public-domain"], 1);
});

test("filters short texts, possible direct contact data and duplicates", async () => {
  const targetCatalog = await catalog();
  const files = [
    file("tei/kept.xml", tei()),
    file("tei/short.xml", tei({ body: "Prea scurt." })),
    file("tei/contact.xml", tei({ body: BODY + " contact: person@example.org" })),
    file("tei/duplicate.xml", tei())
  ];
  const result = prepareRoDraCorTrainingRecords(files, targetCatalog, ARCHIVE_SHA);
  assert.equal(result.records.length, 1);
  assert.equal(result.report.excludedByReason["body-below-minimum-codepoints"], 1);
  assert.equal(result.report.excludedByReason["possible-direct-contact-data"], 1);
  assert.equal(result.report.excludedByReason["duplicate-text-within-source-and-language"], 1);
});

test("validates content hashes, exact ro label, CC0, rights and train-only partition", async () => {
  const targetCatalog = await catalog();
  const prepared = prepareRoDraCorTrainingRecords([file()], targetCatalog, ARCHIVE_SHA);
  assert.equal(validateRoDraCorTrainingRecords(prepared.records, prepared.report, targetCatalog).length, 1);

  const changedSplit = prepared.records.map(row => ({ ...row, split: "test" }));
  assert.throws(() => validateRoDraCorTrainingRecords(changedSplit, prepared.report, targetCatalog), /registro RoDraCor/u);

  const changedTag = prepared.records.map(row => ({ ...row, languageTag: "ro-RO" }));
  assert.throws(() => validateRoDraCorTrainingRecords(changedTag, prepared.report, targetCatalog), /registro RoDraCor/u);

  const changedText = prepared.records.map(row => ({ ...row, text: row.text + " edit" }));
  assert.throws(() => validateRoDraCorTrainingRecords(changedText, prepared.report, targetCatalog), /registro RoDraCor/u);

  const falseReceipt = {
    ...prepared.report,
    usage: { ...prepared.report.usage, evaluationOrCalibrationUse: true }
  };
  assert.throws(() => validateRoDraCorTrainingRecords(prepared.records, falseReceipt, targetCatalog), /recibo RoDraCor/u);
});

test("rejects receipts or records with a missing archive digest or invalid TEI paths", async () => {
  const targetCatalog = await catalog();
  assert.throws(() => prepareRoDraCorTrainingRecords([file()], targetCatalog, "bad-sha"), /SHA-256/u);
  assert.throws(() => prepareRoDraCorTrainingRecords([{ path: "tei/../bad.xml", raw: tei() }], targetCatalog, ARCHIVE_SHA), /entrada TEI inválida/u);
  const prepared = prepareRoDraCorTrainingRecords([file()], targetCatalog, ARCHIVE_SHA);
  const invalidReceipt = { ...prepared.report, sourceArchiveSha256: "bad" };
  assert.throws(() => validateRoDraCorTrainingRecords(prepared.records, invalidReceipt, targetCatalog), /SHA-256 válido/u);
});
