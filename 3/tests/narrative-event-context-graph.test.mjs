import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeEventContextGraph } from "../dist/index.js";

function evidence(documentId, excerpt, start) {
  return { projectId: "p", documentId, revision: 1, start, end: start + excerpt.length, excerpt };
}
function fixture() {
  const first = evidence("d1", "ALICE ARRIVES", 0);
  const second = evidence("d1", "later BOB LEAVES", 20);
  const relation = { id: "tr1", referenceEventId: "ne-1", referenceEventCandidateIds: ["ne-1"],
    referenceSelectionStatus: "unique", currentEventId: "ne-2", relation: "after", status: "candidate",
    cue: { id: "cue1", kind: "temporal", value: "later", sentenceIndex: 1, evidence: evidence("d1", "later", 20) },
    referenceEventEvidence: first, currentEventEvidence: second };
  return { projectId: "p",
    temporal: { relations: [relation], eventsWithTemporalCue: 1, unresolvedCueCount: 0, ambiguousRelationCount: 0, limitations: [] },
    entityLinks: { version: "0.3.0", links: [
      { eventId: "ne-1", eventEvidence: first, entityId: "alice", entityKind: "character",
        mentionEvidence: evidence("d1", "ALICE", 0), annotationOrigin: "human-authored", status: "candidate", relation: "co-occurs-in-sentence",
        linkBasis: "same-sentence-cooccurrence", semanticRole: "not-assessed" },
      { eventId: "ne-2", eventEvidence: second, entityId: "bob", entityKind: "character",
        mentionEvidence: evidence("d1", "BOB", 26), annotationOrigin: "synthetic-test", status: "ambiguous", relation: "co-occurs-in-sentence",
        linkBasis: "same-sentence-cooccurrence", semanticRole: "not-assessed" }
    ], linkedEventCount: 2, unlinkedEventCount: 0, ambiguousLinkCount: 1, identityKindConflictEntityIds: [],
      overlappingIdentityConflictCount: 0, limitations: [] }
  };
}
test("builds event nodes with temporal direction and entity co-occurrence", () => {
  const report = buildNarrativeEventContextGraph(fixture());
  assert.equal(report.eventCount, 2);
  const first = report.events.find(event => event.eventId === "ne-1");
  const second = report.events.find(event => event.eventId === "ne-2");
  assert.equal(first.outgoingTemporalRelations[0].relation, "after");
  assert.equal(second.incomingTemporalRelations[0].referenceEventId, "ne-1");
  assert.equal(first.participants[0].entityId, "alice");
  assert.equal(second.participants[0].cooccurrenceStatus, "ambiguous");
  assert.equal(second.participants[0].semanticRole, "not-assessed");
  assert.equal(report.ambiguousEntityCooccurrenceCount, 1);
  assert.equal(report.syntheticEntityCooccurrenceCount, 1);
  assert.equal(report.humanAuthoredEntityCooccurrenceCount, 1);
  assert.equal(first.participants[0].annotationOrigin, "human-authored");
  assert.equal(second.participants[0].annotationOrigin, "synthetic-test");
});
test("keeps ambiguous temporal references from becoming a confirmed sequence", () => {
  const data = fixture();
  data.temporal.relations[0] = { ...data.temporal.relations[0], status: "ambiguous",
    referenceSelectionStatus: "ambiguous", referenceEventCandidateIds: ["ne-1", "ne-0"] };
  const report = buildNarrativeEventContextGraph(data);
  assert.equal(report.ambiguousTemporalRelationCount, 1);
  assert.equal(report.events.find(event => event.eventId === "ne-2").temporalStatus, "ambiguous-only");
  assert.deepEqual(report.events.find(event => event.eventId === "ne-2").incomingTemporalRelations[0].referenceEventCandidateIds, ["ne-1", "ne-0"]);
});
test("rejects cross-snapshot edges and mention evidence outside the event sentence", () => {
  const cross = fixture();
  cross.temporal.relations[0] = { ...cross.temporal.relations[0],
    currentEventEvidence: { ...cross.temporal.relations[0].currentEventEvidence, documentId: "d2" } };
  assert.throws(() => buildNarrativeEventContextGraph(cross), /mismo snapshot/u);
  const outside = fixture();
  outside.entityLinks.links[0] = { ...outside.entityLinks.links[0],
    mentionEvidence: evidence("d1", "ALICE", 40) };
  assert.throws(() => buildNarrativeEventContextGraph(outside), /no está contenida/u);
});
test("rejects attempts to assign semantic roles to co-occurrence links", () => {
  const data = fixture();
  data.entityLinks.links[0] = { ...data.entityLinks.links[0], semanticRole: "agent" };
  assert.throws(() => buildNarrativeEventContextGraph(data), /rol semántico/u);
});
test("rejects event-entity links without provenance",()=>{const data=fixture();delete data.entityLinks.links[0].annotationOrigin;assert.throws(()=>buildNarrativeEventContextGraph(data),/informes temporal y de entidades válidos|procedencia/u);});
test("rejects the obsolete event-entity report contract",()=>{const data=fixture();data.entityLinks.version="0.2.0";assert.throws(()=>buildNarrativeEventContextGraph(data),/informes temporal y de entidades válidos/u);});
