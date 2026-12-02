import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const BASE_LANGUAGES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
export const SAMPLE_KINDS = Object.freeze([
  "descriptive-prose","micro-narrative","procedural-instructions","multi-turn-dialogue"
]);
export const LANGUAGE_PROFILE = Object.freeze({
  en:{scripts:["Latn"],direction:"ltr"}, zh:{scripts:["Hani"],direction:"ltr"},
  es:{scripts:["Latn"],direction:"ltr"}, fr:{scripts:["Latn"],direction:"ltr"},
  de:{scripts:["Latn"],direction:"ltr"}, ru:{scripts:["Cyrl"],direction:"ltr"},
  ja:{scripts:["Hani","Hira","Kana"],direction:"ltr"}, pt:{scripts:["Latn"],direction:"ltr"},
  it:{scripts:["Latn"],direction:"ltr"}, ar:{scripts:["Arab"],direction:"rtl"},
  ko:{scripts:["Hang"],direction:"ltr"}, nl:{scripts:["Latn"],direction:"ltr"},
  hi:{scripts:["Deva"],direction:"ltr"}, bn:{scripts:["Beng"],direction:"ltr"},
  ur:{scripts:["Arab"],direction:"rtl"}, tr:{scripts:["Latn"],direction:"ltr"},
  pl:{scripts:["Latn"],direction:"ltr"}, sv:{scripts:["Latn"],direction:"ltr"},
  fa:{scripts:["Arab"],direction:"rtl"}, id:{scripts:["Latn"],direction:"ltr"},
  vi:{scripts:["Latn"],direction:"ltr"}, el:{scripts:["Grek"],direction:"ltr"},
  he:{scripts:["Hebr"],direction:"rtl"}, uk:{scripts:["Cyrl"],direction:"ltr"},
  ro:{scripts:["Latn"],direction:"ltr"}, cs:{scripts:["Latn"],direction:"ltr"},
  th:{scripts:["Thai"],direction:"ltr"}, da:{scripts:["Latn"],direction:"ltr"},
  no:{scripts:["Latn"],direction:"ltr"}, ta:{scripts:["Taml"],direction:"ltr"}
});
const SCRIPT_PATTERNS = Object.freeze({
  Latn:/\p{Script=Latin}/u, Hani:/\p{Script=Han}/u,
  Hira:/\p{Script=Hiragana}/u, Kana:/\p{Script=Katakana}/u,
  Cyrl:/\p{Script=Cyrillic}/u, Arab:/\p{Script=Arabic}/u,
  Hang:/\p{Script=Hangul}/u, Deva:/\p{Script=Devanagari}/u,
  Beng:/\p{Script=Bengali}/u, Grek:/\p{Script=Greek}/u,
  Hebr:/\p{Script=Hebrew}/u, Thai:/\p{Script=Thai}/u,
  Taml:/\p{Script=Tamil}/u
});
const DATA_PATH=resolve(dirname(fileURLToPath(import.meta.url)),
  "../data/own-language-packs/drafts/own-original-language-content-120-v0.2.0.jsonl");

export function validateOwnLanguageContentBatch120(source){
  assert.equal(typeof source,"string");
  const rows=source.split(/\r?\n/u).filter(Boolean).map((line,index)=>{
    let row;
    try{row=JSON.parse(line);}catch(error){throw new Error(`invalid JSONL line ${index+1}: ${String(error)}`);}
    assert.equal(row.schemaVersion,"0.2.0");
    assert.equal(row.batchId,"OWN-CONTENT-120-2026-12-01");
    assert.match(row.sampleId,/^[a-z]{2}-00[4-7]$/u);
    assert.ok(BASE_LANGUAGES.includes(row.languageCode));
    assert.equal(row.languageTag,row.languageCode);
    const profile=LANGUAGE_PROFILE[row.languageCode];
    assert.deepEqual(row.scriptCodes,profile.scripts);
    assert.equal(row.direction,profile.direction);
    assert.ok(SAMPLE_KINDS.includes(row.sampleKind));
    assert.ok(typeof row.topic==="string"&&row.topic.length>3);
    assert.ok(typeof row.text==="string"&&row.text.trim().length>=70,`text too short: ${row.sampleId}`);
    assert.equal(row.authorship.status,"assistant-authored-original-draft");
    assert.equal(row.authorship.writtenSpecificallyFor,"Motor Literario");
    assert.equal(row.authorship.writtenDirectlyInTargetLanguage,true);
    assert.equal(row.authorship.translatedFrom,null);
    assert.equal(row.authorship.externalTextCopied,false);
    assert.equal(row.review.nativeSpeakerStatus,"pending");
    assert.equal(row.review.rightsStatus,"pending-human-review");
    assert.equal(row.review.privacyStatus,"pending");
    assert.equal(row.review.goldStatus,"not-gold");
    assert.equal(row.review.empiricalCorpusStatus,"not-empirical-corpus");
    return row;
  });
  assert.equal(rows.length,120,"expected exactly 120 new language records");
  assert.equal(new Set(rows.map(row=>row.sampleId)).size,120,"sample IDs must be unique");
  for(const code of BASE_LANGUAGES){
    const group=rows.filter(row=>row.languageCode===code);
    assert.equal(group.length,4,`${code} must contain exactly four new records`);
    assert.deepEqual(new Set(group.map(row=>row.sampleKind)),new Set(SAMPLE_KINDS));
    assert.equal(new Set(group.map(row=>row.text)).size,4);
    const combined=group.map(row=>row.text).join(" ");
    for(const script of LANGUAGE_PROFILE[code].scripts){
      assert.ok(SCRIPT_PATTERNS[script].test(combined),`${code} content lacks script ${script}`);
    }
  }
  return rows;
}

export async function verifyOwnLanguageContentBatch120(){
  const bytes=await readFile(DATA_PATH);
  const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  const rows=validateOwnLanguageContentBatch120(text);
  return {
    batchId:"OWN-CONTENT-120-2026-12-01",
    languageCount:BASE_LANGUAGES.length,
    recordCount:rows.length,
    recordsPerLanguage:4,
    contentKinds:SAMPLE_KINDS,
    byteLength:bytes.byteLength,
    sha256:createHash("sha256").update(bytes).digest("hex"),
    nativeReviewPending:rows.every(row=>row.review.nativeSpeakerStatus==="pending"),
    empiricalCorpusCount:0,
    approvedResourceCount:0
  };
}
const invoked=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked)console.log(JSON.stringify(await verifyOwnLanguageContentBatch120(),null,2));
