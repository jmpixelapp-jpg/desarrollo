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
 assert.equal(result.ambiguousRelationCount,1);
});
test("recognizes unambiguous English before/after cues conservatively",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"after");
 assert.equal(result.relations[0].status,"candidate");
 assert.equal(report.sentences[result.relations[0].cue.sentenceIndex].evidence.excerpt,"Later, she left.");
});
test("recognizes added language-specific directional temporal cues",()=>{
 const cases=[
  ["Mara abriu a porta. Mais tarde, Mara partiu.","pt","after"],
  ["Η Μάρα άνοιξε την πόρτα. Μετά η Μάρα έφυγε.","el","after"],
  ["Mara åbnede døren. Senere gik Mara.","da","after"],
  ["Han åpnet døren. Senere gikk han.","no","after"],
  ["Mara left. Earlier, Mara opened the door.","en","before"],
  ["Mara salió. Antes, Mara abrió la puerta.","es","before"]
 ];
 for(const [text,language,expected] of cases){
  const report=analyze(text,language);
  const result=identifyNarrativeTemporalRelationCandidates(report);
  assert.equal(result.relations.length,1,language);
  assert.equal(result.relations[0].relation,expected,language);
  assert.equal(result.relations[0].status,"candidate",language);
 }
});

test("does not classify a cue using another language's marker inventory",()=>{
 const english=analyze("Mara opened the door. Later, she left.","en");
 const relabeled={...english,language:"es"};
 const result=identifyNarrativeTemporalRelationCandidates(relabeled);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"unresolved");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.unresolvedCueCount,1);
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
test("keeps simultaneous relations ambiguous without explicit interval evidence",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Mara abrió la ventana. Mientras tanto, Leo abrió la puerta."));
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"simultaneous");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.ambiguousRelationCount,1);
 assert.equal("causalRelation" in result.relations[0],false);
});
test("does not invent a reference event when the temporal cue is first",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Antes, Mara abrió la puerta."));
 assert.equal(result.relations.length,0);
 assert.equal(result.unresolvedCueCount,1);
 assert.equal(result.ambiguousRelationCount,0);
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
  assert.equal(result.relations[0].status,"ambiguous",language);
  assert.equal(result.ambiguousRelationCount,1,language);
 }
});


test("classifies explicit sequence markers in all 30 language profiles",()=>{
 const fixtures={
  en:["Mara opened the door.","Subsequently","Mara left."],zh:["她打开门。","随后","她离开。"],
  es:["Mara abrió la puerta.","Entonces","Mara salió."],fr:["Mara ouvrit la porte.","Ensuite","Mara partit."],
  de:["Mara öffnete die Tür.","Dann","Mara ging."],ru:["Он открыл дверь.","Затем","Он ушёл."],
  ja:["彼女はドアを開けた。","それから","彼女は去った。"],pt:["Mara abriu a porta.","Então","Mara partiu."],
  it:["Mara aprì la porta.","Poi","Mara partì."],ar:["فتحت ليلى الباب.","ثم","غادرت ليلى."],
  ko:["그녀는 문을 열었다.","그다음","그녀는 떠났다."],nl:["Mara opende de deur.","Vervolgens","Mara vertrok."],
  hi:["उसने दरवाज़ा खोला।","फिर","उसने दरवाज़ा खोला।"],bn:["সে দরজা খুলল।","তারপর","সে গেল।"],
  ur:["اس نے دروازہ کھولا۔","پھر","وہ چلا۔"],tr:["Mara kapıyı açtı.","Ardından","Mara ayrıldı."],
  pl:["On otworzył drzwi.","Następnie","On odszedł."],sv:["Mara öppnade dörren.","Därefter","Mara lämnade."],
  fa:["او در را بازکرد.","سپس","او رفت."],id:["Mara membuka pintu.","Kemudian","Mara pergi."],
  vi:["Mara mở cửa.","Tiếp theo","Mara rời."],el:["Η Μάρα άνοιξε την πόρτα.","Έπειτα","Η Μάρα έφυγε."],
  he:["הוא פתח את הדלת.","ואז","הוא עזב."],uk:["Він відкрив двері.","Потім","Він пішов."],
  ro:["Mara deschise ușa.","Apoi","Mara plecă."],cs:["On otevřel dveře.","Následně","On odešel."],
  th:["เธอเปิดประตู.","จากนั้น","เธอออก."],da:["Mara åbnede døren.","Derefter","Mara forlod."],
  no:["Han åpnet døren.","Deretter","Han gikk."],ta:["அவள் கதவைத் திறந்தாள்.","பின்னர்","அவள் சென்றாள்."]
 };
 for(const [language,[first,marker,last]] of Object.entries(fixtures)){
  const result=identifyNarrativeTemporalRelationCandidates(analyze(first+" "+marker+" "+last,language));
  assert.equal(result.relations.length,1,language);
  assert.equal(result.relations[0].relation,"sequence-unspecified",language);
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


test("classifies explicit sequence-unspecified cues across all 30 profiles",()=>{
 const fixtures={
  en:["Mara opened the door.","Mara left.","then"],
  zh:["她打开门。","她离开。","然后"],
  es:["Mara abrió la puerta.","Mara salió.","entonces"],
  fr:["Mara ouvrit la porte.","Mara partit.","ensuite"],
  de:["Mara öffnete die Tür.","Mara ging.","dann"],
  ru:["Он открыл дверь.","Он ушёл.","затем"],
  ja:["彼女はドアを開けた。","彼女は去った。","それから"],
  pt:["Mara abriu a porta.","Mara partiu.","então"],
  it:["Mara aprì la porta.","Mara partì.","poi"],
  ar:["فتحت ليلى الباب.","غادرت ليلى.","ثم"],
  ko:["그녀는 문을 열었다.","그녀는 떠났다.","그다음"],
  nl:["Mara opende de deur.","Mara vertrok.","vervolgens"],
  hi:["उसने दरवाज़ा खोला।","उसने दरवाज़ा खोला।","फिर"],
  bn:["সে দরজা খুলল।","সে চলে গেল।","তারপর"],
  ur:["اس نے دروازہ کھولا۔","وہ چلا۔","پھر"],
  tr:["Mara kapıyı açtı.","Mara ayrıldı.","ardından"],
  pl:["On otworzył drzwi.","On odszedł.","następnie"],
  sv:["Mara öppnade dörren.","Mara lämnade.","därefter"],
  fa:["او در را بازکرد.","او رفت.","سپس"],
  id:["Mara membuka pintu.","Mara pergi.","lalu"],
  vi:["Mara mở cửa.","Mara rời.","tiếp theo"],
  el:["Η Μάρα άνοιξε την πόρτα.","Η Μάρα έφυγε.","έπειτα"],
  he:["הוא פתח את הדלת.","הוא עזב.","ואז"],
  uk:["Він відкрив двері.","Він пішов.","потім"],
  ro:["Mara deschise ușa.","Mara plecă.","apoi"],
  cs:["On otevřel dveře.","On odešel.","následně"],
  th:["เธอเปิดประตู.","เธอออก.","จากนั้น"],
  da:["Mara åbnede døren.","Mara forlod.","derefter"],
  no:["Han åpnet døren.","Han gikk.","deretter"],
  ta:["அவள் கதவைத் திறந்தாள்.","அவள் சென்றாள்.","பிறகு"]
 };
 assert.equal(Object.keys(fixtures).length,30);
 for(const [language,[first,current,cue]] of Object.entries(fixtures)){
  const report=analyze(first+" "+cue+" "+current,language);
  const result=identifyNarrativeTemporalRelationCandidates(report);
  assert.equal(result.relations.length,1,language+" should link the event-bearing sentence");
  assert.equal(result.relations[0].relation,"sequence-unspecified",language+" should classify "+cue);
  assert.ok(["candidate","ambiguous"].includes(result.relations[0].status),language+" should retain a classified or explicitly ambiguous sequence relation");
  assert.equal(result.relations[0].cue.value,cue,language+" should preserve the exact cue");
  assert.equal(result.relations[0].cue.evidence.excerpt,cue,language+" should preserve cue evidence");
  assert.equal(result.relations[0].referenceEventId,report.eventCandidates[0].id,language+" should orient the reference event to the first candidate");
  assert.equal(result.relations[0].currentEventId,report.eventCandidates[1].id,language+" should orient the current event to the second candidate");
  assert.deepEqual(result.relations[0].referenceEventCandidateIds,[report.eventCandidates[0].id],language+" should retain the exact reference candidate");
  assert.equal(result.relations[0].referenceEventEvidence.excerpt,first,language+" should preserve the reference event");
  assert.ok(result.relations[0].currentEventEvidence.excerpt.includes(current),language+" should preserve the current event");
 }
});

test("classifies explicit after cues in event-bearing sentences across all 30 profiles",()=>{
 const fixtures={
  en:["Mara opened the door.","Mara left.","later"],
  zh:["她打开门。","她离开。","之后"],
  es:["Mara abrió la puerta.","Mara salió.","más tarde"],
  fr:["Mara ouvrit la porte.","Mara partit.","après"],
  de:["Mara öffnete die Tür.","Mara ging.","danach"],
  ru:["Он открыл дверь.","Он ушёл.","позже"],
  ja:["彼女はドアを開けた。","彼女は去った。","その後"],
  pt:["Mara abriu a porta.","Mara partiu.","mais tarde"],
  it:["Mara aprì la porta.","Mara partì.","più tardi"],
  ar:["فتحت ليلى الباب.","غادرت ليلى.","بعد"],
  ko:["그녀는 문을 열었다.","그녀는 떠났다.","그 후"],
  nl:["Mara opende de deur.","Mara vertrok.","daarna"],
  hi:["उसने दरवाज़ा खोला।","उसने दरवाज़ा खोला।","बाद में"],
  bn:["সে দরজা খুলল।","সে গেল।","পরে"],
  ur:["اس نے دروازہ کھولا۔","وہ چلا۔","اس کے بعد"],
  tr:["Mara kapıyı açtı.","Mara ayrıldı.","sonrasında"],
  pl:["On otworzył drzwi.","On odszedł.","później"],
  sv:["Mara öppnade dörren.","Mara lämnade.","efteråt"],
  fa:["او در را بازکرد.","او رفت.","پس از آن"],
  id:["Mara membuka pintu.","Mara pergi.","setelah itu"],
  vi:["Mara mở cửa.","Mara rời.","sau đó"],
  el:["Η Μάρα άνοιξε την πόρτα.","Η Μάρα έφυγε.","αργότερα"],
  he:["הוא פתח את הדלת.","הוא עזב.","לאחר מכן"],
  uk:["Він відкрив двері.","Він пішов.","після цього"],
  ro:["Mara deschise ușa.","Mara plecă.","după aceea"],
  cs:["On otevřel dveře.","On odešel.","poté"],
  th:["เธอเปิดประตู.","เธอออก.","หลังจากนั้น"],
  da:["Mara åbnede døren.","Mara forlod.","bagefter"],
  no:["Han åpnet døren.","Han gikk.","etterpå"],
  ta:["அவள் கதவைத் திறந்தாள்.","அவள் சென்றாள்.","அதன் பிறகு"]
 };
 for(const [language,[first,last,cue]] of Object.entries(fixtures)){
  const report=analyze(first+" "+cue+" "+last,language);
  const result=identifyNarrativeTemporalRelationCandidates(report);
  assert.equal(result.relations.length,1,language+" should link the event-bearing temporal sentence");
  assert.equal(result.relations[0].relation,"after",language+" should classify "+cue);
  assert.equal(result.relations[0].status,"candidate",language);
  assert.equal(result.relations[0].cue.value,cue,language+" should preserve the exact marker value");
  assert.equal(result.relations[0].cue.evidence.excerpt,cue,language+" should preserve the exact marker evidence");
  assert.equal(result.relations[0].referenceEventId,report.eventCandidates[0].id,language+" should orient the reference event to the first candidate");
  assert.equal(result.relations[0].currentEventId,report.eventCandidates[1].id,language+" should orient the current event to the second candidate");
  assert.deepEqual(result.relations[0].referenceEventCandidateIds,[report.eventCandidates[0].id],language+" should retain the exact reference candidate");
  assert.equal(result.relations[0].referenceEventEvidence.excerpt,first,language+" should preserve the reference event");
  assert.ok(result.relations[0].currentEventEvidence.excerpt.includes(last),language+" should preserve the current event");
 }
});


test("keeps temporal links involving an explicitly negated event ambiguous",()=>{
 const prior=identifyNarrativeTemporalRelationCandidates(
  analyze("Mara no abrió la puerta. Después, Mara salió.")
 );
 assert.equal(prior.relations.length,1);
 assert.equal(prior.relations[0].relation,"unresolved");
 assert.equal(prior.relations[0].status,"ambiguous");

 const current=identifyNarrativeTemporalRelationCandidates(
  analyze("Mara opened the door. Later, Mara never left.","en")
 );
 assert.equal(current.relations.length,1);
 assert.equal(current.relations[0].relation,"after");
 assert.equal(current.relations[0].status,"ambiguous");
});

test("preserves an unnegated temporal link as a candidate",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(
  analyze("Mara abrió la puerta. Luego, Mara salió.")
 );
 assert.equal(result.relations[0].relation,"sequence-unspecified");
 assert.equal(result.relations[0].status,"candidate");
});


test("marks sentences with multiple action predicates as ambiguous event candidates",()=>{
 const report=analyzeNarrativeSignals({
  requestId:"multi-predicate",
  snapshot:{projectId:"synthetic",documentId:"multi-event",revision:1,language:"en",sourceFormat:"txt",
   text:"Mara opened the door and left."}
 });
 assert.equal(report.sentences.length,1);
 assert.equal(report.sentences[0].interpretation,"ambiguous");
 assert.equal(report.eventCandidates.length,1);
 assert.equal(report.eventCandidates[0].status,"ambiguous");
 assert.equal(report.eventCandidates[0].predicateSignals.filter(x=>x.kind==="action").length,2);
});

test("keeps a single explicit predicate as an event candidate",()=>{
 const report=analyzeNarrativeSignals({
  requestId:"single-predicate",
  snapshot:{projectId:"synthetic",documentId:"single-event",revision:1,language:"en",sourceFormat:"txt",
   text:"Mara opened the door."}
 });
 assert.equal(report.sentences[0].interpretation,"event-candidate");
 assert.equal(report.eventCandidates[0].status,"candidate");
});


test("marks a predicate in a negated sentence ambiguous instead of affirming the event",()=>{
 const negative=analyzeNarrativeSignals({
  requestId:"negated-predicate",
  snapshot:{projectId:"synthetic",documentId:"negated-event",revision:1,language:"en",sourceFormat:"txt",
   text:"Mara never opened the door."}
 });
 assert.equal(negative.sentences[0].interpretation,"ambiguous");
 assert.equal(negative.eventCandidates.length,1);
 assert.equal(negative.eventCandidates[0].status,"ambiguous");
 assert.equal(negative.eventCandidates[0].negationSignals[0].value,"never");

 const positive=analyzeNarrativeSignals({
  requestId:"affirmed-predicate",
  snapshot:{projectId:"synthetic",documentId:"affirmed-event",revision:1,language:"en",sourceFormat:"txt",
   text:"Mara opened the door."}
 });
 assert.equal(positive.sentences[0].interpretation,"event-candidate");
 assert.equal(positive.eventCandidates[0].status,"candidate");
});

test("does not claim the syntactic scope of sentence-level negation",()=>{
 const report=analyzeNarrativeSignals({
  requestId:"negation-scope",
  snapshot:{projectId:"synthetic",documentId:"negation-scope",revision:1,language:"es",sourceFormat:"txt",
   text:"Mara no dijo que Leo salió."}
 });
 assert.equal(report.eventCandidates[0].status,"ambiguous");
 assert.ok(report.limitations.some(x=>x.includes("alcance sintáctico")));
});


test("applies conservative negation handling to synthetic predicates in all 30 language profiles",()=>{
 const fixtures={
  en:["never","opened"], zh:["不","打开"], es:["no","abrió"],
  fr:["ne","ouvrit"], de:["nicht","öffnete"], ru:["не","открыл"],
  ja:["ない","開けた"], pt:["não","abriu"], it:["non","aprì"],
  ar:["لا","فتح"], ko:["안","열었다"], nl:["niet","opende"],
  hi:["नहीं","खोला"], bn:["না","খুলল"], ur:["نہیں","کھولا"],
  tr:["asla","açtı"], pl:["nie","otworzył"], sv:["inte","öppnade"],
  fa:["نه","بازکرد"], id:["tidak","membuka"], vi:["không","mở"],
  el:["δεν","άνοιξε"], he:["לא","פתח"], uk:["не","відкрив"],
  ro:["nu","deschise"], cs:["ne","otevřel"], th:["ไม่","เปิด"],
  da:["ikke","åbnede"], no:["ikke","åpnet"], ta:["இல்லை","திறந்தான்"]
 };
 assert.equal(Object.keys(fixtures).length,30);
 for(const [language,[negation,action]] of Object.entries(fixtures)){
  const report=analyzeNarrativeSignals({
   requestId:"negation-30-"+language,
   snapshot:{projectId:"synthetic",documentId:"negation-"+language,revision:1,language,sourceFormat:"txt",
    text:negation+" "+action+"."}
  });
  assert.ok(report.signals.some(signal=>signal.kind==="negation"),language+" should detect negation");
  assert.ok(report.signals.some(signal=>signal.kind==="action"),language+" should detect the action predicate");
  assert.equal(report.sentences[0].interpretation,"ambiguous",language+" must not affirm a negated predicate");
  assert.equal(report.eventCandidates[0].status,"ambiguous",language+" event candidate must remain ambiguous");
 }
});


test("keeps negation local to its sentence and does not contaminate a later positive event",()=>{
 const report=analyzeNarrativeSignals({
  requestId:"negation-sentence-boundary",
  snapshot:{projectId:"synthetic",documentId:"negation-boundary",revision:1,language:"en",sourceFormat:"txt",
   text:"Mara never opened the door. Later, Mara left."}
 });
 assert.equal(report.sentences.length,2);
 assert.equal(report.sentences[0].interpretation,"ambiguous");
 assert.equal(report.eventCandidates[0].status,"ambiguous");
 assert.equal(report.sentences[1].interpretation,"event-candidate");
 assert.equal(report.eventCandidates[1].status,"candidate");
 assert.equal(report.eventCandidates[1].negationSignals.length,0);
});

test("does not create an event candidate from a negation marker without a detected predicate",()=>{
 const report=analyzeNarrativeSignals({
  requestId:"negation-without-predicate",
  snapshot:{projectId:"synthetic",documentId:"negation-only",revision:1,language:"en",sourceFormat:"txt",
   text:"Mara never."}
 });
 assert.equal(report.sentences[0].interpretation,"context-only");
 assert.equal(report.eventCandidates.length,0);
 assert.ok(report.signals.some(signal=>signal.kind==="negation"));
});


test("does not treat a temporal word inside quoted dialogue as narrative chronology",()=>{
 const report=analyze("Mara opened the door. Leo said, “Later.”","en");
 assert.ok(report.sentences[1].signals.some(signal=>signal.kind==="dialogue"));
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"unresolved");
 assert.equal(result.relations[0].status,"ambiguous");
});

test("keeps competing temporal cues in one sentence unresolved",()=>{
 const report=analyze("Mara opened the door. Later, but earlier, Leo left.","en");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,2);
 assert.ok(result.relations.every(relation=>relation.relation==="unresolved"));
 assert.ok(result.relations.every(relation=>relation.status==="ambiguous"));
});

test("rejects sentence evidence with inconsistent offsets or invalid snapshot revision",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const badExcerpt={...report,sentences:report.sentences.map((sentence,index)=>index===0
  ? {...sentence,evidence:{...sentence.evidence,excerpt:"short"}} : sentence)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(badExcerpt),/oraciones mal formadas/u);
 const badRevision={...report,sentences:report.sentences.map((sentence,index)=>index===0
  ? {...sentence,evidence:{...sentence.evidence,revision:-1}} : sentence)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(badRevision),/oraciones mal formadas/u);
});

test("rejects overlapping sentence evidence spans",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const first=report.sentences[0].evidence;
 const overlapping={...report,sentences:report.sentences.map((sentence,index)=>index===1
  ? {...sentence,evidence:{...sentence.evidence,start:first.start+1,end:first.start+1+sentence.evidence.excerpt.length}}
  : sentence)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(overlapping),/se solapan/u);
});

test("rejects sentence indices whose source offsets run backwards",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const first=report.sentences[0].evidence;
 const reordered={...report,sentences:report.sentences.map((sentence,index)=>index===1
  ? {...sentence,evidence:{...sentence.evidence,start:first.start,end:first.start+sentence.evidence.excerpt.length}}
  : sentence)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(reordered),/orden de sus offsets/u);
});

test("rejects sentence evidence with non-canonical snapshot IDs and mismatched excerpt length",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const badId={...report,sentences:report.sentences.map((sentence,index)=>index===0
  ? {...sentence,evidence:{...sentence.evidence,projectId:" synthetic"}} : sentence)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(badId),/oraciones mal formadas/u);
 const badLength={...report,sentences:report.sentences.map((sentence,index)=>index===0
  ? {...sentence,evidence:{...sentence.evidence,end:sentence.evidence.end+1}} : sentence)};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(badLength),/oraciones mal formadas/u);
});

test("rejects temporal evidence that begins or ends inside a Unicode surrogate pair",()=>{
 const report=analyze("😀 Later, she left.","en");
 const cue=report.signals.find(signal=>signal.kind==="temporal");
 assert.ok(cue);
 const malformed={...report,signals:report.signals.map(signal=>signal.id===cue.id
  ? {...signal,value:"\\ude00",evidence:{...signal.evidence,start:1,end:2,excerpt:"\\ude00"}} : signal),
  sentences:report.sentences.map(sentence=>({...sentence,signals:sentence.signals.map(signal=>signal.id===cue.id
   ? {...signal,value:"\\ude00",evidence:{...signal.evidence,start:1,end:2,excerpt:"\\ude00"}} : signal)}))};
 assert.throws(()=>identifyNarrativeTemporalRelationCandidates(malformed),/señales globales mal formadas/u);
});

test("never upgrades temporal links involving hypothetical, modal, or interrogative events",()=>{
 const cases=[
  ["If Mara opened the door. Later, Mara left.","hypothetical"],
  ["Mara might open the door. Later, Mara left.","modal"],
  ["Mara opened the door? Later, Mara left.","question"],
  ["Mara opened the door. Later, if Mara left.","hypothetical"],
  ["Mara opened the door. Later, Mara might leave.","modal"],
  ["Mara opened the door. Later, did Mara leave?","question"]
 ];
 for(const [text,expected] of cases){
  const report=analyze(text,"en");
  assert.ok(report.eventCandidates.some(event=>event.status===expected),text);
  const result=identifyNarrativeTemporalRelationCandidates(report);
  assert.equal(result.relations.length,1,text);
  assert.equal(result.relations[0].status,"ambiguous",text);
  assert.ok(["after","unresolved","sequence-unspecified"].includes(result.relations[0].relation),text);
 }
});

test("classifies temporal cues using the report language",()=>{
 const english=analyze("Mara opened the door. Later, Mara left.","en");
 const mislabeled={...english,language:"es"};
 const result=identifyNarrativeTemporalRelationCandidates(mislabeled);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"unresolved");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.unresolvedCueCount,1);
});

test("retains simultaneous cues as ambiguous for English, Spanish, and Portuguese",()=>{
 const cases=[
  ["Mara opened the door. Meanwhile, Mara left.","en"],
  ["Mara abrió la puerta. Mientras tanto, Mara salió.","es"],
  ["Mara abriu a porta. Enquanto isso, Mara saiu.","pt"]
 ];
 for(const [source,language] of cases){
  const result=identifyNarrativeTemporalRelationCandidates(analyze(source,language));
  assert.equal(result.relations.length,1,source);
  assert.equal(result.relations[0].relation,"simultaneous",source);
  assert.equal(result.relations[0].status,"ambiguous",source);
 }
});

test("extracts at least one explicit simultaneity marker for all 30 language profiles",()=>{
 const cases=[
  ["en","meanwhile"],["zh","与此同时"],["es","mientras tanto"],["fr","pendant ce temps"],
  ["de","währenddessen"],["ru","тем временем"],["ja","同時に"],["pt","enquanto isso"],
  ["it","nel frattempo"],["ar","في الوقت نفسه"],["ko","그동안"],["nl","ondertussen"],
  ["hi","इस बीच"],["bn","এদিকে"],["ur","اسی دوران"],["tr","bu sırada"],
  ["pl","w międzyczasie"],["sv","under tiden"],["fa","در همین حال"],["id","sementara itu"],
  ["vi","trong khi đó"],["el","εν τω μεταξύ"],["he","בינתיים"],["uk","тим часом"],
  ["ro","între timp"],["cs","mezitím"],["th","ในขณะเดียวกัน"],["da","imens"],
  ["no","i mellomtiden"],["ta","இதற்கிடையில்"]
 ];
 assert.equal(cases.length,30);
 for(const [language,cue] of cases){
  const report=analyze("Mara "+cue+" Mara.",language);
  assert.ok(report.signals.some(signal=>signal.kind==="temporal"&&signal.value===cue),
   language+" must extract its configured simultaneity marker");
 }
});

test("does not classify a simultaneous marker from another language profile",()=>{
 const english=analyze("Mara opened the door. Meanwhile, Mara left.","en");
 const mislabeled={...english,language:"es"};
 const result=identifyNarrativeTemporalRelationCandidates(mislabeled);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"unresolved");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.unresolvedCueCount,1);
});

test("does not turn simultaneous wording inside quoted dialogue into narrative chronology",()=>{
 const report=analyze('Mara opened the door. Leo said, "Meanwhile, I will leave."',"en");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"unresolved");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.unresolvedCueCount,1);
});

test("retains candidate temporal links when both events are affirmative candidates",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(
  analyze("Mara opened the door. Later, Mara left.","en")
 );
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"after");
 assert.equal(result.relations[0].status,"candidate");
});

test("does not present the nearest prior event as an unambiguous reference when several compete",()=>{
 const report=analyze("Mara opened the door. Leo closed the window. Later, Mara left.","en");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"after");
 assert.equal(result.relations[0].referenceEventEvidence.excerpt,"Leo closed the window.");
 assert.deepEqual(result.relations[0].referenceEventCandidateIds,
  report.eventCandidates.filter(event=>event.sentenceIndex < report.eventCandidates.find(current => current.id === result.relations[0].currentEventId).sentenceIndex).map(event=>event.id));
 assert.equal(result.relations[0].referenceSelectionStatus,"ambiguous");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.unresolvedCueCount,0);
 assert.equal(result.ambiguousRelationCount,1);
});

test("exposes a unique prior event as the only local reference candidate",()=>{
 const report=analyze("Mara opened the door. Later, Mara left.","en");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.deepEqual(result.relations[0].referenceEventCandidateIds,[report.eventCandidates[0].id]);
 assert.equal(result.relations[0].referenceSelectionStatus,"unique");
});

test("counts temporal cues without an event anchor as unresolved without inventing a relation",()=>{
 const report=analyze("Mara opened the door. Later, in the evening.","en");
 assert.ok(report.signals.some(signal=>signal.kind==="temporal"));
 assert.equal(report.eventCandidates.length,1);
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,0);
 assert.equal(result.eventsWithTemporalCue,0);
 assert.equal(result.unresolvedCueCount,1);
});

test("rejects an unknown language profile before temporal cue classification",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 assert.throws(
  ()=>identifyNarrativeTemporalRelationCandidates({...report,language:"xx"}),
  /30 perfiles lingüísticos admitidos/u
 );
});

test("keeps multiple preceding events as competing references instead of silently choosing one",()=>{
 const report=analyze(
  "Mara abrió la puerta. Leo abrió la ventana. Después, Mara salió."
 );
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 const relation=result.relations[0];
 assert.equal(relation.relation,"unresolved");
 assert.equal(relation.status,"ambiguous");
 assert.equal(relation.referenceSelectionStatus,"ambiguous");
 assert.equal(relation.referenceEventCandidateIds.length,2);
 assert.equal(relation.referenceEventId,relation.referenceEventCandidateIds[1]);
 assert.deepEqual(
  relation.referenceEventCandidateIds,
  report.eventCandidates.slice(0,2).map(event=>event.id)
 );
 assert.equal(relation.currentEventId,report.eventCandidates[2].id);
 assert.ok(relation.referenceEventCandidateIds.every(id=>id!==relation.currentEventId));
});

test("does not include future events among candidate temporal references",()=>{
 const report=analyze(
  "Mara abrió la puerta. Después, Mara salió. Leo abrió la ventana."
 );
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 const relation=result.relations[0];
 assert.equal(relation.referenceEventCandidateIds.length,1);
 assert.equal(relation.referenceEventCandidateIds[0],report.eventCandidates[0].id);
 assert.equal(relation.currentEventId,report.eventCandidates[1].id);
 assert.ok(!relation.referenceEventCandidateIds.includes(report.eventCandidates[2].id));
});

test("classifies explicit after cues in event-bearing sentences across all 30 profiles",()=>{
 const fixtures={
  en:["Mara opened the door.","Mara left.","Later"],
  zh:["她打开门。","她离开。","之后"],
  es:["Mara abrió la puerta.","Mara salió.","más tarde"],
  fr:["Mara ouvrit la porte.","Mara partit.","après"],
  de:["Mara öffnete die Tür.","Mara ging.","danach"],
  ru:["Он открыл дверь.","Он ушёл.","после"],
  ja:["彼女はドアを開けた。","彼女は去った。","その後"],
  pt:["Mara abriu a porta.","Mara partiu.","depois"],
  it:["Mara aprì la porta.","Mara partì.","dopo"],
  ar:["فتحت ليلى الباب.","غادرت ليلى.","بعد"],
  ko:["그녀는 문을 열었다.","그녀는 떠났다.","그 후"],
  nl:["Mara opende de deur.","Mara vertrok.","daarna"],
  hi:["उसने दरवाज़ा खोला।","उसने दरवाज़ा खोला।","इसके बाद"],
  bn:["সে দরজা খুলল।","সে চলে গেল।","পরে"],
  ur:["اس نے دروازہ کھولا۔","وہ چلا۔","اس کے بعد"],
  tr:["Mara kapıyı açtı.","Mara ayrıldı.","daha sonra"],
  pl:["On otworzył drzwi.","On odszedł.","później"],
  sv:["Mara öppnade dörren.","Mara lämnade.","efteråt"],
  fa:["او در را بازکرد.","او رفت.","پس از آن"],
  id:["Mara membuka pintu.","Mara pergi.","setelah itu"],
  vi:["Mara mở cửa.","Mara rời.","sau đó"],
  el:["Η Μάρα άνοιξε την πόρτα.","Η Μάρα έφυγε.","μετά"],
  he:["הוא פתח את הדלת.","הוא עזב.","לאחר מכן"],
  uk:["Він відкрив двері.","Він пішов.","після цього"],
  ro:["Mara deschise ușa.","Mara plecă.","după aceea"],
  cs:["On otevřel dveře.","On odešel.","poté"],
  th:["เธอเปิดประตู.","เธอออก.","หลังจากนั้น"],
  da:["Mara åbnede døren.","Mara forlod.","bagefter"],
  no:["Han åpnet døren.","Han gikk.","etterpå"],
  ta:["அவள் கதவைத் திறந்தாள்.","அவள் சென்றாள்.","அதன் பிறகு"]
 };
 assert.equal(Object.keys(fixtures).length,30);
 for(const [language,[first,current,cue]] of Object.entries(fixtures)){
  const report=analyze(first+" "+cue+" "+current,language);
  const result=identifyNarrativeTemporalRelationCandidates(report);
  assert.equal(result.relations.length,1,language+" should link the event-bearing sentence");
  assert.equal(result.relations[0].relation,"after",language+" should classify "+cue);
  assert.ok(["candidate","ambiguous"].includes(result.relations[0].status),language+" should preserve a classified or explicitly ambiguous relation");
  assert.equal(result.relations[0].cue.value,cue,language+" should preserve the exact marker value");
  assert.equal(result.relations[0].cue.evidence.excerpt,cue,language+" should preserve the exact marker evidence");
  assert.equal(result.relations[0].referenceEventId,report.eventCandidates[0].id,language+" should orient the reference event to the first candidate");
  assert.equal(result.relations[0].currentEventId,report.eventCandidates[1].id,language+" should orient the current event to the second candidate");
  assert.deepEqual(result.relations[0].referenceEventCandidateIds,[report.eventCandidates[0].id],language+" should retain the exact reference candidate");
  assert.equal(result.relations[0].referenceEventEvidence.excerpt,first,language+" should preserve the reference event");
  assert.ok(result.relations[0].currentEventEvidence.excerpt.includes(current),language+" should preserve the current event");
 }
});

test("classifies explicit before cues in event-bearing sentences across all 30 profiles",()=>{
 const fixtures={
  en:["Mara opened the door.","Mara left.","Earlier"],
  zh:["她打开门。","她离开。","之前"],
  es:["Mara abrió la puerta.","Mara salió.","antes"],
  fr:["Mara ouvrit la porte.","Mara partit.","avant"],
  de:["Mara öffnete die Tür.","Mara ging.","vorher"],
  ru:["Он открыл дверь.","Он ушёл.","до"],
  ja:["彼女はドアを開けた。","彼女は去った。","前に"],
  pt:["Mara abriu a porta.","Mara partiu.","antes"],
  it:["Mara aprì la porta.","Mara partì.","prima"],
  ar:["فتحت ليلى الباب.","غادرت ليلى.","قبل"],
  ko:["그녀는 문을 열었다.","그녀는 떠났다.","그 전에"],
  nl:["Mara opende de deur.","Mara vertrok.","eerder"],
  hi:["उसने दरवाज़ा खोला।","उसने दरवाज़ा खोला।","पहले"],
  bn:["সে দরজা খুলল।","সে চলে গেল।","আগে"],
  ur:["اس نے دروازہ کھولا۔","وہ چلا۔","اس سے پہلے"],
  tr:["Mara kapıyı açtı.","Mara ayrıldı.","önce"],
  pl:["On otworzył drzwi.","On odszedł.","wcześniej"],
  sv:["Mara öppnade dörren.","Mara lämnade.","innan"],
  fa:["او در را بازکرد.","او رفت.","پیش از آن"],
  id:["Mara membuka pintu.","Mara pergi.","sebelumnya"],
  vi:["Mara mở cửa.","Mara rời.","trước đó"],
  el:["Η Μάρα άνοιξε την πόρτα.","Η Μάρα έφυγε.","πριν"],
  he:["הוא פתח את הדלת.","הוא עזב.","לפני כן"],
  uk:["Він відкрив двері.","Він пішов.","раніше"],
  ro:["Mara deschise ușa.","Mara plecă.","înainte de"],
  cs:["On otevřel dveře.","On odešel.","předtím"],
  th:["เธอเปิดประตู.","เธอออก.","ก่อน"],
  da:["Mara åbnede døren.","Mara forlod.","før det"],
  no:["Han åpnet døren.","Han gikk.","før det"],
  ta:["அவள் கதவைத் திறந்தாள்.","அவள் சென்றாள்.","அதற்கு முன்"]
 };
 assert.equal(Object.keys(fixtures).length,30);
 for(const [language,[first,current,cue]] of Object.entries(fixtures)){
  const report=analyze(first+" "+cue+" "+current,language);
  const result=identifyNarrativeTemporalRelationCandidates(report);
  assert.equal(result.relations.length,1,language+" should link the event-bearing sentence");
  assert.equal(result.relations[0].relation,"before",language+" should classify "+cue);
  assert.ok(["candidate","ambiguous"].includes(result.relations[0].status),language+" should preserve a classified or explicitly ambiguous relation");
 }
});


 
test("handles very large sentence collections without argument-spread overflow",()=>{
 const count=140_000;
 const sentences=Array.from({length:count},(_,index)=>{
  const start=index*2;
  return {index,evidence:{projectId:"p",documentId:"large",revision:1,start,end:start+1,excerpt:"x"},signals:[]};
 });
 const report={language:"en",sentences,signals:[],eventCandidates:[]};
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,0);
 assert.equal(result.unresolvedCueCount,0);
});

test("recognizes explicit flashback and retrospective cues without treating them as causal links", () => {
 const cases=[
  ["Mara opened the door. In a flashback, she left.","en"],
  ["Mara abrió la puerta. Antes, ella se marchó.","es"]
 ];
 for(const [text,language] of cases){
  const result=identifyNarrativeTemporalRelationCandidates(analyze(text,language));
  assert.equal(result.relations.length,1,language);
  assert.equal(result.relations[0].relation,"before",language);
  assert.equal(result.relations[0].status,"candidate",language);
  assert.equal("causalRelation" in result.relations[0],false);
 }
});

test("recognizes Portuguese retrospective and flashback markers without inferring causality",()=>{
 const cases=[
  ["Mara abriu a porta. Em flashback, ela partiu.","before"],
  ["Mara abriu a porta. Anos antes, ela partiu.","before"],
  ["Mara abriu a porta. Em retrospectiva, ela partiu.","before"]
 ];
 for(const [source,expected] of cases){
  const result=identifyNarrativeTemporalRelationCandidates(analyze(source,"pt"));
  assert.equal(result.relations.length,1,source);
  assert.equal(result.relations[0].relation,expected,source);
  assert.equal(result.relations[0].status,"candidate",source);
  assert.equal("causalRelation" in result.relations[0],false);
 }
});

test("recognizes additional Spanish retrospective cues conservatively",()=>{
 for(const source of [
  "Mara abrió la puerta. Mucho antes, ella salió.",
  "Mara abrió la puerta. Tiempo atrás, ella salió.",
  "Mara abrió la puerta. Hace años, ella salió."
 ]){
  const result=identifyNarrativeTemporalRelationCandidates(analyze(source,"es"));
  assert.equal(result.relations.length,1,source);
  assert.equal(result.relations[0].relation,"before",source);
  assert.equal(result.relations[0].status,"candidate",source);
 }
});

test("recognizes additional Portuguese long-range retrospective markers",()=>{
 const cases=[
  "Mara abriu a porta. Muitos anos antes, ela partiu.",
  "Mara abriu a porta. Muitos anos atrás, ela partiu.",
  "Mara abriu a porta. Há muitos anos, ela partiu.",
  "Mara abriu a porta. Há décadas, ela partiu."
 ];
 for(const source of cases){
  const result=identifyNarrativeTemporalRelationCandidates(analyze(source,"pt"));
  assert.equal(result.relations.length,1,source);
  assert.equal(result.relations[0].relation,"before",source);
  assert.equal(result.relations[0].status,"candidate",source);
  assert.equal(result.relations[0].referenceSelectionStatus,"unique",source);
 }
});
