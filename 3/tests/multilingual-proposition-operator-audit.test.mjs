import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualPropositionOperators} from "../dist/multilingual-proposition-operator-audit.js";
const fixtureOrigin="synthetic_test";
function snap(text){return {projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"};}
function ev(s,start,end){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("pairs contained negation and modality cues without semantic resolution",()=>{const s=snap("Ana no debe venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs.length,1);assert.equal(r.pairs[0].relationStatus,"co-occurrence-only-not-semantic-scope");assert.equal(r.pairs[0].semanticScope,"unresolved");});
test("records negation before modality as textual order only",()=>{const s=snap("Ana no debe venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs[0].textOrder,"negation-before-modality");});
test("records modality before negation without deciding interpretation",()=>{const s=snap("Ana debe no venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs[0].textOrder,"modality-before-negation");assert.equal(r.pairs[0].semanticScope,"unresolved");});
test("does not pair cues from separate explicit proposition spans",()=>{const s=snap("Ana no vino. Luis quizá viene.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,12)},{propositionId:"p2",scopeEvidence:ev(s,13,s.text.length)}]});assert.equal(r.pairs.length,0);assert.equal(r.counts.negationOnly,1);assert.equal(r.counts.modalityOnly,1);});
test("boundary-crossing cues are not used to form pairs",()=>{const s=snap("Ana no debe venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,5,18)}]});assert.equal(r.pairs.length,0);assert.ok(r.counts.boundaryLinks>0);});
test("supports a second language without translation",()=>{const s={...snap("He should not go."),language:"en"};const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs.length,1);});
test("preserves multiple modality candidates as distinct pairs",()=>{const s=snap("Ana no tal vez salir y quizá volver.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.ok(r.pairs.length>=2);assert.ok(r.pairs.every(p=>p.pairingBasis==="cartesian-cooccurrence-not-operator-pairing"));assert.equal(r.counts.cooccurrenceCombinations,r.pairs.length);});
test("rejects scope evidence that does not match exact source text",()=>{const s=snap("Ana no debe venir.");assert.throws(()=>auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:{...ev(s,0,19),excerpt:"altered"}}]}));});
test("rejects duplicate proposition identifiers",()=>{const s=snap("Ana no debe venir.");const e=ev(s,0,s.text.length);assert.throws(()=>auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:e},{propositionId:"p1",scopeEvidence:e}]}));});

test("labels every multi-cue combination as cooccurrence rather than operator pairing",()=>{const s=snap("Ana no tal vez salir y quizá volver.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.ok(r.pairs.length>1);for(const pair of r.pairs){assert.equal(pair.pairingBasis,"cartesian-cooccurrence-not-operator-pairing");assert.equal(pair.semanticScope,"unresolved");assert.equal(pair.relationStatus,"co-occurrence-only-not-semantic-scope");}});

test("does not count discourse-initial No thanks as a propositional negation operator",()=>{const s={...snap("No, gracias."),language:"en"};const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs.length,0);assert.equal(r.counts.discourseMarkedNegationCues,1);assert.equal(r.counts.negationOnly,0);});
test("keeps propositional No vino eligible for negation audit",()=>{const s={...snap("No vino."),language:"es"};const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.counts.discourseMarkedNegationCues,0);assert.equal(r.counts.negationOnly,1);});

test("preserves ambiguous cue membership across overlapping explicit proposition scopes",()=>{
 const s=snap("Ana no debe venir.");
 const scopes=[
  {propositionId:"wide",scopeEvidence:ev(s,0,s.text.length)},
  {propositionId:"narrow",scopeEvidence:ev(s,4,s.text.length)}
 ];
 const r=auditMultilingualPropositionOperators({snapshot:s,scopes});
 assert.equal(r.pairs.length,2);
 assert.deepEqual([...new Set(r.pairs.map(p=>p.propositionId))].sort(),["narrow","wide"]);
 assert.ok(r.pairs.every(p=>p.semanticScope==="unresolved"));
 assert.ok(r.pairs.every(p=>p.pairingBasis==="cartesian-cooccurrence-not-operator-pairing"));
});

test("operator pair identifiers use collision-safe tuple serialization",()=>{
 const s=snap("Ana no puede y debe salir.");
 const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p:1",scopeEvidence:ev(s,0,s.text.length)}]});
 assert.equal(new Set(r.pairs.map(p=>p.pairId)).size,r.pairs.length);
 assert.ok(r.pairs.every(p=>{const tuple=JSON.parse(p.pairId);return Array.isArray(tuple)&&tuple.length===3&&tuple[0]==="p:1";}));
});

test("cue links remain stable when overlapping proposition scopes arrive in a different order",()=>{
 const s=snap("Ana no debe venir.");
 const scopes=[
  {propositionId:"wide",scopeEvidence:ev(s,0,s.text.length)},
  {propositionId:"narrow",scopeEvidence:ev(s,4,s.text.length)}
 ];
 const first=auditMultilingualPropositionOperators({snapshot:s,scopes});
 const second=auditMultilingualPropositionOperators({snapshot:s,scopes:[...scopes].reverse()});
 assert.deepEqual(second.pairs,first.pairs);
 assert.deepEqual(second.counts,first.counts);
});


test("does not promote cross-category ambiguous puede to a negation-modality combination",()=>{
 const s=snap("Ana no puede venir.");
 const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});
 assert.equal(r.pairs.length,0);
 assert.equal(r.counts.negationOnly,1);
 assert.equal(r.counts.modalityOnly,0);
});
test("caps Cartesian operator cooccurrence expansion before allocating pair records",()=>{const s=snap("no debe ".repeat(320));assert.throws(()=>auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"large",scopeEvidence:ev(s,0,s.text.length)}]}),/límite de 100\.000/u);});
