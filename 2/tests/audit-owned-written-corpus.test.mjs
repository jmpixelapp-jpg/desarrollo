import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { auditOwnedWrittenCorpus } from "../scripts/audit-owned-written-corpus.mjs";

const REAL_DATA_ROOT = resolve("data");
const fixtureCatalog = Object.freeze({
  baseLanguageCount: 1,
  targetVariantCount: 1,
  packages: new Map([["en", Object.freeze({ baseLanguage: "en", targetVariantTags: ["en"] })]]),
  targets: Object.freeze([Object.freeze({ baseLanguage: "en", languageTag: "en" })])
});

function record(overrides = {}) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "AREA2-TEST-ORIGINAL-WRITINGS",
    documentId: "test-document-001",
    sourceId: "test-source-001",
    baseLanguage: "en",
    variantTag: "en",
    scriptTag: "Latn",
    direction: "ltr",
    family: "literary-corpus",
    genre: "original-test-narrative",
    partition: "development",
    revision: 0,
    text: "A small village archive preserved a detailed account of the winter market and its changes.",
    authorshipClass: "assistant-generated-original-project-writing",
    creatorReference: "assistant:openai-gpt-6",
    origin: "project-created",
    humanAuthored: false,
    thirdPartyContentUsed: false,
    translationSource: null,
    sharedSeedReference: null,
    goldStatus: "not-gold",
    productIntakeEligible: false,
    ...overrides
  };
}

async function withWorkspace(run) {
  const root = await mkdtemp(resolve(tmpdir(), "area2-owned-corpus-audit-"));
  try {
    const dataRoot = resolve(root, "data");
    await mkdir(dataRoot, { recursive: true });
    await run(dataRoot);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function writeJsonl(dataRoot, directory, filename, rows) {
  const folder = resolve(dataRoot, directory);
  await mkdir(folder, { recursive: true });
  await writeFile(resolve(folder, filename),
    rows.map(item => JSON.stringify(item)).join("\n") + "\n", "utf8");
}

const fakeAcquire = async ({ language, variantTag, text }) => ({
  status: "complete",
  signals: {
    source: { codePoints: Array.from(text).length },
    graphemes: { clusterCount: Array.from(text).length },
    textUnits: { units: Math.max(1, text.split(/\s+/u).length), unresolvedGraphemeCount: 0 },
    orthographicEvidence: {
      processingStatus: "complete",
      processedTextUnits: text.length,
      assessment: {
        evidenceMode: "script-profile-only",
        status: "script-profile-only",
        observedMarkerCount: 0,
        distinctObservedMarkerCount: 0
      }
    },
    rtlOrthographicMarks: {
      status: "not-applicable", version: "0.1.0", processedTextUnits: 0,
      markCount: 0, clusterCount: 0, attachedMarkCount: 0, unattachedMarkCount: 0,
      familyCounts: {
        "arabic-vocalization-candidate": 0, "arabic-letter-modifier-candidate": 0,
        "arabic-phonetic-mark-candidate": 0, "arabic-quranic-annotation-candidate": 0,
        "hebrew-vocalization-candidate": 0, "hebrew-cantillation-candidate": 0,
        "hebrew-consonantal-point-candidate": 0, "hebrew-other-mark-candidate": 0
      }
    },
    indicOrthographicMarks: {
      status: "not-applicable", version: "0.1.0", processedTextUnits: 0,
      markCount: 0, clusterCount: 0, attachedMarkCount: 0, unattachedMarkCount: 0,
      familyCounts: {
        "indic-vowel-sign-candidate": 0, "indic-virama-linker-candidate": 0,
        "indic-nasalization-candidate": 0, "indic-visarga-candidate": 0,
        "indic-nukta-modifier-candidate": 0, "indic-vocalic-or-accent-mark-candidate": 0
      }
    }
  },
  languageFit: {
    scriptStatus: language === "en" && variantTag === "en" ? "consistent" : "mismatch",
    directionStatus: "consistent"
  }
});


test("publica SHA-256 por shard calculado sobre los bytes exactos", async () => {
  await withWorkspace(async dataRoot => {
    const row = record();
    const directory = "original-written-fixture";
    const filename = "sample.jsonl";
    await writeJsonl(dataRoot, directory, filename, [row]);

    const exactBytes = Buffer.from(JSON.stringify(row) + "\n", "utf8");
    const expectedSha256 = createHash("sha256").update(exactBytes).digest("hex");
    const report = await auditOwnedWrittenCorpus({
      dataRoot,
      catalog: fixtureCatalog,
      requireCompleteCatalog: false,
      writeReport: false
    });

    assert.equal(report.fileDigestAlgorithm, "SHA-256");
    assert.equal(report.files.length, 1);
    assert.equal(report.files[0].path, `${directory}/${filename}`);
    assert.equal(report.files[0].bytes, exactBytes.byteLength);
    assert.equal(report.files[0].sha256, expectedSha256);
    assert.equal(report.privacy.sourceTextIncluded, false);
    assert.equal(report.privacy.textHashesIncluded, false);
  });
});

test("audita el corpus real almacenado: cobertura 30/97, IDs y textos únicos", {
  skip: !existsSync(resolve(REAL_DATA_ROOT, "original-written-corpus-30"))
}, async t => {
  const report = await auditOwnedWrittenCorpus({ writeReport: false });
  assert.equal(report.status, "passed");
  assert.equal(report.auditMode, "structural-and-provenance");
  assert.equal(report.baseLanguageCount, 30);
  assert.equal(report.targetVariantCount, 97);
  assert.equal(report.representedLanguageCount, 30);
  assert.equal(report.representedTagCount, 97);
  assert.equal(report.missingLanguages.length, 0);
  assert.equal(report.missingTags.length, 0);
  assert.equal(report.totalDocuments, report.uniqueDocumentIds);
  assert.equal(report.totalDocuments, report.uniqueSourceIds);
  assert.equal(report.totalDocuments, report.uniqueTexts);
  assert.equal(report.provenance.humanAuthored, false);
  assert.equal(report.provenance.goldStatus, "not-gold");
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.documentIdsIncluded, false);
  assert.equal(report.privacy.sourceIdsIncluded, false);
  assert.equal(report.privacy.textHashesIncluded, false);
  assert.equal(report.gateEffect, "none");
  assert.equal(report.interpretation, "not-started");
  t.diagnostic("Documentos únicos: " + report.totalDocuments +
    "; JSONL: " + report.jsonlFileCount + "; datasets: " + report.datasets.length);
});

test("adquiere todos los escritos integrados y agrega las dos capas especializadas en 30 idiomas y 97 tags", async t => {
  const report = await auditOwnedWrittenCorpus({
    writeReport: false,
    acquireDocuments: true
  });
  assert.equal(report.status, "passed");
  assert.equal(report.acquisitionStatus, "passed");
  assert.equal(report.representedLanguageCount, 30);
  assert.equal(report.representedTagCount, 97);
  assert.equal(report.acquisition.completeDocuments, report.totalDocuments);
  assert.equal(report.acquisition.partialDocuments, 0);
  assert.equal(report.acquisition.scriptMismatches, 0);
  assert.equal(report.acquisition.directionMismatches, 0);
  assert.equal(report.acquisition.languages.length, 30);
  assert.equal(report.tags.length, 97);
  assert.ok(report.tags.every(item => Number.isSafeInteger(item.documents) && item.documents > 0));
  assert.ok(report.acquisition.languages.every(item => item.documents > 0));
  assert.equal(report.acquisition.byTag.length, 97);
  assert.equal(report.acquisition.byTag.reduce((sum, item) => sum + item.documents, 0), report.totalDocuments);
  assert.ok(report.acquisition.byTag.every(item =>
    item.completeDocuments + item.partialDocuments === item.documents
  ));
  assert.ok(report.acquisition.byTag.every(item =>
    item.variantRuleCoverage.projectAuthoredScriptSpecificRules +
    item.variantRuleCoverage.baseLanguageRulesOnly +
    item.variantRuleCoverage.unavailable === item.documents
  ));
  assert.ok(report.acquisition.byTag.every(item =>
    Object.values(item.variantAssessmentStatuses).reduce((sum, value) => sum + value, 0) === item.documents
  ));
  assert.ok(report.acquisition.byTag.every(item => item.variantAssessmentStatuses.unavailable === 0));
  assert.ok(report.acquisition.languages.every(item =>
    item.orthographicEvidence.byProcessingStatus.complete +
    item.orthographicEvidence.byProcessingStatus.partial +
    item.orthographicEvidence.byProcessingStatus.unavailable === item.documents
  ));
  assert.ok(report.acquisition.byTag.every(item =>
    item.orthographicEvidence.byProcessingStatus.complete +
    item.orthographicEvidence.byProcessingStatus.partial +
    item.orthographicEvidence.byProcessingStatus.unavailable === item.documents
  ));
  assert.ok(report.acquisition.byTag.every(item =>
    item.orthographicEvidence.byEvidenceMode.projectAuthoredCandidateSet +
    item.orthographicEvidence.byEvidenceMode.scriptProfileOnly +
    item.orthographicEvidence.byEvidenceMode.unavailable === item.documents
  ));
  assert.ok(report.acquisition.byTag.every(item =>
    item.orthographicEvidence.byAssessmentStatus.markersObserved +
    item.orthographicEvidence.byAssessmentStatus.noMarkerObserved +
    item.orthographicEvidence.byAssessmentStatus.scriptProfileOnly +
    item.orthographicEvidence.byAssessmentStatus.unavailable === item.documents
  ));
  assert.ok(report.acquisition.byTag.every(item =>
    item.orthographicEvidence.byProcessingStatus.unavailable === 0 &&
    item.orthographicEvidence.byEvidenceMode.unavailable === 0 &&
    item.orthographicEvidence.byAssessmentStatus.unavailable === 0
  ));
  for (const key of ["rtlOrthographicMarks", "indicOrthographicMarks"]) {
    const layer = report.acquisition.orthographicMarks[key];
    assert.equal(Object.values(layer.byStatus).reduce((sum, value) => sum + value, 0), report.totalDocuments, key);
    assert.ok(layer.byStatus.complete > 0, key);
    assert.ok(layer.byStatus.notApplicable > 0, key);
    assert.equal(layer.byStatus.unavailable, 0, key);
    assert.equal(layer.attachedMarkCount + layer.unattachedMarkCount, layer.markCount, key);
    assert.equal(Object.values(layer.familyCounts).reduce((sum, value) => sum + value, 0), layer.markCount, key);
    for (const bucket of [...report.acquisition.languages, ...report.acquisition.byTag]) {
      assert.equal(Object.values(bucket[key].byStatus).reduce((sum, value) => sum + value, 0), bucket.documents, key + ":" + bucket.language + bucket.tag);
      assert.equal(bucket[key].byStatus.unavailable, 0, key + ":" + bucket.language + bucket.tag);
      assert.equal(bucket[key].attachedMarkCount + bucket[key].unattachedMarkCount, bucket[key].markCount);
      assert.equal(Object.values(bucket[key].familyCounts).reduce((sum, value) => sum + value, 0), bucket[key].markCount);
    }
  }
  assert.equal(report.acquisition.orthographicMarkCoverage.status, "complete");
  assert.equal(report.acquisition.orthographicMarkCoverage.rtlUnavailableDocuments, 0);
  assert.equal(report.acquisition.orthographicMarkCoverage.indicUnavailableDocuments, 0);
  assert.ok(report.acquisition.codePoints > 0);
  assert.ok(report.acquisition.graphemes > 0);
  assert.ok(report.acquisition.textUnits > 0);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.documentIdsIncluded, false);
  assert.equal(report.privacy.sourceIdsIncluded, false);
  assert.equal(report.privacy.textHashesIncluded, false);
  t.diagnostic("Adquisición integral: " + report.acquisition.completeDocuments +
    "/" + report.totalDocuments + " completos; " +
    report.acquisition.codePoints + " puntos de código; " +
    report.acquisition.graphemes + " grafemas; " +
    report.acquisition.textUnits + " unidades; " +
    report.acquisition.unresolvedGraphemes + " grafemas no resueltos.");
  t.diagnostic("Grafemas no resueltos por idioma (sin texto fuente): " +
    report.acquisition.languages.map(item =>
      item.language + ":" + item.unresolvedGraphemes + "/" + item.graphemes
    ).join(", "));
  t.diagnostic("Evaluación ortográfica por tag (sin textos ni IDs): " +
    JSON.stringify(report.acquisition.byTag.map(item => ({
      tag: item.tag,
      documents: item.documents,
      variantRuleCoverage: item.variantRuleCoverage,
      variantAssessmentStatuses: item.variantAssessmentStatuses,
      variantMarkers: item.variantMarkers
    }))));
});

test("ejecuta acquireSourceText en modo global y agrega métricas sin texto ni IDs", async () => {
  await withWorkspace(async dataRoot => {
    const first = record();
    const secondText = "The second account describes how a damaged footbridge was repaired before the spring flood.";
    await writeJsonl(dataRoot, "original-written-alpha", "alpha.jsonl", [
      first,
      record({ documentId: "test-document-002", sourceId: "test-source-002", text: secondText })
    ]);
    const report = await auditOwnedWrittenCorpus({
      dataRoot,
      catalog: fixtureCatalog,
      requireCompleteCatalog: false,
      acquireDocuments: true,
      acquire: fakeAcquire,
      writeReport: false
    });
    assert.equal(report.totalDocuments, 2);
    assert.equal(report.acquisitionStatus, "passed");
    assert.equal(report.acquisition.completeDocuments, 2);
    assert.equal(report.acquisition.partialDocuments, 0);
    assert.equal(report.acquisition.byTag[0].orthographicEvidence.byProcessingStatus.complete, 2);
    assert.equal(report.acquisition.byTag[0].orthographicEvidence.byEvidenceMode.scriptProfileOnly, 2);
    assert.equal(report.acquisition.byTag[0].orthographicEvidence.byAssessmentStatus.scriptProfileOnly, 2);
    assert.equal(report.acquisition.byTag[0].orthographicEvidence.observedMarkerCount, 0);
    assert.equal(report.acquisition.byTag[0].rtlOrthographicMarks.byStatus.notApplicable, 2);
    assert.equal(report.acquisition.byTag[0].indicOrthographicMarks.byStatus.notApplicable, 2);
    assert.equal(report.acquisition.orthographicMarks.rtlOrthographicMarks.byStatus.notApplicable, 2);
    assert.equal(report.acquisition.orthographicMarks.indicOrthographicMarks.byStatus.notApplicable, 2);
    assert.equal(report.acquisition.orthographicMarkCoverage.status, "complete");
    assert.equal(report.acquisition.codePoints,
      Array.from(first.text).length + Array.from(secondText).length);
    const serialized = JSON.stringify(report);
    assert.equal(serialized.includes("test-document-001"), false);
    assert.equal(serialized.includes("test-source-001"), false);
    assert.equal(serialized.includes("A small village archive"), false);
  });
});


test("no aprueba la adquisición cuando faltan las dos capas de marcas especializadas", async () => {
  await withWorkspace(async dataRoot => {
    await writeJsonl(dataRoot, "original-written-alpha", "alpha.jsonl", [record()]);
    const legacyAcquire = async args => {
      const value = await fakeAcquire(args);
      const { rtlOrthographicMarks, indicOrthographicMarks, ...signals } = value.signals;
      return { ...value, signals };
    };
    const report = await auditOwnedWrittenCorpus({
      dataRoot,
      catalog: fixtureCatalog,
      requireCompleteCatalog: false,
      acquireDocuments: true,
      acquire: legacyAcquire,
      writeReport: false
    });
    assert.equal(report.acquisition.orthographicMarkCoverage.status, "incomplete");
    assert.equal(report.acquisition.orthographicMarkCoverage.rtlUnavailableDocuments, 1);
    assert.equal(report.acquisition.orthographicMarkCoverage.indicUnavailableDocuments, 1);
    assert.equal(report.status, "needs-review");
    assert.equal(report.acquisitionStatus, "needs-review");
  });
});

test("detecta duplicados exactos entre archivos aunque cambien los IDs", async () => {
  await withWorkspace(async dataRoot => {
    await writeJsonl(dataRoot, "original-written-alpha", "alpha.jsonl", [record()]);
    await writeJsonl(dataRoot, "original-written-beta", "beta.jsonl", [
      record({ documentId: "different-document", sourceId: "different-source" })
    ]);
    await assert.rejects(
      auditOwnedWrittenCorpus({ dataRoot, catalog: fixtureCatalog, requireCompleteCatalog: false, writeReport: false }),
      /texto duplicado exacto/
    );
  });
});

test("rechaza IDs de documento duplicados entre familias", async () => {
  await withWorkspace(async dataRoot => {
    await writeJsonl(dataRoot, "original-written-alpha", "alpha.jsonl", [record()]);
    await writeJsonl(dataRoot, "original-written-beta", "beta.jsonl", [
      record({ sourceId: "different-source", text: "A distinct record explains the repairs made to the village footbridge last autumn." })
    ]);
    await assert.rejects(
      auditOwnedWrittenCorpus({ dataRoot, catalog: fixtureCatalog, requireCompleteCatalog: false, writeReport: false }),
      /documentId ausente o duplicado/
    );
  });
});

test("rechaza procedencia que presente un texto sintético como humano o gold", async () => {
  await withWorkspace(async dataRoot => {
    await writeJsonl(dataRoot, "original-written-alpha", "alpha.jsonl", [
      record({ humanAuthored: true, goldStatus: "approved" })
    ]);
    await assert.rejects(
      auditOwnedWrittenCorpus({ dataRoot, catalog: fixtureCatalog, requireCompleteCatalog: false, writeReport: false }),
      /procedencia humanAuthored no conforme/
    );
  });
});

test("rechaza UTF-8 inválido y no intenta repararlo silenciosamente", async () => {
  await withWorkspace(async dataRoot => {
    const folder = resolve(dataRoot, "original-written-alpha");
    await mkdir(folder, { recursive: true });
    await writeFile(resolve(folder, "invalid.jsonl"), Buffer.from([0xc3, 0x28]));
    await assert.rejects(
      auditOwnedWrittenCorpus({ dataRoot, catalog: fixtureCatalog, requireCompleteCatalog: false, writeReport: false }),
      /bytes UTF-8 inválidos/
    );
  });
});

test("marca needs-review si la adquisición detecta una discordancia de escritura", async () => {
  await withWorkspace(async dataRoot => {
    await writeJsonl(dataRoot, "original-written-alpha", "alpha.jsonl", [record()]);
    const report = await auditOwnedWrittenCorpus({
      dataRoot,
      catalog: fixtureCatalog,
      requireCompleteCatalog: false,
      acquireDocuments: true,
      acquire: async args => ({
        ...await fakeAcquire(args),
        languageFit: { scriptStatus: "mismatch", directionStatus: "consistent" }
      }),
      writeReport: false
    });
    assert.equal(report.status, "needs-review");
    assert.equal(report.acquisitionStatus, "needs-review");
    assert.equal(report.acquisition.scriptMismatches, 1);
  });
});
