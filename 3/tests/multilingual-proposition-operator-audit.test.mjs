import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualPropositionOperators} from "../dist/multilingual-proposition-operator-audit.js";
const fixtureOrigin="synthetic_test";
function snap(text){return {projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"};}
function ev(s,start,end){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("pairs contained negation and modality cues without semantic resolution",()=>{const s=snap("Ana no puede venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs.length,2);assert.ok(r.pairs.every(pair=>pair.modality.evidence.excerpt==="puede"));assert.equal(r.pairs[0].relationStatus,"co-occurrence-only-not-semantic-scope");assert.equal(r.pairs[0].semanticScope,"unresolved");});
test("records negation before modality as textual order only",()=>{const s=snap("Ana no puede venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs[0].textOrder,"negation-before-modality");});
test("records modality before negation without deciding interpretation",()=>{const s=snap("Ana puede no venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs[0].textOrder,"modality-before-negation");assert.equal(r.pairs[0].semanticScope,"unresolved");});
test("does not pair cues from separate explicit proposition spans",()=>{const s=snap("Ana no vino. Luis puede venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,12)},{propositionId:"p2",scopeEvidence:ev(s,13,s.text.length)}]});assert.equal(r.pairs.length,0);assert.equal(r.counts.negationOnly,1);assert.equal(r.counts.modalityOnly,1);});
test("boundary-crossing cues are not used to form pairs",()=>{const s=snap("Ana no puede venir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,5,19)}]});assert.equal(r.pairs.length,0);assert.ok(r.counts.boundaryLinks>0);});
test("supports a second language without translation",()=>{const s={...snap("He must not go."),language:"en"};const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs.length,1);});
test("preserves multiple modality candidates as distinct pairs",()=>{const s=snap("Ana no puede y debe salir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.ok(r.pairs.length>=2);assert.ok(r.pairs.every(p=>p.pairingBasis==="cartesian-cooccurrence-not-operator-pairing"));assert.equal(r.counts.cooccurrenceCombinations,r.pairs.length);});
test("rejects scope evidence that does not match exact source text",()=>{const s=snap("Ana no puede venir.");assert.throws(()=>auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:{...ev(s,0,19),excerpt:"altered"}}]}));});
test("rejects duplicate proposition identifiers",()=>{const s=snap("Ana no puede venir.");const e=ev(s,0,s.text.length);assert.throws(()=>auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:e},{propositionId:"p1",scopeEvidence:e}]}));});

test("labels every multi-cue combination as cooccurrence rather than operator pairing",()=>{const s=snap("Ana no puede y debe salir.");const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.ok(r.pairs.length>1);for(const pair of r.pairs){assert.equal(pair.pairingBasis,"cartesian-cooccurrence-not-operator-pairing");assert.equal(pair.semanticScope,"unresolved");assert.equal(pair.relationStatus,"co-occurrence-only-not-semantic-scope");}});

test("does not count discourse-initial No thanks as a propositional negation operator",()=>{const s={...snap("No, gracias."),language:"en"};const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.pairs.length,0);assert.equal(r.counts.discourseMarkedNegationCues,1);assert.equal(r.counts.negationOnly,0);});
test("keeps propositional No vino eligible for negation audit",()=>{const s={...snap("No vino."),language:"es"};const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});assert.equal(r.counts.discourseMarkedNegationCues,0);assert.equal(r.counts.negationOnly,1);});

test("preserves cross-category alternatives on the same modal surface span",()=>{const s={...snap("Ela não pode sair."),language:"pt"};const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});const sameSpan=r.pairs.filter(p=>p.modality.evidence.excerpt==="pode");assert.deepEqual(new Set(sameSpan.map(p=>p.modality.kind)),new Set(["possibility","permission"]));assert.equal(sameSpan.length,2);assert.ok(sameSpan.every(p=>p.modality.categoryAmbiguity==="cross-category-ambiguous"));assert.ok(sameSpan.every(p=>p.semanticScope==="unresolved"));});


test("exposes standalone cue links even when no negation-modality pair exists",()=>{
 const s={...snap("Ela pode entrar."),language:"pt"};
 const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});
 assert.equal(r.pairs.length,0);
 const modal=r.cueLinks.filter(link=>link.evidence.excerpt==="pode");
 assert.deepEqual(new Set(modal.map(link=>link.kind)),new Set(["possibility","permission"]));
 assert.ok(modal.every(link=>link.scopeMatch==="contained-in-scope"));
 assert.ok(modal.every(link=>link.interpretationStatus==="not-interpreted"));
});

test("exposes standalone cue links even when no negation-modality pair exists",()=>{
 const s={...snap("Ela pode entrar."),language:"pt"};
 const r=auditMultilingualPropositionOperators({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}]});
 assert.equal(r.pairs.length,0);
 const modal=r.cueLinks.filter(link=>link.evidence.excerpt==="pode");
 assert.deepEqual(new Set(modal.map(link=>link.kind)),new Set(["possibility","permission"]));
 assert.ok(modal.every(link=>link.scopeMatch==="contained-in-scope"));
 assert.ok(modal.every(link=>link.interpretationStatus==="not-interpreted"));
});

test("caps Cartesian cooccurrence expansion instead of returning a truncated audit",()=>{
 const text=Array.from({length:450},()=>"No puede.").join(" ");
 const s=snap(text);
 assert.throws(()=>auditMultilingualPropositionOperators({snapshot:s,scopes:[
  {propositionId:"p1",scopeEvidence:ev(s,0,s.text.length)}
 ]}),/100\.000 combinaciones/u);
});
