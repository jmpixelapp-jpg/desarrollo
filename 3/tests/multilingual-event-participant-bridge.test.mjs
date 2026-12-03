import test from "node:test";
import assert from "node:assert/strict";
import {bridgeMultilingualEventsToParticipants} from "../dist/multilingual-event-participant-bridge.js";
const base={projectId:"p",documentId:"d",revision:1};
const snapshot={...base,language:"es",text:"Ana abre la puerta",sourceFormat:"txt"};
const ev=(start,end,excerpt)=>({...base,start,end,excerpt});
function eventLink(overrides={}){return {eventId:"evt1",annotationOrigin:"synthetic-test",eventEvidence:ev(0,18,"Ana abre la puerta"),entityId:"e1",entityKind:"person",mentionEvidence:ev(0,3,"Ana"),status:"candidate",relation:"co-occurs-in-sentence",linkBasis:"same-sentence-cooccurrence",semanticRole:"not-assessed",...overrides};}
function depLink(overrides={}){return {mentionId:"m1",entityId:"e1",propositionId:"p1",participantId:"part1",dependencyRelationId:"rel1",mentionEvidence:ev(0,3,"Ana"),syntacticFunction:"subject",voice:"active",participantRole:"agent",participantExpressionStatus:"expressed",evidenceMatch:"exact-span",annotationOrigins:["synthetic-test"],...overrides};}
function input(es=[eventLink()],ds=[depLink()],overrides={}){return {snapshot:{...snapshot},eventEntities:{version:"0.3.0",...base,links:es},entityDependencies:{version:"0.3.1",...base,links:ds,...overrides}};}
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

test("rejects same-length forged event excerpt against snapshot",()=>{const r=input();r.eventEntities.links[0].eventEvidence={...ev(0,18,"Ana abre la puerta"),excerpt:"Xna abre la puerta"};assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects forged mention excerpt against snapshot",()=>{const r=input();r.eventEntities.links[0].mentionEvidence=ev(0,3,"Xna");assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects forged dependency mention excerpt against snapshot",()=>{const r=input();r.entityDependencies.links[0].mentionEvidence=ev(0,3,"Xna");assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects snapshot identity mismatch",()=>{const r=input();r.snapshot.revision=2;assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("requires the original document snapshot",()=>{const r=input();delete r.snapshot;assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});

test("rejects malformed dependency link before matching",()=>{const r=input();r.entityDependencies.links[0].participantId=" ";assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects dependency link with missing provenance",()=>{const r=input();r.entityDependencies.links[0].annotationOrigins=[];assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects noncanonical event identity",()=>{const r=input([eventLink({eventId:" evt1"})]);assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});

test("rejects event entity report from another revision",()=>{const r=input();r.eventEntities.revision=2;assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});
test("rejects event entity report from another document",()=>{const r=input();r.eventEntities.documentId="other";assert.throws(()=>bridgeMultilingualEventsToParticipants(r));});

test("combines narrative mention and dependency provenance",()=>{const r=input([eventLink({annotationOrigin:"human-authored"})],[depLink({annotationOrigins:["synthetic-test"]})]);const out=bridgeMultilingualEventsToParticipants(r);assert.deepEqual(out.links[0].annotationOrigins,["human-authored","synthetic-test"]);assert.equal(out.counts.syntheticLinks,1);assert.equal(out.counts.humanAuthoredLinks,0);});
test("rejects narrative event link without explicit mention provenance",()=>{const e=eventLink();delete e.annotationOrigin;assert.throws(()=>bridgeMultilingualEventsToParticipants(input([e])));});

test("reuses one exact participant relation for multiple cooccurring events",()=>{const second=eventLink({eventId:"evt2",eventEvidence:ev(0,18,"Ana abre la puerta")});const r=bridgeMultilingualEventsToParticipants(input([eventLink(),second],[depLink()]));assert.equal(r.counts.links,2);assert.deepEqual(r.links.map(x=>x.eventId),["evt1","evt2"]);assert.deepEqual(r.unmatchedEventLinkIndexes,[]);assert.deepEqual(r.unmatchedDependencyLinkIndexes,[]);});
test("still refuses to choose when multiple dependency relations match one mention",()=>{const r=bridgeMultilingualEventsToParticipants(input([eventLink()],[depLink(),depLink({dependencyRelationId:"rel2",participantId:"part2"})]));assert.equal(r.counts.links,0);assert.deepEqual(r.unmatchedEventLinkIndexes,[0]);assert.deepEqual(r.unmatchedDependencyLinkIndexes,[0,1]);});

test("indexes exact mention joins across a larger batch without cross-linking entities",()=>{
 const text="Ana ".repeat(400).trimEnd();
 const s={...base,language:"es",text,sourceFormat:"txt"};
 const full=ev(0,text.length,text);
 const events=[],deps=[];
 for(let i=0;i<400;i++){
  const start=i*4;
  const mention={...ev(start,start+3,"Ana")};
  events.push(eventLink({eventId:"evt"+i,eventEvidence:full,entityId:"entity"+i,mentionEvidence:mention}));
  deps.push(depLink({mentionId:"m"+i,entityId:"entity"+i,propositionId:"p"+i,participantId:"part"+i,dependencyRelationId:"rel"+i,mentionEvidence:mention}));
 }
 const r=bridgeMultilingualEventsToParticipants({snapshot:s,eventEntities:{version:"0.3.0",...base,links:events},entityDependencies:{version:"0.3.1",...base,links:deps}});
 assert.equal(r.counts.links,400);
 assert.equal(r.counts.unmatchedEventLinks,0);
 assert.equal(r.counts.unmatchedDependencyLinks,0);
 assert.equal(new Set(r.links.map(x=>x.dependencyRelationId)).size,400);
});


test("canonicalizes link and provenance ordering independently of input permutations",()=>{
 const events=[eventLink({eventId:"evt-z",annotationOrigin:"human-authored"}),eventLink({eventId:"evt-a",entityId:"e2",annotationOrigin:"synthetic-test"})];
 const deps=[depLink({annotationOrigins:["synthetic-test","human-authored"]}),depLink({entityId:"e2",participantId:"part2",dependencyRelationId:"rel2",annotationOrigins:["human-authored","synthetic-test"]})];
 const forward=bridgeMultilingualEventsToParticipants(input(events,deps));
 const reverse=bridgeMultilingualEventsToParticipants(input([...events].reverse(),[...deps].reverse()));
 assert.deepEqual(reverse.links,forward.links);
 assert.deepEqual(forward.links.map(x=>x.eventId),["evt-a","evt-z"]);
 assert.deepEqual(forward.links[0].annotationOrigins,["human-authored","synthetic-test"]);
});

test("rejects duplicate dependency relation identifiers before joining event links", () => {
 const x=input();
 x.entityDependencies.links.push({...x.entityDependencies.links[0]});
 assert.throws(()=>bridgeMultilingualEventsToParticipants(x),/identificador único/u);
});
test("rejects duplicate event-entity annotations with identical source evidence",()=>{const duplicate=eventLink();assert.throws(()=>bridgeMultilingualEventsToParticipants(input([eventLink(),duplicate])),/repite el mismo enlace/u);});
test("allows one event to contain distinct entity mentions without conflating them",()=>{const second=eventLink({entityId:"e2",mentionEvidence:ev(12,17,"puert")});const r=bridgeMultilingualEventsToParticipants(input([eventLink(),second],[depLink(),depLink({entityId:"e2",mentionId:"m2",dependencyRelationId:"rel2",participantId:"part2",mentionEvidence:ev(10,15,"puert")})]));assert.equal(r.counts.links,2);});
test("rejects oversized event and dependency collections before building indexes",()=>{const x=input();x.eventEntities.links=new Array(100_001);assert.throws(()=>bridgeMultilingualEventsToParticipants(x),/límite de 100\.000 registros/u);});
test("rejects oversized dependency collections before validating individual links",()=>{const x=input();x.entityDependencies.links=new Array(100_001);assert.throws(()=>bridgeMultilingualEventsToParticipants(x),/límite de 100\.000 registros/u);});

test("rejects event mention evidence that splits a supplementary Unicode character",()=>{
 const s={...snapshot,text:"😀Ana abre la puerta"};
 const e=eventLink({eventEvidence:{...ev(0,s.text.length,s.text),excerpt:s.text},mentionEvidence:{...ev(1,4,s.text.slice(1,4))}});
 const d=depLink({mentionEvidence:{...ev(1,4,s.text.slice(1,4))}});
 const x=input([e],[d]);x.snapshot=s;
 assert.throws(()=>bridgeMultilingualEventsToParticipants(x),/snapshot|evidencia/u);
});
test("rejects dependency evidence that splits a supplementary Unicode character",()=>{
 const s={...snapshot,text:"😀Ana abre la puerta"};
 const mention={...ev(2,5,"Ana")};
 const e=eventLink({eventEvidence:ev(0,s.text.length,s.text),mentionEvidence:mention});
 const d=depLink({mentionEvidence:{...ev(1,4,s.text.slice(1,4))}});
 const x=input([e],[d]);x.snapshot=s;
 assert.throws(()=>bridgeMultilingualEventsToParticipants(x),/campos o evidencia inválidos/u);
});
test("rejects event-participant snapshots beyond the shared UTF-16 budget",()=>{
 const s={...snapshot,text:"x".repeat(2_000_001)};
 const x=input([],[]);x.snapshot=s;
 assert.throws(()=>bridgeMultilingualEventsToParticipants(x),/informes compatibles/u);
});
