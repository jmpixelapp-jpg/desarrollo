import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals, NARRATIVE_SIGNAL_LEXICONS, NARRATIVE_CONDITIONAL_MARKERS, NARRATIVE_MODALITY_MARKERS } from "../dist/narrative-signal-analysis.js";

const make = (language,text) => ({requestId:"test-"+language,snapshot:{
  projectId:"original-fixture",documentId:"doc-"+language,revision:1,language,text,sourceFormat:"txt"
}});

test("the interpreter declares explicit lexicons for all 30 target languages", () => {
  assert.equal(Object.keys(NARRATIVE_SIGNAL_LEXICONS).length,30);
  for (const language of Object.keys(NARRATIVE_SIGNAL_LEXICONS)) {
    const result=analyzeNarrativeSignals(make(language,""));
    assert.equal(result.language,language);
    assert.equal(result.sentenceCount,0);
  }
});

test("segments Hindi sentences at danda and preserves two action evidences", () => {
  const text="उसने दरवाज़ा खोला। उसने दरवाज़ा खोला।";
  const result=analyzeNarrativeSignals(make("hi",text));
  assert.equal(result.sentenceCount,2);
  const actions=result.signals.filter(x=>x.kind==="action");
  assert.equal(actions.length,2);
  for (const signal of actions) {
    assert.equal(text.slice(signal.evidence.start,signal.evidence.end),signal.evidence.excerpt);
  }
});

test("recognizes explicit feminine Tamil action forms", () => {
  const text="அவள் கதவைத் திறந்தாள். அவள் சென்றாள்.";
  const result=analyzeNarrativeSignals(make("ta",text));
  const actions=result.signals.filter(x=>x.kind==="action");
  assert.deepEqual(actions.map(x=>x.value),["திறந்தாள்","சென்றாள்"]);
  for (const signal of actions) {
    assert.equal(text.slice(signal.evidence.start,signal.evidence.end),signal.evidence.excerpt);
  }
});

test("extracts event, speech, temporal, negation and pronoun signals with exact UTF-16 evidence", () => {
  const text="Ana dijo: “No iré”. Después, ella abrió la puerta.";
  const result=analyzeNarrativeSignals(make("es",text));
  assert.ok(result.signals.some(x=>x.kind==="speech" && x.value==="dijo"));
  assert.ok(result.signals.some(x=>x.kind==="dialogue" && x.value==="No iré"));
  assert.ok(result.signals.some(x=>x.kind==="temporal" && x.value==="Después"));
  assert.ok(result.signals.some(x=>x.kind==="negation" && x.value==="No"));
  assert.ok(result.signals.some(x=>x.kind==="pronoun" && x.value==="ella"));
  assert.ok(result.signals.some(x=>x.kind==="action" && x.value==="abrió"));
  for (const signal of result.signals) {
    assert.equal(text.slice(signal.evidence.start,signal.evidence.end),signal.evidence.excerpt);
  }
});

test("supports RTL, CJK and non-space-delimited script signals without translation", () => {
  const samples=[
    ["ar","قالت ليلى: «لا تذهب». ثم ذهب."],
    ["zh","林说：“不要走。”然后离开。"],
    ["ja","彼は「行かない」と言った。その後、去った。"],
    ["th","เขาพูดว่า “ไม่ไป” แล้วไป"]
  ];
  for (const [language,text] of samples) {
    const result=analyzeNarrativeSignals(make(language,text));
    assert.ok(result.signals.length>0,language);
    for (const signal of result.signals) assert.equal(text.slice(signal.evidence.start,signal.evidence.end),signal.evidence.excerpt);
  }
});

test("does not claim resolved character identity, causality or confirmed facts", () => {
  const result=analyzeNarrativeSignals(make("en","Mira said, “I never left.” Then she went."));
  assert.ok(result.limitations.some(x=>x.includes("no se resuelven")));
  assert.ok(result.sentences.every(x=>["event-candidate","dialogue-candidate","context-only","ambiguous","hypothetical","modal","question"].includes(x.interpretation)));
});


test("builds traceable event candidates without inventing actors or confirmed events", () => {
  const text="Mara dijo: “No volveré”. Después, ella abrió la puerta.";
  const result=analyzeNarrativeSignals(make("es",text));
  assert.equal(result.eventCandidates.length,2);
  const speech=result.eventCandidates[0];
  assert.equal(speech.kind,"speech");
  assert.equal(speech.status,"ambiguous");
  assert.equal(speech.dialogueSignals[0].value,"No volveré");
  assert.ok(speech.negationSignals.some(x=>x.value==="No"));
  const action=result.eventCandidates[1];
  assert.equal(action.kind,"action");
  assert.equal(action.participantReferenceSignals[0].value,"ella");
  assert.equal(text.slice(action.evidence.start,action.evidence.end),action.evidence.excerpt);
  assert.ok(action.predicateSignals.every(x=>x.kind==="action" || x.kind==="speech"));
});

test("rejects unknown language, malformed snapshot and oversized text", () => {
  assert.throws(()=>analyzeNarrativeSignals({...make("es","hola"),snapshot:{...make("es","hola").snapshot,language:"und"}}),/30 idiomas/u);
  assert.throws(()=>analyzeNarrativeSignals({requestId:"x",snapshot:null}),/snapshot/u);
  assert.throws(()=>analyzeNarrativeSignals(make("es","x".repeat(2_000_001))),/límite/u);
});

test("keeps speech predicates out of generic action candidates",()=>{
 const result=analyzeNarrativeSignals(make("es","Mara dijo: “No volveré”."));
 const event=result.eventCandidates[0];
 assert.equal(event.kind,"speech");
 assert.deepEqual(event.predicateSignals.map(x=>x.kind),["speech"]);
});
test("detects an explicit simultaneity marker in every target-language lexicon",()=>{
 const markers={
 en:"Meanwhile",zh:"与此同时",es:"Mientras tanto",fr:"Pendant ce temps",de:"Währenddessen",
 ru:"Тем временем",ja:"同時に",pt:"Enquanto isso",it:"Nel frattempo",ar:"في الوقت نفسه",
 ko:"그동안",nl:"Ondertussen",hi:"इस बीच",bn:"এদিকে",ur:"اسی دوران",tr:"Bu sırada",
 pl:"W międzyczasie",sv:"Under tiden",fa:"در همین حال",id:"Sementara itu",vi:"Trong khi đó",
 el:"Εν τω μεταξύ",he:"בינתיים",uk:"Тим часом",ro:"Între timp",cs:"Mezitím",
 th:"ในขณะเดียวกัน",da:"Samtidig",no:"I mellomtiden",ta:"இதற்கிடையில்"
 };
 for(const [language,marker] of Object.entries(markers)){
  const result=analyzeNarrativeSignals(make(language,marker+" "+({
   en:"Mara left.",zh:"她离开。",es:"Mara salió.",fr:"Mara partit.",de:"Mara ging.",
   ru:"Мара ушла.",ja:"彼女は去った。",pt:"Mara saiu.",it:"Mara partì.",ar:"غادرت ليلى.",
   ko:"그녀는 떠났다.",nl:"Mara vertrok.",hi:"वह चली गई।",bn:"সে চলে গেল।",
   ur:"وہ چلی گئی۔",tr:"Mara ayrıldı.",pl:"Mara odeszła.",sv:"Mara lämnade.",
   fa:"او رفت.",id:"Mara pergi.",vi:"Mara rời đi.",el:"Η Μάρα έφυγε.",
   he:"מארה עזבה.",uk:"Мара пішла.",ro:"Mara plecă.",cs:"Mara odešla.",
   th:"มาราออกไป",da:"Mara forlod.",no:"Mara dro.",ta:"மாரா சென்றாள்."
  })[language]));
  assert.ok(result.signals.some(x=>x.kind==="temporal" && x.value.toLocaleLowerCase()===marker.toLocaleLowerCase()),language);
 }
});

test("emits a temporal cue only once when catalogs contain the same marker",()=>{
 const result=analyzeNarrativeSignals(make("zh","她打开门。与此同时，她离开。"));
 const cues=result.signals.filter(x=>x.kind==="temporal" && x.value==="与此同时");
 assert.equal(cues.length,1);
});


test("does not mistake apostrophes inside English contractions for dialogue quotes",()=>{
 const text="Mara didn't leave. 'She went.'";
 const result=analyzeNarrativeSignals(make("en",text));
 const dialogue=result.signals.filter(x=>x.kind==="dialogue");
 assert.equal(dialogue.length,1);
 assert.equal(dialogue[0].value,"She went.");
 assert.equal(text.slice(dialogue[0].evidence.start,dialogue[0].evidence.end),dialogue[0].evidence.excerpt);
});

test("ignores apostrophes inside contractions even when a quoted phrase follows",()=>{
 const text="He said he wouldn't return. 'Not today.'";
 const result=analyzeNarrativeSignals(make("en",text));
 const dialogue=result.signals.filter(x=>x.kind==="dialogue");
 assert.deepEqual(dialogue.map(x=>x.value),["Not today."]);
});


test("uses line breaks as conservative paragraph boundaries in Thai text",()=>{
 const text="เขาเปิดประตู\nเธอเดินออกไป";
 const result=analyzeNarrativeSignals(make("th",text));
 assert.equal(result.sentenceCount,2);
 assert.deepEqual(result.sentences.map(x=>x.evidence.excerpt),["เขาเปิดประตู","เธอเดินออกไป"]);
});

test("rejects non-canonical request, project and document identifiers",()=>{
 const valid=make("es","Mara abrió la puerta.");
 assert.throws(()=>analyzeNarrativeSignals({...valid,requestId:" request "}),/requestId/u);
 assert.throws(()=>analyzeNarrativeSignals({...valid,snapshot:{...valid.snapshot,projectId:" project "}}),/snapshot.projectId/u);
 assert.throws(()=>analyzeNarrativeSignals({...valid,snapshot:{...valid.snapshot,documentId:"doc-".padEnd(258,"x")}}),/snapshot.documentId/u);
});

test("recognizes explicit conditional markers in all 30 languages and marks co-present predicates hypothetical",()=>{
 assert.equal(Object.keys(NARRATIVE_CONDITIONAL_MARKERS).length,30);
 for(const language of Object.keys(NARRATIVE_CONDITIONAL_MARKERS)){
  const marker=NARRATIVE_CONDITIONAL_MARKERS[language][0];
  const predicate=NARRATIVE_SIGNAL_LEXICONS[language].action[0];
  assert.ok(marker,language);
  assert.ok(predicate,language);
  const text=marker+" "+predicate;
  const result=analyzeNarrativeSignals(make(language,text));
  assert.ok(result.signals.some(signal=>signal.kind==="conditional"&&signal.value===marker),language);
  assert.equal(result.sentences[0].interpretation,"hypothetical",language);
  assert.equal(result.eventCandidates[0]?.status,"hypothetical",language);
  for(const signal of result.signals){
   assert.equal(text.slice(signal.evidence.start,signal.evidence.end),signal.evidence.excerpt,language);
  }
 }
});

test("does not treat a conditional predicate as an asserted event",()=>{
 const result=analyzeNarrativeSignals(make("es","Si Mara abrió la puerta."));
 assert.equal(result.sentences[0].interpretation,"hypothetical");
 assert.equal(result.eventCandidates[0].status,"hypothetical");
 assert.ok(result.eventCandidates[0].predicateSignals.some(signal=>signal.value==="abrió"));
});

test("recognizes explicit modality markers in all 30 languages without asserting the event",()=>{
 assert.equal(Object.keys(NARRATIVE_MODALITY_MARKERS).length,30);
 for(const language of Object.keys(NARRATIVE_MODALITY_MARKERS)){
  const marker=NARRATIVE_MODALITY_MARKERS[language].find(value=>!NARRATIVE_CONDITIONAL_MARKERS[language].includes(value));
  const predicate=NARRATIVE_SIGNAL_LEXICONS[language].action[0];
  const text=marker+" "+predicate;
  const result=analyzeNarrativeSignals(make(language,text));
  assert.ok(result.signals.some(signal=>signal.kind==="modality"&&signal.value===marker),language);
  assert.equal(result.sentences[0].interpretation,"modal",language);
  assert.equal(result.eventCandidates[0]?.status,"modal",language);
  assert.ok(result.eventCandidates[0]?.modalitySignals.length,language);
  for(const signal of result.signals){
   assert.equal(text.slice(signal.evidence.start,signal.evidence.end),signal.evidence.excerpt,language);
  }
 }
});

test("conditional markers take precedence over modality markers",()=>{
 const result=analyzeNarrativeSignals(make("es","Quizá si Mara abrió la puerta."));
 assert.equal(result.sentences[0].interpretation,"hypothetical");
 assert.equal(result.eventCandidates[0].status,"hypothetical");
});

test("classifies explicit question punctuation across all 30 language profiles",()=>{
 const cases=[["en","?"],["zh","？"],["es","?"],["fr","?"],["de","?"],["ru","?"],["ja","？"],["pt","?"],["it","?"],["ar","؟"],["ko","?"],["nl","?"],["hi","?"],["bn","?"],["ur","؟"],["tr","?"],["pl","?"],["sv","?"],["fa","؟"],["id","?"],["vi","?"],["el","?"],["he","?"],["uk","?"],["ro","?"],["cs","?"],["th","?"],["da","?"],["no","?"],["ta","?"]];
 assert.equal(cases.length,30);
 for(const [language,punctuation] of cases){
  const predicate=NARRATIVE_SIGNAL_LEXICONS[language].action[0];
  const text=predicate+punctuation;
  const result=analyzeNarrativeSignals(make(language,text));
  assert.equal(result.sentences[0].interpretation,"question",language);
  assert.equal(result.eventCandidates[0]?.status,"question",language);
  assert.ok(result.signals.some(signal=>signal.kind==="interrogative"&&signal.value===punctuation),language);
  const question=result.signals.find(signal=>signal.kind==="interrogative");
  assert.equal(text.slice(question.evidence.start,question.evidence.end),punctuation,language);
 }
});

test("conditional and modal readings take precedence over question punctuation",()=>{
 const conditional=analyzeNarrativeSignals(make("es","Si Mara abrió la puerta?"));
 const modal=analyzeNarrativeSignals(make("es","Quizá Mara abrió la puerta?"));
 assert.equal(conditional.sentences[0].interpretation,"hypothetical");
 assert.equal(modal.sentences[0].interpretation,"modal");
});


test("does not promote negated, conditional, modal or interrogative predicates to affirmed events",()=>{
 const cases=[
  ["es","Mara no abrió la puerta.","ambiguous"],
  ["es","Si Mara abre la puerta, saldrá.","hypothetical"],
  ["en","Mara might open the door.","modal"],
  ["en","Did Mara open the door?","question"]
 ];
 for(const [language,text,status] of cases){
  const result=analyzeNarrativeSignals(make(language,text));
  assert.equal(result.eventCandidates.length,1,text);
  assert.equal(result.eventCandidates[0].status,status,text);
  assert.ok(result.eventCandidates[0].predicateSignals.length>0,text);
 }
});

test("keeps negation inside reported dialogue from becoming a confirmed action",()=>{
 const text="Mara dijo: “No abriré la puerta”.";
 const result=analyzeNarrativeSignals(make("es",text));
 assert.equal(result.eventCandidates.length,1);
 assert.equal(result.eventCandidates[0].kind,"speech");
 assert.equal(result.eventCandidates[0].status,"ambiguous");
 assert.ok(result.eventCandidates[0].negationSignals.some(x=>x.value==="No"));
 assert.equal(text.slice(result.eventCandidates[0].evidence.start,result.eventCandidates[0].evidence.end),result.eventCandidates[0].evidence.excerpt);
});


test("extracts explicit causal and memory cues with exact evidence in all 30 target languages",()=>{
 const causal={
  en:"because",zh:"因为",es:"porque",fr:"parce que",de:"weil",ru:"потому что",ja:"なぜなら",
  pt:"porque",it:"perché",ar:"لأن",ko:"왜냐하면",nl:"omdat",hi:"क्योंकि",bn:"কারণ",ur:"کیونکہ",
  tr:"çünkü",pl:"ponieważ",sv:"eftersom",fa:"زیرا",id:"karena",vi:"bởi vì",el:"επειδή",
  he:"כי",uk:"тому що",ro:"deoarece",cs:"protože",th:"เพราะ",da:"fordi",no:"fordi",ta:"ஏனெனில்"
 };
 const memory={
  en:"remembered",zh:"记得",es:"recordó",fr:"se souvenait",de:"erinnerte sich",ru:"вспомнил",
  ja:"覚えていた",pt:"lembrou",it:"ricordò",ar:"تذكر",ko:"기억했다",nl:"herinnerde zich",
  hi:"याद किया",bn:"মনে পড়ল",ur:"یاد کیا",tr:"hatırladı",pl:"pamiętał",sv:"mindes",
  fa:"به یاد آورد",id:"mengingat",vi:"nhớ lại",el:"θυμήθηκε",he:"זכר",uk:"згадав",
  ro:"și-a amintit",cs:"vzpomněl",th:"จำได้",da:"huskede",no:"husket",ta:"நினைத்தான்"
 };
 assert.equal(Object.keys(causal).length,30);
 assert.equal(Object.keys(memory).length,30);
 for(const language of Object.keys(causal)){
  const text=causal[language]+" "+memory[language]+".";
  const result=analyzeNarrativeSignals(make(language,text));
  const cause=result.signals.find(x=>x.kind==="causal");
  const recall=result.signals.find(x=>x.kind==="memory");
  assert.equal(cause?.value,causal[language],language+" causal");
  assert.equal(recall?.value,memory[language],language+" memory");
  for(const signal of result.signals){
   assert.equal(text.slice(signal.evidence.start,signal.evidence.end),signal.evidence.excerpt,language);
  }
 }
});

test("causal and memory markers remain evidence cues, not resolved story relations",()=>{
 const result=analyzeNarrativeSignals(make("es","Mara recordó la llave porque Luis la guardó."));
 assert.ok(result.signals.some(x=>x.kind==="memory"&&x.value==="recordó"));
 assert.ok(result.signals.some(x=>x.kind==="causal"&&x.value==="porque"));
 assert.ok(result.limitations.some(x=>x.includes("no determinan causa")));
 assert.ok(result.limitations.some(x=>x.includes("no enlazan por sí solos")));
});
