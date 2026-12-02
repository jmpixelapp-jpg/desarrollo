import test from "node:test";
import assert from "node:assert/strict";
import {bridgeMultilingualEventsToParticipants} from "../src/multilingual-event-participant-bridge.js";
const base={projectId:"p",documentId:"d",revision:1};
const ev=(start,end,excerpt)=>({...base,start,end,excerpt});
function eventLink(overrides={}){return {eventId:"evt1",eventEvidence:ev(0,12,"Ana abre la puerta"),entityId:"e1",entityKind:"person",mentionEvidence:ev(0,3,"Ana"),status:"candidate",relation:"co-occurs-in-sentence",linkBasis:"same-sentence-cooccurrence",semanticRole:"not-assessed",...overrides};}
function depLink(overrides={}){return {mentionId:"m1",entityId:"e1",propositionId:"p1",participantId:"part1",dependencyRelationId:"rel1",mentionEvidence:ev(0,3,"Ana"),syntacticFunction:"subject",voice:"active",participantRole:"agent",participantExpressionStatus:"expressed",evidenceMatch:"exact-span",annotationOrigins:["synthetic-test"],...overrides};}
function input(es=[eventLink()],ds=[depLink()],overrides={}){return {eventEntities:{version:"0.2.0",links:es},entityDependencies:{version:"0.1.0",...base,links:ds,...overrides}};}
test("joins cooccurring entity with explicit dependency annotation",()=>{const r=bridgeMultilingualEventsToParticipants(input());assert.equal(r.counts.links,1);assert.equal(r.links[0].participantId,"part1");});
test("preserves cooccurrence as candidate rather than semantic certainty",()=>{const r=bridgeMultilingualEventsToParticipants(input([eventLink({status:"ambiguous"})]));assert.equal(r.links[0].eventAssociationStatus,"ambiguous");});
test("keeps syntactic function and semantic role separate",()=>{const r=bridgeMultilingualEventsToParticipants(input());assert.equal(r.links[0].syntacticFunction,"subject");assert.equal(r.links[0].participantRole,"agent");});
test("unmatched event links remain reviewable",()=>{const r=bridgeMultilingualEventsToParticipants(input([eventLink({entityId:"e2"})]));assert.deepEqual(r.unmatchedEventLinkIndexes,[0]);});
test("unmatched dependency links remain reviewable",()=>{const r=bridgeMultilingualEventsToParticipants(input([eventLink({entityId:"e2"})]));assert.deepEqual(r.unmatchedDependencyLinkIndexes,[0]);});
test("rejects event evidence from another document",()=>{const r=input();r.eventEntities.links[0].eventEvidence.documentId="other";assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects mention outside event evidence",()=>{const r=input([eventLink({mentionEvidence:ev(10,13,"rta")})]);assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects incompatible snapshots",()=>{const r=input();r.entityDependencies.revision=2;assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("provenance of synthetic dependency link is counted",()=>{const r=bridgeMultilingualEventsToParticipants(input());assert.equal(r.counts.syntheticLinks,1);});
test("does not create a link from ambiguous entity mention to arbitrary participant",()=>{const r=bridgeMultilingualEventsToParticipants(input([eventLink()], [depLink(),depLink({dependencyRelationId:"rel2",participantId:"part2"})]));assert.equal(r.counts.links,0);assert.equal(r.counts.unmatchedEventLinks,1);});
test("same entity ID with different mention span does not link",()=>{const r=bridgeMultilingualEventsToParticipants(input([eventLink()],[depLink({mentionEvidence:ev(4,7,"abr")})]));assert.equal(r.counts.links,0);assert.deepEqual(r.unmatchedEventLinkIndexes,[0]);});
