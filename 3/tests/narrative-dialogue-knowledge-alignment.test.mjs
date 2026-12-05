import test from "node:test";
import assert from "node:assert/strict";
import { alignNarrativeDialogueWithKnowledge } from "../dist/index.js";

const snapshot={projectId:"dialogue-knowledge-project",documentId:"chapter-1",revision:4,language:"es",sourceFormat:"txt",text:"Ana reveló la clave. Bruno comprendió la pista."};
const evidence=(excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const dialogue={utteranceId:"reveal-1",speakerId:"ana",recipientId:"bruno",timelineId:"main",chronologyOrder:10,status:"supported",eventKind:"disclosure",informationId:"clave-secreta",evidence:evidence("Ana reveló la clave.")};
const acquired={eventId:"knowledge-1",characterId:"bruno",knowledgeId:"clave-secreta",timelineId:"main",chronologyOrder:20,status:"supported",eventKind:"acquired",epistemicKind:"fact",sourceId:"ana",evidence:evidence("Bruno comprendió la pista.")};

test("aligns explicit disclosure and later acquisition without asserting causality",()=>{
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[acquired]});
 assert.equal(report.counts.compatibleTemporalAlignments,1);
 assert.equal(report.findings[0].status,"compatible-acquisition-after-utterance");
 assert.match(report.findings[0].explanation,/no demuestra causalidad/u);
});

test("flags prior acquisition, timeline mismatch and source mismatch",()=>{
 const prior=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,chronologyOrder:5}]});
 assert.equal(prior.findings[0].status,"acquisition-before-utterance");
 const timeline=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,timelineId:"alternate"}]});
 assert.equal(timeline.findings[0].status,"timeline-mismatch");
 const timelineAndSource=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,timelineId:"alternate",sourceId:"carla"}]});
 assert.equal(timelineAndSource.findings[0].status,"timeline-mismatch");
 assert.equal(timelineAndSource.counts.timelineMismatches,1);
 assert.equal(timelineAndSource.counts.sourceMismatches,1,"source conflict is counted independently of timeline conflict");
 assert.deepEqual(timelineAndSource.findings[0].sourceMismatchEventIds,["knowledge-1"]);
 const source=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,sourceId:"carla"}]});
 assert.equal(source.findings[0].status,"source-mismatch");
});

test("keeps missing and multiple acquisition candidates unresolved",()=>{
 const missing=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[]});
 assert.equal(missing.findings[0].status,"no-matching-acquisition");
 const multiple=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[acquired,{...acquired,eventId:"knowledge-2",chronologyOrder:30}]});
 assert.equal(multiple.findings[0].status,"multiple-acquisition-candidates");
});

test("preserves source conflicts independently from the primary chronology finding",()=>{
 const priorFromOtherSpeaker=alignNarrativeDialogueWithKnowledge({
  projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],
  knowledgeEvents:[{...acquired,chronologyOrder:5,sourceId:"carla"}]
 });
 assert.equal(priorFromOtherSpeaker.findings[0].status,"acquisition-before-utterance");
 assert.deepEqual(priorFromOtherSpeaker.findings[0].sourceMismatchEventIds,["knowledge-1"]);
 assert.equal(priorFromOtherSpeaker.counts.sourceMismatches,1);

 const mixedCandidates=alignNarrativeDialogueWithKnowledge({
  projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],
  knowledgeEvents:[acquired,{...acquired,eventId:"knowledge-2",chronologyOrder:30,sourceId:"carla"}]
 });
 assert.equal(mixedCandidates.findings[0].status,"multiple-acquisition-candidates");
 assert.deepEqual(mixedCandidates.findings[0].sourceMismatchEventIds,["knowledge-2"]);
 assert.equal(mixedCandidates.counts.sourceMismatches,1);
});

test("rejects evidence not matching the exact snapshot",()=>{
 assert.throws(()=>alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[{...dialogue,evidence:{...dialogue.evidence,revision:3}}],knowledgeEvents:[acquired]}),/snapshot exacto/u);
});


test("reports eligible answer/disclosure turns that lack an explicit information ID",()=>{
 const unlinked={...dialogue,utteranceId:"reveal-unlinked",informationId:undefined};
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue,unlinked],knowledgeEvents:[acquired]});
 assert.equal(report.counts.eligibleUtterances,2);
 assert.equal(report.counts.candidateUtterances,1);
 assert.equal(report.counts.unlinkedUtterances,1);
 assert.deepEqual(report.unlinkedUtteranceIds,["reveal-unlinked"]);
});


test("isolates matching timeline acquisitions from same-information events in alternate timelines",()=>{
 const alternate={...acquired,eventId:"knowledge-alternate",timelineId:"alternate",chronologyOrder:1,status:"ambiguous"};
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[alternate,acquired]});
 assert.equal(report.findings[0].status,"compatible-acquisition-after-utterance");
 assert.deepEqual(report.findings[0].acquisitionEventIds,["knowledge-1"]);
});

test("separates epistemic ambiguity from timeline and source conflicts in report counts",()=>{
 const ambiguous=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[{...dialogue,status:"ambiguous"}],knowledgeEvents:[acquired]});
 assert.equal(ambiguous.counts.ambiguousEvidence,1);
 assert.equal(ambiguous.counts.timelineMismatches,0);
 assert.equal(ambiguous.counts.sourceMismatches,0);
 assert.equal(ambiguous.counts.ambiguousEvidence,1);
 assert.equal(ambiguous.counts.ambiguous,1);
 const mixed=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[{...dialogue,status:"ambiguous"}],knowledgeEvents:[{...acquired,sourceId:"carla"}]});
 assert.equal(mixed.findings[0].status,"ambiguous-evidence");
 assert.equal(mixed.counts.ambiguousEvidence,1);
 assert.equal(mixed.counts.sourceMismatches,1,"source conflict remains visible even when evidence is ambiguous");
 const timeline=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,timelineId:"alternate"}]});
 assert.equal(timeline.counts.timelineMismatches,1);
 assert.equal(timeline.counts.ambiguousEvidence,0);
 assert.equal(timeline.counts.ambiguous,1,"legacy aggregate includes timeline conflicts");
 const source=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,sourceId:"carla"}]});
 assert.equal(source.counts.sourceMismatches,1);
 assert.equal(source.counts.ambiguousEvidence,0);
 assert.equal(source.counts.ambiguous,1,"legacy aggregate includes source conflicts");
});

test("orders dialogue findings and same-position acquisition candidates ordinally",()=>{
 const snapshots=["ä","a","Z"].map(documentId=>({...snapshot,documentId}));
 const dialogueEvents=snapshots.map(s=>({...dialogue,utteranceId:"utterance-"+s.documentId,evidence:{...evidence("Ana reveló la clave."),documentId:s.documentId}})).reverse();
 const acquisitions=["ä","a","Z"].map((documentId)=>({...acquired,eventId:documentId,chronologyOrder:20,evidence:{...evidence("Bruno comprendió la pista."),documentId}}));
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots,dialogueEvents,knowledgeEvents:acquisitions});
 assert.deepEqual(report.findings.map(x=>x.utteranceEvidence.documentId),["Z","a","ä"]);
 assert.deepEqual(report.findings[0].acquisitionEventIds,["Z","a","ä"]);
});

test("indexes acquisitions by recipient and information across many independent turns",()=>{
 const snapshots=[snapshot];
 const dialogueEvents=Array.from({length:400},(_,index)=>({
  ...dialogue,utteranceId:"utterance-"+index,informationId:"info-"+index,
  chronologyOrder:index*2,evidence:evidence("Ana reveló la clave.")
 }));
 const knowledgeEvents=Array.from({length:400},(_,index)=>({
  ...acquired,eventId:"knowledge-"+index,knowledgeId:"info-"+index,
  chronologyOrder:index*2+1
 }));
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots,dialogueEvents,knowledgeEvents});
 assert.equal(report.findings.length,400);
 assert.equal(report.counts.compatibleTemporalAlignments,400);
 assert.deepEqual(report.findings.slice(0,3).map(x=>x.acquisitionEventIds[0]),["knowledge-0","knowledge-1","knowledge-10"]);
});
