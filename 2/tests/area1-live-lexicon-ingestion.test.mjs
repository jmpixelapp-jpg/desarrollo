import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { scanArea1Packages } from "../scripts/ingest-own-language-data.mjs";

const area1Root=fileURLToPath(new URL("../../1",import.meta.url));
const AI_DRAFT_LABELS=new Set([
  "project-original-ai-assisted-draft",
  "assistant-generated-original-draft"
]);
const ORTHOGRAPHY_SAMPLE_TYPES=[
  "base-script","combining-or-composition-sample","digit-sample",
  "distinctive-letter-sequence","mixed-script-sample","punctuation-sample"
];
const CURRENT_MIXED_SCRIPT_WARNING_LANGUAGES=[
  "cs","da","de","en","es","fr","id","it","nl","no","pl","pt","ro","sv","tr","vi"
];

test("ingiere recursos lexicon y orthography-unicode de 30 paquetes sin exponer contenido",async()=>{
  const result=await scanArea1Packages({area1Root,projectId:"live-area1-multifamily-audit"});
  const expectedLexicons=[];
  const expectedOrthography=[];
  const targetTags=new Set();
  const privateContent=[];

  for(const languageRow of result.languages){
    const code=languageRow.language;
    const packageRoot=join(area1Root,"data","own-language-packs","packages",code);
    const manifest=JSON.parse(await readFile(join(packageRoot,"manifest.json"),"utf8"));
    assert.equal(manifest.baseLanguage,code);
    for(const tag of manifest.targetVariantTags) targetTags.add(tag);

    let languageLexiconEntries=0;
    let languageLexiconResources=0;
    for(const resource of manifest.resources.filter(item=>item.family==="lexicon")){
      assert.equal(resource.review.status,"pending");
      assert.equal(resource.origin,"project-authored");
      assert.equal(resource.rightsHolderReference,"project");
      assert.ok(resource.rightsGrantReference.startsWith("owner-instruction:"));
      assert.ok(resource.creatorReference.startsWith("assistant-authored:"));
      assert.ok(resource.sourceReference.startsWith("project-original:"));
      assert.ok(Number.isFinite(Date.parse(resource.createdAt)));

      const bytes=await readFile(join(packageRoot,resource.relativePath));
      assert.equal(bytes.byteLength,resource.byteLength,resource.resourceId);
      assert.equal(createHash("sha256").update(bytes).digest("hex"),resource.sha256,resource.resourceId);
      const jsonl=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
      const rows=jsonl.trimEnd().split("\n").map(line=>JSON.parse(line));
      assert.ok(rows.length>0,resource.resourceId);
      const authorLabels=new Set(rows.map(row=>row.authorship));
      assert.equal(authorLabels.size,1,resource.resourceId);
      const authorship=[...authorLabels][0];
      assert.ok(AI_DRAFT_LABELS.has(authorship),resource.resourceId);
      for(const row of rows){
        assert.equal(row.schemaVersion,"1.0.0");
        assert.equal(row.languageTag,resource.languageTag);
        assert.equal(row.variantTag,resource.languageTag);
        assert.ok(resource.variantTags.includes(row.variantTag));
        assert.equal(row.sourcePolicy,"no-third-party-dataset-used");
        assert.equal(row.reviewStatus,"pending-native-speaker-review");
        assert.ok(row.lemma.length>0);
        assert.ok(row.definitionEs.length>0);
        privateContent.push(row.definitionEs);
        if(row.semanticScopeEs!==undefined){
          assert.equal(typeof row.semanticScopeEs,"string");
          assert.ok(row.semanticScopeEs.length>0);
          privateContent.push(row.semanticScopeEs);
        }
      }
      expectedLexicons.push({
        resourceId:resource.resourceId,language:code,count:rows.length,
        authorship,variant:resource.languageTag
      });
      languageLexiconEntries+=rows.length;
      languageLexiconResources+=1;
    }
    assert.equal(languageLexiconEntries,48,code);
    assert.equal(languageLexiconResources,2,code);
    assert.equal(languageRow.lexiconEntryCount,languageLexiconEntries,code);
    assert.equal(languageRow.lexiconResourceCount,languageLexiconResources,code);

    let languageOrthographySamples=0;
    let languageOrthographyResources=0;
    for(const resource of manifest.resources.filter(item=>item.family==="orthography-unicode")){
      assert.equal(resource.review.status,"pending");
      assert.equal(resource.origin,"project-authored");
      assert.equal(resource.rightsHolderReference,"project");
      assert.ok(resource.rightsGrantReference.startsWith("owner-instruction:"));
      assert.ok(resource.creatorReference.startsWith("assistant-authored:"));
      assert.ok(resource.sourceReference.startsWith("project-original:"));
      assert.ok(Number.isFinite(Date.parse(resource.createdAt)));
      assert.ok(Array.isArray(resource.observedScripts)&&resource.observedScripts.length>0);
      assert.ok(["ltr","rtl"].includes(resource.direction));

      const bytes=await readFile(join(packageRoot,resource.relativePath));
      assert.equal(bytes.byteLength,resource.byteLength,resource.resourceId);
      assert.equal(createHash("sha256").update(bytes).digest("hex"),resource.sha256,resource.resourceId);
      const jsonl=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
      const rows=jsonl.trimEnd().split("\n").map(line=>JSON.parse(line));
      assert.equal(rows.length,6,resource.resourceId);
      const sampleTypes=new Set(rows.map(row=>row.sampleType));
      assert.deepEqual([...sampleTypes].sort(),ORTHOGRAPHY_SAMPLE_TYPES,resource.resourceId);
      assert.equal(new Set(rows.map(row=>row.sampleId)).size,6,resource.resourceId);
      assert.deepEqual([...new Set(rows.map(row=>row.authorship))],["assistant-generated-original-sample"]);
      for(const row of rows){
        assert.equal(row.schemaVersion,"1.0.0");
        assert.equal(row.languageTag,resource.languageTag);
        assert.equal(row.variantTag,resource.languageTag);
        assert.ok(resource.variantTags.includes(row.variantTag));
        assert.equal(row.sourcePolicy,"no-third-party-dataset-used");
        assert.equal(row.reviewStatus,"pending-native-speaker-review");
        const derived=[...row.text].map(char=>
          "U+"+char.codePointAt(0).toString(16).toUpperCase().padStart(4,"0")
        );
        assert.equal(row.codePointCount,derived.length,row.sampleId);
        assert.deepEqual(row.codePoints,derived,row.sampleId);
        assert.ok(row.text.length>0&&row.noteEs.length>0);
        privateContent.push(row.text,row.noteEs,...row.codePoints);
      }
      expectedOrthography.push({
        resourceId:resource.resourceId,language:code,count:rows.length,
        authorship:"assistant-generated-original-sample",variant:resource.languageTag,
        sampleTypes:[...sampleTypes].sort(),direction:resource.direction,
        observedScripts:resource.observedScripts
      });
      languageOrthographySamples+=rows.length;
      languageOrthographyResources+=1;
    }
    assert.equal(languageOrthographyResources,1,code);
    assert.equal(languageOrthographySamples,6,code);
    assert.equal(languageRow.orthographyResourceCount,1,code);
    assert.equal(languageRow.orthographySampleCount,6,code);
  }

  assert.equal(result.area1ManifestCount,30);
  assert.equal(result.expectedLanguageCount,30);
  assert.equal(result.expectedVariantCount,targetTags.size);
  assert.equal(result.variants.length,targetTags.size);

  assert.equal(expectedLexicons.length,60);
  assert.equal(expectedLexicons.reduce((sum,item)=>sum+item.count,0),1440);
  assert.equal(result.lexiconResourceCount,60);
  assert.equal(result.lexiconEntryCount,1440);
  assert.equal(result.pendingLexiconResourceCount,60);
  assert.equal(result.approvedLexiconResourceCount,0);

  assert.equal(expectedOrthography.length,30);
  assert.equal(expectedOrthography.reduce((sum,item)=>sum+item.count,0),180);
  const mixedScriptWarningLanguages=result.resources
    .filter(row=>row.family==="orthography-unicode"&&row.mixedScriptAudit?.status==="warning")
    .map(row=>row.baseLanguage).sort();
  assert.deepEqual(mixedScriptWarningLanguages,CURRENT_MIXED_SCRIPT_WARNING_LANGUAGES);
  assert.equal(mixedScriptWarningLanguages.length,16);
  assert.equal(result.orthographyResourceCount,30);
  assert.equal(result.orthographySampleCount,180);
  assert.equal(result.pendingOrthographyResourceCount,30);
  assert.equal(result.approvedOrthographyResourceCount,0);

  assert.equal(result.corpusResourceCount,0);
  assert.equal(result.documentCount,0);
  assert.equal(result.gateEffect,"none");
  assert.equal(result.status,"partial");
  assert.equal(result.resources.filter(row=>row.family==="lexicon").length,60);
  assert.equal(result.resources.filter(row=>row.family==="orthography-unicode").length,30);

  const reportByResource=new Map(result.resources.map(row=>[row.resourceId,row]));
  for(const expected of expectedLexicons){
    const observed=reportByResource.get(expected.resourceId);
    assert.ok(observed,expected.resourceId);
    assert.equal(observed.status,"pending-review",expected.resourceId);
    assert.equal(observed.resourceReviewStatus,"pending",expected.resourceId);
    assert.equal(observed.entryCount,expected.count,expected.resourceId);
    assert.equal(observed.authorship,expected.authorship,expected.resourceId);
    assert.deepEqual(observed.variants,[expected.variant],expected.resourceId);
  }
  for(const expected of expectedOrthography){
    const observed=reportByResource.get(expected.resourceId);
    assert.ok(observed,expected.resourceId);
    assert.equal(observed.status,"pending-review",expected.resourceId);
    assert.equal(observed.resourceReviewStatus,"pending",expected.resourceId);
    assert.equal(observed.entryCount,6,expected.resourceId);
    assert.equal(observed.authorship,expected.authorship,expected.resourceId);
    assert.deepEqual(observed.variants,[expected.variant],expected.resourceId);
    assert.deepEqual(observed.sampleTypeCounts,Object.fromEntries(expected.sampleTypes.map(type=>[type,1])));
    if(CURRENT_MIXED_SCRIPT_WARNING_LANGUAGES.includes(expected.language)){
      assert.equal(observed.mixedScriptAudit.status,"warning",expected.language);
      assert.equal(observed.mixedScriptAudit.detectedScriptCount,1,expected.language);
    }else{
      assert.equal(observed.mixedScriptAudit.status,"signal-present",expected.language);
      assert.ok(observed.mixedScriptAudit.detectedScriptCount>=2,expected.language);
    }
    assert.deepEqual(observed.observedScripts,expected.observedScripts);
    assert.equal(observed.direction,expected.direction);
  }

  const serialized=JSON.stringify(result);
  for(const forbidden of ['"lemma":','"glossEs":','"definitionEs":','"semanticScopeEs":','"sampleId":','"sampleType":','"codePoints":','"noteEs":']) {
    assert.equal(serialized.includes(forbidden),false,forbidden);
  }
  for(const value of privateContent){
    if(value.length>3) assert.equal(serialized.includes(value),false);
  }
});
