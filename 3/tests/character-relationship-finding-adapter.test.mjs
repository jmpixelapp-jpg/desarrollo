import test from "node:test";
import assert from "node:assert/strict";
import { adaptCharacterRelationshipReportToEditorialFindings } from "../dist/index.js";
const text = "Ana confía en Bruno. Ana desconfía de Bruno.";
const snapshot = { projectId:"p", documentId:"d", revision:2, language:"es", sourceFormat:"txt", text };
const ev = (excerpt,start) => ({projectId:"p",documentId:"d",revision:2,start,end:start+excerpt.length,excerpt});
const transition = (reason="relationship-kind-changed") => ({
 relationshipId:"ana-bruno",observerCharacterId:"ana",otherCharacterId:"bruno",timelineId:"main",
 previousKind:"friendship",currentKind:"enmity",previousEventKind:"established",currentEventKind:"weakened",
 previousEventId:"e1",currentEventId:"e2",reason,
 previousEvidence:ev("Ana confía en Bruno.",0),currentEvidence:ev("Ana desconfía de Bruno.",21)
});
const adapt = transitions => adaptCharacterRelationshipReportToEditorialFindings({auditId:"relationship-audit",snapshot,report:{transitionsForReview:transitions,limitations:["Fuente de relaciones anotada previamente."]}});
test("converts category changes with both exact evidences",()=>{const r=adapt([transition()]);assert.equal(r.findings[0].status,"candidate");assert.equal(r.findings[0].value.reviewState,"unreviewed");assert.equal(r.findings[0].evidence.length,2);});
test("maps betrayal, reconciliation, severance and redefinition conservatively",()=>{for(const reason of ["relationship-betrayal","relationship-reconciliation","relationship-severed","relationship-redefined"]){const f=adapt([transition(reason)]).findings[0];assert.equal(f.status,"candidate");assert.equal(f.value.category,"relationship-continuity");}});
test("maps unclassified transitions as minor",()=>assert.equal(adapt([transition("relationship-unclassified")]).findings[0].value.severity,"minor"));
test("skips unknown reasons and missing evidence",()=>{const r=adapt([{...transition(),reason:"unexpected"},{...transition(),previousEvidence:null}]);assert.equal(r.skippedTransitionCount,2);assert.equal(r.findings.length,0);});
test("rejects evidence from another revision",()=>{const t=transition();t.previousEvidence={...t.previousEvidence,revision:99};assert.throws(()=>adapt([t]),/otra revisión/u);});
test("rejects evidence whose excerpt differs from the snapshot",()=>{const t=transition();t.currentEvidence={...t.currentEvidence,excerpt:"texto alterado"};assert.throws(()=>adapt([t]),/no coincide/u);});
test("preserves relationship and event provenance",()=>{const f=adapt([transition()]).findings[0];assert.match(f.value.impact,/ana-bruno/u);assert.match(f.value.impact,/e1 → e2/u);});
test("validates audit identity and report shape",()=>{assert.throws(()=>adaptCharacterRelationshipReportToEditorialFindings({auditId:" ",snapshot,report:{transitionsForReview:[]}}),/auditId/u);assert.throws(()=>adaptCharacterRelationshipReportToEditorialFindings({auditId:"a",snapshot,report:{}}),/transitionsForReview/u);});
test("is deterministic, immutable and does not mutate inputs",()=>{const rows=[transition()];const before=structuredClone(rows);const r=adapt(rows);assert.deepEqual(rows,before);assert.deepEqual(r,adapt(rows));assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.findings));});
test("never promotes findings automatically",()=>{const f=adapt([transition()]).findings[0];assert.equal(f.status,"candidate");assert.equal(f.value.reviewState,"unreviewed");});

test("preserves source audit limitations and marks skipped input as partial", () => {
  const complete = adapt([]);
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.length >= 4);
  const partial = adapt([{ ...transition(), reason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.length >= 4);
});


test("maps reciprocal perspective divergence as informational candidate", () => {
  const result = adapt([transition("relationship-perspective-divergence")]);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.severity, "info");
  assert.match(result.findings[0].value.impact, /ana-bruno/u);
});
