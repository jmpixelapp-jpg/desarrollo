import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeIdentityContinuity } from "../dist/index.js";
const work={projectId:"p",characters:["a","b","c","d"].map((id,i)=>({scopedCharacterId:id,sourceCharacterId:id,documentId:"doc"+i,revision:1,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"}))};
const link=(decisionId,left,right,status)=>({decisionId,leftScopedCharacterId:left,rightScopedCharacterId:right,leftDocumentId:work.characters.find(c=>c.scopedCharacterId===left)?.documentId??"missing",rightDocumentId:work.characters.find(c=>c.scopedCharacterId===right)?.documentId??"missing",status,reviewerId:"r",reviewReference:"ticket",evidence:[evidenceFor(work.characters.find(c=>c.scopedCharacterId===left)?.documentId??"missing"),evidenceFor(work.characters.find(c=>c.scopedCharacterId===right)?.documentId??"missing")],reviewStatus:"human-review-declared"});
const evidenceFor=(documentId)=>({projectId:"p",documentId,revision:1,start:0,end:1,excerpt:"x"});
const review=(links)=>({version:"0.1.0",projectId:"p",links,counts:{sameEntity:links.filter(x=>x.status==="same-entity").length,differentEntities:links.filter(x=>x.status==="different-entities").length,undetermined:links.filter(x=>x.status==="undetermined").length}});
test("connects only explicit same-entity decisions and preserves source IDs",()=>{const r=buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","same-entity")])});const g=r.groups.find(x=>x.memberScopedCharacterIds.includes("a"));assert.deepEqual(g.memberScopedCharacterIds,["a","b"]);assert.equal(g.status,"reviewed-continuity");assert.equal(r.counts.unlinkedCharacters,2);});
test("marks a component conflicted when a different-entities decision contradicts its accepted path",()=>{const r=buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","same-entity"),link("d2","b","c","same-entity"),link("d3","a","c","different-entities")])});const g=r.groups.find(x=>x.memberScopedCharacterIds.includes("a"));assert.equal(g.status,"identity-conflict");assert.deepEqual(g.conflictingDecisionIds,["d3"]);});
test("keeps undetermined decisions outside continuity groups",()=>{const r=buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","undetermined")])});assert.equal(r.counts.unlinkedCharacters,4);assert.deepEqual(r.unresolvedDecisionIds,["d1"]);});
test("rejects references to characters absent from the work context",()=>{assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([link("d1","a","missing","same-entity")])}),/personaje ausente/u);});
test("rejects duplicate pairs in a review report",()=>{assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","same-entity"),link("d2","b","a","same-entity")])}),/mismo par/u);});
test("rejects duplicated character IDs and mismatched document endpoints",()=>{const duplicateWork={projectId:"p",characters:[work.characters[0],work.characters[0]]};assert.throws(()=>buildNarrativeIdentityContinuity({work:duplicateWork,review:review([])}),/IDs de personaje duplicados/u);const bad={...link("d1","a","b","same-entity"),leftDocumentId:"wrong"};assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([bad])}),/extremos documentales/u);});

test("consolida una cadena larga de identidades sin depender de recursión profunda",()=>{
 const size=12000;
 const characters=Array.from({length:size},(_,i)=>{
  const n=size-1-i,id="c"+String(n).padStart(5,"0");
  return {scopedCharacterId:id,sourceCharacterId:id,documentId:"doc-"+id,revision:1,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"};
 });
 const links=Array.from({length:size-1},(_,i)=>{
  const left=characters[i],right=characters[i+1];
  return {decisionId:"decision-"+i,leftScopedCharacterId:left.scopedCharacterId,rightScopedCharacterId:right.scopedCharacterId,
   leftDocumentId:left.documentId,rightDocumentId:right.documentId,status:"same-entity",reviewerId:"r",reviewReference:"ticket",evidence:[evidenceFor(left.documentId),evidenceFor(right.documentId)],reviewStatus:"human-review-declared"};
 });
 const result=buildNarrativeIdentityContinuity({work:{projectId:"p",characters},review:review(links)});
 assert.equal(result.groups.length,1);
 assert.equal(result.groups[0].memberScopedCharacterIds.length,size);
 assert.equal(result.groups[0].status,"reviewed-continuity");
 assert.equal(result.counts.linkedCharacters,size);
});

test("rejects review evidence whose document or revision does not match the character",()=>{
 const badDocument={...link("d1","a","b","same-entity"),evidence:[evidenceFor("other"),evidenceFor("doc1")]};
 assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([badDocument])}),/no corresponde al proyecto/u);
 const badRevision={...link("d1","a","b","same-entity"),evidence:[evidenceFor("doc0"),{...evidenceFor("doc1"),revision:2}]};
 assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([badRevision])}),/no corresponde al proyecto/u);
 const badRange={...link("d1","a","b","same-entity"),evidence:[{...evidenceFor("doc0"),end:2},evidenceFor("doc1")]};
 assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([badRange])}),/no corresponde al proyecto/u);
});

test("rejects unsupported identity review versions and inconsistent declared counts",()=>{
 const valid=review([link("d1","a","b","same-entity")]);
 assert.throws(()=>buildNarrativeIdentityContinuity({work,review:{...valid,version:"9.9.9"}}),/versión del informe/u);
 assert.throws(()=>buildNarrativeIdentityContinuity({work,review:{...valid,counts:{...valid.counts,sameEntity:0}}}),/contadores del informe/u);
 assert.throws(()=>buildNarrativeIdentityContinuity({work,review:{...valid,counts:{...valid.counts,undetermined:1}}}),/contadores del informe/u);
});
