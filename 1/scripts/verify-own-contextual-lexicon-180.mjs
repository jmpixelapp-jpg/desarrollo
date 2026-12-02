import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const BASE_LANGUAGES=Object.freeze([
 "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
 "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
export const CONCEPTS=Object.freeze([
 "COMPASS","HAND_LANTERN","FOOTPRINT_MARK","DOOR_HINGE","WATER_RIPPLE","WHISPER"
]);
export const PROFILE=Object.freeze({
 en:{scripts:["Latn"],direction:"ltr"},zh:{scripts:["Hani"],direction:"ltr"},
 es:{scripts:["Latn"],direction:"ltr"},fr:{scripts:["Latn"],direction:"ltr"},
 de:{scripts:["Latn"],direction:"ltr"},ru:{scripts:["Cyrl"],direction:"ltr"},
 ja:{scripts:["Hani","Hira","Kana"],direction:"ltr"},pt:{scripts:["Latn"],direction:"ltr"},
 it:{scripts:["Latn"],direction:"ltr"},ar:{scripts:["Arab"],direction:"rtl"},
 ko:{scripts:["Hang"],direction:"ltr"},nl:{scripts:["Latn"],direction:"ltr"},
 hi:{scripts:["Deva"],direction:"ltr"},bn:{scripts:["Beng"],direction:"ltr"},
 ur:{scripts:["Arab"],direction:"rtl"},tr:{scripts:["Latn"],direction:"ltr"},
 pl:{scripts:["Latn"],direction:"ltr"},sv:{scripts:["Latn"],direction:"ltr"},
 fa:{scripts:["Arab"],direction:"rtl"},id:{scripts:["Latn"],direction:"ltr"},
 vi:{scripts:["Latn"],direction:"ltr"},el:{scripts:["Grek"],direction:"ltr"},
 he:{scripts:["Hebr"],direction:"rtl"},uk:{scripts:["Cyrl"],direction:"ltr"},
 ro:{scripts:["Latn"],direction:"ltr"},cs:{scripts:["Latn"],direction:"ltr"},
 th:{scripts:["Thai"],direction:"ltr"},da:{scripts:["Latn"],direction:"ltr"},
 no:{scripts:["Latn"],direction:"ltr"},ta:{scripts:["Taml"],direction:"ltr"}
});
const SCRIPTS=Object.freeze({
 Latn:/\p{Script=Latin}/u,Hani:/\p{Script=Han}/u,Hira:/\p{Script=Hiragana}/u,
 Kana:/\p{Script=Katakana}/u,Cyrl:/\p{Script=Cyrillic}/u,Arab:/\p{Script=Arabic}/u,
 Hang:/\p{Script=Hangul}/u,Deva:/\p{Script=Devanagari}/u,Beng:/\p{Script=Bengali}/u,
 Grek:/\p{Script=Greek}/u,Hebr:/\p{Script=Hebrew}/u,Thai:/\p{Script=Thai}/u,
 Taml:/\p{Script=Tamil}/u
});
const BATCH_ID="CONTEXTUAL-LEXICON-180-2026-12-02";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"../data/own-language-packs");
const DATA_PATH=join(ROOT,"drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl");
const OLD_RESOURCES=[
 "resources/own-core-lexicon-0.1.0.jsonl",
 "resources/own-expanded-lexicon-0.2.0.jsonl",
 "drafts/own-expanded-lexicon-0.3.0.jsonl"
];
const EXPECTED_POS=Object.freeze(Object.fromEntries(CONCEPTS.map(x=>[x,x==="WHISPER"?"verb":"noun"])));
function fail(message){throw new Error("[contextual-lexicon-180] "+message);}
function parseJsonl(text,label){
 if(typeof text!=="string"||!text.endsWith("\n"))fail(label+" must be UTF-8 JSONL ending with newline.");
 const lines=text.slice(0,-1).split("\n");
 if(lines.some(line=>!line.trim()))fail(label+" contains an empty line.");
 return lines.map((line,i)=>{try{return JSON.parse(line);}catch(error){fail(label+" invalid JSON at line "+(i+1)+": "+String(error));}});
}
function normalizedLemma(value){return value.normalize("NFC").toLocaleLowerCase("und").replace(/\s+/gu," ").trim();}
export function validateOwnContextualLexicon180(source){
 const rows=parseJsonl(source,"batch");
 if(rows.length!==180)fail("expected 180 entries; observed "+rows.length+".");
 const ids=new Set(),perLanguage=new Map(BASE_LANGUAGES.map(code=>[code,[]]));
 for(let i=0;i<rows.length;i++){
  const row=rows[i],line=i+1;
  if(!row||row.schemaVersion!=="0.1.0"||row.batchId!==BATCH_ID)fail("schema/batch mismatch at line "+line+".");
  if(!BASE_LANGUAGES.includes(row.languageCode))fail("unsupported language at line "+line+".");
  const code=row.languageCode,profile=PROFILE[code];
  if(row.languageTag!==code||row.variantTag!==code)fail("language/variant mismatch at line "+line+".");
  if(!Array.isArray(row.scriptCodes)||JSON.stringify(row.scriptCodes)!==JSON.stringify(profile.scripts)||row.direction!==profile.direction)fail("script/direction mismatch at line "+line+".");
  if(!CONCEPTS.includes(row.conceptId)||row.partOfSpeech!==EXPECTED_POS[row.conceptId])fail("unknown concept or POS at line "+line+".");
  if(row.entryId!==code+"-"+row.conceptId.toLowerCase()+"-004"||ids.has(row.entryId))fail("invalid or duplicate entryId at line "+line+".");
  if(typeof row.lemma!=="string"||!row.lemma.trim()||row.lemma.length>256)fail("invalid lemma at line "+line+".");
  if(typeof row.contextDefinition!=="string"||row.contextDefinition.trim().length<18)fail("context definition missing/short at line "+line+".");
  if(typeof row.exampleText!=="string"||row.exampleText.trim().length<16)fail("example missing/short at line "+line+".");
  if(typeof row.semanticDomain!=="string"||!row.semanticDomain)fail("semantic domain missing at line "+line+".");
  if(!row.authorship||row.authorship.status!=="assistant-authored-original-draft"||
     row.authorship.writtenSpecificallyFor!=="Motor Literario"||
     row.authorship.writtenDirectlyInTargetLanguage!==true||
     row.authorship.translatedFrom!==null||row.authorship.externalTextCopied!==false)fail("authorship declaration mismatch at line "+line+".");
  if(row.sourcePolicy!=="no-third-party-dataset-used"||row.packageIntegration!==false)fail("source/integration state mismatch at line "+line+".");
  if(!row.review||row.review.nativeSpeakerStatus!=="pending"||
     row.review.rightsStatus!=="pending-human-review"||row.review.privacyStatus!=="pending"||
     row.review.goldStatus!=="not-gold"||row.review.empiricalCorpusStatus!=="not-empirical-corpus")fail("review state mismatch at line "+line+".");
  ids.add(row.entryId);
  perLanguage.get(code).push(row);
 }
 for(const code of BASE_LANGUAGES){
  const group=perLanguage.get(code);
  if(group.length!==6)fail(code+" must contain exactly six entries.");
  if(new Set(group.map(x=>x.conceptId)).size!==6)fail(code+" has duplicate/missing concepts.");
  if(new Set(group.map(x=>normalizedLemma(x.lemma))).size!==6)fail(code+" has duplicate lemmas.");
  const allText=group.map(x=>x.lemma+" "+x.contextDefinition+" "+x.exampleText).join(" ");
  for(const script of PROFILE[code].scripts)if(!SCRIPTS[script].test(allText))fail(code+" content lacks declared script "+script+".");
 }
 return rows;
}
export async function verifyOwnContextualLexicon180(){
 const bytes=await readFile(DATA_PATH);
 const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 const rows=validateOwnContextualLexicon180(text);
 let oldEntryCount=0,oldConceptCount=0;
 for(const code of BASE_LANGUAGES){
  const packageRoot=join(ROOT,"packages",code);
  const oldIds=new Set(),oldConcepts=new Set(),oldLemmas=new Set();
  for(const relative of OLD_RESOURCES){
   const source=await readFile(join(packageRoot,relative));
   const oldRows=parseJsonl(new TextDecoder("utf-8",{fatal:true}).decode(source),code+"/"+relative);
   for(const old of oldRows){
    oldEntryCount++;
    oldIds.add(old.entryId);oldConcepts.add(old.conceptId);oldLemmas.add(normalizedLemma(old.lemma));
   }
  }
  const current=rows.filter(row=>row.languageCode===code);
  for(const row of current){
   if(oldIds.has(row.entryId))fail(code+" entryId already exists in prior lexicon: "+row.entryId+".");
   if(oldConcepts.has(row.conceptId))fail(code+" conceptId already exists in prior lexicon: "+row.conceptId+".");
   if(oldLemmas.has(normalizedLemma(row.lemma)))fail(code+" lemma already exists in prior lexicon: "+row.lemma+".");
  }
  oldConceptCount+=oldConcepts.size;
 }
 return {
  status:"verified-unregistered-draft",
  batchId:BATCH_ID,
  languageCount:BASE_LANGUAGES.length,
  entryCount:rows.length,
  entriesPerLanguage:6,
  concepts:CONCEPTS,
  priorLexiconEntryCount:oldEntryCount,
  priorConceptsChecked:oldConceptCount,
  duplicateIdsAgainstPrior:0,
  duplicateConceptsAgainstPrior:0,
  duplicateLemmasAgainstPrior:0,
  packageIntegration:false,
  byteLength:bytes.byteLength,
  sha256:createHash("sha256").update(bytes).digest("hex"),
  nativeSpeakerReviewPending:true,
  empiricalCorpusCount:0,
  approvedResourceCount:0
 };
}
const invoked=process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href;
if(invoked)verifyOwnContextualLexicon180().then(result=>console.log(JSON.stringify(result,null,2))).catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
