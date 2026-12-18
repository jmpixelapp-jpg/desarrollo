import test from "node:test";
import assert from "node:assert/strict";
import { discoverNarrativeObjectEventMentions, reviewNarrativeObjectEventMentions } from "../dist/narrative-object-event-mentions.js";

const snapshot = (text) => ({
  projectId: "novel-1", documentId: "chapter-1", revision: 4,
  language: "es", sourceFormat: "txt", text
});
const objects = [{
  projectId: "novel-1", id: "key-1", canonicalName: "la llave",
  aliases: ["llave antigua"]
}];
const lexicon = [
  { phrase: "perdió", eventKind: "lost" },
  { phrase: "encontró", eventKind: "found" },
  { phrase: "destruyó", eventKind: "destroyed" }
];

test("detecta coocurrencia literal como candidata revisable, no como evento confirmado", () => {
  const source = snapshot("Ana perdió llave antigua en el jardín.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon: lexicon
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].objectId, "key-1");
  assert.equal(result.candidates[0].eventKind, "lost");
  assert.equal(result.candidates[0].status, "review-required");
  assert.equal(result.candidates[0].evidence.excerpt, "perdió llave antigua");
  assert.match(result.candidates[0].limitations.join(" "), /orden textual no equivale/u);
});

test("marca ambigua la oración con más de una acción sobre el objeto", () => {
  const source = snapshot("Ana perdió la llave y encontró la llave.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon: lexicon
  });
  assert.equal(result.candidates.length, 2);
  assert.deepEqual(result.candidates.map(item => item.eventKind), ["lost", "found"]);
  assert.deepEqual(result.candidates.map(item => item.evidence.excerpt), [
    "perdió la llave", "encontró la llave"
  ]);
  assert.ok(result.candidates.every(item => item.status === "ambiguous"));
});



test("solo la revisión explícita promueve una mención a evento soportado", () => {
  const source = snapshot("Ana perdió la llave.");
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  });
  const candidate = discovery.candidates[0];
  const result = reviewNarrativeObjectEventMentions({
    snapshot: source,
    discovery,
    decisions: [{
      candidateId: candidate.candidateId,
      outcome: "confirmed",
      timelineId: "main",
      chronologyOrder: 4
    }]
  });
  assert.equal(result.confirmedCount, 1);
  assert.equal(result.batch.events[0].status, "supported");
  assert.equal(result.batch.events[0].chronologyOrder, 4);
  assert.equal(result.batch.events[0].evidence.excerpt, candidate.evidence.excerpt);
});

test("no permite confirmar eventos sin cronología narrativa explícita", () => {
  const source = snapshot("Ana perdió la llave.");
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  });
  assert.throws(() => reviewNarrativeObjectEventMentions({
    snapshot: source, discovery,
    decisions: [{
      candidateId: discovery.candidates[0].candidateId,
      outcome: "confirmed",
      timelineId: "main"
    }]
  }), /chronologyOrder/u);
});

test("exige ambos extremos para confirmar transferencia y ambos lugares para movimiento", () => {
  const transferText = snapshot("Ana entregó la llave a Luis.");
  const transferDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: transferText, objects,
    actionLexicon: [{ phrase: "entregó", eventKind: "transferred" }]
  });
  assert.throws(() => reviewNarrativeObjectEventMentions({
    snapshot: transferText, discovery: transferDiscovery,
    decisions: [{
      candidateId: transferDiscovery.candidates[0].candidateId,
      outcome: "confirmed", timelineId: "main", chronologyOrder: 1
    }]
  }), /poseedor de origen y destino/u);

  const moveText = snapshot("Ana movió la llave al jardín.");
  const moveDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: moveText, objects,
    actionLexicon: [{ phrase: "movió", eventKind: "moved" }]
  });
  assert.throws(() => reviewNarrativeObjectEventMentions({
    snapshot: moveText, discovery: moveDiscovery,
    decisions: [{
      candidateId: moveDiscovery.candidates[0].candidateId,
      outcome: "confirmed", timelineId: "main", chronologyOrder: 2
    }]
  }), /ubicación de origen y destino/u);
});

test("conserva candidatos rechazados y pendientes fuera del lote confirmado", () => {
  const source = snapshot("Ana perdió la llave. Luis perdió la llave.");
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  });
  const result = reviewNarrativeObjectEventMentions({
    snapshot: source, discovery,
    decisions: [{
      candidateId: discovery.candidates[0].candidateId,
      outcome: "rejected"
    }]
  });
  assert.equal(result.batch.events.length, 0);
  assert.equal(result.rejectedCount, 1);
  assert.equal(result.pendingCount, 1);
});


test("no promueve candidatos ambiguos aunque se solicite confirmación", () => {
  const source = snapshot("Ana perdió la llave y encontró la llave.");
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [
      { phrase: "perdió", eventKind: "lost" },
      { phrase: "encontró", eventKind: "found" }
    ]
  });
  assert.equal(discovery.candidates[0].status, "ambiguous");
  assert.throws(() => reviewNarrativeObjectEventMentions({
    snapshot: source, discovery,
    decisions: [{
      candidateId: discovery.candidates[0].candidateId,
      outcome: "confirmed", timelineId: "main", chronologyOrder: 1
    }]
  }), /desambiguación previa/u);
});

test("valida la evidencia de todos los candidatos antes de aceptar decisiones", () => {
  const source = snapshot("Ana perdió la llave.");
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  });
  const tampered = {
    ...discovery,
    candidates: [{
      ...discovery.candidates[0],
      evidence: {
        ...discovery.candidates[0].evidence,
        excerpt: "texto alterado"
      }
    }]
  };
  assert.throws(() => reviewNarrativeObjectEventMentions({
    snapshot: source, discovery: tampered,
    decisions: [{
      candidateId: discovery.candidates[0].candidateId,
      outcome: "rejected"
    }]
  }), /evidencia/u);
});


test("preserva el estado parcial y las omisiones al revisar un descubrimiento truncado", () => {
  const source = snapshot("Ana perdió la llave. Luis perdió la llave.");
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    maxCandidates: 1
  });
  assert.equal(discovery.status, "partial");
  const result = reviewNarrativeObjectEventMentions({
    snapshot: source, discovery,
    decisions: [{
      candidateId: discovery.candidates[0].candidateId,
      outcome: "confirmed", timelineId: "main", chronologyOrder: 1
    }]
  });
  assert.equal(result.discoveryStatus, "partial");
  assert.ok(result.discoveryWarnings.length > 0);
  assert.ok(result.discoveryOmissions.length > 0);
});


test("marca negación explícita como ambigua sin promover el evento", () => {
  const source = snapshot("Ana no perdió la llave.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers: [{ phrase: "no", kind: "negation" }]
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].status, "ambiguous");
  assert.deepEqual(result.candidates[0].contextFlags, ["negation"]);
  assert.throws(() => reviewNarrativeObjectEventMentions({
    snapshot: source, discovery: result,
    decisions: [{
      candidateId: result.candidates[0].candidateId,
      outcome: "confirmed", timelineId: "main", chronologyOrder: 1
    }]
  }), /candidato ambiguo/u);
});

test("marca modalidad y condicionalidad solo con marcadores configurados", () => {
  const source = snapshot("Ana quizá perdió la llave si cayó la noche.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers: [
      { phrase: "quizá", kind: "modality" },
      { phrase: "si", kind: "conditional" }
    ]
  });
  assert.equal(result.candidates[0].status, "ambiguous");
  assert.deepEqual(result.candidates[0].contextFlags, ["modality"]);
});

test("no aplica marcadores que aparecen después de la acción", () => {
  const source = snapshot("Ana perdió la llave, aunque no lo recuerda.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers: [
      { phrase: "no", kind: "negation" },
      { phrase: "aunque", kind: "conditional" }
    ]
  });
  assert.equal(result.candidates[0].status, "review-required");
  assert.deepEqual(result.candidates[0].contextFlags, []);
});


test("usa la vista Unicode propia para detectar frases de acción duplicadas en formas compuesta y descompuesta", () => {
  const source = snapshot("Ana perdió la llave.");
  assert.throws(() => discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects,
    actionLexicon: [
      { phrase: "perdió", eventKind: "lost" },
      { phrase: "perdio\u0301", eventKind: "found" }
    ]
  }), /frases de acción duplicadas/u);
});

test("usa la vista Unicode propia para deduplicar marcadores y no invoca normalización del runtime", async () => {
  const source = snapshot("Ana quizá perdió la llave.");
  assert.throws(() => discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers: [
      { phrase: "quizá", kind: "modality" },
      { phrase: "quiza\u0301", kind: "modality" }
    ]
  }), /marcadores contextuales contienen duplicados/u);

  const { readFile } = await import("node:fs/promises");
  const moduleSource = await readFile(
    new URL("../src/narrative-object-event-mentions.ts", import.meta.url),
    "utf8"
  );
  assert.equal(moduleSource.includes(".normalize("), false);
  assert.equal(moduleSource.includes(".toLocaleLowerCase("), false);
  assert.ok(moduleSource.includes('from "./project-unicode-view.js"'));
});


test("conserva span exacto del marcador y distingue negación local de modalidad incierta", () => {
  const negativeText = "Ana no perdió la llave.";
  const negativeSource = snapshot(negativeText);
  const negative = discoverNarrativeObjectEventMentions({
    snapshot: negativeSource, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers: [{ phrase: "no", kind: "negation" }]
  });
  const negativeCandidate = negative.candidates[0];
  assert.equal(negativeCandidate.localPolarityHint, "negated");
  assert.deepEqual(negativeCandidate.contextEvidence, [{
    kind: "negation", phrase: "no", start: negativeText.indexOf("no"),
    end: negativeText.indexOf("no") + 2, excerpt: "no"
  }]);
  assert.equal(negativeText.slice(
    negativeCandidate.contextEvidence[0].start,
    negativeCandidate.contextEvidence[0].end
  ), "no");

  const uncertainText = "Ana quizá perdió la llave.";
  const uncertain = discoverNarrativeObjectEventMentions({
    snapshot: snapshot(uncertainText), objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers: [{ phrase: "quizá", kind: "modality" }]
  });
  assert.equal(uncertain.candidates[0].localPolarityHint, "uncertain");
  assert.equal(uncertain.candidates[0].contextEvidence[0].excerpt, "quizá");
});

test("mantiene la pista sin marcar cuando no hay un marcador contextual anterior", () => {
  const source = snapshot("Ana perdió la llave, aunque no lo recuerda.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers: [{ phrase: "no", kind: "negation" }]
  });
  assert.equal(result.candidates[0].localPolarityHint, "unmarked");
  assert.deepEqual(result.candidates[0].contextEvidence, []);
});

test("rechaza listas de marcadores contextuales que superan el presupuesto", () => {
  const source = snapshot("Ana perdió la llave.");
  const contextMarkers = Array.from({ length: 2001 }, (_, index) => ({
    phrase: "marker-" + index, kind: "negation"
  }));
  assert.throws(() => discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    contextMarkers
  }), /superan el máximo/u);
});
