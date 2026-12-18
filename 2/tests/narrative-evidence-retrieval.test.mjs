import test from "node:test";
import assert from "node:assert/strict";
import { evaluateNarrativeEvidenceRetrieval, retrieveNarrativeEvidence } from "../dist/index.js";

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
  const anchorB = {
    documentId: "chapter-b", revision: 2,
    start: chapterB.indexOf("donde Mara la había ocultado"),
    end: chapterB.indexOf("donde Mara la había ocultado") + "donde Mara la había ocultado".length,
    excerpt: "donde Mara la había ocultado", source: "event-mention", status: "candidate"
  };
  const plain = retrieveNarrativeEvidence(anchorRecord, "q-location", { topK: 5 });
  const guided = retrieveNarrativeEvidence(anchorRecord, "q-location", { topK: 5, anchors: [anchor, anchorB] });
  const anchored = guided.candidates.find(candidate => candidate.documentId === "chapter-a" && candidate.matchedAnchors.length > 0);
  const anchoredB = guided.candidates.find(candidate => candidate.documentId === "chapter-b" && candidate.matchedAnchors.length > 0);
  assert.ok(anchored);
  assert.ok(anchoredB);
  assert.equal(anchored.matchedAnchors[0].source, "entity-mention");
  assert.equal(anchored.matchedAnchors[0].status, "supported");
  assert.equal(anchoredB.matchedAnchors[0].source, "event-mention");
  assert.equal(anchoredB.matchedAnchors[0].status, "candidate");
  assert.ok(guided.candidates.filter(candidate => candidate.documentId === "chapter-a")
    .every(candidate => candidate.matchedAnchors.every(item => item.excerpt !== anchorB.excerpt)));
  assert.ok(anchored.score >= (plain.candidates.find(candidate => candidate.documentId === "chapter-a" && candidate.text.includes("bajo una piedra azul"))?.score ?? 0));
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


test("ranks supported analyzer anchors above candidates and ambiguous hints", () => {
  const start = chapterA.indexOf("bajo una piedra azul");
  const end = start + "bajo una piedra azul".length;
  const scoreFor = status => {
    const result = retrieveNarrativeEvidence(base, "q-location", {
      anchors: [{
        documentId: "chapter-a", revision: 1, start, end,
        excerpt: "bajo una piedra azul", source: "entity-mention", status
      }]
    });
    const candidate = result.candidates.find(item =>
      item.documentId === "chapter-a" && item.text.includes("bajo una piedra azul")
    );
    assert.ok(candidate, "the anchored source sentence must remain retrievable");
    assert.equal(candidate.matchedAnchors[0].status, status);
    return candidate.score;
  };

  const supported = scoreFor("supported");
  const candidate = scoreFor("candidate");
  const ambiguous = scoreFor("ambiguous");
  assert.ok(supported > candidate);
  assert.ok(candidate > ambiguous);
});

test("reports narrative task and cross-document distance without hiding long-range failures", () => {
  const longRange = structuredClone(base);
  longRange.storyId = "retrieval-story-long-range";
  longRange.documents = [
    { documentId: "long-chapter-1", revision: 1, text: "Mara guardó el archivo dentro del faro antiguo." },
    { documentId: "long-chapter-2", revision: 1, text: "Durante dos días, la lluvia cubrió el valle y cerró el camino." },
    { documentId: "long-chapter-3", revision: 1, text: "Una semana después, Leo encontró el archivo donde Mara lo había escondido." }
  ];
  const first = longRange.documents[0].text;
  const last = longRange.documents[2].text;
  longRange.questions[0] = {
    ...longRange.questions[0],
    id: "q-long-range-location",
    task: "cross-document",
    question: "¿Dónde guardó Mara el archivo?",
    expectedAnswer: "Dentro del faro antiguo.",
    evidence: [
      { documentId: "long-chapter-1", revision: 1,
        start: first.indexOf("dentro del faro antiguo"),
        end: first.indexOf("dentro del faro antiguo") + "dentro del faro antiguo".length,
        excerpt: "dentro del faro antiguo", interpretation: "explicit" },
      { documentId: "long-chapter-3", revision: 1,
        start: last.indexOf("donde Mara lo había escondido"),
        end: last.indexOf("donde Mara lo había escondido") + "donde Mara lo había escondido".length,
        excerpt: "donde Mara lo había escondido", interpretation: "inferred" }
    ],
    rationale: "El capítulo final remite al lugar establecido en el primero."
  };

  const intraLongRange = structuredClone(base);
  intraLongRange.storyId = "retrieval-story-long-range-single-document";
  const intraText = [
    "Mara guardó la llave dentro del faro antiguo.",
    "Al amanecer comenzó una lluvia muy intensa sobre el valle.",
    "Los caminos permanecieron cerrados durante varios días.",
    "Leo revisó los mapas que habían quedado en la biblioteca.",
    "Una vecina recordó que Mara había visitado la costa.",
    "La comunidad organizó una búsqueda por los senderos cercanos.",
    "Al final, Leo encontró la llave donde Mara la había escondido."
  ].join(" ");
  intraLongRange.documents = [
    { documentId: "long-single-document", revision: 1, text: intraText }
  ];
  const firstSpan = "dentro del faro antiguo";
  const lastSpan = "donde Mara la había escondido";
  intraLongRange.questions[0] = {
    ...intraLongRange.questions[0],
    id: "q-long-range-within-one-document",
    task: "event-order",
    question: "¿Dónde guardó Mara la llave al principio y dónde la encontró Leo al final?",
    expectedAnswer: "Mara guardó la llave dentro del faro al principio; Leo la encontró al final donde ella la había escondido.",
    evidence: [
      { documentId: "long-single-document", revision: 1,
        start: intraText.indexOf(firstSpan), end: intraText.indexOf(firstSpan) + firstSpan.length,
        excerpt: firstSpan, interpretation: "explicit" },
      { documentId: "long-single-document", revision: 1,
        start: intraText.indexOf(lastSpan), end: intraText.indexOf(lastSpan) + lastSpan.length,
        excerpt: lastSpan, interpretation: "inferred" }
    ],
    rationale: "La respuesta exige relacionar el lugar establecido al inicio con el hallazgo final."
  };

  const report = evaluateNarrativeEvidenceRetrieval([base, longRange, intraLongRange]);
  assert.equal(report.byTask["cross-document"].questionCount, 2);
  assert.equal(report.byTask["event-order"].questionCount, 1);
  assert.equal(report.byDocumentDistance["adjacent-documents"].questionCount, 1);
  assert.equal(report.byDocumentDistance["long-range-documents"].questionCount, 1);
  assert.equal(report.byDocumentDistance["long-range-within-document"].questionCount, 1);
  assert.equal(report.crossDocumentQuestionCount, 2);
  assert.equal(report.crossDocumentRecallAt5, 1);
  assert.equal(report.crossDocumentCompleteEvidenceQuestionRecallAt5, 1);
  assert.equal(report.crossDocumentMeanReciprocalRank, 1);
  assert.equal(report.completeEvidenceQuestionRecallAt5, 1);
  assert.equal(report.byLanguage.es.recallAt1 >= 0, true);
  assert.equal(report.byVariant["es-ES"].questionCount, 3);
});


test("includes zero-count language, variant and task rows in narrative coverage", () => {
  const report = evaluateNarrativeEvidenceRetrieval([base], {
    expectedVariantTags: ["es-ES", "es-MX"]
  });

  assert.equal(report.targetLanguageCount, 30);
  assert.equal(report.observedLanguageCount, 1);
  assert.equal(report.missingLanguages.length, 29);
  assert.equal(report.byLanguage.es.questionCount, 1);
  assert.equal(report.byLanguage.zh.questionCount, 0);

  assert.equal(report.targetVariantCount, 2);
  assert.equal(report.observedVariantCount, 1);
  assert.deepEqual(report.missingVariants, ["es-MX"]);
  assert.equal(report.byVariant["es-ES"].questionCount, 1);
  assert.equal(report.byVariant["es-MX"].questionCount, 0);

  assert.equal(report.byTask["cross-document"].questionCount, 1);
  assert.equal(report.byTask.causality.questionCount, 0);
});


test("does not count partial span retrieval as a completely supported narrative answer", () => {
  const partial = structuredClone(base);
  partial.storyId = "retrieval-story-partial-evidence";
  const sentences = [
    "Mara encontró la llave al amanecer, mientras Leo esperaba junto al muelle.",
    "Mara encontró la llave de repuesto al amanecer junto a la puerta.",
    "Mara encontró la llave antigua al amanecer dentro de una caja.",
    "Mara encontró la llave pequeña al amanecer detrás del libro.",
    "Mara encontró la llave metálica al amanecer cerca del río.",
    "Mara encontró la llave oxidada al amanecer bajo la escalera.",
    "Mara encontró la llave brillante al amanecer junto al faro.",
    "Leo encontró la señal al anochecer."
  ];
  const longText = sentences.join(" ");
  partial.documents = [
    { documentId: "one-long-chapter", revision: 1, text: longText }
  ];
  const first = "Mara encontró la llave al amanecer";
  const last = "Leo encontró la señal al anochecer";
  partial.questions[0] = {
    ...partial.questions[0],
    id: "q-two-events-partially-retrieved",
    task: "event-order",
    question: "¿Qué encontró Mara al amanecer y qué encontró Leo al anochecer?",
    expectedAnswer: "Mara encontró la llave al amanecer; Leo encontró la señal al anochecer.",
    evidence: [
      {
        documentId: "one-long-chapter", revision: 1,
        start: longText.indexOf(first), end: longText.indexOf(first) + first.length,
        excerpt: first, interpretation: "explicit"
      },
      {
        documentId: "one-long-chapter", revision: 1,
        start: longText.indexOf(last), end: longText.indexOf(last) + last.length,
        excerpt: last, interpretation: "explicit"
      }
    ],
    rationale: "La respuesta combina dos acontecimientos alejados en la misma narración."
  };

  const report = evaluateNarrativeEvidenceRetrieval([partial], { topK: 5 });
  assert.equal(report.questionCount, 1);
  assert.equal(report.recallAt5, 0.5);
  assert.equal(report.completeEvidenceQuestionRecallAt5, 0);
  assert.equal(report.byDocumentDistance["long-range-within-document"].questionCount, 1);
  assert.equal(report.byDocumentDistance["long-range-within-document"].recallAt5, 0.5);
  assert.equal(report.byDocumentDistance["long-range-within-document"].completeEvidenceQuestionRecallAt5, 0);
});


test("samples the full document span when the candidate cap is smaller than the story", () => {
  const longRecord = structuredClone(base);
  const sentences = [
    "La lluvia cubrió el camino durante toda la mañana.",
    "Los vecinos cerraron las ventanas antes del mediodía.",
    "El faro permaneció apagado durante varias horas.",
    "Al caer la noche, Mara escondió la llave al final."
  ];
  const text = sentences.join(" ");
  const target = "Mara escondió la llave al final";
  longRecord.documents = [{ documentId: "bounded-long-story", revision: 1, text }];
  longRecord.questions[0] = {
    ...longRecord.questions[0],
    question: "¿Qué escondió Mara al final?",
    expectedAnswer: "La llave.",
    evidence: [{
      documentId: "bounded-long-story", revision: 1,
      start: text.indexOf(target), end: text.indexOf(target) + target.length,
      excerpt: target, interpretation: "explicit"
    }]
  };

  const result = retrieveNarrativeEvidence(longRecord, "q-location", {
    topK: 2, maxCandidatesPerDocument: 2
  });
  assert.equal(result.candidateCount, 2);
  assert.ok(result.candidates.some(candidate => candidate.text.includes(target)),
    "the final chapter sentence must remain eligible after deterministic downsampling");
});


test("uses the middle sentence when a long document has a one-candidate budget", () => {
  const longRecord = structuredClone(base);
  const sentences = [
    "Primera oración sin relación con la consulta.",
    "La lluvia cubrió el valle durante horas.",
    "Mara escondió la llave bajo el puente.",
    "Los vecinos regresaron al pueblo al anochecer.",
    "Última oración sin relación con la consulta."
  ];
  const text = sentences.join(" ");
  longRecord.documents = [{ documentId: "single-slot-story", revision: 1, text }];
  longRecord.questions[0] = {
    ...longRecord.questions[0],
    question: "¿Qué ocurrió en el centro de la historia?",
    evidence: [{
      documentId: "single-slot-story", revision: 1,
      start: text.indexOf(sentences[2]), end: text.indexOf(sentences[2]) + sentences[2].length,
      excerpt: sentences[2], interpretation: "explicit"
    }]
  };
  const result = retrieveNarrativeEvidence(longRecord, "q-location", {
    topK: 1, maxCandidatesPerDocument: 1
  });
  assert.equal(result.candidateCount, 1);
  assert.equal(result.candidates[0].text, sentences[2]);
  assert.equal(text.slice(result.candidates[0].start, result.candidates[0].end), sentences[2]);
});

test("keeps only a global top-K shortlist across many documents while counting all candidates", () => {
  const manyDocuments = structuredClone(base);
  manyDocuments.documents = Array.from({ length: 12 }, (_, index) => ({
    documentId: index === 0 ? "chapter-a" : "chapter-" + index,
    revision: index === 0 ? 1 : index + 1,
    text: chapterA
  }));
  // The retrieval fixture removes chapter-b, so retain only evidence that
  // still belongs to a document/revision in the modified story.
  manyDocuments.questions[0].evidence = base.questions[0].evidence.filter(item =>
    item.documentId === "chapter-a"
  );
  const result = retrieveNarrativeEvidence(manyDocuments, "q-location", {
    topK: 2, maxCandidatesPerDocument: 3
  });
  assert.equal(result.candidateCount, 36);
  assert.equal(result.candidates.length, 2);
  assert.deepEqual(result.candidates.map(candidate => candidate.rank), [1, 2]);
  assert.ok(result.candidates.every(candidate => manyDocuments.documents.some(document =>
    document.documentId === candidate.documentId && document.revision === candidate.revision &&
    document.text.slice(candidate.start, candidate.end) === candidate.text
  )));
});
