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
test("rejects a non-canonical or self-referential indirect claim",()=>{assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input({...claim,sourceEntityId:" entity-ana"})),/Afirmación indirecta inválida/u);assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input({...claim,targetEntityId:"entity-ana"})),/Afirmación indirecta inválida/u);});
test("rejects unsupported relation labels instead of silently carrying them into continuity",()=>{assert.throws(()=>buildNarrativeIndirectReferenceContinuity(input({...claim,relationKind:"causes"})),/Afirmación indirecta inválida/u);});
test("enforces the claim batch limit before processing continuity bindings",()=>{const x=input();x.evidence={...x.evidence,claims:Array(20_001).fill(claim)};assert.throws(()=>buildNarrativeIndirectReferenceContinuity(x),/mismo proyecto|compatibles/u);});
test("requires an exact snapshot for every scoped character in the work context",()=>{const x=input();x.snapshots=[a];assert.throws(()=>buildNarrativeIndirectReferenceContinuity(x),/snapshot exacto/u);});
test("rejects non-canonical continuity group identifiers",()=>{const x=input();x.continuity={...continuity,groups:[{...continuity.groups[0],groupId:" ga "},continuity.groups[1]]};assert.throws(()=>buildNarrativeIndirectReferenceContinuity(x),/Estado de continuidad/u);});
test("rejects reused continuity group identifiers across distinct character groups",()=>{const x=input();x.continuity={...continuity,groups:[{groupId:"same",memberScopedCharacterIds:["a@1::ana"],status:"unlinked"},{groupId:"same",memberScopedCharacterIds:["b@1::luis"],status:"unlinked"}]};assert.throws(()=>buildNarrativeIndirectReferenceContinuity(x),/groupId.*duplicado/u);});
test("rejects duplicate annotation identifiers even when claim identifiers differ",()=>{const x=input();x.evidence={...x.evidence,claims:[claim,{...claim,claimId:"claim-2"}]};assert.throws(()=>buildNarrativeIndirectReferenceContinuity(x),/annotationId duplicado/u);});

test("rejects indirect endpoint evidence that splits a supplementary Unicode character",()=>{
 const aWithEmoji={...a,text:"😀"+a.text};
 const broken={...claim,sourceEvidence:{projectId:"p",documentId:"a",revision:1,start:1,end:3,excerpt:aWithEmoji.text.slice(1,3)}};
 const x={...input(broken),snapshots:[aWithEmoji,b]};
 assert.throws(()=>buildNarrativeIndirectReferenceContinuity(x),/no corresponde al personaje/u);
});
test("rejects narrative snapshots beyond the shared UTF-16 analysis budget",()=>{
 const oversized={...a,text:"x".repeat(2_000_001)};
 const x={...input(),snapshots:[oversized,b]};
 assert.throws(()=>buildNarrativeIndirectReferenceContinuity(x),/snapshot inválido/u);
});
