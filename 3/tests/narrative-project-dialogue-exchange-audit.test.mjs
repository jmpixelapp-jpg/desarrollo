import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeProjectDialogueExchanges } from "../dist/index.js";

const snapshots=[
 {projectId:"exchange-project",documentId:"chapter-1",revision:1,language:"es",sourceFormat:"txt",text:"Marta preguntó: «¿Dónde está la llave?»"},
 {projectId:"exchange-project",documentId:"chapter-2",revision:3,language:"es",sourceFormat:"txt",text:"Lucía respondió: «Está en el cajón»."}
];
const evidence=(snapshot,excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const question={utteranceId:"q-1",speakerId:"marta",recipientId:"lucia",timelineId:"main",chronologyOrder:10,status:"supported",eventKind:"question",evidence:evidence(snapshots[0],"«¿Dónde está la llave?»")};
const answer={utteranceId:"a-1",speakerId:"lucia",recipientId:"marta",timelineId:"main",chronologyOrder:20,status:"supported",eventKind:"answer",linkedQuestionId:"q-1",evidence:evidence(snapshots[1],"«Está en el cajón»")};

test("validates explicit question-answer links across chapters",()=>{
 const report=auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[question,answer]});
 assert.equal(report.counts.answers,1);
 assert.equal(report.counts.linkedAcrossDocuments,1);
 assert.equal(report.counts.validLinks,1);
 assert.equal(report.findings[0].status,"linked-question-valid");
 assert.equal(report.findings[0].questionDocumentId,"chapter-1");
});

test("preserves a cross-document order problem",()=>{
 const report=auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[question,{...answer,chronologyOrder:5}]});
 assert.equal(report.findings[0].status,"answer-precedes-question");
});

test("does not validate ambiguous endpoints or infer missing questions",()=>{
 const ambiguous=auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[question,{...answer,status:"ambiguous"}]});
 assert.equal(ambiguous.findings[0].status,"linked-question-ambiguous");
 const missing=auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[{...answer,linkedQuestionId:"not-in-batch"}]});
 assert.equal(missing.findings[0].status,"linked-question-not-found");
});

test("rejects malformed question IDs and links attached to non-answer turns",()=>{
 assert.throws(()=>auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[question,{...answer,linkedQuestionId:" q-1 "}]}),/linkedQuestionId debe ser/u);
 assert.throws(()=>auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[{...question,linkedQuestionId:"q-1"},answer]}),/solo se admite/u);
 assert.throws(()=>auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[{...answer,linkedQuestionId:"x".repeat(257)}]}),/linkedQuestionId debe ser/u);
});

test("flags participant mismatch and rejects evidence from an unregistered snapshot",()=>{
 const mismatch=auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[question,{...answer,speakerId:"marta",recipientId:"lucia"}]});
 assert.equal(mismatch.findings[0].status,"participants-mismatch");
 assert.throws(()=>auditNarrativeProjectDialogueExchanges({projectId:"exchange-project",snapshots,events:[{...answer,evidence:{...answer.evidence,revision:99}}]}),/snapshot exacto/u);
});
