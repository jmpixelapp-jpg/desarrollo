import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals } from "../dist/narrative-signal-analysis.js";
import { proposeNarrativeDialogueSpeakers } from "../dist/narrative-dialogue-speaker-candidates.js";
import { compareDialogueSpeakerWithPronounCandidates } from "../dist/narrative-dialogue-reference-context.js";

const snap = (text, revision=1) => ({projectId:"p",documentId:"d",revision,language:"es",text,sourceFormat:"txt"});
const ev = (s,start,end) => ({projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)});
const speakerReport = s => {
  const signals = analyzeNarrativeSignals({requestId:"speaker",snapshot:s});
  return proposeNarrativeDialogueSpeakers({snapshot:s,signalReport:signals,entityMentions:[
    {entityId:"ana",entityKind:"character",status:"supported",evidence:ev(s,0,3)}
  ]});
};
const reference = (s,entityId="ana") => ({
  findingId:"pronoun-1",role:"speaker",pronoun:"Yo",pronounEvidence:ev(s,11,13),
  candidates:[{entityId,entityKind:"character",matchedForm:"Ana",matchType:"canonical-name",
    matchTypeVerification:"upstream-unverified",mentionEvidence:ev(s,0,3),distanceInUtf16:8,
    grammaticalCompatibility:"not-assessed"}],
  candidateStatus:"single-candidate",resolutionStatus:"not-confirmed",reviewStatus:"candidate"
});

test("corroborates a speaker candidate with a first-person pronoun antecedent candidate inside the quote",()=>{
 const s=snap("Ana dijo: “Yo volveré”.");
 const result=compareDialogueSpeakerWithPronounCandidates({snapshot:s,references:[reference(s)],speakerReport:speakerReport(s)});
 assert.equal(result.matchedReferenceCount,1);
 assert.equal(result.agreeingContextCount,1);
 assert.equal(result.items[0].contextAgreement,"speaker-in-antecedent-candidates");
 assert.equal(result.items[0].resolutionStatus,"not-confirmed");
});

test("preserves disagreement when the proposed speaker is absent from pronoun antecedent candidates",()=>{
 const s=snap("Ana dijo: “Yo volveré”.");
 const result=compareDialogueSpeakerWithPronounCandidates({snapshot:s,references:[reference(s,"luis")],speakerReport:speakerReport(s)});
 assert.equal(result.disagreeingContextCount,1);
 assert.equal(result.items[0].sourceStatus,"candidate");
});

test("does not compare addressee references against speaker candidates",()=>{
 const s=snap("Ana dijo: “Yo volveré”.");
 const ref={...reference(s),role:"addressee"};
 const result=compareDialogueSpeakerWithPronounCandidates({snapshot:s,references:[ref],speakerReport:speakerReport(s)});
 assert.equal(result.items.length,0);
 assert.equal(result.unmatchedReferenceCount,0);
});

test("rejects a speaker report from a different revision",()=>{
 const s=snap("Ana dijo: “Yo volveré”.");
 const report=speakerReport(s);
 assert.throws(()=>compareDialogueSpeakerWithPronounCandidates({
  snapshot:{...s,revision:2},references:[reference(s)],speakerReport:report
 }),/mismo snapshot/u);
});

test("keeps a pronoun outside the quoted utterance unmatched",()=>{
 const s=snap("Ana dijo: “Yo volveré”.");
 const ref={...reference(s),pronounEvidence:ev(s,0,3)};
 const result=compareDialogueSpeakerWithPronounCandidates({snapshot:s,references:[ref],speakerReport:speakerReport(s)});
 assert.equal(result.matchedReferenceCount,0);
 assert.equal(result.unmatchedReferenceCount,1);
});
