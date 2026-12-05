import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals, NARRATIVE_SIGNAL_LEXICONS } from "../dist/narrative-signal-analysis.js";
import { proposeNarrativeDialogueSpeakers } from "../dist/narrative-dialogue-speaker-candidates.js";

const snap = (text, revision = 1) => ({
  projectId:"p", documentId:"d", revision, language:"es", text, sourceFormat:"txt"
});
const ev = (snapshot, start, end) => ({
  projectId:snapshot.projectId, documentId:snapshot.documentId, revision:snapshot.revision,
  start, end, excerpt:snapshot.text.slice(start,end)
});
const run = (snapshot, mentions) => {
  const signalReport = analyzeNarrativeSignals({ requestId:"dialogue-test", snapshot });
  return proposeNarrativeDialogueSpeakers({ snapshot, signalReport, entityMentions:mentions });
};

test("proposes an unconfirmed speaker candidate for character + reporting verb + quoted dialogue", () => {
  const s = snap("Ana dijo: “Hola”.");
  const result = run(s, [{ entityId:"ana", entityKind:"character", status:"supported", evidence:ev(s,0,3) }]);
  assert.equal(result.candidateCount,1);
  const candidate = result.candidates[0];
  assert.equal(candidate.speakerEntityId,"ana");
  assert.equal(candidate.linearPattern,"character-before-reporting-verb");
  assert.equal(candidate.reportingVerbEvidence.excerpt,"dijo");
  assert.equal(candidate.utteranceEvidence.excerpt,"Hola");
  assert.equal(candidate.resolutionStatus,"not-confirmed");
  for (const evidence of [candidate.speakerMentionEvidence,candidate.reportingVerbEvidence,candidate.utteranceEvidence]) {
    assert.equal(s.text.slice(evidence.start,evidence.end),evidence.excerpt);
  }
});

test("supports postposed character mentions after the quoted utterance", () => {
  const s = snap("“No iré”, dijo Ana.");
  const result = run(s, [{ entityId:"ana", entityKind:"character", status:"supported", evidence:ev(s,15,18) }]);
  assert.ok(result.candidates.some(x => x.linearPattern === "quote-before-reporting-verb-before-character"));
});

test("selects the nearest compatible speaker independently for each quote in a multi-turn sentence", () => {
  const s = snap("Ana dijo: “Hola”, y Luis respondió: “Adiós”.");
  const mentions = [
    { entityId:"ana", entityKind:"character", status:"supported", evidence:ev(s,0,3) },
    { entityId:"luis", entityKind:"character", status:"supported", evidence:ev(s,20,24) }
  ];
  const result = run(s, mentions);
  const hola = result.candidates.filter(x => x.utteranceEvidence.excerpt === "Hola");
  const adios = result.candidates.filter(x => x.utteranceEvidence.excerpt === "Adiós");
  assert.equal(hola.length, 1);
  assert.equal(adios.length, 1);
  assert.equal(hola[0].speakerEntityId, "ana");
  assert.equal(adios[0].speakerEntityId, "luis");
  assert.equal(hola[0].status, "candidate");
  assert.equal(adios[0].status, "candidate");
  assert.ok(result.candidates.every(x => x.resolutionStatus === "not-confirmed"));
});

test("preserves ambiguity when two equally close character attributions compete for one quote", () => {
  const s = snap("Ana dijo: “Hola”.");
  const mentions = [
    { entityId:"ana-a", entityKind:"character", status:"supported", evidence:ev(s,0,3) },
    { entityId:"ana-b", entityKind:"character", status:"supported", evidence:ev(s,0,3) }
  ];
  const result = run(s, mentions);
  assert.equal(result.candidates.length, 2);
  assert.ok(result.candidates.every(candidate => candidate.status === "ambiguous"));
});

test("does not infer a speaker from a quote without an explicit reporting verb", () => {
  const s = snap("Ana estaba feliz: “Hola”.");
  const result = run(s, [{ entityId:"ana", entityKind:"character", status:"supported", evidence:ev(s,0,3) }]);
  assert.equal(result.candidates.length,0);
});

test("keeps ambiguous upstream entity mentions ambiguous", () => {
  const s = snap("Ana dijo: “Hola”.");
  const result = run(s, [{ entityId:"ana", entityKind:"character", status:"ambiguous", evidence:ev(s,0,3) }]);
  assert.equal(result.ambiguousCount,1);
  assert.equal(result.candidates[0].sourceMentionStatus,"ambiguous");
});

test("rejects an entity mention from a different snapshot revision", () => {
  const s = snap("Ana dijo: “Hola”.");
  const mention = { entityId:"ana", entityKind:"character", status:"supported", evidence:{...ev(s,0,3),revision:2} };
  const signalReport = analyzeNarrativeSignals({ requestId:"mismatch", snapshot:s });
  assert.throws(() => proposeNarrativeDialogueSpeakers({ snapshot:s, signalReport, entityMentions:[mention] }), /no coincide con el snapshot/u);
});

test("uses existing speech-signal inventories to propose traceable candidates across all 30 language codes",()=>{
 for(const language of Object.keys(NARRATIVE_SIGNAL_LEXICONS)){
  const speech=NARRATIVE_SIGNAL_LEXICONS[language].speech[0];
  const text="Name "+speech+": “Hello”.";
  const s={projectId:"p",documentId:"d-"+language,revision:1,language,text,sourceFormat:"txt"};
  const signalReport=analyzeNarrativeSignals({requestId:"dialogue-"+language,snapshot:s});
  const result=proposeNarrativeDialogueSpeakers({snapshot:s,signalReport,entityMentions:[
   {entityId:"character-1",entityKind:"character",status:"supported",evidence:ev(s,0,4)}
  ]});
  assert.equal(result.candidateCount,1,language);
  assert.equal(result.candidates[0].resolutionStatus,"not-confirmed",language);
  assert.equal(text.slice(result.candidates[0].utteranceEvidence.start,result.candidates[0].utteranceEvidence.end),"Hello",language);
 }
});


test("accepts the full-document text budget of two million UTF-16 units",()=>{
 const s=snap("Ana dijo: “Hola”.");
 s.text="x".repeat(1_000_001);
 const signalReport=analyzeNarrativeSignals({requestId:"speaker-budget",snapshot:s});
 const result=proposeNarrativeDialogueSpeakers({snapshot:s,signalReport,entityMentions:[]});
 assert.equal(result.candidates.length,0);
});

test("indexes sentence spans for long complete writings without losing speaker candidates", () => {
  let text = "";
  const mentions = [];
  const sentenceCount = 500;
  for (let index = 0; index < sentenceCount; index += 1) {
    const start = text.length;
    text += "Ana dijo: “Hola”. ";
    mentions.push({
      entityId: "ana",
      entityKind: "character",
      status: "supported",
      evidence: ev(snap(text), start, start + 3)
    });
  }
  const snapshot = snap(text);
  const result = run(snapshot, mentions);
  assert.equal(result.candidateCount, sentenceCount);
  assert.equal(result.ambiguousCount, 0);
  assert.ok(result.candidates.every(candidate =>
    snapshot.text.slice(candidate.speakerMentionEvidence.start, candidate.speakerMentionEvidence.end) === "Ana"
  ));
});

test("rejects overlapping sentence evidence before assigning character mentions", () => {
  const snapshot = snap("Ana dijo: “Hola”. Luis dijo: “Adiós”.");
  const signalReport = analyzeNarrativeSignals({ requestId: "overlap", snapshot });
  const first = signalReport.sentences[0];
  const second = signalReport.sentences[1];
  assert.ok(first && second, "el fixture debe producir al menos dos oraciones");
  const overlapping = {
    ...signalReport,
    sentences: signalReport.sentences.map(sentence => sentence.index === second.index
      ? { ...sentence, evidence: ev(snapshot, first.evidence.start, first.evidence.end) }
      : sentence)
  };
  assert.throws(() => proposeNarrativeDialogueSpeakers({
    snapshot,
    signalReport: overlapping,
    entityMentions: [{ entityId: "ana", entityKind: "character", status: "supported", evidence: ev(snapshot, 0, 3) }]
  }), /solapados/u);
});
