import test from "node:test";
import assert from "node:assert/strict";
import { scanMultilingualDialogueAttributionCandidates } from "../dist/multilingual-dialogue-attribution-candidates.js";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

const snap = (language, text) => ({projectId:"p",documentId:"d",revision:3,language,text,sourceFormat:"txt"});
function quoteCandidates(language, text) {
  return understandMultilingualDocument(snap(language, text)).dialogues.candidates;
}

test("finds Spanish speech attribution before a quoted turn without naming the speaker", () => {
  const snapshot = snap("es", 'Ana dijo: “No voy”.');
  const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates("es", snapshot.text)});
  assert.equal(report.counts.quotes, 1);
  assert.equal(report.counts.attributedQuoteCandidates, 1);
  assert.ok(report.candidates.some(item => item.speechCue === "dijo" && item.orientation === "cue-before-quote"));
  assert.ok(report.candidates.every(item => item.status === "speech-attribution-cue-candidate-speaker-unresolved"));
});

test("recognizes post-quote English speech cues and exact contexts", () => {
  const snapshot = snap("en", '“Leave now,” whispered John.');
  const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates("en", snapshot.text)});
  const candidate = report.candidates.find(item => item.speechCue === "whispered");
  assert.ok(candidate);
  assert.equal(candidate.orientation, "cue-after-quote");
  assert.equal(snapshot.text.slice(candidate.cueEvidence.start, candidate.cueEvidence.end), "whispered");
  assert.equal(snapshot.text.slice(candidate.contextEvidence.start, candidate.contextEvidence.end), candidate.contextEvidence.excerpt);
});

test("supports Chinese and Japanese attribution forms adjacent to names", () => {
  const cases = [["zh", "她说：“明天见。”", "说"], ["ja", "彼は「行く」と言った。", "言った"]];
  for (const [language, text, cue] of cases) {
    const snapshot = snap(language, text);
    const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates(language, text)});
    assert.ok(report.candidates.some(item => item.speechCue === cue), language);
  }
});

test("keeps quoted words out of speech-cue matches", () => {
  const snapshot = snap("en", '“He said hello,” she replied.');
  const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates("en", snapshot.text)});
  assert.ok(report.candidates.every(item => !item.cueEvidence.excerpt.includes("said")));
  assert.ok(report.candidates.some(item => item.speechCue === "replied"));
});

test("does not join a speech cue from another sentence to a quote", () => {
  const snapshot = snap("es", 'Ana dijo algo. “No voy”.');
  const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates("es", snapshot.text)});
  assert.equal(report.counts.attributedQuoteCandidates, 0);
});

test("reports unattributed quotes instead of fabricating a speaker", () => {
  const snapshot = snap("fr", '«Je reviendrai.»');
  const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates("fr", snapshot.text)});
  assert.equal(report.counts.unattributedQuoteCandidates, 1);
  assert.equal(report.candidates.length, 0);
});

test("rejects stale or mismatched quote evidence", () => {
  const snapshot = snap("en", '“Hello,” she said.');
  const quotes = quoteCandidates("en", snapshot.text);
  assert.throws(() => scanMultilingualDialogueAttributionCandidates({
    snapshot,
    quotes: quotes.map(item => ({...item, quoteEvidence:{...item.quoteEvidence,revision:2}}))
  }), /snapshot/u);
});

test("supports speech-cue inventories for all 30 target languages", () => {
  const samples = [
    ["en", '“X,” said A.'], ["zh", '她说：“X。”'], ["es", 'Ana dijo: “X”.'],
    ["fr", 'Il dit : « X ».'], ["de", 'Er sagte: „X“.'], ["ru", 'Он сказал: «X».'],
    ["ja", '彼は「X」と言った。'], ["pt", 'Ela disse: “X”.'], ["it", 'Lui disse: «X».'],
    ["ar", 'قال: «X».'], ["ko", '그는 “X”라고 말했다.'], ["nl", 'Hij zei: “X”.'],
    ["hi", 'उसने कहा: “X”।'], ["bn", 'সে বলল: “X”।'], ["ur", 'اس نے کہا: “X”۔'],
    ["tr", 'O dedi: “X”.'], ["pl", 'On powiedział: „X“.'], ["sv", 'Han sade: “X”.'],
    ["fa", 'او گفت: «X».'], ["id", 'Dia berkata: “X”.'], ["vi", 'Anh ấy nói: “X”.'],
    ["el", 'Είπε: «X».'], ["he", 'הוא אמר: “X”.'], ["uk", 'Він сказав: «X».'],
    ["ro", 'El spuse: „X“.'], ["cs", 'Řekl: “X”.'], ["th", 'เขาพูดว่า “X”'],
    ["da", 'Han sagde: “X”.'], ["no", 'Han sa: “X”.'], ["ta", 'அவர் கூறினார்: “X”.']
  ];
  for (const [language, text] of samples) {
    const snapshot = snap(language, text);
    const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates(language, text)});
    assert.ok(report.candidates.length > 0, language);
  }
});

test("does not modify source text or resolve a speaker", () => {
  const text = 'Ana dijo: “Hola”.';
  const snapshot = snap("es", text);
  const report = scanMultilingualDialogueAttributionCandidates({snapshot, quotes: quoteCandidates("es", text)});
  assert.equal(snapshot.text, text);
  assert.equal(report.candidates[0].status, "speech-attribution-cue-candidate-speaker-unresolved");
});


test("reuses only a sentence report from the exact source revision",()=>{
 const snapshot=snap("es",'Ana dijo: “Hola”.');
 const quotes=quoteCandidates("es",snapshot.text);
 const good=understandMultilingualDocument(snapshot).sentenceUnits;
 const report=scanMultilingualDialogueAttributionCandidates({snapshot,quotes,sentenceUnits:good});
 assert.ok(report.candidates.length>0);
 assert.throws(()=>scanMultilingualDialogueAttributionCandidates({
  snapshot,quotes,sentenceUnits:{...good,revision:4}
 }),/snapshot exacto/u);
});


test("rejects quote candidates whose language or status disagrees with the snapshot", () => {
  const snapshot = snap("en", '“Hello,” she said.');
  const quotes = quoteCandidates("en", snapshot.text);
  assert.throws(() => scanMultilingualDialogueAttributionCandidates({
    snapshot, quotes: quotes.map(item => ({...item, language:"es"}))
  }), /idioma y el estado/u);
  assert.throws(() => scanMultilingualDialogueAttributionCandidates({
    snapshot, quotes: quotes.map(item => ({...item, status:"speaker-confirmed"}))
  }), /idioma y el estado/u);
});

test("rejects malformed or out-of-quote content evidence", () => {
  const snapshot = snap("en", '“Hello,” she said.');
  const quotes = quoteCandidates("en", snapshot.text);
  assert.throws(() => scanMultilingualDialogueAttributionCandidates({
    snapshot, quotes: quotes.map(item => ({...item, contentEvidence:{...item.contentEvidence, excerpt:"tampered"}}))
  }), /contenido citado/u);
  assert.throws(() => scanMultilingualDialogueAttributionCandidates({
    snapshot, quotes: quotes.map(item => ({...item, contentEvidence:{...item.contentEvidence, start:item.quoteEvidence.start}}))
  }), /contenido citado/u);
});


test("rejects absent quote evidence without throwing an incidental property error", () => {
  const snapshot = snap("en", '“Hello,” she said.');
  const quotes = quoteCandidates("en", snapshot.text);
  assert.throws(() => scanMultilingualDialogueAttributionCandidates({
    snapshot, quotes: quotes.map(item => ({...item, contentEvidence:null}))
  }), /contenido citado/u);
});
