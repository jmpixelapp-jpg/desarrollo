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


test("matches composed evidence to a decomposed action lexicon key using the project Unicode view", () => {
  const source = snapshot("Ana perdió la llave y sonrió.");
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: source, entities
  });
  const decomposedActionDiscovery = {
    ...objectDiscovery,
    candidates: objectDiscovery.candidates.map(candidate => ({
      ...candidate,
      actionPhrase: "perdio\u0301"
    }))
  };
  const result = discoverNarrativeActionRelationCandidates({
    snapshot: source,
    objectDiscovery: decomposedActionDiscovery,
    sharedSubjectDiscovery
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].value.actionPhrase, "perdio\u0301");
  assert.equal(
    source.text.slice(result.candidates[0].value.actionEvidence.start, result.candidates[0].value.actionEvidence.end),
    "perdió"
  );
});

test("action relation matching does not invoke runtime normalization or locale case conversion", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(
    new URL("../src/narrative-action-relation-candidates.ts", import.meta.url),
    "utf8"
  );
  assert.equal(source.includes(".normalize("), false);
  assert.equal(source.includes(".toLocaleLowerCase("), false);
  assert.ok(source.includes('from "./project-unicode-view.js"'));
});

test("propagates local negation cue and exact marker span into the linked relation candidate", () => {
  const source = snapshot("Ana no perdió la llave y sonrió.");
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon,
    contextMarkers: [{ phrase: "no", kind: "negation" }]
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: source, entities
  });
  const result = discoverNarrativeActionRelationCandidates({
    snapshot: source, objectDiscovery, sharedSubjectDiscovery
  });
  assert.equal(result.candidates.length, 1);
  const value = result.candidates[0].value;
  assert.equal(value.localPolarityHint, "negated");
  assert.deepEqual(value.contextFlags, ["negation"]);
  assert.equal(value.contextEvidence[0].excerpt, "no");
  assert.equal(source.text.slice(value.contextEvidence[0].start, value.contextEvidence[0].end), "no");
  assert.equal(result.candidates[0].status, "ambiguous");
});


test("indexes shared predicates by Unicode lookup key while preserving all exact-span matches", () => {
  const source = snapshot("Ana perdió la llave y sonrió.");
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon
  });
  const shared = discoverSharedSubjectCandidates({ snapshot: source, entities });
  const finding = shared.findings[0];
  const predicate = finding.value.predicateEvidence[0];
  const duplicatedFinding = {
    ...finding,
    id: finding.id + ":duplicate",
    value: {
      ...finding.value,
      predicateEvidence: [{ ...predicate }]
    }
  };
  const result = discoverNarrativeActionRelationCandidates({
    snapshot: source,
    objectDiscovery,
    sharedSubjectDiscovery: { ...shared, findings: [finding, duplicatedFinding] }
  });
  assert.equal(result.candidates.length, 2);
  assert.deepEqual(
    result.candidates.map(item => item.value.actionEvidence.excerpt),
    ["perdió", "perdió"]
  );
});
