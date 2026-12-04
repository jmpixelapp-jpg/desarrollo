import test from "node:test";
import assert from "node:assert/strict";
import { MAX_NARRATIVE_CROSS_DOCUMENT_IDENTITY_DECISIONS, auditNarrativeCrossDocumentIdentityReviews, auditNarrativeCrossDocumentIdentityReviewConsensus } from "../dist/index.js";
const snap=(documentId,text,revision=1)=>({projectId:"p",documentId,revision,language:"es",text,sourceFormat:"txt"});
const ev=(documentId,text,revision=1)=>({projectId:"p",documentId,revision,start:0,end:text.length,excerpt:text});
const work={projectId:"p",characters:[
 {scopedCharacterId:"c1@1::ana",sourceCharacterId:"ana",documentId:"c1",revision:1,cooccurringEventIds:["e1"],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"},
 {scopedCharacterId:"c2@1::ana",sourceCharacterId:"ana",documentId:"c2",revision:1,cooccurringEventIds:["e2"],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"}]};
const decision=(status="same-entity")=>({decisionId:"d1",leftScopedCharacterId:"c1@1::ana",rightScopedCharacterId:"c2@1::ana",status,decisionSource:"human",reviewerId:"reviewer-1",reviewReference:"ticket-42",leftEvidence:ev("c1","Ana llega."),rightEvidence:ev("c2","Ana regresa.")});
test("records a human-reviewed identity link with two exact document evidences",()=>{const r=auditNarrativeCrossDocumentIdentityReviews({work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[decision()]});assert.equal(r.counts.sameEntity,1);assert.equal(r.links[0].reviewStatus,"human-review-declared");assert.equal(r.links[0].evidence.length,2);});
test("preserves different and undetermined decisions as distinct states",()=>{const work3={projectId:"p",characters:[...work.characters,{scopedCharacterId:"c3@1::ana",sourceCharacterId:"ana",documentId:"c3",revision:1,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"not-cross-document-verified"}]};const d1=decision("different-entities");const d2={...decision("undetermined"),decisionId:"d2",rightScopedCharacterId:"c3@1::ana",rightEvidence:ev("c3","Ana aparece.")};const r=auditNarrativeCrossDocumentIdentityReviews({work:work3,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa."),snap("c3","Ana aparece.")],decisions:[d1,d2]});assert.equal(r.counts.differentEntities,1);assert.equal(r.counts.undetermined,1);});
test("rejects evidence that does not match the exact revision text",()=>{const d=decision();d.rightEvidence=ev("c2","Texto inventado");assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[d]}),/no coincide/u);});
test("rejects same-document and unknown-character decisions",()=>{const sameWork={projectId:"p",characters:[work.characters[0],{...work.characters[1],documentId:"c1"}]};assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work:sameWork,snapshots:[snap("c1","Ana llega.")],decisions:[decision()]}),/documentos distintos/u);const d=decision();d.rightScopedCharacterId="missing";assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[d]}),/no está/u);});
test("rejects reversed duplicate pairs, duplicate decision identifiers and missing exact snapshots",()=>{const d=decision();assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[d,{...d,decisionId:"d2",leftScopedCharacterId:d.rightScopedCharacterId,rightScopedCharacterId:d.leftScopedCharacterId}]}),/par de personajes ya tiene/u);assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[d,{...d,decisionId:"d1",leftScopedCharacterId:d.rightScopedCharacterId,rightScopedCharacterId:"c3@1::ana"}]}),/decisionId duplicado/u);assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots:[snap("c1","Ana llega.")],decisions:[decision()]}),/Falta el snapshot/u);});
test("requires the decision source to be explicitly declared human",()=>{const d={...decision(),decisionSource:"automatic"};assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[d]}),/debe declarar/u);});

test("rejects identity evidence offsets that split UTF-16 surrogate pairs",()=>{
 const snapshots=[snap("c1","A😀B"),snap("c2","A😀B")];
 const splitAtStart=decision();
 splitAtStart.leftEvidence={...ev("c1","A😀B"),start:2,end:3,excerpt:String.fromCharCode(0xde00)};
 assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots,decisions:[splitAtStart]}),/par sustituto UTF-16/u);
 const splitAtEnd=decision();
 splitAtEnd.leftEvidence={...ev("c1","A😀B"),start:1,end:2,excerpt:String.fromCharCode(0xd83d)};
 assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({work,snapshots,decisions:[splitAtEnd]}),/par sustituto UTF-16/u);
});

test("accepts identity evidence spanning a complete UTF-16 surrogate pair",()=>{
 const snapshots=[snap("c1","A😀B"),snap("c2","A😀B")];
 const d=decision();
 d.leftEvidence={projectId:"p",documentId:"c1",revision:1,start:1,end:3,excerpt:"😀"};
 d.rightEvidence={projectId:"p",documentId:"c2",revision:1,start:1,end:3,excerpt:"😀"};
 const report=auditNarrativeCrossDocumentIdentityReviews({work,snapshots,decisions:[d]});
 assert.equal(report.counts.sameEntity,1);
 assert.equal(report.links[0].evidence[0].excerpt,"😀");
});


test("requires two independent reviewers before declaring cross-document identity consensus",()=>{
 const second={...decision(),decisionId:"d2",reviewerId:"reviewer-2",reviewReference:"ticket-43"};
 const report=auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[decision(),second]
 });
 assert.equal(report.version,"0.1.0");
 assert.equal(report.counts.pairCount,1);
 assert.equal(report.counts.consensusSameEntity,1);
 assert.equal(report.counts.pendingIndependentReview,0);
 assert.equal(report.pairs[0].reviewerCount,2);
 assert.equal(report.pairs[0].requiredReviewerCount,2);
 assert.equal(report.pairs[0].status,"consensus-same-entity");
 assert.equal(report.pairs[0].entityMergeAllowed,false);
 assert.deepEqual(report.pairs[0].decisions.map(item=>item.reviewerId),["reviewer-1","reviewer-2"]);
});

test("keeps a single cross-document identity review pending a second independent reviewer",()=>{
 const report=auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[decision()]
 });
 assert.equal(report.pairs[0].status,"pending-independent-review");
 assert.equal(report.pairs[0].reviewerCount,1);
 assert.equal(report.counts.pendingIndependentReview,1);
 assert.equal(report.counts.consensusSameEntity,0);
 assert.equal(report.pairs[0].entityMergeAllowed,false);
});

test("does not resolve reviewer disagreement by majority vote",()=>{
 const second={...decision("different-entities"),decisionId:"d2",reviewerId:"reviewer-2",reviewReference:"ticket-43"};
 const third={...decision("same-entity"),decisionId:"d3",reviewerId:"reviewer-3",reviewReference:"ticket-44"};
 const report=auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],
  decisions:[decision(),second,third]
 });
 assert.equal(report.pairs[0].reviewerCount,3);
 assert.equal(report.pairs[0].status,"requires-adjudication");
 assert.equal(report.counts.requiresAdjudication,1);
 assert.equal(report.counts.consensusSameEntity,0);
 assert.ok(report.limitations.some(item=>item.includes("no se resuelve por mayoría")));
});

test("normalizes reversed character-pair order while preserving evidence alignment",()=>{
 const first=decision();
 const reversed={
  ...decision(),
  decisionId:"d2",
  reviewerId:"reviewer-2",
  reviewReference:"ticket-43",
  leftScopedCharacterId:first.rightScopedCharacterId,
  rightScopedCharacterId:first.leftScopedCharacterId,
  leftEvidence:first.rightEvidence,
  rightEvidence:first.leftEvidence
 };
 const report=auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[first,reversed]
 });
 const pair=report.pairs[0];
 assert.equal(pair.leftScopedCharacterId,"c1@1::ana");
 assert.equal(pair.rightScopedCharacterId,"c2@1::ana");
 assert.equal(pair.decisions[1].evidence[0].documentId,"c1");
 assert.equal(pair.decisions[1].evidence[0].excerpt,"Ana llega.");
 assert.equal(pair.decisions[1].evidence[1].documentId,"c2");
 assert.equal(pair.decisions[1].evidence[1].excerpt,"Ana regresa.");
});

test("requires distinct reviewer identifiers for the same unordered character pair",()=>{
 const duplicateReviewer={...decision(),decisionId:"d2",reviewerId:"reviewer-1",reviewReference:"ticket-43"};
 assert.throws(()=>auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],
  decisions:[decision(),duplicateReviewer]
 }),/Un mismo revisor no puede emitir dos decisiones/u);
});

test("preserves an unanimous undetermined result without converting it to different entities",()=>{
 const first=decision("undetermined");
 const second={...decision("undetermined"),decisionId:"d2",reviewerId:"reviewer-2",reviewReference:"ticket-43"};
 const report=auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[first,second]
 });
 assert.equal(report.pairs[0].status,"consensus-undetermined");
 assert.equal(report.counts.consensusUndetermined,1);
 assert.equal(report.counts.consensusDifferentEntities,0);
});

test("consensus audit validates exact snapshot revisions and evidence offsets",()=>{
 const first=decision();
 const second={...decision(),decisionId:"d2",reviewerId:"reviewer-2",reviewReference:"ticket-43"};
 const wrongRevision=snap("c2","Ana regresa.",2);
 assert.throws(()=>auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),wrongRevision],decisions:[first,second]
 }),/Falta el snapshot exacto/u);
});


test("orders identity consensus deterministically without host locale collation",()=>{
 const first={...decision(),reviewerId:"reviewer-Z"};
 const second={...decision(),decisionId:"d2",reviewerId:"reviewer-a",reviewReference:"ticket-43"};
 const third={...decision(),decisionId:"d3",reviewerId:"reviewer-Á",reviewReference:"ticket-44"};
 const snapshots=[snap("c1","Ana llega."),snap("c2","Ana regresa.")];
 const forward=auditNarrativeCrossDocumentIdentityReviewConsensus({work,snapshots,decisions:[first,second,third]});
 const reverse=auditNarrativeCrossDocumentIdentityReviewConsensus({work,snapshots,decisions:[third,second,first]});
 assert.deepEqual(forward.pairs,reverse.pairs);
 assert.deepEqual(forward.pairs[0].decisions.map(item=>item.reviewerId),[
  "reviewer-Z","reviewer-a","reviewer-Á"
 ]);
});


test("copies and freezes identity evidence so later caller mutation cannot rewrite an audit report",()=>{
 const singleDecision=decision();
 const single=auditNarrativeCrossDocumentIdentityReviews({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[singleDecision]
 });
 singleDecision.leftEvidence.excerpt="Texto alterado después de la auditoría.";
 singleDecision.leftEvidence.start=5;
 assert.equal(single.links[0].evidence[0].excerpt,"Ana llega.");
 assert.equal(single.links[0].evidence[0].start,0);
 assert.equal(Object.isFrozen(single.links[0].evidence[0]),true);

 const first=decision();
 const second={...decision(),decisionId:"d2",reviewerId:"reviewer-2",reviewReference:"ticket-43"};
 const consensus=auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[first,second]
 });
 second.rightEvidence.excerpt="También alterado después de la auditoría.";
 assert.equal(consensus.pairs[0].decisions[1].evidence[1].excerpt,"Ana regresa.");
 assert.equal(Object.isFrozen(consensus.pairs[0].decisions[1].evidence[1]),true);
});

test("freezes the complete cross-document consensus collection graph",()=>{
 const first=decision();
 const second={...decision(),decisionId:"d2",reviewerId:"reviewer-2",reviewReference:"ticket-43"};
 const report=auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[snap("c1","Ana llega."),snap("c2","Ana regresa.")],decisions:[first,second]
 });
 const pair=report.pairs[0];
 assert.equal(Object.isFrozen(report.pairs),true);
 assert.equal(Object.isFrozen(pair),true);
 assert.equal(Object.isFrozen(pair.decisions),true);
 assert.equal(Object.isFrozen(pair.decisions[0]),true);
 assert.equal(Object.isFrozen(pair.decisions[0].evidence),true);
 assert.equal(Object.isFrozen(pair.decisions[0].evidence[0]),true);
 assert.throws(()=>pair.decisions.push(pair.decisions[0]),TypeError);
 assert.throws(()=>{pair.decisions[0].reviewerId="forged-reviewer";},TypeError);
});

test("applies the same explicit decision budget to both identity audit entry points",()=>{
 const oversized=Array.from({length:MAX_NARRATIVE_CROSS_DOCUMENT_IDENTITY_DECISIONS+1},()=>decision());
 assert.throws(()=>auditNarrativeCrossDocumentIdentityReviews({
  work,snapshots:[],decisions:oversized
 }),/excede el presupuesto/u);
 assert.throws(()=>auditNarrativeCrossDocumentIdentityReviewConsensus({
  work,snapshots:[],decisions:oversized
 }),/excede el presupuesto/u);
});
