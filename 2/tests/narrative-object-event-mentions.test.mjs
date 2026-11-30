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
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].status, "ambiguous");
});

