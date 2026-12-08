import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  extractNarrativeBody,
  gitBlobSha,
  prepareMcmCc0PrivateFragments
} from "../scripts/prepare-mcm-cc0-private-fragments.mjs";

const repository="tideswellgroup/multilingual-classics-markdown";
const commit="9b46e42725b2a7409d057eed93498682a3801099";
const licenseUrl=`https://github.com/${repository}/blob/${commit}/LICENSE-CONTENT.md`;
const manifestUrl=`https://github.com/${repository}/blob/${commit}/manifest.json`;
const permissions={download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false};

function makeWork(id,split,text,options={}) {
  const sourcePath=`books/pt-BR/Test/${id}.md`;
  const bytes=Buffer.from(text,"utf8");
  const evidenceUrl=options.authorEvidence??"https://www.academia.org.br/academicos/machado-de-assis/biografia";
  const review=(method,url=licenseUrl)=>({status:"approved",reviewerReference:"mcm-rights-review-"+id,
    reviewedAt:"2026-12-08",method,jurisdiction:"Brazil",evidenceUrl:url});
  const layer=(name,licenseId,url,method)=>({layer:name,licenseId,evidenceUrl:url,
    rightsReview:review(method,url),permissions,attributionRequired:false});
  return {
    workId:id,sourceRecordId:id,title:"Test Narrative "+id,author:"Machado de Assis",
    authorDeathYear:1908,originalPublicationYear:1881,sourceEditionYear:1881,
    sourceLocale:"pt-BR",baseLanguage:"pt",baseVariant:"pt-BR",sourcePath,
    sourceBlobSha:gitBlobSha(bytes),expectedWordCount:1000,
    sourceUrl:`https://github.com/${repository}/blob/${commit}/${sourcePath}`,
    split,optional:options.optional??false,
    frontMatterPolicy:options.frontMatterPolicy??"strip-yaml-frontmatter-only",
    fragmentationMode:"context-windows-v1",maxSpansPerRecord:250,
    textLicenseId:"CC0-1.0",workStatus:"approved-for-private-training",rightsJurisdiction:"Brazil",
    rightsLayers:[
      layer("text","CC0-1.0",licenseUrl,"Pinned MCM content license CC0 1.0."),
      layer("underlying-work","PUBLIC-DOMAIN",evidenceUrl,"Author death reviewed under Brazilian Law 9.610/1998 Article 41."),
      layer("edition","PUBLIC-DOMAIN",manifestUrl,"Original edition year and author lifespan cross-checked against pinned manifest."),
      layer("transcription","CC0-1.0",licenseUrl,"MCM markdown transcription layer CC0 1.0."),
      layer("dataset","CC0-1.0",licenseUrl,"MCM content collection CC0 1.0."),
      layer("metadata","CC0-1.0",manifestUrl,"MCM metadata layer CC0 1.0.")
    ],
    privacyReview:{status:"approved",reviewerReference:"mcm-privacy-review-"+id,
      reviewedAt:"2026-12-08",method:"Historical literary text; downstream contact-details screen remains mandatory.",
      evidenceUrl:manifestUrl}
  };
}

function makeConfig(works,texts) {
  const sourceManifest={books:works.map(work=>({
    path:work.sourcePath,locale:"pt-BR",title:work.title,author:work.author,
    year:String(work.originalPublicationYear),wordCount:work.expectedWordCount,
    license:"Public domain in the United States",
    ...(work.sourceEditionYear!==work.originalPublicationYear?{year_note:`Gutenberg follows ${work.sourceEditionYear} printing`}:{})
  }))};
  const manifestBytes=Buffer.from(JSON.stringify(sourceManifest));
  const licenseBytes=Buffer.from("CC0 1.0 Universal Public Domain Dedication. All selected book files are CC0; exceptions are outside pt-BR.");
  return {
    config:{
      sourceRepository:repository,sourceCommit:commit,datasetId:"mcm-cc0-pt-base-v1",
      sourceManifestPath:"manifest.json",sourceManifestBlobSha:gitBlobSha(manifestBytes),
      sourceContentLicensePath:"LICENSE-CONTENT.md",sourceContentLicenseBlobSha:gitBlobSha(licenseBytes),
      sourceContentLicenseEvidence:licenseUrl,sourceManifestEvidence:manifestUrl,works
    },
    manifestBytes,licenseBytes,
    textMap:new Map(works.map(work=>[
      `https://raw.githubusercontent.com/${repository}/${commit}/${work.sourcePath.split("/").map(encodeURIComponent).join("/")}`,
      Buffer.from(texts.get(work.workId),"utf8")
    ]))
  };
}

function mockFetch(fixture,calls=[]) {
  return async url=>{
    calls.push(url);
    let bytes;
    if(url.endsWith("/manifest.json"))bytes=fixture.manifestBytes;
    else if(url.endsWith("/LICENSE-CONTENT.md"))bytes=fixture.licenseBytes;
    else bytes=fixture.textMap.get(url);
    if(!bytes)return new Response("not found",{status:404});
    return new Response(bytes,{status:200});
  };
}

const longBody=Array.from({length:600},(_,i)=>
  `The character remembered the earlier promise and changed the journey because event ${i} altered the plan.`
).join(" ");

test("extracts only narrative body and removes title page plus biographical front matter",()=>{
  const input="---\ntitle: Iracema\nauthor: José de Alencar\n---\nBIOGRAPHIA EDITORIAL\n# I\nA narrative chapter begins here.";
  assert.equal(extractNarrativeBody(input,"strip-yaml-frontmatter-and-all-content-before-first-chapter-heading"),
    "# I\nA narrative chapter begins here.");
  assert.equal(extractNarrativeBody(input,"strip-yaml-frontmatter-only"),
    "BIOGRAPHIA EDITORIAL\n# I\nA narrative chapter begins here.");
  assert.throws(()=>extractNarrativeBody("---\ntitle: missing\n---\nNo chapter heading here.",
    "strip-yaml-frontmatter-and-all-content-before-first-chapter-heading"),/primer encabezado de capítulo/u);
});

test("verifies pinned metadata and rights before acquiring private CC0/public-domain work text",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"mcm-cc0-private-"));
  try {
    const trainText="---\ntitle: Train\n---\n"+longBody;
    const testText="---\ntitle: Test\n---\n"+longBody;
    const works=[
      makeWork("mcm-test-train","train",trainText),
      makeWork("mcm-test-test","test",testText)
    ];
    const fixture=makeConfig(works,new Map([[works[0].workId,trainText],[works[1].workId,testText]]));
    const output=path.join(root,"fragments.jsonl"),sequence=path.join(root,"sequence-manifest.json");
    const summary=await prepareMcmCc0PrivateFragments({
      manifest:fixture.config,outputFragmentsPath:output,outputSequenceManifestPath:sequence,
      fetchImpl:mockFetch(fixture)
    });
    const records=(await readFile(output,"utf8")).trim().split("\n").map(JSON.parse);
    const manifest=JSON.parse(await readFile(sequence,"utf8"));
    assert.equal(summary.worksIncluded,2);
    assert.deepEqual(summary.splits,{train:1,test:1});
    assert.equal(summary.rawTextPersistedInRepository,false);
    assert.equal(records.length,2);
    assert.ok(records.every(record=>record.text.startsWith("The character remembered")));
    assert.ok(records.every(record=>record.rightsManifest.rightsLayers.every(layer=>layer.rightsReview.status==="approved")));
    assert.equal(records[0].language,"pt");
    assert.equal(records[0].variant,"pt-BR");
    assert.equal(records[0].rightsManifest.sourceLocale,"pt-BR");
    assert.equal(manifest.schemaVersion,"1.0.0");
    assert.equal(manifest.records.length,2);
    assert.equal((await stat(output)).mode&0o777,0o600);
    assert.equal((await stat(sequence)).mode&0o777,0o600);
  } finally { await rm(root,{recursive:true,force:true}); }
});

test("fails closed before fetching book text when any rights layer is not approved",async()=>{
  const trainText="---\ntitle: Train\n---\n"+longBody;
  const testText="---\ntitle: Test\n---\n"+longBody;
  const works=[makeWork("mcm-test-train","train",trainText),makeWork("mcm-test-test","test",testText)];
  works[0].rightsLayers[1].rightsReview.status="pending";
  const fixture=makeConfig(works,new Map([[works[0].workId,trainText],[works[1].workId,testText]]));
  const calls=[];
  await assert.rejects(prepareMcmCc0PrivateFragments({
    manifest:fixture.config,outputFragmentsPath:"/tmp/mcm-blocked.jsonl",
    outputSequenceManifestPath:"/tmp/mcm-blocked-manifest.json",fetchImpl:mockFetch(fixture,calls)
  }),/Capa sin revisión\/licencia\/permisos completos/u);
  assert.equal(calls.length,2);
  assert.ok(calls.every(url=>url.endsWith("manifest.json")||url.endsWith("LICENSE-CONTENT.md")));
});

test("skips an optional work if its editorial biography cannot be removed safely",async()=>{
  const trainText="---\ntitle: Train\n---\n"+longBody;
  const testText="---\ntitle: Test\n---\n"+longBody;
  const optionalText="---\ntitle: Optional\n---\nBiographical notice without a chapter heading.";
  const works=[
    makeWork("mcm-test-train","train",trainText),
    makeWork("mcm-test-test","test",testText),
    makeWork("mcm-test-optional","train",optionalText,{optional:true,
      frontMatterPolicy:"strip-yaml-frontmatter-and-all-content-before-first-chapter-heading"})
  ];
  works[2].authorDeathYear=1908;
  const fixture=makeConfig(works,new Map([
    [works[0].workId,trainText],[works[1].workId,testText],[works[2].workId,optionalText]
  ]));
  const root=await mkdtemp(path.join(os.tmpdir(),"mcm-optional-"));
  try {
    const summary=await prepareMcmCc0PrivateFragments({
      manifest:fixture.config,outputFragmentsPath:path.join(root,"fragments.jsonl"),
      outputSequenceManifestPath:path.join(root,"sequence.json"),fetchImpl:mockFetch(fixture)
    });
    assert.equal(summary.worksIncluded,2);
    assert.equal(summary.worksSkipped.length,1);
    assert.equal(summary.worksSkipped[0].workId,"mcm-test-optional");
  } finally { await rm(root,{recursive:true,force:true}); }
});
