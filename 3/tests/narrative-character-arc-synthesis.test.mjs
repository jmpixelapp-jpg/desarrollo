import test from "node:test";
import assert from "node:assert/strict";
import { synthesizeNarrativeCharacterArcs } from "../dist/index.js";

const snapshot={projectId:"arc-project",documentId:"chapter-1",revision:1,language:"es",text:"Ana decidió abrir la puerta. Después cambió de opinión."};
const evidence=(excerpt,start)=>({projectId:"arc-project",documentId:"chapter-1",revision:1,start,end:start+excerpt.length,excerpt});
const work={version:"0.1.0",projectId:"arc-project",events:[
 {eventId:"decision-event",evidence:evidence("Ana decidió abrir la puerta.",0),cooccurringEntityIds:["ana"]},
 {eventId:"change-event",evidence:evidence("cambió de opinión.",37),cooccurringEntityIds:["ana"]}
]};
const annotations=[
 {annotationId:"decision",characterId:"ana",kind:"decision",eventId:"decision-event",chronologyOrder:1,timelineId:"main",status:"supported",evidence:evidence("decidió abrir",4),relatedAnnotationIds:["change"]},
 {annotationId:"change",characterId:"ana",kind:"state-change",eventId:"change-event",chronologyOrder:2,timelineId:"main",status:"supported",evidence:evidence("cambió de opinión.",37),relatedAnnotationIds:["decision"]},
 {annotationId:"effect",characterId:"ana",kind:"consequence",eventId:"change-event",chronologyOrder:3,timelineId:"main",status:"ambiguous",evidence:evidence("cambió de opinión.",37),relatedAnnotationIds:["missing"]}
];

test("synthesizes a character arc from explicit, evidence-anchored annotations",()=>{
 const report=synthesizeNarrativeCharacterArcs({work,snapshots:[snapshot],annotations});
 assert.equal(report.dossiers.length,1);
 assert.deepEqual(report.dossiers[0].entries.map(x=>x.annotationId),["decision","change","effect"]);
 assert.equal(report.counts.decisions,1);
 assert.equal(report.counts.stateChanges,1);
 assert.equal(report.counts.consequences,1);
 assert.equal(report.dossiers[0].entries[0].relationStatus,"linked");
 assert.equal(report.dossiers[0].entries[2].relationStatus,"ambiguous");
 assert.equal(report.counts.unresolvedRelations,1);
});

test("rejects evidence that does not exactly match the snapshot",()=>{
 const invalid=[{...annotations[0],evidence:{...annotations[0].evidence,excerpt:"decide"}}];
 assert.throws(()=>synthesizeNarrativeCharacterArcs({work,snapshots:[snapshot],annotations:invalid}),/evidencia/u);
});

test("rejects references to missing events",()=>{
 const invalid=[{...annotations[0],eventId:"missing"}];
 assert.throws(()=>synthesizeNarrativeCharacterArcs({work,snapshots:[snapshot],annotations:invalid}),/acontecimiento/u);
});

test("rejects arc evidence outside its linked event even when the snapshot span is exact",()=>{
 const invalid=[{...annotations[0],evidence:evidence("opinión.",47)}];
 assert.throws(()=>synthesizeNarrativeCharacterArcs({work,snapshots:[snapshot],annotations:invalid}),/contenida en la evidencia/u);
});

test("rejects a character that is not linked to the annotated event",()=>{
 const unrelatedWork={...work,events:work.events.map(event=>event.eventId==="decision-event"
  ? {...event,cooccurringEntityIds:["guard"]} : event)};
 assert.throws(()=>synthesizeNarrativeCharacterArcs({work:unrelatedWork,snapshots:[snapshot],annotations:[annotations[0]]}),/no está vinculado/u);
});

test("uses explicit editorial document order and never compares chronology clocks across chapters",()=>{
 const chapter1={projectId:"arc-project",documentId:"chapter-0",revision:1,language:"es",text:"Ana recordó la promesa."};
 const chapter2={projectId:"arc-project",documentId:"chapter-2",revision:1,language:"es",text:"Ana tomó una decisión."};
 const ev=(documentId,excerpt,start)=>({projectId:"arc-project",documentId,revision:1,start,end:start+excerpt.length,excerpt});
 const multiWork={version:"0.1.0",projectId:"arc-project",events:[
  {eventId:"chapter-1-event",evidence:ev("chapter-0","Ana recordó la promesa.",0),cooccurringEntityIds:["ana"]},
  {eventId:"chapter-2-event",evidence:ev("chapter-2","Ana tomó una decisión.",0),cooccurringEntityIds:["ana"]}
 ]};
 const multiAnnotations=[
  {annotationId:"later-chapter",characterId:"ana",kind:"decision",eventId:"chapter-2-event",chronologyOrder:1,documentOrder:2,timelineId:"main",status:"supported",evidence:ev("chapter-2","tomó una decisión",4)},
  {annotationId:"earlier-chapter",characterId:"ana",kind:"state-change",eventId:"chapter-1-event",chronologyOrder:99,documentOrder:1,timelineId:"main",status:"supported",evidence:ev("chapter-0","recordó la promesa.",4)}
 ];
 const report=synthesizeNarrativeCharacterArcs({work:multiWork,snapshots:[chapter1,chapter2],annotations:multiAnnotations});
 assert.deepEqual(report.dossiers[0].entries.map(x=>x.annotationId),["earlier-chapter","later-chapter"]);
 assert.equal(report.counts.chronologyConflicts,0);
});

test("does not report chronology conflicts for equal local orders in different documents",()=>{
 const chapter1={projectId:"arc-project",documentId:"chapter-0",revision:1,language:"es",text:"Ana recordó la promesa."};
 const chapter2={projectId:"arc-project",documentId:"chapter-2",revision:1,language:"es",text:"Ana tomó una decisión."};
 const ev=(documentId,excerpt,start)=>({projectId:"arc-project",documentId,revision:1,start,end:start+excerpt.length,excerpt});
 const multiWork={version:"0.1.0",projectId:"arc-project",events:[
  {eventId:"chapter-1-event",evidence:ev("chapter-0","Ana recordó la promesa.",0),cooccurringEntityIds:["ana"]},
  {eventId:"chapter-2-event",evidence:ev("chapter-2","Ana tomó una decisión.",0),cooccurringEntityIds:["ana"]}
 ]};
 const annotations=[
  {annotationId:"one",characterId:"ana",kind:"decision",eventId:"chapter-1-event",chronologyOrder:1,timelineId:"main",status:"supported",evidence:ev("chapter-0","recordó la promesa.",4)},
  {annotationId:"two",characterId:"ana",kind:"decision",eventId:"chapter-2-event",chronologyOrder:1,timelineId:"main",status:"supported",evidence:ev("chapter-2","tomó una decisión",4)}
 ];
 const report=synthesizeNarrativeCharacterArcs({work:multiWork,snapshots:[chapter1,chapter2],annotations});
 assert.equal(report.counts.chronologyConflicts,0);
});
