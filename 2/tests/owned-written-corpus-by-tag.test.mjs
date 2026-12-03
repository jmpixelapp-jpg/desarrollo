import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { auditOwnedWrittenCorpus } from "../scripts/audit-owned-written-corpus.mjs";

const PROVENANCE = {
  authorshipClass: "assistant-generated-original-project-writing",
  creatorReference: "assistant:openai-gpt-6",
  origin: "project-created",
  humanAuthored: false,
  thirdPartyContentUsed: false,
  translationSource: null,
  sharedSeedReference: null,
  goldStatus: "not-gold",
  productIntakeEligible: false
};

function record({ documentId, sourceId, language, tag, text }) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "AREA2-TEST-PER-TAG-METRICS",
    documentId,
    sourceId,
    baseLanguage: language,
    variantTag: tag,
    scriptTag: "Latn",
    direction: "ltr",
    family: "literary-corpus",
    genre: "test-per-tag-metrics",
    partition: "development",
    revision: 0,
    text,
    ...PROVENANCE
  };
}

test("la auditoría de adquisición conserva métricas independientes para cada tag", async () => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "area2-per-tag-audit-"));
  const dataRoot = join(temporaryRoot, "data");
  const corpusDirectory = join(dataRoot, "original-written-fixture");
  await mkdir(corpusDirectory, { recursive: true });

  const records = [
    record({
      documentId: "en-01", sourceId: "en-src-01", language: "en", tag: "en",
      text: "A river crosses the village before sunrise."
    }),
    record({
      documentId: "en-02", sourceId: "en-src-02", language: "en", tag: "en",
      text: "The archive keeps a second record for every repair."
    }),
    record({
      documentId: "en-US-01", sourceId: "en-us-src-01", language: "en", tag: "en-US",
      text: "Neighbors compare the water level after each storm."
    }),
    record({
      documentId: "es-01", sourceId: "es-src-01", language: "es", tag: "es",
      text: "La comunidad revisa el depósito después de cada lluvia."
    })
  ];
  await writeFile(
    join(corpusDirectory, "fixture.jsonl"),
    records.map(item => JSON.stringify(item)).join("\n") + "\n",
    "utf8"
  );

  const measurements = {
    "en-01": { status: "complete", codePoints: 40, graphemes: 38, units: 8, unresolved: 1 },
    "en-02": { status: "partial", codePoints: 50, graphemes: 45, units: 9, unresolved: 2 },
    "en-US-01": { status: "complete", codePoints: 60, graphemes: 58, units: 10, unresolved: 0 },
    "es-01": { status: "complete", codePoints: 70, graphemes: 68, units: 11, unresolved: 3 }
  };
  const catalog = {
    baseLanguageCount: 2,
    targetVariantCount: 3,
    packages: new Map([
      ["en", { targetVariantTags: ["en", "en-US"] }],
      ["es", { targetVariantTags: ["es"] }]
    ]),
    targets: [
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "en", languageTag: "en-US" },
      { baseLanguage: "es", languageTag: "es" }
    ]
  };

  try {
    const report = await auditOwnedWrittenCorpus({
      dataRoot,
      catalog,
      requireCompleteCatalog: false,
      acquireDocuments: true,
      acquire: async ({ documentId }) => {
        const item = measurements[documentId];
        return {
          status: item.status,
          signals: {
            source: { codePoints: item.codePoints },
            graphemes: { clusterCount: item.graphemes },
            textUnits: { units: item.units, unresolvedGraphemeCount: item.unresolved }
          },
          languageFit: {
            scriptStatus: documentId === "en-02" ? "mismatch" : "consistent",
            directionStatus: documentId === "es-01" ? "mismatch" : "consistent"
          }
        };
      }
    });

    const byTag = report.acquisition.byTag;
    assert.deepEqual(byTag.map(item => item.tag), ["en", "en-US", "es"]);
    assert.deepEqual(byTag.map(item => item.documents), [2, 1, 1]);

    const english = byTag.find(item => item.tag === "en");
    assert.equal(english.completeDocuments, 1);
    assert.equal(english.partialDocuments, 1);
    assert.equal(english.codePoints, 90);
    assert.equal(english.graphemes, 83);
    assert.equal(english.textUnits, 17);
    assert.equal(english.unresolvedGraphemes, 3);
    assert.equal(english.scriptMismatches, 1);

    const regionalEnglish = byTag.find(item => item.tag === "en-US");
    assert.equal(regionalEnglish.completeDocuments, 1);
    assert.equal(regionalEnglish.partialDocuments, 0);
    assert.equal(regionalEnglish.codePoints, 60);

    const spanish = byTag.find(item => item.tag === "es");
    assert.equal(spanish.completeDocuments, 1);
    assert.equal(spanish.directionMismatches, 1);
    assert.equal(report.acquisition.completeDocuments, 3);
    assert.equal(report.acquisition.partialDocuments, 1);
    assert.equal(report.acquisitionStatus, "needs-review");
    assert.equal(report.privacy.sourceTextIncluded, false);
    assert.equal(JSON.stringify(report).includes("A river crosses"), false);
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
});
