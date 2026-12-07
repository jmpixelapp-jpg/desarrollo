import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const SCRIPT=resolve(HERE,"../scripts/audit-data30-mixed-nine-task-coverage.mjs");
const catalog=await loadArea2SourceCorpusTargetCatalog();
const bases=[...catalog.packages.keys()];
const baseByTag=new Map(catalog.targets.map(item=>[item.languageTag,item.baseLanguage]));
const regional=catalog.targets.filter(x=>x.languageTag!==x.baseLanguage).map(x=>x.languageTag);
const tasks=["language-recognition","morphology","syntax","semantics","context","comprehension","generation","translation","regional-variant"];
const supervisionKinds={"language-recognition":"language-label",morphology:"morphological-analysis",syntax:"syntactic-analysis",semantics:"semantic-relation",context:"discourse-context",comprehension:"evidence-grounded-qa",generation:"continuation",translation:"parallel-translation","regional-variant":"regional-attestation"};

function rows({partial=false,badRights=false,badSupervision=false}={}) {
  const output=[];
  for(const task of tasks) {
    const tags=task==="regional-variant"?[...bases,...regional]:bases;
    for(const [i,tag] of tags.entries()) {
      if(partial&&task==="comprehension"&&tag==="ta") continue;
      const base=baseByTag.get(tag);
      output.push({
        task,sourceLanguageTag:tag,targetLanguageTag:tag,
        inputText:"fixture input",
        targetText:task==="language-recognition"?base:task==="regional-variant"?tag:"fixture target",
        provenance:{rightsBasis:badRights?"CC-BY-4.0":"CC0-1.0",sourceUrl:"https://example.org/"+task+"/"+tag,rightsEvidence:"Explicit fixture CC0 declaration for test-only data",sourceId:"fixture-"+task,documentId:task+"-"+tag,sha256:String(i+1).padStart(64,"0"),split:"train"},
        supervision:{kind:badSupervision&&task==="semantics"?"wrong-kind":supervisionKinds[task],reviewStatus:"verified",definition:"Fixture task definition",annotationSource:"Fixture annotation provenance"}
      });
    }
  }
  return output;
}
async function run(options) {
  const root=await mkdtemp(resolve(tmpdir(),"data30-coverage-"));
  try {
    await mkdir(root,{recursive:true});
    const trainRows=rows(options);
    await writeFile(resolve(root,"train.jsonl"),trainRows.map(x=>JSON.stringify(x)).join("\n")+"\n");
    if(options.leakDocument){
      const leaked={...trainRows[0],provenance:{...trainRows[0].provenance,split:"dev"}};
      await writeFile(resolve(root,"dev.jsonl"),JSON.stringify(leaked)+"\n");
    }
    const result=spawnSync(process.execPath,[SCRIPT,root],{encoding:"utf8"});
    return result;
  } finally { await rm(root,{recursive:true,force:true}); }
}

test("reports complete 30-base/97-tag train coverage without exposing corpus text",async()=>{
  const result=await run({});
  assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.equal(report.status,"COMPLETE_TRAIN_COVERAGE_30_BASE_97_VARIANTS");
  assert.equal(report.splits.train.tasks.comprehension.sourceBaseLanguages,30);
  assert.equal(report.rawTextIncluded,false);
});
test("reports exact per-task language gaps instead of claiming complete coverage",async()=>{
  const result=await run({partial:true});
  assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.equal(report.status,"PARTIAL_COVERAGE");
  assert.ok(report.splits.train.tasks.comprehension.missingSourceBaseLanguages.includes("ta"));
});
test("rejects material outside the PD/CC0 project gate",async()=>{
  const result=await run({badRights:true});
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Procedencia\\/derechos\\/evidencia\\/hash\\/partición inválidos/);
});

test("rejects task labels without the required supervision kind",async()=>{
  const result=await run({badSupervision:true});
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Supervisión específica inválida/);
});
test("rejects the same source document crossing train and dev",async()=>{
  const result=await run({leakDocument:true});
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Fuga de documento entre particiones/);
});
