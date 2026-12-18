import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeCrossDocumentCharacterEvolution } from "../dist/narrative-cross-document-character-evolution.js";

const fixtureOrigin = "synthetic_test";
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));

const evidence=(documentId,revision,excerpt="x")=>({projectId:"p",documentId,revision,start:0,end:excerpt.length,excerpt});
function input(overrides={}){
 const work={version:"0.1.0",projectId:"p",documents:[{documentId:"d1",revision:1},{documentId:"d2",revision:1}],characters:[]};
 const continuity={version:"0.1.0",projectId:"p",groups:[
  {groupId:"g",memberScopedCharacterIds:["d1@1::a","d2@1::a"],status:"reviewed-continuity"},
  {groupId:"u",memberScopedCharacterIds:["d1@1::b"],status:"unlinked"},
  {groupId:"c",memberScopedCharacterIds:["d1@1::c","d2@1::c"],status:"identity-conflict"}]};
 const eventState={version:"0.1.0",projectId:"p",events:[
  {eventId:"e1",evidence:evidence("d1",1),facets:[{kind:"knowledge-observation",itemIds:["k"],characterIds:["g"],classification:"acquired",status:"supported",evidence:evidence("d1",1)}]},
  {eventId:"e2",evidence:evidence("d2",1),facets:[{kind:"action-review",itemIds:["a1"],characterIds:["a"],classification:"review",status:"review-required",evidence:evidence("d2",1)}]}
 ]};
 const result={work,continuity,eventState,documentOrders:[{documentId:"d1",revision:1,documentOrder:0},{documentId:"d2",revision:1,documentOrder:1}],...overrides};
 if(!overrides.work) result.work={...result.work,characters:result.continuity.groups.flatMap(group=>group.memberScopedCharacterIds.map(scopedCharacterId=>{
  const match=/^(.+)@(\d+)::(.+)$/.exec(scopedCharacterId);
  return {scopedCharacterId,documentId:match?.[1],revision:Number(match?.[2]),sourceCharacterId:match?.[3]};
 }))};
 return result;
}
test("1. enlaza facetas a continuidad revisada explícita",()=>{const r=buildNarrativeCrossDocumentCharacterEvolution(input());assert.equal(r.groups[0].facetCount,2);});
test("2. conserva orden editorial explícito",()=>{const r=buildNarrativeCrossDocumentCharacterEvolution(input());assert.deepEqual(r.groups[0].documents.map(x=>x.documentId),["d1","d2"]);});
test("3. excluye grupos singleton sin continuidad entre documentos",()=>{const r=buildNarrativeCrossDocumentCharacterEvolution(input());assert.equal(r.groups.some(x=>x.continuityGroupId==="u"),false);});
test("4. excluye grupos con conflicto de identidad",()=>{const r=buildNarrativeCrossDocumentCharacterEvolution(input());assert.equal(r.groups.some(x=>x.continuityGroupId==="c"),false);});
test("5. conserva estados de revisión y ambigüedad",()=>{const x=input();x.eventState.events[0].facets[0].status="ambiguous";const r=buildNarrativeCrossDocumentCharacterEvolution(x);assert.equal(r.counts.ambiguousFacets,1);assert.equal(r.counts.reviewRequiredFacets,1);});
test("6. no vincula por nombre ni coincidencia de texto",()=>{const x=input();x.eventState.events[1].facets[0].characterIds=["a-different-id"];const r=buildNarrativeCrossDocumentCharacterEvolution(x);assert.equal(r.groups[0].facetCount,1);});
test("7. rechaza orden documental incompleto o duplicado",()=>{const x=input();x.documentOrders.pop();assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x));});
test("8. rechaza evento duplicado",()=>{const x=input();x.eventState.events.push(x.eventState.events[0]);assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x));});


test("routes facets through an indexed set of eligible continuity groups", () => {
 const size = 6000;
 const groups = Array.from({length:size},(_,index)=>{
  const id = "g" + String(index).padStart(5,"0");
  return {groupId:id,memberScopedCharacterIds:["d1@1::c"+index,"d2@1::c"+index],status:"reviewed-continuity"};
 });
 const events = groups.map((group,index)=>({
  eventId:"event-"+index,
  evidence:evidence("d1",1),
  facets:[{kind:"knowledge-observation",itemIds:["item-"+index],characterIds:[group.groupId],classification:"known",status:"supported",evidence:evidence("d1",1)}]
 }));
 const result = buildNarrativeCrossDocumentCharacterEvolution({
  work:{version:"0.1.0",projectId:"p",documents:[{documentId:"d1",revision:1},{documentId:"d2",revision:1}],characters:groups.flatMap(group=>group.memberScopedCharacterIds.map(scopedCharacterId=>{const match=/^(.+)@(\\d+)::(.+)$/.exec(scopedCharacterId);return {scopedCharacterId,documentId:match?.[1],revision:Number(match?.[2]),sourceCharacterId:match?.[3]};}))},
  continuity:{version:"0.1.0",projectId:"p",groups},
  eventState:{version:"0.1.0",projectId:"p",events},
  documentOrders:[{documentId:"d1",revision:1,documentOrder:0},{documentId:"d2",revision:1,documentOrder:1}]
 });
 assert.equal(result.groups.length,size);
 assert.equal(result.counts.facets,size);
 assert.equal(result.groups[0].facetCount,1);
});


test("uses locale-independent ordinal ordering for Unicode group and event IDs",()=>{
 const ids=["ä","Z","a"];
 const groups=ids.map((id)=>({groupId:id,memberScopedCharacterIds:["d1@1::"+id,"d2@1::"+id],status:"reviewed-continuity"}));
 const events=ids.map((id)=>({eventId:id,evidence:evidence("d1",1),facets:[{kind:"knowledge-observation",itemIds:["item-"+id],characterIds:[id],classification:"known",status:"supported",evidence:evidence("d1",1)}]}));
 const x=input({continuity:{version:"0.1.0",projectId:"p",groups},eventState:{version:"0.1.0",projectId:"p",events}});
 const result=buildNarrativeCrossDocumentCharacterEvolution(x);
 assert.deepEqual(result.groups.map(group=>group.continuityGroupId),["Z","a","ä"]);
 const oneGroup=input({continuity:{version:"0.1.0",projectId:"p",groups:[{groupId:"Z",memberScopedCharacterIds:["d1@1::c","d2@1::c"],status:"reviewed-continuity"}]},eventState:{version:"0.1.0",projectId:"p",events:ids.map(id=>({eventId:id,evidence:evidence("d1",1),facets:[{kind:"knowledge-observation",itemIds:["item-"+id],characterIds:["Z"],classification:"known",status:"supported",evidence:evidence("d1",1)}]}))}});
 const oneGroupResult=buildNarrativeCrossDocumentCharacterEvolution(oneGroup);
 assert.deepEqual(oneGroupResult.groups[0].documents[0].facets.map(facet=>facet.eventId),["Z","a","ä"]);
});

test("rejects continuity groups that omit a source scoped character",()=>{
 const x=input();x.continuity={...x.continuity,groups:x.continuity.groups.slice(0,2)};
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x),/no particionan exactamente/u);
});
test("rejects a continuity group with a member absent from the work inventory",()=>{
 const x=input();x.continuity={...x.continuity,groups:[{groupId:"g",memberScopedCharacterIds:["d1@1::ghost","d2@1::a"],status:"reviewed-continuity"}]};
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x),/miembros ausentes/u);
});
test("rejects reviewed continuity with singleton cardinality",()=>{
 const x=input();x.continuity={...x.continuity,groups:[{groupId:"g",memberScopedCharacterIds:["d1@1::a"],status:"reviewed-continuity"}]};
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x),/cardinalidad incompatible/u);
});
test("rejects unlinked continuity with multiple scoped characters",()=>{
 const x=input();x.continuity={...x.continuity,groups:[{groupId:"g",memberScopedCharacterIds:["d1@1::a","d2@1::a"],status:"unlinked"}]};
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x),/cardinalidad incompatible/u);
});

test("rejects source character IDs that do not match their document-scoped canonical ID",()=>{
 const x=input();x.work.characters[0].sourceCharacterId="different";
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x),/IDs inválidos/u);
});
test("rejects malformed event-state facet kinds and duplicate item IDs",()=>{
 const badKind=input();badKind.eventState.events[0].facets[0].kind="unreviewed-kind";
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(badKind),/Faceta de estado inválida/u);
 const duplicateItems=input();duplicateItems.eventState.events[0].facets[0].itemIds=["same","same"];
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(duplicateItems),/Faceta de estado inválida/u);
});
test("rejects noncanonical event identifiers before cross-document grouping",()=>{
 const x=input();x.eventState.events[0].eventId=" e1";
 assert.throws(()=>buildNarrativeCrossDocumentCharacterEvolution(x),/eventId/u);
});
