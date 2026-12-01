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

test("ingiere todos los recursos léxicos reales de los 30 paquetes sin exponer contenido",async()=>{
  const result=await scanArea1Packages({area1Root,projectId:"live-area1-lexicon-audit"});
  const expectedResources=[];
  const targetTags=new Set();
  const definitions=[];

  for(const languageRow of result.languages){
    const code=languageRow.language;
    const packageRoot=join(area1Root,"data","own-language-packs","packages",code);
    const manifest=JSON.parse(await readFile(join(packageRoot,"manifest.json"),"utf8"));
    assert.equal(manifest.baseLanguage,code);
    for(const tag of manifest.targetVariantTags) targetTags.add(tag);
    let languageEntries=0;
    let languageResources=0;

    for(const resource of manifest.resources.filter(item=>item.family==="lexicon")){
      assert.equal(resource.review.status,"pending");
      assert.equal(resource.origin,"project-authored");
      assert.equal(resource.rightsHolderReference,"project");
      assert.ok(resource.rightsGrantReference.startsWith("owner-instruction:"));
      assert.ok(resource.creatorReference.startsWith("assistant-authored:"));
      assert.ok(resource.sourceReference.startsWith("project-original:"));
      assert.ok(Number.isFinite(Date.parse(resource.createdAt)));

      const bytes=await readFile(join(packageRoot,resource.relativePath));
      const digest=createHash("sha256").update(bytes).digest("hex");
      assert.equal(bytes.byteLength,resource.byteLength,resource.resourceId);
      assert.equal(digest,resource.sha256,resource.resourceId);
      const jsonl=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
      const rows=jsonl.trimEnd().split("\n").map(line=>JSON.parse(line));
      assert.ok(rows.length>0,resource.resourceId);
      const authorshipLabels=new Set(rows.map(row=>row.authorship));
      assert.equal(authorshipLabels.size,1,resource.resourceId);
      const authorship=[...authorshipLabels][0];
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
        definitions.push(row.definitionEs);
        if(row.semanticScopeEs!==undefined){
          assert.equal(typeof row.semanticScopeEs,"string");
          assert.ok(row.semanticScopeEs.length>0);
          definitions.push(row.semanticScopeEs);
        }
      }
      expectedResources.push({
        resourceId:resource.resourceId,language:code,count:rows.length,
        authorship,variant:resource.languageTag
      });
      languageEntries+=rows.length;
      languageResources+=1;
    }
    assert.equal(languageEntries,48,code);
    assert.equal(languageResources,2,code);
    assert.equal(languageRow.lexiconEntryCount,languageEntries,code);
    assert.equal(languageRow.lexiconResourceCount,languageResources,code);
  }

  const expectedEntryCount=expectedResources.reduce((sum,item)=>sum+item.count,0);
  assert.equal(result.area1ManifestCount,30);
  assert.equal(result.expectedLanguageCount,30);
  assert.equal(result.expectedVariantCount,targetTags.size);
  assert.equal(result.variants.length,targetTags.size);
  assert.equal(expectedResources.length,60);
  assert.equal(expectedEntryCount,1440);
  assert.equal(result.lexiconResourceCount,60);
  assert.equal(result.lexiconEntryCount,1440);
  assert.equal(result.pendingLexiconResourceCount,expectedResources.length);
  assert.equal(result.approvedLexiconResourceCount,0);
  assert.equal(result.corpusResourceCount,0);
  assert.equal(result.documentCount,0);
  assert.equal(result.gateEffect,"none");
  assert.equal(result.status,"partial");
  assert.equal(result.resources.filter(row=>row.family==="lexicon").length,expectedResources.length);

  const reportByResource=new Map(result.resources.filter(row=>row.family==="lexicon").map(row=>[row.resourceId,row]));
  for(const expected of expectedResources){
    const observed=reportByResource.get(expected.resourceId);
    assert.ok(observed,expected.resourceId);
    assert.equal(observed.status,"pending-review",expected.resourceId);
    assert.equal(observed.resourceReviewStatus,"pending",expected.resourceId);
    assert.equal(observed.entryCount,expected.count,expected.resourceId);
    assert.equal(observed.authorship,expected.authorship,expected.resourceId);
    assert.deepEqual(observed.variants,[expected.variant],expected.resourceId);
  }
  assert.equal(result.variants.filter(row=>row.lexiconEntryCount>0).length,30);
  assert.equal(result.variants.filter(row=>row.lexiconEntryCount===0).length,targetTags.size-30);

  const serialized=JSON.stringify(result);
  assert.ok(!serialized.includes("lemma"));
  assert.ok(!serialized.includes("glossEs"));
  assert.ok(!serialized.includes("definitionEs"));
  for(const definition of definitions) assert.ok(!serialized.includes(definition));
});
