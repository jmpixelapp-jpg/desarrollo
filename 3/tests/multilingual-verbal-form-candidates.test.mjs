import test from "node:test";
import assert from "node:assert/strict";
import {scanMultilingualVerbalFormCandidates} from "../dist/multilingual-verbal-form-candidates.js";
const snap=(language,text)=>({projectId:"p",documentId:"d",revision:3,language,text,sourceFormat:"txt"});
const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
test("has explicit surface inventories for all 30 target codes",()=>{for(const l of languages){const r=scanMultilingualVerbalFormCandidates(snap(l,""));assert.equal(r.language,l);assert.ok(r.counts.lexiconForms>0);}});
test("finds English copula, auxiliary and lexical verb forms",()=>{const r=scanMultilingualVerbalFormCandidates(snap("en","She is ready and has gone home."));assert.ok(r.candidates.some(c=>c.lexeme==="is"&&c.formClass==="copula"));assert.ok(r.candidates.some(c=>c.lexeme==="has"&&c.formClass==="auxiliary"));assert.ok(r.candidates.some(c=>c.lexeme==="gone"&&c.formClass==="lexical-verb"));});
test("finds Spanish forms and retains class ambiguity",()=>{const r=scanMultilingualVerbalFormCandidates(snap("es","Ella es capaz y puede venir."));assert.ok(r.candidates.some(c=>c.lexeme==="es"&&c.formClass==="copula"));assert.ok(r.candidates.some(c=>c.lexeme==="puede"&&c.formClass==="auxiliary"));});
test("finds Chinese verbal surface candidates without spaces",()=>{const r=scanMultilingualVerbalFormCandidates(snap("zh","他去学校然后回来。"));assert.ok(r.candidates.some(c=>c.lexeme==="去"));assert.ok(r.candidates.some(c=>c.lexeme==="来"));});
test("finds Japanese candidates without whitespace",()=>{const r=scanMultilingualVerbalFormCandidates(snap("ja","彼は学校へ行く。"));assert.ok(r.candidates.some(c=>c.lexeme==="行く"));});
test("finds Thai candidates without whitespace",()=>{const r=scanMultilingualVerbalFormCandidates(snap("th","เขาไปบ้าน"));assert.ok(r.candidates.some(c=>c.lexeme==="ไป"));});
test("preserves UTF-16 offsets after emoji",()=>{const s=snap("en","😀She is ready.");const r=scanMultilingualVerbalFormCandidates(s);const c=r.candidates.find(x=>x.lexeme==="is");assert.ok(c);assert.equal(s.text.slice(c.evidence.start,c.evidence.end),"is");assert.equal(c.evidence.start,6);});
test("rejects word-internal English matches",()=>{const r=scanMultilingualVerbalFormCandidates(snap("en","The visitor went home."));assert.equal(r.candidates.filter(c=>c.lexeme==="go").length,0);});
test("retains exact source revision and immutable text",()=>{const s=snap("pt","Ela vai e escreve.");const original=s.text;const r=scanMultilingualVerbalFormCandidates(s);assert.equal(s.text,original);for(const c of r.candidates){assert.equal(c.evidence.revision,3);assert.equal(s.text.slice(c.evidence.start,c.evidence.end),c.evidence.excerpt);}});
test("marks results as surface candidates, not predicates",()=>{const r=scanMultilingualVerbalFormCandidates(snap("de","Sie ist hier."));assert.ok(r.candidates.every(c=>c.status==="surface-form-candidate-not-predicate"));});
test("rejects unsupported language and oversized text",()=>{assert.throws(()=>scanMultilingualVerbalFormCandidates(snap("und","text")));assert.throws(()=>scanMultilingualVerbalFormCandidates(snap("es","x".repeat(2_000_001))),/límite/u);});

test("finds a language-specific verb form in each of the 30 target languages",()=>{
 const samples=[
  ["en","She is here.","is"],["zh","他去学校。","去"],["es","Ella es buena.","es"],
  ["fr","Elle est ici.","est"],["de","Sie ist hier.","ist"],["ru","Он идёт домой.","идёт"],
  ["ja","彼は行く。","行く"],["pt","Ela está aqui.","está"],["it","Lei è qui.","è"],
  ["ar","هو يذهب.","يذهب"],["ko","그는 간다.","간다"],["nl","Hij is hier.","is"],
  ["hi","वह जाता है।","जाता"],["bn","সে যায়।","যায়"],["ur","وہ جاتا ہے۔","جاتا"],
  ["tr","O eve gider.","gider"],["pl","On jest tutaj.","jest"],["sv","Hon är här.","är"],
  ["fa","او می‌رود.","می‌رود"],["id","Dia pergi.","pergi"],["vi","Anh đi.","đi"],
  ["el","Αυτός είναι εδώ.","είναι"],["he","הוא הולך.","הולך"],["uk","Він іде.","іде"],
  ["ro","El merge.","merge"],["cs","On jde.","jde"],["th","เขาไปบ้าน","ไป"],
  ["da","Hun er her.","er"],["no","Han er her.","er"],["ta","அவன் செல்.","செல்"]
 ];
 for(const [language,text,lexeme] of samples){
  const snapshot=snap(language,text),report=scanMultilingualVerbalFormCandidates(snapshot);
  assert.ok(report.candidates.some(candidate=>candidate.lexeme===lexeme),language+" must find "+lexeme);
  for(const candidate of report.candidates)assert.equal(snapshot.text.slice(candidate.evidence.start,candidate.evidence.end),candidate.evidence.excerpt);
 }
});

test("deduplicates repeated lexicon entries instead of emitting duplicate evidence",()=>{
 const german=scanMultilingualVerbalFormCandidates(snap("de","Sie haben Zeit."));
 const matches=german.candidates.filter(c=>c.lexeme==="haben"&&c.formClass==="auxiliary");
 assert.equal(matches.length,1);
 assert.equal(new Set(german.candidates.map(c=>c.candidateId)).size,german.candidates.length);
 const romanian=scanMultilingualVerbalFormCandidates(snap("ro","Ei sunt aici."));
 assert.equal(romanian.candidates.filter(c=>c.lexeme==="sunt"&&c.formClass==="copula").length,1);
});

test("scans uppercase surface forms while retaining exact source evidence",()=>{
 const snapshot=snap("en","SHE IS READY; THEY WENT HOME.");
 const report=scanMultilingualVerbalFormCandidates(snapshot);
 const copula=report.candidates.find(candidate=>candidate.lexeme==="IS");
 assert.ok(copula);
 assert.equal(snapshot.text.slice(copula.evidence.start,copula.evidence.end),"IS");
 assert.equal(copula.contextEvidence.excerpt,"SHE IS READY; THEY WENT HOME");
});

test("handles long no-match text without emitting candidates",()=>{
 const report=scanMultilingualVerbalFormCandidates(snap("es","x".repeat(250_000)));
 assert.equal(report.counts.total,0);
});

test("uses full Unicode code points when checking word boundaries",()=>{
 const report=scanMultilingualVerbalFormCandidates(snap("en","𐐀is ready; is𐐀; is ready."));
 const matches=report.candidates.filter(candidate=>candidate.lexeme.toLowerCase()==="is");
 assert.equal(matches.length,1);
 assert.equal(matches[0].evidence.start,18);
});


test("prefers the longest listed form at one start without losing adjacent matches",()=>{
 const spanish=snap("es","estar y es; fueron y fue.");
 const report=scanMultilingualVerbalFormCandidates(spanish);
 const copulas=report.candidates.filter(candidate=>candidate.formClass==="copula");
 assert.deepEqual(copulas.map(candidate=>candidate.lexeme),["estar","es","fueron","fue"]);
 for(const candidate of copulas){
  assert.equal(spanish.text.slice(candidate.evidence.start,candidate.evidence.end),candidate.lexeme);
 }
});

test("advances zero-width lookahead by one Unicode code point and retains overlapping starts",()=>{
 const chinese=snap("zh","去去学校");
 const report=scanMultilingualVerbalFormCandidates(chinese);
 const matches=report.candidates.filter(candidate=>candidate.lexeme==="去");
 assert.deepEqual(matches.map(candidate=>candidate.evidence.start),[0,1]);
 const supplementary=snap("zh","𐐀去去");
 const supplementaryReport=scanMultilingualVerbalFormCandidates(supplementary);
 assert.deepEqual(
  supplementaryReport.candidates.filter(candidate=>candidate.lexeme==="去").map(candidate=>candidate.evidence.start),
  [2,3]
 );
});


test("bounds candidate accumulation on dense no-whitespace text",()=>{
 assert.throws(
  ()=>scanMultilingualVerbalFormCandidates(snap("zh","去".repeat(100_001))),
  /100\.000 candidatos verbales/u
 );
});


test("bounds contextual excerpts while preserving exact candidate evidence",()=>{
 const source="去".repeat(20_000);
 const snapshot=snap("zh",source);
 const report=scanMultilingualVerbalFormCandidates(snapshot);
 assert.equal(report.counts.total,20_000);
 assert.ok(report.candidates.every(candidate=>candidate.contextEvidence.excerpt.length<=512));
 assert.ok(report.candidates.every(candidate=>candidate.contextEvidenceTruncated));
 for(const candidate of report.candidates){
  assert.equal(snapshot.text.slice(candidate.evidence.start,candidate.evidence.end),candidate.evidence.excerpt);
  assert.ok(candidate.contextEvidence.start<=candidate.evidence.start);
  assert.ok(candidate.contextEvidence.end>=candidate.evidence.end);
  assert.equal(snapshot.text.slice(candidate.contextEvidence.start,candidate.contextEvidence.end),candidate.contextEvidence.excerpt);
 }
});

test("bounds context at real sentence and line boundaries and trims Unicode whitespace",()=>{
 const snapshot=snap("en","   She is ready.   \nThey are here.   \u2028We are done.   ");
 const report=scanMultilingualVerbalFormCandidates(snapshot);
 const is=report.candidates.find(candidate=>candidate.lexeme.toLowerCase()==="is");
 const are=report.candidates.find(candidate=>candidate.lexeme.toLowerCase()==="are"&&candidate.contextEvidence.excerpt==="They are here");
 const lastAre=report.candidates.find(candidate=>candidate.lexeme.toLowerCase()==="are"&&candidate.contextEvidence.excerpt==="We are done");
 assert.ok(is&&are&&lastAre);
 assert.equal(is.contextEvidence.excerpt,"She is ready");
 assert.equal(are.contextEvidence.excerpt,"They are here");
 assert.equal(lastAre.contextEvidence.excerpt,"We are done");
 assert.equal(is.contextEvidenceTruncated,false);
 assert.equal(are.contextEvidenceTruncated,false);
 for(const candidate of [is,are]){
  assert.equal(snapshot.text.slice(candidate.contextEvidence.start,candidate.contextEvidence.end),candidate.contextEvidence.excerpt);
  assert.ok(!candidate.contextEvidence.excerpt.includes("\n"));
  assert.equal(candidate.contextEvidence.excerpt.trim(),candidate.contextEvidence.excerpt);
 }
});

test("does not split surrogate pairs when bounding context excerpts",()=>{
 const snapshot=snap("en","😀".repeat(400)+" is "+"😀".repeat(400));
 const report=scanMultilingualVerbalFormCandidates(snapshot);
 const candidate=report.candidates.find(item=>item.lexeme.toLowerCase()==="is");
 assert.ok(candidate);
 assert.ok(candidate.contextEvidenceTruncated);
 const {start,end,excerpt}=candidate.contextEvidence;
 assert.equal(snapshot.text.slice(start,end),excerpt);
 assert.ok(!(start>0&&/[\uDC00-\uDFFF]/u.test(snapshot.text[start])));
 assert.ok(!(end<snapshot.text.length&&/[\uD800-\uDBFF]/u.test(snapshot.text[end-1])));
 assert.ok(excerpt.length<=512);
 if(start>0)assert.ok(!(/[\uDC00-\uDFFF]/u.test(snapshot.text[start])&&/[\uD800-\uDBFF]/u.test(snapshot.text[start-1])));
 if(end<snapshot.text.length)assert.ok(!(/[\uD800-\uDBFF]/u.test(snapshot.text[end-1])&&/[\uDC00-\uDFFF]/u.test(snapshot.text[end])));
});


test("keeps homographic noun uses as unresolved surface candidates",()=>{
 const nounSnapshot=snap("en","The saw is sharp.");
 const verbSnapshot=snap("en","I saw it yesterday.");
 const nounReport=scanMultilingualVerbalFormCandidates(nounSnapshot);
 const verbReport=scanMultilingualVerbalFormCandidates(verbSnapshot);
 const nounCandidate=nounReport.candidates.find(candidate=>candidate.lexeme.toLowerCase()==="saw");
 const verbCandidate=verbReport.candidates.find(candidate=>candidate.lexeme.toLowerCase()==="saw");
 assert.ok(nounCandidate);
 assert.ok(verbCandidate);
 assert.equal(nounCandidate.formClass,"lexical-verb");
 assert.equal(verbCandidate.formClass,"lexical-verb");
 assert.equal(nounCandidate.status,"surface-form-candidate-not-predicate");
 assert.equal(verbCandidate.status,"surface-form-candidate-not-predicate");
 assert.equal(nounSnapshot.text.slice(nounCandidate.evidence.start,nounCandidate.evidence.end),nounCandidate.evidence.excerpt);
 assert.equal(verbSnapshot.text.slice(verbCandidate.evidence.start,verbCandidate.evidence.end),verbCandidate.evidence.excerpt);
});


test("keeps nominal and modal uses of can unresolved",()=>{
 const nounSnapshot=snap("en","The can is empty.");
 const modalSnapshot=snap("en","I can swim.");
 const nounReport=scanMultilingualVerbalFormCandidates(nounSnapshot);
 const modalReport=scanMultilingualVerbalFormCandidates(modalSnapshot);
 const nounCandidate=nounReport.candidates.find(candidate=>candidate.lexeme.toLowerCase()==="can");
 const modalCandidate=modalReport.candidates.find(candidate=>candidate.lexeme.toLowerCase()==="can");
 assert.ok(nounCandidate);
 assert.ok(modalCandidate);
 assert.equal(nounCandidate.formClass,"auxiliary");
 assert.equal(modalCandidate.formClass,"auxiliary");
 assert.equal(nounCandidate.status,"surface-form-candidate-not-predicate");
 assert.equal(modalCandidate.status,"surface-form-candidate-not-predicate");
 assert.equal(nounSnapshot.text.slice(nounCandidate.evidence.start,nounCandidate.evidence.end),nounCandidate.evidence.excerpt);
 assert.equal(modalSnapshot.text.slice(modalCandidate.evidence.start,modalCandidate.evidence.end),modalCandidate.evidence.excerpt);
});
