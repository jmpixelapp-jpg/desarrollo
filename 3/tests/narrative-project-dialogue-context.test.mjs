import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeProjectDialogueContext } from "../dist/index.js";

const snapshot={projectId:"dialogue-project",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:"Marta dijo: «Yo volveré»."};
const evidence=(excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const speakerReport={
 projectId:snapshot.projectId,documentId:snapshot.documentId,revision:1,language:"es",
 version:"0.1.0",candidateCount:1,ambiguousCount:0,unmatchedSpeechEventCount:0,
 candidates:[{
  candidateId:"speaker-1",speakerEntityId:"marta",
  speakerMentionEvidence:evidence("Marta"),reportingVerbEvidence:evidence("dijo"),
  utteranceEvidence:evidence("Yo volveré"),sentenceEvidence:evidence(snapshot.text),
  sentenceIndex:0,linearPattern:"character-before-reporting-verb",
  sourceMentionStatus:"supported",status:"candidate",resolutionStatus:"not-confirmed",
  explanation:"candidato sintético",limitations:[]
 }],
 limitations:[]
};
const reference={
 findingId:"pronoun-1",role:"speaker",pronoun:"Yo",pronounEvidence:evidence("Yo"),
 candidates:[{entityId:"marta",entityKind:"character",matchedForm:"Marta",matchType:"canonical-name",
  matchTypeVerification:"upstream-unverified",mentionEvidence:evidence("Marta"),distanceInUtf16:evidence("Yo").start-evidence("Marta").end,
  grammaticalCompatibility:"not-assessed"}],
 candidateStatus:"single-candidate",resolutionStatus:"not-confirmed",reviewStatus:"candidate"
};

test("composes speaker and first-person pronoun context at project level without confirming identity",()=>{
 const report=buildNarrativeProjectDialogueContext({projectId:snapshot.projectId,snapshots:[snapshot],
  documents:[{documentId:snapshot.documentId,references:[reference],speakerReport}]});
 assert.equal(report.counts.documents,1);
 assert.equal(report.counts.speakerCandidates,1);
 assert.equal(report.counts.matchedPronounReferences,1);
 assert.equal(report.counts.agreeingSpeakerReferences,1);
 assert.equal(report.documents[0].items[0].resolutionStatus,"not-confirmed");
 assert.ok(report.limitations.some(item=>item.includes("nunca resolución confirmada")));
});

test("preserves a disagreement between candidate speaker and pronoun antecedent",()=>{
 const other={...reference,candidates:[{...reference.candidates[0],entityId:"lucia"}]};
 const report=buildNarrativeProjectDialogueContext({projectId:snapshot.projectId,snapshots:[snapshot],
  documents:[{documentId:snapshot.documentId,references:[other],speakerReport}]});
 assert.equal(report.counts.disagreeingSpeakerReferences,1);
 assert.equal(report.documents[0].items[0].contextAgreement,"speaker-not-in-antecedent-candidates");
});

test("rejects dialogue evidence from a different project or snapshot",()=>{
 assert.throws(()=>buildNarrativeProjectDialogueContext({projectId:"other",snapshots:[snapshot],
  documents:[{documentId:snapshot.documentId,references:[reference],speakerReport}]}),/snapshot|proyecto|mismo/u);
});
