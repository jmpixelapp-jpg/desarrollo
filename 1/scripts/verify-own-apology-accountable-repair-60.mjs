import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const file=resolve(root,"data/own-language-packs/drafts/own-original-apology-accountable-repair-60-v0.1.0.jsonl");
const rows=readFileSync(file,"utf8").trim().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch{throw new Error("JSON inválido línea "+(i+1))}});
const expected=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const ids=new Set(),sentences=new Set(),counts=new Map();
for(const r of rows){
 if(r.batchId!=="OWN-BASE-APOLOGY-ACCOUNTABLE-REPAIR-60-2026-12-02")throw Error("batchId incorrecto");
 if(!expected.includes(r.languageCode))throw Error("idioma inesperado "+r.languageCode);
 if(ids.has(r.entryId)||sentences.has(r.sentence))throw Error("ID/oración duplicados");
 ids.add(r.entryId);sentences.add(r.sentence);counts.set(r.languageCode,(counts.get(r.languageCode)||0)+1);
 if(!["accountable-apology","specific-repair-commitment"].includes(r.sampleKind))throw Error("tipo inválido");
 for(const k of ["sentenceSpan","actSpan"]){const s=r[k];if(!s||s.startUtf16!==0||s.endUtf16!==r.sentence.length||s.text!==r.sentence||r.sentence.slice(s.startUtf16,s.endUtf16)!==s.text)throw Error("span UTF-16 inválido "+r.entryId);}
 if(r.authorship.status!=="assistant-authored-original-draft"||r.authorship.translatedFrom!==null||r.authorship.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")throw Error("procedencia inválida");
 if(r.review.goldStatus!=="not-gold"||r.review.empiricalCorpusStatus!=="not-empirical-corpus"||r.packageIntegration!==false)throw Error("estado de revisión/integración inválido");
}
const apologies=rows.filter(r=>r.sampleKind==="accountable-apology").length,repairs=rows.filter(r=>r.sampleKind==="specific-repair-commitment").length;
if(rows.length!==60||counts.size!==30||[...counts.values()].some(n=>n!==2)||ids.size!==60||sentences.size!==60||apologies!==30||repairs!==30)throw Error("cobertura incompleta");
console.log(JSON.stringify({ok:true,records:rows.length,languages:counts.size,accountableApologies:apologies,specificRepairCommitments:repairs,uniqueIds:ids.size,uniqueSentences:sentences.size,spanErrors:0,packageIntegration:false},null,2));
