import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildCjkResidualCandidateReviewQueue,
  runCjkResidualReviewQueueCli
} from "../scripts/build-cjk-residual-review-queue.mjs";

function evidence(surface, trainDocuments = 4, trainOccurrences = 8, holdoutDocuments = 2, holdoutOccurrences = 3) {
  return { surface, trainDocuments, trainOccurrences, holdoutDocuments, holdoutOccurrences };
}

function fixtureReport() {
  return {
    schemaVersion: "1.0.0",
    reportId: "AREA2-CJK-RESIDUAL-NGRAM-CANDIDATES",
    generatedAt: "2026-12-03T12:00:00.000Z",
    algorithm: "document-partitioned-unresolved-run-ngram-mining-v5-icu-wordlike-whole-segments-plus-v4-exact-source-span-ngram",
    sourceDocumentCount: 60,
    sourceFileCount: 4,
    sourceFiles: [{ path: "data/private-source.jsonl", records: 12 }],
    partition: {
      method: "sha256(documentId) first-32-bits modulo partitionCount",
      partitionCount: 5,
      holdoutBucket: 0
    },
    thresholds: {
      minNgramGraphemes: 2,
      maxNgramGraphemes: 6,
      minTrainDocuments: 3,
      minTrainOccurrences: 6,
      minHoldoutDocuments: 2,
      minHoldoutOccurrences: 2,
      maxCandidatesPerLanguage: 150,
      maxIcuWordCandidateGraphemes: 24
    },
    languages: [
      {
        language: "zh", documents: 20, trainDocuments: 10, holdoutDocuments: 10, partialDocuments: 0,
        eligibleCandidateCount: 1, candidates: [evidence("圖書館", 7, 14, 5, 7)],
        eligibleWholeWordCandidateCount: 2, wholeWordCandidates: [
          evidence("圖書館", 9, 18, 5, 7), evidence("保存", 6, 12, 2, 2)
        ]
      },
      {
        language: "ja", documents: 20, trainDocuments: 10, holdoutDocuments: 10, partialDocuments: 0,
        eligibleCandidateCount: 1, candidates: [evidence("保管")],
        eligibleWholeWordCandidateCount: 1, wholeWordCandidates: [evidence("保管", 5, 10, 3, 4)]
      },
      {
        language: "th", documents: 20, trainDocuments: 10, holdoutDocuments: 10, partialDocuments: 0,
        eligibleCandidateCount: 0, candidates: [],
        eligibleWholeWordCandidateCount: 1, wholeWordCandidates: [evidence("เปลี่ยน")]
      }
    ],
    byTag: [
      {
        tag: "zh-Hans", baseLanguage: "zh", documents: 10, trainDocuments: 5, holdoutDocuments: 5, partialDocuments: 0,
        eligibleCandidateCount: 1, candidates: [evidence("圖書館", 4, 8, 2, 3)],
        eligibleWholeWordCandidateCount: 2, wholeWordCandidates: [
          evidence("圖書館", 5, 10, 3, 4), evidence("保存", 6, 12, 2, 2)
        ]
      },
      {
        tag: "zh-Hant", baseLanguage: "zh", documents: 10, trainDocuments: 5, holdoutDocuments: 5, partialDocuments: 0,
        eligibleCandidateCount: 1, candidates: [evidence("圖書館", 3, 6, 3, 4)],
        eligibleWholeWordCandidateCount: 1, wholeWordCandidates: [evidence("圖書館", 4, 8, 2, 3)]
      },
      {
        tag: "ja-JP", baseLanguage: "ja", documents: 20, trainDocuments: 10, holdoutDocuments: 10, partialDocuments: 0,
        eligibleCandidateCount: 1, candidates: [evidence("保管")],
        eligibleWholeWordCandidateCount: 1, wholeWordCandidates: [evidence("保管", 5, 10, 3, 4)]
      },
      {
        tag: "th-TH", baseLanguage: "th", documents: 20, trainDocuments: 10, holdoutDocuments: 10, partialDocuments: 0,
        eligibleCandidateCount: 0, candidates: [],
        eligibleWholeWordCandidateCount: 1, wholeWordCandidates: [evidence("เปลี่ยน")]
      }
    ],
    policy: {
      automaticLexiconInsertion: false,
      manualReviewRequired: true,
      partialDocumentsExcluded: true,
      fullSourceDocumentsIncluded: false,
      candidateSurfacesAreSourceDerived: true,
      candidateMustAlignWithSourceWordBoundaries: true,
      wholeWordCandidatesRequireExactIcuWordlikeSegments: true
    },
    sourceText: "THIS MUST NEVER BE COPIED",
    documentId: "private-document-id"
  };
}

test("une dos canales por superficie y marca los candidatos que coinciden", () => {
  const queue = buildCjkResidualCandidateReviewQueue(fixtureReport());
  const zhOverlap = queue.languages.find(item => item.language === "zh").candidates
    .find(item => item.surface === "圖書館");
  assert.ok(zhOverlap);
  assert.deepEqual(zhOverlap.channels, ["exactBoundaryNgram", "icuWholeWord"]);
  assert.equal(zhOverlap.channelOverlap, true);
  assert.deepEqual(zhOverlap.exactBoundaryNgram, {
    trainDocuments: 7, trainOccurrences: 14, holdoutDocuments: 5, holdoutOccurrences: 7
  });
  assert.deepEqual(zhOverlap.icuWholeWord, {
    trainDocuments: 9, trainOccurrences: 18, holdoutDocuments: 5, holdoutOccurrences: 7
  });
  assert.equal(queue.summary.crossChannelOverlaps, 2);

  const zh = queue.languages.find(item => item.language === "zh").candidates;
  assert.equal(zh[0].surface, "圖書館");
  assert.equal(zh[0].reviewOrder, 1);
  assert.equal(zh[0].reviewPriority, "cross-channel-corroboration");
  assert.deepEqual(zh[0].reviewEvidence, {
    supportingChannelCount: 2,
    minimumTrainDocuments: 7,
    minimumHoldoutDocuments: 5,
    minimumTrainOccurrences: 14,
    minimumHoldoutOccurrences: 7
  });
  assert.equal(zh[1].surface, "保存");
  assert.equal(zh[1].reviewPriority, "single-channel-evidence");
  assert.equal(zh[1].reviewOrder, 2);
  assert.equal(queue.policy.automaticLexiconInsertion, false);
});

test("mantiene la cola de revisión separada por tag regional y no mezcla evidencia entre variantes", () => {
  const queue = buildCjkResidualCandidateReviewQueue(fixtureReport());
  assert.equal(queue.byTag.length, 4);
  assert.equal(queue.summary.tagCount, 4);
  assert.equal(queue.byTag.reduce((sum, item) => sum + item.documents, 0), 60);

  const simplified = queue.byTag.find(item => item.tag === "zh-Hans");
  assert.ok(simplified);
  assert.equal(simplified.baseLanguage, "zh");
  assert.equal(simplified.documents, 10);
  assert.equal(simplified.candidates.find(item => item.surface === "圖書館").exactBoundaryNgram.holdoutDocuments, 2);

  const traditional = queue.byTag.find(item => item.tag === "zh-Hant");
  assert.ok(traditional);
  assert.equal(traditional.documents, 10);
  assert.equal(traditional.candidates.find(item => item.surface === "圖書館").exactBoundaryNgram.holdoutDocuments, 3);

  const japanese = queue.byTag.find(item => item.tag === "ja-JP");
  assert.equal(japanese.candidates[0].surface, "保管");
  const thai = queue.byTag.find(item => item.tag === "th-TH");
  assert.equal(thai.eligibleCandidateCounts.exactBoundaryNgram, 0);
  assert.equal(thai.eligibleCandidateCounts.icuWholeWord, 1);
  assert.ok(queue.byTag.every(item => item.candidates.every(candidate =>
    candidate.reviewStatus === "pending-native-linguistic-review"
  )));
  assert.equal(queue.policy.automaticLexiconInsertion, false);
  assert.equal(queue.policy.approvedLexiconInsertions, 0);
});

test("conserva evidencia de train/holdout y cuenta cada canal por separado", () => {
  const queue = buildCjkResidualCandidateReviewQueue(fixtureReport());
  assert.equal(queue.sourceDocumentCount, 60);
  assert.equal(queue.summary.eligibleNgramCandidatesByChannel, 2);
  assert.equal(queue.summary.eligibleIcuWholeWordCandidatesByChannel, 4);
  const saved = queue.languages.find(item => item.language === "zh").candidates.find(item => item.surface === "保存");
  assert.deepEqual(saved.channels, ["icuWholeWord"]);
  assert.equal(saved.channelOverlap, false);
  assert.deepEqual(saved.icuWholeWord, {
    trainDocuments: 6, trainOccurrences: 12, holdoutDocuments: 2, holdoutOccurrences: 2
  });
  assert.equal(saved.exactBoundaryNgram, null);
});

test("reconcilia las particiones por tag con cada idioma y rechaza evidencia inflada", () => {
  const valid = buildCjkResidualCandidateReviewQueue(fixtureReport());
  assert.equal(valid.summary.tagPartitionConservationVerified, true);
  assert.equal(valid.summary.tagCandidateEvidenceComparisons, 8);
  assert.deepEqual(valid.partitionConservation.find(item => item.language === "zh"), {
    language: "zh", documents: 20, trainDocuments: 10, holdoutDocuments: 10,
    partialDocuments: 0, reconciled: true
  });

  const partitionMismatch = fixtureReport();
  partitionMismatch.byTag[0].trainDocuments = 4;
  partitionMismatch.byTag[0].holdoutDocuments = 6;
  assert.throws(
    () => buildCjkResidualCandidateReviewQueue(partitionMismatch),
    /particiones train\/holdout\/parciales.*zh/u
  );

  const inflatedTagEvidence = fixtureReport();
  inflatedTagEvidence.languages[0].candidates[0].trainDocuments = 3;
  inflatedTagEvidence.languages[0].candidates[0].trainOccurrences = 6;
  assert.throws(
    () => buildCjkResidualCandidateReviewQueue(inflatedTagEvidence),
    /evidencia por tag excede el agregado/u
  );
});

test("excluye rutas de corpus, IDs, texto fuente y hashes del informe derivado", () => {
  const queue = buildCjkResidualCandidateReviewQueue(fixtureReport());
  const serialized = JSON.stringify(queue);
  for (const forbidden of [
    "private-source.jsonl", "private-document-id", "THIS MUST NEVER BE COPIED"
  ]) assert.equal(serialized.includes(forbidden), false, forbidden);
  for (const forbiddenKey of ['"sourceFiles"', '"documentId"', '"sourceId"', '"contentHash"']) {
    assert.equal(serialized.includes(forbiddenKey), false, forbiddenKey);
  }
  assert.equal(queue.privacy.sourcePassagesIncluded, false);
  assert.equal(queue.privacy.sourceFilePathsIncluded, false);
  assert.equal(queue.policy.automaticLexiconInsertion, false);
  assert.equal(queue.policy.approvedLexiconInsertions, 0);
  assert.equal(queue.policy.phase2Interpretation, "blocked");
  assert.deepEqual(queue.policy.gates, { gData30: "0/30", gExtract30: "0/30" });
});

test("rechaza informes CJK v5 que omiten toda la evidencia por tag", () => {
  const missingTags = fixtureReport();
  delete missingTags.byTag;
  assert.throws(
    () => buildCjkResidualCandidateReviewQueue(missingTags),
    /requiere evidencia separada por tag/u
  );
});

test("rechaza una versión que no sea v5 o que permita inserción automática", () => {
  const oldVersion = fixtureReport();
  oldVersion.algorithm = "document-partitioned-v4";
  assert.throws(() => buildCjkResidualCandidateReviewQueue(oldVersion), /algoritmo.*v5/u);

  const unsafe = fixtureReport();
  unsafe.policy.automaticLexiconInsertion = true;
  assert.throws(() => buildCjkResidualCandidateReviewQueue(unsafe), /política/u);
});

test("rechaza documentos incoherentes, idiomas duplicados y superficies no válidas", () => {
  const badTotals = fixtureReport();
  badTotals.languages[0].trainDocuments = 99;
  assert.throws(() => buildCjkResidualCandidateReviewQueue(badTotals), /no cuadran/u);

  const duplicateLanguage = fixtureReport();
  duplicateLanguage.languages[1].language = "zh";
  assert.throws(() => buildCjkResidualCandidateReviewQueue(duplicateLanguage), /duplicado/u);

  const invalidSurface = fixtureReport();
  invalidSurface.languages[0].candidates[0].surface = "圖書 館";
  assert.throws(() => buildCjkResidualCandidateReviewQueue(invalidSurface), /superficie/u);

  const overflowEvidence = fixtureReport();
  overflowEvidence.languages[0].wholeWordCandidates[0].holdoutDocuments = 11;
  overflowEvidence.languages[0].wholeWordCandidates[0].holdoutOccurrences = 12;
  assert.throws(() => buildCjkResidualCandidateReviewQueue(overflowEvidence), /excede/u);

  const impossibleOccurrences = fixtureReport();
  impossibleOccurrences.languages[0].wholeWordCandidates[0].trainDocuments = 7;
  impossibleOccurrences.languages[0].wholeWordCandidates[0].trainOccurrences = 6;
  assert.throws(() => buildCjkResidualCandidateReviewQueue(impossibleOccurrences), /occurrences.*documentos/u);

  const invalidEvidence = fixtureReport();
  invalidEvidence.languages[0].candidates[0].holdoutDocuments = 0;
  assert.throws(() => buildCjkResidualCandidateReviewQueue(invalidEvidence), /holdoutDocuments/u);
});

test("la CLI escribe una cola desde el reporte JSON del minero y admite --no-write", async () => {
  const directory = await mkdtemp(join(tmpdir(), "cjk-review-queue-"));
  try {
    const input = join(directory, "miner.json");
    const output = join(directory, "review.json");
    await writeFile(input, JSON.stringify(fixtureReport()), "utf8");
    let stdout = "";
    const io = { stdout: { write(value) { stdout += value; } } };

    assert.equal(await runCjkResidualReviewQueueCli(["--input", input, "--output", output], io), 0);
    const written = JSON.parse(await readFile(output, "utf8"));
    assert.equal(written.reportId, "AREA2-CJK-RESIDUAL-CANDIDATE-REVIEW-QUEUE");
    assert.match(stdout, /automaticLexiconInsertion":false/u);

    stdout = "";
    assert.equal(await runCjkResidualReviewQueueCli(["--input", input, "--output", output, "--no-write"], io), 0);
    assert.match(stdout, /"output":null/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
