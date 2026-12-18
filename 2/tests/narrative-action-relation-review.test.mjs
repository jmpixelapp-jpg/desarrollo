import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverNarrativeActionRelationCandidates,
  discoverNarrativeObjectEventMentions,
  discoverSharedSubjectCandidates,
  reviewNarrativeActionRelationCandidates
} from "../dist/index.js";

const snapshot = (text = "Ana perdió la llave antigua y sonrió.") => ({
  projectId: "novel-a", documentId: "chapter-1", revision: 7,
  language: "es", text, sourceFormat: "txt"
});
const entities = [{
  projectId: "novel-a", id: "ana", kind: "character",
  canonicalName: "Ana", aliases: ["Anita"]
}];
const objects = [{
  projectId: "novel-a", id: "key",
  canonicalName: "la llave antigua", aliases: ["la llave"]
}];
const actionLexicon = [{ phrase: "perdió", eventKind: "lost" }];
const contextMarkers = [{ phrase: "no", kind: "negation" }];

function discover(text, entityCatalog = entities) {
  const source = snapshot(text);
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source, objects, actionLexicon, contextMarkers
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: source, entities: entityCatalog
  });
  return discoverNarrativeActionRelationCandidates({
    snapshot: source, objectDiscovery, sharedSubjectDiscovery
  });
}

test("records an explicit acceptance without rewriting the candidate or assigning semantic roles", () => {
  const source = snapshot();
  const discovery = discover(source.text);
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 1);
  const candidate = discovery.candidates[0];
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery,
    decisions: [{ candidateId: candidate.id, outcome: "accept" }]
  });
  assert.equal(result.acceptedCount, 1);
  assert.equal(result.rejectedCount, 0);
  assert.equal(result.pendingCount, 0);
  assert.equal(result.items[0].reviewStatus, "accepted");
  assert.equal(result.items[0].finding.status, "candidate");
  assert.equal(result.items[0].finding.value.status, "review-required");
  assert.deepEqual(result.items[0].finding.value.agentEntityIds, ["ana"]);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.items), true);
});

test("preserves rejected and undecided proposals independently", () => {
  const source = snapshot();
  const discovery = discover(source.text);
  const candidate = discovery.candidates[0];
  const rejected = reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery,
    decisions: [{ candidateId: candidate.id, outcome: "reject" }]
  });
  assert.equal(rejected.rejectedCount, 1);
  assert.equal(rejected.items[0].reviewStatus, "rejected");
  const pending = reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery, decisions: []
  });
  assert.equal(pending.pendingCount, 1);
  assert.equal(pending.ambiguousPendingCount, 0);
  assert.equal(pending.items[0].reviewStatus, "pending");
});

test("does not allow a reviewer to accept an ambiguous upstream relation", () => {
  const source = snapshot("Ana perdió la llave antigua y sonrió.");
  const ambiguousEntities = [
    { ...entities[0], id: "ana-a" },
    { ...entities[0], id: "ana-b" }
  ];
  const discovery = discover(source.text, ambiguousEntities);
  assert.equal(discovery.status, "complete");
  assert.ok(discovery.candidates.length > 0);
  assert.ok(discovery.candidates.every(item => item.status === "ambiguous"));
  assert.throws(() => reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery,
    decisions: [{ candidateId: discovery.candidates[0].id, outcome: "accept" }]
  }), /relación ambigua/u);
  const pending = reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery, decisions: []
  });
  assert.equal(pending.pendingCount, discovery.candidates.length);
  assert.equal(pending.ambiguousPendingCount, discovery.candidates.length);
});

test("rejects stale, duplicate and malformed decision records", () => {
  const source = snapshot();
  const discovery = discover(source.text);
  const candidateId = discovery.candidates[0].id;
  assert.throws(() => reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery,
    decisions: [{ candidateId: "old-revision-candidate", outcome: "accept" }]
  }), /candidateId desconocido/u);
  assert.throws(() => reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery,
    decisions: [
      { candidateId, outcome: "reject" },
      { candidateId, outcome: "reject" }
    ]
  }), /decisiones duplicadas/u);
  assert.throws(() => reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery,
    decisions: [{ candidateId, outcome: "accept", reviewerId: "extra" }]
  }), /solo admite/u);
});

test("rejects partial discoveries and evidence that no longer matches the snapshot", () => {
  const source = snapshot();
  const discovery = discover(source.text);
  assert.throws(() => reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery: { ...discovery, status: "partial" }, decisions: []
  }), /descubrimiento completo/u);
  const altered = {
    ...discovery,
    candidates: discovery.candidates.map(item => ({
      ...item,
      value: {
        ...item.value,
        actionEvidence: { ...item.value.actionEvidence, excerpt: "inventó" }
      }
    }))
  };
  assert.throws(() => reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery: altered, decisions: []
  }), /evidencia|superficie/u);
});

test("validates UTF-16 evidence after a supplementary Unicode character", () => {
  const source = snapshot("😀. Ana perdió la llave antigua y sonrió.");
  const discovery = discover(source.text);
  assert.ok(discovery.candidates.length > 0);
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery, decisions: []
  });
  for (const item of result.items) {
    for (const evidence of item.finding.evidence) {
      assert.equal(source.text.slice(evidence.start, evidence.end), evidence.excerpt);
    }
  }
});


test("validates decomposed action phrases with the project Unicode view", () => {
  const source = snapshot();
  const discovery = discover(source.text);
  const decomposedDiscovery = {
    ...discovery,
    candidates: discovery.candidates.map((item, index) => index === 0 ? ({
      ...item,
      value: { ...item.value, actionPhrase: "perdio\u0301" }
    }) : item)
  };
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery: decomposedDiscovery,
    decisions: []
  });
  assert.equal(result.items[0].finding.value.actionPhrase, "perdio\u0301");
  assert.equal(result.items[0].finding.value.actionEvidence.excerpt, "perdió");
});

test("action relation review has no runtime Unicode normalization calls", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(
    new URL("../src/narrative-action-relation-review.ts", import.meta.url),
    "utf8"
  );
  assert.equal(source.includes(".normalize("), false);
  assert.equal(source.includes(".toLocaleLowerCase("), false);
  assert.ok(source.includes('from "./project-unicode-view.js"'));
});

test("preserves local polarity evidence through review and rejects altered marker spans", () => {
  const source = snapshot("Ana no perdió la llave antigua y sonrió.");
  const discovery = discover(source.text);
  assert.ok(discovery.candidates.length > 0);
  assert.equal(discovery.candidates[0].value.localPolarityHint, "negated");
  const pending = reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery, decisions: []
  });
  assert.equal(pending.items[0].finding.value.localPolarityHint, "negated");
  assert.equal(pending.items[0].finding.value.contextEvidence[0].excerpt, "no");
  const tampered = {
    ...discovery,
    candidates: discovery.candidates.map(item => ({
      ...item,
      value: {
        ...item.value,
        contextEvidence: item.value.contextEvidence.map(marker => ({
          ...marker, excerpt: "sí"
        }))
      }
    }))
  };
  assert.throws(() => reviewNarrativeActionRelationCandidates({
    snapshot: source, discovery: tampered, decisions: []
  }), /no coincide con el texto fuente/u);
});
