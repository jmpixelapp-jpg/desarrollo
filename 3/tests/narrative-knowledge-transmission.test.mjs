import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeKnowledgeTransmissions } from "../dist/index.js";
const a={projectId:"p",documentId:"d1",revision:1,language:"es",sourceFormat:"txt",text:"Luis conoce la clave. Luis se la cuenta a Ana."};
const b={...a,documentId:"d2",text:"Ana recibe la clave."};
const evidence=(s,q)=>{const start=s.text.indexOf(q);return {projectId:"p",documentId:s.documentId,revision:s.revision,start,end:start+q.length,excerpt:q};};
const work={projectId:"p",characters:[{scopedCharacterId:"d1@1::luis",sourceCharacterId:"luis",documentId:"d1",revision:1},{scopedCharacterId:"d2@1::luis",sourceCharacterId:"luis",documentId:"d2",revision:1},{scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},{scopedCharacterId:"d2@1::ana",sourceCharacterId:"ana",documentId:"d2",revision:1}]};
const continuity={projectId:"p",groups:[{groupId:"luis",memberScopedCharacterIds:["d1@1::luis","d2@1::luis"],status:"reviewed-continuity",acceptedDecisionIds:["luis-reviewed"],conflictingDecisionIds:[]},{groupId:"ana",memberScopedCharacterIds:["d1@1::ana","d2@1::ana"],status:"reviewed-continuity",acceptedDecisionIds:["ana-reviewed"],conflictingDecisionIds:[]}]};
const bindings=[{scopedCharacterId:"d1@1::luis",continuityGroupId:"luis"},{scopedCharacterId:"d2@1::luis",continuityGroupId:"luis"},{scopedCharacterId:"d1@1::ana",continuityGroupId:"ana"},{scopedCharacterId:"d2@1::ana",continuityGroupId:"ana"}];
const sourceBindings=[{documentId:"d2",revision:1,sourceId:"luis",scopedCharacterId:"d2@1::luis"}];
const sourceEvent={eventId:"luis-learned",characterId:"luis",knowledgeId:"key",timelineId:"main",chronologyOrder:1,status:"supported",eventKind:"acquired",epistemicKind:"fact",evidence:evidence(a,"Luis conoce la clave.")};
const transfer={eventId:"ana-learned",characterId:"ana",knowledgeId:"key",timelineId:"main",chronologyOrder:2,status:"supported",eventKind:"acquired",epistemicKind:"fact",sourceId:"luis",evidence:evidence(b,"Ana recibe la clave.")};
function run(events=[sourceEvent,transfer],more={}){return auditNarrativeKnowledgeTransmissions({work,continuity,snapshots:[a,b],documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],characterBindings:bindings,sourceBindings,events,...more});}
test("reconoce adquisición previa explícita del emisor",()=>{const r=run();assert.equal(r.findings[0].status,"source-prior-acquisition-observed");assert.equal(r.counts.priorAcquisitions,1);});
test("no inventa conocimiento previo si no hay anotación",()=>{assert.equal(run([transfer]).findings[0].status,"source-prior-acquisition-not-observed");});
test("conserva transferencia ambigua",()=>{assert.equal(run([{...sourceEvent},{...transfer,status:"ambiguous"}]).findings[0].status,"ambiguous-transfer");});
test("detecta adquisición del emisor posterior a la transferencia",()=>{const later={...sourceEvent,eventId:"later",characterId:"luis",chronologyOrder:3,evidence:evidence(b,"Ana recibe la clave.")};assert.equal(run([transfer,later]).findings[0].status,"source-acquisition-after-transfer");});
test("exige binding explícito del emisor",()=>{assert.equal(run([transfer],{sourceBindings:[]}).findings[0].status,"source-identity-unresolved");});
test("rechaza evidencia alterada",()=>{assert.throws(()=>run([{...sourceEvent,evidence:{...sourceEvent.evidence,excerpt:"inventado"}},transfer]),/snapshot/u);});

test("no establece precedencia cuando emisor y transferencia tienen el mismo orden",()=>{const tied={...sourceEvent,eventId:"tied",characterId:"luis",chronologyOrder:2,evidence:evidence(b,"Ana recibe la clave.")};assert.equal(run([tied,transfer]).findings[0].status,"source-and-transfer-order-tied");});

test("una adquisición ambigua más reciente impide confirmar una adquisición previa",()=>{
 const newerAmbiguous={...sourceEvent,eventId:"luis-uncertain",chronologyOrder:2,status:"ambiguous",evidence:evidence(a,"Luis conoce la clave.")};
 const r=run([sourceEvent,newerAmbiguous,transfer]);
 assert.equal(r.findings[0].status,"ambiguous-source-acquisition");
 assert.equal(r.findings[0].sourceAcquisitionEventId,"luis-uncertain");
 assert.equal(r.counts.priorAcquisitions,0);
 assert.equal(r.counts.ambiguous,1);
});
test("adquisiciones más recientes empatadas no se resuelven por orden de entrada",()=>{
 const tied={...sourceEvent,eventId:"luis-tied",chronologyOrder:1,evidence:evidence(a,"Luis conoce la clave.")};
 const r=run([sourceEvent,tied,transfer]);
 assert.equal(r.findings[0].status,"source-acquisition-order-tied");
 assert.equal(r.counts.priorAcquisitions,0);
 assert.equal(r.counts.ambiguous,1);
 assert.equal(r.counts.orderTies,1);
});
test("una adquisición supported posterior a una ambigua más antigua puede confirmar la última observación",()=>{
 const oldAmbiguous={...sourceEvent,eventId:"luis-old-uncertain",chronologyOrder:0,status:"ambiguous"};
 const r=run([oldAmbiguous,sourceEvent,transfer]);
 assert.equal(r.findings[0].status,"source-prior-acquisition-observed");
 assert.equal(r.findings[0].sourceAcquisitionEventId,"luis-learned");
});

test("no transmite conocimiento a través de un grupo de identidad en conflicto",()=>{
 const conflicted={...continuity,groups:continuity.groups.map(g=>g.groupId==="luis"?{...g,status:"identity-conflict",conflictingDecisionIds:["identity-conflict-review"]}:g)};
 const r=auditNarrativeKnowledgeTransmissions({work,continuity:conflicted,snapshots:[a,b],
  documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],
  characterBindings:bindings,sourceBindings,events:[sourceEvent,transfer]});
 assert.equal(r.findings[0].status,"source-identity-unresolved");
 assert.equal(r.findings[0].sourceAcquisitionEventId,undefined);
 assert.equal(r.counts.unresolvedSources,1);
});

test("rechaza informes de continuidad con groupId duplicado",()=>{
 const malformed={...continuity,groups:[...continuity.groups,{...continuity.groups[0]}]};
 assert.throws(()=>auditNarrativeKnowledgeTransmissions({work,continuity:malformed,snapshots:[a,b],
  documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],
  characterBindings:bindings,sourceBindings,events:[sourceEvent,transfer]}),/groupId duplicado/u);
});
test("rechaza continuidad que no particiona exactamente los personajes de la obra",()=>{
 const malformed={...continuity,groups:continuity.groups.filter(g=>g.groupId!=="ana")};
 assert.throws(()=>auditNarrativeKnowledgeTransmissions({work,continuity:malformed,snapshots:[a,b],
  documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],
  characterBindings:bindings,sourceBindings,events:[sourceEvent,transfer]}),/particionar todos/u);
});
