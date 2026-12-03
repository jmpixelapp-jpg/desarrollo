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

function record({ documentId, sourceId, language, tag, scriptTag = "Latn", text }) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "AREA2-TEST-PER-TAG-METRICS",
    documentId,
    sourceId,
    baseLanguage: language,
    variantTag: tag,
    scriptTag,
    direction: "ltr",
    family: "literary-corpus",
    genre: "test-per-tag-metrics",
    partition: "development",
    revision: 0,
    text,
    ...PROVENANCE
  };
}

function assessment(status, ruleCoverage, markers = {}) {
  return {
    status,
    profile: { ruleCoverage },
    observedMarkerCount: markers.observed ?? 0,
    matchingMarkerCount: markers.matching ?? 0,
    contraryMarkerCount: markers.contrary ?? 0,
    mixedEvidence: markers.mixedEvidence ?? false
  };
}

test("la auditoría por tag conserva métricas técnicas y diagnóstico ortográfico regional", async () => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "area2-per-tag-audit-"));
  const dataRoot = join(temporaryRoot, "data");
  const corpusDirectory = join(dataRoot, "original-written-fixture");
  await mkdir(corpusDirectory, { recursive: true });

  const records = [
    record({ documentId: "en-01", sourceId: "en-src-01", language: "en", tag: "en", text: "A river crosses the village before sunrise." }),
    record({ documentId: "en-02", sourceId: "en-src-02", language: "en", tag: "en", text: "The archive keeps a second record for every repair." }),
    record({ documentId: "en-US-01", sourceId: "en-us-src-01", language: "en", tag: "en-US", text: "Neighbors compare the water level after each storm." }),
    record({ documentId: "es-01", sourceId: "es-src-01", language: "es", tag: "es", text: "La comunidad revisa el depósito después de cada lluvia." }),
    record({ documentId: "zh-Hans-01", sourceId: "zh-hans-src-01", language: "zh", tag: "zh-Hans", scriptTag: "Hans", text: "汉语书车门学习体国爱爱情时空电子脑话读写见听开关长万为这个们来" }),
    record({ documentId: "zh-Hant-01", sourceId: "zh-hant-src-01", language: "zh", tag: "zh-Hant", scriptTag: "Hant", text: "漢語書車門學習體國愛愛情時空電子腦話讀寫見聽開關長萬為這個們來" })
  ];
  await writeFile(join(corpusDirectory, "fixture.jsonl"),
    records.map(item => JSON.stringify(item)).join("\n") + "\n", "utf8");

  const measurements = {
    "en-01": { status: "complete", codePoints: 40, graphemes: 38, units: 8, unresolved: 1, script: "consistent", direction: "consistent", variant: assessment("not-applicable", "base-language-rules-only") },
    "en-02": { status: "partial", codePoints: 50, graphemes: 45, units: 9, unresolved: 2, script: "mismatch", direction: "consistent", variant: assessment("not-applicable", "base-language-rules-only") },
    "en-US-01": { status: "complete", codePoints: 60, graphemes: 58, units: 10, unresolved: 0, script: "consistent", direction: "consistent", variant: assessment("not-profiled", "base-language-rules-only") },
    "es-01": { status: "complete", codePoints: 70, graphemes: 68, units: 11, unresolved: 3, script: "consistent", direction: "mismatch", variant: assessment("not-applicable", "base-language-rules-only") },
    "zh-Hans-01": { status: "complete", codePoints: 25, graphemes: 25, units: 8, unresolved: 5, script: "consistent", direction: "consistent", variant: assessment("mismatch", "project-authored-script-specific-rules", { observed: 4, matching: 0, contrary: 4 }) },
    "zh-Hant-01": { status: "complete", codePoints: 25, graphemes: 25, units: 8, unresolved: 4, script: "consistent", direction: "consistent", variant: assessment("consistent", "project-authored-script-specific-rules", { observed: 5, matching: 5, contrary: 0 }) }
  };
  const catalog = {
    baseLanguageCount: 3,
    targetVariantCount: 5,
    packages: new Map([
      ["en", { targetVariantTags: ["en", "en-US"] }],
      ["es", { targetVariantTags: ["es"] }],
      ["zh", { targetVariantTags: ["zh-Hans", "zh-Hant"] }]
    ]),
    targets: [
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "en", languageTag: "en-US" },
      { baseLanguage: "es", languageTag: "es" },
      { baseLanguage: "zh", languageTag: "zh-Hans" },
      { baseLanguage: "zh", languageTag: "zh-Hant" }
    ]
  };

  try {
    const report = await auditOwnedWrittenCorpus({
      dataRoot, catalog, requireCompleteCatalog: false, acquireDocuments: true,
      acquire: async ({ documentId }) => {
        const item = measurements[documentId];
        return {
          status: item.status,
          signals: {
            source: { codePoints: item.codePoints },
            graphemes: { clusterCount: item.graphemes },
            textUnits: { units: item.units, unresolvedGraphemeCount: item.unresolved }
          },
          languageFit: { scriptStatus: item.script, directionStatus: item.direction },
          variantAssessment: item.variant
        };
      }
    });

    const byTag = report.acquisition.byTag;
    assert.deepEqual(byTag.map(item => item.tag), ["en", "en-US", "es", "zh-Hans", "zh-Hant"]);
    assert.deepEqual(byTag.map(item => item.documents), [2, 1, 1, 1, 1]);

    const english = byTag.find(item => item.tag === "en");
    assert.equal(english.completeDocuments, 1);
    assert.equal(english.partialDocuments, 1);
    assert.equal(english.codePoints, 90);
    assert.equal(english.graphemes, 83);
    assert.equal(english.textUnits, 17);
    assert.equal(english.unresolvedGraphemes, 3);
    assert.equal(english.scriptMismatches, 1);
    assert.equal(english.variantAssessmentStatuses.notApplicable, 2);

    const regionalEnglish = byTag.find(item => item.tag === "en-US");
    assert.equal(regionalEnglish.completeDocuments, 1);
    assert.equal(regionalEnglish.partialDocuments, 0);
    assert.equal(regionalEnglish.variantAssessmentStatuses.notProfiled, 1);
    assert.equal(regionalEnglish.variantRuleCoverage.baseLanguageRulesOnly, 1);

    const spanish = byTag.find(item => item.tag === "es");
    assert.equal(spanish.completeDocuments, 1);
    assert.equal(spanish.directionMismatches, 1);

    const simplified = byTag.find(item => item.tag === "zh-Hans");
    assert.equal(simplified.variantRuleCoverage.projectAuthoredScriptSpecificRules, 1);
    assert.equal(simplified.variantAssessmentStatuses.mismatch, 1);
    assert.deepEqual(simplified.variantMarkers, {
      observed: 4, matching: 0, contrary: 4, mixedEvidenceDocuments: 0
    });

    const traditional = byTag.find(item => item.tag === "zh-Hant");
    assert.equal(traditional.variantAssessmentStatuses.consistent, 1);
    assert.equal(traditional.variantMarkers.matching, 5);

    assert.equal(report.acquisition.completeDocuments, 5);
    assert.equal(report.acquisition.partialDocuments, 1);
    assert.equal(report.acquisitionStatus, "needs-review");
    assert.equal(report.privacy.sourceTextIncluded, false);
    const serialized = JSON.stringify(report);
    assert.equal(serialized.includes("A river crosses"), false);
    assert.equal(serialized.includes("汉语书车"), false);
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
});
