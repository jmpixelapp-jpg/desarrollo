#!/usr/bin/env node
/**
 * Metadata-only scan for individually CC0-licensed PleIAs Parquet shards.
 * It never reads the source text column and never downloads full Parquet files.
 * Every candidate is pinned to the dataset revision and LFS OID from the Hub tree.
 */
import {createHash} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
import {inspectPleiasCommonCorpusLayout} from "./inspect-pleias-common-corpus-layout.mjs";
import {
  createRangeBackedAsyncBuffer, summarizePleiasMetadataRows,
  PLEIAS_SHARD_RESOLVE_BASE, PLEIAS_METADATA_SAMPLE_COLUMNS, MAX_METADATA_SCAN_ROWS
} from "./inspect-pleias-pinned-parquet-shard.mjs";
import {
  PLEIAS_DATASET_API_URL, PLEIAS_DATASET_ID, PLEIAS_DATASET_REVISION,
  classifyPleiasLicense, mapPleiasLanguage
} from "./acquire-pleias-common-corpus.mjs";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
import {assertArea2ExternalDatasetAllowed} from "./external-training-source-policy.mjs";

const OUT=resolve("2/.private-training-corpus/sources/pleias-shard-scan");
const MAX_CANDIDATES=40;
const USER_AGENT="DATA-30-Pleias-CC0-Metadata-Scanner/1.0";
const hash=value=>createHash("sha256").update(value).digest("hex");
const fail=message=>{throw new Error("DATA-30 PleIAs CC0 metadata scan: "+message);};

function selectCandidates(layout){
 const all=[];
 for(const group of layout.smallestFilesByDirectory??[]) all.push(...(group.files??[]).slice(0,2));
 all.push(...(layout.smallestFiles??[]));
 const seen=new Set(),selected=[];
 for(const file of all){
  if(!file||typeof file.path!=="string"||seen.has(file.path))continue;
  seen.add(file.path);
  if(!Number.isSafeInteger(file.sizeBytes)||file.sizeBytes<8||
     typeof file.lfsOid!=="string"||!/^[a-f0-9]{64}$/iu.test(file.lfsOid))continue;
  selected.push(file);
  if(selected.length>=MAX_CANDIDATES)break;
 }
 return selected;
}

async function inspectCandidate(file,catalog,library){
 const url=PLEIAS_SHARD_RESOLVE_BASE+file.path;
 const rangeFile=createRangeBackedAsyncBuffer({url,byteLength:file.sizeBytes});
 const metadata=await library.parquetMetadataAsync(rangeFile);
 const rowCount=Number(metadata.num_rows);
 if(!Number.isSafeInteger(rowCount)||rowCount<1)fail("row count inválido para "+file.path);
 const rowsToScan=Math.min(rowCount,MAX_METADATA_SCAN_ROWS);
 const schema=library.parquetSchema(metadata);
 const schemaColumns=Array.isArray(schema?.children)
  ?schema.children.map(child=>child?.element?.name??child?.name).filter(Boolean):[];
 const required=["identifier","collection","open_type","license","date","title","creator","language"];
 const missing=required.filter(name=>!schemaColumns.includes(name));
 if(missing.length)fail("faltan columnas de metadatos ("+missing.join(", ")+") en "+file.path);
 const selectedColumns=PLEIAS_METADATA_SAMPLE_COLUMNS.filter(name=>schemaColumns.includes(name)||name==="__index_level_0__");
 const rows=await library.parquetReadObjects({
  file:rangeFile,columns:selectedColumns,
  rowStart:0,rowEnd:rowsToScan,includeRowIndex:true
 });
 const summary=summarizePleiasMetadataRows(rows,catalog);
 const cc0ByTag=Object.create(null),cc0ByBase=Object.create(null),rawLicenseCounts=Object.create(null);
 let cc0Rows=0,eligibleCc0Rows=0,cc0WithHttps=0,cc0WithTitleCreator=0;
 let cc0ExactTagRows=0;
 for(const row of rows){
  if(!row||row.open_type!=="Open Culture")continue;
  const license=classifyPleiasLicense(typeof row.license==="string"?row.license.trim():"");
  if(license.licenseId!=="cc0-1.0"||!license.accepted)continue;
  cc0Rows++;
  const licenseKey=typeof row.license==="string"?row.license.trim():"(missing)";
  rawLicenseCounts[licenseKey]=(rawLicenseCounts[licenseKey]??0)+1;
  const identifier=typeof row.identifier==="string"?row.identifier.trim():"";
  const hasHttps=/^https:\/\//iu.test(identifier);
  if(hasHttps)cc0WithHttps++;
  const hasTitleCreator=typeof row.title==="string"&&!!row.title.trim()&&
   typeof row.creator==="string"&&!!row.creator.trim();
  if(hasTitleCreator)cc0WithTitleCreator++;
  const mapped=mapPleiasLanguage(typeof row.language==="string"?row.language.trim():"",catalog);
  if(!mapped||!hasHttps||!hasTitleCreator)continue;
  eligibleCc0Rows++;
  cc0ByTag[mapped.languageTag]=(cc0ByTag[mapped.languageTag]??0)+1;
  cc0ByBase[mapped.baseLanguage]=(cc0ByBase[mapped.baseLanguage]??0)+1;
  if(mapped.languageTagWasExact&&mapped.languageTag!==mapped.baseLanguage)cc0ExactTagRows++;
 }
 const exactTags=Object.keys(cc0ByTag).sort();
 const regionalTags=exactTags.filter(tag=>catalog.targets.find(item=>item.languageTag===tag)?.baseLanguage!==tag);
 return {
  path:file.path,sizeBytes:file.sizeBytes,lfsOid:file.lfsOid,
  rowCount,metadataRowsScanned:rows.length,metadataScanComplete:rows.length===rowCount,
  rangeBytesTransferred:rangeFile.transferredBytes,rangeRequests:rangeFile.requestCount,
  openCultureRows:summary.openCultureRows,
  cc0Rows,eligibleCc0Rows,cc0WithHttps,cc0WithTitleCreator,
  cc0ExactRegionalRows:cc0ExactTagRows,
  cc0ExactTagCount:exactTags.length,cc0ExactTags:exactTags,
  cc0RegionalTags:regionalTags,cc0BaseLanguageCount:Object.keys(cc0ByBase).length,
  cc0BaseLanguages:Object.keys(cc0ByBase).sort(),
  cc0RowsByTag:cc0ByTag,cc0RowsByBase:cc0ByBase,
  rawCc0LicenseLabels:rawLicenseCounts,
  metadataLicenseCounts:summary.openCultureLicenses,
  metadataOnly:true,sourceTextRead:false,
  candidateLfsSha256Verified:false
 };
}

async function main(){
 if(process.argv.slice(2).includes("--help")){
  process.stdout.write("Metadata-only scan of pinned PleIAs Parquet shard candidates for individual CC0-1.0 rows. No source text is read.\\n");
  return;
 }
 assertArea2ExternalDatasetAllowed("pleias-common-corpus","metadata-review");
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const layout=await inspectPleiasCommonCorpusLayout();
 if(layout.datasetRevision!==PLEIAS_DATASET_REVISION||!layout.treePaginationComplete)fail("el árbol del dataset no está fijado y completo.");
 const candidates=selectCandidates(layout);
 if(!candidates.length)fail("no hay candidatos Parquet con tamaño y LFS OID verificables.");
 const library=await import("hyparquet");
 const results=[],errors=[];
 for(const file of candidates){
  try{results.push(await inspectCandidate(file,catalog,library));}
  catch(error){errors.push({path:file.path,error:String(error?.message??error).slice(0,400)});}
 }
 results.sort((a,b)=>
  (b.cc0ExactTagCount-a.cc0ExactTagCount)||
  (b.cc0BaseLanguageCount-a.cc0BaseLanguageCount)||
  (b.eligibleCc0Rows-a.eligibleCc0Rows)||
  (a.sizeBytes-b.sizeBytes)
 );
 const eligible=results.filter(item=>item.eligibleCc0Rows>0);
 const report={
  status:eligible.length?"PLEIAS_CC0_SHARD_CANDIDATES_FOUND":"NO_CC0_CANDIDATE_IN_SCANNED_SAMPLE",
  datasetId:PLEIAS_DATASET_ID,datasetRevision:PLEIAS_DATASET_REVISION,
  datasetApiUrl:PLEIAS_DATASET_API_URL,
  treePaginationComplete:layout.treePaginationComplete,
  treePageCount:layout.treePageCount,treeEntryCount:layout.treeEntryCount,
  totalParquetFiles:layout.parquetFileCount,
  candidatesSelected:candidates.length,candidatesScanned:results.length,
  eligibleCc0CandidateCount:eligible.length,
  targetBaseLanguageCount:catalog.baseLanguageCount,targetTagCount:catalog.targetVariantCount,
  candidates:results,scanErrors:errors,
  metadataOnly:true,sourceTextDownloaded:false,trainingCorpusCreated:false,
  selectionRule:"Only individual CC0-1.0 rows with Open Culture type, HTTPS source identifier, title, creator and a mapped DATA-30 tag qualify. No US-only public-domain rows are accepted.",
  nextAction:eligible.length
   ?"Pin the best eligible shard(s), full-download and verify each complete LFS SHA-256, then import only the qualifying CC0 rows."
   :"Expand the metadata-only scan to additional shards/directories; do not relax the CC0-only or source-URL requirements."
 };
 await mkdir(OUT,{recursive:true,mode:0o700});
 await writeFile(join(OUT,"CC0-SHARD-CANDIDATES.json"),JSON.stringify(report,null,2)+"\\n",{mode:0o600});
 process.stdout.write(JSON.stringify({...report,outputDirectory:"private"},null,2)+"\\n");
}
main().catch(error=>{process.stderr.write("DATA-30 PLEIAS CC0 METADATA SCAN FAILED: "+(error?.stack??String(error))+"\\n");process.exitCode=1;});
