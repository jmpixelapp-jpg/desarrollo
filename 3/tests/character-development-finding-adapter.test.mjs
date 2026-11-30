import test from "node:test";
import assert from "node:assert/strict";
import { adaptCharacterDevelopmentReportToEditorialFindings } from "../dist/index.js";

const text = "Ana teme perder su libertad. Ana acepta su destino.";
const snapshot = { projectId:"p", documentId:"d", revision:3, language:"es", sourceFormat:"txt", text };
const evidence = excerpt => {
  const start = text.indexOf(excerpt);
  return { projectId:"p", documentId:"d", revision:3, start, end:start+excerpt.length, excerpt };
};
const transition = (reason="character-aspect-changed") => ({
  characterId:"ana", aspectId:"freedom-fear", aspectKind:"fear", timelineId:"main",
  previousEventId:"e1", currentEventId:"e2",
  previousEventKind:"introduced", currentEventKind:"changed", reason,
  previousEvidence:evidence("Ana teme perder su libertad."),
  currentEvidence:evidence("Ana acepta su destino.")
});
const adapt = transitions => adaptCharacterDevelopmentReportToEditorialFindings({
  auditId:"development-audit", snapshot, report:{transitionsForReview:transitions,limitations:["Fuente de desarrollo anotada previamente."]}
});

test("converts a character aspect change with both exact evidences",()=>{
  const r=adapt([transition()]);
  assert.equal(r.convertedTransitionCount,1);
  assert.equal(r.findings[0].status,"candidate");
  assert.equal(r.findings[0].value.reviewState,"unreviewed");
  assert.deepEqual(r.findings[0].evidence.map(x=>x.excerpt),[
    "Ana teme perder su libertad.","Ana acepta su destino."
  ]);
});
test("maps every supported development transition reason",()=>{
  const reasons=[
    "character-aspect-kind-changed","character-aspect-challenged","character-aspect-changed",
    "character-aspect-reversed","character-aspect-abandoned","character-aspect-embraced",
    "character-aspect-resolved","character-development-unclassified"
  ];
  for(const reason of reasons){
    const f=adapt([transition(reason)]).findings[0];
    assert.equal(f.value.category,"character-continuity");
    assert.equal(f.status,"candidate");
  }
});
test("uses conservative severities for intentional development events",()=>{
  assert.equal(adapt([transition("character-aspect-abandoned")]).findings[0].value.severity,"info");
  assert.equal(adapt([transition("character-aspect-embraced")]).findings[0].value.severity,"info");
  assert.equal(adapt([transition("character-development-unclassified")]).findings[0].value.severity,"minor");
});
test("skips unknown reasons and transitions with missing evidence",()=>{
  const r=adapt([{...transition(),reason:"unexpected"},{...transition(),currentEvidence:null}]);
  assert.equal(r.convertedTransitionCount,0);
  assert.equal(r.skippedTransitionCount,2);
});
test("rejects evidence from another document revision",()=>{
  const t=transition();
  t.previousEvidence={...t.previousEvidence,revision:99};
  assert.throws(()=>adapt([t]),/otra revisión/u);
});
test("rejects evidence whose excerpt differs from the snapshot",()=>{
  const t=transition();
  t.currentEvidence={...t.currentEvidence,excerpt:"texto modificado"};
  assert.throws(()=>adapt([t]),/no coincide/u);
});
test("preserves character, aspect, timeline and event provenance",()=>{
  const f=adapt([transition()]).findings[0];
  assert.match(f.value.impact,/ana/u);
  assert.match(f.value.impact,/freedom-fear/u);
  assert.match(f.value.impact,/main/u);
  assert.match(f.value.impact,/e1 → e2/u);
  assert.match(f.value.recurrenceKey,/character-development/u);
});
test("validates audit identity and report shape",()=>{
  assert.throws(()=>adaptCharacterDevelopmentReportToEditorialFindings({
    auditId:" ",snapshot,report:{transitionsForReview:[]}
  }),/auditId/u);
  assert.throws(()=>adaptCharacterDevelopmentReportToEditorialFindings({
    auditId:"a",snapshot,report:{}
  }),/transitionsForReview/u);
});
test("returns deterministic immutable output without mutating input",()=>{
  const rows=[transition()];
  const before=structuredClone(rows);
  const r=adapt(rows);
  assert.deepEqual(rows,before);
  assert.deepEqual(r,adapt(rows));
  assert.ok(Object.isFrozen(r));
  assert.ok(Object.isFrozen(r.findings));
  assert.ok(Object.isFrozen(r.findings[0]));
});
test("never promotes a character development signal automatically",()=>{
  const f=adapt([transition("character-aspect-reversed")]).findings[0];
  assert.equal(f.status,"candidate");
  assert.equal(f.value.reviewState,"unreviewed");
});

test("preserves source audit limitations and marks skipped input as partial", () => {
  const complete = adapt([]);
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.some(value => /Fuente|anotada|previamente|conjunto|conocidas|registradas/u.test(value)));
  const partial = adapt([{ ...transition(), reason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.includes(complete.limitations[complete.limitations.length - 1]));
});
