import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeKnowledgeTransmissions } from "../dist/index.js";
const a={projectId:"p",documentId:"d1",revision:1,language:"es",sourceFormat:"txt",text:"Luis conoce la clave. Luis se la cuenta a Ana."};
const b={...a,documentId:"d2",text:"Ana recibe la clave."};
const evidence=(s,q)=>{const start=s.text.indexOf(q);return {projectId:"p",documentId:s.documentId,revision:s.revision,start,end:start+q.length,excerpt:q};};
const work={projectId:"p",characters:[{scopedCharacterId:"d1@1::luis",sourceCharacterId:"luis",documentId:"d1",revision:1},{scopedCharacterId:"d2@1::luis",sourceCharacterId:"luis",documentId:"d2",revision:1},{scopedCharacterId:"d1@1::ana",sourceCharacterId:"ana",documentId:"d1",revision:1},{scopedCharacterId:"d2@1::ana",sourceCharacterId:"ana",documentId:"d2",revision:1}]};
const continuity={projectId:"p",groups:[{groupId:"luis",memberScopedCharacterIds:["d1@1::luis","d2@1::luis"],status:"reviewed-continuity"},{groupId:"ana",memberScopedCharacterIds:["d1@1::ana","d2@1::ana"],status:"reviewed-continuity"}]};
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

test("una adquisición ambigua más reciente impide confirmar una adquisición anterior",()=>{
 const uncertain={...sourceEvent,eventId:"luis-latest-uncertain",chronologyOrder:2,status:"ambiguous"};
 const report=run([sourceEvent,uncertain,transfer]);
 assert.equal(report.findings[0].status,"ambiguous-source-acquisition");
 assert.equal(report.findings[0].sourceAcquisitionEventId,"luis-latest-uncertain");
 assert.equal(report.counts.priorAcquisitions,0);
 assert.equal(report.counts.ambiguous,1);
});
test("una adquisición confirmada posterior resuelve una observación ambigua anterior",()=>{
 const uncertain={...sourceEvent,eventId:"luis-uncertain",chronologyOrder:2,status:"ambiguous"};
 const confirmed={...sourceEvent,eventId:"luis-confirmed-later",chronologyOrder:3,status:"supported"};
 const report=run([uncertain,confirmed,transfer]);
 assert.equal(report.findings[0].status,"source-prior-acquisition-observed");
 assert.equal(report.findings[0].sourceAcquisitionEventId,"luis-confirmed-later");
});

test("mantiene la adquisición correcta con miles de eventos ajenos en el proyecto",()=>{
 const unrelated=Array.from({length:1500},(_,index)=>({
  ...sourceEvent,
  eventId:"unrelated-"+index,
  knowledgeId:"other-knowledge-"+index,
  chronologyOrder:index+10
 }));
 const report=run([sourceEvent,...unrelated,transfer]);
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"source-prior-acquisition-observed");
 assert.equal(report.findings[0].sourceAcquisitionEventId,"luis-learned");
});

test("does not transfer knowledge across document-scoped identities in an identity-conflict group",()=>{
 const conflicted={...continuity,groups:continuity.groups.map(group=>
  group.groupId==="luis"?{...group,status:"identity-conflict"}:group
 )};
 const report=auditNarrativeKnowledgeTransmissions({
  work,continuity:conflicted,snapshots:[a,b],
  documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],
  characterBindings:bindings,sourceBindings,events:[sourceEvent,transfer]
 });
 assert.equal(report.findings[0].status,"source-prior-acquisition-not-observed");
 assert.equal(report.counts.priorAcquisitions,0);
 assert.equal(report.counts.missingPriorAcquisitions,1);
});

test("still accepts prior knowledge within the exact same scoped identity when continuity is unresolved",()=>{
 const conflicted={...continuity,groups:continuity.groups.map(group=>
  group.groupId==="luis"?{...group,status:"identity-conflict"}:group
 )};
 const sameScopeTransfer={...transfer,evidence:evidence(a,"Luis se la cuenta a Ana."),chronologyOrder:2};
 const sameScopeSource={...sourceEvent,chronologyOrder:1};
 const localSourceBindings=[{documentId:"d1",revision:1,sourceId:"luis",scopedCharacterId:"d1@1::luis"}];
 const report=auditNarrativeKnowledgeTransmissions({
  work,continuity:conflicted,snapshots:[a,b],
  documentOrders:[{documentId:"d1",revision:1,documentOrder:1},{documentId:"d2",revision:1,documentOrder:2}],
  characterBindings:bindings,sourceBindings:localSourceBindings,events:[sameScopeSource,sameScopeTransfer]
 });
 assert.equal(report.findings[0].status,"source-prior-acquisition-observed");
});


test("does not treat an ambiguous future source acquisition as a confirmed later acquisition",()=>{
 const uncertainFuture={...sourceEvent,eventId:"future-uncertain",chronologyOrder:3,status:"ambiguous",evidence:evidence(b,"Ana recibe la clave.")};
 const report=run([transfer,uncertainFuture]);
 assert.equal(report.findings[0].status,"ambiguous-source-acquisition");
 assert.equal(report.findings[0].sourceAcquisitionEventId,"future-uncertain");
 assert.equal(report.counts.ambiguous,1);
 assert.equal(report.counts.missingPriorAcquisitions,0);
});


test("conserva la procedencia indirecta declarada sin autenticar sus eslabones",()=>{
 const chain=["luis","marta","origen"];
 const declared={...transfer,sourceRelation:"transmitted",sourceChain:chain,useMode:"mentioned"};
 const report=run([sourceEvent,declared]);
 assert.deepEqual(report.findings[0].sourceChain,chain);
 assert.notEqual(report.findings[0].sourceChain,chain);
 assert.equal(report.findings[0].sourceId,"luis");
 assert.equal(report.findings[0].sourceRelation,"transmitted");
 assert.equal(report.findings[0].useMode,"mentioned");
 assert.ok(Object.isFrozen(report.findings[0].sourceChain));
});

test("conserva contradicción declarada sin convertirla en falsedad",()=>{
 const declared={...transfer,sourceRelation:"contradicted"};
 const finding=run([sourceEvent,declared]).findings[0];
 assert.equal(finding.sourceRelation,"contradicted");
 assert.equal(finding.status,"source-prior-acquisition-observed");
});

test("conserva corroboración y relación unknown",()=>{
 for(const relation of ["corroborated","unknown"]){
  const finding=run([sourceEvent,{...transfer,sourceRelation:relation}]).findings[0];
  assert.equal(finding.sourceRelation,relation);
 }
});

test("rechaza cadenas de transmisión malformadas",()=>{
 assert.throws(()=>run([sourceEvent,{...transfer,sourceChain:["marta","origen"]}]),/sourceId debe coincidir/u);
 assert.throws(()=>run([sourceEvent,{...transfer,sourceRelation:"contradicted",sourceChain:["luis","origen"]}]),/solo puede acompañar/u);
 assert.throws(()=>run([sourceEvent,{...transfer,sourceChain:["luis","luis"]}]),/ciclos ni fuentes duplicadas/u);
 assert.throws(()=>run([sourceEvent,{...transfer,sourceChain:["luis"]}]),/entre 2 y 32/u);
 assert.throws(()=>run([sourceEvent,{...transfer,sourceRelation:"invented"}]),/sourceRelation no admitida/u);
});
