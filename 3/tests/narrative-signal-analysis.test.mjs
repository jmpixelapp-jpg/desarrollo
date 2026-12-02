import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals, NARRATIVE_SIGNAL_LEXICONS } from "../dist/narrative-signal-analysis.js";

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
  assert.ok(result.sentences.every(x=>["event-candidate","dialogue-candidate","context-only","ambiguous"].includes(x.interpretation)));
});


test("builds traceable event candidates without inventing actors or confirmed events", () => {
  const text="Mara dijo: “No volveré”. Después, ella abrió la puerta.";
  const result=analyzeNarrativeSignals(make("es",text));
  assert.equal(result.eventCandidates.length,2);
  const speech=result.eventCandidates[0];
  assert.equal(speech.kind,"speech");
  assert.equal(speech.status,"candidate");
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
  assert.throws(()=>analyzeNarrativeSignals(make("es","x".repeat(1_000_001))),/límite/u);
});
