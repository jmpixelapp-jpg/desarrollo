import test from "node:test";
import assert from "node:assert/strict";
import { discoverNarrativeObjectEventMentions } from "../dist/narrative-object-event-mentions.js";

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
  const source = snapshot("Ana perdió la llave antigua en el jardín.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon: lexicon
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].objectId, "key-1");
  assert.equal(result.candidates[0].eventKind, "lost");
  assert.equal(result.candidates[0].status, "review-required");
  assert.equal(result.candidates[0].evidence.excerpt, "perdió la llave antigua");
  assert.match(result.candidates[0].limitations.join(" "), /orden textual no equivale/u);
});

test("marca ambigua la oración con más de un objeto o más de una acción", () => {
  const source = snapshot("Ana perdió la llave y encontró el mapa.");
  const twoObjects = [
    ...objects,
    { projectId: "novel-1", id: "map-1", canonicalName: "el mapa" }
  ];
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects: twoObjects, actionLexicon: lexicon
  });
  assert.equal(result.candidates.length, 2);
  assert.ok(result.candidates.every(item => item.status === "ambiguous"));
});

test("no crea eventos cuando falta la acción o el objeto catalogado", () => {
  const source = snapshot("Ana miró la llave. Después perdió el mapa.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon: lexicon
  });
  assert.equal(result.candidates.length, 0);
});

test("rechaza catálogos de otro proyecto, IDs duplicados y léxico repetido", () => {
  const source = snapshot("Ana perdió la llave.");
  assert.throws(() => discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects: [{ ...objects[0], projectId: "otro" }],
    actionLexicon: lexicon
  }), /otro proyecto/u);
  assert.throws(() => discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects: [objects[0], objects[0]],
    actionLexicon: lexicon
  }), /duplicados/u);
  assert.throws(() => discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [...lexicon, { phrase: "PERDIÓ", eventKind: "lost" }]
  }), /duplicadas/u);
});

test("respeta presupuesto y marca cobertura parcial", () => {
  const source = snapshot("Ana perdió la llave. Luis encontró la llave.");
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon: lexicon, maxCandidates: 1
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.status, "partial");
  assert.equal(result.omissions.length, 1);
});

test("rechaza tipos de acción desconocidos y conserva evidencia exacta", () => {
  const source = snapshot("Ana perdió la llave.");
  assert.throws(() => discoverNarrativeObjectEventMentions({
    snapshot: source, objects,
    actionLexicon: [{ phrase: "perdió", eventKind: "stolen" }]
  }), /léxico/u);
  const result = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon: lexicon
  });
  const evidence = result.candidates[0].evidence;
  assert.equal(source.text.slice(evidence.start, evidence.end), evidence.excerpt);
});
