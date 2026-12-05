import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeCharacterStateChronologyBridge } from "../dist/index.js";
const chronology={version:"0.1.0",projectId:"p",eventIndex:[{eventId:"e1",documentId:"c1",incomingRelationIds:[],outgoingRelationIds:["r1"]},{eventId:"e2",documentId:"c2",incomingRelationIds:["r1"],outgoingRelationIds:[]}],edges:[{relationId:"r1",fromEventId:"e1",toEventId:"e2",fromDocumentId:"c1",toDocumentId:"c2",relation:"before",status:"candidate",scope:"cross-document",evidence:{projectId:"p",documentId:"c1",revision:1,start:0,end:1,excerpt:"x"}}],precedenceCycles:[]};
const facet=(eventId,documentId,kind="knowledge-observation")=>({eventId,documentId,revision:1,documentOrder:documentId==="c1"?1:2,kind,itemIds:["i-"+eventId],sourceCharacterIds:["char"],timelineId:"t",classification:"observed",status:"supported",evidence:{projectId:"p",documentId,revision:1,start:0,end:1,excerpt:"x"}});
const checkpoint=(documentId,fs)=>({documentId,revision:1,documentOrder:documentId==="c1"?1:2,facetsByKind:Object.fromEntries(["knowledge-observation","goal-decision-signal","action-review","character-impact"].map(k=>[k,fs.filter(f=>f.kind===k)])),evidenceLinks:[],facetCount:fs.length,kindsPresent:[...new Set(fs.map(f=>f.kind))],ambiguousFacetCount:0,reviewRequiredFacetCount:0});
const states={version:"0.1.0",projectId:"p",tracks:[{continuityGroupId:"g",timelineId:"t",checkpoints:[checkpoint("c1",[facet("e1","c1")]),checkpoint("c2",[facet("e2","c2")])],crossKindEvidenceLinkCount:0}]};
test("attaches temporal relations to facets by explicit eventId",()=>{const r=buildNarrativeCharacterStateChronologyBridge({chronology,characterStates:states});assert.equal(r.counts.linkedFacets,2);assert.deepEqual(r.tracks[0].links[0].outgoingTemporalRelationIds,["r1"]);assert.deepEqual(r.tracks[0].links[1].incomingTemporalRelationIds,["r1"]);});
test("flags facets whose events participate in precedence cycles",()=>{
 const cycleChronology={
  ...chronology,
  eventIndex:[
   {eventId:"e1",documentId:"c1",incomingRelationIds:["r2"],outgoingRelationIds:["r1"]},
   {eventId:"e2",documentId:"c2",incomingRelationIds:["r1"],outgoingRelationIds:["r2"]}
  ],
  edges:[...chronology.edges,{relationId:"r2",fromEventId:"e2",toEventId:"e1",fromDocumentId:"c2",toDocumentId:"c1",relation:"before",status:"candidate",scope:"cross-document",evidence:{projectId:"p",documentId:"c2",revision:1,start:0,end:1,excerpt:"x"}}],
  precedenceCycles:[{eventIds:["e1","e2","e1"],relationIds:["r1","r2"]}]
 };
 const r=buildNarrativeCharacterStateChronologyBridge({chronology:cycleChronology,characterStates:states});
 assert.equal(r.counts.facetsInPrecedenceCycles,2);
});
test("rejects project mismatch, missing event metadata and wrong document",()=>{assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({chronology,characterStates:{...states,projectId:"x"}}),/different projects/u);assert.deepEqual(buildNarrativeCharacterStateChronologyBridge({chronology,characterStates:{...states,tracks:[{...states.tracks[0],checkpoints:[checkpoint("c1",[facet("missing","c1")])]}]}}).unmatchedEventIds,["missing"]);assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({chronology,characterStates:{...states,tracks:[{...states.tracks[0],checkpoints:[checkpoint("c2",[facet("e1","c2")])]}]}}),/different document/u);});
test("rejects malformed facet evidence and duplicate temporal relation ids",()=>{const bad={...states,tracks:[{...states.tracks[0],checkpoints:[checkpoint("c1",[{...facet("e1","c1"),evidence:{projectId:"p",documentId:"c1",revision:1,start:0,end:2,excerpt:"x"}}])]}]};assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({chronology,characterStates:bad}),/inconsistent/u);assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({chronology:{...chronology,edges:[...chronology.edges,chronology.edges[0]]},characterStates:states}),/Duplicate temporal relationId/u);});


test("rejects cycle metadata that does not describe a closed path through indexed edges",()=>{
 assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({
  chronology:{...chronology,precedenceCycles:[{eventIds:["e1","e2"],relationIds:["r1"]}]},characterStates:states
 }),/Invalid precedence cycle metadata/u);
 assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({
  chronology:{...chronology,precedenceCycles:[{eventIds:["e1","e2","e1"],relationIds:["r1","r1"]}]},characterStates:states
 }),/Invalid precedence cycle metadata/u);
 assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({
  chronology:{...chronology,precedenceCycles:[{eventIds:["e1","e2","e1"],relationIds:["r1","missing"]}]},characterStates:states
 }),/Precedence cycle relation does not match/u);
});

test("rejects chronology indexes whose incoming/outgoing relation IDs disagree with the edge set",()=>{
 const bad={...chronology,eventIndex:[{...chronology.eventIndex[0],outgoingRelationIds:[]},chronology.eventIndex[1]]};
 assert.throws(()=>buildNarrativeCharacterStateChronologyBridge({chronology:bad,characterStates:states}),/relation lists do not match/u);
});
