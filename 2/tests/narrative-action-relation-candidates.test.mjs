import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverNarrativeActionRelationCandidates,
  discoverNarrativeObjectEventMentions,
  discoverSharedSubjectCandidates
} from "../dist/index.js";

const snapshot = (text) => ({
  projectId: "novel-a",
  documentId: "chapter-1",
  revision: 3,
  language: "es",
  text,
  sourceFormat: "txt"
});
const entities = [{
  projectId: "novel-a",
  id: "ana",
  kind: "character",
  canonicalName: "Ana",
  aliases: []
}];
const objects = [{
  projectId: "novel-a",
  id: "key",
  canonicalName: "la llave",
  aliases: []
}];
const actionLexicon = [{ phrase: "perdió", eventKind: "lost" }];

function discover(text) {
  const source = snapshot(text);
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: source, entities
  });
  return discoverNarrativeActionRelationCandidates({
    snapshot: source, objectDiscovery, sharedSubjectDiscovery
  });
}

test("aligns an explicit character anchor, its shared predicate and an object action", () => {
  const result = discover("Ana perdió la llave y sonrió.");
  assert.equal(result.status, "complete");
  assert.equal(result.candidates.length, 1);
  const finding = result.candidates[0];
  assert.equal(finding.kind, "narrative-action-relation");
  assert.equal(finding.status, "candidate");
  assert.deepEqual(finding.value.agentEntityIds, ["ana"]);
  assert.equal(finding.value.agentSurface, "Ana");
  assert.equal(finding.value.objectId, "key");
  assert.equal(finding.value.actionPhrase, "perdió");
  assert.equal(finding.value.status, "review-required");
  assert.deepEqual(finding.evidence.map(item => item.excerpt), [
    "Ana", "perdió", "perdió la llave"
  ]);
  for (const evidence of finding.evidence) {
    assert.equal(snapshot("Ana perdió la llave y sonrió.").text.slice(evidence.start, evidence.end), evidence.excerpt);
  }
});

test("does not infer an agent from a nearby character in another sentence", () => {
  const result = discover("Ana miró el jardín. Bruno perdió la llave.");
  assert.equal(result.candidates.length, 0);
  assert.equal(result.unmatchedObjectActionCandidates, 1);
  assert.match(result.warnings.join(" "), /no se atribuyó agente/u);
});

test("keeps relation ambiguous when the object-action discovery is ambiguous", () => {
  const source = snapshot("Ana perdió la llave y encontró la llave y sonrió.");
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects,
    actionLexicon: [
      { phrase: "perdió", eventKind: "lost" },
      { phrase: "encontró", eventKind: "found" }
    ]
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: source, entities
  });
  const result = discoverNarrativeActionRelationCandidates({
    snapshot: source, objectDiscovery, sharedSubjectDiscovery
  });
  assert.ok(result.candidates.length >= 1);
  assert.ok(result.candidates.every(item => item.status === "ambiguous"));
});

test("preserves partial discovery status and omission metadata", () => {
  const source = snapshot("Ana perdió la llave y sonrió.");
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: source, entities
  });
  const result = discoverNarrativeActionRelationCandidates({
    snapshot: source,
    objectDiscovery: { ...objectDiscovery, status: "partial", warnings: ["truncado"], omissions: ["resto omitido"] },
    sharedSubjectDiscovery
  });
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.includes("truncado"));
  assert.ok(result.omissions.includes("resto omitido"));
});


test("marks relation discovery partial when maxCandidates omits additional matches", () => {
  const source = snapshot("Ana perdió la llave y sonrió.");
  const baseDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon
  });
  const first = baseDiscovery.candidates[0];
  const second = {
    ...first,
    candidateId: first.candidateId + "-alternate",
    objectId: "alternate-key",
    objectName: "la otra llave"
  };
  const objectDiscovery = {
    ...baseDiscovery,
    candidates: [first, second]
  };
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: source, entities
  });
  const complete = discoverNarrativeActionRelationCandidates({
    snapshot: source, objectDiscovery, sharedSubjectDiscovery
  });
  assert.equal(complete.candidates.length, 2);
  const limited = discoverNarrativeActionRelationCandidates({
    snapshot: source,
    objectDiscovery,
    sharedSubjectDiscovery,
    maxCandidates: 1
  });
  assert.equal(limited.candidates.length, 1);
  assert.equal(limited.status, "partial");
  assert.ok(limited.warnings.some(item => item.includes("maxCandidates")));
  assert.ok(limited.omissions.some(item => item.includes("cantidad exacta no se calculó")));
});
