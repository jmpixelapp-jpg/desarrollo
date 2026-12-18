import test from "node:test";
import assert from "node:assert/strict";
import { createNarrativeEvidenceAnchorsFromObjectEventGraphs, evaluateNarrativeEvidenceRetrieval, projectReviewedNarrativeObjectEventsToGraph, retrieveNarrativeEvidence } from "../dist/index.js";

const chapterA = "Mara caminó hasta el faro al caer la tarde. Allí escondió la llave bajo una piedra azul. El viento apagó la última lámpara.";
const chapterB = "Al amanecer, Leo buscó la llave donde Mara la había ocultado. Después regresó al pueblo.";
const evidenceA = "bajo una piedra azul";
const evidenceB = "donde Mara la había ocultado";
const base = {
  contractVersion: "1.0.0", storyId: "retrieval-story-es", language: "es", variantTag: "es-ES", split: "test",
  source: { kind: "original", sourceId: "project-original", licenseId: "PROJECT-ORIGINAL" },
  documents: [
    { documentId: "chapter-a", revision: 1, text: chapterA },
    { documentId: "chapter-b", revision: 2, text: chapterB }
  ],
  questions: [{
    id: "q-location", task: "cross-document", question: "¿Dónde escondió Mara la llave?",
    answerability: "answerable", expectedAnswer: "Bajo una piedra azul.",
    evidence: [
      { documentId: "chapter-a", revision: 1, start: chapterA.indexOf(evidenceA), end: chapterA.indexOf(evidenceA) + evidenceA.length, excerpt: evidenceA, interpretation: "explicit" },
      { documentId: "chapter-b", revision: 2, start: chapterB.indexOf(evidenceB), end: chapterB.indexOf(evidenceB) + evidenceB.length, excerpt: evidenceB, interpretation: "inferred" }
    ],
    rationale: "La segunda mención enlaza con la ubicación del primer capítulo."
  }],
  review: { status: "human-verified", reviewerId: "reviewer-test", reviewedAt: "2026-12-17T12:00:00Z" }
};

test("ranks exact source sentences across chapters without using expectedAnswer", () => {
  const result = retrieveNarrativeEvidence(base, "q-location", { topK: 5 });
  assert.equal(result.candidateCount, 5);
  assert.ok(result.candidates.some(item => item.documentId === "chapter-a" && item.text.includes(evidenceA)));
  assert.ok(result.candidates.some(item => item.documentId === "chapter-b" && item.text.includes(evidenceB)));
  assert.equal(result.limitation, "lexical-baseline-not-semantic-understanding");
  const alteredAnswer = structuredClone(base);
  alteredAnswer.questions[0].expectedAnswer = "Una respuesta completamente distinta y sin coincidencias.";
  assert.deepEqual(
    retrieveNarrativeEvidence(alteredAnswer, "q-location", { topK: 5 }).candidates,
    result.candidates
  );
});

test("reports held-out Recall@k, MRR and explicit/inferred evidence separately", () => {
  const report = evaluateNarrativeEvidenceRetrieval([base]);
  assert.equal(report.split, "test");
  assert.equal(report.questionCount, 1);
  assert.equal(report.evidenceCount, 2);
  assert.ok(report.recallAt1 >= 0 && report.recallAt1 <= 1);
  assert.ok(report.recallAt3 >= report.recallAt1);
  assert.ok(report.recallAt5 >= report.recallAt3);
  assert.equal(report.byInterpretation.explicit.evidenceCount, 1);
  assert.equal(report.byInterpretation.inferred.evidenceCount, 1);
  assert.equal(report.byLanguage.es.questionCount, 1);
  assert.equal(report.byVariant["es-ES"].questionCount, 1);
  assert.equal(report.byTask["cross-document"].questionCount, 1);
  assert.equal(report.questionWithoutEvidenceCount, 0);
  assert.deepEqual(report.answerabilityCounts, { answerable: 1, insufficient: 0, contradictory: 0 });
});

test("counts insufficient questions without contaminating evidence-retrieval recall", () => {
  const withInsufficient = structuredClone(base);
  withInsufficient.questions.push({
    id: "q-unanswered", task: "insufficient-information",
    question: "¿Qué color tenía el carruaje?", answerability: "insufficient",
    expectedAnswer: null, evidence: [],
    rationale: "Ningún documento menciona un carruaje."
  });
  const baseline = evaluateNarrativeEvidenceRetrieval([base]);
  const report = evaluateNarrativeEvidenceRetrieval([withInsufficient]);
  assert.equal(report.questionCount, 2);
  assert.equal(report.questionWithEvidenceCount, 1);
  assert.equal(report.questionWithoutEvidenceCount, 1);
  assert.deepEqual(report.answerabilityCounts, { answerable: 1, insufficient: 1, contradictory: 0 });
  assert.equal(report.byTask["cross-document"].questionCount, 1);
  assert.equal(report.byTask["insufficient-information"], undefined);
  assert.equal(report.evidenceCount, 2);
  assert.equal(report.recallAt1, baseline.recallAt1);
  assert.equal(report.recallAt3, baseline.recallAt3);
  assert.equal(report.recallAt5, baseline.recallAt5);
  assert.equal(report.meanReciprocalRank, baseline.meanReciprocalRank);
});

test("rejects unknown questions, invalid limits and malformed datasets", () => {
  assert.throws(() => retrieveNarrativeEvidence(base, "missing"), /No existe la pregunta/u);
  assert.throws(() => retrieveNarrativeEvidence(base, "q-location", { topK: 0 }), /topK/u);
  assert.throws(() => evaluateNarrativeEvidenceRetrieval([base], { split: "test", topK: 3 }), /topK/u);
  assert.throws(() => evaluateNarrativeEvidenceRetrieval([]), /lista/u);
});

test("keeps evidence ranking bounded for long documents and preserves Unicode offsets", () => {
  const longText = "第一章。Mara escondió la llave bajo el puente. ".repeat(300).trimEnd();
  const longRecord = structuredClone(base);
  longRecord.documents = [{ documentId: "long", revision: 1, text: longText }];
  const phrase = "Mara escondió la llave";
  longRecord.questions[0].evidence = [{
    documentId: "long", revision: 1, start: longText.indexOf(phrase),
    end: longText.indexOf(phrase) + phrase.length, excerpt: phrase, interpretation: "explicit"
  }];
  const result = retrieveNarrativeEvidence(longRecord, "q-location", { topK: 3, maxCandidatesPerDocument: 12 });
  assert.equal(result.candidateCount, 12);
  assert.ok(result.candidates.every(candidate => longText.slice(candidate.start, candidate.end) === candidate.text));
});

test("samples the full document so late narrative evidence survives per-document caps", () => {
  const filler = Array.from({ length: 80 }, (_, index) => "El mensajero cruzó el patio número " + index + ".").join(" ");
  const ending = "Al final Mara escondió la llave de plata bajo el puente antiguo.";
  const longText = filler + " " + ending;
  const record = structuredClone(base);
  record.documents = [{ documentId: "long-full-story", revision: 4, text: longText }];
  const phrase = "Mara escondió la llave de plata";
  const start = longText.indexOf(phrase);
  record.questions[0].evidence = [{
    documentId: "long-full-story", revision: 4, start, end: start + phrase.length,
    excerpt: phrase, interpretation: "explicit"
  }];
  const result = retrieveNarrativeEvidence(record, "q-location", {
    topK: 5, maxCandidatesPerDocument: 5
  });
  assert.equal(result.candidateCount, 5);
  assert.ok(result.candidates.some(candidate => candidate.text.includes(phrase)));
  assert.ok(result.candidates.some(candidate => candidate.start === 0));
  assert.ok(result.candidates.some(candidate => candidate.end === longText.length));
});

test("adds query-relevant middle evidence to distributed samples", () => {
  const filler = Array.from({ length: 80 }, (_, index) => "El mensajero cruzó el patio número " + index + ".").join(" ");
  const target = "En el capítulo central, Mara escondió la llave de plata bajo el puente.";
  const sentences = filler.split(". ").filter(Boolean);
  sentences.splice(54, 0, target);
  const longText = sentences.map(sentence => sentence.endsWith(".") ? sentence : sentence + ".").join(" ");
  const record = structuredClone(base);
  record.documents = [{ documentId: "middle-evidence-story", revision: 1, text: longText }];
  const result = retrieveNarrativeEvidence(record, "q-location", {
    topK: 5, maxCandidatesPerDocument: 5
  });
  assert.equal(result.candidateCount, 5);
  assert.ok(result.candidates.some(candidate => candidate.text.includes("Mara escondió la llave de plata")));
});

test("uses the middle sentence when the per-document candidate budget is one", () => {
  const text = "Inicio sin pista. Mara dejó la llave bajo el puente. Final sin pista.";
  const record = structuredClone(base);
  record.documents = [{ documentId: "three-part-story", revision: 1, text }];
  const result = retrieveNarrativeEvidence(record, "q-location", {
    topK: 1, maxCandidatesPerDocument: 1
  });
  assert.equal(result.candidateCount, 1);
  assert.match(result.candidates[0].text, /dejó la llave/u);
});

test("retrieves Chinese evidence using Unicode character-level query tokens", () => {
  const text = "玛拉把钥匙藏在桥下。第二天，李明找到了钥匙。";
  const phrase = "桥下";
  const record = {
    contractVersion: "1.0.0", storyId: "retrieval-story-zh", language: "zh", variantTag: "zh-CN", split: "test",
    source: { kind: "original", sourceId: "project-original-zh", licenseId: "PROJECT-ORIGINAL" },
    documents: [{ documentId: "chapter-zh", revision: 1, text }],
    questions: [{
      id: "q-zh", task: "character-identity", question: "钥匙藏在哪里？",
      answerability: "answerable", expectedAnswer: "桥下。",
      evidence: [{ documentId: "chapter-zh", revision: 1, start: text.indexOf(phrase),
        end: text.indexOf(phrase) + phrase.length, excerpt: phrase, interpretation: "explicit" }],
      rationale: "La oración expresa directamente la ubicación."
    }],
    review: { status: "human-verified", reviewerId: "reviewer-test", reviewedAt: "2026-12-17T12:00:00Z" }
  };
  const result = retrieveNarrativeEvidence(record, "q-zh", { topK: 2 });
  assert.ok(result.candidates.some(candidate => candidate.text.includes(phrase)));
});

test("uses exact entity and pronoun anchors as traceable ranking hints without confirming them", () => {
  const anchorRecord = structuredClone(base);
  const anchor = {
    documentId: "chapter-a", revision: 1,
    start: chapterA.indexOf("bajo una piedra azul"),
    end: chapterA.indexOf("bajo una piedra azul") + "bajo una piedra azul".length,
    excerpt: "bajo una piedra azul", source: "entity-mention", status: "supported"
  };
  const plain = retrieveNarrativeEvidence(anchorRecord, "q-location", { topK: 5 });
  const guided = retrieveNarrativeEvidence(anchorRecord, "q-location", { topK: 5, anchors: [anchor] });
  const anchored = guided.candidates.find(candidate => candidate.documentId === "chapter-a" && candidate.matchedAnchors.length > 0);
  assert.ok(anchored);
  assert.equal(anchored.matchedAnchors[0].source, "entity-mention");
  assert.equal(anchored.matchedAnchors[0].status, "supported");
  assert.equal(anchored.supportedAnchorCount, 1);
  assert.equal(anchored.unconfirmedAnchorCount, 0);
  assert.ok(anchored.score > (plain.candidates.find(candidate => candidate.documentId === "chapter-a" && candidate.text.includes("bajo una piedra azul"))?.score ?? 0));
  assert.throws(() => retrieveNarrativeEvidence(anchorRecord, "q-location", {
    anchors: [{ ...anchor, revision: 99 }]
  }), /Anchor/u);
  assert.throws(() => retrieveNarrativeEvidence(anchorRecord, "q-location", {
    anchors: [{ ...anchor, excerpt: "respuesta esperada" }]
  }), /Anchor/u);
  assert.throws(() => retrieveNarrativeEvidence(anchorRecord, "q-location", {
    anchors: [anchor], anchorBoost: 0.5
  }), /anchorBoost/u);
});


test("candidate and ambiguous anchors remain traceable but never boost retrieval scores", () => {
  const plain = retrieveNarrativeEvidence(base, "q-location", { topK: 5 });
  const excerpt = "bajo una piedra azul";
  const start = chapterA.indexOf(excerpt);
  const makeAnchor = status => ({
    documentId: "chapter-a", revision: 1, start, end: start + excerpt.length,
    excerpt, source: "entity-mention", status
  });
  for (const status of ["candidate", "ambiguous"]) {
    const guided = retrieveNarrativeEvidence(base, "q-location", {
      topK: 5, anchors: [makeAnchor(status)]
    });
    const target = guided.candidates.find(item =>
      item.documentId === "chapter-a" && item.start <= start && item.end >= start + excerpt.length
    );
    const baseline = plain.candidates.find(item =>
      item.documentId === "chapter-a" && item.start === target.start
    );
    assert.ok(target);
    assert.ok(baseline);
    assert.equal(target.score, baseline.score);
    assert.equal(target.supportedAnchorCount, 0);
    assert.equal(target.unconfirmedAnchorCount, 1);
    assert.equal(target.matchedAnchors[0].status, status);
  }
});


test("groups traceable anchors by document and revision without cross-chapter leakage", () => {
  const firstExcerpt = "bajo una piedra azul";
  const secondExcerpt = "donde Mara la había ocultado";
  const firstStart = chapterA.indexOf(firstExcerpt);
  const secondStart = chapterB.indexOf(secondExcerpt);
  const result = retrieveNarrativeEvidence(base, "q-location", {
    topK: 5,
    anchors: [
      { documentId: "chapter-a", revision: 1, start: firstStart,
        end: firstStart + firstExcerpt.length, excerpt: firstExcerpt,
        source: "entity-mention", status: "supported" },
      { documentId: "chapter-b", revision: 2, start: secondStart,
        end: secondStart + secondExcerpt.length, excerpt: secondExcerpt,
        source: "pronoun-antecedent", status: "candidate" }
    ]
  });
  const first = result.candidates.find(item => item.documentId === "chapter-a" && item.matchedAnchors.length);
  const second = result.candidates.find(item => item.documentId === "chapter-b" && item.matchedAnchors.length);
  assert.equal(first?.supportedAnchorCount, 1);
  assert.equal(first?.unconfirmedAnchorCount, 0);
  assert.equal(second?.supportedAnchorCount, 0);
  assert.equal(second?.unconfirmedAnchorCount, 1);
  assert.equal(first?.matchedAnchors[0].source, "entity-mention");
  assert.equal(second?.matchedAnchors[0].source, "pronoun-antecedent");
});


test("validates reviewed event graph snapshots before adapting deduplicated retrieval anchors", () => {
  const snapshot = {
    projectId: "story-project", documentId: "chapter-a", revision: 1,
    language: "es", sourceFormat: "txt", text: chapterA
  };
  const start = chapterA.indexOf(evidenceA);
  const eventEvidence = {
    projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision,
    start, end: start + evidenceA.length, excerpt: evidenceA
  };
  const event = {
    eventId: "event-key-hidden", objectId: "key-1", timelineId: "main", chronologyOrder: 1,
    status: "supported", eventKind: "found", evidence: eventEvidence
  };
  const secondEvent = { ...event, eventId: "event-key-used", chronologyOrder: 2, eventKind: "used" };
  const review = {
    batch: {
      contractVersion: "0.1.0", projectId: snapshot.projectId, documentId: snapshot.documentId,
      revision: snapshot.revision, events: [event, secondEvent], supportedCount: 2, ambiguousCount: 0
    },
    confirmedCount: 2, rejectedCount: 0, pendingCount: 0,
    rejectedCandidateIds: [], pendingCandidateIds: [], discoveryStatus: "complete",
    discoveryWarnings: [], discoveryOmissions: []
  };
  const metadata = {
    reviewId: "review-event-1", reviewerId: "reviewer-1", reviewedAt: "2026-12-18T10:00:00Z"
  };
  const projection = projectReviewedNarrativeObjectEventsToGraph({ snapshot, ...metadata, review });
  const input = { snapshot, projection, ...metadata };
  const anchors = createNarrativeEvidenceAnchorsFromObjectEventGraphs([input], "story-project");
  assert.equal(anchors.length, 1, "dos eventos que comparten el mismo span producen una sola ancla");
  assert.throws(() => createNarrativeEvidenceAnchorsFromObjectEventGraphs([input], "another-project"), /otro proyecto/u);
  assert.throws(() => createNarrativeEvidenceAnchorsFromObjectEventGraphs([input, input], "story-project"), /más de una proyección/u);
  assert.equal(anchors[0].source, "event-mention");
  assert.equal(anchors[0].status, "supported");
  assert.equal(Object.isFrozen(anchors[0].events), true);
  assert.equal(Object.isFrozen(anchors[0].events[0]), true);
  const result = retrieveNarrativeEvidence(base, "q-location", { topK: 5, anchors });
  const candidate = result.candidates.find(item => item.documentId === "chapter-a" && item.text.includes(evidenceA));
  assert.ok(candidate);
  assert.equal(candidate.supportedAnchorCount, 1);
  assert.equal(candidate.matchedAnchors[0].excerpt, evidenceA);
  assert.deepEqual(candidate.matchedAnchors[0].events.map(item => [item.eventId, item.eventKind, item.chronologyOrder]), [
    ["event-key-hidden", "found", 1], ["event-key-used", "used", 2]
  ]);
  assert.equal(candidate.matchedAnchors[0].events[0].reviewerId, "reviewer-1");
  const invalidChronology = structuredClone(anchors);
  invalidChronology[0].events[0].chronologyOrder = 1.5;
  assert.throws(() => retrieveNarrativeEvidence(base, "q-location", { topK: 5, anchors: invalidChronology }), /cronología/u);
  const invalidProvenance = structuredClone(anchors);
  invalidProvenance[0].events[0].reviewedAt = "not-a-date";
  assert.throws(() => retrieveNarrativeEvidence(base, "q-location", { topK: 5, anchors: invalidProvenance }), /cronología ni procedencia/u);

  const stale = structuredClone(input);
  stale.projection.revision = 2;
  assert.throws(() => createNarrativeEvidenceAnchorsFromObjectEventGraphs([stale], "story-project"), /no coincide/u);
  const wrongExcerpt = structuredClone(input);
  wrongExcerpt.projection.nodes.find(node => node.kind === "object-event").evidence.excerpt = "texto que no existe";
  assert.throws(() => createNarrativeEvidenceAnchorsFromObjectEventGraphs([wrongExcerpt], "story-project"), /evidencia|fragmento/u);
});
