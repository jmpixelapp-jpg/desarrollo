import test from "node:test";
import assert from "node:assert/strict";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { trainNarrativeRelationsFromPrivatePackage } from "../scripts/train-narrative-neural-relations.mjs";

function pair(id, task, label, workId, split) {
  const purpose = split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
  const relation = label === "cause" ? ["La lluvia empezó.", "El camino se mojó."] :
    label === "prevent" ? ["El muro detuvo el agua.", "El pueblo quedó seco."] :
    label === "before" ? ["Mara salió.", "Después Mara llegó."] :
    label === "after" ? ["El puerto cerró.", "Más tarde el barco partió."] :
    label === "supports" ? ["La carta confirma la promesa.", "Mara cumple la promesa."] :
    ["La carta niega el viaje.", "Mara recuerda el viaje."];
  return {
    id, task, sourceEventText:relation[0], targetEventText:relation[1], relationLabel:label,
    language:"es",variant:"es",
    provenance:{origin:"project-original",sourceId:"project-authored-pair-fixture",
      workId,release:"1",licenseId:"project-owned-original",rightsVerified:true,purpose,split}
  };
}
function packageRows() {
  const rows=[];
  const tasks=[["causal","cause","prevent"],["temporal","before","after"],["coherence","supports","contradicts"]];
  for(const [task,left,right] of tasks) {
    for(let index=0;index<6;index+=1) {
      rows.push(pair(task+"-train-"+index,task,index%2?right:left,"train-"+task+"-"+index,"train"));
    }
    for(let index=0;index<2;index+=1) {
      rows.push(pair(task+"-cal-left-"+index,task,left,"cal-"+task+"-left-"+index,"calibration"));
      rows.push(pair(task+"-cal-right-"+index,task,right,"cal-"+task+"-right-"+index,"calibration"));
      rows.push(pair(task+"-test-left-"+index,task,left,"test-"+task+"-left-"+index,"test"));
      rows.push(pair(task+"-test-right-"+index,task,right,"test-"+task+"-right-"+index,"test"));
    }
  }
  return rows;
}
test("trains and evaluates from a private Area 2 package without publishing raw text",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"comprension30-relation-private-"));
  const input=path.join(root,"pairs.jsonl");
  const output=path.join(root,"artifacts");
  const repoRoot=path.resolve(process.cwd(),"..");
  try {
    await writeFile(input,packageRows().map(row=>JSON.stringify(row)).join("\n")+"\n",{mode:0o600});
    await chmod(input,0o600);
    const result=await trainNarrativeRelationsFromPrivatePackage({
      inputPath:input,outputDirectory:output,root:repoRoot,
      config:{featureSize:24,hiddenSize:16,epochs:2,seed:812}
    });
    assert.match(result.status,/trained-quality-gate-(passed|failed)/u);
    assert.equal(result.report.examples,42);
    assert.equal(result.report.examplesBySplit.train,18);
    assert.equal(result.report.examplesBySplit.calibration,12);
    assert.equal(result.report.examplesBySplit.test,12);
    assert.deepEqual(Object.keys(result.report.evaluationByLanguageVariant),["es/es"]);
    assert.equal(result.report.evaluationByLanguageVariant["es/es"].causal.examples,4);
    assert.equal(result.report.evaluationWorkSupportByLanguageVariant["es/es"].causal.cause,2);
    const globalCausalBaseline=result.report.qualityGate.majorityBaselines["global/causal"];
    const localeCausalBaseline=result.report.qualityGate.majorityBaselines["es/es/causal"];
    assert.ok(globalCausalBaseline && localeCausalBaseline);
    assert.ok(Number.isFinite(globalCausalBaseline.macroF1));
    assert.ok(Number.isFinite(globalCausalBaseline.macroF2));
    const globalCausal=result.report.evaluationByTask.causal;
    if(globalCausal.macroF1<=globalCausalBaseline.macroF1) {
      assert.ok(result.report.qualityGate.failures.includes("global/causal: macro-F1 no supera baseline mayoritario"));
    }
    if(globalCausal.macroF2<=globalCausalBaseline.macroF2) {
      assert.ok(result.report.qualityGate.failures.includes("global/causal: macro-F2 no supera baseline mayoritario"));
    }
    assert.equal(result.report.rawTextPublished,false);
    assert.equal(result.report.checkpointPublic,false);
    const checkpoint=JSON.parse(await readFile(result.checkpointPath,"utf8"));
    assert.equal(checkpoint.format,"comprension30-directed-relation-model");
    assert.ok(checkpoint.epochs >= 1 && checkpoint.epochs <= 2,
      "El checkpoint debe registrar la época seleccionada mediante calibración aislada.");
    assert.ok(checkpoint.limitations.some(value=>value.includes("parada temprana")));
    const reportText=await readFile(result.reportPath,"utf8");
    assert.ok(!reportText.includes("La lluvia empezó."));
    assert.ok(!reportText.includes("train-causal-0"));
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});
test("rejects private relation packages placed inside the repository",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"comprension30-relation-inside-"));
  try {
    const repoRoot=path.resolve(process.cwd(),"..");
    const inside=path.join(repoRoot,"3","relation-private-rejected-"+Date.now()+".jsonl");
    await writeFile(inside,JSON.stringify(pair("x","causal","cause","x","train"))+"\n",{mode:0o600});
    try {
      await assert.rejects(()=>trainNarrativeRelationsFromPrivatePackage({
        inputPath:inside,outputDirectory:path.join(root,"out"),root:repoRoot
      }),/debe permanecer fuera del repositorio/u);
    } finally {
      await rm(inside,{force:true});
    }
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});

test("rejects cross-partition story leakage before fitting the model",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"comprension30-relation-leakage-"));
  const input=path.join(root,"pairs.jsonl");
  try {
    const rows=packageRows();
    const trainCause=rows.find(row=>row.task==="causal"&&row.relationLabel==="cause"&&row.provenance.split==="train");
    const testCause=rows.find(row=>row.task==="causal"&&row.relationLabel==="cause"&&row.provenance.split==="test");
    testCause.provenance.workId=trainCause.provenance.workId;
    await writeFile(input,rows.map(row=>JSON.stringify(row)).join("\n")+"\n",{mode:0o600});
    await assert.rejects(()=>trainNarrativeRelationsFromPrivatePackage({
      inputPath:input,outputDirectory:path.join(root,"artifacts"),root:path.resolve(process.cwd(),"..")
    }),/Fuga de obra entre particiones/u);
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});
