import test from "node:test";
import assert from "node:assert/strict";
import {scanMultilingualConnectiveCandidates} from "../dist/multilingual-connective-candidates.js";
const snap=(language,text)=>({projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"});
const langs=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
test("provides a lexicon for all 30 target language codes",()=>{for(const l of langs){const r=scanMultilingualConnectiveCandidates(snap(l,""));assert.equal(r.language,l);assert.ok(r.counts.lexiconForms>0);}});
test("finds Spanish causal and temporal connective candidates with exact evidence",()=>{const s=snap("es","No vino porque llovía. Llegó cuando terminó.");const r=scanMultilingualConnectiveCandidates(s);assert.ok(r.candidates.some(c=>c.lexeme==="porque"&&c.kind==="causal"&&s.text.slice(c.evidence.start,c.evidence.end)==="porque"));assert.ok(r.candidates.some(c=>c.lexeme==="cuando"&&c.kind==="temporal"));});
test("finds multiword English conditional markers",()=>{const r=scanMultilingualConnectiveCandidates(snap("en","We will go provided that the road is open."));assert.ok(r.candidates.some(c=>c.lexeme==="provided that"&&c.kind==="conditional"));});
test("preserves UTF-16 offsets after supplementary characters",()=>{const s=snap("en","😀I stayed because it rained.");const r=scanMultilingualConnectiveCandidates(s);const c=r.candidates.find(x=>x.lexeme==="because");assert.equal(s.text.slice(c.evidence.start,c.evidence.end),"because");assert.equal(c.evidence.start,11);});
test("retains both relative and complement readings of English that without a local-verb guess",()=>{
 const r=scanMultilingualConnectiveCandidates(snap("en","That book is old. I know that you came."));
 const that=r.candidates.filter(c=>c.lexeme.toLowerCase()==="that");
 assert.equal(that.length,4);
 assert.equal(that.filter(c=>c.kind==="relative").length,2);
 assert.equal(that.filter(c=>c.kind==="complement").length,2);
 assert.ok(that.every(c=>c.status==="lexical-candidate-not-clause-relation"));
});
test("does not match a connective inside a larger word",()=>{const r=scanMultilingualConnectiveCandidates(snap("es","porque porqueísmo"));assert.equal(r.candidates.length,1);});
test("reports overlapping functional labels without choosing one",()=>{const r=scanMultilingualConnectiveCandidates(snap("es","Si vienes, si"));assert.ok(r.candidates.some(c=>c.kind==="conditional"));assert.ok(r.candidates.some(c=>c.kind==="complement"));});
test("keeps source text immutable and evidence revision-bound",()=>{const s=snap("fr","Il vient parce que tu appelles.");const original=s.text;const r=scanMultilingualConnectiveCandidates(s);assert.equal(s.text,original);for(const c of r.candidates){assert.equal(c.evidence.revision,1);assert.equal(s.text.slice(c.evidence.start,c.evidence.end),c.evidence.excerpt);}});
test("rejects unsupported language and oversized input",()=>{assert.throws(()=>scanMultilingualConnectiveCandidates(snap("und","text")));assert.throws(()=>scanMultilingualConnectiveCandidates(snap("es","x".repeat(2_000_001))),/límite/u);});
test("finds connective substrings in Chinese, Japanese and Thai without spaces",()=>{const zh=scanMultilingualConnectiveCandidates(snap("zh","因为下雨，所以延期。"));assert.ok(zh.candidates.some(x=>x.lexeme==="因为"));const ja=scanMultilingualConnectiveCandidates(snap("ja","雨なので延期します。"));assert.ok(ja.candidates.some(x=>x.lexeme==="ので"));const th=scanMultilingualConnectiveCandidates(snap("th","เพราะฝนตก"));assert.ok(th.candidates.some(x=>x.lexeme==="เพราะ"));});
test("records connective candidates without declaring clause relations",()=>{const r=scanMultilingualConnectiveCandidates(snap("de","Weil es regnet, bleiben wir."));assert.ok(r.candidates.every(c=>c.status==="lexical-candidate-not-clause-relation"));});

test("finds a causal connective candidate in a supplied text for each target language",()=>{
 const samples=[
  ["en","She stayed because it rained.","because"],["zh","因为下雨，他留下。","因为"],
  ["es","Se quedó porque llovía.","porque"],["fr","Il reste parce que la pluie tombe.","parce que"],
  ["de","Er blieb, weil es regnet.","weil"],["ru","Он остался, потому что шёл дождь.","потому что"],
  ["ja","雨なので、彼は残った。","ので"],["pt","Ela ficou porque chovia.","porque"],
  ["it","Resta perché piove.","perché"],["ar","بقي لأن الجو ممطر.","لأن"],
  ["ko","왜냐하면 비가 오기 때문이다.","왜냐하면"],["nl","Hij bleef omdat het regende.","omdat"],
  ["hi","वह रुका क्योंकि बारिश हुई।","क्योंकि"],["bn","সে থাকল কারণ বৃষ্টি হচ্ছিল।","কারণ"],
  ["ur","وہ ٹھہرا کیونکہ بارش ہو رہی تھی۔","کیونکہ"],["tr","Çünkü yağmur yağıyordu.","çünkü"],
  ["pl","Został, ponieważ padało.","ponieważ"],["sv","Han stannade eftersom det regnade.","eftersom"],
  ["fa","او ماند چون باران می‌بارید.","چون"],["id","Dia tinggal karena hujan.","karena"],
  ["vi","Anh ở lại vì trời mưa.","vì"],["el","Έμεινε επειδή έβρεχε.","επειδή"],
  ["he","הוא נשאר כי ירד גשם.","כי"],["uk","Він залишився, тому що йшов дощ.","тому що"],
  ["ro","A rămas pentru că ploua.","pentru că"],["cs","Zůstal, protože pršelo.","protože"],
  ["th","เขาอยู่ต่อเพราะฝนตก","เพราะ"],["da","Han blev, fordi det regnede.","fordi"],
  ["no","Han ble fordi det regnet.","fordi"],["ta","அவன் தங்கினான் ஏனெனில் மழை பெய்தது.","ஏனெனில்"]
 ];
 for(const [language,text,lexeme] of samples){
  const snapshot=snap(language,text),report=scanMultilingualConnectiveCandidates(snapshot);
  assert.ok(report.candidates.some(candidate=>candidate.lexeme.toLocaleLowerCase()===lexeme.toLocaleLowerCase()),language+" must find "+lexeme);
  for(const candidate of report.candidates)assert.equal(snapshot.text.slice(candidate.evidence.start,candidate.evidence.end),candidate.evidence.excerpt);
 }
});

test("emits unique candidate identifiers for each occurrence and preserves cross-class ambiguity",()=>{
 for(const language of langs){
  const report=scanMultilingualConnectiveCandidates(snap(language,"because because"));
  assert.equal(new Set(report.candidates.map(candidate=>candidate.candidateId)).size,report.candidates.length,language);
 }
 const ambiguous=scanMultilingualConnectiveCandidates(snap("en","I know that you came."));
 assert.ok(ambiguous.candidates.some(candidate=>candidate.kind==="complement"));
});


test("replaces malformed Japanese and placeholder Chinese lexicon entries with usable surface forms",()=>{
 const zh=snap("zh","在会议之后，他回家。");
 const zhReport=scanMultilingualConnectiveCandidates(zh);
 assert.ok(zhReport.candidates.some(candidate=>candidate.lexeme==="之后"&&candidate.kind==="temporal"));
 const ja=snap("ja","雨にもかかわらず、彼は出発した。");
 const jaReport=scanMultilingualConnectiveCandidates(ja);
 assert.ok(jaReport.candidates.some(candidate=>candidate.lexeme==="にもかかわらず"&&candidate.kind==="concessive"));
 assert.ok(!jaReport.candidates.some(candidate=>candidate.lexeme==="\u0644\u0631\u063a\u0645"));
});


test("classifies English so that as a purpose candidate rather than default causal",()=>{
 const report=scanMultilingualConnectiveCandidates(snap("en","I left early so that I could rest."));
 assert.ok(report.candidates.some(candidate=>candidate.lexeme==="so that"&&candidate.kind==="purpose"));
 assert.ok(!report.candidates.some(candidate=>candidate.lexeme==="so that"&&candidate.kind==="causal"));
});

test("does not expose attached Korean and Turkish suffixes as standalone connective tokens",()=>{
 const ko=scanMultilingualConnectiveCandidates(snap("ko","비가 오지만 우리는 간다."));
 const tr=scanMultilingualConnectiveCandidates(snap("tr","Gelirse haber ver."));
 assert.deepEqual(ko.candidates,[],"Korean bound ending must not be reported as a standalone token");
 assert.deepEqual(tr.candidates,[],"Turkish bound conditional ending must not be reported as a standalone token");
});


test("does not duplicate a connective surface occurrence across distinct labels unless the lexicon explicitly labels it",()=>{
 const report=scanMultilingualConnectiveCandidates(snap("en","I stayed because it rained."));
 const matches=report.candidates.filter(candidate=>candidate.lexeme==="because");
 assert.equal(matches.length,1);
 assert.equal(matches[0].kind,"causal");
});


test("preserves cross-category ambiguity for Spanish que and Portuguese se",()=>{
 const es=scanMultilingualConnectiveCandidates(snap("es","Dijo que vendría. La persona que llamó."));
 const esQue=es.candidates.filter(c=>c.lexeme==="que");
 assert.ok(esQue.some(c=>c.kind==="complement"));
 assert.ok(esQue.some(c=>c.kind==="relative"));
 const pt=scanMultilingualConnectiveCandidates(snap("pt","Se chover, fico. Não sei se virá."));
 const ptSe=pt.candidates.filter(c=>c.lexeme.toLowerCase()==="se");
 assert.ok(ptSe.some(c=>c.kind==="conditional"));
 assert.ok(ptSe.some(c=>c.kind==="complement"));
});

test("preserves French donc as an ambiguous lexical candidate instead of selecting a single discourse function",()=>{
 const report=scanMultilingualConnectiveCandidates(snap("fr","Il pleut donc je reste."));
 const donc=report.candidates.filter(c=>c.lexeme==="donc");
 assert.ok(donc.some(c=>c.kind==="coordination"));
 assert.ok(donc.some(c=>c.kind==="causal"));
 assert.ok(donc.every(c=>c.status==="lexical-candidate-not-clause-relation"));
});


test("preserves context-dependent temporal and concessive readings as parallel candidates",()=>{
 const en=scanMultilingualConnectiveCandidates(snap("en","Since dawn, I waited. I waited while she worked."));
 assert.ok(en.candidates.some(c=>c.lexeme.toLowerCase()==="since"&&c.kind==="causal"));
 assert.ok(en.candidates.some(c=>c.lexeme.toLowerCase()==="since"&&c.kind==="temporal"));
 assert.ok(en.candidates.some(c=>c.lexeme.toLowerCase()==="while"&&c.kind==="temporal"));
 assert.ok(en.candidates.some(c=>c.lexeme.toLowerCase()==="while"&&c.kind==="concessive"));
 const fr=scanMultilingualConnectiveCandidates(snap("fr","Alors que je lis, il écrit."));
 assert.ok(fr.candidates.some(c=>c.lexeme.toLowerCase()==="alors que"&&c.kind==="temporal"));
 assert.ok(fr.candidates.some(c=>c.lexeme.toLowerCase()==="alors que"&&c.kind==="concessive"));
 const pt=scanMultilingualConnectiveCandidates(snap("pt","Enquanto ela lê, ele escreve."));
 assert.ok(pt.candidates.some(c=>c.lexeme.toLowerCase()==="enquanto"&&c.kind==="temporal"));
 assert.ok(pt.candidates.some(c=>c.lexeme.toLowerCase()==="enquanto"&&c.kind==="concessive"));
});


test("caps candidate expansion on repetitive input instead of allocating an unbounded report",()=>{
 const repeated="and ".repeat(100_001);
 assert.throws(()=>scanMultilingualConnectiveCandidates(snap("en",repeated)),/100\.000 candidatos/u);
});


test("retains Japanese multifunctional particles as unresolved category alternatives",()=>{
 const report=scanMultilingualConnectiveCandidates(snap("ja","雨から始まり、彼が来ると帰る。"));
 assert.ok(report.candidates.some(c=>c.lexeme==="から"&&c.kind==="causal"));
 assert.ok(report.candidates.some(c=>c.lexeme==="から"&&c.kind==="temporal"));
 assert.ok(report.candidates.some(c=>c.lexeme==="と"&&c.kind==="coordination"));
 assert.ok(report.candidates.some(c=>c.lexeme==="と"&&c.kind==="conditional"));
 assert.ok(report.candidates.every(c=>c.status==="lexical-candidate-not-clause-relation"));
});

test("keeps temporal-conditional connective forms multiply labeled in Spanish and Portuguese",()=>{
 const es=scanMultilingualConnectiveCandidates(snap("es","Siempre que llueve, leo."));
 assert.ok(es.candidates.some(c=>c.lexeme.toLowerCase()==="siempre que"&&c.kind==="conditional"));
 const pt=scanMultilingualConnectiveCandidates(snap("pt","Desde que chegou, está feliz."));
 assert.ok(pt.candidates.some(c=>c.lexeme.toLowerCase()==="desde que"&&c.kind==="conditional"));
});


test("keeps context windows from splitting supplementary Unicode characters",()=>{
 const prefix="😀".repeat(20)+"x ";
 const s=snap("en",prefix+"because it rained "+"😀".repeat(20));
 const report=scanMultilingualConnectiveCandidates(s);
 const candidate=report.candidates.find(item=>item.lexeme==="because");
 assert.ok(candidate);
 const assertWellFormed=(value,label)=>{
  for(let i=0;i<value.length;i++){
   const code=value.charCodeAt(i);
   if(code>=0xD800&&code<=0xDBFF){
    assert.ok(i+1<value.length,label+" high surrogate must have its low surrogate");
    const next=value.charCodeAt(i+1);
    assert.ok(next>=0xDC00&&next<=0xDFFF,label+" high surrogate must be paired");
    i++;
   }else assert.ok(!(code>=0xDC00&&code<=0xDFFF),label+" must not begin with an isolated low surrogate");
  }
 };
 assertWellFormed(candidate.leftContext.excerpt,"left context");
 assertWellFormed(candidate.rightContext.excerpt,"right context");
 assert.equal(s.text.slice(candidate.evidence.start,candidate.evidence.end),"because");
});
