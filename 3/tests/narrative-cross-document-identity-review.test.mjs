import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeCrossDocumentIdentityReviews } from "../dist/index.js";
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
