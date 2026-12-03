import test from "node:test";
import assert from "node:assert/strict";
import {bridgeMultilingualEntityDependencies} from "../dist/multilingual-entity-dependency-bridge.js";
const base={projectId:"p",documentId:"d",revision:1};
function mention(id,entity="e1",start=0,end=3,origin="synthetic-test"){return {mentionId:id,entityId:entity,propositionId:"p1",evidence:{...base,start,end,excerpt:"Ana".slice(start,end)},annotationOrigin:origin,entityLinkStatus:"explicit-id-only"};}
function relation(id,start=0,end=3,origin="synthetic-test"){return {relationId:id,propositionId:"p1",participantId:"part1",syntacticFunction:"subject",voice:"active",participantRole:"agent",participantExpressionStatus:"expressed",participantEvidence:{...base,start,end,excerpt:"Ana".slice(start,end)},annotationOrigin:origin};}
function reports(ms=[mention("m1")],rs=[relation("r1")],overrides={}){return {
 snapshot:{...base,language:"en",text:"Ana",sourceFormat:"txt"},
 entities:{version:"0.1.1",...base,propositionEntityLinks:ms,...overrides.entities},
 dependencies:{version:"0.1.0",...base,relations:rs,...overrides.dependencies}
};}
test("exact proposition and span match creates link",()=>{const r=bridgeMultilingualEntityDependencies(reports());assert.equal(r.counts.links,1);assert.equal(r.links[0].evidenceMatch,"exact-span");});
test("different span does not link",()=>{const r=bridgeMultilingualEntityDependencies(reports([mention("m1")],[relation("r1",1,3)]));assert.equal(r.counts.links,0);});
test("different proposition does not link",()=>{const m=mention("m1");m.propositionId="p2";const r=bridgeMultilingualEntityDependencies(reports([m]));assert.equal(r.counts.links,0);});
test("multiple dependency annotations may attach to one exact mention",()=>{const r=bridgeMultilingualEntityDependencies(reports([mention("m1")],[relation("r1"),{...relation("r2"),syntacticFunction:"modifier"}]));assert.equal(r.counts.links,2);});
test("duplicate mention span is marked ambiguous",()=>{const r=bridgeMultilingualEntityDependencies(reports([mention("m1"),mention("m2")],[relation("r1")]));assert.deepEqual(r.ambiguousMentionIds,["m1","m2"]);assert.equal(r.counts.links,0);});
test("unmatched mention and relation IDs are preserved",()=>{const r=bridgeMultilingualEntityDependencies(reports([mention("m1")],[relation("r1",1,2)]));assert.deepEqual(r.unmatchedMentionIds,["m1"]);assert.deepEqual(r.unmatchedDependencyRelationIds,["r1"]);});
test("unexpressed participant without evidence is not linked",()=>{const x=relation("r1");delete x.participantEvidence;x.participantExpressionStatus="not-expressed";const r=bridgeMultilingualEntityDependencies(reports([mention("m1")],[x]));assert.equal(r.counts.links,0);});
test("different document revisions are rejected",()=>{const x=reports();x.dependencies.revision=2;assert.throws(()=>bridgeMultilingualEntityDependencies(x));});
test("synthetic and human provenance remain distinguishable",()=>{const r=bridgeMultilingualEntityDependencies(reports([mention("m1","e1",0,3,"human-authored")],[relation("r1",0,3,"human-authored")]));assert.equal(r.counts.humanAuthoredLinks,1);assert.equal(r.counts.syntheticLinks,0);});
test("entity IDs and semantic roles are carried without collapsing",()=>{const x=reports();x.entities.propositionEntityLinks[0].entityId="person-7";x.dependencies.relations[0].participantRole="patient";const r=bridgeMultilingualEntityDependencies(x);assert.equal(r.links[0].entityId,"person-7");assert.equal(r.links[0].participantRole,"patient");assert.equal(r.links[0].syntacticFunction,"subject");});

test("expressed participant without evidence is rejected",()=>{const x=relation("r1");delete x.participantEvidence;assert.throws(()=>bridgeMultilingualEntityDependencies(reports([mention("m1")],[x])));});
test("duplicate mention IDs are rejected",()=>{assert.throws(()=>bridgeMultilingualEntityDependencies(reports([mention("m1"),mention("m1","e2")],[relation("r1")])));});
test("duplicate dependency relation IDs are rejected",()=>{assert.throws(()=>bridgeMultilingualEntityDependencies(reports([mention("m1")],[relation("r1"),relation("r1",0,3)])));});
test("evidence from another document is rejected",()=>{const m=mention("m1");m.evidence.documentId="other";assert.throws(()=>bridgeMultilingualEntityDependencies(reports([m],[relation("r1")])));});
test("mention without explicit entity-link provenance is rejected",()=>{const m=mention("m1");delete m.entityLinkStatus;assert.throws(()=>bridgeMultilingualEntityDependencies(reports([m],[relation("r1")])));});
test("report identity fields must be valid",()=>{const x=reports();x.entities.projectId=" ";assert.throws(()=>bridgeMultilingualEntityDependencies(x));});

test("same-length forged excerpt is rejected against original snapshot",()=>{const m=mention("m1");m.evidence.excerpt="Xna";assert.throws(()=>bridgeMultilingualEntityDependencies(reports([m],[relation("r1")])));});
test("snapshot revision mismatch is rejected",()=>{const x=reports();x.snapshot.revision=2;assert.throws(()=>bridgeMultilingualEntityDependencies(x));});
test("evidence end beyond snapshot text is rejected",()=>{const m=mention("m1","e1",0,4);assert.throws(()=>bridgeMultilingualEntityDependencies(reports([m],[relation("r1")])));});

test("UTF-16 offsets validate supplementary Unicode characters",()=>{const snapshot={...base,language:"en",text:"😀Ana",sourceFormat:"txt"};const m={...mention("m1","e1",2,5),evidence:{...base,start:2,end:5,excerpt:"Ana"}};const rel={...relation("r1",2,5),participantEvidence:{...base,start:2,end:5,excerpt:"Ana"}};const x=reports([m],[rel]);x.snapshot=snapshot;const out=bridgeMultilingualEntityDependencies(x);assert.equal(out.counts.links,1);});

test("rejects entity and dependency evidence that splits a supplementary Unicode character",()=>{
 const x=reports();x.snapshot.text="😀Ana";
 x.entities.propositionEntityLinks[0].evidence={...base,start:1,end:4,excerpt:x.snapshot.text.slice(1,4)};
 x.dependencies.relations[0].participantEvidence={...base,start:1,end:4,excerpt:x.snapshot.text.slice(1,4)};
 assert.throws(()=>bridgeMultilingualEntityDependencies(x));
});
test("rejects oversized entity dependency snapshots and link collections",()=>{
 const x=reports();x.snapshot.text="x".repeat(2_000_001);
 assert.throws(()=>bridgeMultilingualEntityDependencies(x),/informes compatibles/u);
});

test("orders entity dependency links by stable code-unit identity",()=>{
 const x=reports([{...mention("z"),propositionId:"pz"},{...mention("A"),propositionId:"pA"},{...mention("a"),propositionId:"pa"}],[{...relation("rel-z"),propositionId:"pz"},{...relation("rel-A"),propositionId:"pA"},{...relation("rel-a"),propositionId:"pa"}]);
 const r=bridgeMultilingualEntityDependencies(x);
 assert.deepEqual(r.links.map(v=>v.mentionId),["A","a","z"]);
});
