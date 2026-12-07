import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, stat, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { preparePrivateWeakPackage } from "../scripts/prepare-narrative-neural-weak-external-package.mjs";

const layer=(name)=>({
  layer:name,licenseId:"CC0-1.0",evidenceUrl:"https://example.org/rights/"+name,
  rightsReview:{
    status:"approved",reviewerReference:"fixture-reviewer",reviewedAt:"2026-12-07",
    method:"fixture independent layer review",jurisdiction:"Brazil",
    evidenceUrl:"https://example.org/review/"+name
  },
  permissions:{
    download:true,storage:true,processing:true,training:true,evaluation:true,
    commercialUse:true,redistribution:false
  },
  attributionRequired:false
});
function fragment(index){
  const split=index<2?"train":index<4?"calibration":"test";
  const workId=split+"-work-"+Math.floor(index/2);
  return {
    id:"fragment-"+index,
    text:index%2===0
      ?"Yesterday, Mara remembered the promise because the storm began. She said, \"I will return tomorrow.\" However, she left."
      :"The quiet room contained a chair, a window, and a table.",
    genre:"literary narrative",language:"en",variant:"en",
    provenance:{
      origin:"external-corpus",sourceId:"approved-pd-cc0-corpus",workId,
      release:"release-1",licenseId:"CC0-1.0",rightsVerified:true,
      rightsEvidenceUrl:"https://example.org/rights/source",jurisdiction:"Brazil",
      split,purpose:split==="train"?"training":split==="calibration"?"calibration":"evaluation"
    },
    continuity:{continuityId:workId,sequenceIndex:index%2,sequenceOffset:index*100},
    rightsManifest:{
      provider:"approved-pd-cc0-corpus",title:"Public-domain literary work",
      authorOrRightsholder:"Public-domain author",sourceUrl:"https://example.org/source/work",
      release:"release-1",retrievedAt:"2026-12-07T00:00:00Z",checksumSha256:"b".repeat(64),
      textLicenseId:"CC0-1.0",jurisdiction:"Brazil",
      permissions:{
        download:true,storage:true,processing:true,training:true,evaluation:true,
        commercialUse:true,redistribution:false
      },
      privacyReview:{
        status:"approved",reviewerReference:"fixture-privacy-reviewer",reviewedAt:"2026-12-07",
        evidenceUrl:"https://example.org/privacy",method:"fixture privacy review"
      },
      retention:"private project workspace",accessControl:"restricted project team",
      attributionRequired:false,
      rightsLayers:[layer("text"),layer("underlying-work"),layer("transcription")]
    }
  };
}

test("writes only private weak-package artifacts and excludes source text from its report",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"comprension30-weak-"));
  try{
    const input=join(directory,"fragments.jsonl");
    const output=join(directory,"examples.jsonl");
    const report=join(directory,"report.json");
    await writeFile(input,[0,1,2,3,4,5].map(index=>JSON.stringify(fragment(index))).join("\n")+"\n",{mode:0o600});
    const summary=await preparePrivateWeakPackage(input,output,report,"2026-12-07");
    assert.equal(summary.examples,48);
    const outputStat=await stat(output);
    const reportStat=await stat(report);
    assert.equal(outputStat.mode&0o777,0o600);
    assert.equal(reportStat.mode&0o777,0o600);
    const reportText=await readFile(report,"utf8");
    const outputText=await readFile(output,"utf8");
    assert.ok(reportText.endsWith("\n"));
    assert.ok(outputText.endsWith("\n"));
    assert.doesNotMatch(reportText,/Mara remembered|At dawn/u);
    assert.equal(outputText.trim().split("\n").length,48);
  }finally{
    await rm(directory,{recursive:true,force:true});
  }
});

test("refuses to read source fragments from the public repository",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"comprension30-weak-input-"));
  try{
    const inside=resolve(process.cwd(),"3/data/unsafe-fragments.jsonl");
    await assert.rejects(
      preparePrivateWeakPackage(inside,join(directory,"examples.jsonl"),join(directory,"report.json"),"2026-12-07"),
      /fuera del repositorio/u
    );
  }finally{
    await rm(directory,{recursive:true,force:true});
  }
});

test("refuses to write weak packages inside the public repository",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"comprension30-weak-input-"));
  try{
    const input=join(directory,"fragments.jsonl");
    await writeFile(input,[0,1,2,3,4,5].map(index=>JSON.stringify(fragment(index))).join("\n")+"\n");
    const inside=resolve(process.cwd(),"3/artifacts/unsafe-examples.jsonl");
    await assert.rejects(
      preparePrivateWeakPackage(input,inside,join(directory,"report.json"),"2026-12-07"),
      /fuera del repositorio/u
    );
  }finally{
    await rm(directory,{recursive:true,force:true});
  }
});
