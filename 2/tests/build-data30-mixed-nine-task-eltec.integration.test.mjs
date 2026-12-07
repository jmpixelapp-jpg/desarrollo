import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const HERE=dirname(fileURLToPath(import.meta.url));
const BUILDER=resolve(HERE,"../scripts/build-data30-mixed-nine-task-dataset.mjs");
const SPLITS=["train","dev","test"];
const taskKinds={"language-recognition":"language-label",morphology:"morphological-analysis",syntax:"syntactic-analysis",semantics:"semantic-relation",context:"discourse-context",comprehension:"evidence-grounded-qa",generation:"continuation",translation:"parallel-translation","regional-variant":"regional-attestation"};

function row(task,split,sourceId,language="ro") {
  return {
    task,sourceLanguageTag:language,targetLanguageTag:language,
    inputText:"Exemplu de text românesc suficient de lung pentru testul integrării.",
    targetText:"Continuarea textului românesc pentru verificarea integrării DATA-30.",
    provenance:{rightsBasis:"public-domain",sourceUrl:"https://example.org/"+sourceId,sourceId,documentId:sourceId+"-doc",sha256:"a".repeat(64),rightsEvidence:"Verified public-domain test fixture",split},
    supervision:{kind:taskKinds[task],reviewStatus:"machine-derived",definition:"Test-only objective definition",annotationSource:"Test-only source annotation"}
  };
}
async function writeSplitFiles(directory,rowsBySplit) {
  await mkdir(directory,{recursive:true});
  for(const split of SPLITS) {
    const rows=rowsBySplit[split]??[];
    await writeFile(join(directory,split+".jsonl"),rows.map(x=>JSON.stringify(x)).join("\n")+(rows.length?"\n":""));
  }
}

test("mixed dataset builder ingests ELTeC Romanian and MOT multilingual PD continuation rows",async()=>{
  const root=await mkdtemp(resolve(tmpdir(),"data30-eltec-builder-"));
  try {
    const ud=join(root,"ud"),un=join(root,"un"),wiki=join(root,"wiki"),lexeme=join(root,"lexeme"),eltec=join(root,"eltec"),mot=join(root,"mot"),tamil=join(root,"tamil"),out=join(root,"out");
    await writeSplitFiles(ud,{train:[
      row("language-recognition","train","fixture-lang"),
      row("syntax","train","fixture-syntax"),
      row("context","train","fixture-context"),
      row("comprehension","train","fixture-qa"),
      row("regional-variant","train","fixture-regional")
    ]});
    await mkdir(un,{recursive:true});
    await writeFile(join(un,"train.jsonl"),JSON.stringify(row("translation","train","fixture-translation"))+"\n");
    await writeSplitFiles(wiki,{train:[row("semantics","train","fixture-semantics")]});
    await writeSplitFiles(lexeme,{train:[row("morphology","train","fixture-morphology")]});
    await writeSplitFiles(eltec,{train:[row("generation","train","eltec-rom-commit-418e9a9e")]});
    for(const tag of ["el","fa","id","ko","th","tr","ur","vi"]){
      const rows=tag==="el"?[row("generation","train","mot-v1.11-ell","el")]:[];
      await writeSplitFiles(mot,{train:rows});
      for(const split of ["dev","test"])await writeFile(join(mot,tag+"-"+split+".jsonl"),"");
      await writeFile(join(mot,tag+"-train.jsonl"),rows.map(x=>JSON.stringify(x)).join("\n")+(rows.length?"\n":""));
    }
    await writeSplitFiles(tamil,{train:[row("generation","train","mozhi-ai-tamil-corpus-CC0-IndicCorpV2-only","ta")]});
    const result=spawnSync(process.execPath,[BUILDER,ud,un,wiki,out,"-",lexeme,"-","-","-","-",eltec,"-",mot,tamil],{encoding:"utf8"});
    assert.equal(result.status,0,result.stderr);
    const manifest=JSON.parse(await readFile(join(out,"MIXED-NINE-TASK-MANIFEST.json"),"utf8"));
    assert.equal(manifest.sourceTotals["eltec-rom-commit-418e9a9e-public-domain-novels"].available,1);
    assert.equal(manifest.sourceTotals["mot-v1.11-cc-by-4.0-el"].available,1);
    assert.equal(manifest.sourceTotals["mozhi-ai-tamil-corpus-CC0-IndicCorpV2-only"].available,1);
    assert.equal(manifest.selected.train.generation.selected,3);
    const train=(await readFile(join(out,"train.jsonl"),"utf8")).trim().split("\n").map(JSON.parse);
    assert.ok(train.some(x=>x.task==="generation"&&x.provenance.sourceId==="eltec-rom-commit-418e9a9e"));
    assert.ok(train.some(x=>x.task==="generation"&&x.provenance.sourceId==="mot-v1.11-ell"&&x.sourceLanguageTag==="el"));
    assert.ok(train.some(x=>x.task==="generation"&&x.provenance.sourceId==="mozhi-ai-tamil-corpus-CC0-IndicCorpV2-only"&&x.sourceLanguageTag==="ta"));
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});
