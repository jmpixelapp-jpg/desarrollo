import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeCharacterContextDossiers } from "../dist/index.js";

function evidence(documentId, excerpt, start = 0) {
  return { projectId: "p", documentId, revision: 1, start, end: start + excerpt.length, excerpt };
}
function inputs() {
  const roleEvidence = evidence("d1", "ALICE", 0);
  const sourceEvidence = evidence("d1", "ALICE", 0);
  const targetEvidence = evidence("d1", "BOB", 6);
  const relationEvidence = evidence("d1", "TRUSTS", 10);
  return {
    projectId: "p",
    roles: { version: "0.1.0", projectId: "p", snapshotCount: 1, receivedClaimCount: 1, transitionCount: 0,
      timelines: [{ entityId: "alice", occurrences: [{ claim: { claimId: "r1", entityId: "alice", roleId: "captain", roleLabel: "CAPTAIN", status: "supported", evidence: roleEvidence }, documentOrder: 0 }],
        transitions: [], ambiguousOccurrenceCount: 0, status: "role-history-candidate" }], limitations: [] },
    relations: { version: "0.1.0", projectId: "p", snapshotCount: 1, receivedClaimCount: 1, transitionCount: 0,
      timelines: [{ sourceEntityId: "alice", targetEntityId: "bob", occurrences: [{ claim: { claimId: "rel1", sourceEntityId: "alice", targetEntityId: "bob", relationId: "trust", relationLabel: "TRUSTS", status: "supported", sourceEvidence, targetEvidence, relationEvidence }, documentOrder: 0 }],
        transitions: [], ambiguousOccurrenceCount: 0, status: "relationship-history-candidate" }], limitations: [] },
    eventLinks: { version: "0.2.0", links: [{ eventId: "event-1", eventEvidence: evidence("d1", "ALICE BOB", 0),
      entityId: "alice", entityKind: "character", mentionEvidence: sourceEvidence, status: "candidate",
      relation: "co-occurs-in-sentence", linkBasis: "same-sentence-cooccurrence", semanticRole: "not-assessed" }],
      linkedEventCount: 1, unlinkedEventCount: 0, ambiguousLinkCount: 0, identityKindConflictEntityIds: [], overlappingIdentityConflictCount: 0, limitations: [] }
  };
}
test("builds a dossier that integrates roles, directed relations and event co-occurrence", () => {
  const report = buildNarrativeCharacterContextDossiers(inputs());
  assert.equal(report.characterCount, 2);
  const alice = report.dossiers.find(item => item.entityId === "alice");
  const bob = report.dossiers.find(item => item.entityId === "bob");
  assert.equal(alice.roleEvidenceStatus, "available");
  assert.equal(alice.roleTimeline.occurrences[0].claim.roleId, "captain");
  assert.equal(alice.relations[0].direction, "outgoing");
  assert.equal(alice.relations[0].otherEntityId, "bob");
  assert.equal(bob.relations[0].direction, "incoming");
  assert.equal(alice.events[0].semanticRole, "not-assessed");
  assert.equal(alice.evidenceFamilyCount, 3);
  assert.equal(bob.roleEvidenceStatus, "not-provided");
});
test("preserves ambiguous event links and never promotes co-occurrence to a semantic role", () => {
  const data = inputs();
  data.eventLinks.links[0] = { ...data.eventLinks.links[0], status: "ambiguous" };
  const report = buildNarrativeCharacterContextDossiers(data);
  assert.equal(report.ambiguousEventLinkCount, 1);
  assert.equal(report.dossiers.find(item => item.entityId === "alice").events[0].cooccurrenceStatus, "ambiguous");
  assert.equal(report.dossiers.find(item => item.entityId === "alice").events[0].semanticRole, "not-assessed");
});
test("rejects reports from different projects and invalid event evidence", () => {
  const data = inputs();
  data.relations.projectId = "other";
  assert.throws(() => buildNarrativeCharacterContextDossiers(data), /mismo proyecto/u);
  const mismatch = inputs();
  mismatch.eventLinks.links[0].eventEvidence = { ...mismatch.eventLinks.links[0].eventEvidence, projectId: "other" };
  assert.throws(() => buildNarrativeCharacterContextDossiers(mismatch), /evidencia válida/u);
});
test("rejects unsupported semantic event-link labels", () => {
  const data = inputs();
  data.eventLinks.links[0].semanticRole = "agent";
  assert.throws(() => buildNarrativeCharacterContextDossiers(data), /rol semántico/u);
});