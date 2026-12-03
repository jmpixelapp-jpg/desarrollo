import test from "node:test";
import assert from "node:assert/strict";
import {proposeMultilingualClauseFragments} from "../dist/multilingual-clause-fragment-candidates.js";
import {segmentMultilingualSentenceUnits} from "../dist/multilingual-sentence-units.js";
import {scanMultilingualConnectiveCandidates} from "../dist/multilingual-connective-candidates.js";
const snap=(language,text)=>({projectId:"p",documentId:"d",revision:2,language,text,sourceFormat:"txt"});
test("creates a split hypothesis around an explicit Spanish connective",()=>{const s=snap("es","No vino porque llovía.");const r=proposeMultilingualClauseFragments(s);const c=r.candidates.find(x=>x.triggerKind==="connective"&&x.triggerEvidence.excerpt==="porque");assert.ok(c);assert.equal(c.leftFragment.excerpt,"No vino");assert.equal(c.rightFragment.excerpt,"llovía");});
test("keeps punctuation triggers distinct from connective triggers",()=>{const r=proposeMultilingualClauseFragments(snap("es","Llegó, saludó; después salió: volvió."));assert.equal(r.counts.punctuationTriggers,3);});
test("retains ambiguous overlapping connective hypotheses",()=>{const r=proposeMultilingualClauseFragments(snap("es","Dijo que si podía vendría."));assert.ok(r.candidates.filter(x=>x.triggerKind==="connective").length>=2);});
test("supports unspaced Chinese text with exact offsets",()=>{const s=snap("zh","因为下雨，所以延期。");const r=proposeMultilingualClauseFragments(s);const c=r.candidates.find(x=>x.triggerEvidence.excerpt==="所以");assert.ok(c);assert.equal(s.text.slice(c.triggerEvidence.start,c.triggerEvidence.end),"所以");});
test("keeps offsets UTF-16 after supplementary characters",()=>{const s=snap("en","😀I stayed because it rained.");const r=proposeMultilingualClauseFragments(s);const c=r.candidates.find(x=>x.triggerEvidence.excerpt==="because");assert.ok(c);assert.equal(s.text.slice(c.triggerEvidence.start,c.triggerEvidence.end),"because");});
test("does not create candidates for empty documents",()=>{assert.equal(proposeMultilingualClauseFragments(snap("en","")).candidates.length,0);});
test("rejects unsupported language through upstream segmentation",()=>{assert.throws(()=>proposeMultilingualClauseFragments(snap("und","text")));});
test("evidence always matches the exact snapshot revision",()=>{const s=snap("pt","Ficou porque chovia, mas voltou.");const r=proposeMultilingualClauseFragments(s);for(const c of r.candidates){assert.equal(c.triggerEvidence.revision,2);assert.equal(s.text.slice(c.triggerEvidence.start,c.triggerEvidence.end),c.triggerEvidence.excerpt);for(const e of [c.leftFragment,c.rightFragment].filter(Boolean))assert.equal(s.text.slice(e.start,e.end),e.excerpt);}});
test("marks every output as a hypothesis, never a clause parse",()=>{const r=proposeMultilingualClauseFragments(snap("de","Weil es regnet, bleiben wir."));assert.ok(r.candidates.every(c=>c.status==="fragment-boundary-hypothesis-not-clause"));});
test("retains punctuation with only one side as an inspectable trigger",()=>{const r=proposeMultilingualClauseFragments(snap("en",",start"));assert.equal(r.counts.oneSidedTriggers,1);});
test("reports unit and trigger counts consistently",()=>{const r=proposeMultilingualClauseFragments(snap("fr","Il vient parce que tu appelles, puis repart."));assert.equal(r.counts.connectiveTriggers,r.candidates.filter(c=>c.triggerKind==="connective").length);assert.equal(r.counts.punctuationTriggers,r.candidates.filter(c=>c.triggerKind==="punctuation").length);});

test("excludes the connective from both fragments and clamps them to their sentence unit",()=>{
 const s=snap("es","Primera. No vino porque llovía. Tercera.");
 const r=proposeMultilingualClauseFragments(s);
 const c=r.candidates.find(x=>x.triggerKind==="connective"&&x.triggerEvidence.excerpt==="porque");
 assert.ok(c);
 assert.equal(c.leftFragment.excerpt,"No vino");
 assert.equal(c.rightFragment.excerpt,"llovía");
 assert.ok(c.leftFragment.start>=s.text.indexOf("No vino"));
 assert.ok(c.rightFragment.end<=s.text.indexOf("Tercera."));
 assert.ok(!c.leftFragment.excerpt.includes("porque"));
 assert.ok(!c.rightFragment.excerpt.includes("porque"));
});

test("excludes a multiword French connective as one complete trigger",()=>{
 const s=snap("fr","Elle reste parce que la route est fermée.");
 const r=proposeMultilingualClauseFragments(s);
 const candidate=r.candidates.find(x=>x.triggerKind==="connective"&&x.triggerEvidence.excerpt==="parce que");
 assert.ok(candidate);
 assert.equal(candidate.leftFragment.excerpt,"Elle reste");
 assert.equal(candidate.rightFragment.excerpt,"la route est fermée");
 assert.equal(s.text.slice(candidate.triggerEvidence.start,candidate.triggerEvidence.end),"parce que");
});
test("keeps punctuation fragment hypotheses within the exact sentence unit",()=>{
 const s=snap("es","Antes. Llegó, saludó. Después.");
 const r=proposeMultilingualClauseFragments(s);
 const candidate=r.candidates.find(x=>x.triggerKind==="punctuation"&&x.triggerEvidence.excerpt===",");
 assert.ok(candidate);
 assert.equal(candidate.leftFragment.excerpt,"Llegó");
 assert.equal(candidate.rightFragment.excerpt,"saludó");
 assert.ok(candidate.leftFragment.start>=s.text.indexOf("Llegó"));
 assert.ok(candidate.rightFragment.end<=s.text.indexOf("Después."));
});

test("keeps connective-free fragment boundaries for one causal cue in each of the 30 target languages",()=>{
 const samples=[
  ["en","because"],["zh","因为"],["es","porque"],["fr","parce que"],["de","weil"],
  ["ru","потому что"],["ja","ので"],["pt","porque"],["it","perché"],["ar","لأن"],
  ["ko","왜냐하면"],["nl","omdat"],["hi","क्योंकि"],["bn","কারণ"],["ur","کیونکہ"],
  ["tr","çünkü"],["pl","ponieważ"],["sv","eftersom"],["fa","چون"],["id","karena"],
  ["vi","bởi vì"],["el","επειδή"],["he","כי"],["uk","тому що"],["ro","deoarece"],
  ["cs","protože"],["th","เพราะ"],["da","fordi"],["no","fordi"],["ta","ஏனெனில்"]
 ];
 assert.equal(samples.length,30);
 for(const [language,cue] of samples){
  const s=snap(language,"X "+cue+" Y.");
  const r=proposeMultilingualClauseFragments(s);
  const found=r.candidates.find(x=>x.triggerKind==="connective"&&x.triggerEvidence.excerpt===cue);
  assert.ok(found,language+" should locate its fixture cue");
  assert.equal(found.leftFragment?.excerpt,"X",language+" left fragment");
  assert.equal(found.rightFragment?.excerpt,"Y",language+" right fragment");
  assert.ok(!found.leftFragment?.excerpt.includes(cue),language+" left excludes cue");
  assert.ok(!found.rightFragment?.excerpt.includes(cue),language+" right excludes cue");
 }
});

test("removes separator punctuation adjacent to a connective without deleting internal punctuation",()=>{
 const s=snap("es","Llegó, porque llovía.");
 const r=proposeMultilingualClauseFragments(s);
 const candidate=r.candidates.find(x=>x.triggerKind==="connective"&&x.triggerEvidence.excerpt==="porque");
 assert.ok(candidate);
 assert.equal(candidate.leftFragment.excerpt,"Llegó");
 assert.equal(candidate.rightFragment.excerpt,"llovía");
});
test("trims full-width and Arabic separator punctuation at fragment edges",()=>{
 const zh=snap("zh","他来了，因为下雨。");
 const zr=proposeMultilingualClauseFragments(zh);
 const z=zr.candidates.find(x=>x.triggerKind==="connective"&&x.triggerEvidence.excerpt==="因为");
 assert.ok(z);
 assert.equal(z.leftFragment.excerpt,"他来了");
 assert.equal(z.rightFragment.excerpt,"下雨");
 const ar=snap("ar","جاء، لأن السماء تمطر.");
 const arReport=proposeMultilingualClauseFragments(ar);
 const a=arReport.candidates.find(x=>x.triggerKind==="connective"&&x.triggerEvidence.excerpt==="لأن");
 assert.ok(a);
 assert.equal(a.leftFragment.excerpt,"جاء");
 assert.equal(a.rightFragment.excerpt,"السماء تمطر");
});

test("does not treat decimal commas or clock colons as clause boundaries",()=>{
 const es=proposeMultilingualClauseFragments(snap("es","El valor es 3,14 y son las 12:30."));
 assert.equal(es.counts.punctuationTriggers,0);
 const ar=proposeMultilingualClauseFragments(snap("ar","القيمة ٣,١٤ عند ١٢:٣٠."));
 assert.equal(ar.counts.punctuationTriggers,0);
});
test("still recognizes a genuine comma after excluding adjacent numeric separators",()=>{
 const r=proposeMultilingualClauseFragments(snap("es","Mide 3,14 metros, según el informe."));
 const commas=r.candidates.filter(x=>x.triggerKind==="punctuation"&&x.triggerEvidence.excerpt===",");
 assert.equal(commas.length,1);
 assert.equal(commas[0].triggerEvidence.start,"Mide 3,14 metros".length);
});

test("indexes connective cues across many sentence units without cross-unit leakage",()=>{
 const text=Array.from({length:300},(_,i)=>"X"+i+" because Y"+i+".").join(" ");
 const report=proposeMultilingualClauseFragments(snap("en",text));
 const cues=report.candidates.filter(candidate=>candidate.triggerKind==="connective");
 assert.equal(cues.length,300);
 for(const candidate of cues){
  assert.ok(candidate.leftFragment);
  assert.ok(candidate.rightFragment);
  assert.ok(candidate.leftFragment.end<=candidate.triggerEvidence.start);
  assert.ok(candidate.rightFragment.start>=candidate.triggerEvidence.end);
  assert.equal(text.slice(candidate.triggerEvidence.start,candidate.triggerEvidence.end),"because");
 }
});


test("caps punctuation-derived fragment hypotheses on repetitive input",()=>{
 const repeated=",x".repeat(100_001);
 assert.throws(()=>proposeMultilingualClauseFragments(snap("en",repeated)),/100\.000 hipótesis/u);
});


test("preserves separate fragment hypotheses for an ambiguous Spanish connective",()=>{
 const s=snap("es","Llegó mientras yo leía.");
 const report=proposeMultilingualClauseFragments(s);
 const candidates=report.candidates.filter(candidate=>candidate.triggerKind==="connective"&&candidate.triggerEvidence.excerpt==="mientras");
 assert.equal(candidates.length,2);
 assert.deepEqual(candidates.map(candidate=>candidate.triggerId.split(":").at(-1)).sort(),["concessive","temporal"]);
 assert.ok(candidates.every(candidate=>candidate.status==="fragment-boundary-hypothesis-not-clause"));
 assert.ok(candidates.every(candidate=>candidate.leftFragment?.excerpt==="Llegó"));
 assert.ok(candidates.every(candidate=>candidate.rightFragment?.excerpt==="yo leía"));
});


test("recognizes full-width CJK and Arabic punctuation as fragment-boundary hypotheses",()=>{
 const cases=[
  ["zh","他来了，他走了。","，","他来了","他走了"],
  ["zh","彼は来た、そして帰った。","、","彼は来た","そして帰った"],
  ["ar","جاء، ثم غادر.","،","جاء","ثم غادر"],
  ["ar","جاء؛ غادر.","؛","جاء","غادر"]
 ];
 for(const [language,text,separator,left,right] of cases){
  const report=proposeMultilingualClauseFragments(snap(language,text));
  const candidate=report.candidates.find(item=>item.triggerKind==="punctuation"&&item.triggerEvidence.excerpt===separator);
  assert.ok(candidate,language+" should expose "+separator+" as a punctuation trigger");
  assert.equal(candidate.leftFragment?.excerpt,left);
  assert.equal(candidate.rightFragment?.excerpt,right);
  assert.equal(candidate.status,"fragment-boundary-hypothesis-not-clause");
 }
});


test("reuses matching precomputed sentence and connective reports",()=>{
 const s=snap("es","No vino porque llovía.");
 const units=segmentMultilingualSentenceUnits(s);
 const cues=scanMultilingualConnectiveCandidates(s);
 const normal=proposeMultilingualClauseFragments(s);
 const prepared=proposeMultilingualClauseFragments(s,{sentenceUnits:units,connectives:cues});
 assert.deepEqual(prepared.candidates,normal.candidates);
 assert.throws(()=>proposeMultilingualClauseFragments(s,{sentenceUnits:{...units,revision:99}}),/snapshot exacto/u);
});
