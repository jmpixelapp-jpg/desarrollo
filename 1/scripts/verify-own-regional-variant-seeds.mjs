import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const EXPECTED=["en-US","en-GB","en-CA","en-AU","zh-Hans","zh-Hant","zh-Hans-CN","zh-Hant-TW","zh-Hant-HK","zh-CN","zh-TW","zh-HK","es-ES","es-MX","es-AR","es-419","fr-FR","fr-CA","fr-BE","de-DE","de-AT","de-CH","ru-RU","ru-UA","ja-JP","pt-BR","pt-PT","it-IT","it-CH","ar-EG","ar-SA","ar-MA","ar-AE","ko-KR","ko-KP","nl-NL","nl-BE","hi-IN","bn-BD","bn-IN","ur-PK","ur-IN","tr-TR","pl-PL","sv-SE","sv-FI","fa-IR","fa-AF","id-ID","vi-VN","el-GR","el-CY","he-IL","uk-UA","ro-RO","ro-MD","cs-CZ","th-TH","da-DK","no-NO","ta-IN","ta-LK","ta-SG","nb","nb-NO","nn","nn-NO"];
const RTL=new Set(["ar-EG","ar-SA","ar-MA","ar-AE","ur-PK","ur-IN","fa-IR","fa-AF","he-IL"]);
const DATA=resolve(dirname(fileURLToPath(import.meta.url)),"../data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl");
export function validateRegionalVariantSeeds(source){
 assert.equal(typeof source,"string");
 const rows=source.split(String.fromCharCode(10)).filter(Boolean).map((line,i)=>{
  let x;try{x=JSON.parse(line)}catch(e){throw new Error(`invalid JSONL row ${i+1}: ${String(e)}`)}
  assert.equal(x.schemaVersion,"0.1.0");assert.equal(x.sampleId,`variant-${x.languageTag}`);
  assert.ok(EXPECTED.includes(x.languageTag),`unexpected variant ${x.languageTag}`);
  const expectedCode=(x.languageTag==="nb"||x.languageTag.startsWith("nb-")||x.languageTag==="nn"||x.languageTag.startsWith("nn-"))?"no":x.languageTag.split("-")[0];
  assert.equal(x.languageCode,expectedCode,"languageCode must match its base tag (Norwegian nb/nn map to no)");
  assert.ok(Array.isArray(x.scriptCodes)&&x.scriptCodes.length>0);
  assert.ok(x.scriptCodes.every(code=>["Latn","Hans","Hant","Cyrl","Arab","Hani","Hira","Kana","Hang","Deva","Beng","Grek","Hebr","Thai","Taml"].includes(code)));
  assert.equal(x.direction,RTL.has(x.languageTag)?"rtl":"ltr");
  assert.equal(x.sampleKind,"regional-variant-prose");assert.ok([...x.text.trim()].length>=20,"sample must contain at least 20 Unicode code points");
  assert.ok(x.regionalNote.trim().length>0);
  assert.equal(x.authorship.status,"assistant-authored-original-draft");assert.equal(x.authorship.translatedFrom,null);assert.equal(x.authorship.externalTextCopied,false);
  assert.equal(x.review.nativeSpeakerStatus,"pending");assert.equal(x.review.regionalUsageStatus,"pending");
  assert.equal(x.review.rightsStatus,"pending-human-review");assert.equal(x.review.privacyStatus,"pending");
  assert.equal(x.review.goldStatus,"not-gold");assert.equal(x.review.empiricalCorpusStatus,"not-empirical-corpus");return x;
 });
 assert.equal(rows.length,EXPECTED.length,"regional variant count mismatch");
 assert.deepEqual(rows.map(x=>x.languageTag).sort(),[...EXPECTED].sort(),"a target variant is missing or duplicated");
 assert.equal(new Set(rows.map(x=>x.sampleId)).size,EXPECTED.length);return rows;
}
export async function verifyRegionalVariantSeeds(){const bytes=await readFile(DATA);const rows=validateRegionalVariantSeeds(bytes.toString("utf8"));return{variantCount:rows.length,languageCount:new Set(rows.map(x=>x.languageCode)).size,byteLength:bytes.byteLength,sha256:createHash("sha256").update(bytes).digest("hex"),nativeReviewPending:rows.every(x=>x.review.nativeSpeakerStatus==="pending"),empiricalCorpusCount:0}}
const direct=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);if(direct)console.log(JSON.stringify(await verifyRegionalVariantSeeds(),null,2));
