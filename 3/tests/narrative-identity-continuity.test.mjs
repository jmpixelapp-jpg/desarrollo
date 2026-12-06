import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeIdentityContinuity } from "../dist/index.js";
const work={projectId:"p",characters:["a","b","c","d"].map((id,i)=>({scopedCharacterId:id,sourceCharacterId:id,documentId:"doc"+i,revision:1,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"}))};
const link=(decisionId,left,right,status)=>({decisionId,leftScopedCharacterId:left,rightScopedCharacterId:right,leftDocumentId:work.characters.find(c=>c.scopedCharacterId===left)?.documentId??"missing",rightDocumentId:work.characters.find(c=>c.scopedCharacterId===right)?.documentId??"missing",status,reviewerId:"r",reviewReference:"ticket",evidence:[{},{}],reviewStatus:"human-review-declared"});
const review=(links)=>({projectId:"p",links});
test("connects only explicit same-entity decisions and preserves source IDs",()=>{const r=buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","same-entity")])});const g=r.groups.find(x=>x.memberScopedCharacterIds.includes("a"));assert.deepEqual(g.memberScopedCharacterIds,["a","b"]);assert.equal(g.status,"reviewed-continuity");assert.equal(r.counts.unlinkedCharacters,2);});
test("marks a component conflicted when a different-entities decision contradicts its accepted path",()=>{const r=buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","same-entity"),link("d2","b","c","same-entity"),link("d3","a","c","different-entities")])});const g=r.groups.find(x=>x.memberScopedCharacterIds.includes("a"));assert.equal(g.status,"identity-conflict");assert.deepEqual(g.conflictingDecisionIds,["d3"]);});
test("keeps undetermined decisions outside continuity groups",()=>{const r=buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","undetermined")])});assert.equal(r.counts.unlinkedCharacters,4);assert.deepEqual(r.unresolvedDecisionIds,["d1"]);});
test("rejects references to characters absent from the work context",()=>{assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([link("d1","a","missing","same-entity")])}),/personaje ausente/u);});
test("rejects duplicate pairs in a review report",()=>{assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([link("d1","a","b","same-entity"),link("d2","b","a","same-entity")])}),/mismo par/u);});
test("rejects duplicated character IDs and mismatched document endpoints",()=>{const duplicateWork={projectId:"p",characters:[work.characters[0],work.characters[0]]};assert.throws(()=>buildNarrativeIdentityContinuity({work:duplicateWork,review:review([])}),/IDs de personaje duplicados/u);const bad={...link("d1","a","b","same-entity"),leftDocumentId:"wrong"};assert.throws(()=>buildNarrativeIdentityContinuity({work,review:review([bad])}),/extremos documentales/u);});


test("handles a long descending identity chain without recursive stack growth", () => {
  const size = 12000;
  const characters = Array.from({ length: size }, (_, index) => {
    const id = "person-" + String(size - index).padStart(5, "0");
    return {
      scopedCharacterId: id,
      sourceCharacterId: id,
      documentId: "doc-" + index,
      revision: 1,
      cooccurringEventIds: [],
      sourceImpactIds: [],
      targetImpactIds: [],
      identityStatus: "not-cross-document-verified"
    };
  });
  const links = Array.from({ length: size - 1 }, (_, index) => {
    const left = characters[index];
    const right = characters[index + 1];
    return {
      decisionId: "decision-" + index,
      leftScopedCharacterId: left.scopedCharacterId,
      rightScopedCharacterId: right.scopedCharacterId,
      leftDocumentId: left.documentId,
      rightDocumentId: right.documentId,
      status: "same-entity",
      reviewerId: "reviewer",
      reviewReference: "review-batch",
      evidence: [{}, {}],
      reviewStatus: "human-review-declared"
    };
  });
  const result = buildNarrativeIdentityContinuity({
    work: { projectId: "p", characters },
    review: { projectId: "p", links }
  });
  assert.equal(result.groups.length, 1);
  assert.equal(result.groups[0].memberScopedCharacterIds.length, size);
  assert.equal(result.groups[0].status, "reviewed-continuity");
});


test("orders identity groups with locale-independent Unicode comparison",()=>{
 const characters=["ä","Z","a"].map((id,index)=>({scopedCharacterId:id,sourceCharacterId:id,documentId:"unicode-doc-"+index,revision:1,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"}));
 const result=buildNarrativeIdentityContinuity({work:{projectId:"p",characters},review:review([])});
 assert.deepEqual(result.groups.map(group=>group.groupId),["identity-group:Z","identity-group:a","identity-group:ä"]);
});
