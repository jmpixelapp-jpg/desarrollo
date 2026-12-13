import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {admitWikisourceTrainingDocuments,assertWikisourceOptimizerSamples} from "../scripts/wikisource-training-admission.mjs";
const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const variants=[...languages,...Array.from({length:67},(_,i)=>"x"+i)];
function row(language,index){const text=(language+" ").repeat(300),hash=createHash("sha256").update(text,"utf8").digest("hex"),url="https://"+language+".wikisource.org/wiki/Work";return {datasetId:"wikimedia-wikisource",datasetVersion:"2026-12-08-wikisource-seed",baseLanguage:language,languageTag:language,languageTagWasExplicit:true,text,textSha256:hash,sourceUrl:url,sourceRecordId:"ws-"+language,documentId:"ws-doc-"+index,license:"cc-by-sa-4.0",attributionRequired:true,title:"Work "+language,creator:"Author "+language,attribution:{creator:"Author "+language,title:"Work "+language,sourceUrl:url,license:"cc-by-sa-4.0"},wikisource:{workLicense:"public-domain",sourceEdition:language,pageId:index+1,revisionId:index+100,reviewedSourcePin:{status:"exact-match",expectedPageId:index+1,expectedRevisionId:index+100,expectedTranscriptionLicenseId:"cc-by-sa-4.0"},rightsReview:{status:"approved",reviewMethod:"assistant-ai-evidence-review",reviewAssurance:"assistant-ai-reviewed-not-human-or-legal-certification",evidenceUrl:"https://example.org/rights"}}};}
const rows=languages.map(row),options={expectedLanguages:languages,expectedVariants:variants};
test("admite páginas fijadas y licenciadas como train-only en 30 idiomas",()=>{const result=admitWikisourceTrainingDocuments(rows,options);assert.equal(result.documents.length,30);assert.ok(result.documents.every(x=>x.split==="train"&&x.sourceId==="wikimedia-wikisource"));assert.equal(Object.keys(result.byLanguage).length,30);});
test("rechaza hash, tag, atribución y solapamiento incorrectos",()=>{assert.throws(()=>admitWikisourceTrainingDocuments(rows.map((r,i)=>i===0?{...r,textSha256:"0".repeat(64)}:r),options),/SHA-256/u);assert.throws(()=>admitWikisourceTrainingDocuments(rows.map((r,i)=>i===0?{...r,languageTag:"en-US"}:r),options),/idioma\/tag/u);assert.throws(()=>admitWikisourceTrainingDocuments(rows.map((r,i)=>i===0?{...r,attribution:null}:r),options),/atribución/u);assert.throws(()=>admitWikisourceTrainingDocuments(rows.map((r,i)=>i===0?{...r,sourceUrl:"https://example.org/forged"}:r),options),/procedencia HTTPS/u);assert.throws(()=>admitWikisourceTrainingDocuments(rows,{...options,heldOutHashes:new Set([rows[0].textSha256])}),/calibración\/test/u);});
test("rechaza cobertura incompleta, revisión no aprobada y pins alterados",()=>{assert.throws(()=>admitWikisourceTrainingDocuments(rows.slice(1),options),/30 idiomas/u);assert.throws(()=>admitWikisourceTrainingDocuments(rows.map((r,i)=>i===0?{...r,wikisource:{...r.wikisource,rightsReview:{...r.wikisource.rightsReview,status:"pending"}}}:r),options),/revisión IA/u);assert.throws(()=>admitWikisourceTrainingDocuments(rows.map((r,i)=>i===0?{...r,wikisource:{...r.wikisource,reviewedSourcePin:{...r.wikisource.reviewedSourcePin,expectedRevisionId:999}}}:r),options),/pin de página\/revisión\/licencia/u);});

test("exige recibos de muestras Wikisource en cada idioma para cada optimizador",()=>{
 const docs=languages.map(language=>({language,variant:language}));
 const samplesByLocaleAndSource=Object.fromEntries(languages.map(language=>[language+"/"+language+"|wikimedia-wikisource",12]));
 const receipt={samplesBySource:{"wikimedia-wikisource":360},samplesByLocaleAndSource};
 const accepted=assertWikisourceOptimizerSamples(docs,receipt,"test model");
 assert.equal(accepted.samples,360);
 assert.equal(Object.keys(accepted.samplesByLanguage).length,30);
 assert.throws(()=>assertWikisourceOptimizerSamples(docs,{...receipt,samplesBySource:{}},"test model"),/test model no consumió/u);
 assert.throws(()=>assertWikisourceOptimizerSamples(docs,{...receipt,samplesByLocaleAndSource:{...samplesByLocaleAndSource,"cs/cs|wikimedia-wikisource":0}},"test model"),/cs/u);
});
