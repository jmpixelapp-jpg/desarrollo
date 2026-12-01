import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterMotivationGoalAlignment } from "../dist/index.js";

const text = "Mara quiere hallar la llave. Mara abandona la búsqueda. Mara sigue buscando la llave.";
const snapshot = { projectId:"p", documentId:"d", revision:1, language:"es", sourceFormat:"txt", text };
function ev(part, from=0) {
  const start=text.indexOf(part,from);
  assert.notEqual(start,-1);
  return { projectId:"p",documentId:"d",revision:1,start,end:start+part.length,excerpt:part };
}
const goal = (phase="pursued", overrides={}) => ({
  goalId:"find-key",characterId:"mara",timelineId:"main",phase,expectation:"unknown",
  status:"supported",chronologyOrder:3,evidence:ev("Mara sigue buscando la llave."),...overrides
});
const motivation = (phase="abandoned", overrides={}) => ({
  characterId:"mara",motivationId:"find-key-motivation",status:"supported",phase,
  evidence:ev("Mara abandona la búsqueda."),...overrides
});
function audit(goals=[goal()], motivations=[motivation()], links=[{
  characterId:"mara",goalId:"find-key",motivationId:"find-key-motivation",status:"supported"
}]) {
  return auditCharacterMotivationGoalAlignment({requestId:"alignment",snapshot,goals,motivations,links});
}

test("flags an explicitly linked active goal after its motivation was abandoned", () => {
  const result=audit();
  assert.equal(result.checkedLinks,1);
  assert.equal(result.signals[0].reason,"motivation-abandoned-goal-still-active");
  assert.equal(result.signals[0].evidence.length,2);
});

test("does not compare motivation references occurring after the goal evidence", () => {
  const later=motivation("abandoned",{evidence:ev("Mara abandona la búsqueda.",0)});
  const earlierGoal=goal("pursued",{evidence:ev("Mara quiere hallar la llave.")});
  const result=audit([earlierGoal],[later]);
  assert.equal(result.checkedLinks,0);
  assert.deepEqual(result.signals,[]);
});

test("flags fulfilled motivation with a still-active explicitly linked goal", () => {
  const result=audit([goal("challenged")],[motivation("fulfilled")]);
  assert.equal(result.signals[0].reason,"motivation-fulfilled-goal-still-active");
});

test("does not join goals and motivations without an explicit link", () => {
  const result=audit([goal()],[motivation()],[]);
  assert.equal(result.checkedLinks,0);
  assert.deepEqual(result.signals,[]);
});

test("reports unresolved and cross-character links without guessing identity", () => {
  const missing=audit([goal()],[],[{
    characterId:"mara",goalId:"find-key",motivationId:"missing",status:"supported"
  }]);
  assert.equal(missing.signals[0].reason,"motivation-goal-link-unresolved");
  const mismatch=audit([goal("pursued",{characterId:"leo"})],[motivation()]);
  assert.equal(mismatch.signals[0].reason,"motivation-goal-character-mismatch");
});

test("excludes ambiguous links and preserves deterministic frozen output", () => {
  const result=audit([goal()],[motivation()],[{
    characterId:"mara",goalId:"find-key",motivationId:"find-key-motivation",status:"ambiguous"
  }]);
  assert.equal(result.excludedAmbiguousLinks,1);
  assert.equal(result.checkedLinks,0);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.signals));
  assert.deepEqual(audit(),audit());
});

test("rejects invalid evidence and duplicate explicit links", () => {
  assert.throws(()=>audit([goal("pursued",{evidence:{...ev("Mara sigue buscando la llave."),revision:9}})],[motivation()]),/snapshot/u);
  const link={characterId:"mara",goalId:"find-key",motivationId:"find-key-motivation",status:"supported"};
  assert.throws(()=>audit([goal()],[motivation()],[link,link]),/duplicado/u);
});


test("rejects unsupported goal or motivation phases and invalid statuses", () => {
  assert.throws(()=>audit([goal("not-a-phase")],[motivation()]),/phase no admitida/u);
  assert.throws(()=>audit([goal("pursued",{status:"pending"})],[motivation()]),/status no admitido/u);
  assert.throws(()=>audit([goal()],[motivation("not-a-phase")]),/phase no admitida/u);
  assert.throws(()=>audit([goal()],[motivation("abandoned",{status:"pending"})]),/status no admitido/u);
});
