import test from "node:test";
import assert from "node:assert/strict";
import {compareMultilingualEventFrameParticipants} from "../src/multilingual-event-frame-concordance.js";
const base={projectId:"p",documentId:"d",revision:1};
const snapshot={...base,language:"es",text:"Ana abre puerta",sourceFormat:"txt"};
const ev=(start,end,excerpt)=>({...base,start,end,excerpt});
const event={eventId:"evt1",eventEvidence:ev(0,15,"Ana abre puerta"),entityId:"e1",entityKind:"person",mentionEvidence:ev(0,3,"Ana"),propositionId:"prop1",participantId:"dep-p1",dependencyRelationId:"dep-r1",syntacticFunction:"subject",voice:"active",participantRole:"agent",participantExpressionStatus:"expressed",eventAssociation:"same-sentence-cooccurrence",eventAssociationStatus:"candidate",evidenceJoin:"exact-mention-and-entity",annotationOrigins:["synthetic-test"]};
const frameParticipant={participantId:"frame-p1",role:"agent",expressionStatus:"expressed",evidence:ev(0,3,"Ana")};
function input(e=event,f=frameParticipant,opts={}){return {snapshot:{...snapshot},eventParticipants:{version:"0.2.0",...base,links:[e]},propositionFrames:{version:"0.1.0",...base,language:"es",propositions:[{propositionId:"prop1",propositionEvidence:ev(0,15,"Ana abre puerta"),frame:{participants:[f]}}],counts:{expressedParticipants:1},...opts}};}
test("joins only same proposition and exact participant span",()=>{const r=compareMultilingualEventFrameParticipants(input());assert.equal(r.counts.concordances,1);assert.equal(r.concordances[0].roleLabelComparison,"same-label");});
test("records differing role labels without choosing a winner",()=>{const r=compareMultilingualEventFrameParticipants(input(event,{...frameParticipant,role:"patient"}));assert.equal(r.counts.differentRoleLabels,1);assert.equal(r.concordances[0].dependencyRole,"agent");assert.equal(r.concordances[0].frameRole,"patient");});
test("does not join participant with different span",()=>{const r=compareMultilingualEventFrameParticipants(input(event,{...frameParticipant,evidence:ev(4,9,"abre ")}));assert.equal(r.counts.concordances,0);});
test("does not join participant from another proposition",()=>{const r=compareMultilingualEventFrameParticipants(input({...event,propositionId:"other"}));assert.equal(r.counts.concordances,0);});
test("unexpressed participant without evidence is not matched",()=>{const r=compareMultilingualEventFrameParticipants(input(event,{participantId:"frame-p2",role:"agent",expressionStatus:"not-expressed"}));assert.equal(r.counts.concordances,0);});
test("ambiguous event association remains ambiguous",()=>{const r=compareMultilingualEventFrameParticipants(input({...event,eventAssociationStatus:"ambiguous"}));assert.deepEqual(r.ambiguousEventIds,["evt1"]);assert.equal(r.concordances[0].associationStatus,"ambiguous");});
test("rejects mismatched snapshot revisions",()=>{const r=input();r.propositionFrames.revision=2;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects mention outside proposition evidence",()=>{const r=input();r.propositionFrames.propositions[0].propositionEvidence=ev(0,8,"Ana abre");r.propositionFrames.propositions[0].frame.propositionEvidence=ev(0,8,"Ana abre");r.eventParticipants.links[0].mentionEvidence=ev(10,13,"xyz");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("counts synthetic provenance",()=>{const r=compareMultilingualEventFrameParticipants(input());assert.equal(r.counts.syntheticConcordances,1);});
test("keeps unmatched expressed frame participants visible",()=>{const extra={participantId:"frame-p2",role:"patient",expressionStatus:"expressed",evidence:ev(10,15,"puerta")};const r=input();r.propositionFrames.propositions[0].frame.participants.push(extra);r.propositionFrames.counts.expressedParticipants=2;const out=compareMultilingualEventFrameParticipants(r);assert.deepEqual(out.unmatchedFrameParticipantIds,["frame-p2"]);});

test("rejects forged event evidence against original snapshot",()=>{const r=input();r.eventParticipants.links[0].eventEvidence=ev(0,15,"Xna abre puerta");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects forged participant evidence against original snapshot",()=>{const r=input();r.propositionFrames.propositions[0].frame.participants[0].evidence=ev(0,3,"Xna");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("requires original snapshot",()=>{const r=input();delete r.snapshot;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects snapshot revision mismatch",()=>{const r=input();r.snapshot.revision=2;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});

test("rejects forged evidence in an unmatched frame participant",()=>{const r=input();r.propositionFrames.propositions[0].propositionId="unlinked";r.propositionFrames.propositions[0].frame.participants[0].evidence=ev(0,3,"Xna");assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects expressed frame participant without evidence even when unmatched",()=>{const r=input();r.propositionFrames.propositions[0].propositionId="unlinked";delete r.propositionFrames.propositions[0].frame.participants[0].evidence;assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
test("rejects participant id reused across propositions",()=>{const r=input();r.propositionFrames.propositions.push({propositionId:"prop2",propositionEvidence:ev(4,9,"abre "),frame:{participants:[{...frameParticipant,evidence:ev(4,9,"abre ")}]}});assert.throws(()=>compareMultilingualEventFrameParticipants(r));});

test("rejects duplicate participant identifiers inside one proposition",()=>{const r=input();r.propositionFrames.propositions[0].frame.participants.push({...frameParticipant,evidence:ev(4,9,"abre ")});assert.throws(()=>compareMultilingualEventFrameParticipants(r));});
