import test from "node:test";
import assert from "node:assert/strict";
import { bridgeNarrativePronounsToDialogue } from "../dist/index.js";

const text="Ella habló.";
const snapshot={projectId:"dialogue",documentId:"scene-1",revision:1,language:"es",sourceFormat:"txt",text};
const evidence={projectId:"dialogue",documentId:"scene-1",revision:1,start:0,end:text.length,excerpt:text};
const reference={findingId:"pronoun-1",role:"speaker",pronoun:"Ella",
 pronounEvidence:{...evidence,end:4,excerpt:"Ella"},
 candidates:[{entityId:"ana",entityKind:"character"}],
 candidateStatus:"single-candidate",resolutionStatus:"not-confirmed"};

test("matches a pronoun span to its annotated speaker without confirming coreference",()=>{
 const result=bridgeNarrativePronounsToDialogue({snapshot,references:[reference],dialogueEvents:[
  {utteranceId:"turn-1",speakerId:"ana",recipientId:"luis",status:"supported",evidence}
 ]});
 assert.equal(result.matches[0].status,"candidate");
 assert.equal(result.matches[0].participantId,"ana");
 assert.equal(result.matches[0].resolutionStatus,"not-confirmed");
});

test("keeps a pronoun ambiguous when multiple utterances contain its span",()=>{
 const result=bridgeNarrativePronounsToDialogue({snapshot,references:[reference],dialogueEvents:[
  {utteranceId:"turn-1",speakerId:"ana",recipientId:"luis",status:"supported",evidence},
  {utteranceId:"turn-2",speakerId:"mara",recipientId:"luis",status:"supported",evidence}
 ]});
 assert.equal(result.matches[0].status,"ambiguous");
 assert.equal(result.matches[0].participantId,undefined);
 assert.equal(result.ambiguousUtteranceReferenceCount,1);
});

test("rejects dialogue turns that assign the same character as speaker and addressee",()=>{
 assert.throws(()=>bridgeNarrativePronounsToDialogue({snapshot,references:[reference],dialogueEvents:[
  {utteranceId:"self-turn",speakerId:"ana",recipientId:"ana",status:"supported",evidence}
 ]}),/participantes inválidos/u);
});

test("rejects dialogue evidence that splits a Unicode surrogate pair",()=>{
 const unicodeText="😀Ella habló.";
 const unicodeSnapshot={...snapshot,text:unicodeText};
 const invalidEvidence={...evidence,start:1,end:3,excerpt:unicodeText.slice(1,3)};
 assert.throws(()=>bridgeNarrativePronounsToDialogue({
  snapshot:unicodeSnapshot,references:[],
  dialogueEvents:[{utteranceId:"split-turn",speakerId:"ana",recipientId:"luis",status:"supported",evidence:invalidEvidence}]
 }),/snapshot/u);
});

test("rejects oversized snapshots before building the utterance interval index",()=>{
 const oversized={...snapshot,text:"x".repeat(2_000_001)};
 assert.throws(()=>bridgeNarrativePronounsToDialogue({
  snapshot:oversized,references:[],dialogueEvents:[]
 }),/límites/u);
});
