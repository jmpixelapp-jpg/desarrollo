import test from "node:test";
import assert from "node:assert/strict";
import { compareNarrativeReferenceRelations } from "../dist/index.js";

const claim=(id,source,target,extra={})=>({claimId:id,annotationId:"ann-"+id,relationKind:"role-association",annotationStatus:"supported",resolutionStatus:"not-confirmed",matchedEndpoint:"source",matchedEntityId:source,matchedDocumentId:"doc-a",matchedContinuityStatus:"reviewed-continuity",relatedEndpoint:{entityId:target,scopedCharacterId:target+"@1",documentId:"doc-b",revision:1,continuityGroupId:"g",continuityStatus:"reviewed-continuity"},sourceEvidence:{projectId:"p",documentId:"doc-a",revision:1,start:0,end:3,excerpt:"Ana"},targetEvidence:{projectId:"p",documentId:"doc-b",revision:1,start:0,end:4,excerpt:"Luis"},evidencePairVerified:true,evidenceDocumentRelation:"cross-document",...extra});
const chains=(items)=>({version:"0.1.0",projectId:"p",items:[{findingId:"f1",pronounDocumentId:"doc-a",candidateEntityId:"a",candidateContextDocuments:["doc-a"],linkedIndirectClaims:items,relatedDocumentIds:["doc-a","doc-b"],chainContextStatus:"linked-indirect-claims",resolutionStatus:"not-confirmed"}],counts:{referenceContexts:1,contextsWithLinkedClaims:1,contextsWithoutLinkedClaims:0,ambiguousLinkedClaims:0,identityConflictContexts:0,linkedClaims:items.length},limitations:[]});
const audit=(items)=>compareNarrativeReferenceRelations({chains:chains(items)});

test("flags different relation kinds for the same entity pair",()=>{const r=audit([claim("a","x","y"),claim("b","x","y",{relationKind:"part-whole"})]);assert.deepEqual(r.comparisons[0].signals,["relation-kind-variation"]);assert.equal(r.counts.relationKindVariations,1);});
test("flags opposite annotation directions without declaring contradiction",()=>{const r=audit([claim("a","x","y"),claim("b","y","x")]);assert.ok(r.comparisons[0].signals.includes("opposite-direction-annotations"));assert.equal(r.comparisons[0].reviewStatus,"annotation-variation-requires-review-not-proven-contradiction");});
test("flags supported and ambiguous annotation status variation",()=>{const r=audit([claim("a","x","y"),claim("b","x","y",{annotationStatus:"ambiguous"})]);assert.ok(r.comparisons[0].signals.includes("annotation-status-variation"));});
test("flags endpoint continuity status variation",()=>{const r=audit([claim("a","x","y"),claim("b","x","y",{matchedContinuityStatus:"identity-conflict"})]);assert.ok(r.comparisons[0].signals.includes("endpoint-binding-variation"));});
test("does not report stable annotations as variation",()=>{const r=audit([claim("a","x","y"),claim("b","x","y")]);assert.equal(r.comparisons.length,0);assert.equal(r.counts.entityPairs,1);});
test("deduplicates identical claim IDs across contexts",()=>{const c=claim("a","x","y"),base=chains([c]);base.items.push({...base.items[0],findingId:"f2",linkedIndirectClaims:[c]});const r=compareNarrativeReferenceRelations({chains:base});assert.equal(r.counts.uniqueClaims,1);});
test("rejects repeated claim IDs with incompatible endpoints",()=>{const c=claim("a","x","y"),base=chains([c]);base.items.push({...base.items[0],findingId:"f2",linkedIndirectClaims:[claim("a","x","z")]});assert.throws(()=>compareNarrativeReferenceRelations({chains:base}),/incompatibles/u);});
test("rejects claims lacking verified endpoint evidence",()=>{assert.throws(()=>audit([claim("a","x","y",{evidencePairVerified:false})]),/inválida/u);});

test("rejects endpoint evidence that disagrees with the linked document pair",()=>{
 assert.throws(()=>audit([claim("bad-project","x","y",{sourceEvidence:{...claim().sourceEvidence,projectId:"other"}})]),/evidencia/u);
 assert.throws(()=>audit([claim("bad-document","x","y",{targetEvidence:{...claim().targetEvidence,documentId:"doc-z"}})]),/evidencia/u);
 assert.throws(()=>audit([claim("bad-span","x","y",{sourceEvidence:{...claim().sourceEvidence,end:5}})]),/evidencia/u);
});
test("rejects duplicate claim IDs when evidence changes across contexts",()=>{
 const c=claim("same","x","y"),base=chains([c]);
 base.items.push({...base.items[0],findingId:"f2",linkedIndirectClaims:[claim("same","x","y",{targetEvidence:{...c.targetEvidence,excerpt:"Luis!",end:5}})]});
 assert.throws(()=>compareNarrativeReferenceRelations({chains:base}),/incompatibles/u);
});
