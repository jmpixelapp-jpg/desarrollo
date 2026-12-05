#!/usr/bin/env node
import {createHash} from "node:crypto";
import {execFile as execCb} from "node:child_process";
import {chmod,mkdir,mkdtemp,readFile,readdir,realpath,rm,stat,writeFile} from "node:fs/promises";
import path from "node:path";
import {tmpdir} from "node:os";
import {promisify} from "node:util";
import {fileURLToPath,pathToFileURL} from "node:url";
import {LANGUAGE_CATALOG,processLanguageDocument} from "../dist/index.js";
import {addCharacterNgramRecord,createCharacterNgramAccumulator,finalizeCharacterNgramModel,scoreTextWithCharacterNgramProfiles} from "./train-character-ngram-profiles.mjs";
import {assertLicensedTrainingSource,EXTERNAL_CORPUS_POLICY_ID} from "./external-corpus-policy.mjs";

const execFile=promisify(execCb);
const AREA=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const REPO=path.resolve(AREA,"..");
const REGISTRY=path.join(AREA,"data","external-corpus","authorized-literature-sources-v1.json");
const MCM="tideswellgroup/multilingual-classics-markdown";
const PIN="9b46e42725b2a7409d057eed93498682a3801099";
const MIN=4000,DEFAULT_MAX=120000;
const LANGS=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const HOSTS=new Set(["raw.githubusercontent.com","www.gutenberg.org","gutenberg.org","upload.wikimedia.org","commons.wikimedia.org","id.wikisource.org","www.wipo.int"]);
function fail(message,code="LICENSED_LITERATURE_RUNTIME30_FAILED"){throw Object.assign(new Error(message),{code});}
function hash(value){return createHash("sha256").update(value).digest("hex");}
function nameTokens(value){return String(value).normalize("NFC").toLocaleLowerCase("und").match(/[\p{L}\p{M}\p{N}]+/gu)??[];}
export function authorIdentityMatches(pageText,expectedAuthor){
 const observed=nameTokens(pageText),expected=nameTokens(expectedAuthor),used=new Set();
 if(expected.length===0)return false;
 for(const token of expected){
  const match=observed.findIndex((candidate,index)=>!used.has(index)&&
   (token.length===1?candidate.startsWith(token):candidate===token));
  if(match<0)return false;
  used.add(match);
 }
 return true;
}
function within(parent,candidate){const r=path.relative(path.resolve(parent),path.resolve(candidate));return r===""||(r!==".."&&!r.startsWith(".."+path.sep)&&!path.isAbsolute(r));}
export function parseOptions(args){
 const m=new Map();for(const arg of args){const x=/^--(output-dir|max-code-points)=(.*)$/u.exec(arg);if(!x||m.has(x[1]))fail("Invalid option: "+arg,"INVALID_ARGUMENT");m.set(x[1],x[2]);}
 const dir=m.get("output-dir");if(!dir?.trim())fail("Use --output-dir=PRIVATE_PATH.","INVALID_ARGUMENT");
 const max=m.has("max-code-points")?Number(m.get("max-code-points")):DEFAULT_MAX;
 if(!Number.isSafeInteger(max)||max<MIN||max>500000)fail("Invalid max-code-points.","INVALID_ARGUMENT");
 return {outputDir:path.resolve(dir),maxCodePoints:max};
}
function safeUrl(value){let u;try{u=new URL(value);}catch{fail("Invalid source URL.","SOURCE_URL_INVALID");}if(u.protocol!=="https:"||!HOSTS.has(u.hostname))fail("Host not allowlisted: "+u.hostname,"SOURCE_HOST_NOT_ALLOWLISTED");}
async function getBytes(url,label,max=12*1024*1024,deps={}){
 safeUrl(url);const response=await (deps.fetchImpl??fetch)(url,{redirect:"follow",signal:AbortSignal.timeout(90000),headers:{accept:"*/*","user-agent":"MotorLiterario-RUNTIME30/1.0"}});
 if(!response.ok)fail(label+" HTTP "+response.status,"SOURCE_HTTP_"+response.status);safeUrl(response.url||url);
 const bytes=new Uint8Array(await response.arrayBuffer());if(!bytes.length||bytes.length>max)fail(label+" size invalid.","SOURCE_SIZE_INVALID");return bytes;
}
async function getText(url,label,max=12*1024*1024,deps={}){const bytes=await getBytes(url,label,max,deps);let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail(label+" is not UTF-8.","SOURCE_ENCODING_INVALID");}return {bytes,text};}
function htmlText(v){return String(v).replace(/<script\b[\s\S]*?<\/script>/giu," ").replace(/<style\b[\s\S]*?<\/style>/giu," ").replace(/<[^>]+>/gu," ").replace(/&nbsp;/giu," ").replace(/&amp;/giu,"&").replace(/&quot;/giu,'"').replace(/&#39;|&apos;/giu,"'").replace(/&lt;/giu,"<").replace(/&gt;/giu,">").replace(/\s+/gu," ").trim();}
export function stripMarkdownFrontmatter(v){return String(v).replace(/^\uFEFF/u,"").replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n)?/u,"").replace(/<!--[\s\S]*?-->/gu," ").replace(/!\[[^\]]*\]\([^)]+\)/gu," ").replace(/\[([^\]]+)\]\([^)]+\)/gu,"$1").replace(/^#{1,6}\s*/gmu,"").replace(/^\s*[-*_]{3,}\s*$/gmu," ").replace(/(?:\*\*|__|[*_])/gu,"").replace(/[ \t]+/gu," ").replace(/\n{3,}/gu,"\n\n").trim();}
export function stripProjectGutenberg(v){const s=String(v).replace(/^\uFEFF/u,"");const a=/\*{3}\s*START OF (?:THE )?PROJECT GUTENBERG EBOOK[^\n]*\*{3}/iu.exec(s);if(!a)fail("Gutenberg start marker missing.","SOURCE_FORMAT_INVALID");const r=s.slice(a.index+a[0].length);const b=/\*{3}\s*END OF (?:THE )?PROJECT GUTENBERG EBOOK/iu.exec(r);if(!b)fail("Gutenberg end marker missing.","SOURCE_FORMAT_INVALID");return r.slice(0,b.index).trim();}
export function sampleTextEvenly(v,max=DEFAULT_MAX){if(!Number.isSafeInteger(max)||max<MIN)fail("Sample too small.","INVALID_ARGUMENT");const p=Array.from(String(v).replace(/\u0000/gu,"").trim());if(p.length<=max)return p.join("");const n=8,k=Math.floor((max-(n-1))/n),out=[];for(let i=0;i<n;i++){const s=Math.floor(i/(n-1)*(p.length-k));out.push(p.slice(s,s+k).join(""));}return out.join("\n");}
export function splitTrainingHoldout(v){const p=Array.from(String(v)),n=Math.floor(p.length*.8);if(n<1||n>=p.length)fail("Source too short for holdout.","SOURCE_TEXT_TOO_SHORT");return {trainingText:p.slice(0,n).join(""),holdoutText:p.slice(n).join(""),totalCodePoints:p.length,trainingCodePoints:n,holdoutCodePoints:p.length-n};}
function fm(v){const m=/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(v);if(!m)fail("Missing work frontmatter.","SOURCE_METADATA_MISSING");return m[1];}
function yaml(v,k){const s=v.split(/\r?\n/u).find(x=>x.startsWith(k+":"));if(!s)return null;const z=s.slice(k.length+1).trim();return ((z.startsWith('"')&&z.endsWith('"'))||(z.startsWith("'")&&z.endsWith("'")))?z.slice(1,-1):z;}
function mcmUrl(s){return "https://raw.githubusercontent.com/"+MCM+"/"+PIN+"/"+s.path.split("/").map(encodeURIComponent).join("/");}
async function cc0Proof(deps){const base="https://raw.githubusercontent.com/"+MCM+"/"+PIN+"/";const [l,m]=await Promise.all([getText(base+"LICENSE-CONTENT.md","CC0 licence",200000,deps),getText(base+"manifest.json","CC0 manifest",2000000,deps)]);if(!l.text.includes("CC0 1.0 Universal Public Domain Dedication")||!l.text.includes("Every **work** under")||!l.text.includes("public domain in the United States"))fail("CC0 and per-work PD are not proven.","SOURCE_LICENSE_UNVERIFIED");const manifest=JSON.parse(m.text);if(manifest.corpus!=="multilingual-classics-markdown"||manifest.books?.length!==144)fail("Pinned corpus manifest mismatch.","SOURCE_MANIFEST_INVALID");return {manifest,manifestSha256:hash(m.bytes),licenceSha256:hash(l.bytes)};}
async function acquireCc0(s,proof,deps){
 assertLicensedTrainingSource(s);const item=proof.manifest.books.find(x=>x.path===s.path);
 if(!item||item.title!==s.title||item.author!==s.author||item.locale!==s.locale||item.license!=="Public domain in the United States"||item.sacred_text===true)fail("Book does not match pinned per-work manifest: "+s.sourceId,"SOURCE_MANIFEST_MISMATCH");
 if(/CC\s*BY|CC-BY|editorial layer.*subsist|transcription layer.*subsist/iu.test(String(item.source_note??"")))fail("Editorial rights exception in book source note.","SOURCE_LICENSE_DENIED");
 const f=await getText(mcmUrl(s),s.sourceId,12*1024*1024,deps),meta=fm(f.text);
 if(yaml(meta,"license")!=="Public domain in the United States"||yaml(meta,"language")?.split("-")[0]!==s.languageBase||yaml(meta,"title")!==s.title||yaml(meta,"author")!==s.author)fail("Downloaded book frontmatter differs from allowlist.","SOURCE_METADATA_MISMATCH");
 if(/CC\s*BY|CC-BY|editorial layer.*subsist|transcription layer.*subsist/iu.test(yaml(meta,"source_note")??""))fail("Book frontmatter records excluded editorial rights.","SOURCE_LICENSE_DENIED");
 const text=stripMarkdownFrontmatter(f.text);return {text,rawSha256:hash(f.bytes),textSha256:hash(new TextEncoder().encode(text)),rawBytes:f.bytes.length,license:"CC0-1.0",sourceUrl:mcmUrl(s),proofUrl:s.licenseProofUrl,ocr:null};
}
async function acquireGutenberg(s,deps){
 assertLicensedTrainingSource(s);const page=await getText(s.rightsProofUrl,s.sourceId+" rights",1500000,deps),proof=htmlText(page.text);
 if(!proof.includes(s.title)||!authorIdentityMatches(proof,s.author)||!proof.includes(s.expectedLanguage)||!/Public domain in the USA/iu.test(proof))fail("Project Gutenberg rights page is insufficient for "+s.sourceId+".","SOURCE_LICENSE_UNVERIFIED");
 const f=await getText(s.sourceUrl,s.sourceId,12*1024*1024,deps),text=stripProjectGutenberg(f.text);return {text,rawSha256:hash(f.bytes),textSha256:hash(new TextEncoder().encode(text)),rawBytes:f.bytes.length,license:"Public domain in the USA",sourceUrl:s.sourceUrl,proofUrl:s.rightsProofUrl,ocr:null};
}
async function acquireIndonesian(s,deps){
 assertLicensedTrainingSource(s);const [rp,ap,lp]=await Promise.all([getText(s.rightsProofUrl,"Indonesian Commons rights",2000000,deps),getText(s.authorProofUrl,"Indonesian author",1500000,deps),getText(s.lawProofUrl,"Indonesian copyright law",2000000,deps)]);
 const r=htmlText(rp.text),a=htmlText(ap.text),l=htmlText(lp.text);
 if(!/Public domain in Indonesia/iu.test(r)||!/Article 58/iu.test(r)||!a.includes("Merari Siregar")||!a.includes("1941")||!(/70/.test(l)&&/(death|meninggal)/iu.test(l)))fail("Indonesian work rights/author term not verified.","SOURCE_LICENSE_UNVERIFIED");
 const pdf=await getBytes(s.sourceUrl,s.sourceId,15*1024*1024,deps);if(new TextDecoder().decode(pdf.slice(0,5))!=="%PDF-")fail("Indonesian source is not a PDF.","SOURCE_SCAN_INVALID");
 const dir=await mkdtemp(path.join(tmpdir(),"runtime30-id-"));
 try{
  await chmod(dir,0o700);const pdfPath=path.join(dir,"source.pdf"),prefix=path.join(dir,"page");await writeFile(pdfPath,pdf,{flag:"wx",mode:0o600});
  const info=await execFile("pdfinfo",[pdfPath],{encoding:"utf8",maxBuffer:1000000}),count=/^Pages:\s*(\d+)/mu.exec(info.stdout);
  if(!count||Number(count[1])<s.pdfPageRange.to)fail("Insufficient pages for Indonesian OCR.","SOURCE_SCAN_INCOMPLETE");
  await execFile("pdftoppm",["-f",String(s.pdfPageRange.from),"-l",String(s.pdfPageRange.to),"-r","140","-jpeg",pdfPath,prefix],{encoding:"utf8",maxBuffer:1000000});
  const images=(await readdir(dir)).filter(x=>/^page-\d+\.jpg$/u.test(x)).sort((a,b)=>Number(a.match(/\d+/u)[0])-Number(b.match(/\d+/u)[0]));
  if(images.length!==s.pdfPageRange.to-s.pdfPageRange.from+1)fail("OCR conversion incomplete.","SOURCE_SCAN_INCOMPLETE");
  const texts=new Array(images.length);let cursor=0;await Promise.all(Array.from({length:2},async()=>{while(cursor<images.length){const i=cursor++;const o=await execFile("tesseract",[path.join(dir,images[i]),"stdout","-l",s.ocrLanguage,"--psm","6"],{encoding:"utf8",maxBuffer:4000000});texts[i]=o.stdout;}}));
  const text=texts.join("\n").replace(/\f/gu,"\n").trim();if(Array.from(text).length<MIN)fail("Indonesian OCR text too short.","SOURCE_TEXT_TOO_SHORT");
  const v=await execFile("tesseract",["--version"],{encoding:"utf8",maxBuffer:100000});
  return {text,rawSha256:hash(pdf),textSha256:hash(new TextEncoder().encode(text)),rawBytes:pdf.length,license:"Public domain in Indonesia",sourceUrl:s.sourceUrl,proofUrl:s.rightsProofUrl,ocr:{engine:"Tesseract",version:v.stdout.split("\n")[0],languageModel:s.ocrLanguage,pageRange:s.pdfPageRange,unreviewed:true}};
 }finally{await rm(dir,{recursive:true,force:true});}
}
async function acquire(s,p,deps){if(s.sourceType==="cc0-repository-file")return acquireCc0(s,p,deps);if(s.sourceType==="project-gutenberg")return acquireGutenberg(s,deps);if(s.sourceType==="commons-public-domain-scan")return acquireIndonesian(s,deps);fail("Source type is not allowlisted.","SOURCE_NOT_ALLOWLISTED");}
async function ensureOutput(dir){if(within(REPO,dir))fail("Output must be outside repository.","OUTPUT_PATH_IN_REPOSITORY");await mkdir(dir,{recursive:true,mode:0o700});if(await realpath(dir)!==path.resolve(dir))fail("Output path cannot be symlink.","OUTPUT_PATH_SYMLINK");await chmod(dir,0o700);const s=await stat(dir);if(!s.isDirectory()||(process.platform!=="win32"&&(s.mode&0o077)!==0))fail("Output directory must be private.","OUTPUT_NOT_PRIVATE");}
async function writePrivate(file,value){await writeFile(file,JSON.stringify(value,null,2)+"\n",{flag:"wx",mode:0o600});}
export function executeRuntimeOnRealText(languageBase,value){const sample=Array.from(String(value)).slice(0,12000).join("");const result=processLanguageDocument({projectId:"runtime30-real-text-validation",documentId:"pd-"+languageBase,revision:1,fileName:"licensed-source.txt",bytes:new TextEncoder().encode(sample),languageTag:languageBase});if(result.status==="rejected"||result.status==="unavailable")fail("Runtime rejected real text for "+languageBase,"RUNTIME_REJECTED_REAL_TEXT");if(result.source?.reconstructionExact!==true)fail("Exact reconstruction failed for "+languageBase,"RUNTIME_RECONSTRUCTION_FAILED");return {status:result.status,reconstructionExact:true,codePointsSubmitted:Array.from(sample).length};}
async function loadRegistry(deps){const reg=deps.registry??JSON.parse(await readFile(REGISTRY,"utf8"));if(reg?.schemaVersion!=="1.0.0"||reg.registryId!=="RUNTIME-30-LICENSED-LITERATURE-2026-12-05"||reg.policyId!==EXTERNAL_CORPUS_POLICY_ID||reg.requiredLanguageCount!==30||reg.sources?.length!==30)fail("Owner source registry invalid.","SOURCE_REGISTRY_INVALID");const langs=reg.sources.map(x=>x.languageBase);if(new Set(langs).size!==30||LANGS.some((x,i)=>langs[i]!==x))fail("Registry must contain the exact ordered 30 base languages.","SOURCE_LANGUAGE_COVERAGE_INVALID");const catalog=new Set(LANGUAGE_CATALOG.map(x=>x.tag));for(const s of reg.sources){assertLicensedTrainingSource(s);if(!catalog.has(s.languageBase))fail("Language is not in runtime catalog: "+s.languageBase,"RUNTIME_LANGUAGE_CATALOG_MISMATCH");}return reg;}
function evaluate(model,items){const cases=items.map(x=>{const ranked=scoreTextWithCharacterNgramProfiles(model,x.text).filter(v=>Number.isFinite(v.score)).sort((a,b)=>b.score-a.score||a.languageBase.localeCompare(b.languageBase));const top3=ranked.slice(0,3).map(v=>v.languageBase);return {languageBase:x.languageBase,top1:ranked[0]?.languageBase??null,top3,top1Correct:ranked[0]?.languageBase===x.languageBase,top3Correct:top3.includes(x.languageBase)};});const one=cases.filter(x=>x.top1Correct).length,three=cases.filter(x=>x.top3Correct).length;return {method:"within-document-80-20-holdout",languages:cases.length,top1Correct:one,top1Accuracy:Number((one/cases.length).toFixed(6)),top3Correct:three,top3Recall:Number((three/cases.length).toFixed(6)),independentGoldValidation:false,humanAdjudication:false,cases};}
export async function trainApprovedLiteratureRuntime30(options,deps={}){
 await ensureOutput(options.outputDir);const registry=await loadRegistry(deps),proof=deps.cc0Proof??await cc0Proof(deps),acc=createCharacterNgramAccumulator(),holdouts=[],sources=[],runtime=[];let bytes=0,points=0,train=0,hold=0;
 for(const s of registry.sources){const got=await acquire(s,proof,deps),sample=sampleTextEvenly(got.text,options.maxCodePoints??DEFAULT_MAX),split=splitTrainingHoldout(sample);if(split.totalCodePoints<MIN)fail("Source sample too short for "+s.languageBase,"SOURCE_TEXT_TOO_SHORT");addCharacterNgramRecord(acc,{languageBase:s.languageBase,sourceLanguageCode:s.iso6393,text:split.trainingText,source:s.sourceId,license:got.license});const check=executeRuntimeOnRealText(s.languageBase,sample);holdouts.push({languageBase:s.languageBase,text:split.holdoutText});runtime.push({languageBase:s.languageBase,...check});sources.push({languageBase:s.languageBase,languageName:s.languageName,sourceId:s.sourceId,title:s.title,author:s.author,locale:s.locale??s.expectedLanguage??s.languageBase,sourceType:s.sourceType,sourceUrl:got.sourceUrl,rightsProofUrl:got.proofUrl,license:got.license,jurisdiction:s.rightsJurisdiction??"United States",rawSourceSha256:got.rawSha256,normalizedTextSha256:got.textSha256,rawSourceBytes:got.rawBytes,sampledCodePoints:split.totalCodePoints,trainingCodePoints:split.trainingCodePoints,holdoutCodePoints:split.holdoutCodePoints,ocr:got.ocr??null});bytes+=got.rawBytes;points+=split.totalCodePoints;train+=split.trainingCodePoints;hold+=split.holdoutCodePoints;}
 if(acc.totalRecords!==30||acc.languages.size!==30)fail("Statistical profile did not cover all 30 languages.","TRAINING_LANGUAGE_COVERAGE_INCOMPLETE");
 const provenance={registryId:registry.registryId,policyId:registry.policyId,sources:sources.map(({languageBase,sourceId,rawSourceSha256,normalizedTextSha256,license})=>({languageBase,sourceId,rawSourceSha256,normalizedTextSha256,license}))};
 const provenanceSha=hash(new TextEncoder().encode(JSON.stringify(provenance))),base=finalizeCharacterNgramModel(acc,{alpha:0.1,manifestSha256:provenanceSha}),evaluation=evaluate(base,holdouts);
 const model={...base,trainingPurpose:"private-runtime30-character-ngram-statistical-baseline",ownerPolicyId:registry.policyId,provenanceSha256:provenanceSha,evaluation,sources,privacy:{...base.privacy,rawSourceTextPersisted:false,rawSourceTextPrinted:false,rawSourceTextUploaded:false},limitations:[...base.limitations,"This is a statistical character n-gram profile, not an LLM.","The holdout is from the same documents and is not independent gold validation.","Runtime checks verify real-text ingestion and exact reconstruction, not complete linguistic understanding.","Indonesian text is OCR-derived and unreviewed."]};
 const modelPath=path.join(options.outputDir,"runtime-30-approved-literature-character-profile.json"),reportPath=path.join(options.outputDir,"runtime-30-approved-literature-acquisition-report.json"),modelText=JSON.stringify(model,null,2)+"\n",modelSha=hash(new TextEncoder().encode(modelText));
 const report={schemaVersion:"runtime30-approved-literature-report/1.0.0",status:"acquired-and-trained-30-language-statistical-baseline",createdAt:new Date().toISOString(),policyId:registry.policyId,registryId:registry.registryId,targetLanguages:30,languagesWithAcquiredText:sources.length,languagesTrained:model.languageCount,trainingRecords:acc.totalRecords,totalSourceBytes:bytes,totalSampledCodePoints:points,trainingCodePoints:train,holdoutCodePoints:hold,runtimeDocumentsAccepted:runtime.filter(x=>x.reconstructionExact).length,runtimeReconstructionFailures:runtime.filter(x=>!x.reconstructionExact).length,withinDocumentHoldoutTop1Accuracy:evaluation.top1Accuracy,withinDocumentHoldoutTop3Recall:evaluation.top3Recall,independentGoldValidation:false,independentHumanReview:false,rawTextPersisted:false,rawTextPrinted:false,rawTextUploaded:false,rawTextCommitted:false,modelSha256:modelSha,modelFile:path.basename(modelPath),reportFile:path.basename(reportPath),sources,runtime,evaluation};
 await writePrivate(modelPath,model);await writePrivate(reportPath,report);return {model,report};
}
async function main(){const options=parseOptions(process.argv.slice(2));const result=await trainApprovedLiteratureRuntime30(options);process.stdout.write(JSON.stringify(result.report,null,2)+"\n");}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(e=>{process.stderr.write(JSON.stringify({code:e?.code??"runtime30-approved-literature-error",message:String(e?.message??e)})+"\n");process.exitCode=1;});
