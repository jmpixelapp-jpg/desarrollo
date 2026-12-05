import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeWorkContext } from "../dist/index.js";

const snap=(documentId,text,revision=1)=>({projectId:"work",documentId,revision,language:"es",text,sourceFormat:"txt"});
const evidence=(documentId,text,revision=1)=>({projectId:"work",documentId,revision,start:0,end:text.length,excerpt:text});
function report(documentId,text,eventId,characterId){
 const ev=evidence(documentId,text);
 const event={eventId,evidence:ev,cooccurringEntityIds:[characterId],incomingTemporalRelationIds:[],outgoingTemporalRelationIds:[],incomingCausalLinkIds:[],outgoingCausalLinkIds:[],impactIds:[],reviewStatus:"requires-human-review"};
 const character={characterId,cooccurringEventIds:[eventId],sourceImpactIds:[],targetImpactIds:[],identityStatus:"upstream-id-unverified"};
 return {version:"0.1.0",projectId:"work",events:[event],temporalEdges:[],causalEdges:[],characterImpacts:[],characters:[character],counts:{events:1,temporalEdges:0,ambiguousTemporalEdges:0,causalEdges:0,correlationEdges:0,ambiguousCausalEdges:0,characterImpacts:0,ambiguousCharacterImpacts:0,characters:1},limitations:[]};
}
test("compiles chapters from distinct documents and retains empty documents",()=>{
 const r=buildNarrativeWorkContext({snapshots:[snap("chapter-1","Ana llega."),snap("chapter-2","Ana parte."),snap("appendix","Notas sin eventos.")],reports:[report("chapter-1","Ana llega.","event-1","ana"),report("chapter-2","Ana parte.","event-2","ana")]});
 assert.equal(r.counts.documents,3);assert.equal(r.counts.events,2);assert.deepEqual(r.documents.find(x=>x.documentId==="appendix").eventIds,[]);
});
test("does not merge equal character IDs across chapters",()=>{
 const r=buildNarrativeWorkContext({snapshots:[snap("c1","Ana llega."),snap("c2","Ana parte.")],reports:[report("c1","Ana llega.","e1","ana"),report("c2","Ana parte.","e2","ana")]});
 assert.equal(r.characters.length,2);assert.notEqual(r.characters[0].scopedCharacterId,r.characters[1].scopedCharacterId);assert.ok(r.characters.every(x=>x.identityStatus==="not-cross-document-verified"));
});
test("rejects duplicate document revisions and foreign project snapshots",()=>{
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","A"),snap("c1","B",2)],reports:[]}),/documentId duplicado/u);
 const foreign={...snap("c2","B"),projectId:"other"};
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","A"),foreign],reports:[]}),/mismo proyecto/u);
});
test("rejects reports whose evidence does not match the exact document revision",()=>{
 const r=report("c1","Texto correcto","e1","ana");
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto alterado")],reports:[r]}),/no coincide exactamente/u);
});
test("rejects event ID collisions across documents",()=>{
 const r1=report("c1","Texto uno","same-event","ana"),r2=report("c2","Texto dos","same-event","ana");
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto uno"),snap("c2","Texto dos")],reports:[r1,r2]}),/eventId repetido/u);
});
test("keeps document ordering independent of caller array order",()=>{
 const input={snapshots:[snap("z","Zeta"),snap("a","Alfa")],reports:[report("z","Zeta","ez","z"),report("a","Alfa","ea","a")]};
 const r=buildNarrativeWorkContext(input);assert.deepEqual(r.documents.map(x=>x.documentId),["a","z"]);
});

test("rejects temporal or causal links that cross document boundaries",()=>{
 const r1=report("c1","Texto uno","e1","ana");
 r1.causalEdges=[{linkId:"cross-cause",causeEventId:"e1",effectEventId:"e2",relation:"causes",status:"supported",evidence:evidence("c1","Texto uno")}];
 const r2=report("c2","Texto dos","e2","bob");
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto uno"),snap("c2","Texto dos")],reports:[r1,r2]}),/fuera del documento/u);
});
test("rejects character index references to impacts outside its document report",()=>{
 const r1=report("c1","Texto uno","e1","ana");
 r1.characterImpacts=[{impactId:"impact-one",eventId:"e1",sourceCharacterId:"ana",targetCharacterId:"bob",impactKind:"harms",relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence("c1","Texto uno")}];
 const r2=report("c2","Texto dos","e2","bob");
 r2.characters[0]={...r2.characters[0],sourceImpactIds:["impact-one"]};
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto uno"),snap("c2","Texto dos")],reports:[r1,r2]}),/impacto fuente inexistente/u);
});

test("orders chapters only from explicit editorial documentOrder metadata", () => {
 const first=snap("chapter-a","Ana recuerda la promesa.");
 const second=snap("chapter-b","Ana toma una decisión.");
 const result=buildNarrativeWorkContext({
  snapshots:[first,second],
  reports:[report("chapter-a",first.text,"event-a","ana"),report("chapter-b",second.text,"event-b","ana")],
  documentOrderByDocument:{"chapter-b":1,"chapter-a":0}
 });
 assert.deepEqual(result.documents.map(item=>item.documentId),["chapter-a","chapter-b"]);
 assert.deepEqual(result.documents.map(item=>item.documentOrder),[0,1]);
});

test("links character identities across chapters only with two exact explicit evidence spans",()=>{
 const first=snap("c1","Ana volvió a la casa.");
 const second=snap("c2","La viajera, Ana, reconoció el jardín.");
 const result=buildNarrativeWorkContext({
  snapshots:[first,second],
  reports:[report("c1",first.text,"e1","ana"),report("c2",second.text,"e2","traveler")],
  characterIdentityAssertions:[{
   assertionId:"identity-ana-traveler",
   sourceScopedCharacterId:"c1@1::ana",
   targetScopedCharacterId:"c2@1::traveler",
   status:"supported",
   sourceEvidence:evidence("c1","Ana"),
   targetEvidence:{...evidence("c2","La viajera, Ana, reconoció el jardín."),start:12,end:15,excerpt:"Ana"}
  }]
 });
 assert.equal(result.characterIdentityLinks.length,1);
 assert.equal(result.counts.characterIdentityLinks,1);
 assert.equal(result.characters.find(x=>x.scopedCharacterId==="c1@1::ana").identityStatus,"supported-link");
 assert.equal(result.characters.find(x=>x.scopedCharacterId==="c2@1::traveler").identityStatus,"supported-link");
});
test("rejects cross-chapter identity assertions without exact evidence on both sides",()=>{
 const first=snap("c1","Ana volvió a la casa.");
 const second=snap("c2","La viajera reconoció el jardín.");
 assert.throws(()=>buildNarrativeWorkContext({
  snapshots:[first,second],
  reports:[report("c1",first.text,"e1","ana"),report("c2",second.text,"e2","traveler")],
  characterIdentityAssertions:[{
   assertionId:"bad-identity",
   sourceScopedCharacterId:"c1@1::ana",
   targetScopedCharacterId:"c2@1::traveler",
   status:"supported",
   sourceEvidence:evidence("c1","Ana"),
   targetEvidence:evidence("c2","Ana")
  }]
 }),/sourceEvidence|targetEvidence/u);
});

test("rejects duplicate or contradictory identity assertions for the same cross-document pair",()=>{
 const first=snap("c1","Ana volvió a la casa.");
 const second=snap("c2","La viajera, Ana, reconoció el jardín.");
 const base={sourceScopedCharacterId:"c1@1::ana",targetScopedCharacterId:"c2@1::traveler",sourceEvidence:evidence("c1","Ana"),targetEvidence:{...evidence("c2","La viajera, Ana, reconoció el jardín."),start:12,end:15,excerpt:"Ana"}};
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[first,second],reports:[report("c1",first.text,"e1","ana"),report("c2",second.text,"e2","traveler")],characterIdentityAssertions:[{...base,assertionId:"one",status:"supported"},{...base,assertionId:"two",status:"ambiguous"}]}),/duplicadas o contradictorias/u);
});

test("rejects duplicate character index records within a chapter",()=>{
 const snapshot=snap("c1","Ana llega.");
 const duplicated=report("c1",snapshot.text,"e1","ana");
 duplicated.characters.push({...duplicated.characters[0]});
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snapshot],reports:[duplicated]}),/characterId duplicado/u);
});
test("rejects duplicate event or impact references in a character index",()=>{
 const snapshot=snap("c1","Ana llega.");
 const duplicated=report("c1",snapshot.text,"e1","ana");
 duplicated.characters[0]={...duplicated.characters[0],cooccurringEventIds:["e1","e1"]};
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snapshot],reports:[duplicated]}),/referencias duplicadas/u);
});

test("rejects character identity evidence that splits a Unicode surrogate pair",()=>{
 const first=snap("c1","😀Ana llega.");
 const second=snap("c2","Ana vuelve.");
 const resultInput={
  snapshots:[first,second],
  reports:[report("c1",first.text,"e1","ana"),report("c2",second.text,"e2","ana")],
  characterIdentityAssertions:[{
   assertionId:"split-surrogate",
   sourceScopedCharacterId:"c1@1::ana",
   targetScopedCharacterId:"c2@1::ana",
   status:"supported",
   sourceEvidence:{...evidence("c1",first.text),start:1,end:2,excerpt:"\ud83d"},
   targetEvidence:evidence("c2","Ana")
  }]
 };
 assert.throws(()=>buildNarrativeWorkContext(resultInput),/divide un par sustituto Unicode/u);
});

test("orders consolidated events by explicit editorial chapter order", () => {
 const first=snap("chapter-z","Ana decide partir.");
 const second=snap("chapter-a","Ana recuerda el viaje.");
 const result=buildNarrativeWorkContext({
  snapshots:[first,second],
  reports:[report("chapter-z",first.text,"event-first","ana"),report("chapter-a",second.text,"event-second","ana")],
  documentOrderByDocument:{"chapter-z":0,"chapter-a":1}
 });
 assert.deepEqual(result.documents.map(item=>item.documentId),["chapter-z","chapter-a"]);
 assert.deepEqual(result.events.map(item=>item.eventId),["event-first","event-second"]);
});

test("orders character impacts by editorial chapter and event position", () => {
 const first=snap("chapter-z","Ana decide partir.");
 const second=snap("chapter-a","Ana recuerda el viaje.");
 const firstReport=report("chapter-z",first.text,"event-first","ana");
 const secondReport=report("chapter-a",second.text,"event-second","ana");
 firstReport.characterImpacts=[{impactId:"z-impact",eventId:"event-first",sourceCharacterId:"ana",targetCharacterId:"bob",impactKind:"harms",relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence("chapter-z",first.text)}];
 secondReport.characterImpacts=[{impactId:"a-impact",eventId:"event-second",sourceCharacterId:"ana",targetCharacterId:"bob",impactKind:"helps",relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence("chapter-a",second.text)}];
 const result=buildNarrativeWorkContext({
  snapshots:[first,second],reports:[firstReport,secondReport],
  documentOrderByDocument:{"chapter-z":0,"chapter-a":1}
 });
 assert.deepEqual(result.characterImpacts.map(item=>item.impactId),["z-impact","a-impact"]);
});

test("orders temporal and causal work links by editorial event sequence",()=>{
 const first=snap("chapter-z","Ana decide partir.");
 const second=snap("chapter-a","Ana recuerda el viaje.");
 const firstReport=report("chapter-z",first.text,"event-first","ana");
 const secondReport=report("chapter-a",second.text,"event-second","ana");
 firstReport.temporalEdges=[{relationId:"z-temporal",fromEventId:"event-first",toEventId:"event-first",relation:"before",status:"candidate",referenceEventCandidateIds:[],evidence:evidence("chapter-z",first.text)}];
 secondReport.temporalEdges=[{relationId:"a-temporal",fromEventId:"event-second",toEventId:"event-second",relation:"after",status:"candidate",referenceEventCandidateIds:[],evidence:evidence("chapter-a",second.text)}];
 firstReport.causalEdges=[{linkId:"z-causal",causeEventId:"event-first",effectEventId:"event-first",relation:"causes",status:"supported",evidence:evidence("chapter-z",first.text)}];
 secondReport.causalEdges=[{linkId:"a-causal",causeEventId:"event-second",effectEventId:"event-second",relation:"causes",status:"supported",evidence:evidence("chapter-a",second.text)}];
 const result=buildNarrativeWorkContext({snapshots:[first,second],reports:[firstReport,secondReport],documentOrderByDocument:{"chapter-z":0,"chapter-a":1}});
 assert.deepEqual(result.temporalEdges.map(edge=>edge.relationId),["z-temporal","a-temporal"]);
 assert.deepEqual(result.causalEdges.map(edge=>edge.linkId),["z-causal","a-causal"]);
});

test("rejects an oversized chapter snapshot before consolidating work context",()=>{
 const oversized=snap("large-chapter","x".repeat(2_000_001));
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[oversized],reports:[]}),/2.000.000 unidades UTF-16/u);
});

test("rejects a multi-chapter work whose combined text exceeds the aggregate limit",()=>{
 const chapters=Array.from({length:25},(_,i)=>snap("large-"+i,"x".repeat(2_000_000)));
 chapters.push(snap("large-final","y"));
 assert.throws(()=>buildNarrativeWorkContext({snapshots:chapters,reports:[]}),/límite total de 50.000.000 unidades UTF-16/u);
});
