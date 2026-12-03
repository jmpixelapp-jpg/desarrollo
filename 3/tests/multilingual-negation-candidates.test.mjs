import test from "node:test";
import assert from "node:assert/strict";
import { scanMultilingualNegationCandidates } from "../dist/multilingual-negation-candidates.js";
const fixtureOrigin="synthetic_test";
const samples=[
["en","Mira no llegó." ,"no"],["zh","他没有来。","没有"],["es","Ana no vino.","no"],["fr","Il ne vient pas.","ne"],["de","Sie kommt nicht.","nicht"],
["ru","Он не пришёл.","не"],["ja","彼は来ない。","ない"],["pt","Ela não veio.","não"],["it","Lui non viene.","non"],["ar","هو لا يأتي.","لا"],
["ko","그는 안 왔다.","안"],["nl","Hij komt niet.","niet"],["hi","वह नहीं आया।","नहीं"],["bn","সে আসে না।","না"],["ur","وہ نہیں آیا۔","نہیں"],
["tr","Bu doğru değil.","değil"],["pl","On nie przyszedł.","nie"],["sv","Hon kommer inte.","inte"],["fa","او نمی‌آید.","نمی"],["id","Dia tidak datang.","tidak"],
["vi","Anh ấy không đến.","không"],["el","Δεν ήρθε.","Δεν"],["he","הוא לא בא.","לא"],["uk","Він не прийшов.","не"],
["ro","El nu vine.","nu"],["cs","On nepřišel.","ne"],["th","เขาไม่มา","ไม่"],["da","Han kommer ikke.","ikke"],
["no","Hun kommer ikke.","ikke"],["ta","அவர் இல்லை.","இல்லை"]
];
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
for(const [language,text,expected] of samples)test("detects a supplied negation form for "+language,()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"});assert.ok(r.candidates.some(x=>x.lexeme.toLocaleLowerCase("und")===expected.toLocaleLowerCase("und")));});
test("preserves exact UTF-16 offsets and excerpts",()=>{const text="🙂 Ana no vino.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:2,language:"es",text,sourceFormat:"txt"});const c=r.candidates[0];assert.equal(text.slice(c.evidence.start,c.evidence.end),c.lexeme);assert.equal(c.evidence.start,7);});
test("does not report absent cue",()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text:"Ana llegó.",sourceFormat:"txt"});assert.equal(r.counts.candidates,0);});
test("rejects undetermined language",()=>assert.throws(()=>scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"und",text:"no",sourceFormat:"txt"})));
test("does not promote a lexical hit to semantic support",()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"No, thank you.",sourceFormat:"txt"});assert.equal(r.candidates[0].status,"lexical-candidate");});

test("attaches exact sentence context to each candidate",()=>{const text="Antes. Ana no vino. Después.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});const c=r.candidates[0];assert.equal(c.contextEvidence.excerpt,"Ana no vino");assert.equal(text.slice(c.contextEvidence.start,c.contextEvidence.end),c.contextEvidence.excerpt);assert.ok(c.contextEvidence.start<=c.evidence.start&&c.contextEvidence.end>=c.evidence.end);});
test("sentence context stops at line breaks",()=>{const text="Primera línea.\nNo vino.\nTercera.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});const c=r.candidates[0];assert.equal(c.contextEvidence.excerpt,"No vino");});
test("Arabic interrogative لماذا is not a negation lexeme",()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"ar",text:"لماذا غاب؟",sourceFormat:"txt"});assert.equal(r.counts.candidates,0);});

test("flags sentence-initial No comma as a possible discourse marker, not a semantic decision",()=>{const text="No, gracias.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});assert.equal(r.candidates[0].contextSignal,"sentence-initial-discourse-marker-possible");assert.equal(r.candidates[0].status,"lexical-candidate");});
test("does not flag sentence-initial negation without discourse punctuation",()=>{const text="No vino.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});assert.equal(r.candidates[0].contextSignal,"propositional-context-unresolved");});
test("flags English No thanks as possible discourse use",()=>{const text="No, thanks.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text,sourceFormat:"txt"});assert.equal(r.candidates[0].contextSignal,"sentence-initial-discourse-marker-possible");});

test("detects English n't as an attached negative clitic with exact offsets",()=>{const text="She isn't ready.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="n't");assert.ok(hit);assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"n't");assert.equal(hit.status,"lexical-candidate");});
test("does not invent an English clitic candidate in a word without n't",()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"The tenant arrived.",sourceFormat:"txt"});assert.equal(r.candidates.length,0);});
test("detects Korean bound negation morpheme in an inflected verb",()=>{const text="그는 먹지 않았다.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"ko",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="않");assert.ok(hit);assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"않");assert.equal(hit.status,"lexical-candidate");});

test("does not match Czech ne inside the lexical word konečně",()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"cs",text:"Konečně jsme doma.",sourceFormat:"txt"});assert.equal(r.candidates.length,0);});
test("recognizes Czech ne as a word-initial negative prefix",()=>{const text="On nepřišel.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"cs",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="ne");assert.ok(hit);assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"ne");});
test("does not match Korean 안 inside 동안",()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"ko",text:"기다리는 동안 비가 왔다.",sourceFormat:"txt"});assert.equal(r.candidates.length,0);});
test("recognizes Korean bound 않 at the start of an inflected word",()=>{const text="그는 먹지 않았다.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"ko",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="않");assert.ok(hit);assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"않");});

test("marks Chinese internal 不 in 不但 as requiring lexical context",()=>{const text="他不但聪明，而且勤奋。";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"zh",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="不");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");});
test("marks Japanese ない inside 危ない as requiring lexical context",()=>{const text="この道は危ない。";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"ja",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="ない");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");});
test("marks Thai internal negation-form matches as requiring lexical context",()=>{const text="เขาไม่มา";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"th",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="ไม่");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");});
test("ordinary Spanish token boundary does not require internal-word context",()=>{const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text:"Ana no vino.",sourceFormat:"txt"});assert.equal(r.candidates[0].matchContext,"word-boundary-or-prefix");});

test("uses code-point boundary checks without losing UTF-16 source offsets",()=>{
 const text="😀no vino.";
 const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});
 assert.equal(r.candidates.length,1);
 const hit=r.candidates[0];
 assert.equal(hit.evidence.start,2);
 assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"no");
 assert.equal(hit.matchContext,"word-boundary-or-prefix");
});

test("rejects oversized scans before iterating the language lexicon",()=>{
 const text="x".repeat(2_000_001);
 assert.throws(()=>scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"}),/límite de escaneo/u);
});

test("rejects malformed identifiers and prototype property names as language codes",()=>{
 assert.throws(()=>scanMultilingualNegationCandidates({projectId:" p ",documentId:"d",revision:1,language:"es",text:"no",sourceFormat:"txt"}),/Snapshot documental inválido/u);
 assert.throws(()=>scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"toString",text:"no",sourceFormat:"txt"}),/30 idiomas objetivo/u);
});

test("recognizes typographic apostrophe in English negative clitics",()=>{
 const text="She isn’t ready.";
 const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text,sourceFormat:"txt"});
 const hit=r.candidates.find(x=>x.lexeme==="n’t");
 assert.ok(hit);
 assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"n’t");
 assert.equal(hit.matchContext,"word-internal-context-required");
});

test("recognizes French typographic elision as a declared negative prefix",()=>{
 const text="Il n’est pas venu.";
 const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text,sourceFormat:"txt"});
 const hit=r.candidates.find(x=>x.lexeme==="n’");
 assert.ok(hit);
 assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"n’");
 assert.equal(hit.matchContext,"word-boundary-or-prefix");
});

test("keeps Spanish no solo as an unresolved construction cue, not proposition-level negation",()=>{
 const text="No solo estudia, también trabaja.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="No");
 assert.ok(hit);
 assert.equal(hit.status,"lexical-candidate");
 assert.equal(hit.contextSignal,"propositional-context-unresolved");
 assert.match(hit.warning,/requiere análisis y revisión/u);
});
test("keeps ambiguous Arabic ما as a lexical candidate without assigning negative scope",()=>{
 const text="ما هذا؟";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"ar",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="ما");
 assert.ok(hit);
 assert.equal(hit.status,"lexical-candidate");
 assert.equal(hit.contextSignal,"propositional-context-unresolved");
 assert.equal(text.slice(hit.evidence.start,hit.evidence.end),hit.lexeme);
});

test("keeps French expletive ne as an unresolved lexical candidate",()=>{
 const text="Je crains qu'il ne vienne.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="ne");
 assert.ok(hit);
 assert.equal(hit.status,"lexical-candidate");
 assert.equal(hit.contextSignal,"propositional-context-unresolved");
 assert.equal(text.slice(hit.evidence.start,hit.evidence.end),hit.lexeme);
});
test("does not promote restrictive French ne...que to a verified negative reading",()=>{
 const text="Il ne fait que parler.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="ne");
 assert.ok(hit);
 assert.equal(hit.status,"lexical-candidate");
 assert.equal(hit.contextSignal,"propositional-context-unresolved");
 assert.ok(report.limitations.some(x=>x.includes("doble negación")));
});

test("does not misclassify French n'importe as the negative ne clitic",()=>{
 for(const text of ["N'importe quoi arrive.","N’importe lequel convient."]){
  const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text,sourceFormat:"txt"});
  assert.equal(report.candidates.length,0,text);
 }
});
test("keeps French negative ne elisions as lexical candidates",()=>{
 for(const text of ["Il n'arrive pas.","Il n’est pas venu."]){
  const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text,sourceFormat:"txt"});
  assert.ok(report.candidates.some(x=>x.lexeme==="n'"||x.lexeme==="n’"),text);
 }
});

test("limits French n'importe exclusion to indefinite constructions, preserving verbal negation",()=>{
 const text="Il n'importe pas.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="n'");
 assert.ok(hit);
 assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"n'");
});
test("excludes French n'importe followed by common indefinite forms",()=>{
 for(const text of ["N'importe quoi arrive.","N’importe lequel convient.","N'importe où il va."]){
  const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text,sourceFormat:"txt"});
  assert.equal(report.candidates.length,0,text);
 }
});


test("flags Spanish no obstante as a possible discourse connector without deciding its meaning",()=>{
 const text="No obstante, continuaremos.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="No");
 assert.ok(hit);
 assert.equal(hit.contextSignal,"sentence-initial-discourse-marker-possible");
 assert.equal(hit.status,"lexical-candidate");
});
test("flags Portuguese não obstante as a possible discourse connector",()=>{
 const text="Não obstante, seguimos.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"pt",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="Não");
 assert.ok(hit);
 assert.equal(hit.contextSignal,"sentence-initial-discourse-marker-possible");
 assert.equal(hit.status,"lexical-candidate");
});
test("does not flag Portuguese não obstante embedded inside a clause",()=>{
 const text="Tentou e não obstante falhou.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"pt",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme.toLowerCase()==="não");
 assert.ok(hit);
 assert.equal(hit.contextSignal,"propositional-context-unresolved");
 assert.equal(hit.contextEvidence.excerpt,text.slice(0,-1));
});
test("does not flag Spanish no obstante embedded inside a clause",()=>{
 const text="Lo intentó y no obstante falló.";
 const report=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="no");
 assert.ok(hit);
 assert.equal(hit.contextSignal,"propositional-context-unresolved");
 assert.equal(hit.contextEvidence.excerpt,text.slice(0,-1));
 assert.equal(text.slice(hit.contextEvidence.start,hit.contextEvidence.end),text.slice(0,-1));
});

test("uses Unicode sentence terminators to isolate negation context",()=>{const text="前文。No vino！後文。";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="No");assert.ok(hit);assert.equal(hit.contextEvidence.excerpt,"No vino");assert.equal(hit.contextSignal,"propositional-context-unresolved");assert.equal(text.slice(hit.contextEvidence.start,hit.contextEvidence.end),"No vino");});
test("keeps multiple negation candidates attached to their own sentences",()=>{const text="No, gracias. Ana no vino. Después.";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.lexeme.toLowerCase()==="no");assert.equal(hits.length,2);assert.deepEqual(hits.map(x=>x.contextEvidence.excerpt),["No, gracias","Ana no vino"]);assert.deepEqual(hits.map(x=>x.contextSignal),["sentence-initial-discourse-marker-possible","propositional-context-unresolved"]);});


test("recognizes Arabic, Indic and ellipsis sentence terminators in negation context",()=>{for(const mark of ["۔","।","॥","…"]){const text="Before"+mark+"No vino"+mark+"After";const r=scanMultilingualNegationCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="No");assert.ok(hit,mark);assert.equal(hit.contextEvidence.excerpt,"No vino",mark);assert.equal(text.slice(hit.contextEvidence.start,hit.contextEvidence.end),"No vino",mark);}});
