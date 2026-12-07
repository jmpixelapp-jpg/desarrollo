#!/usr/bin/env node
import {createHash} from "node:crypto";
import {execFile as execCb} from "node:child_process";
import {chmod,mkdtemp,readFile,readdir,rm,writeFile} from "node:fs/promises";
import path from "node:path";
import {tmpdir} from "node:os";
import {promisify} from "node:util";
import {fileURLToPath,pathToFileURL} from "node:url";
import {LANGUAGE_CATALOG,processLanguageDocument} from "../dist/index.js";
import {assertApprovedTestValidationSource,EXTERNAL_CORPUS_POLICY_ID} from "./external-corpus-policy.mjs";
import {parseEltecRomTei,ELTEC_ROM_README_URL,ELTEC_ROM_COMMIT} from "./eltec-rom-source-adapter.mjs";

const execFile=promisify(execCb);
const AREA=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const REGISTRY=path.join(AREA,"data","external-corpus","authorized-literature-sources-v1.json");
const MCM="tideswellgroup/multilingual-classics-markdown";
const PIN="9b46e42725b2a7409d057eed93498682a3801099";
const COMMON_VOICE="common-voice/common-voice";
const COMMON_VOICE_PIN="f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8";
const MIN=4000,MIN_SOURCE_SAMPLE=16,DEFAULT_MAX=120000,RUNTIME_CHUNK=12000;
const LANGS=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const HOSTS=new Set(["raw.githubusercontent.com","www.gutenberg.org","gutenberg.org","upload.wikimedia.org","commons.wikimedia.org","id.wikisource.org","www.wipo.int","commonvoice.mozilla.org"]);
function fail(message,code="RUNTIME30_TEXT_VALIDATION_FAILED"){throw Object.assign(new Error(message),{code});}

/** Run independent source acquisitions with a bounded worker pool.
 * Only transient upstream HTTP 5xx failures are quarantined per source; rights,
 * integrity, parsing and runtime-validation failures remain fatal. */
async function mapSourcesWithConcurrency(sources,concurrency,worker){
 if(!Number.isInteger(concurrency)||concurrency<1||concurrency>4){
  fail("maxConcurrentSources must be an integer between 1 and 4.","INVALID_ARGUMENT");
 }
 const results=new Array(sources.length),failures=[];
 let nextIndex=0,firstFatalError=null;
 const workers=Array.from({length:Math.min(concurrency,sources.length)},async()=>{
  while(firstFatalError===null){
   const index=nextIndex++;
   if(index>=sources.length)return;
   try{results[index]=await worker(sources[index],index);}
   catch(error){
    const code=String(error?.code??"");
    if(/^SOURCE_HTTP_5\d\d$/u.test(code)){
     failures.push({sourceId:sources[index].sourceId,languageBase:sources[index].languageBase,errorCode:code});
     continue;
    }
    firstFatalError??=error;
    return;
   }
  }
 });
 await Promise.all(workers);
 if(firstFatalError!==null)throw firstFatalError;
 failures.sort((a,b)=>sources.findIndex(s=>s.sourceId===a.sourceId)-sources.findIndex(s=>s.sourceId===b.sourceId));
 return {results,failures};
}
function hash(value){return createHash("sha256").update(value).digest("hex");}
function nameTokens(value){return String(value).normalize("NFC").toLocaleLowerCase("und").match(/[\p{L}\p{M}\p{N}]+/gu)??[];}
export function authorIdentityMatches(pageText,expectedAuthor){
 const observed=nameTokens(pageText),expected=nameTokens(expectedAuthor),used=new Set();
 if(expected.length===0)return false;
 // Match full name tokens before initials so surname-first catalog entries
 // cannot consume the first initial's candidate token.
 const ordered=[...expected].sort((left,right)=>right.length-left.length);
 for(const token of ordered){
  const match=observed.findIndex((candidate,index)=>!used.has(index)&&
   (token.length===1?candidate.startsWith(token):candidate===token));
  if(match<0)return false;
  used.add(match);
 }
 return true;
}
export function parseOptions(args){
 const values=new Map();
 for(const arg of args){
  const option=/^--max-code-points=(.*)$/u.exec(arg);
  if(!option||values.has("max-code-points"))fail("Only --max-code-points=N is supported; output/model paths are not accepted.","INVALID_ARGUMENT");
  values.set("max-code-points",option[1]);
 }
 const max=values.has("max-code-points")?Number(values.get("max-code-points")):DEFAULT_MAX;
 if(!Number.isSafeInteger(max)||max<MIN||max>500000)fail("Invalid max-code-points.","INVALID_ARGUMENT");
 return {maxCodePoints:max};
}
function safeUrl(value){
 let url;try{url=new URL(value);}catch{fail("Invalid source URL.","SOURCE_URL_INVALID");}
 if(url.protocol!=="https:"||!HOSTS.has(url.hostname))fail("Source host is not allowlisted: "+url.hostname,"SOURCE_HOST_NOT_ALLOWLISTED");
}
export async function getBytes(url,label,max=12*1024*1024,deps={}){
 safeUrl(url);
 const sourceUrl=new URL(url);
 const fetchImpl=deps.fetchImpl??fetch;
 const sleep=deps.sleepImpl??(milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds)));
 let lastNetworkError=null;
 // A complete 30-language acquisition is expensive; tolerate brief upstream
 // outages without weakening source, licence, redirect or hash validation.
 // Eight bounded attempts with capped exponential backoff tolerate longer
 // upstream/TLS interruptions without weakening host, rights, redirect or hash checks.
 // Delays: 1/2/4/8/10/10/10 seconds (45 seconds total).
 const maxAttempts=8;
 for(let attempt=0;attempt<maxAttempts;attempt++){
  let response;
  try{
   response=await fetchImpl(url,{redirect:"follow",signal:AbortSignal.timeout(90000),headers:{accept:"*/*","user-agent":"MotorLiterario-RUNTIME30-test-validation/1.0"}});
  }catch(error){
   lastNetworkError=error;
   if(attempt===maxAttempts-1)break;
   await sleep(Math.min(1000*(2**attempt),10000));
   continue;
  }
  if(!response.ok){
   const retryable=response.status===408||response.status===425||response.status===429||response.status>=500;
   if(retryable&&attempt<maxAttempts-1){
    await sleep(250*(2**attempt));
    continue;
   }
   fail(label+" HTTP "+response.status,"SOURCE_HTTP_"+response.status);
  }
  safeUrl(response.url||url);
  let bytes;
  try{bytes=new Uint8Array(await response.arrayBuffer());}
  catch(error){
   lastNetworkError=error;
   if(attempt===maxAttempts-1)break;
   await sleep(250*(2**attempt));
   continue;
  }
  if(!bytes.length||bytes.length>max)fail(label+" size invalid.","SOURCE_SIZE_INVALID");
  return bytes;
 }
 // Wikimedia's pinned upload host has intermittent Node fetch/TLS failures in hosted runners.
 // Fall back only for this exact host; enforce HTTPS-only redirects, a byte cap,
 // final-host identity and private temporary-file cleanup.
 if(new URL(url).hostname==="upload.wikimedia.org"){
  let temporaryDirectory=null;
  try{
   let bytes,finalUrl;
   if(typeof deps.wikimediaCurlImpl==="function"){
    const result=await deps.wikimediaCurlImpl(sourceUrl.href,max);
    bytes=result?.bytes;
    finalUrl=result?.finalUrl;
   }else{
    temporaryDirectory=await mkdtemp(path.join(tmpdir(),"runtime30-wikimedia-"));
    await chmod(temporaryDirectory,0o700);
    const outputPath=path.join(temporaryDirectory,"source.bin");
    const response=await execFile("curl",[
     "--fail","--location","--max-redirs","5","--max-time","90",
     "--max-filesize",String(max),"--proto","=https","--proto-redir","=https",
     "--silent","--show-error","--output",outputPath,"--write-out","%{url_effective}",sourceUrl.href
    ],{encoding:"utf8",maxBuffer:100000});
    finalUrl=String(response.stdout??"").trim();
    bytes=await readFile(outputPath);
   }
   if(typeof finalUrl!=="string"||finalUrl.length===0)fail(label+" Wikimedia fallback did not report its final URL.","SOURCE_REDIRECT_INVALID");
   safeUrl(finalUrl);
   if(new URL(finalUrl).hostname!==new URL(url).hostname)fail(label+" Wikimedia fallback redirected to an unexpected host.","SOURCE_REDIRECT_INVALID");
   if(!(bytes instanceof Uint8Array))fail(label+" Wikimedia fallback did not return bytes.","SOURCE_BYTES_INVALID");
   const fallbackBytes=new Uint8Array(bytes);
   if(fallbackBytes.length===0||fallbackBytes.length>max)fail(label+" Wikimedia fallback size invalid.","SOURCE_SIZE_INVALID");
   return fallbackBytes;
  }catch(error){
   if(error?.code&&String(error.code).startsWith("SOURCE_"))throw error;
   lastNetworkError=error;
  }finally{
   if(temporaryDirectory)await rm(temporaryDirectory,{recursive:true,force:true});
  }
 }
 fail(label+" network acquisition failed after eight bounded attempts: "+String(lastNetworkError?.name??"network error"),"SOURCE_NETWORK_RETRIES_EXHAUSTED");
}
async function getText(url,label,max=12*1024*1024,deps={}){
 const bytes=await getBytes(url,label,max,deps);let text;
 try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail(label+" is not UTF-8.","SOURCE_ENCODING_INVALID");}
 return {bytes,text};
}
function htmlText(v){return String(v).replace(/<script\b[\s\S]*?<\/script>/giu," ").replace(/<style\b[\s\S]*?<\/style>/giu," ").replace(/<[^>]+>/gu," ").replace(/&nbsp;/giu," ").replace(/&amp;/giu,"&").replace(/&quot;/giu,'"').replace(/&#39;|&apos;/giu,"'").replace(/&lt;/giu,"<").replace(/&gt;/giu,">").replace(/\s+/gu," ").trim();}
export function stripMarkdownFrontmatter(v){return String(v).replace(/^\uFEFF/u,"").replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n)?/u,"").replace(/<!--[\s\S]*?-->/gu," ").replace(/!\[[^\]]*\]\([^)]+\)/gu," ").replace(/\[([^\]]+)\]\([^)]+\)/gu,"$1").replace(/^#{1,6}\s*/gmu,"").replace(/^\s*[-*_]{3,}\s*$/gmu," ").replace(/(?:\*\*|__|[*_])/gu,"").replace(/[ \t]+/gu," ").replace(/\n{3,}/gu,"\n\n").trim();}
export function stripProjectGutenberg(v){const s=String(v).replace(/^\uFEFF/u,"");const start=/\*{3}\s*START OF (?:THE )?PROJECT GUTENBERG EBOOK[^\n]*\*{3}/iu.exec(s);if(!start)fail("Gutenberg start marker missing.","SOURCE_FORMAT_INVALID");const body=s.slice(start.index+start[0].length);const end=/\*{3}\s*END OF (?:THE )?PROJECT GUTENBERG EBOOK/iu.exec(body);if(!end)fail("Gutenberg end marker missing.","SOURCE_FORMAT_INVALID");return body.slice(0,end.index).trim();}
export function sampleTextEvenly(value,max=DEFAULT_MAX){
 if(!Number.isSafeInteger(max)||max<MIN)fail("Sample size is invalid.","INVALID_ARGUMENT");
 const source=String(value).replace(/\u0000/gu,"").trim();
 let totalPoints=0;
 for(const point of source){void point;totalPoints++;}
 if(totalPoints<=max)return source;
 const windows=8,contentBudget=max-(windows-1),baseWindowSize=Math.floor(contentBudget/windows),remainder=contentBudget%windows,gapBudget=totalPoints-contentBudget,ranges=[];
 let consumed=0;
 for(let i=0;i<windows;i++){
  const windowSize=baseWindowSize+(i<remainder?1:0);
  const distributedGap=Math.floor(i*gapBudget/(windows-1));
  const start=consumed+distributedGap;
  ranges.push([start,start+windowSize]);
  consumed+=windowSize;
 }
 const sample=[],parts=[];
 let pointIndex=0,rangeIndex=0;
 for(const point of source){
  const [start,end]=ranges[rangeIndex];
  if(pointIndex>=start&&pointIndex<end)parts.push(point);
  if(pointIndex+1===end&&rangeIndex<windows-1){
   sample.push(parts.join(""));
   parts.length=0;
   rangeIndex++;
  }
  pointIndex++;
 }
 sample.push(parts.join(""));
 return sample.join("\n");
}
function codePointLength(value){
 return Array.from(value).length;
}

/**
 * Split transient corpus samples on locale-aware sentence boundaries first.
 * Oversized sentences fall back to Unicode grapheme boundaries, with a final
 * code-point-safe fallback only for a single pathological grapheme larger
 * than the runtime chunk limit. The returned chunks always reconstruct input.
 */
export function splitRuntimeChunks(value,locale="und"){
 const source=String(value);
 if(source.length===0)return [];
 const requestedLocale=typeof locale==="string"&&locale.length>0?locale:"und";
 let sentenceSegmenter,graphemeSegmenter;
 try{
  sentenceSegmenter=new Intl.Segmenter(requestedLocale,{granularity:"sentence"});
  graphemeSegmenter=new Intl.Segmenter(requestedLocale,{granularity:"grapheme"});
 }catch{
  sentenceSegmenter=new Intl.Segmenter("und",{granularity:"sentence"});
  graphemeSegmenter=new Intl.Segmenter("und",{granularity:"grapheme"});
 }
 const chunks=[];
 let current="",currentCodePoints=0;
 const flush=()=>{
  if(current.length===0)return;
  chunks.push(current);
  current="";
  currentCodePoints=0;
 };
 const appendCodePoints=(text)=>{
  for(const point of Array.from(text)){
   if(currentCodePoints===RUNTIME_CHUNK)flush();
   current+=point;
   currentCodePoints++;
  }
 };
 const appendOversizedSentence=(sentence)=>{
  for(const item of graphemeSegmenter.segment(sentence)){
   const grapheme=item.segment;
   const graphemePoints=codePointLength(grapheme);
   if(graphemePoints>RUNTIME_CHUNK){
    appendCodePoints(grapheme);
    continue;
   }
   if(currentCodePoints+graphemePoints>RUNTIME_CHUNK)flush();
   current+=grapheme;
   currentCodePoints+=graphemePoints;
  }
 };
 for(const item of sentenceSegmenter.segment(source)){
  const sentence=item.segment;
  const sentencePoints=codePointLength(sentence);
  if(sentencePoints>RUNTIME_CHUNK){
   flush();
   appendOversizedSentence(sentence);
   continue;
  }
  if(currentCodePoints+sentencePoints>RUNTIME_CHUNK)flush();
  current+=sentence;
  currentCodePoints+=sentencePoints;
 }
 flush();
 if(chunks.join("")!==source)fail("Sentence-aware runtime chunks do not reconstruct their source.","RUNTIME_CHUNK_RECONSTRUCTION_FAILED");
 if(chunks.some(chunk=>codePointLength(chunk)>RUNTIME_CHUNK))fail("Sentence-aware runtime chunk exceeds its Unicode code-point limit.","RUNTIME_CHUNK_SIZE_INVALID");
 return chunks;
}
function fm(value){const match=/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(value);if(!match)fail("Missing work frontmatter.","SOURCE_METADATA_MISSING");return match[1];}
function yaml(value,key){const line=value.split(/\r?\n/u).find(item=>item.startsWith(key+":"));if(!line)return null;const v=line.slice(key.length+1).trim();return((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))?v.slice(1,-1):v;}
function mcmUrl(source){return "https://raw.githubusercontent.com/"+MCM+"/"+PIN+"/"+source.path.split("/").map(encodeURIComponent).join("/");}
async function cc0Proof(deps){
 const base="https://raw.githubusercontent.com/"+MCM+"/"+PIN+"/";
 const [license,manifest]=await Promise.all([getText(base+"LICENSE-CONTENT.md","CC0 licence",200000,deps),getText(base+"manifest.json","CC0 manifest",2000000,deps)]);
 if(!license.text.includes("CC0 1.0 Universal Public Domain Dedication")||!license.text.includes("Every **work** under")||!license.text.includes("public domain in the United States"))fail("CC0 and per-work public-domain rights are not proven.","SOURCE_LICENSE_UNVERIFIED");
 const parsed=JSON.parse(manifest.text);
 if(parsed.corpus!=="multilingual-classics-markdown"||parsed.books?.length!==144)fail("Pinned corpus manifest mismatch.","SOURCE_MANIFEST_INVALID");
 return {manifest:parsed,manifestSha256:hash(manifest.bytes),licenseSha256:hash(license.bytes)};
}
async function commonVoiceProof(deps){
 const base="https://raw.githubusercontent.com/"+COMMON_VOICE+"/"+COMMON_VOICE_PIN+"/";
 const [license,readme,termsPage]=await Promise.all([
  getText(base+"server/data/LICENSE","Common Voice data CC0 licence",100000,deps),
  getText(base+"README.md","Common Voice data provenance README",200000,deps),
  getText("https://commonvoice.mozilla.org/terms/en.html","Common Voice contributor CC0 terms",200000,deps)
 ]);
 const terms=htmlText(termsPage.text);
 if(!license.text.startsWith("CC0 1.0 Universal")||
    !readme.text.includes("The majority of our sentence text in `/server/data`")||
    !readme.text.includes("released under a [CC0 public domain Creative Commons license]")||
    !readme.text.includes("europarl-VERSION-LANG.txt")||
    !terms.includes("Creative Commons CC0 public domain dedication")||
    !terms.includes("entirely your own creation")||
    !terms.includes("do not infringe on any third parties")||
    !terms.includes("not post, distribute, or mirror any Common Voice dataset")) {
  fail("Common Voice sentence-collector CC0/source-scope proof is incomplete.","SOURCE_LICENSE_UNVERIFIED");
 }
 return {
  commit:COMMON_VOICE_PIN,
  licenseSha256:hash(license.bytes),
  readmeSha256:hash(readme.bytes),
  termsSha256:hash(termsPage.bytes),
  licenseUrl:"https://github.com/"+COMMON_VOICE+"/blob/"+COMMON_VOICE_PIN+"/server/data/LICENSE",
  readmeUrl:"https://github.com/"+COMMON_VOICE+"/blob/"+COMMON_VOICE_PIN+"/README.md",
  termsUrl:"https://commonvoice.mozilla.org/terms/en.html"
 };
}
function commonVoiceUrl(source){
 return "https://raw.githubusercontent.com/"+COMMON_VOICE+"/"+COMMON_VOICE_PIN+"/"+source.path.split("/").map(encodeURIComponent).join("/");
}
function gitBlobSha1(bytes){
 const header=new TextEncoder().encode("blob "+bytes.length+"\0");
 const blob=new Uint8Array(header.length+bytes.length);
 blob.set(header,0);blob.set(bytes,header.length);
 return createHash("sha1").update(blob).digest("hex");
}
async function acquireCommonVoiceSentenceCollector(source,proof,deps){
 assertApprovedTestValidationSource(source);
 if(!proof||proof.commit!==COMMON_VOICE_PIN||
    source.licenseProofUrl!==proof.licenseUrl||source.sourceProofUrl!==proof.readmeUrl||source.termsProofUrl!==proof.termsUrl) {
  fail("Common Voice CC0 proof does not match the pinned source registry.","SOURCE_LICENSE_UNVERIFIED");
 }
 const file=await getText(commonVoiceUrl(source),source.sourceId,70*1024*1024,deps);
 if(file.bytes.length!==source.blobSize||gitBlobSha1(file.bytes)!==source.blobSha) {
  fail("Common Voice sentence-collector file does not match the pinned Git blob.","SOURCE_HASH_MISMATCH");
 }
 const text=file.text.replace(/\r\n?/gu,"\n").trim();
 let recordCount=0,lineHasContent=false;
 for(let index=0;index<text.length;index++){
  const code=text.charCodeAt(index);
  if(code===10){if(lineHasContent)recordCount++;lineHasContent=false;}
  else if(code!==9&&code!==13&&code!==32)lineHasContent=true;
 }
 if(lineHasContent)recordCount++;
 if(text.length<MIN||recordCount<100) {
  fail("Common Voice sentence-collector file is too small or has too few non-empty records.","SOURCE_TEXT_TOO_SHORT");
 }
 return {
  text,
  rawSha256:hash(file.bytes),
  textSha256:hash(new TextEncoder().encode(text)),
  rawBytes:file.bytes.length,
  recordCount,
  license:"CC0-1.0",
  sourceUrl:commonVoiceUrl(source),
  proofUrl:source.licenseProofUrl,
  sourceProofUrl:source.sourceProofUrl,
  sentencePolicyUrl:source.sentencePolicyUrl,
  ocr:null
 };
}
async function acquireCc0(source,proof,deps){
 assertApprovedTestValidationSource(source);
 const item=proof.manifest.books.find(entry=>entry.path===source.path);
 if(!item||item.title!==source.title||item.author!==source.author||item.locale!==source.locale||item.license!=="Public domain in the United States"||item.sacred_text===true)fail("Book does not match the pinned per-work manifest: "+source.sourceId,"SOURCE_MANIFEST_MISMATCH");
 if(/CC\s*BY|CC-BY|editorial layer.*subsist|transcription layer.*subsist/iu.test(String(item.source_note??"")))fail("Editorial rights exception in book source note.","SOURCE_LICENSE_DENIED");
 const file=await getText(mcmUrl(source),source.sourceId,12*1024*1024,deps),metadata=fm(file.text);
 if(yaml(metadata,"license")!=="Public domain in the United States"||yaml(metadata,"language")?.split("-")[0]!==source.languageBase||yaml(metadata,"title")!==source.title||yaml(metadata,"author")!==source.author)fail("Downloaded work frontmatter differs from the allowlist.","SOURCE_METADATA_MISMATCH");
 if(/CC\s*BY|CC-BY|editorial layer.*subsist|transcription layer.*subsist/iu.test(yaml(metadata,"source_note")??""))fail("Work frontmatter records excluded editorial rights.","SOURCE_LICENSE_DENIED");
 const text=stripMarkdownFrontmatter(file.text);
 return {text,rawSha256:hash(file.bytes),textSha256:hash(new TextEncoder().encode(text)),rawBytes:file.bytes.length,license:"CC0-1.0",sourceUrl:mcmUrl(source),proofUrl:source.licenseProofUrl,ocr:null};
}
async function acquireGutenberg(source,deps){
 assertApprovedTestValidationSource(source);
 const rights=await getText(source.rightsProofUrl,source.sourceId+" rights",1500000,deps),proof=htmlText(rights.text);
 if(!proof.includes(source.title)||!authorIdentityMatches(proof,source.author)||!proof.includes(source.expectedLanguage)||!/Public domain in the USA/iu.test(proof))fail("Project Gutenberg rights page is insufficient for "+source.sourceId+".","SOURCE_LICENSE_UNVERIFIED");
 const file=await getText(source.sourceUrl,source.sourceId,12*1024*1024,deps),text=stripProjectGutenberg(file.text);
 return {text,rawSha256:hash(file.bytes),textSha256:hash(new TextEncoder().encode(text)),rawBytes:file.bytes.length,license:"Public domain in the USA",sourceUrl:source.sourceUrl,proofUrl:source.rightsProofUrl,ocr:null};
}
async function acquireEltecRom(source,proof,deps){
 assertApprovedTestValidationSource(source);
 const releaseProof=proof?.eltecRom?.text;
 if(typeof releaseProof!=="string"||
    !releaseProof.includes("All texts included in this collection are in the public domain.")||
    !releaseProof.includes("The textual markup is provided with a Creative Commons Attribution International 4.0 licence")||
    !releaseProof.includes("v0.9.0, April 2021: 95 novels encoded at level 1")) {
  fail("ELTeC-rom release README does not verify the pinned PD text / CC-BY markup distinction.","SOURCE_LICENSE_UNVERIFIED");
 }
 if(source.sourceCommit!==ELTEC_ROM_COMMIT)fail("ELTeC-rom commit pin changed.","SOURCE_REVISION_MISMATCH");
 const bytes=await getBytes(source.sourceUrl,source.sourceId,2*1024*1024,deps);
 if(bytes.length!==source.blobSize||gitBlobSha1(bytes)!==source.blobSha){
  fail("ELTeC-rom XML size or Git blob SHA-1 does not match the pinned release tree: "+source.sourceId,"SOURCE_HASH_MISMATCH");
 }
 let xml;
 try{xml=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
 catch{fail("ELTeC-rom XML is not valid UTF-8.","SOURCE_ENCODING_INVALID");}
 const id=source.path.match(/ROM\\d{3}/u)?.[0];
 if(!id)fail("ELTeC-rom source path has no exact work identifier.","SOURCE_MANIFEST_MISMATCH");
 const parsed=parseEltecRomTei(xml,id);
 return {
  text:parsed.text,
  title:parsed.title,
  author:parsed.author,
  firstEditionYear:parsed.firstEditionYear,
  recordCount:parsed.paragraphs,
  rawSha256:hash(bytes),
  textSha256:hash(new TextEncoder().encode(parsed.text)),
  rawBytes:bytes.length,
  license:"Public domain (ELTeC-rom v0.9.0)",
  sourceUrl:source.sourceUrl,
  proofUrl:source.rightsProofUrl,
  sourceProofUrl:source.sourceProofUrl,
  ocr:null
 };
}
async function acquireIndonesian(source,deps){
 assertApprovedTestValidationSource(source);
 const [rightsPage,authorPage,lawPage]=await Promise.all([getText(source.rightsProofUrl,"Indonesian Commons rights",2000000,deps),getText(source.authorProofUrl,"Indonesian author",1500000,deps),getText(source.lawProofUrl,"Indonesian copyright law",2000000,deps)]);
 const rights=htmlText(rightsPage.text),author=htmlText(authorPage.text),law=htmlText(lawPage.text);
 if(!/Public domain in Indonesia/iu.test(rights)||!/Article 58/iu.test(rights)||!author.includes("Merari Siregar")||!author.includes("1941")||!(/70/.test(law)&&/(death|meninggal)/iu.test(law)))fail("Indonesian work rights/author term not verified.","SOURCE_LICENSE_UNVERIFIED");
 const pdf=await getBytes(source.sourceUrl,source.sourceId,15*1024*1024,deps);
 if(new TextDecoder().decode(pdf.slice(0,5))!=="%PDF-")fail("Indonesian source is not a PDF.","SOURCE_SCAN_INVALID");
 const directory=await mkdtemp(path.join(tmpdir(),"runtime30-test-id-"));
 try{
  await chmod(directory,0o700);
  const pdfPath=path.join(directory,"source.pdf"),prefix=path.join(directory,"page");
  await writeFile(pdfPath,pdf,{flag:"wx",mode:0o600});
  const info=await execFile("pdfinfo",[pdfPath],{encoding:"utf8",maxBuffer:1000000}),pageCount=/^Pages:\s*(\d+)/mu.exec(info.stdout);
  if(!pageCount||Number(pageCount[1])<source.pdfPageRange.to)fail("Insufficient pages for Indonesian OCR.","SOURCE_SCAN_INCOMPLETE");
  await execFile("pdftoppm",["-f",String(source.pdfPageRange.from),"-l",String(source.pdfPageRange.to),"-r","140","-jpeg",pdfPath,prefix],{encoding:"utf8",maxBuffer:1000000});
  const images=(await readdir(directory)).filter(name=>/^page-\d+\.jpg$/u.test(name)).sort((a,b)=>Number(a.match(/\d+/u)[0])-Number(b.match(/\d+/u)[0]));
  if(images.length!==source.pdfPageRange.to-source.pdfPageRange.from+1)fail("OCR conversion incomplete.","SOURCE_SCAN_INCOMPLETE");
  const textPages=new Array(images.length);let cursor=0;
  await Promise.all(Array.from({length:2},async()=>{while(cursor<images.length){const index=cursor++;const page=await execFile("tesseract",[path.join(directory,images[index]),"stdout","-l",source.ocrLanguage,"--psm","6"],{encoding:"utf8",maxBuffer:4000000});textPages[index]=page.stdout;}}));
  const text=textPages.join("\n").replace(/\f/gu,"\n").trim();
  if(Array.from(text).length<MIN)fail("Indonesian OCR text too short.","SOURCE_TEXT_TOO_SHORT");
  const version=await execFile("tesseract",["--version"],{encoding:"utf8",maxBuffer:100000});
  return {text,rawSha256:hash(pdf),textSha256:hash(new TextEncoder().encode(text)),rawBytes:pdf.length,license:"Public domain in Indonesia",sourceUrl:source.sourceUrl,proofUrl:source.rightsProofUrl,ocr:{engine:"Tesseract",version:version.stdout.split("\n")[0],languageModel:source.ocrLanguage,pageRange:source.pdfPageRange,unreviewed:true}};
 }finally{await rm(directory,{recursive:true,force:true});}
}
async function acquire(source,proof,deps){
 if(source.sourceType==="cc0-repository-file")return acquireCc0(source,proof,deps);
 if(source.sourceType==="common-voice-sentence-collector")return acquireCommonVoiceSentenceCollector(source,proof.commonVoice,deps);
 if(source.sourceType==="project-gutenberg")return acquireGutenberg(source,deps);
 if(source.sourceType==="eltec-rom-xml")return acquireEltecRom(source,proof,deps);
 if(source.sourceType==="commons-public-domain-scan")return acquireIndonesian(source,deps);
 fail("Source family is not allowlisted.","SOURCE_NOT_ALLOWLISTED");
}

const LAYER_NOT_EXECUTED = "not-executed-no-reviewed-resource";

/** Summarize a public runtime profile without copying source text or annotations. */
function summarizeProfileCollection(value) {
  const profiles = Array.isArray(value) ? value : [];
  if (profiles.length === 0) {
    return Object.freeze({ status: LAYER_NOT_EXECUTED, profileCount: 0, statusCounts: Object.freeze({}) });
  }
  const counts = Object.create(null);
  for (const profile of profiles) {
    const status = typeof profile?.analysis?.status === "string"
      ? profile.analysis.status
      : "missing-status";
    counts[status] = (counts[status] ?? 0) + 1;
  }
  const statuses = Object.keys(counts);
  const status = counts.rejected > 0 ? "rejected"
    : statuses.every(item => item === "complete") ? "complete"
    : statuses.every(item => item === "unavailable") ? "unavailable"
    : "partial";
  return Object.freeze({
    status,
    profileCount: profiles.length,
    statusCounts: Object.freeze({ ...counts })
  });
}

function combineLayerSummaries(components) {
  const statuses = components.map(([, item]) => item.status);
  const status = statuses.every(item => item === LAYER_NOT_EXECUTED) ? LAYER_NOT_EXECUTED
    : statuses.some(item => item === "rejected") ? "rejected"
    : statuses.every(item => item === "complete") ? "complete"
    : statuses.every(item => item === "unavailable") ? "unavailable"
    : "partial";
  return Object.freeze({
    status,
    components: Object.freeze(Object.fromEntries(components.map(([name, item]) => [name, item.status])))
  });
}

/**
 * Describe the five RUNTIME-30 fronts actually returned by one runtime call.
 * Empty profile arrays are explicitly reported as not executed: the live
 * literature smoke test intentionally supplies no unreviewed language assets.
 */
export function summarizeRuntime30LayerEvidence(result) {
  const morphology = summarizeProfileCollection(result?.morphologyProfiles);
  const syntax = summarizeProfileCollection(result?.syntaxProfiles);
  const grammaticalRelations = summarizeProfileCollection(result?.grammaticalRelationProfiles);
  const contextualMeaning = summarizeProfileCollection(result?.semanticContextProfiles);
  const semanticRelations = summarizeProfileCollection(result?.semanticRelationProfiles);
  const interpretation = summarizeProfileCollection(result?.interpretationProfiles);
  const pragmatics = summarizeProfileCollection(result?.pragmaticsProfiles);

  let culturalNoteCandidateCount = 0;
  for (const profile of (Array.isArray(result?.pragmaticsProfiles) ? result.pragmaticsProfiles : [])) {
    const occurrences = profile?.analysis?.occurrences;
    if (!Array.isArray(occurrences)) continue;
    for (const occurrence of occurrences) {
      if (!Array.isArray(occurrence?.candidates)) continue;
      culturalNoteCandidateCount += occurrence.candidates.filter(candidate =>
        typeof candidate?.culturalNote === "string" && candidate.culturalNote.trim().length > 0
      ).length;
    }
  }

  return Object.freeze({
    morphosyntax: combineLayerSummaries([
      ["morphology", morphology], ["syntax", syntax], ["grammaticalRelations", grammaticalRelations]
    ]),
    contextualMeaning,
    grammaticalSemanticRelations: combineLayerSummaries([
      ["grammaticalRelations", grammaticalRelations], ["semanticRelations", semanticRelations]
    ]),
    ambiguityIdiomsPragmaticsCulturalNuance: Object.freeze({
      status: combineLayerSummaries([
        ["ambiguityReconciliation", interpretation], ["idiomsAndPragmatics", pragmatics]
      ]).status,
      components: Object.freeze({
        ambiguityReconciliation: interpretation.status,
        idiomsAndPragmatics: pragmatics.status
      }),
      culturalNotes: Object.freeze({
        status: culturalNoteCandidateCount > 0 ? "cultural-note-present-in-reviewed-resource" :
          pragmatics.profileCount > 0 ? "no-note-in-observed-candidates" : LAYER_NOT_EXECUTED,
        candidateCount: culturalNoteCandidateCount
      })
    }),
    independentHumanValidation: Object.freeze({
      status: "not-performed-in-this-runtime-test",
      goldCases: 0,
      independentReviewers: 0,
      adjudication: "not-performed",
      credentialAuthentication: "not-performed"
    })
  });
}

const RUNTIME30_COMPONENT_PATHS = Object.freeze({
  morphology: chunk => chunk.morphosyntax?.components?.morphology,
  syntax: chunk => chunk.morphosyntax?.components?.syntax,
  grammaticalRelations: chunk => chunk.grammaticalSemanticRelations?.components?.grammaticalRelations,
  contextualMeaning: chunk => chunk.contextualMeaning?.status,
  semanticRelations: chunk => chunk.grammaticalSemanticRelations?.components?.semanticRelations,
  ambiguityReconciliation: chunk => chunk.ambiguityIdiomsPragmaticsCulturalNuance?.components?.ambiguityReconciliation,
  idiomsAndPragmatics: chunk => chunk.ambiguityIdiomsPragmaticsCulturalNuance?.components?.idiomsAndPragmatics,
  culturalNotes: chunk => chunk.ambiguityIdiomsPragmaticsCulturalNuance?.culturalNotes?.status
});

const EXECUTED_RUNTIME_LAYER_STATUSES = new Set(["complete", "partial", "unavailable", "rejected", "cultural-note-present-in-reviewed-resource", "no-note-in-observed-candidates"]);

function summarizeLayerStatuses(rows, statusForChunk) {
  const observations = rows.flatMap(row => {
    const chunks = Array.isArray(row.layersByChunk) ? row.layersByChunk : [];
    return chunks.length > 0 ? chunks.map(statusForChunk) : ["missing-status"];
  });
  const statusCounts = Object.create(null);
  for (const status of observations) statusCounts[status] = (statusCounts[status] ?? 0) + 1;
  const perLanguage = rows.map(row => {
    const chunks = Array.isArray(row.layersByChunk) ? row.layersByChunk : [];
    const statuses = chunks.length > 0 ? chunks.map(statusForChunk) : ["missing-status"];
    const executed = statuses.some(status => EXECUTED_RUNTIME_LAYER_STATUSES.has(status));
    const unknown = !executed && statuses.some(status => status !== LAYER_NOT_EXECUTED);
    return { executed, unknown, notExecuted: !executed && !unknown };
  });
  return Object.freeze({
    chunkObservations: observations.length,
    executedChunkObservations: observations.filter(status => EXECUTED_RUNTIME_LAYER_STATUSES.has(status)).length,
    notExecutedChunkObservations: observations.filter(status => status === LAYER_NOT_EXECUTED).length,
    unknownChunkObservations: observations.filter(status =>
      !EXECUTED_RUNTIME_LAYER_STATUSES.has(status) && status !== LAYER_NOT_EXECUTED
    ).length,
    executedLanguages: perLanguage.filter(item => item.executed).length,
    notExecutedLanguages: perLanguage.filter(item => item.notExecuted).length,
    unknownLanguages: perLanguage.filter(item => item.unknown).length,
    statusCounts: Object.freeze({ ...statusCounts })
  });
}

export function summarizeRuntimeLayerCoverage(runtimeRows) {
  const layers = [
    "morphosyntax",
    "contextualMeaning",
    "grammaticalSemanticRelations",
    "ambiguityIdiomsPragmaticsCulturalNuance"
  ];
  const aggregate = Object.fromEntries(layers.map(layer => [
    layer,
    summarizeLayerStatuses(runtimeRows, chunk => {
      const status = chunk?.[layer]?.status;
      return typeof status === "string" ? status : "missing-status";
    })
  ]));
  const componentCoverage = Object.fromEntries(Object.entries(RUNTIME30_COMPONENT_PATHS).map(([name, readStatus]) => [
    name,
    summarizeLayerStatuses(runtimeRows, chunk => {
      const status = readStatus(chunk ?? {});
      return typeof status === "string" ? status : "missing-status";
    })
  ]));
  return Object.freeze({
    ...aggregate,
    componentCoverage: Object.freeze(componentCoverage)
  });
}
export function executeRuntimeOnRealText(languageBase,value,chunkIndex=0){
 const points=Array.from(String(value));
 if(points.length===0||points.length>RUNTIME_CHUNK)fail("Runtime test chunk is outside the permitted size.","RUNTIME_CHUNK_SIZE_INVALID");
 const result=processLanguageDocument({projectId:"runtime30-real-text-validation",documentId:"pd-"+languageBase+"-"+chunkIndex,revision:1,fileName:"licensed-source-test.txt",bytes:new TextEncoder().encode(value),languageTag:languageBase});
 if(result.status==="rejected"||result.status==="unavailable")fail("Runtime rejected real text for "+languageBase,"RUNTIME_REJECTED_REAL_TEXT");
 if(result.source?.reconstructionExact!==true)fail("Exact reconstruction failed for "+languageBase,"RUNTIME_RECONSTRUCTION_FAILED");
 return {status:result.status,reconstructionExact:true,codePointsSubmitted:points.length,layerEvidence:summarizeRuntime30LayerEvidence(result)};
}
async function loadRegistry(deps){
 const registry=deps.registry??JSON.parse(await readFile(REGISTRY,"utf8"));
 if(registry?.schemaVersion!=="1.0.0"||registry.registryId!=="RUNTIME-30-LITERATURE-TRAINING-2026-12-05"||registry.policyId!==EXTERNAL_CORPUS_POLICY_ID||registry.purpose!=="unbounded-by-source-count statistical, private own-neural-model and specialist pretraining for RUNTIME-30 across 30 target languages, using any individually verified CC0/public-domain works in the versioned allowlist"||registry.neuralTrainingPolicyId!=="OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06"||registry.neuralTrainingAllowed!==true||registry.neuralCheckpointCreationAllowed!==true||registry.neuralCheckpointPublicArtifactsAllowed!==false||registry.neuralCheckpointRepositoryCommitAllowed!==false||registry.requiredLanguageCount!==30||!Array.isArray(registry.sources)||registry.sources.length<30||registry.trainingAllowed!==true||registry.modelCreationAllowed!==true||registry.derivedProfileCreationAllowed!==true||registry.rawTextPersistenceAllowed!==false||registry.rawTextUploadedAllowed!==false||registry.rawTextCommittedAllowed!==false)fail("Owner training source registry invalid.","SOURCE_REGISTRY_INVALID");
 const languages=registry.sources.map(source=>source.languageBase);
 const sourceIds=registry.sources.map(source=>source.sourceId);
 const presentLanguages=new Set(languages);
 if(new Set(sourceIds).size!==sourceIds.length||sourceIds.some(id=>typeof id!=="string"||id.length===0))fail("Registry contains duplicate or empty source IDs.","SOURCE_REGISTRY_INVALID");
 if(LANGS.some(language=>!presentLanguages.has(language))||languages.some(language=>!LANGS.includes(language)))fail("Registry must cover exactly the 30 target base languages; multiple works per language are allowed.","SOURCE_LANGUAGE_COVERAGE_INVALID");
 const catalog=new Set(LANGUAGE_CATALOG.map(item=>item.tag));
 for(const source of registry.sources){assertApprovedTestValidationSource(source);if(!catalog.has(source.languageBase))fail("Language is not in runtime catalog: "+source.languageBase,"RUNTIME_LANGUAGE_CATALOG_MISMATCH");}
 return registry;
}
export async function validateApprovedLiteratureRuntime30(options={},deps={}){
 const registry=await loadRegistry(deps);
 const baseProof=deps.cc0Proof??await cc0Proof(deps);
 const hasCommonVoice=registry.sources.some(source=>source.sourceType==="common-voice-sentence-collector");
 const commonVoice=hasCommonVoice?(deps.commonVoiceProof??(deps.acquireImpl?null:await commonVoiceProof(deps))):null;
 const hasEltecRom=registry.sources.some(source=>source.sourceType==="eltec-rom-xml");
 const eltecRom=hasEltecRom?(deps.eltecRomProof??await getText(ELTEC_ROM_README_URL,"ELTeC-rom release rights proof",300000,deps)):null;
 const proof={...baseProof,commonVoice,eltecRom};
 const maxConcurrentSources=options.maxConcurrentSources??4;
 const sources=[];
 let totalBytes=0,totalSampledCodePoints=0,totalSegments=0;
 const runtimeByLanguage=new Map();
 const sampledCodePointsByLanguage=new Map();
 const acquisition=await mapSourcesWithConcurrency(registry.sources,maxConcurrentSources,async (source,sourceIndex)=>{
  let acquired=null,sample="";
  const acquisitionStartedAt=Date.now();
  deps.onProgress?.(Object.freeze({
   event:"source-acquisition-started",
   sourceId:source.sourceId,
   languageBase:source.languageBase,
   sourceIndex:sourceIndex+1,
   totalSources:registry.sources.length
  }));
  try{
   acquired=await(deps.acquireImpl??acquire)(source,proof,deps);
   deps.onProgress?.(Object.freeze({
    event:"source-acquisition-completed",
    sourceId:source.sourceId,
    languageBase:source.languageBase,
    sourceIndex:sourceIndex+1,
    totalSources:registry.sources.length,
    rawSourceBytes:acquired.rawBytes,
    elapsedMilliseconds:Date.now()-acquisitionStartedAt
   }));
   if(typeof acquired?.text!=="string")fail("Source did not produce a transient text string: "+source.sourceId,"SOURCE_TEXT_INVALID");
   const rawText=acquired.text;
   const sourceSampleLimit=source.trainingSampleCodePointLimit??(options.maxCodePoints??DEFAULT_MAX);
   sample=sampleTextEvenly(rawText,Math.min(options.maxCodePoints??DEFAULT_MAX,sourceSampleLimit));
   const samplePoints=Array.from(sample).length;
   if(samplePoints<MIN_SOURCE_SAMPLE)fail("Source sample too short to split safely for "+source.languageBase,"SOURCE_TEXT_TOO_SHORT");
   sampledCodePointsByLanguage.set(source.languageBase,(sampledCodePointsByLanguage.get(source.languageBase)??0)+samplePoints);
   if(typeof deps.onAcquiredSample==="function")await deps.onAcquiredSample(source,sample,{rawSha256:acquired.rawSha256,textSha256:acquired.textSha256,rawBytes:acquired.rawBytes,recordCount:acquired.recordCount??null,license:acquired.license,sourceUrl:acquired.sourceUrl,proofUrl:acquired.proofUrl,ocr:acquired.ocr??null,sampledCodePoints:samplePoints});
   const chunks=splitRuntimeChunks(sample,source.locale??source.expectedLanguage??source.languageBase),checks=[];
   for(let index=0;index<chunks.length;index++){
    const check=(deps.runtimeImpl??executeRuntimeOnRealText)(source.languageBase,chunks[index],index);
    if(check?.reconstructionExact!==true||!["complete","partial"].includes(check.status))fail("Runtime check did not preserve source text for "+source.languageBase,"RUNTIME_RECONSTRUCTION_FAILED");
    checks.push(check);
   }
   const codePoints=checks.reduce((sum,check)=>sum+check.codePointsSubmitted,0);
   const sampleSha256=hash(new TextEncoder().encode(sample));
   sources[sourceIndex]={languageBase:source.languageBase,languageName:source.languageName,sourceId:source.sourceId,title:acquired.title??source.title,author:acquired.author??source.author,firstEditionYear:acquired.firstEditionYear??null,locale:source.locale??source.expectedLanguage??source.languageBase,sourceType:source.sourceType,sourceUrl:acquired.sourceUrl,rightsProofUrl:acquired.proofUrl,sourceProofUrl:acquired.sourceProofUrl??source.sourceProofUrl??null,sentencePolicyUrl:acquired.sentencePolicyUrl??source.sentencePolicyUrl??null,termsProofUrl:source.termsProofUrl??null,license:acquired.license,jurisdiction:source.rightsJurisdiction??"United States",rawSourceSha256:acquired.rawSha256,normalizedTextSha256:acquired.textSha256,sampleSha256,rawSourceBytes:acquired.rawBytes,recordCount:acquired.recordCount??null,sampledCodePoints:samplePoints,ocr:acquired.ocr??null};
   const row={languageBase:source.languageBase,sourceId:source.sourceId,segmentsTested:checks.length,codePointsTested:codePoints,statuses:checks.reduce((counts,check)=>(counts[check.status]=(counts[check.status]??0)+1,counts),{}),allReconstructedExactly:checks.every(check=>check.reconstructionExact),layersByChunk:checks.map((check,index)=>({sourceId:source.sourceId,chunkIndex:index,...(check.layerEvidence??summarizeRuntime30LayerEvidence(null))}))};
   const rows=runtimeByLanguage.get(source.languageBase)??[];
   rows.push(row);runtimeByLanguage.set(source.languageBase,rows);
   totalBytes+=acquired.rawBytes;totalSampledCodePoints+=samplePoints;totalSegments+=checks.length;
   deps.onProgress?.(Object.freeze({
    event:"source-runtime-validation-completed",
    sourceId:source.sourceId,
    languageBase:source.languageBase,
    sourceIndex:sourceIndex+1,
    totalSources:registry.sources.length,
    sampledCodePoints:samplePoints,
    runtimeSegments:checks.length,
    elapsedMilliseconds:Date.now()-acquisitionStartedAt
   }));
  }catch(error){
   deps.onProgress?.(Object.freeze({
    event:"source-acquisition-or-validation-failed",
    sourceId:source.sourceId,
    languageBase:source.languageBase,
    sourceIndex:sourceIndex+1,
    totalSources:registry.sources.length,
    errorCode:error?.code??"SOURCE_ACQUISITION_FAILED",
    elapsedMilliseconds:Date.now()-acquisitionStartedAt
   }));
   throw error;
  }finally{
   sample="";
   if(acquired&&typeof acquired==="object")acquired.text="";
   acquired=null;
  }
 });
 for(const languageBase of LANGS){
  if((sampledCodePointsByLanguage.get(languageBase)??0)<MIN)fail("Combined source text is insufficient for "+languageBase,"LANGUAGE_TEXT_TOO_SHORT");
 }
 const sourceOrder=new Map(registry.sources.map((source,index)=>[source.sourceId,index]));
 const runtime=[...runtimeByLanguage.entries()].sort((a,b)=>LANGS.indexOf(a[0])-LANGS.indexOf(b[0])).map(([languageBase,rows])=>({
  languageBase,sourceCount:rows.length,sourceIds:rows.sort((left,right)=>sourceOrder.get(left.sourceId)-sourceOrder.get(right.sourceId)).map(row=>row.sourceId),
  segmentsTested:rows.reduce((sum,row)=>sum+row.segmentsTested,0),
  codePointsTested:rows.reduce((sum,row)=>sum+row.codePointsTested,0),
  allReconstructedExactly:rows.every(row=>row.allReconstructedExactly),
  layersByChunk:rows.flatMap(row=>row.layersByChunk)
 }));
 if(runtime.length!==30||runtime.some(item=>!item.allReconstructedExactly))fail("Runtime functional validation did not complete for all 30 languages.","RUNTIME30_VALIDATION_INCOMPLETE");
 return {
  schemaVersion:"runtime30-real-text-validation-report/1.2.0",
  status:"validated-30-language-runtime-against-allowlisted-real-text",
  policyId:registry.policyId,registryId:registry.registryId,targetLanguages:30,
  authorizedSourceCount:registry.sources.length,worksAcquired:sources.filter(Boolean).length,
  sourceFailures:acquisition.failures,
  languagesWithTemporaryText:new Set(sources.filter(Boolean).map(source=>source.languageBase)).size,languagesRuntimeValidated:runtime.filter(item=>item.allReconstructedExactly).length,
  totalSourceBytes:totalBytes,totalSampledCodePoints,totalRuntimeSegmentsTested:totalSegments,
  maxConcurrentSources,layerCoverage:summarizeRuntimeLayerCoverage(runtime),
  independentGoldValidation:false,independentHumanReview:false,
  trainingPerformed:false,externalModelCreated:false,derivedProfileCreated:false,productIncorporation:false,
  rawTextPersisted:false,rawTextPrinted:false,rawTextUploaded:false,rawTextCommitted:false,
  sources:sources.filter(Boolean),runtime,
  limitations:["This workflow performs functional runtime tests only; it does not train or create models/profiles.","The literary texts are not annotated gold and do not certify linguistic correctness, idiom coverage or cultural competence.","The Indonesian scan is OCR-derived and unreviewed.","Independent human validation and adjudication remain separate requirements."]
 };
}
async function main(){
 const options=parseOptions(process.argv.slice(2));
 const report=await validateApprovedLiteratureRuntime30(options);
 process.stdout.write(JSON.stringify(report,null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 main().catch(error=>{process.stderr.write(JSON.stringify({code:error?.code??"runtime30-test-validation-error",message:String(error?.message??error)})+"\n");process.exitCode=1;});
}
