import test from "node:test";
import assert from "node:assert/strict";
import {linkMultilingualCuesToPropositionScopes} from "../dist/multilingual-proposition-cue-linker.js";
const fixtureOrigin="synthetic_test";
function snapshot(text,language="es"){return {projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"};}
function evidence(s,start,end){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("links Spanish negation to an explicitly supplied scope without interpreting it",()=>{const s=snapshot("Ana no vino.");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});assert.equal(r.links.length,1);assert.equal(r.links[0].kind,"negation");assert.equal(r.links[0].scopeMatch,"contained-in-scope");assert.equal(r.links[0].interpretationStatus,"not-interpreted");});
test("links modality candidates while preserving categories",()=>{const s=snapshot("Ana puede venir. Ana debe salir.");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,16)},{propositionId:"p2",scopeEvidence:evidence(s,17,s.text.length)}]});assert.ok(r.links.some(x=>x.kind==="possibility"&&x.propositionId==="p1"));assert.ok(r.links.some(x=>x.kind==="obligation"&&x.propositionId==="p2"));});
test("does not attach a cue outside any explicit scope",()=>{const s=snapshot("Ana no vino. Luis llegó.");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p2",scopeEvidence:evidence(s,13,s.text.length)}]});assert.equal(r.links.length,0);assert.equal(r.counts.unmatchedCandidates,1);});
test("marks a cue crossing a scope boundary for review",()=>{const s=snapshot("Ana no vino.");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,5,7)}]});assert.equal(r.links[0].scopeMatch,"intersects-scope-boundary");});
test("preserves overlapping scopes instead of choosing one",()=>{const s=snapshot("Ana no vino.");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,12)},{propositionId:"p2",scopeEvidence:evidence(s,4,12)}]});assert.equal(r.links.length,2);});
test("rejects scope evidence from a different snapshot",()=>{const s=snapshot("Ana no vino.");assert.throws(()=>linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:{...evidence(s,0,12),revision:2}}]}));});
test("rejects duplicate proposition identifiers",()=>{const s=snapshot("Ana no vino.");const e=evidence(s,0,12);assert.throws(()=>linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:e},{propositionId:"p1",scopeEvidence:e}]}));});
test("rejects undetermined language instead of guessing",()=>{const s=snapshot("No text.","und");assert.throws(()=>linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[]}));});

test("preserves cross-category ambiguity when modality cues are linked to a proposition",()=>{const s=snapshot("May arrive tomorrow.","en");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const may=r.links.filter(x=>x.lexeme.toLowerCase()==="may");assert.equal(may.length,2);assert.ok(may.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));});

test("propagates possible discourse-initial signal without changing interpretation status",()=>{const s=snapshot("No, gracias.");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});assert.equal(r.links[0].contextSignal,"sentence-initial-discourse-marker-possible");assert.equal(r.links[0].interpretationStatus,"not-interpreted");});

test("propagates internal-word ambiguity through proposition linking",()=>{const s=snapshot("この道は危ない。","ja");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const hit=r.links.find(x=>x.lexeme==="ない");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");assert.equal(hit.interpretationStatus,"not-interpreted");});

test("propagates modality internal-word context requirement",()=>{const s=snapshot("可能性がある。","ja");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const hit=r.links.find(x=>x.lexeme==="可能");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");});

test("propagates known non-modal homograph risk through proposition linking",()=>{const s=snapshot("The can is on the shelf.","en");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const hit=r.links.find(x=>x.lexeme.toLowerCase()==="can");assert.ok(hit);assert.equal(hit.lexicalContextRisk,"known-nonmodal-homograph-possible");assert.equal(hit.interpretationStatus,"not-interpreted");});

test("preserves Turkish suffix morphology through proposition linking",()=>{const s=snapshot("Eve gitmeli.","tr");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const hit=r.links.find(x=>x.lexeme==="meli");assert.ok(hit);assert.equal(hit.cueMorphology,"suffix-form");assert.equal(hit.interpretationStatus,"not-interpreted");});
test("marks ordinary modality forms as lexical through proposition linking",()=>{const s=snapshot("Beklemek gerekir.","tr");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const hit=r.links.find(x=>x.lexeme==="gerekir");assert.ok(hit);assert.equal(hit.cueMorphology,"lexical-form");});

test("keeps Spanish puede categories on the same exact evidence span",()=>{const s=snapshot("Puede venir.");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const hits=r.links.filter(x=>x.lexeme==="Puede");assert.equal(hits.length,2);assert.equal(new Set(hits.map(x=>x.kind)).size,2);assert.equal(new Set(hits.map(x=>x.evidence.start+":"+x.evidence.end+":"+x.evidence.excerpt)).size,1);assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"&&x.interpretationStatus==="not-interpreted"));});
test("keeps Chinese 可以 possibility and permission as same-span linked candidates",()=>{const s=snapshot("你可以来。","zh");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,0,s.text.length)}]});const hits=r.links.filter(x=>x.lexeme==="可以");assert.deepEqual(new Set(hits.map(x=>x.kind)),new Set(["possibility","permission"]));assert.equal(new Set(hits.map(x=>x.evidence.start+":"+x.evidence.end)).size,1);assert.ok(hits.every(x=>x.matchContext==="word-internal-context-required"));});


test("rejects scope boundaries that split a supplementary Unicode character",()=>{
 const s=snapshot("😀 Ana no vino.");
 const whole=evidence(s,0,s.text.length);
 assert.doesNotThrow(()=>linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:whole}]}));
 assert.throws(()=>linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"p1",scopeEvidence:evidence(s,1,s.text.length)}]}),/scopeEvidence no coincide/);
});
test("rejects candidate-by-scope work above the comparison budget",()=>{const s=snapshot("no ".repeat(2_500));const scopes=Array.from({length:2_500},(_,i)=>({propositionId:"p"+i,scopeEvidence:evidence(s,0,s.text.length)}));assert.throws(()=>linkMultilingualCuesToPropositionScopes({snapshot:s,scopes}),/5\.000\.000 de comparaciones/u);});
test("rejects excessive explicit proposition scope inventories before linking",()=>{const s=snapshot("Ana no vino.");const scopes=Array.from({length:5_001},(_,i)=>({propositionId:"p"+i,scopeEvidence:evidence(s,0,s.text.length)}));assert.throws(()=>linkMultilingualCuesToPropositionScopes({snapshot:s,scopes}),/fuera de límites/u);});

test("link identifiers serialize candidate and proposition identities as an unambiguous tuple",()=>{
 const s=snapshot("Ana no vino.");
 const scopes=[
  {propositionId:"document:revision:proposition:one",scopeEvidence:evidence(s,0,s.text.length)},
  {propositionId:"document:revision:proposition:two",scopeEvidence:evidence(s,0,s.text.length)}
 ];
 const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes});
 assert.equal(new Set(r.links.map(x=>x.linkId)).size,r.links.length);
 for(const link of r.links){
  const tuple=JSON.parse(link.linkId);
  assert.equal(tuple.length,2);assert.equal(tuple[1],link.propositionId);
 }
});
