import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterKnowledgeAcrossDocuments } from "../dist/index.js";

const snapshots = [
  { projectId: "work", documentId: "chapter-1", revision: 1, language: "es",
    text: "Nora usa el mapa secreto. El mensajero olvida la clave." },
  { projectId: "work", documentId: "chapter-2", revision: 2, language: "es",
    text: "Nora descubre el mapa. El mensajero usa la clave." }
];
function evidence(documentId, excerpt, start = 0) {
  const snapshot = snapshots.find(item => item.documentId === documentId);
  const offset = snapshot.text.indexOf(excerpt, start);
  assert.notEqual(offset, -1);
  return { projectId: "work", documentId, revision: snapshot.revision,
    start: offset, end: offset + excerpt.length, excerpt };
}
function event(eventId, documentId, excerpt, overrides = {}, start = 0) {
  return { eventId, characterId: "nora", knowledgeId: "map", timelineId: "main",
    chronologyOrder: 1, status: "supported", eventKind: "acquired",
    epistemicKind: "fact", evidence: evidence(documentId, excerpt, start), ...overrides };
}
function audit(events, docs = snapshots) {
  return auditCharacterKnowledgeAcrossDocuments({ requestId: "work-knowledge", snapshots: docs, events });
}

test("detects use before acquisition when evidence is in different chapters", () => {
  const result = audit([
    event("use-map", "chapter-1", "Nora usa el mapa secreto.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 1
    }),
    event("learn-map", "chapter-2", "Nora descubre el mapa.", { chronologyOrder: 2 })
  ]);
  assert.equal(result.indexedDocuments, 2);
  assert.equal(result.indexedEvents, 2);
  assert.equal(result.crossDocumentReviewItems[0].reason, "used-before-first-acquisition");
  assert.equal(result.crossDocumentReviewItems[0].relatedEventId, "learn-map");
  assert.equal(result.reviewItems.length, 1);
});

test("does not flag cross-chapter use after acquisition", () => {
  const result = audit([
    event("learn-map", "chapter-1", "Nora usa el mapa secreto.", { chronologyOrder: 1 }),
    event("use-map", "chapter-2", "Nora descubre el mapa.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 2
    })
  ]);
  assert.deepEqual(result.crossDocumentReviewItems, []);
});

test("detects reliance after forgetting across chapters", () => {
  const result = audit([
    event("forget-key", "chapter-1", "El mensajero olvida la clave.", {
      characterId: "messenger", knowledgeId: "key", eventKind: "forgotten",
      chronologyOrder: 1
    }),
    event("use-key", "chapter-2", "El mensajero usa la clave.", {
      characterId: "messenger", knowledgeId: "key", eventKind: "used",
      useMode: "relied-on", chronologyOrder: 2
    })
  ]);
  assert.ok(result.crossDocumentReviewItems.some(item =>
    item.reason === "relied-on-after-forgetting" && item.relatedEventId === "forget-key"));
});

test("detects acquisition before the declared source knows across chapters", () => {
  const result = audit([
    event("recipient-learns", "chapter-1", "Nora usa el mapa secreto.", {
      eventKind: "acquired", sourceId: "messenger", chronologyOrder: 1
    }),
    event("source-learns", "chapter-2", "Nora descubre el mapa.", {
      characterId: "messenger", chronologyOrder: 2
    })
  ]);
  assert.ok(result.crossDocumentReviewItems.some(item =>
    item.reason === "acquired-before-source-knew" && item.relatedEventId === "source-learns"));
});

test("does not impose order on chronology ties spanning chapters", () => {
  const result = audit([
    event("use-map", "chapter-1", "Nora usa el mapa secreto.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 1
    }),
    event("learn-map", "chapter-2", "Nora descubre el mapa.", { chronologyOrder: 1 })
  ]);
  assert.deepEqual(result.crossDocumentReviewItems, []);
  assert.equal(result.excludedUnorderedEvents, 2);
});

test("rejects missing chapter snapshots, stale evidence and duplicate event IDs", () => {
  assert.throws(() => audit([
    event("missing", "chapter-1", "Nora usa el mapa secreto.")
  ], [snapshots[1]]), /no incluido/u);
  assert.throws(() => audit([
    event("stale", "chapter-1", "Nora usa el mapa secreto.", {
      evidence: { ...evidence("chapter-1", "Nora usa el mapa secreto."), revision: 99 }
    })
  ]), /snapshot de capítulo/u);
  assert.throws(() => audit([
    event("same", "chapter-1", "Nora usa el mapa secreto."),
    event("same", "chapter-2", "Nora descubre el mapa.")
  ]), /eventId duplicado/u);
});

test("does not infer post-forgetting reliance across an ambiguous chronology interval", () => {
  const docs = [
    snapshots[0],
    { ...snapshots[1], text: "El mensajero pregunta la clave. El mensajero duda de la clave. El mensajero usa la clave." }
  ];
  const localEvidence = (excerpt, start = 0) => {
    const offset = docs[1].text.indexOf(excerpt, start);
    assert.notEqual(offset, -1);
    return { projectId: "work", documentId: "chapter-2", revision: 2,
      start: offset, end: offset + excerpt.length, excerpt };
  };
  const base = event("forget", "chapter-1", "El mensajero olvida la clave.", {
    characterId: "messenger", knowledgeId: "key", eventKind: "forgotten", chronologyOrder: 1
  });
  const ambiguousA = { ...event("question", "chapter-2", "El mensajero pregunta la clave.", {
    characterId: "messenger", knowledgeId: "key", eventKind: "questioned", chronologyOrder: 2
  }), evidence: localEvidence("El mensajero pregunta la clave.") };
  const ambiguousB = { ...event("doubt", "chapter-2", "El mensajero duda de la clave.", {
    characterId: "messenger", knowledgeId: "key", eventKind: "questioned", chronologyOrder: 2
  }), evidence: localEvidence("El mensajero duda de la clave.") };
  const use = { ...event("use", "chapter-2", "El mensajero usa la clave.", {
    characterId: "messenger", knowledgeId: "key", eventKind: "used",
    useMode: "relied-on", chronologyOrder: 3
  }), evidence: localEvidence("El mensajero usa la clave.") };
  const result = audit([base, ambiguousA, ambiguousB, use], docs);
  assert.ok(!result.crossDocumentReviewItems.some(item => item.reason === "relied-on-after-forgetting"));
});

test("does not infer that a recipient learned before a source when the source has an earlier tied acquisition", () => {
  const docs = [
    snapshots[0],
    { ...snapshots[1], text: "El mensajero descubre el mapa. El mensajero confirma el mapa. Nora descubre el mapa." }
  ];
  const localEvidence = excerpt => {
    const offset = docs[1].text.indexOf(excerpt);
    assert.notEqual(offset, -1);
    return { projectId: "work", documentId: "chapter-2", revision: 2,
      start: offset, end: offset + excerpt.length, excerpt };
  };
  const recipient = event("recipient", "chapter-1", "Nora usa el mapa secreto.", {
    eventKind: "acquired", sourceId: "messenger", chronologyOrder: 2
  });
  const sourceA = { ...event("source-a", "chapter-2", "El mensajero descubre el mapa.", {
    characterId: "messenger", chronologyOrder: 1
  }), evidence: localEvidence("El mensajero descubre el mapa.") };
  const sourceB = { ...event("source-b", "chapter-2", "El mensajero confirma el mapa.", {
    characterId: "messenger", chronologyOrder: 1
  }), evidence: localEvidence("El mensajero confirma el mapa.") };
  const sourceLater = { ...event("source-later", "chapter-2", "Nora descubre el mapa.", {
    characterId: "messenger", chronologyOrder: 3
  }), evidence: localEvidence("Nora descubre el mapa.") };
  const result = audit([recipient, sourceA, sourceB, sourceLater], docs);
  assert.ok(!result.crossDocumentReviewItems.some(item => item.reason === "acquired-before-source-knew"));
});
