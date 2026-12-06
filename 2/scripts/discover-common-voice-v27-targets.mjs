#!/usr/bin/env node
/**
 * DATA-190 — discover exact Common Voice Scripted Speech v27.0 locales
 * through the public Mozilla Data Collective API.
 *
 * This script reads metadata only. It does not request download URLs,
 * accept terms, download archives, retrieve source text or change coverage gates.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const API_BASE="https://mozilladatacollective.com/api/";
const PAGE_SIZE=100;
const MAX_PAGES=20;

function fail(message){throw new Error("DATA-190 MDC discovery: "+message);}
export function buildMdcCatalogSearchUrl(page=1){
  if(!Number.isSafeInteger(page)||page<1||page>MAX_PAGES)throw new RangeError("page fuera de rango.");
  const url=new URL("datasets",API_BASE);
  url.searchParams.set("q","Common Voice Scripted Speech 27.0");
  url.searchParams.set("task","ASR");
  url.searchParams.set("license","CC0-1.0");
  url.searchParams.set("format","MP3");
  url.searchParams.set("limit",String(PAGE_SIZE));
  url.searchParams.set("page",String(page));
  return url;
}
function isDatasetDetail(item){
  const description=[item?.name,item?.shortDescription,item?.longDescription,item?.slug]
    .filter(value=>typeof value==="string").join(" ");
  return /common\s*voice/i.test(description)&&/27(?:\.0)?/u.test(description);
}
function validateCatalogItem(item){
  if(!item||typeof item!=="object"||Array.isArray(item)||
     typeof item.id!=="string"||!/^[A-Za-z0-9_-]{8,100}$/u.test(item.id)||
     item.licenseAbbreviation!=="CC0-1.0"||item.task!=="ASR"||
     typeof item.datasetUrl!=="string"||typeof item.filename!=="string"||
     !item.filename.endsWith(".tar.gz")||!Number.isSafeInteger(Number(item.sizeBytes))||
     Number(item.sizeBytes)<=0||!isDatasetDetail(item)){
    return null;
  }
  let page;
  try{page=new URL(item.datasetUrl);}catch{return null;}
  if(page.protocol!=="https:"||page.hostname!=="mozilladatacollective.com"||
     page.pathname!=="/datasets/"+item.id||page.search||page.hash)return null;
  return Object.freeze({
    datasetId:item.id,datasetName:String(item.name??item.shortDescription??""),
    datasetUrl:page.href,locale:typeof item.locale==="string"?item.locale:null,
    license:"CC0-1.0",task:"ASR",release:"v27.0",
    packageBytes:Number(item.sizeBytes),filename:item.filename,
    metadataStatus:"published-metadata-match"
  });
}
export async function discoverCommonVoiceV27Targets({
  catalog=null,fetchImpl=fetch,maxPages=MAX_PAGES
}={}){
  const targetCatalog=catalog??await loadArea2SourceCorpusTargetCatalog();
  if(!Array.isArray(targetCatalog.targets)||targetCatalog.targets.length!==97||
     !(targetCatalog.packages instanceof Map)||targetCatalog.packages.size!==30){
    fail("se exige catálogo exacto 30/97.");
  }
  if(!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>MAX_PAGES)throw new RangeError("maxPages fuera de rango.");
  const targets=new Map(targetCatalog.targets.map(target=>[target.languageTag,target.baseLanguage]));
  const byId=new Map();
  let advertisedTotal=null;
  let requestCount=0;
  for(let page=1;page<=maxPages;page+=1){
    const url=buildMdcCatalogSearchUrl(page);
    url.searchParams.set("limit",String(PAGE_SIZE));
    const response=await fetchImpl(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(30000)});
    requestCount+=1;
    if(!response.ok){
      const retryAfter=response.headers?.get?.("retry-after");
      fail("MDC catálogo devolvió HTTP "+response.status+
        (response.status===429?"; Retry-After="+String(retryAfter??"not-provided"):"")+
        ". No se descargó ni procesó ningún corpus.");
    }
    let body;
    try{body=await response.json();}catch{fail("MDC catálogo devolvió JSON inválido.");}
    if(!body||!Array.isArray(body.items)||!Number.isSafeInteger(body.total)||body.total<0){
      fail("respuesta de catálogo no cumple items/total.");
    }
    if(advertisedTotal===null)advertisedTotal=body.total;
    if(body.total!==advertisedTotal)fail("el total del catálogo cambió durante la paginación; repetir descubrimiento.");
    for(const raw of body.items){
      const detail=validateCatalogItem(raw);
      if(!detail)continue;
      const previous=byId.get(detail.datasetId);
      if(previous&&JSON.stringify(previous)!==JSON.stringify(detail)){
        fail("metadata contradictoria para datasetId "+detail.datasetId+".");
      }
      byId.set(detail.datasetId,detail);
    }
    if(body.items.length===0||(page*PAGE_SIZE)>=advertisedTotal)break;
    if(page===maxPages&&page*PAGE_SIZE<advertisedTotal){
      fail("se alcanzó el máximo de páginas antes de completar el catálogo; no declarar cobertura.");
    }
  }
  const matches=[],unmapped=[];
  for(const dataset of byId.values()){
    if(dataset.locale&&targets.has(dataset.locale)){
      matches.push(Object.freeze({
        ...dataset,baseLanguage:targets.get(dataset.locale),languageTag:dataset.locale,
        termsReviewRequired:true,accountAccessRequired:true,
        approvedForDownload:false,downloaded:false,imported:false,trainingRecords:0
      }));
    }else{
      unmapped.push(Object.freeze({
        datasetId:dataset.datasetId,locale:dataset.locale,datasetName:dataset.datasetName,
        reason:dataset.locale===null?"missing-exact-locale":"locale-not-in-97-target-catalog"
      }));
    }
  }
  matches.sort((a,b)=>a.languageTag.localeCompare(b.languageTag)||a.datasetId.localeCompare(b.datasetId));
  unmapped.sort((a,b)=>String(a.locale??"").localeCompare(String(b.locale??""))||a.datasetId.localeCompare(b.datasetId));
  const counts=new Map();
  for(const item of matches)counts.set(item.languageTag,(counts.get(item.languageTag)??0)+1);
  const targetStatus=targetCatalog.targets.map(target=>Object.freeze({
    baseLanguage:target.baseLanguage,languageTag:target.languageTag,
    publishedMetadataMatchCount:counts.get(target.languageTag)??0,
    status:(counts.get(target.languageTag)??0)===0?"missing-from-this-catalog-search":
      (counts.get(target.languageTag)===1?"one-published-metadata-match":"multiple-matches-require-review")
  }));
  const representedTags=targetStatus.filter(item=>item.publishedMetadataMatchCount>0).map(item=>item.languageTag);
  const representedLanguages=[...new Set(targetStatus.filter(item=>item.publishedMetadataMatchCount>0).map(item=>item.baseLanguage))].sort();
  return Object.freeze({
    schemaVersion:"1.0.0",reportId:"DATA190-COMMON-VOICE-V27-EXACT-TARGET-DISCOVERY",
    generatedAt:new Date().toISOString(),source:"Mozilla Data Collective public REST API",
    query:{release:"v27.0",datasetFamily:"Scripted Speech",task:"ASR",license:"CC0-1.0",exactLocaleMatching:true},
    discovery:{requestCount,pagesRead:requestCount,advertisedResultTotal:advertisedTotal??0,validatedDatasetMetadataCount:byId.size},
    target:{baseLanguageCount:30,targetVariantCount:97},
    summary:{
      exactTargetTagMetadataMatchCount:matches.length,
      representedBaseLanguageCount:representedLanguages.length,
      representedTargetTagCount:representedTags.length,
      missingBaseLanguages:[...targetCatalog.packages.keys()].filter(language=>!representedLanguages.includes(language)).sort(),
      missingTargetTags:targetStatus.filter(item=>item.status==="missing-from-this-catalog-search").map(item=>item.languageTag),
      tagsWithMultipleDatasetMatches:targetStatus.filter(item=>item.status==="multiple-matches-require-review").map(item=>item.languageTag),
      allTargetsHaveMetadataMatch:targetStatus.every(item=>item.publishedMetadataMatchCount>0),
      importCount:0,downloadCount:0,trainingRecordCount:0
    },
    interpretation:{
      metadataIsNotDownload:true,metadataIsNotTermsAcceptance:true,
      metadataIsNotImportReceipt:true,metadataIsNotTrainingReceipt:true,
      variantsRequireExactLocaleMatch:true,
      allMatchesAwaitTermsAndAccessReview:true,
      sourceTextIncluded:false
    },
    matches,unmappedCandidates:unmapped,targetStatus,
    policy:{trainingOnly:true,data30InventoryEffect:"none",productRuntimeIntake:false,gateEffect:"none"}
  });
}
function parseArgs(argv){
  const options={};
  for(let i=0;i<argv.length;i+=1){
    const flag=argv[i];
    if(flag==="--help"){options.help=true;continue;}
    const value=argv[i+1];
    if(!value||value.startsWith("--"))fail("falta valor para "+flag+".");
    if(flag==="--output")options.output=resolve(value);
    else fail("argumento no reconocido: "+flag+".");
    i+=1;
  }
  return options;
}
export async function main(argv=process.argv.slice(2)){
  const args=parseArgs(argv);
  if(args.help){
    process.stdout.write("DATA-190 — metadata-only discovery de locales Common Voice v27\nUso: node scripts/discover-common-voice-v27-targets.mjs [--output PATH]\nNo descarga datos ni solicita autenticación.\n");
    return 0;
  }
  const report=await discoverCommonVoiceV27Targets();
  if(args.output){
    await mkdir(dirname(args.output),{recursive:true});
    await writeFile(args.output,JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});
  }
  process.stdout.write(JSON.stringify({
    requestCount:report.discovery.requestCount,
    candidates:report.summary.exactTargetTagMetadataMatchCount,
    representedBaseLanguages:report.summary.representedBaseLanguageCount,
    representedTargetTags:report.summary.representedTargetTagCount,
    missingBaseLanguages:report.summary.missingBaseLanguages,
    missingTargetTags:report.summary.missingTargetTags,
    multipleMatches:report.summary.tagsWithMultipleDatasetMatches,
    output:args.output??null
  },null,2)+"\n");
  return 0;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:"DATA-190 error desconocido.")+"\n");
    process.exitCode=1;
  });
}
