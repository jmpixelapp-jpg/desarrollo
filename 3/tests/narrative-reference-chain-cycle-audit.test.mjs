import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeReferenceChainCycles } from "../dist/index.js";

const claim=(id,source,target,extra={})=>({claimId:id,annotationId:"ann-"+id,relationKind:"role-association",annotationStatus:"supported",resolutionStatus:"not-confirmed",matchedEndpoint:"source",matchedEntityId:source,matchedDocumentId:"doc-a",matchedContinuityStatus:"reviewed-continuity",relatedEndpoint:{entityId:target,scopedCharacterId:target+"@1",documentId:"doc-b",revision:1,continuityGroupId:"g",continuityStatus:"reviewed-continuity"},sourceEvidence:{projectId:"p",documentId:"doc-a",revision:1,start:0,end:3,excerpt:"Ana"},targetEvidence:{projectId:"p",documentId:"doc-b",revision:1,start:0,end:4,excerpt:"Luis"},evidencePairVerified:true,evidenceDocumentRelation:"cross-document",...extra});
const chains=(claims,itemsExtra={})=>({version:"0.1.0",projectId:"p",items:[{findingId:"f1",pronounDocumentId:"doc-a",candidateEntityId:"a",candidateContextDocuments:["doc-a"],linkedIndirectClaims:claims,relatedDocumentIds:["doc-a","doc-b"],chainContextStatus:"linked-indirect-claims",resolutionStatus:"not-confirmed",...itemsExtra}],counts:{referenceContexts:1,contextsWithLinkedClaims:1,contextsWithoutLinkedClaims:0,ambiguousLinkedClaims:0,identityConflictContexts:0,linkedClaims:claims.length},limitations:[]});
const audit=(items)=>auditNarrativeReferenceChainCycles({chains:chains(items)});

test("detects a directed cycle spanning three entities",()=>{const r=audit([claim("ab","a","b"),claim("bc","b","c"),claim("ca","c","a")]);assert.equal(r.cycles.length,1);assert.deepEqual(r.cycles[0].entityIds,["a","b","c"]);assert.deepEqual(r.cycles[0].claimIds,["ab","bc","ca"]);assert.equal(r.cycles[0].reviewStatus,"structural-cycle-not-semantic-contradiction");});
test("detects reciprocal directional annotations as a review pattern",()=>{const r=audit([claim("ab","a","b"),claim("ba","b","a")]);assert.equal(r.reciprocalPatterns.length,1);assert.deepEqual(r.reciprocalPatterns[0].forwardClaimIds,["ab"]);assert.deepEqual(r.reciprocalPatterns[0].reverseClaimIds,["ba"]);assert.equal(r.reciprocalPatterns[0].reviewStatus,"reciprocal-direction-review-not-proven-contradiction");});
test("does not report an acyclic chain as a cycle",()=>{const r=audit([claim("ab","a","b"),claim("bc","b","c")]);assert.equal(r.cycles.length,0);assert.equal(r.reciprocalPatterns.length,0);});
test("keeps ambiguous claims visible inside cycles",()=>{const r=audit([claim("ab","a","b",{annotationStatus:"ambiguous"}),claim("ba","b","a")]);assert.equal(r.counts.ambiguousClaimsInCycles,1);});
test("counts identity conflict claims inside cycles without resolving them",()=>{const r=audit([claim("ab","a","b",{matchedContinuityStatus:"identity-conflict"}),claim("ba","b","a")]);assert.equal(r.counts.identityConflictClaimsInCycles,1);});
test("deduplicates the same claim repeated across contexts",()=>{const c=claim("ab","a","b");const base=chains([c]);base.items.push({...base.items[0],findingId:"f2",linkedIndirectClaims:[c]});const r=auditNarrativeReferenceChainCycles({chains:base});assert.equal(r.counts.uniqueClaims,1);assert.equal(r.counts.contexts,2);});
test("rejects incompatible endpoints for one claim ID",()=>{const base=chains([claim("ab","a","b")]);base.items.push({...base.items[0],findingId:"f2",linkedIndirectClaims:[claim("ab","a","z")]});assert.throws(()=>auditNarrativeReferenceChainCycles({chains:base}),/extremos incompatibles/u);});
test("rejects unresolved or unverified claims",()=>{assert.throws(()=>audit([claim("ab","a","b",{evidencePairVerified:false})]),/inválida/u);assert.throws(()=>audit([claim("ab","a","b",{resolutionStatus:"confirmed"})]),/inválida/u);});

test("orders cycles and reciprocal patterns independently of locale",()=>{
 const r=audit([claim("z-a","z","a"),claim("a-z","a","z"),claim("b-10","b","10"),claim("10-b","10","b")]);
 assert.deepEqual(r.cycles.map(x=>x.entityIds[0]),["10","a"]);
 assert.deepEqual(r.reciprocalPatterns.map(x=>x.entityPair),[["10","b"],["a","z"]]);
});
test("rejects reference-chain reports and claim graphs beyond budgets",()=>{
 const huge=chains([]);huge.items=Array.from({length:5_001},(_,i)=>({...huge.items[0],findingId:"f"+i,linkedIndirectClaims:[]}));
 assert.throws(()=>auditNarrativeReferenceChainCycles({chains:huge}),/válido/u);
 const claims=Array.from({length:100_001},(_,i)=>claim("c"+i,"s"+i,"t"+i));
 assert.throws(()=>audit(claims),/100\.000 afirmaciones/u);
});

test("handles a long acyclic chain without rescanning every edge for each component",()=>{
 const links=Array.from({length:12_000},(_,i)=>claim("chain-"+i,"node-"+i,"node-"+(i+1)));
 const r=audit(links);assert.equal(r.cycles.length,0);assert.equal(r.counts.uniqueClaims,12_000);
});
