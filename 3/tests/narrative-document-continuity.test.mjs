import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeDocumentContinuity } from "../dist/index.js";

function doc(documentId, text, mentions, revision = 1) {
  const snapshot = { projectId: "p", documentId, revision, language: "es", sourceFormat: "txt", text };
  return {
    snapshot,
    entityMentions: mentions.map(({ entityId, start, status = "supported", entityKind = "character" }) => ({
      entityId, entityKind, status,
      evidence: { projectId: "p", documentId, revision, start, end: start + 3, excerpt: text.slice(start, start + 3) }
    }))
  };
}
function run(documents, projectId = "p") {
  return analyzeNarrativeDocumentContinuity({ projectId, documents });
}
test("tracks a previously resolved character across ordered documents", () => {
  const result = run([
    doc("chapter-1", "Ana llegó.", [{ entityId: "ana", start: 0 }]),
    doc("chapter-2", "Ana volvió.", [{ entityId: "ana", start: 0 }]),
    doc("chapter-3", "Ana salió.", [{ entityId: "ana", start: 0 }])
  ]);
  assert.equal(result.recurringCharacters.length, 1);
  assert.equal(result.recurringCharacters[0].entityId, "ana");
  assert.equal(result.recurringCharacters[0].documentCount, 3);
  assert.equal(result.recurringCharacters[0].identityStatus, "upstream-id-unverified");
  assert.deepEqual(result.recurringCharacters[0].occurrences.map(x => x.documentId), ["chapter-1", "chapter-2", "chapter-3"]);
});
test("does not merge equal surface names with different upstream identities", () => {
  const result = run([
    doc("chapter-1", "Ana llegó.", [{ entityId: "ana-a", start: 0 }]),
    doc("chapter-2", "Ana volvió.", [{ entityId: "ana-b", start: 0 }])
  ]);
  assert.deepEqual(result.recurringCharacters, []);
});
test("excludes ambiguous mentions from cross-document continuity", () => {
  const result = run([
    doc("chapter-1", "Ana llegó.", [{ entityId: "ana", start: 0 }]),
    doc("chapter-2", "Ana volvió.", [{ entityId: "ana", start: 0, status: "ambiguous" }])
  ]);
  assert.deepEqual(result.recurringCharacters, []);
  assert.equal(result.excludedAmbiguousMentions, 1);
});
test("preserves supplied document order and exact evidence provenance", () => {
  const result = run([
    doc("later-in-input", "Ana salió.", [{ entityId: "ana", start: 0 }]),
    doc("earlier-in-input", "Ana llegó.", [{ entityId: "ana", start: 0 }])
  ]);
  const occurrences = result.recurringCharacters[0].occurrences;
  assert.deepEqual(occurrences.map(x => x.documentOrder), [0, 1]);
  assert.equal(occurrences[1].evidence.documentId, "earlier-in-input");
});
test("rejects cross-project documents and duplicate document IDs", () => {
  const foreign = doc("foreign", "Ana llegó.", [{ entityId: "ana", start: 0 }]);
  foreign.snapshot.projectId = "other";
  assert.throws(() => run([foreign]), /pertenecer al proyecto/u);
  assert.throws(() => run([
    doc("same", "Ana llegó.", [{ entityId: "ana", start: 0 }]),
    doc("same", "Ana volvió.", [{ entityId: "ana", start: 0 }])
  ]), /dos veces/u);
});
test("rejects mismatched evidence and identity kind drift", () => {
  const wrongEvidence = doc("chapter-1", "Ana llegó.", [{ entityId: "ana", start: 0 }]);
  wrongEvidence.entityMentions[0].evidence.excerpt = "Eva";
  assert.throws(() => run([wrongEvidence]), /snapshot/u);
  assert.throws(() => run([
    doc("chapter-1", "Ana llegó.", [{ entityId: "ana", start: 0 }]),
    doc("chapter-2", "Ana volvió.", [{ entityId: "ana", start: 0, entityKind: "object" }])
  ]), /cambiar de clase/u);
});
test("rejects duplicate attribution of one text range and invalid UTF-16 boundaries", () => {
  assert.throws(() => run([
    doc("chapter-1", "Ana llegó.", [
      { entityId: "ana", start: 0 }, { entityId: "other", start: 0 }
    ])
  ]), /más de una atribución/u);
  const unicode = doc("emoji", "😀", [{ entityId: "ana", start: 0 }]);
  unicode.entityMentions[0].evidence.end = 1;
  unicode.entityMentions[0].evidence.excerpt = "\ud83d";
  assert.throws(() => run([unicode]), /snapshot/u);
});
test("validates document and mention budgets", () => {
  assert.throws(() => run([]), /entre 1 y 1.000/u);
  assert.throws(() => run(new Array(1_001)), /entre 1 y 1.000/u);
  const huge = doc("huge", "Ana llegó.", []);
  huge.entityMentions = new Array(50_001);
  assert.throws(() => run([huge]), /50.000 menciones/u);
});
test("reports limitations and freezes returned structures", () => {
  const result = run([
    doc("one", "Ana llegó.", [{ entityId: "ana", start: 0 }]),
    doc("two", "Ana volvió.", [{ entityId: "ana", start: 0 }])
  ]);
  assert.ok(result.limitations.some(x => x.includes("no reconcilia personajes")));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.recurringCharacters));
  assert.ok(Object.isFrozen(result.recurringCharacters[0].occurrences));
});


test("rejects non-character entities instead of mislabeling them as recurring characters", () => {
  assert.throws(() => run([
    doc("chapter-1", "Ana llegó.", [{ entityId: "ana", start: 0, entityKind: "object" }])
  ]), /solo admite menciones de entityKind character/u);
});


test("rejects identifiers with surrounding whitespace instead of creating split identities", () => {
  const paddedEntity = doc("chapter-1", "Ana llegó.", [{ entityId: " ana ", start: 0 }]);
  assert.throws(() => run([paddedEntity]), /identificador canónico/u);
  const paddedDocument = doc(" chapter-1 ", "Ana llegó.", [{ entityId: "ana", start: 0 }]);
  assert.throws(() => run([paddedDocument]), /identificador canónico/u);
  assert.throws(() => run([doc("chapter-1", "Ana llegó.", [{ entityId: "ana", start: 0 }])], " p "), /identificador canónico/u);
});


test("rejects partially overlapping mention ranges, not only exact duplicates", () => {
  const entry = doc("chapter-1", "Ana llegó.", [
    { entityId: "ana", start: 0 },
    { entityId: "other", start: 1 }
  ]);
  assert.throws(() => run([entry]), /no pueden solaparse/u);
});


test("rejects partially overlapping mention ranges across different identities", () => {
  const entry = doc("chapter-1", "Ana llegó.", [
    { entityId: "ana", start: 0 },
    { entityId: "other", start: 1 }
  ]);
  assert.throws(() => run([entry]), /no pueden solaparse/u);
});

test("exposes different surface forms under one upstream ID without treating them as verified aliases", () => {
  const result = run([
    doc("chapter-1", "Ana llegó.", [{ entityId: "person-1", start: 0 }]),
    doc("chapter-2", "Eva volvió.", [{ entityId: "person-1", start: 0 }])
  ]);
  assert.equal(result.recurringCharacters.length, 1);
  const character = result.recurringCharacters[0];
  assert.deepEqual(character.observedForms, ["Ana", "Eva"]);
  assert.equal(character.surfaceVariationStatus, "multiple-forms-unverified");
  assert.ok(result.limitations.some(item => item.includes("no se presumen alias válidos")));
  assert.ok(result.limitations.some(item => item.includes("no contiene atributos semánticos")));
  assert.ok(result.limitations.some(item => item.includes("no demuestra identidad")));
});

test("exposes the project identity even when no character recurs", () => {
  const result = run([
    doc("single-document", "Una escena.", [])
  ]);
  assert.equal(result.projectId, "p");
  assert.equal(result.version, "0.2.0");
  assert.deepEqual(result.recurringCharacters, []);
  assert.ok(Object.isFrozen(result));
});


test("marks every cross-document identity as upstream-unverified", () => {
  const result = run([
    doc("chapter-1", "Ana llegó.", [{ entityId: "person-1", start: 0 }]),
    doc("chapter-2", "Ana volvió.", [{ entityId: "person-1", start: 0 }])
  ]);
  assert.equal(result.recurringCharacters[0].identityStatus, "upstream-id-unverified");
  assert.ok(result.limitations.some(item => item.includes("identityStatus upstream-id-unverified")));
});
