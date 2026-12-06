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

  const report=await discoverCommonVoiceV27Targets({catalog,fetchImpl,maxPages:2,verifiedLocaleAttestations:[]});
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
  const items=Array.from({length:100},(_,index)=>item("other-"+String(index).padStart(8,"0"),"zz-ZZ"));
  const fetchImpl=async()=>new Response(JSON.stringify({total:5000,items}),{
    status:200,headers:{"content-type":"application/json"}
  });
  await assert.rejects(
    discoverCommonVoiceV27Targets({catalog,fetchImpl,maxPages:1,verifiedLocaleAttestations:[]}),
    /máximo de páginas/u
  );
});


test("individually registered locale pages are counted only after live MDC and Croissant checks",async()=>{
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const datasetId="cmu5ox9rt00ylmh073m7dl7ij";
  const pageUrl="https://mozilladatacollective.com/datasets/"+datasetId;
  const attestation={
    evidenceKind:"dataset-detail",datasetId,languageTag:"nn-NO",
    datasetLocale:"nn-NO",release:"v27.0",license:"CC0-1.0",datasetUrl:pageUrl
  };
  const details={
    id:datasetId,datasetUrl:pageUrl,locale:"nn-NO",
    licenseAbbreviation:"CC0-1.0",task:"ASR",
    filename:"nn-nynorsk.tar.gz",sizeBytes:4096,
    name:"Common Voice Scripted Speech 27.0 - Norwegian Nynorsk"
  };
  const croissant={
    version:"27.0",inLanguage:"nn-NO",
    license:"https://creativecommons.org/publicdomain/zero/1.0/",
    url:pageUrl
  };
  const requested=[];
  const fetchImpl=async(input)=>{
    const url=new URL(String(input));requested.push(url.href);
    if(url.pathname==="/api/datasets")return new Response(JSON.stringify({total:0,items:[]}),{status:200});
    if(url.pathname==="/api/datasets/"+datasetId)return new Response(JSON.stringify(details),{status:200});
    if(url.pathname==="/api/datasets/"+datasetId+"/metadata")return new Response(JSON.stringify(croissant),{status:200});
    throw new Error("Unexpected API request "+url.href);
  };
  const report=await discoverCommonVoiceV27Targets({
    catalog,fetchImpl,maxPages:1,verifiedLocaleAttestations:[attestation]
  });
  assert.equal(requested.length,3);
  assert.equal(requested[0],"https://mozilladatacollective.com/api/datasets?q=Common+Voice+Scripted+Speech+27.0&task=ASR&license=CC0-1.0&format=MP3&limit=100&page=1");
  assert.equal(report.discovery.catalogSearchRequests,1);
  assert.equal(report.discovery.individualDetailsRequests,2);
  const match=report.matches.find(item=>item.languageTag==="nn-NO");
  assert.ok(match);
  assert.equal(match.datasetId,datasetId);
  assert.equal(match.metadataStatus,"individual-detail-and-croissant-matched");
  assert.equal(match.approvedForDownload,false);
  assert.equal(report.summary.downloadCount,0);
  assert.equal(report.summary.importCount,0);
  assert.equal(report.summary.representedTargetTagCount,1);
});

test("individual locale attestations are rejected when the live metadata reports another locale",async()=>{
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const datasetId="cmu5ox9rt00ylmh073m7dl7ij";
  const pageUrl="https://mozilladatacollective.com/datasets/"+datasetId;
  const attestation={
    evidenceKind:"dataset-detail",datasetId,languageTag:"nn-NO",
    datasetLocale:"nn-NO",release:"v27.0",license:"CC0-1.0",datasetUrl:pageUrl
  };
  const details={
    id:datasetId,datasetUrl:pageUrl,locale:"nn",
    licenseAbbreviation:"CC0-1.0",task:"ASR",
    filename:"nn-nynorsk.tar.gz",sizeBytes:4096,
    name:"Common Voice Scripted Speech 27.0 - Norwegian Nynorsk"
  };
  const croissant={
    version:"27.0",inLanguage:"nn",
    license:"https://creativecommons.org/publicdomain/zero/1.0/",
    url:pageUrl
  };
  const fetchImpl=async(input)=>{
    const url=new URL(String(input));
    if(url.pathname==="/api/datasets")return new Response(JSON.stringify({total:0,items:[]}),{status:200});
    if(url.pathname==="/api/datasets/"+datasetId)return new Response(JSON.stringify(details),{status:200});
    if(url.pathname==="/api/datasets/"+datasetId+"/metadata")return new Response(JSON.stringify(croissant),{status:200});
    throw new Error("Unexpected API request "+url.href);
  };
  const report=await discoverCommonVoiceV27Targets({
    catalog,fetchImpl,maxPages:1,verifiedLocaleAttestations:[attestation]
  });
  assert.equal(report.matches.some(item=>item.languageTag==="nn-NO"),false);
  assert.equal(report.individualVerificationFailures.length,1);
  assert.equal(report.individualVerificationFailures[0].languageTag,"nn-NO");
  assert.ok(report.summary.missingTargetTags.includes("nn-NO"));
});


test("does not infer a regional tag from a base-language dataset locale in the registry",async()=>{
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const datasetId="regional-mismatch-123456";
  const attestation={
    evidenceKind:"dataset-detail",datasetId,languageTag:"nn-NO",
    datasetLocale:"nn",release:"v27.0",license:"CC0-1.0",
    datasetUrl:"https://mozilladatacollective.com/datasets/"+datasetId
  };
  const requested=[];
  const fetchImpl=async(input)=>{
    const url=new URL(String(input));requested.push(url.href);
    return new Response(JSON.stringify({total:0,items:[]}),{status:200});
  };
  const report=await discoverCommonVoiceV27Targets({
    catalog,fetchImpl,maxPages:1,verifiedLocaleAttestations:[attestation]
  });
  assert.equal(requested.length,1,"the mismatched per-locale attestation must be rejected before details API calls");
  assert.equal(report.matches.some(item=>item.languageTag==="nn-NO"),false);
  assert.equal(report.individualVerificationFailures.length,1);
  assert.match(report.individualVerificationFailures[0].reason,/locale publicado no coincide/u);
  assert.ok(report.summary.missingTargetTags.includes("nn-NO"));
});


test("failed direct verification removes a looser exact-locale catalogue candidate for the same ID",async()=>{
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  const datasetId="mismatch-locale-123456";
  const pageUrl="https://mozilladatacollective.com/datasets/"+datasetId;
  const attestation={
    evidenceKind:"dataset-detail",datasetId,languageTag:"nn-NO",
    datasetLocale:"nn-NO",release:"v27.0",license:"CC0-1.0",datasetUrl:pageUrl
  };
  const details={
    id:datasetId,datasetUrl:pageUrl,locale:"nn",
    licenseAbbreviation:"CC0-1.0",task:"ASR",
    filename:"common-voice-scripted-speech-27-0-nn.tar.gz",sizeBytes:4096,
    name:"Common Voice Norwegian Nynorsk"
  };
  const croissant={
    version:"27.0",inLanguage:"nn",
    license:"https://creativecommons.org/publicdomain/zero/1.0/",
    url:pageUrl
  };
  const fetchImpl=async(input)=>{
    const url=new URL(String(input));
    if(url.pathname==="/api/datasets")return new Response(JSON.stringify({
      total:1,items:[item(datasetId,"nn-NO")]
    }),{status:200});
    if(url.pathname==="/api/datasets/"+datasetId)return new Response(JSON.stringify(details),{status:200});
    if(url.pathname==="/api/datasets/"+datasetId+"/metadata")return new Response(JSON.stringify(croissant),{status:200});
    throw new Error("Unexpected API request "+url.href);
  };
  const report=await discoverCommonVoiceV27Targets({
    catalog,fetchImpl,maxPages:1,verifiedLocaleAttestations:[attestation]
  });
  assert.equal(report.matches.some(value=>value.datasetId===datasetId),false);
  assert.equal(report.individualVerificationFailures.length,1);
  assert.ok(report.summary.missingTargetTags.includes("nn-NO"));
});
