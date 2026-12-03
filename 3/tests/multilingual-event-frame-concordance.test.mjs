import test from "node:test";
import assert from "node:assert/strict";
import {compareMultilingualEventFrameParticipants} from "../dist/multilingual-event-frame-concordance.js";
const base={projectId:"p",documentId:"d",revision:1};
const snapshot={...base,language:"es",text:"Ana abre puerta",sourceFormat:"txt"};
const ev=(start,end,excerpt)=>({...base,start,end,excerpt});
const event={eventId:"evt1",eventEvidence:ev(0,15,"Ana abre puerta"),entityId:"e1",entityKind:"person",mentionEvidence:ev(0,3,"Ana"),propositionId:"prop1",participantId:"dep-p1",dependencyRelationId:"dep-r1",syntacticFunction:"subject",voice:"active",participantRole:"agent",participantExpressionStatus:"expressed",eventAssociation:"same-sentence-cooccurrence",eventAssociationStatus:"candidate",evidenceJoin:"exact-mention-and-entity",annotationOrigins:["human-authored","synthetic-test"]};
const frameParticipant={participantId:"frame-p1",role:"agent",expressionStatus:"expressed",evidence:ev(0,3,"Ana")};
function input(e=event,f=frameParticipant,opts={}){return {snapshot:{...snapshot},eventParticipants:{version:"0.3.1",...base,links:[{...e,eventEvidence:{...e.eventEvidence},mentionEvidence:{...e.mentionEvidence}}]},propositionFrames:{version:"0.1.0",...base,language:"es",propositions:[{propositionId:"prop1",propositionEvidence:ev(0,15,"Ana abre puerta"),frame:{propositionId:"prop1",documentId:"d",revision:1,language:"es",annotationOrigin:"synthetic-test",predicateEvidence:ev(4,9,"abre "),participants:[{...f,...(f.evidence?{evidence:{...f.evidence}}:{})}]}}],counts:{expressedParticipants:f.expressionStatus==="expressed"?1:0},...opts}};}
test("joins only same proposition and exact participant span",()=>{const r=compareMultilingualEventFrameParticipants(input());assert.equal(r.counts.concordances,1);assert.equal(r.concordances[0].roleLabelComparison,"same-label");});
test("records differing role labels without choosing a winner",()=>{const r=compareMultilingualEventFrameParticipants(input(event,{...frameParticipant,role:"patient"}));assert.equal(r.counts.differentRoleLabels,1);assert.equal(r.concordances[0].dependencyRole,"agent");assert.equal(r.concordances[0].frameRole,"patient");});
test("does not join participant with different span",()=>{const r=compareMultilingualEventFrameParticipants(input(event,{...frameParticipant,evidence:ev(4,9,"abre ")}));assert.equal(r.counts.concordances,0);});
test("does not join participant from another proposition",()=>{const r=compareMultilingualEventFrameParticipants(input({...event,propositionId:"other"}));assert.equal(r.counts.concordances,0);});
test("unexpressed participant without evidence is not matched",()=>{const r=compareMultilingualEventFrameParticipants(input(event,{participantId:"frame-p2",role:"agent",expressionStatus:"not-expressed"}));assert.equal(r.counts.concordances,0);});
test("ambiguous event association remains unmatched as a confirmed frame participant",()=>{const r=compareMultilingualEventFrameParticipants(input({...event,eventAssociationStatus:"ambiguous"}));assert.deepEqual(r.ambiguousEventIds,["evt1"]);assert.equal(r.concordances[0].associationStatus,"ambiguous");assert.deepEqual(r.unmatchedFrameParticipantKeys,[JSON.stringify(["prop1","frame-p1"])]);});
test("rejects mismatched snapshot revisions",()=>{const r=input();r.propositionFrames.revision=2;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects mention outside proposition evidence",()=>{const r=input();r.propositionFrames.propositions[0].propositionEvidence=ev(0,8,"Ana abre");r.propositionFrames.propositions[0].frame.propositionEvidence=ev(0,8,"Ana abre");r.eventParticipants.links[0].mentionEvidence=ev(10,13,"xyz");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("counts synthetic provenance",()=>{const r=compareMultilingualEventFrameParticipants(input());assert.equal(r.counts.syntheticConcordances,1);});
test("keeps unmatched expressed frame participants visible",()=>{const extra={participantId:"frame-p2",role:"patient",expressionStatus:"expressed",evidence:ev(9,15,"puerta")};const r=input();r.propositionFrames.propositions[0].frame.participants.push(extra);r.propositionFrames.counts.expressedParticipants=2;const out=compareMultilingualEventFrameParticipants(r);assert.deepEqual(out.unmatchedFrameParticipantIds,["frame-p2"]);});

test("rejects forged event evidence against original snapshot",()=>{const r=input();r.eventParticipants.links[0].eventEvidence=ev(0,15,"Xna abre puerta");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects forged participant evidence against original snapshot",()=>{const r=input();r.propositionFrames.propositions[0].frame.participants[0].evidence=ev(0,3,"Xna");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("requires original snapshot",()=>{const r=input();delete r.snapshot;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects snapshot revision mismatch",()=>{const r=input();r.snapshot.revision=2;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});

test("rejects forged evidence in an unmatched frame participant",()=>{const r=input();r.propositionFrames.propositions[0].propositionId="unlinked";r.propositionFrames.propositions[0].frame.participants[0].evidence=ev(0,3,"Xna");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects expressed frame participant without evidence even when unmatched",()=>{const r=input();r.propositionFrames.propositions[0].propositionId="unlinked";delete r.propositionFrames.propositions[0].frame.participants[0].evidence;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("allows participant IDs to be reused across propositions and reports scoped unmatched keys",()=>{const r=input();r.propositionFrames.propositions.push({propositionId:"prop2",propositionEvidence:ev(4,9,"abre "),frame:{propositionId:"prop2",documentId:"d",revision:1,language:"es",annotationOrigin:"synthetic-test",predicateEvidence:ev(4,9,"abre "),participants:[{...frameParticipant,evidence:ev(4,9,"abre ")}]}});r.propositionFrames.counts.expressedParticipants=2;const out=compareMultilingualEventFrameParticipants(r);assert.equal(out.counts.concordances,1);assert.equal(out.counts.unmatchedFrameParticipants,1);assert.deepEqual(out.unmatchedFrameParticipantIds,["frame-p1"]);assert.deepEqual(out.unmatchedFrameParticipantKeys,[JSON.stringify(["prop2","frame-p1"])]);});

test("rejects duplicate participant identifiers inside one proposition",()=>{const r=input();r.propositionFrames.propositions[0].frame.participants.push({...frameParticipant,evidence:ev(4,9,"abre ")});r.propositionFrames.counts.expressedParticipants=2;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});

test("rejects forged expressed participant count",()=>{const r=input();r.propositionFrames.counts.expressedParticipants=99;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects proposition frame identity mismatch",()=>{const r=input();r.propositionFrames.propositions[0].frame.propositionId="other";assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects frame language mismatch with snapshot",()=>{const r=input();r.propositionFrames.propositions[0].frame.language="en";assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects participant evidence outside proposition even when span matches snapshot",()=>{const r=input();r.propositionFrames.propositions[0].propositionEvidence=ev(4,9,"abre ");r.propositionFrames.propositions[0].frame.propositionEvidence=ev(4,9,"abre ");r.propositionFrames.propositions[0].frame.predicateEvidence=ev(4,9,"abre ");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});

test("counts synthetic frame provenance even when dependency provenance is human",()=>{const r=input({...event,annotationOrigins:["human-authored"]},{...frameParticipant});const out=compareMultilingualEventFrameParticipants(r);assert.deepEqual(out.concordances[0].annotationOrigins,["human-authored","synthetic-test"]);assert.equal(out.counts.syntheticConcordances,1);assert.equal(out.counts.humanAuthoredConcordances,0);});
test("counts synthetic dependency provenance even when frame provenance is human",()=>{const r=input({...event,annotationOrigins:["synthetic-test"]},{...frameParticipant});r.propositionFrames.propositions[0].frame.annotationOrigin="human-authored";const out=compareMultilingualEventFrameParticipants(r);assert.deepEqual(out.concordances[0].annotationOrigins,["synthetic-test","human-authored"]);assert.equal(out.counts.syntheticConcordances,1);assert.equal(out.counts.humanAuthoredConcordances,0);});
test("counts a concordance as human-authored only when both sources are human",()=>{const r=input({...event,annotationOrigins:["human-authored"]},{...frameParticipant});r.propositionFrames.propositions[0].frame.annotationOrigin="human-authored";const out=compareMultilingualEventFrameParticipants(r);assert.equal(out.counts.syntheticConcordances,0);assert.equal(out.counts.humanAuthoredConcordances,1);});
test("one frame participant can concord with distinct events in the same proposition",()=>{const r=input();const second={...event,eventId:"evt2",eventEvidence:ev(0,15,"Ana abre puerta")};r.eventParticipants.links.push(second);const out=compareMultilingualEventFrameParticipants(r);assert.equal(out.counts.concordances,2);assert.deepEqual(out.concordances.map(x=>x.eventId),["evt1","evt2"]);assert.equal(out.counts.unmatchedFrameParticipants,0);});
test("duplicate participant link for the same event is not counted twice",()=>{const r=input();r.eventParticipants.links.push({...event});const out=compareMultilingualEventFrameParticipants(r);assert.equal(out.counts.concordances,1);assert.deepEqual(out.unmatchedEventParticipantIndexes,[1]);assert.deepEqual(out.ambiguousEventIds,["evt1"]);});


test("canonicalizes concordance and provenance order under input permutations",()=>{
 const r=input();
 const second={...event,eventId:"evt-a"};
 r.eventParticipants.links=[{...event,eventId:"evt-z"},{...second}];
 const forward=compareMultilingualEventFrameParticipants(r);
 r.eventParticipants.links.reverse();
 const reverse=compareMultilingualEventFrameParticipants(r);
 assert.deepEqual(reverse.concordances,forward.concordances);
 assert.deepEqual(forward.concordances.map(x=>x.eventId),["evt-a","evt-z"]);
 assert.deepEqual(forward.concordances[0].annotationOrigins,["human-authored","synthetic-test"]);
});

test("rejects concordance evidence that splits a supplementary Unicode character",()=>{
 const r=input();r.snapshot.text="😀"+r.snapshot.text;
 r.eventParticipants.links[0].eventEvidence={...ev(0,17,"😀Ana abre puerta")};
 r.eventParticipants.links[0].mentionEvidence={...ev(1,4,"Ana")};
 r.propositionFrames.propositions[0].propositionEvidence=ev(2,17,"Ana abre puerta");
 r.propositionFrames.propositions[0].frame.predicateEvidence=ev(6,11,"abre ");
 r.propositionFrames.propositions[0].frame.participants[0].evidence=ev(2,5,"Ana");
 assert.throws(()=>compareMultilingualEventFrameParticipants(r),/Participante de evento con evidencia inválida/u);
});
test("rejects event-frame concordance snapshots and inventories beyond limits",()=>{
 const r=input();r.snapshot.text="x".repeat(2_000_001);
 assert.throws(()=>compareMultilingualEventFrameParticipants(r),/informes compatibles/u);
 const s=input();s.eventParticipants.links=new Array(100_001).fill(event);
 assert.throws(()=>compareMultilingualEventFrameParticipants(s),/informes compatibles/u);
});

test("caps aggregate frame participants across propositions",()=>{
 const r=input();const base=r.propositionFrames.propositions[0];
 r.propositionFrames.propositions=Array.from({length:2},(_,i)=>({...base,propositionId:"prop"+i,frame:{...base.frame,propositionId:"prop"+i,participants:new Array(50_001).fill(null).map((_,j)=>({participantId:"p"+i+"-"+j,role:"agent",expressionStatus:"not-expressed"}))}}));
 r.propositionFrames.counts.expressedParticipants=0;
 assert.throws(()=>compareMultilingualEventFrameParticipants(r),/agregado de participantes/u);
});

test("keeps exact-span duplicate frame participants ambiguous instead of selecting one",()=>{
 const r=input();r.propositionFrames.propositions[0].frame.participants.push({...frameParticipant,participantId:"frame-p-duplicate"});r.propositionFrames.counts.expressedParticipants=2;
 const out=compareMultilingualEventFrameParticipants(r);
 assert.equal(out.counts.concordances,0);
 assert.deepEqual(out.unmatchedFrameParticipantIds,["frame-p1","frame-p-duplicate"]);
 assert.deepEqual(out.ambiguousEventIds,["evt1"]);
});
