import test from "node:test";
import assert from "node:assert/strict";
import { createLiteraryOperationExecutor, createSnapshotLiteraryHandlerRegistry, literaryQualityAdapter } from "../dist/index.js";
const text="La puerta guarda el secreto. Mara menciona la clave.";
const document={projectId:"project-perspective",documentId:"chapter-1",revision:4,language:"es",sourceFormat:"txt",text};
const request=(events,overrides={})=>({requestId:"perspective-handler-request",projectId:document.projectId,documentIds:[document.documentId],operation:"narrative-perspective-audit",options:{events},...overrides});
const evidence=excerpt=>{const start=text.indexOf(excerpt);assert.notEqual(start,-1);return{projectId:document.projectId,documentId:document.documentId,revision:document.revision,start,end:start+excerpt.length,excerpt};};
const event=(eventId,excerpt,eventKind,chronologyOrder,status="supported")=>({eventId,perspectiveId:"reader",perspectiveKind:"reader",informationId:"secret",timelineId:"main",chronologyOrder,status,eventKind,evidence:evidence(excerpt)});
const provider=(projectId,ids)=>{assert.equal(projectId,document.projectId);assert.deepEqual(ids,[document.documentId]);return[document];};

test("perspective audit is advertised and executes only the explicit request",async()=>{
 assert.ok(literaryQualityAdapter.getCapabilities().includes("narrative-perspective-audit"));
 const result=await createLiteraryOperationExecutor().execute(request([event("conceal","La puerta guarda el secreto.","concealed",1),event("reference","Mara menciona la clave.","referenced",2)]),createSnapshotLiteraryHandlerRegistry(),{documentProvider:provider});
 assert.equal(result.status,"completed");assert.equal(result.data.status,"complete");assert.equal(result.data.report.reviewItems.length,1);
 assert.equal(result.data.report.reviewItems[0].eventId,"reference");assert.equal(result.data.report.reviewItems[0].relatedEvidence.excerpt,"La puerta guarda el secreto.");
});

test("perspective audit preserves partial status for ambiguous events",async()=>{
 const result=await createLiteraryOperationExecutor().execute(request([event("conceal","La puerta guarda el secreto.","concealed",1),event("ambiguous-reference","Mara menciona la clave.","referenced",2,"ambiguous")]),createSnapshotLiteraryHandlerRegistry(),{documentProvider:provider});
 assert.equal(result.status,"partial");assert.equal(result.data.status,"partial");assert.equal(result.data.report.excludedAmbiguousEvents,1);
 assert.ok(result.omissions.some(item=>item.includes("eventos de perspectiva ambiguos")));
});

test("perspective audit treats tied chronology as indeterminate and partial",async()=>{
 const result=await createLiteraryOperationExecutor().execute(request([event("conceal","La puerta guarda el secreto.","concealed",1),event("reference","Mara menciona la clave.","referenced",1)]),createSnapshotLiteraryHandlerRegistry(),{documentProvider:provider});
 assert.equal(result.status,"partial");assert.equal(result.data.report.excludedUnorderedEvents,2);assert.equal(result.data.report.reviewItems.length,0);
 assert.ok(result.warnings.some(item=>item.includes("orden relativo es indeterminado")));
});

test("perspective audit rejects missing annotations and stale evidence",async()=>{
 const executor=createLiteraryOperationExecutor();
 const missing=await executor.execute(request(undefined,{options:{}}),createSnapshotLiteraryHandlerRegistry(),{documentProvider:provider});
 assert.equal(missing.status,"failed");assert.match(missing.error.message,/options.events/);
 const stale=event("stale","Mara menciona la clave.","referenced",2);stale.evidence={...stale.evidence,revision:document.revision-1};
 const invalid=await executor.execute(request([stale]),createSnapshotLiteraryHandlerRegistry(),{documentProvider:provider});
 assert.equal(invalid.status,"failed");assert.match(invalid.error.message,/snapshot exacto/);
});
