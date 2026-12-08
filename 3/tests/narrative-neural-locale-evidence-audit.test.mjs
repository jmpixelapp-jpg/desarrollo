import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeLocaleEvidence } from "../dist/narrative-neural-locale-evidence-audit.js";

const targets = Array.from({length:97},(_,i)=>({language:"l"+Math.floor(i/4),variant:"v"+i}));
const tasks = ["character","memory","event","dialogue","reference","temporal","causal","coherence"];
function completeRows(){
  const rows=[];
  for(const target of targets)for(const task of tasks)for(const label of ["signal-present","signal-absent"])for(let work=0;work<2;work++){
    rows.push({...target,task,label,provenance:{workId:target.variant+"-"+task+"-"+label+"-"+work}});
  }
  return rows;
}
test("requires every target locale, task and class to have independent-work evidence in all splits",()=>{
  const rows=completeRows();
  const report=auditNarrativeLocaleEvidence({train:rows,calibration:rows,test:rows},targets,tasks);
  assert.equal(report.expectedLocaleVariants,97);
  assert.equal(report.complete,true);
  for(const split of ["train","calibration","test"]){
    assert.equal(report.bySplit[split].observedLocaleVariants,97);
    assert.equal(report.bySplit[split].supportedTaskLocalePairs,97*8);
    assert.equal(report.bySplit[split].complete,true);
  }
});
test("fails closed for a missing target variant",()=>{
  const rows=completeRows().filter(row=>row.variant!=="v96");
  const report=auditNarrativeLocaleEvidence({train:rows,calibration:rows,test:rows},targets,tasks);
  assert.equal(report.complete,false);
  assert.ok(report.bySplit.train.failures.some(x=>x.startsWith("l24/v96: locale absent")));
});
test("does not count repeated fragments from one work as independent support",()=>{
  const rows=completeRows().filter(row=>!(row.variant==="v0"&&row.task==="memory"&&row.label==="signal-present"&&row.provenance.workId.endsWith("-1")));
  const report=auditNarrativeLocaleEvidence({train:rows,calibration:rows,test:rows},targets,tasks);
  assert.equal(report.complete,false);
  assert.ok(report.bySplit.test.failures.some(x=>x.startsWith("l0/v0/memory/signal-present: 1 examples across 1 works")));
});
