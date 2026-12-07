import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = resolve(HERE, "../scripts/audit-data30-nine-task-launch-readiness.mjs");
const TASKS = [
  ["language-recognition","language-label"],["morphology","morphological-analysis"],
  ["syntax","syntactic-analysis"],["semantics","semantic-relation"],
  ["context","discourse-context"],["comprehension","evidence-grounded-qa"],
  ["generation","continuation"],["translation","parallel-translation"],
  ["regional-variant","regional-attestation"]
];
const catalog = await loadArea2SourceCorpusTargetCatalog();
const baseLanguages = [...catalog.packages.keys()];
const regionalTags = catalog.targets.filter(x => x.languageTag !== x.baseLanguage).map(x => x.languageTag);
const baseByTag = new Map(catalog.targets.map(x => [x.languageTag,x.baseLanguage]));

function fixture({collapseTargets=false,omitRegionalTag=null}={}) {
  const rows=[];
  for (const [task,kind] of TASKS) {
    const taskTags = task === "regional-variant" ? regionalTags : baseLanguages;
    for (const [i,tag] of taskTags.entries()) {
      if (task === "regional-variant" && tag === omitRegionalTag) continue;
      rows.push({
      task, sourceLanguageTag:tag,
      targetLanguageTag:collapseTargets ? baseLanguages[0] : tag,
      inputText:"source example "+task+" "+tag,
      targetText:task==="language-recognition"?baseByTag.get(tag):task==="regional-variant"?tag:"target example "+task+" "+tag,
      provenance:{
        rightsBasis:"CC0-1.0",sourceUrl:"https://example.org/dataset",
        sourceId:"fixture-"+task+"-"+tag,documentId:"doc-"+task+"-"+tag,
        sha256:String(i+1).padStart(64,"0"),rightsEvidence:"CC0 evidence fixture",
        split:"train"
      },
      supervision:{kind,reviewStatus:"verified",definition:"Test fixture contract only",annotationSource:"test fixture"}
      });
    }
  }
  return rows;
}
async function run(rows) {
  const dir=await mkdtemp(resolve(tmpdir(),"data30-launch-gate-"));
  try {
    const input=resolve(dir,"training.jsonl");
    await writeFile(input,rows.map(x=>JSON.stringify(x)).join("\n")+"\n");
    return spawnSync(process.execPath,[SCRIPT,input],{encoding:"utf8"});
  } finally { await rm(dir,{recursive:true,force:true}); }
}

test("launch gate accepts nine tasks when source and target cover all 30 base languages and regional tags are source-attested", async()=>{
  const result=await run(fixture());
  assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.equal(report.status,"READY_FOR_ENGINE_PREFLIGHT_NOT_TRAINED");
  assert.equal(report.baseLanguagesRequiredPerTask,30);
  assert.equal(report.taskBaseLanguageCoverage["language-recognition"].source,30);
  assert.equal(report.taskBaseLanguageCoverage["language-recognition"].target,30);
  assert.equal(report.regionalVariantExactTagTarget,67);
  assert.deepEqual(report.regionalVariantExactTagCount,{source:67,target:67});
  assert.equal(Object.keys(report.taskCounts).length,9);
});

test("launch gate rejects a false 30-language claim when targets collapse to one base language", async()=>{
  const result=await run(fixture({collapseTargets:true}));
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Cobertura 30\/30 de idiomas base no alcanzada/);
});

test("launch gate rejects a missing regional tag even when all nine tasks and base languages are present", async()=>{
  const result=await run(fixture({omitRegionalTag:regionalTags[0]}));
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Cobertura regional 67\/67 no alcanzada/);
});
