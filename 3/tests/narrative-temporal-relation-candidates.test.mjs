import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals } from "../dist/narrative-signal-analysis.js";
import { identifyNarrativeTemporalRelationCandidates } from "../dist/narrative-temporal-relation-candidates.js";

function analyze(text,language="es") {
 const snapshot={projectId:"synthetic",documentId:"temporal-1",revision:1,language,sourceFormat:"txt",text};
 return analyzeNarrativeSignals({requestId:"temporal-candidates",snapshot});
}
test("detects explicit after relation between adjacent event candidates",()=>{
 const report=analyze("Mara abrió la puerta. Después, ella salió.");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"unresolved");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.unresolvedCueCount,1);
});
test("recognizes unambiguous English before/after cues conservatively",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"after");
 assert.equal(result.relations[0].status,"candidate");
 assert.equal(report.sentences[result.relations[0].cue.sentenceIndex].evidence.excerpt,"Later, she left.");
});
test("orients before relative to the current event, not the earlier event",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Mara abrió la puerta. Antes, ella salió."));
 assert.equal(result.relations.length,1);
 const relation=result.relations[0];
 assert.equal(relation.relation,"before");
 assert.equal(relation.referenceEventEvidence.excerpt,"Mara abrió la puerta.");
 assert.equal(relation.currentEventEvidence.excerpt,"Antes, ella salió.");
 assert.ok(relation.referenceEventId.length>0);
 assert.ok(relation.currentEventId.length>0);
 assert.notEqual(relation.referenceEventId,relation.currentEventId);
 assert.equal("earlierOrReferenceEventId" in relation,false);
});
test("recognizes simultaneous markers only as candidates, never as causal links",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Mara abrió la ventana. Mientras tanto, Leo abrió la puerta."));
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"simultaneous");
 assert.equal(result.relations[0].status,"candidate");
 assert.equal("causalRelation" in result.relations[0],false);
});
test("does not invent a reference event when the temporal cue is first",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Antes, Mara abrió la puerta."));
 assert.equal(result.relations.length,0);
 assert.equal(result.unresolvedCueCount,1);
});
test("preserves evidence and distinguishes temporal order from causality",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Mara abrió la puerta. Luego, ella salió."));
 const relation=result.relations[0];
 assert.equal(relation.relation,"sequence-unspecified");
 assert.equal(relation.cue.evidence.excerpt,"Luego");
 assert.equal(relation.referenceEventEvidence.excerpt,"Mara abrió la puerta.");
 assert.equal(relation.currentEventEvidence.excerpt,"Luego, ella salió.");
});

test("classifies explicit simultaneity markers for all 30 target languages",()=>{
 const fixtures={
  en:["Mara opened the door.","Meanwhile","Mara left."],
  zh:["她打开门。","与此同时","她离开。"],
  es:["Mara abrió la puerta.","Mientras tanto","Mara salió."],
  fr:["Mara ouvrit la porte.","Pendant ce temps","Mara partit."],
  de:["Mara öffnete die Tür.","Währenddessen","Mara ging."],
  ru:["Он открыл дверь.","Тем временем","Он ушёл."],
  ja:["彼女はドアを開けた。","同時に","彼女は去った。"],
  pt:["Mara abriu a porta.","Enquanto isso","Mara partiu."],
  it:["Mara aprì la porta.","Nel frattempo","Mara partì."],
  ar:["فتحت ليلى الباب.","في الوقت نفسه","غادرت ليلى."],
  ko:["그녀는 문을 열었다.","그동안","그녀는 떠났다."],
  nl:["Mara opende de deur.","Ondertussen","Mara vertrok."],
  hi:["उसने दरवाज़ा खोला।","इस बीच","उसने दरवाज़ा खोला।"],
  bn:["সে দরজা খুলল।","এদিকে","সে চলে গেল।"],
  ur:["اس نے دروازہ کھولا۔","اسی دوران","وہ چلا۔"],
  tr:["Mara kapıyı açtı.","Bu sırada","Mara ayrıldı."],
  pl:["On otworzył drzwi.","W międzyczasie","On odszedł."],
  sv:["Mara öppnade dörren.","Under tiden","Mara lämnade."],
  fa:["او در را بازکرد.","در همین حال","او رفت."],
  id:["Mara membuka pintu.","Sementara itu","Mara pergi."],
  vi:["Mara mở cửa.","Trong khi đó","Mara rời."],
  el:["Η Μάρα άνοιξε την πόρτα.","Εν τω μεταξύ","Η Μάρα έφυγε."],
  he:["הוא פתח את הדלת.","בינתיים","הוא עזב."],
  uk:["Він відкрив двері.","Тим часом","Він пішов."],
  ro:["Mara deschise ușa.","Între timp","Mara plecă."],
  cs:["On otevřel dveře.","Mezitím","On odešel."],
  th:["เธอเปิดประตู.","ในขณะเดียวกัน","เธอออก."],
  da:["Mara åbnede døren.","Samtidig","Mara forlod."],
  no:["Han åpnet døren.","I mellomtiden","Han gikk."],
  ta:["அவள் கதவைத் திறந்தாள்.","இதற்கிடையில்","அவள் சென்றாள்."]
 };
 for(const [language,[first,marker,last]] of Object.entries(fixtures)){
  const result=identifyNarrativeTemporalRelationCandidates(analyze(first+" "+marker+" "+last,language));
  assert.equal(result.relations.length,1,language);
  assert.equal(result.relations[0].relation,"simultaneous",language);
  assert.equal(result.relations[0].status,"candidate",language);
 }
});


test("rejects temporal cue evidence that is altered or detached from its sentence",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const cue=report.signals.find(signal=>signal.kind==="temporal");
 assert.ok(cue);
 const altered={...report,signals:report.signals.map(signal=>signal.id===cue.id
   ? {...signal,evidence:{...signal.evidence,excerpt:"Earlier"}} : signal)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(altered),/literalmente|oración/u);
 const wrongSentence={...report,signals:report.signals.map(signal=>signal.id===cue.id
   ? {...signal,sentenceIndex:0} : signal)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(wrongSentence),/literalmente|oración/u);
});

test("rejects duplicated event IDs and event evidence detached from source sentence",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const first=report.eventCandidates[0];
 assert.ok(first);
 const duplicate={...report,eventCandidates:[first,{...first,sentenceIndex:first.sentenceIndex+1}]};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(duplicate),/ID|oración/u);
 const detached={...report,eventCandidates:[{...first,evidence:{...first.evidence,excerpt:"different"}}]};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(detached),/oración/u);
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates({...report,eventCandidates:[null]}),/acontecimiento|ID|evidencia/u);
});


test("rejects divergence between global and sentence-local signal evidence",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const cue=report.signals.find(signal=>signal.kind==="temporal");
 assert.ok(cue);
 const alteredLocal={...report,sentences:report.sentences.map(sentence=>({
   ...sentence,
   signals:sentence.signals.map(signal=>signal.id===cue.id
     ? {...signal,evidence:{...signal.evidence,excerpt:"Earlier"}} : signal)
 }))};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(alteredLocal),/señales locales|coinciden/u);
 const missingLocal={...report,sentences:report.sentences.map(sentence=>({
   ...sentence,signals:sentence.signals.filter(signal=>signal.id!==cue.id)
 }))};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(missingLocal),/omite señales|coinciden/u);
});

test("rejects a global signal detached from its sentence evidence",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const cue=report.signals.find(signal=>signal.kind==="temporal");
 assert.ok(cue);
 const altered={...report,signals:report.signals.map(signal=>signal.id===cue.id
   ? {...signal,value:"Earlier"} : signal)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(altered),/señal global|literal/u);
});


test("extracts explicit relation cues across all 30 language profiles",()=>{
 const fixtures={
  en:["after","before"], zh:["以后","之前"], es:["más tarde","antes"],
  fr:["après","avant"], de:["danach","vorher"], ru:["после","до"],
  ja:["後で","前に"], pt:["depois","antes"], it:["dopo","prima"],
  ar:["بعد","قبل"], ko:["후에","전에"], nl:["daarna","eerder"],
  hi:["बाद में","पहले"], bn:["পরে","আগে"], ur:["اس کے بعد","پہلے"],
  tr:["sonrasında","önce"], pl:["później","wcześniej"], sv:["efteråt","innan"],
  fa:["پس از آن","پیش از آن"], id:["setelah itu","sebelumnya"],
  vi:["sau đó","trước đó"], el:["μετά","πριν"], he:["לאחר מכן","לפני כן"],
  uk:["після цього","раніше"], ro:["după aceea","înainte de"],
  cs:["poté","předtím"], th:["หลังจากนั้น","ก่อน"],
  da:["bagefter","før det"], no:["etterpå","før det"],
  ta:["அதன் பிறகு","அதற்கு முன்"]
 };
 for(const [language,cues] of Object.entries(fixtures)){
  for(const cue of cues){
   const report=analyze("Mara "+cue+" Mara.",language);
   assert.ok(report.signals.some(signal=>signal.kind==="temporal" && signal.value===cue),
    language+" must extract "+cue);
  }
 }
});
