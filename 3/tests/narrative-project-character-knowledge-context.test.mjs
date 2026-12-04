import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeProjectCharacterKnowledgeContext } from "../dist/index.js";

const d1={projectId:"p",documentId:"d1",revision:1,language:"es",sourceFormat:"txt",text:"Luis conoce la clave."};
const d2={projectId:"p",documentId:"d2",revision:1,language:"es",sourceFormat:"txt",text:"Ana recibe la clave. Ana recuerda la señal."};
const ev=(s,q)=>{const start=s.text.indexOf(q);return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end:start+q.length,excerpt:q};};
const work={version:"0.1.0",projectId:"p",characters:[
 {scopedCharacterId:"d1@1::luis",sourceCharacterId:"luis",documentId:"d1",revision:1},
 {scopedCharacterId:"d2@1::luis",sourceCharacterId:"luis",documentId:"d2",revision:1},
 {scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},
 {scopedCharacterId:"d2@1::ana",sourceCharacterId:"ana",documentId:"d2",revision:1}
]};
const continuity={version:"0.1.0",projectId:"p",groups:[
 {groupId:"luis",memberScopedCharacterIds:["d1@1::luis","d2@1::luis"],status:"reviewed-continuity"},
 {groupId:"ana",memberScopedCharacterIds:["d1@1::ana","d2@1::ana"],status:"reviewed-continuity"}
]};
const bindings=[
 {scopedCharacterId:"d1@1::luis",continuityGroupId:"luis"},
 {scopedCharacterId:"d2@1::luis",continuityGroupId:"luis"},
 {scopedCharacterId:"d1@1::ana",continuityGroupId:"ana"},
 {scopedCharacterId:"d2@1::ana",continuityGroupId:"ana"}
];
const knowledgeEvents=[
 {eventId:"luis-learned",characterId:"luis",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(d1,"Luis conoce la clave.")},
 {eventId:"ana-received",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"suspicion",sourceId:"luis",sourceRelation:"transmitted",evidence:ev(d2,"Ana recibe la clave.")}
];
const memoryEvents=[
 {eventId:"ana-remembers",characterId:"ana",memoryId:"signal",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"recalled",originKind:"personal-experience",useMode:"relied-on",evidence:ev(d2,"Ana recuerda la señal.")}
];
const options={
 identityContinuity:continuity,
 documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],
 bindings,
 knowledgeEvents,
 memoryEvents,
 sourceBindings:[{documentId:"d2",revision:1,sourceId:"luis",scopedCharacterId:"d2@1::luis"}]
};
function run(overrides={}){return buildNarrativeProjectCharacterKnowledgeContext({work,snapshots:[d1,d2],options:{...options,...overrides}});}

test("composes knowledge, memory, transmission and epistemic divergence at project level",()=>{
 const report=run();
 assert.equal(report.projectId,"p");
 assert.equal(report.counts.knowledgeTracks,2);
 assert.equal(report.counts.memoryTracks,1);
 assert.equal(report.counts.knowledgeEntries,2);
 assert.equal(report.counts.memoryEntries,1);
 assert.equal(report.counts.transmissions,1);
 assert.equal(report.counts.priorSourceAcquisitions,1);
 assert.equal(report.transmissions.findings[0].status,"source-prior-acquisition-observed");
 assert.equal(report.divergences.findings.length,1);
 assert.equal(report.divergences.findings[0].interpretation,"review-required");
 assert.ok(report.trajectories);
 assert.ok(report.limitations.some(item=>item.includes("no deduce estados mentales")));
});

test("rejects identity continuity from another project",()=>{
 assert.throws(()=>run({identityContinuity:{...continuity,projectId:"other"}}),/mismo proyecto/u);
});

test("rejects missing explicit source bindings instead of inventing a speaker identity",()=>{
 const report=run({sourceBindings:[]});
 assert.equal(report.transmissions.findings[0].status,"source-identity-unresolved");
 assert.equal(report.counts.unresolvedTransmissionSources,1);
});

test("preserves ambiguous knowledge observations and order ties",()=>{
 const ambiguous={...knowledgeEvents[1],status:"ambiguous"};
 const report=run({knowledgeEvents:[knowledgeEvents[0],ambiguous]});
 assert.equal(report.counts.ambiguousOrTiedEvolutionEntries,1);
 assert.equal(report.evolution.counts.ambiguousEntries,1);
});

test("rejects document order that does not cover exact project revisions",()=>{
 assert.throws(()=>run({documentOrders:[{documentId:"d1",revision:9,documentOrder:1}]}),/orden documental|revisión|snapshot/iu);
});
