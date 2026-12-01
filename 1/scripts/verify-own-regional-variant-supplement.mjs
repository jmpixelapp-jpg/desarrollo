import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED_TAGS=["ar-AE","ar-EG","ar-MA","ar-SA","bn-BD","bn-IN","cs-CZ","da-DK","de-AT","de-CH","de-DE","el-CY","el-GR","en-AU","en-CA","en-GB","en-US","es-419","es-AR","es-ES","es-MX","fa-AF","fa-IR","fr-BE","fr-CA","fr-FR","he-IL","hi-IN","id-ID","it-CH","it-IT","ja-JP","ko-KP","ko-KR","nb","nb-NO","nl-BE","nl-NL","nn","nn-NO","no-NO","pl-PL","pt-BR","pt-PT","ro-MD","ro-RO","ru-RU","ru-UA","sv-FI","sv-SE","ta-IN","ta-LK","ta-SG","th-TH","tr-TR","uk-UA","ur-IN","ur-PK","vi-VN","zh-CN","zh-HK","zh-Hans","zh-Hans-CN","zh-Hant","zh-Hant-HK","zh-Hant-TW","zh-TW"];
const RTL=new Set(["ar-EG","ar-SA","ar-MA","ar-AE","ur-PK","ur-IN","fa-IR","fa-AF","he-IL"]);
const DATA=resolve(dirname(fileURLToPath(import.meta.url)),"../data/own-language-packs/drafts/own-regional-variant-supplement-134-v0.1.0.jsonl");
const KINDS=["micro-narrative","two-turn-dialogue"];
export function validateRegionalVariantSupplement(source){
 assert.equal(typeof source,"string");
 const lines=source.split(String.fromCharCode(10)).filter(Boolean);
 const rows=lines.map((line,index)=>{
  let x;try{x=JSON.parse(line)}catch(e){throw new Error(`invalid JSONL at row ${index+1}: ${String(e)}`)}
  assert.equal(x.schemaVersion,"0.1.0");
  assert.ok(EXPECTED_TAGS.includes(x.languageTag),`unexpected regional tag ${x.languageTag}`);
  assert.equal(x.sampleId,`variant-${x.languageTag}-${x.sampleKind==="micro-narrative"?"micro":"dialogue"}`);
  const expectedCode=(x.languageTag==="nb"||x.languageTag.startsWith("nb-")||x.languageTag==="nn"||x.languageTag.startsWith("nn-"))?"no":x.languageTag.split("-")[0];
  assert.equal(x.languageCode,expectedCode);
  assert.ok(Array.isArray(x.scriptCodes)&&x.scriptCodes.length>0);
  assert.equal(x.direction,RTL.has(x.languageTag)?"rtl":"ltr");
  assert.ok(KINDS.includes(x.sampleKind));
  assert.ok(typeof x.text==="string"&&[...x.text.trim()].length>=20,"sample needs at least 20 Unicode code points");
  assert.ok(typeof x.regionalNote==="string"&&x.regionalNote.length>0);
  assert.equal(x.authorship.status,"assistant-authored-original-draft");
  assert.equal(x.authorship.writtenSpecificallyFor,"Motor Literario");
  assert.equal(x.authorship.translatedFrom,null);
  assert.equal(x.authorship.externalTextCopied,false);
  assert.equal(x.review.nativeSpeakerStatus,"pending");
  assert.equal(x.review.regionalUsageStatus,"pending");
  assert.equal(x.review.rightsStatus,"pending-human-review");
  assert.equal(x.review.privacyStatus,"pending");
  assert.equal(x.review.goldStatus,"not-gold");
  assert.equal(x.review.empiricalCorpusStatus,"not-empirical-corpus");
  return x;
 });
 assert.equal(rows.length,134,"regional supplement must contain exactly 134 rows");
 assert.equal(new Set(rows.map(x=>x.sampleId)).size,134,"sample IDs must be unique");
 for(const tag of EXPECTED_TAGS){
  const group=rows.filter(x=>x.languageTag===tag);
  assert.equal(group.length,2,`${tag} must have exactly two supplement samples`);
  assert.deepEqual(new Set(group.map(x=>x.sampleKind)),new Set(KINDS),`${tag} must have micro-narrative and dialogue`);
 }
 return rows;
}
export async function verifyRegionalVariantSupplement(){
 const bytes=await readFile(DATA);
 const rows=validateRegionalVariantSupplement(bytes.toString("utf8"));
 return {variantCount:EXPECTED_TAGS.length,rowCount:rows.length,languageCount:new Set(rows.map(x=>x.languageCode)).size,byteLength:bytes.byteLength,sha256:createHash("sha256").update(bytes).digest("hex"),nativeReviewPending:rows.every(x=>x.review.nativeSpeakerStatus==="pending"),empiricalCorpusCount:0};
}
const direct=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(direct)console.log(JSON.stringify(await verifyRegionalVariantSupplement(),null,2));
