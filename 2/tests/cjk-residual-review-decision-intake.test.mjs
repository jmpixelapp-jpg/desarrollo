import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  PRIVATE_TRAINING_ROOT,
  assertPrivateDecisionPath,
  validateCjkResidualReviewDecisions
} from "../scripts/ingest-cjk-residual-review-decisions.mjs";

const catalog = Object.freeze({
  baseLanguageCount: 3,
  targetVariantCount: 4,
  packages: new Map([
    ["zh", Object.freeze({ baseLanguage: "zh", targetVariantTags: ["zh-Hans", "zh-Hant"] })],
    ["ja", Object.freeze({ baseLanguage: "ja", targetVariantTags: ["ja-JP"] })],
    ["th", Object.freeze({ baseLanguage: "th", targetVariantTags: ["th-TH"] })]
  ]),
  targets: Object.freeze([
    Object.freeze({ baseLanguage: "zh", languageTag: "zh-Hans" }),
    Object.freeze({ baseLanguage: "zh", languageTag: "zh-Hant" }),
    Object.freeze({ baseLanguage: "ja", languageTag: "ja-JP" }),
    Object.freeze({ baseLanguage: "th", languageTag: "th-TH" })
  ])
});

function candidate(surface) {
  return {
    surface,
    channels: ["exactBoundaryNgram", "icuWholeWord"],
    channelOverlap: true,
    exactBoundaryNgram: { trainDocuments: 4, trainOccurrences: 8, holdoutDocuments: 2, holdoutOccurrences: 3 },
    icuWholeWord: { trainDocuments: 5, trainOccurrences: 10, holdoutDocuments: 3, holdoutOccurrences: 4 },
    reviewStatus: "pending-native-linguistic-review"
  };
}

function queueFixture() {
  return {
    schemaVersion: "1.0.0",
    reportId: "AREA2-CJK-RESIDUAL-CANDIDATE-REVIEW-QUEUE",
    sourceReportId: "AREA2-CJK-RESIDUAL-NGRAM-CANDIDATES",
    sourceAlgorithm: "document-partitioned-unresolved-run-ngram-mining-v5-icu-wordlike-whole-segments",
    sourceGeneratedAt: "2026-12-03T12:00:00.000Z",
    sourceDocumentCount: 60,
    summary: { uniqueCandidatesAcrossLanguages: 4, automaticLexiconInsertions: 0 },
    byTag: [
      { tag: "zh-Hans", baseLanguage: "zh", documents: 15, candidates: [candidate("圖書館")] },
      { tag: "zh-Hant", baseLanguage: "zh", documents: 15, candidates: [candidate("保存")] },
      { tag: "ja-JP", baseLanguage: "ja", documents: 15, candidates: [candidate("保管")] },
      { tag: "th-TH", baseLanguage: "th", documents: 15, candidates: [candidate("เปลี่ยน")] }
    ],
    privacy: { sourceTextIncluded: false, documentIdsIncluded: false },
    policy: { automaticLexiconInsertion: false, approvedLexiconInsertions: 0 }
  };
}

function decision(tag, surface, classification = "lexical-word", confidence = "high", rationaleCode = "contextual-lexical-use") {
  return {
    tag,
    surface,
    classification,
    confidence,
    rationaleCode,
    privateSourceContextReviewed: true,
    contextDocumentCount: 2
  };
}

function decisionsFixture(overrides = {}) {
  return {
    schemaVersion: "1.0.0",
    contractId: "AREA2-CJK-RESIDUAL-HUMAN-REVIEW-DECISIONS",
    queueReportId: "AREA2-CJK-RESIDUAL-CANDIDATE-REVIEW-QUEUE",
    queueSourceReportId: "AREA2-CJK-RESIDUAL-NGRAM-CANDIDATES",
    reviewedAt: "2026-12-03T22:00:00.000Z",
    reviewer: {
      reviewerId: "reviewer-ja-001",
      qualificationAttestation: "professional-linguist",
      languageTags: ["zh-Hans", "ja-JP"]
    },
    decisions: [decision("zh-Hans", "圖書館"), decision("ja-JP", "保管")],
    ...overrides
  };
}

test("acepta decisiones parciales y conserva cada tag como unidad independiente", () => {
  const summary = validateCjkResidualReviewDecisions(queueFixture(), decisionsFixture(), catalog);
  assert.equal(summary.status, "partially-reviewed");
  assert.equal(summary.totals.candidateCount, 4);
  assert.equal(summary.totals.reviewedCount, 2);
  assert.equal(summary.totals.pendingCount, 2);
  assert.equal(summary.totals.byClassification["lexical-word"], 2);
  assert.equal(summary.totals.highConfidencePositiveClassifications, 2);
  assert.equal(summary.byTag.find(item => item.tag === "zh-Hans").reviewedCount, 1);
  assert.equal(summary.byTag.find(item => item.tag === "zh-Hant").pendingCount, 1);
  assert.equal(summary.byTag.find(item => item.tag === "ja-JP").reviewedCount, 1);
  assert.equal(summary.byTag.find(item => item.tag === "th-TH").pendingCount, 1);
  assert.equal(summary.policy.automaticLexiconInsertion, false);
  assert.equal(summary.policy.lexiconPromotionAllowed, false);
  assert.equal(summary.policy.phase2Interpretation, "blocked");
});

test("no expone superficies, textos ni el alias de quien revisó", () => {
  const summary = validateCjkResidualReviewDecisions(queueFixture(), decisionsFixture(), catalog);
  const serialized = JSON.stringify(summary);
  for (const hidden of ["reviewer-ja-001", "圖書館", "保管", "privateSourceContextReviewed"]) {
    assert.equal(serialized.includes(hidden), false, hidden);
  }
  assert.equal(summary.privacy.candidateSurfacesIncluded, false);
  assert.equal(summary.privacy.sourceTextsIncluded, false);
  assert.equal(summary.privacy.reviewerIdsIncluded, false);
  assert.equal(summary.reviewerEvidence.qualificationAttestation, "self-attested-not-independently-verified");
});

test("exige el tag exacto en la competencia declarada del revisor", () => {
  const input = decisionsFixture({
    reviewer: {
      reviewerId: "reviewer-hans-only",
      qualificationAttestation: "native-speaker",
      languageTags: ["zh-Hans"]
    },
    decisions: [decision("zh-Hant", "保存")]
  });
  assert.throws(
    () => validateCjkResidualReviewDecisions(queueFixture(), input, catalog),
    /competencia para el tag exacto/
  );
});

test("rechaza una superficie válida si se declara bajo otro tag regional", () => {
  const input = decisionsFixture({
    decisions: [decision("zh-Hant", "圖書館")]
  });
  assert.throws(
    () => validateCjkResidualReviewDecisions(queueFixture(), input, catalog),
    /no corresponde a una superficie exacta/
  );
});

test("no acepta una clasificación léxica positiva con confianza media", () => {
  const input = decisionsFixture({
    decisions: [decision("zh-Hans", "圖書館", "lexical-word", "medium")]
  });
  assert.throws(
    () => validateCjkResidualReviewDecisions(queueFixture(), input, catalog),
    /requieren confianza alta/
  );
});

test("permite clasificar un fragmento con confianza media y contexto consultado", () => {
  const input = decisionsFixture({
    decisions: [decision("zh-Hans", "圖書館", "fragment", "medium", "incomplete-context")]
  });
  const summary = validateCjkResidualReviewDecisions(queueFixture(), input, catalog);
  assert.equal(summary.totals.byClassification.fragment, 1);
  assert.equal(summary.totals.highConfidencePositiveClassifications, 0);
});

test("exige una consulta de contexto en documentos privados por decisión", () => {
  const bad = decision("zh-Hans", "圖書館");
  bad.privateSourceContextReviewed = false;
  bad.contextDocumentCount = 0;
  const input = decisionsFixture({ decisions: [bad] });
  assert.throws(
    () => validateCjkResidualReviewDecisions(queueFixture(), input, catalog),
    /revisión de contexto en corpus privado/
  );
});

test("rechaza superficies repetidas y campos de texto libre no admitidos", () => {
  const duplicate = decisionsFixture({
    decisions: [decision("zh-Hans", "圖書館"), decision("zh-Hans", "圖書館")]
  });
  assert.throws(
    () => validateCjkResidualReviewDecisions(queueFixture(), duplicate, catalog),
    /más de una decisión/
  );

  const withNote = decisionsFixture({
    decisions: [{ ...decision("zh-Hans", "圖書館"), note: "A private excerpt that must not be stored." }]
  });
  assert.throws(
    () => validateCjkResidualReviewDecisions(queueFixture(), withNote, catalog),
    /campos/
  );
});

test("rechaza decisiones reutilizadas sobre una cola regenerada", () => {
  const input = decisionsFixture();
  const staleQueue = { ...queueFixture(), sourceReportId: "new-miner-report" };
  assert.throws(
    () => validateCjkResidualReviewDecisions(staleQueue, input, catalog),
    /no pertenecen exactamente a la cola/
  );
});

test("solo admite manifiestos de decisiones dentro del workspace privado", async () => {
  await mkdir(PRIVATE_TRAINING_ROOT, { recursive: true, mode: 0o700 });
  const inside = await mkdtemp(join(PRIVATE_TRAINING_ROOT, "cjk-decision-path-"));
  const outside = await mkdtemp(join(tmpdir(), "cjk-public-decision-path-"));
  const insideFile = join(inside, "decisions.json");
  const outsideFile = join(outside, "decisions.json");
  try {
    await writeFile(insideFile, "{}", "utf8");
    await writeFile(outsideFile, "{}", "utf8");
    await assert.doesNotReject(() => assertPrivateDecisionPath(insideFile));
    await assert.rejects(
      () => assertPrivateDecisionPath(outsideFile),
      /debe permanecer dentro de .private-training-corpus/
    );
  } finally {
    await rm(inside, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});
