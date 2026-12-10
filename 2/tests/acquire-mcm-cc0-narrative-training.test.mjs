import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  buildMcmNarrativeInput,
  splitNarrativeSections
} from "../scripts/acquire-mcm-cc0-narrative-training.mjs";

const release="9b46e42725b2a7409d057eed93498682a3801099";
const licenseText="# Content license\nEvery work is public domain in the United States. The content collection and markdown rendition of each text are under the CC0 1.0 Universal Public Domain Dedication. Anyone may copy, modify, distribute and perform them, even for commercial purposes.";
const gitBlobSha1=text=>{
  const bytes=Buffer.from(text,"utf8");
  return createHash("sha1").update(Buffer.concat([Buffer.from("blob "+bytes.length+"\0"),bytes])).digest("hex");
};
const work=(overrides={})=>({
  workId:"mcm-en-ca-work-a",sourceRecordPrefix:"mcm-work-a",title:"Anne of Green Gables",
  author:"L. M. Montgomery",language:"en",variant:"en-CA",publicationYear:1908,authorDeathYear:1942,
  authorDeathEvidenceUrl:"https://www.biographi.ca/en/bio/9255",
  variantReviewBasis:"The pinned frontmatter explicitly declares en-CA and identifies the exact Project Gutenberg source edition. This is a metadata-level review, not a claim of native-speaker certification.",
  sourcePath:"books/en-CA/L. M. Montgomery/Anne of Green Gables.md",
  sourceBlobSha1:"",sourceUrl:"https://www.gutenberg.org/cache/epub/45/pg45.txt",split:"train",...overrides
});
const source=(title,author,year,url)=>`---
title: ${title}
author: ${author}
language: en-CA
year: ${year}
source: Project Gutenberg
source_url: "${url}"
license: Public domain in the United States
---
# Chapter I
This is the first long narrative chapter. A character remembers an earlier promise and explains why the events changed the family.

# Chapter II
The second chapter continues the story with a new event, a conversation, and the consequences of the earlier decision.
`;
function fixture(){
  const a=work();
  const b=work({
    workId:"mcm-en-ca-work-b",sourceRecordPrefix:"mcm-work-b",
    title:"Sunshine Sketches of a Little Town",author:"Stephen Leacock",
    publicationYear:1912,authorDeathYear:1944,
    authorDeathEvidenceUrl:"https://www.pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=1244",
    sourcePath:"books/en-CA/Stephen Leacock/Sunshine Sketches of a Little Town.md",
    sourceUrl:"https://www.gutenberg.org/cache/epub/3533/pg3533.txt",split:"test"
  });
  const sourceA=source(a.title,a.author,a.publicationYear,a.sourceUrl);
  const sourceB=source(b.title,b.author,b.publicationYear,b.sourceUrl);
  a.sourceBlobSha1=gitBlobSha1(sourceA);b.sourceBlobSha1=gitBlobSha1(sourceB);
  return {
    manifest:{schemaVersion:"1.0.0",datasetId:"mcm-cc0-narrative",datasetVersion:"test-release",
      provider:"tideswellgroup/multilingual-classics-markdown",release,licenseFilePath:"LICENSE-CONTENT.md",
      licenseFileBlobSha1:"c".repeat(40),licenseId:"CC0-1.0",jurisdiction:"Brazil",
      retrievedAt:"2026-12-10T00:00:00.000Z",works:[a,b]},
    contents:{[a.sourcePath]:sourceA,[b.sourcePath]:sourceB}
  };
}

test("builds a pinned, per-work rights-reviewed train/test package from CC0 narrative sources",()=>{
  const {manifest,contents}=fixture();
  const prepared=buildMcmNarrativeInput(manifest,contents,licenseText);
  assert.equal(prepared.report.status,"mcm-cc0-narrative-acquired-and-prepared-private");
  assert.equal(prepared.report.sourceWorks,2);
  assert.equal(prepared.report.trainWorks,1);
  assert.equal(prepared.report.testWorks,1);
  assert.equal(prepared.records.length,4);
  assert.equal(prepared.sequenceManifest.records.length,4);
  assert.deepEqual(new Set(prepared.records.map(item=>item.variant)),new Set(["en-CA"]));
  assert.ok(prepared.records.every(item=>item.language==="en"&&item.languageTagWasExplicit));
  assert.ok(prepared.records.every(item=>item.variantReview.method==="assistant-ai-locale-evidence-review"));
  assert.ok(prepared.records.every(item=>item.rightsManifest.rightsLayers.some(layer=>
    layer.layer==="underlying-work"&&layer.licenseId==="public-domain")));
  assert.ok(prepared.records.every(item=>item.rightsManifest.rightsLayers.some(layer=>
    layer.layer==="transcription"&&layer.licenseId==="CC0-1.0")));
  assert.ok(prepared.sequenceManifest.records.some(item=>item.split==="train"));
  assert.ok(prepared.sequenceManifest.records.some(item=>item.split==="test"));
  assert.equal(prepared.report.rawTextInReport,false);
  assert.doesNotMatch(JSON.stringify(prepared.report),/first long narrative chapter/u);
});

test("blocks wrong source pins, mismatched frontmatter, and works not yet public domain in Brazil",()=>{
  const first=fixture();
  first.contents[first.manifest.works[0].sourcePath]+=" changed";
  assert.throws(()=>buildMcmNarrativeInput(first.manifest,first.contents,licenseText),/blob SHA-1/u);

  const second=fixture();
  second.manifest.works[0].authorDeathYear=2018;
  assert.throws(()=>buildMcmNarrativeInput(second.manifest,second.contents,licenseText),/plazo patrimonial brasileño/u);

  const third=fixture();
  third.contents[third.manifest.works[0].sourcePath]=third.contents[third.manifest.works[0].sourcePath].replace("language: en-CA","language: en-US");
  third.manifest.works[0].sourceBlobSha1=gitBlobSha1(third.contents[third.manifest.works[0].sourcePath]);
  assert.throws(()=>buildMcmNarrativeInput(third.manifest,third.contents,licenseText),/frontmatter/u);
});

test("requires section boundaries and an explicit CC0 content license",()=>{
  assert.throws(()=>splitNarrativeSections("Only one unstructured narrative paragraph remains in this deliberately long fixture. It contains more than three hundred characters so the initial minimum-length validation succeeds, but it still has no Markdown chapter headings, no paragraph-based section markers, and no ordered story boundaries. The splitter must reject this input because it cannot preserve a reliable sequence of narrative chapters."),/dos secciones/u);
  const {manifest,contents}=fixture();
  assert.throws(()=>buildMcmNarrativeInput(manifest,contents,"CC BY-NC 4.0"),/licencia CC0 exacta/u);
});
