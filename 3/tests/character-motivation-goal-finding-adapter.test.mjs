import test from "node:test";
import assert from "node:assert/strict";
import { adaptCharacterMotivationGoalAlignmentReportToEditorialFindings } from "../dist/index.js";

const text = "Mara abandonó la búsqueda. Mara sigue buscando la llave.";
const snapshot = { projectId:"p", documentId:"d", revision:1, language:"es", sourceFormat:"txt", text };
function evidence(excerpt) {
  const start=text.indexOf(excerpt);
  assert.notEqual(start,-1);
  return { projectId:"p", documentId:"d", revision:1, start, end:start+excerpt.length, excerpt };
}
function signal(reason, extra={}) {
  return {
    reason, characterId:"mara", goalId:"find-key", motivationId:"find-key-motivation",
    evidence:[evidence("Mara abandonó la búsqueda."),evidence("Mara sigue buscando la llave.")],
    ...extra
  };
}
function report(signals) {
  return { checkedLinks:1, excludedAmbiguousLinks:0, signals, limitations:["Enlace explícito de origen."] };
}
function convert(signals) {
  return adaptCharacterMotivationGoalAlignmentReportToEditorialFindings({
    auditId:"motivation-goal", snapshot, report:report(signals)
  });
}

test("converts all four motivation-goal alignment signals", () => {
  const reasons=[
    "motivation-abandoned-goal-still-active",
    "motivation-fulfilled-goal-still-active",
    "motivation-goal-link-unresolved",
    "motivation-goal-character-mismatch"
  ];
  const result=convert(reasons.map(reason=>signal(reason)));
  assert.equal(result.convertedSignalCount,4);
  assert.equal(result.skippedSignalCount,0);
  assert.ok(result.findings.every(f=>f.status==="candidate" && f.value.reviewState==="unreviewed"));
});

test("preserves identifiers and exact source evidence", () => {
  const finding=convert([signal("motivation-abandoned-goal-still-active")]).findings[0];
  assert.match(finding.value.impact,/mara/u);
  assert.match(finding.value.impact,/find-key/u);
  assert.match(finding.value.impact,/find-key-motivation/u);
  assert.deepEqual(finding.evidence.map(e=>e.excerpt),[
    "Mara abandonó la búsqueda.","Mara sigue buscando la llave."
  ]);
});

test("keeps alignment discrepancies informational and unresolved links minor", () => {
  const result=convert([
    signal("motivation-abandoned-goal-still-active"),
    signal("motivation-fulfilled-goal-still-active"),
    signal("motivation-goal-link-unresolved"),
    signal("motivation-goal-character-mismatch")
  ]);
  assert.deepEqual(result.findings.map(f=>f.value.severity),["info","info","minor","info"]);
});

test("skips unknown reasons and evidence that does not match the snapshot", () => {
  const result=convert([
    signal("unknown-reason"),
    signal("motivation-abandoned-goal-still-active",{evidence:[{...evidence("Mara abandonó la búsqueda."),revision:2}]})
  ]);
  assert.equal(result.status,"partial");
  assert.equal(result.convertedSignalCount,0);
  assert.equal(result.skippedSignalCount,2);
});

test("rejects malformed reports, oversized lists and invalid audit IDs", () => {
  assert.throws(()=>adaptCharacterMotivationGoalAlignmentReportToEditorialFindings({
    auditId:"",snapshot,report:report([])
  }),/auditId/u);
  assert.throws(()=>adaptCharacterMotivationGoalAlignmentReportToEditorialFindings({
    auditId:"x".repeat(161),snapshot,report:report([])
  }),/auditId/u);
  assert.throws(()=>adaptCharacterMotivationGoalAlignmentReportToEditorialFindings({
    auditId:"ok",snapshot,report:{...report([]),signals:Array(10_001).fill(null)}
  }),/10.000/u);
  assert.throws(()=>adaptCharacterMotivationGoalAlignmentReportToEditorialFindings({
    auditId:"ok",snapshot,report:{...report([]),limitations:[42]}
  }),/limitations/u);
});

test("returns frozen deterministic output", () => {
  const first=convert([signal("motivation-fulfilled-goal-still-active")]);
  const second=convert([signal("motivation-fulfilled-goal-still-active")]);
  assert.deepEqual(first,second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
});
