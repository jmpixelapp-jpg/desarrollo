import test from "node:test";
import assert from "node:assert/strict";
import { bridgeNarrativeEventsToDialogue } from "../dist/index.js";

const snapshot={projectId:"dialogue-event-project",documentId:"chapter-1",revision:2,language:"es",sourceFormat:"txt",text:"Marta preguntó: «¿Volverás?» Luego salió."};
const evidence=(excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const eventEvidence=evidence("Marta preguntó: «¿Volverás?»");
const turnEvidence=evidence("«¿Volverás?»");
const work={version:"0.1.0",projectId:snapshot.projectId,documents:[],events:[
 {eventId:"event-dialogue",evidence:eventEvidence},
 {eventId:"event-whole-scene",evidence:evidence(snapshot.text)}
],temporalEdges:[],causalEdges:[],characterImpacts:[],characters:[],counts:{documents:1,events:2,temporalEdges:0,causalEdges:0,correlationEdges:0,characterImpacts:0,characters:0},limitations:[]};
const turn={utteranceId:"utterance-1",speakerId:"marta",recipientId:"lucia",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"question",evidence:turnEvidence};

test("locates a dialogue turn in containing event evidence and preserves ambiguity",()=>{
 const report=bridgeNarrativeEventsToDialogue({work,snapshots:[snapshot],dialogueEvents:[turn]});
 assert.equal(report.counts.utterances,1);
 assert.equal(report.counts.ambiguousLocations,1);
 assert.deepEqual(report.matches[0].eventCandidateIds,["event-dialogue","event-whole-scene"]);
 assert.equal(report.matches[0].resolutionStatus,"not-confirmed");
});

test("reports a unique containing event when only one event span contains the utterance",()=>{
 const single={...work,events:[work.events[0]]};
 const report=bridgeNarrativeEventsToDialogue({work:single,snapshots:[snapshot],dialogueEvents:[turn]});
 assert.equal(report.counts.uniquelyLocated,1);
 assert.equal(report.matches[0].eventCandidateIds[0],"event-dialogue");
});

test("does not attach a turn to an event in another revision or document",()=>{
 const other={...turn,evidence:{...turnEvidence,documentId:"chapter-2"}};
 assert.throws(()=>bridgeNarrativeEventsToDialogue({work,snapshots:[snapshot],dialogueEvents:[other]}),/snapshot|exacto/u);
});

test("indexes event spans by document revision across large multi-document dialogue histories", () => {
 const documentCount=1200;
 const snapshots=[];
 const events=[];
 const dialogueEvents=[];
 for(let index=0;index<documentCount;index++){
  const documentId="chapter-"+index;
  const text="Marta: ¿Volverás? "+index;
  const snapshot={projectId:"dialogue-event-project",documentId,revision:1,language:"es",sourceFormat:"txt",text};
  snapshots.push(snapshot);
  const excerpt="Marta: ¿Volverás?";
  const start=text.indexOf(excerpt);
  const evidence={projectId:snapshot.projectId,documentId,revision:1,start,end:start+excerpt.length,excerpt};
  events.push({eventId:"event-"+index,evidence});
  const utteranceExcerpt="¿Volverás?";
  const utteranceStart=text.indexOf(utteranceExcerpt);
  dialogueEvents.push({utteranceId:"utterance-"+index,speakerId:"marta",recipientId:"lucia",timelineId:"main",status:"supported",eventKind:"question",evidence:{projectId:snapshot.projectId,documentId,revision:1,start:utteranceStart,end:utteranceStart+utteranceExcerpt.length,excerpt:utteranceExcerpt}});
 }
 const largeWork={...work,events};
 const report=bridgeNarrativeEventsToDialogue({work:largeWork,snapshots,dialogueEvents});
 assert.equal(report.counts.utterances,documentCount);
 assert.equal(report.counts.uniquelyLocated,documentCount);
 assert.equal(report.counts.unmatched,0);
 assert.equal(report.matches[0].eventCandidateIds[0],"event-0");
 assert.equal(report.matches.find(match=>match.utteranceId==="utterance-1199").eventCandidateIds[0],"event-1199");
});
