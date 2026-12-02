import test from "node:test";
import assert from "node:assert/strict";
import { bridgeNarrativeEventsAndConsequences } from "../dist/index.js";

const text = "ALICE ARRIVES       later BOB LEAVES CAUSED";
function evidence(start, excerpt) { return { projectId: "p", documentId: "d1", revision: 1, start, end: start + excerpt.length, excerpt }; }
function fixture() {
  const first = evidence(0, "ALICE ARRIVES");
  const second = evidence(20, "later BOB LEAVES");
  const snapshot = { projectId: "p", documentId: "d1", revision: 1, language: "en", text, sourceFormat: "txt" };
  const eventGraph = { version: "0.2.0", projectId: "p", eventCount: 2, temporalRelationCount: 0,
    ambiguousTemporalRelationCount: 0, unresolvedTemporalRelationCount: 0, entityCooccurrenceCount: 0,
    ambiguousEntityCooccurrenceCount: 0, events: [
      { eventId: "ne-1", evidence: first, participants: [], incomingTemporalRelations: [], outgoingTemporalRelations: [], temporalStatus: "no-temporal-link" },
      { eventId: "ne-2", evidence: second, participants: [], incomingTemporalRelations: [], outgoingTemporalRelations: [], temporalStatus: "no-temporal-link" }
    ], limitations: [] };
  return { eventGraph,
    causality: { requestId: "causal-1", snapshot, coverage: "partial", events: [
      { eventId: "ne-1", timelineId: "t1", status: "supported", chronologyOrder: 1, causeAssessment: "unknown", evidence: first },
      { eventId: "ne-2", timelineId: "t1", status: "supported", chronologyOrder: 2, causeAssessment: "causal-link-identified", evidence: second }
    ], links: [{ linkId: "c1", causeEventId: "ne-1", effectEventId: "ne-2", relation: "causes", status: "supported", evidence: evidence(37, "CAUSED") }] },
    consequences: { requestId: "impact-1", snapshot, impacts: [{ impactId: "i1", consequenceId: "consequence-1",
      sourceEventId: "ne-2", sourceCharacterId: "alice", targetCharacterId: "bob", timelineId: "t1",
      impactKind: "harms", relation: "direct", parentImpactIds: [], chronologyOrder: 2, status: "supported",
      evidence: evidence(26, "BOB") }] }
  };
}
test("joins explicitly audited causal links and character impacts to matching event IDs", () => {
  const report = bridgeNarrativeEventsAndConsequences(fixture());
  const effect = report.events.find(event => event.eventId === "ne-2");
  assert.equal(report.supportedCausalEdgeCount, 1);
  assert.equal(effect.causalEdgesAsEffect[0].causeEventId, "ne-1");
  assert.equal(effect.characterImpacts[0].targetCharacterId, "bob");
  assert.equal(report.eventGraphVersion, "0.2.0");
  assert.equal(report.characterImpactCount, 1);
  assert.equal(report.causalityAudit.causalLinkCount, 1);
});
test("keeps correlation separate from causal edges", () => {
  const data = fixture();
  data.causality.links[0] = { ...data.causality.links[0], relation: "correlates-with" };
  const report = bridgeNarrativeEventsAndConsequences(data);
  assert.equal(report.supportedCausalEdgeCount, 0);
  assert.equal(report.correlationEdgeCount, 1);
});
test("preserves ambiguous causal and character-impact annotations", () => {
  const data = fixture();
  data.causality.links[0] = { ...data.causality.links[0], status: "ambiguous" };
  data.consequences.impacts[0] = { ...data.consequences.impacts[0], status: "ambiguous" };
  const report = bridgeNarrativeEventsAndConsequences(data);
  assert.equal(report.ambiguousCausalEdgeCount, 1);
  assert.equal(report.ambiguousCharacterImpactCount, 1);
  assert.equal(report.events.find(event => event.eventId === "ne-2").characterImpacts[0].status, "ambiguous");
});
test("rejects event IDs whose evidence differs from the graph and mismatched snapshots", () => {
  const data = fixture();
  data.causality.events[0] = { ...data.causality.events[0], evidence: evidence(0, "ALICE") };
  assert.throws(() => bridgeNarrativeEventsAndConsequences(data), /evidencia exacta/u);
  const mismatch = fixture();
  mismatch.consequences.snapshot = { ...mismatch.consequences.snapshot, revision: 2 };
  assert.throws(() => bridgeNarrativeEventsAndConsequences(mismatch), /mismo snapshot exacto/u);
});
test("rejects obsolete event graph contract",()=>{const data=fixture();data.eventGraph.version="0.1.0";assert.throws(()=>bridgeNarrativeEventsAndConsequences(data),/grafo, auditoría causal y auditoría de impactos/u);});
test("preserves participant provenance through consequence integration",()=>{const data=fixture();data.eventGraph.events[1].participants=[{entityId:"bob",entityKind:"character",cooccurrenceStatus:"candidate",mentionEvidence:evidence(26,"BOB"),annotationOrigin:"synthetic-test",semanticRole:"not-assessed"}];const report=bridgeNarrativeEventsAndConsequences(data);const participant=report.events.find(e=>e.eventId==="ne-2").participants[0];assert.equal(participant.entityId,"bob");assert.equal(participant.annotationOrigin,"synthetic-test");});
