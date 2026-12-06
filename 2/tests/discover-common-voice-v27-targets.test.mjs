import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMdcCatalogSearchUrl,
  discoverCommonVoiceV27Targets
} from "../scripts/discover-common-voice-v27-targets.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

function item(id,locale,name="Common Voice Scripted Speech 27.0 - "+locale){
  return {
    id,locale,name,
    shortDescription:name,
    longDescription:name,
    licenseAbbreviation:"CC0-1.0",
    task:"ASR",
    filename:"common-voice.tar.gz",
    sizeBytes:1024,
    datasetUrl:"https://mozilladatacollective.com/datasets/"+id
  };
}

test("MDC v27 search URL pins release, task, license and pagination",()=>{
  const url=buildMdcCatalogSearchUrl(2);
  assert.equal(url.origin,"https://mozilladatacollective.com");
  assert.equal(url.pathname,"/api/datasets");
  assert.equal(url.searchParams.get("q"),"Common Voice Scripted Speech 27.0");
  assert.equal(url.searchParams.get("task"),"ASR");
  assert.equal(url.searchParams.get("license"),"CC0-1.0");
  assert.equal(url.searchParams.get("format"),"MP3");
  assert.equal(url.searchParams.get("limit"),"100");
  assert.equal(url.searchParams.get("page"),"2");
  assert.throws(()=>buildMdcCatalogSearchUrl(0),/page fuera de rango/u);
});

test("exact target metadata is discovered without inferring variants or claiming imports",async()=>{
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const pages=new Map([
    [1,{
      total:101,
      items:[
        item("nn-base-123456","nn-NO"),
        item("nn-second-123456","nn-NO"),
        item("th-exact-123456","th"),
        item("unknown-123456","zz-ZZ")
      ]
    }],
    [2,{
      total:101,
      items:[
        item("nn-base-123456","nn-NO"),
        item("ignored-123456","en-US","A different speech collection v27.0")
      ]
    }]
  ]);
  const requested=[];
  const fetchImpl=async(input)=>{
    const url=new URL(String(input));
    requested.push(url);
    const page=Number(url.searchParams.get("page"));
    const body=pages.get(page);
    return new Response(JSON.stringify(body),{
      status:200,headers:{"content-type":"application/json"}
    });
  };

  const report=await discoverCommonVoiceV27Targets({catalog,fetchImpl,maxPages:2});
  assert.equal(report.discovery.requestCount,2);
  assert.equal(report.summary.exactTargetTagMetadataMatchCount,3);
  assert.equal(report.summary.representedTargetTagCount,2);
  assert.equal(report.summary.representedBaseLanguageCount,2);
  assert.deepEqual(report.summary.tagsWithMultipleDatasetMatches,["nn-NO"]);
  assert.ok(report.summary.missingTargetTags.includes("en"));
  assert.equal(report.summary.downloadCount,0);
  assert.equal(report.summary.importCount,0);
  assert.equal(report.summary.trainingRecordCount,0);
  const nn=report.matches.filter(value=>value.languageTag==="nn-NO");
  assert.equal(nn.length,2);
  assert.ok(nn.every(value=>value.baseLanguage==="no"));
  assert.ok(nn.every(value=>value.termsReviewRequired===true));
  assert.ok(nn.every(value=>value.accountAccessRequired===true));
  assert.ok(nn.every(value=>value.approvedForDownload===false));
  assert.ok(nn.every(value=>value.downloaded===false&&value.imported===false));
  assert.equal(report.interpretation.variantsRequireExactLocaleMatch,true);
  assert.equal(report.policy.data30InventoryEffect,"none");
  assert.deepEqual(report.unmappedCandidates.map(value=>value.locale),["zz-ZZ"]);
  assert.ok(requested.every(url=>url.pathname==="/api/datasets"));
});

test("discovery refuses to report a complete scan after pagination is truncated",async()=>{
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const fetchImpl=async()=>new Response(JSON.stringify({total:5000,items:[]}),{
    status:200,headers:{"content-type":"application/json"}
  });
  await assert.rejects(
    discoverCommonVoiceV27Targets({catalog,fetchImpl,maxPages:1}),
    /máximo de páginas/u
  );
});
