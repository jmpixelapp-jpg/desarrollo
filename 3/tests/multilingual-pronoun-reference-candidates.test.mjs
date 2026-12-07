import test from "node:test";
import assert from "node:assert/strict";
import { scanMultilingualPronounReferenceCandidates } from "../dist/multilingual-pronoun-reference-candidates.js";
import { segmentMultilingualSentenceUnits } from "../dist/multilingual-sentence-units.js";

const samples = [
 ["en","She returned.","She"],["zh","她回来了。","她"],["es","Ella volvió.","Ella"],["fr","Elle revient.","Elle"],
 ["de","Sie kam zurück.","Sie"],["ru","Она вернулась.","Она"],["ja","彼女は戻った。","彼女"],["pt","Ela voltou.","Ela"],
 ["it","Lei è tornata.","Lei"],["ar","هي عادت.","هي"],["ko","그녀가 돌아왔다.","그녀"],["nl","Zij kwam terug.","Zij"],
 ["hi","वह लौटी।","वह"],["bn","সে ফিরেছে।","সে"],["ur","وہ واپس آئی۔","وہ"],["tr","O geri döndü.","O"],
 ["pl","Ona wróciła.","Ona"],["sv","Hon kom tillbaka.","Hon"],["fa","او برگشت.","او"],["id","Dia kembali.","Dia"],
 ["vi","Cô ấy quay lại.","Cô"],["el","Εκείνη επέστρεψε.","Εκείνη"],["he","היא חזרה.","היא"],["uk","Вона повернулася.","Вона"],
 ["ro","Ea s-a întors.","Ea"],["cs","Ona se vrátila.","Ona"],["th","เธอกลับมา","เธอ"],["da","Hun kom tilbage.","Hun"],
 ["no","Hun kom tilbake.","Hun"],["ta","அவள் திரும்பினாள்.","அவள்"]
];
const snap=(language,text)=>({projectId:"p",documentId:"d",revision:8,language,text,sourceFormat:"txt"});

test("has a referential-form candidate sample for all 30 target language codes",()=>{
 assert.equal(samples.length,30);
 for(const [language,text,form] of samples){
  const report=scanMultilingualPronounReferenceCandidates(snap(language,text));
  assert.ok(report.candidates.some(item=>item.lexeme===form),language);
 }
});

test("preserves exact source spans and full sentence context",()=>{
 const text="🙂 Antes. Ella no volvió. Después.";
 const report=scanMultilingualPronounReferenceCandidates(snap("es",text));
 const item=report.candidates.find(candidate=>candidate.lexeme==="Ella");
 assert.ok(item);
 assert.equal(text.slice(item.evidence.start,item.evidence.end),"Ella");
 assert.equal(item.contextEvidence.excerpt,"Ella no volvió");
 assert.equal(text.slice(item.contextEvidence.start,item.contextEvidence.end),item.contextEvidence.excerpt);
 assert.equal(item.evidence.revision,8);
});

test("labels all matches as unresolved reference candidates",()=>{
 const report=scanMultilingualPronounReferenceCandidates(snap("en","She saw herself."));
 assert.ok(report.candidates.length>0);
 assert.ok(report.candidates.every(item=>item.status==="reference-form-candidate-antecedent-unresolved"));
});

test("avoids English substring matches inside ordinary words",()=>{
 const report=scanMultilingualPronounReferenceCandidates(snap("en","The shell is on the shelf."));
 assert.equal(report.candidates.length,0);
});

test("marks CJK substring matches as requiring context",()=>{
 const report=scanMultilingualPronounReferenceCandidates(snap("ja","彼女は戻った。"));
 const item=report.candidates.find(candidate=>candidate.lexeme==="彼女");
 assert.ok(item);
 assert.equal(item.matchContext,"word-internal-context-required");
});

test("reuses segmentation only for the exact snapshot revision",()=>{
 const snapshot=snap("es","Ella volvió.");
 const units=segmentMultilingualSentenceUnits(snapshot);
 assert.ok(scanMultilingualPronounReferenceCandidates(snapshot,units).candidates.length>0);
 assert.throws(()=>scanMultilingualPronounReferenceCandidates(snapshot,{...units,revision:9}),/snapshot exacto/u);
});

test("rejects unsupported language and oversized documents",()=>{
 assert.throws(()=>scanMultilingualPronounReferenceCandidates(snap("und","Text.")),/30 idiomas/u);
 assert.throws(()=>scanMultilingualPronounReferenceCandidates(snap("es","x".repeat(2_000_001))),/2.000.000/u);
});


test("marks Korean pronoun+particle matches as context-dependent",()=>{
 const report=scanMultilingualPronounReferenceCandidates(snap("ko","그녀가 돌아왔다."));
 const item=report.candidates.find(candidate=>candidate.lexeme==="그녀");
 assert.ok(item);
 assert.equal(item.matchContext,"word-internal-context-required");
});

 
test("recognizes Korean pronoun forms attached to grammatical particles",()=>{
 const report=scanMultilingualPronounReferenceCandidates(snap("ko","그녀가 돌아왔다. 그는 집에 갔다."));
 const woman=report.candidates.find(candidate=>candidate.lexeme==="그녀");
 const man=report.candidates.find(candidate=>candidate.lexeme==="그");
 assert.ok(woman);
 assert.ok(man);
 assert.equal(woman.matchContext,"word-internal-context-required");
 assert.equal(man.matchContext,"word-internal-context-required");
});

test("does not treat Korean syllables inside ordinary words as pronouns",()=>{
 const report=scanMultilingualPronounReferenceCandidates(snap("ko","이야기 그리고 그림."));
 assert.equal(report.candidates.length,0);
});

test("does not extract a shorter Korean pronoun from a longer pronoun form",()=>{
 const report=scanMultilingualPronounReferenceCandidates(snap("ko","그녀가 돌아왔다."));
 assert.deepEqual(report.candidates.map(candidate=>candidate.lexeme),["그녀"]);
});

test("rejects prepared segmentation with forged evidence even when snapshot identifiers match",()=>{
 const snapshot=snap("es","Ella volvió.");
 const units=segmentMultilingualSentenceUnits(snapshot);
 const forged={...units,units:units.units.map((unit,index)=>index===0?{
  ...unit,evidence:{...unit.evidence,excerpt:"Otra cosa"}
 }:unit)};
 assert.throws(()=>scanMultilingualPronounReferenceCandidates(snapshot,forged),/no coincide con el snapshot exacto/u);
});

test("rejects prepared segmentation with inconsistent unit order or boundary counters",()=>{
 const snapshot=snap("es","Ella volvió. Después regresó.");
 const units=segmentMultilingualSentenceUnits(snapshot);
 const reversed={...units,units:[...units.units].reverse()};
 assert.throws(()=>scanMultilingualPronounReferenceCandidates(snapshot,reversed),/fuera de orden/u);
 const badCounts={...units,counts:{...units.counts,terminalPunctuationBoundaries:units.counts.terminalPunctuationBoundaries+1}};
 assert.throws(()=>scanMultilingualPronounReferenceCandidates(snapshot,badCounts),/contadores de límites/u);
});


test("matches canonically decomposed accented pronouns without changing source evidence",()=>{
 const text="🙂 E\\u0301l volvió. Despue\\u0301s, e\\u0301l salió.";
 const report=scanMultilingualPronounReferenceCandidates(snap("es",text));
 const matches=report.candidates.filter(item=>item.lexeme==="E\\u0301l"||item.lexeme==="e\\u0301l");
 assert.equal(matches.length,2);
 assert.ok(matches.every(item=>text.slice(item.evidence.start,item.evidence.end)===item.lexeme));
 assert.ok(matches.every(item=>item.contextEvidence.excerpt===text.slice(item.contextEvidence.start,item.contextEvidence.end)));
});
