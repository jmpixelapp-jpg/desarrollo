import test from "node:test";
import assert from "node:assert/strict";
import {linkMultilingualCuesToPropositionScopes,__testOnlyFindIntersectingScopeIndexes} from "../dist/multilingual-proposition-cue-linker.js";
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

test("indexes proposition scope overlaps across large documents without losing matches",()=>{
 const count=800;
 const sentence="No vino.";
 const text=Array.from({length:count},()=>sentence).join(" ");
 const s=snapshot(text);
 const scopes=Array.from({length:count},(_,index)=>{
  const start=index*(sentence.length+1);
  return {propositionId:"prop-"+index,scopeEvidence:evidence(s,start,start+sentence.length)};
 });
 const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes});
 assert.equal(r.counts.scopes,count);
 assert.equal(r.counts.negation,count);
 assert.equal(r.counts.contained,count);
 assert.equal(r.counts.boundary,0);
 assert.equal(r.counts.unmatchedCandidates,0);
 assert.equal(r.links.length,count);
 assert.ok(r.links.every((link,index)=>link.propositionId==="prop-"+index&&link.scopeMatch==="contained-in-scope"));
});

test("finds scopes in both interval-tree subtrees when a multiword cue spans the center",()=>{const s=snapshot("es posible","es");const r=linkMultilingualCuesToPropositionScopes({snapshot:s,scopes:[{propositionId:"left",scopeEvidence:evidence(s,0,4)},{propositionId:"middle",scopeEvidence:evidence(s,4,8)},{propositionId:"right",scopeEvidence:evidence(s,8,10)}]});const links=r.links.filter(x=>x.lexeme==="es posible");assert.deepEqual(links.map(x=>x.propositionId).sort(),["left","middle","right"]);assert.equal(links.length,3);});

test("interval-tree queries match a brute-force oracle across nested and crossing ranges",()=>{
 const fixtures=[
  {scopes:[{start:0,end:2},{start:2,end:4},{start:4,end:6}],queries:[[1,5],[2,4],[0,6]]},
  {scopes:[{start:0,end:100},{start:10,end:90},{start:20,end:80},{start:30,end:70}],queries:[[45,55],[0,1],[99,100],[70,75]]},
  {scopes:Array.from({length:64},(_,i)=>({start:i*3,end:i*3+17})),queries:[[40,150],[0,200],[90,91],[175,220]]}
 ];
 for(const fixture of fixtures)for(const [start,end] of fixture.queries){
  const expected=fixture.scopes.map((scope,index)=>({scope,index})).filter(({scope})=>scope.start<end&&start<scope.end).map(({index})=>index);
  assert.deepEqual(__testOnlyFindIntersectingScopeIndexes(fixture.scopes,start,end),expected);
 }
});
