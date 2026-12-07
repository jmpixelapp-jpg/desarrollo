import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import {
  auditCrossSourceOwnedOverlap,
  runCrossSourceOwnedOverlapCli,
  normalizeCrossSourceComparisonText,
  DEFAULT_EXTERNAL_REGISTRY
} from "../scripts/audit-cross-source-owned-overlap.mjs";

const catalog = Object.freeze({
  baseLanguageCount: 2,
  targetVariantCount: 3,
  packages: new Map([
    ["en", Object.freeze({ baseLanguage: "en", targetVariantTags: ["en", "en-US"] })],
    ["es", Object.freeze({ baseLanguage: "es", targetVariantTags: ["es"] })]
  ]),
  targets: Object.freeze([
    Object.freeze({ baseLanguage: "en", languageTag: "en" }),
    Object.freeze({ baseLanguage: "en", languageTag: "en-US" }),
    Object.freeze({ baseLanguage: "es", languageTag: "es" })
  ])
});

const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");

function ownedRecord(documentId, baseLanguage, variantTag, text) {
  return {
    schemaVersion: "1.0.0",
    documentId,
    datasetId: "DATA-TEST",
    baseLanguage,
    variantTag,
    text
  };
}

function externalRecord(documentId, baseLanguage, languageTag, text) {
  return {
    schemaVersion: "1.0.0",
    documentId,
    sourceRecordId: "source-" + documentId,
    datasetId: "tatoeba-cc0",
    datasetVersion: "2026-12-03",
    baseLanguage,
    languageTag,
    sourceLanguageCode: baseLanguage,
    sourceUrl: "https://downloads.tatoeba.org/exports/sentences_CC0.csv",
    license: "cc0-1.0",
    attributionRequired: false,
    attribution: null,
    text,
    textSha256: sha256(text),
    audioIncluded: false,
    speakerMetadataIncluded: false
  };
}

async function writeJsonl(path, rows) {
  await mkdir(resolve(path, ".."), { recursive: true });
  await writeFile(path, rows.map(row => JSON.stringify(row)).join("\n") + "\n", "utf8");
}

test("normaliza solo para comparación y no altera la fuente", () => {
  const source = "NIÑO";
  const original = source;
  assert.equal(normalizeCrossSourceComparisonText(source), "niño");
  assert.equal(source, original);
  assert.equal(normalizeCrossSourceComparisonText("nin\u0303o"), "niño");
});

test("detecta coincidencia exacta y frase incrustada por idioma base y tag propio", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-overlap-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDir = join(dataRoot, "original-written-fixture");
    const privateRoot = join(folder, "private");
    const externalDir = join(privateRoot, "tatoeba-cc0", "2026-12-03");
    await mkdir(ownedDir, { recursive: true });
    await mkdir(externalDir, { recursive: true });

    const embeddedSentence =
      "An independently sourced sentence appears verbatim inside this longer owned narrative.";
    const exactText = "A separate whole document text matches the external record exactly.";
    const ownedRows = [
      ownedRecord("owned-en-1", "en", "en",
        "The opening of this original story is deliberately distinct. " +
        embeddedSentence + " The closing passage remains project-authored and separate."),
      ownedRecord("owned-en-us-1", "en", "en-US", exactText.toUpperCase()),
      ownedRecord("owned-es-1", "es", "es",
        "Un texto español distinto sobre una plaza y una biblioteca comunitaria.")
    ];
    const externalRows = [
      externalRecord("external-1", "en", "en", embeddedSentence),
      externalRecord("external-2", "en", "en", exactText),
      externalRecord("external-duplicate", "en", "en", exactText.toLowerCase()),
      externalRecord("external-es", "es", "es",
        "A separate whole document text matches the external record exactly.")
    ];
    await writeJsonl(join(ownedDir, "fixture.jsonl"), ownedRows);
    await writeJsonl(join(externalDir, "prepared-training.jsonl"), externalRows);

    const report = await auditCrossSourceOwnedOverlap({
      dataRoot,
      privateTrainingRoot: privateRoot,
      registryPath: DEFAULT_EXTERNAL_REGISTRY,
      catalog,
      requireCompleteCatalog: false,
      writeReport: false
    });

    assert.equal(report.status, "needs-manual-review");
    assert.equal(report.inventory.ownedDocumentCount, 3);
    assert.equal(report.inventory.externalRecordCount, 4);
    assert.equal(report.inventory.externalUniqueLanguageTextCount, 3);
    assert.equal(report.inventory.externalRecordDeduplication, 1);
    assert.equal(report.overlap.exactMatchPairs, 1);
    assert.equal(report.overlap.embeddedSentenceCandidatePairs, 1);

    const en = report.byBaseLanguage.find(item => item.language === "en");
    assert.equal(en.exactMatchPairs, 1);
    assert.equal(en.embeddedSentenceCandidatePairs, 1);
    const es = report.byBaseLanguage.find(item => item.language === "es");
    assert.equal(es.exactMatchPairs, 0);
    assert.equal(es.embeddedSentenceCandidatePairs, 0);

    const enUs = report.byTargetTag.find(item => item.languageTag === "en-US");
    assert.equal(enUs.exactMatchPairs, 1);
    const enBase = report.byTargetTag.find(item => item.languageTag === "en");
    assert.equal(enBase.embeddedSentenceCandidatePairs, 1);
    assert.equal(report.policy.externalCorpusMergedIntoOwnedCorpus, false);
    assert.equal(report.privacy.sourceTextsIncluded, false);
    assert.equal(report.privacy.ownedDocumentIdsIncluded, false);
    assert.equal(report.privacy.externalDocumentIdsIncluded, false);
    assert.equal(report.privacy.individualTextHashesIncluded, false);
    assert.equal(report.privacy.excerptsIncluded, false);

    const serialized = JSON.stringify(report);
    for (const secret of [
      embeddedSentence, exactText, "owned-en-1", "owned-en-us-1",
      "external-1", "external-2", sha256(exactText)
    ]) {
      assert.equal(serialized.includes(secret), false, "leak: " + secret);
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("sin corpus privado el resultado es not-run y no equivale a una auditoría verde", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-overlap-empty-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDir = join(dataRoot, "original-written-fixture");
    const privateRoot = join(folder, "missing-private");
    await mkdir(ownedDir, { recursive: true });
    await writeJsonl(join(ownedDir, "fixture.jsonl"), [
      ownedRecord("owned-en", "en", "en", "An owned document with enough words to audit safely.")
    ]);
    const report = await auditCrossSourceOwnedOverlap({
      dataRoot, privateTrainingRoot: privateRoot, registryPath: DEFAULT_EXTERNAL_REGISTRY,
      catalog, requireCompleteCatalog: false, writeReport: false
    });
    assert.equal(report.status, "not-run-no-private-training-corpus");
    assert.equal(report.inventory.externalRecordCount, 0);
    assert.equal(report.overlap.totalCandidatePairs, 0);
    assert.equal(report.policy.noPrivateCorpusMeansNotEvaluated, true);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("acepta CC-BY en Common Corpus solo con atribución completa y coherente", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-overlap-attribution-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDir = join(dataRoot, "original-written-fixture");
    const privateRoot = join(folder, "private");
    const externalDir = join(privateRoot, "pleias-common-corpus", "v1");
    await mkdir(ownedDir, { recursive: true });
    await mkdir(externalDir, { recursive: true });
    await writeJsonl(join(ownedDir, "fixture.jsonl"), [
      ownedRecord("owned-en", "en", "en", "An owned document with enough words to audit safely.")
    ]);

    const registry = JSON.parse(await readFile(DEFAULT_EXTERNAL_REGISTRY, "utf8"));
    const registryPath = join(folder, "registry.json");
    await writeFile(registryPath, JSON.stringify(registry), "utf8");

    const attributed = externalRecord(
      "pleias-1", "en", "en", "A separately licensed long-form training record with attribution."
    );
    attributed.datasetId = "pleias-common-corpus";
    attributed.datasetVersion = "v1";
    attributed.license = "cc-by-4.0";
    attributed.sourceUrl = "https://archive.example.org/source-record";
    attributed.creator = "Archive Author";
    attributed.title = "Open Archive Record";
    attributed.attributionRequired = true;
    attributed.attribution = {
      creator: attributed.creator,
      title: attributed.title,
      sourceUrl: attributed.sourceUrl,
      license: attributed.license
    };
    await writeJsonl(join(externalDir, "prepared-training.jsonl"), [attributed]);

    const report = await auditCrossSourceOwnedOverlap({
      dataRoot, privateTrainingRoot: privateRoot, registryPath,
      catalog, requireCompleteCatalog: false, writeReport: false
    });
    assert.equal(report.status, "no-overlap-candidates-found");
    assert.equal(report.inventory.externalRecordCount, 1);
    assert.deepEqual(report.licenses, { "cc-by-4.0": 1 });

    attributed.attribution.title = "Different title";
    await writeJsonl(join(externalDir, "prepared-training.jsonl"), [attributed]);
    await assert.rejects(
      auditCrossSourceOwnedOverlap({
        dataRoot, privateTrainingRoot: privateRoot, registryPath,
        catalog, requireCompleteCatalog: false, writeReport: false
      }),
      /licencia, atribución, hash o privacidad/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("rechaza licencias no autorizadas por fuente aunque pertenezcan a la lista global", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-overlap-license-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDir = join(dataRoot, "original-written-fixture");
    const privateRoot = join(folder, "private");
    const externalDir = join(privateRoot, "tatoeba-cc0", "2026-12-03");
    await mkdir(ownedDir, { recursive: true });
    await mkdir(externalDir, { recursive: true });
    await writeJsonl(join(ownedDir, "fixture.jsonl"), [
      ownedRecord("owned-en", "en", "en", "An owned document with enough words to audit safely.")
    ]);
    const bad = externalRecord("external-1", "en", "en", "A public sentence with valid checksum but wrong rights.");
    bad.license = "public-domain";
    await writeJsonl(join(externalDir, "prepared-training.jsonl"), [bad]);
    await assert.rejects(
      auditCrossSourceOwnedOverlap({
        dataRoot, privateTrainingRoot: privateRoot, registryPath: DEFAULT_EXTERNAL_REGISTRY,
        catalog, requireCompleteCatalog: false, writeReport: false
      }),
      /no supera la validación de dataset, tag, licencia, atribución, hash o privacidad/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("rechaza un hash de texto externo que no coincide con los bytes del preparado", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-overlap-hash-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDir = join(dataRoot, "original-written-fixture");
    const privateRoot = join(folder, "private");
    const externalDir = join(privateRoot, "tatoeba-cc0", "2026-12-03");
    await mkdir(ownedDir, { recursive: true });
    await mkdir(externalDir, { recursive: true });
    await writeJsonl(join(ownedDir, "fixture.jsonl"), [
      ownedRecord("owned-en", "en", "en", "An owned document with enough words to audit safely.")
    ]);
    const bad = externalRecord("external-1", "en", "en", "A separate public sentence with enough words.");
    bad.textSha256 = "0".repeat(64);
    await writeJsonl(join(externalDir, "prepared-training.jsonl"), [bad]);
    await assert.rejects(
      auditCrossSourceOwnedOverlap({
        dataRoot, privateTrainingRoot: privateRoot, registryPath: DEFAULT_EXTERNAL_REGISTRY,
        catalog, requireCompleteCatalog: false, writeReport: false
      }),
      /no supera la validación de dataset, tag, licencia, atribución, hash o privacidad/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("rechaza prepared files de datasets que no están en el registro aprobado", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-overlap-held-source-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDir = join(dataRoot, "original-written-fixture");
    const privateRoot = join(folder, "private");
    const externalDir = join(privateRoot, "huggingface-fineweb-2", "snapshot");
    await mkdir(ownedDir, { recursive: true });
    await mkdir(externalDir, { recursive: true });
    await writeJsonl(join(ownedDir, "fixture.jsonl"), [
      ownedRecord("owned-en", "en", "en", "An owned document with enough words to audit safely.")
    ]);
    const held = externalRecord("held-1", "en", "en", "A held source record with a valid private checksum.");
    held.datasetId = "huggingface-fineweb-2";
    held.datasetVersion = "snapshot";
    held.sourceUrl = "https://example.org/held-source";
    held.license = "odc-by-1.0";
    held.attributionRequired = true;
    held.creator = "Archive";
    held.title = "Held source";
    held.attribution = {
      creator: held.creator,
      title: held.title,
      sourceUrl: held.sourceUrl,
      license: held.license
    };
    await writeJsonl(join(externalDir, "prepared-training.jsonl"), [held]);
    await assert.rejects(
      auditCrossSourceOwnedOverlap({
        dataRoot, privateTrainingRoot: privateRoot, registryPath: DEFAULT_EXTERNAL_REGISTRY,
        catalog, requireCompleteCatalog: false, writeReport: false
      }),
      /no supera la validación de dataset, tag, licencia, atribución, hash o privacidad/
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});


test("CLI emits only a flat privacy-safe summary and preserves the no-private-corpus state", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-overlap-cli-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDir = join(dataRoot, "original-written-fixture");
    const privateRoot = join(folder, "private");
    await mkdir(ownedDir, { recursive: true });
    await mkdir(privateRoot, { recursive: true });
    await writeJsonl(join(ownedDir, "fixture.jsonl"), [
      ownedRecord("owned-cli-en", "en", "en", "A distinct authored document for the CLI privacy contract.")
    ]);
    let stdout = "";
    const exitCode = await runCrossSourceOwnedOverlapCli([
      "--data-root", dataRoot,
      "--private-training-root", privateRoot,
      "--registry", DEFAULT_EXTERNAL_REGISTRY,
      "--no-report"
    ], { stdout: { write: value => { stdout += value; } } });
    assert.equal(exitCode, 0);
    const summary = JSON.parse(stdout);
    assert.equal(summary.status, "not-run-no-private-training-corpus");
    assert.equal(summary.ownedDocuments, 1);
    assert.equal(summary.externalPreparedFiles, 0);
    assert.equal(summary.externalRecords, 0);
    assert.equal(summary.sourceTextsIncluded, false);
    assert.equal(summary.identifiersIncluded, false);
    assert.equal(summary.individualHashesIncluded, false);
    assert.equal(summary.excerptsIncluded, false);
    assert.equal(summary.privatePathsIncluded, false);
    assert.equal(summary.gateEffect, "none");
    assert.equal(summary.output, null);
    assert.deepEqual(Object.keys(summary).sort(), [
      "reportId", "status", "ownedDocuments", "externalPreparedFiles",
      "externalRecords", "exactMatchPairs", "embeddedSentenceCandidatePairs",
      "sourceTextsIncluded", "identifiersIncluded", "individualHashesIncluded",
      "excerptsIncluded", "privatePathsIncluded", "gateEffect", "output"
    ].sort());
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
