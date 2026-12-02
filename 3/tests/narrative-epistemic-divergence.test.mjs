import test from "node:test";
import assert from "node:assert/strict";
import {auditNarrativeEpistemicDivergence} from "../dist/index.js";
const a={projectId:"p",documentId:"d1",revision:1,language:"es",sourceFormat:"txt",text:"Ana cree que la puerta está abierta."};
const b={...a,documentId:"d2",text:"Luis sospecha que la puerta está cerrada."};
const ev=(s,q)=>{const start=s.text.indexOf(q);return {projectId:"p",documentId:s.documentId,revision:s.revision,start,end:start+q.length,excerpt:q};};
const work={projectId:"p",characters:[{scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},{scopedCharacterId:"d2@1::luis",sourceCharacterId:"luis",documentId:"d2",revision:1}]};
const continuity={projectId:"p",groups:[{groupId:"ana",memberScopedCharacterIds:["d1@1::ana"],status:"unlinked"},{groupId:"luis",memberScopedCharacterIds:["d2@1::luis"],status:"unlinked"}]};
const bindings=[{scopedCharacterId:"d1@1::ana",continuityGroupId:"ana"},{scopedCharacterId:"d2@1::luis",continuityGroupId:"luis"}];
const ana={eventId:"a",characterId:"ana",knowledgeId:"door-state",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:ev(a,"Ana cree que la puerta está abierta.")};
const luis={eventId:"l",characterId:"luis",knowledgeId:"door-state",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"suspicion",evidence:ev(b,"Luis sospecha que la puerta está cerrada.")};
function run(events=[ana,luis],more={}){return auditNarrativeEpistemicDivergence({work,continuity,snapshots:[a,b],documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],bindings,events,...more});}
test("detecta clasificación epistemológica distinta sin declarar falsedad",()=>{const r=run();assert.equal(r.findings[0].kind,"epistemic-classification-differs");assert.equal(r.findings[0].interpretation,"review-required");});
test("no genera divergencia para etiquetas y posturas iguales",()=>{assert.equal(run([ana,{...luis,eventKind:"acquired",epistemicKind:"fact"}]).findings.length,0);});
test("conserva participantes ambiguos como no comparables",()=>{const r=run([ana,{...luis,status:"ambiguous"}]);assert.equal(r.findings[0].kind,"ambiguous-observation");assert.equal(r.findings[0].interpretation,"not-comparable");});
test("usa última observación según orden editorial declarado",()=>{const newer={...luis,eventId:"l2",chronologyOrder:2,epistemicKind:"fact"};assert.equal(run([ana,luis,newer]).findings.length,0);});
test("rechaza evidencia alterada",()=>{assert.throws(()=>run([ana,{...luis,evidence:{...luis.evidence,excerpt:"falso"}}]),/snapshot/u);});
test("rechaza personaje sin binding explícito",()=>{assert.throws(()=>run([ana,luis],{bindings:[bindings[0]]}),/binding explícito/u);});
test("marca identidad en conflicto como no comparable",()=>{const c={...continuity,groups:[{...continuity.groups[0],status:"identity-conflict"},continuity.groups[1]]};const r=run([ana,luis],{continuity:c});assert.equal(r.findings[0].kind,"identity-conflict");});
