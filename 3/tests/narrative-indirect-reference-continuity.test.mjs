import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeIndirectReferenceContinuity } from "../dist/index.js";
const snap=(documentId,text)=>({projectId:"p",documentId,revision:1,language:"es",text,sourceFormat:"txt"});
const ev=(documentId,text,excerpt)=>{const start=text.indexOf(excerpt);return {projectId:"p",documentId,revision:1,start,end:start+excerpt.length,excerpt};};
const work={projectId:"p",characters:[{scopedCharacterId:"a@1::ana",sourceCharacterId:"ana",documentId:"a",revision:1,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"},{scopedCharacterId:"b@1::luis",sourceCharacterId:"luis",documentId:"b",revision:1,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"}]};
const continuity={version:"0.1.0",projectId:"p",groups:[{groupId:"ga",memberScopedCharacterIds:["a@1::ana"],status:"unlinked"},{groupId:"gb",memberScopedCharacterIds:["b@1::luis"],status:"unlinked"}]};
const a=snap("a","Ana vio la puerta.");const b=snap("b","Luis reparó la bisagra.");
const claim={claimId:"cl1",sourceEntityId:"entity-ana",targetEntityId:"entity-luis",relationKind:"other-explicit",status:"supported",sourceEvidence:ev("a",a.text,"Ana"),targetEvidence:ev("b",b.text,"Luis"),annotationId:"ann1",resolutionStatus:"not-confirmed"};
const input=(c=claim,bindings=[{entityId:"entity-ana",scopedCharacterId:"a@1::ana"},{entityId:"entity-luis",scopedCharacterId:"b@1::luis"}])=>({evidence:{version:"0.1.0",claims:[c],supportedCount:c.status==="supported"?1:0,ambiguousCount:c.status==="ambiguous"?1:0,limitations:[]},work,continuity,snapshots:[a,b],bindings});
test("maps both endpoints to explicit characters and verifies exact document evidence",()=>{const r=buildNarrativeIndirectReferenceContinuity(input());assert.equal(r.counts.crossDocumentClaims,1);assert.equal(r.items[0].source.scopedCharacterId,"a@1::ana");assert.equal(r.items[0].target.scopedCharacterId,"b@1::luis");assert.equal(r.items[0].resolutionStatus,"not-confirmed");assert.deepEqual(r.items[0].sourceEvidence,claim.sourceEvidence);assert.deepEqual(r.items[0].targetEvidence,claim.targetEvidence);});
test("preserves ambiguous annotation without resolving the relation",()=>{const r=buildNarrativeIndirectReferenceContinuity(input({...claim,status:"ambiguous"}));assert.equal(r.counts.ambiguousAnnotations,1);assert.equal(r.items[0].annotationStatus,"ambiguous");});
test("rejects endpoint evidence assigned to the wrong document",()=>{const bad={...claim,sourceEvidence:ev("b",b.text,"Luis")};assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input(bad)),/no corresponde/u);});
test("rejects missing endpoint bindings and duplicate bindings",()=>{assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input(claim,[{entityId:"entity-ana",scopedCharacterId:"a@1::ana"}])),/bindings explícitos/u);assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input(claim,[{entityId:"entity-ana",scopedCharacterId:"a@1::ana"},{entityId:"entity-ana",scopedCharacterId:"b@1::luis"}])),/duplicado/u);});
test("propagates identity-conflict warning without changing indirect relation semantics",()=>{const conflict={...continuity,groups:[{groupId:"ga",memberScopedCharacterIds:["a@1::ana"],status:"identity-conflict"},{groupId:"gb",memberScopedCharacterIds:["b@1::luis"],status:"unlinked"}]};const i={...input(),continuity:conflict};const r=buildNarrativeIndirectReferenceContinuity(i);assert.equal(r.counts.claimsTouchingIdentityConflict,1);assert.equal(r.items[0].resolutionStatus,"not-confirmed");});
test("rejects continuity reports that omit work-context characters",()=>{const partial={...continuity,groups:[{groupId:"ga",memberScopedCharacterIds:["a@1::ana"],status:"unlinked"}]};assert.throws(()=>buildNarrativeIndirectReferenceContinuity({...input(),continuity:partial}),/no cubre todos/u);});
test("allows multiple explicitly declared upstream IDs for one character",()=>{const bindings=[{entityId:"entity-ana",scopedCharacterId:"a@1::ana"},{entityId:"ana-alias",scopedCharacterId:"a@1::ana"},{entityId:"entity-luis",scopedCharacterId:"b@1::luis"}];const r=buildNarrativeIndirectReferenceContinuity(input(claim,bindings));assert.equal(r.counts.claims,1);});
test("rejects a relation whose two endpoint IDs collapse to the same character",()=>{const c={...claim,targetEntityId:"ana-alias"};const bindings=[{entityId:"entity-ana",scopedCharacterId:"a@1::ana"},{entityId:"ana-alias",scopedCharacterId:"a@1::ana"}];assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input(c,bindings)),/mismo personaje/u);});

test("retains both exact endpoint excerpts and their document revisions",()=>{const r=buildNarrativeIndirectReferenceContinuity(input());assert.equal(r.items[0].sourceEvidence.excerpt,"Ana");assert.equal(r.items[0].sourceEvidence.documentId,"a");assert.equal(r.items[0].targetEvidence.excerpt,"Luis");assert.equal(r.items[0].targetEvidence.documentId,"b");assert.equal(r.items[0].targetEvidence.revision,1);});

 
test("rejects an evidence report with an unsupported contract version",()=>{
 const i=input();i.evidence={...i.evidence,version:"9.9.9"};
 assert.throws(()=>buildNarrativeIndirectReferenceContinuity(i),/version|compatibles/u);
});

test("rejects a relation kind outside the upstream evidence contract",()=>{
 const i=input({...claim,relationKind:"invented-relation"});
 assert.throws(()=>buildNarrativeIndirectReferenceContinuity(i),/Afirmación indirecta inválida/u);
});

 
test("rejects missing or null relation kinds instead of defaulting them",()=>{
 for(const relationKind of [undefined,null,""]) {
  const c={...claim,relationKind};
  assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input(c)),/Afirmación indirecta inválida/u);
 }
});
