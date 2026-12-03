import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeWorkContext } from "../dist/index.js";

const snap=(documentId,text,revision=1)=>({projectId:"work",documentId,revision,language:"es",text,sourceFormat:"txt"});
const evidence=(documentId,text,revision=1)=>({projectId:"work",documentId,revision,start:0,end:text.length,excerpt:text});
function addImpact(r,id,source,target,parentImpactIds=[]){
 const item={impactId:id,eventId:r.events[0].eventId,sourceCharacterId:source,targetCharacterId:target,impactKind:"harms",relation:"direct",parentImpactIds,status:"supported",evidence:r.events[0].evidence};
 r.characterImpacts.push(item);r.events[0]={...r.events[0],impactIds:[...r.events[0].impactIds,id]};
 const ensure=(characterId)=>{let entry=r.characters.find(x=>x.characterId===characterId);if(!entry){entry={characterId,cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"upstream-id-unverified"};r.characters.push(entry);}return entry;};
 const from=ensure(source),to=ensure(target);from.sourceImpactIds=[...from.sourceImpactIds,id];to.targetImpactIds=[...to.targetImpactIds,id];
}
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
 r1.characterImpacts=[{impactId:"impact-one",eventId:"e1",sourceCharacterId:"ana",targetCharacterId:"bob",impactKind:"harms",relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence("c1","Texto uno")}];r1.events[0].impactIds=["impact-one"];
 r1.characters[0]={...r1.characters[0],sourceImpactIds:["impact-one"]};r1.characters.push({characterId:"bob",cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:["impact-one"],identityStatus:"upstream-id-unverified"});
 const r2=report("c2","Texto dos","e2","bob");
 r2.characters[0]={...r2.characters[0],sourceImpactIds:["impact-one"]};
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto uno"),snap("c2","Texto dos")],reports:[r1,r2]}),/impacto fuente inexistente/u);
});

test("rejects duplicate character IDs inside one document report",()=>{
 const r=report("c1","Texto","e1","ana");
 r.characters.push({...r.characters[0]});
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/characterId duplicado/u);
});
test("rejects collisions in composed scoped character IDs across document and character delimiters",()=>{
 const first=report("x@1::y","Texto uno","e1","z");
 const second=report("x","Texto dos","e2","y@1::z");
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("x@1::y","Texto uno"),snap("x","Texto dos")],reports:[first,second]}),/scopedCharacterId compuesto duplicado/u);
});

test("rejects impact indexes assigned to the wrong source or target character",()=>{
 const r=report("c1","Texto","e1","ana");
 r.characterImpacts=[{impactId:"impact-one",eventId:"e1",sourceCharacterId:"ana",targetCharacterId:"bob",impactKind:"harms",relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence("c1","Texto")}];r.events[0].impactIds=["impact-one"];
 r.characters[0]={...r.characters[0],sourceImpactIds:["impact-one"]};r.characters.push({characterId:"bob",cooccurringEventIds:[],sourceImpactIds:["impact-one"],targetImpactIds:[],identityStatus:"upstream-id-unverified"});
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/impacto fuente no pertenece/u);
 r.characters[1]={...r.characters[1],sourceImpactIds:[],targetImpactIds:["impact-one"]};
 const valid=buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]});
 assert.equal(valid.characters.find(x=>x.sourceCharacterId==="bob").targetImpactIds[0],"impact-one");
});
test("rejects duplicate references in character indexes",()=>{
 const r=report("c1","Texto","e1","ana");
 r.characters[0]={...r.characters[0],cooccurringEventIds:["e1","e1"]};
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/referencias duplicadas/u);
});

test("requires cooccurrence indexes to agree in both directions",()=>{
 const missingFromEvent=report("c1","Texto","e1","ana");
 missingFromEvent.events[0].cooccurringEntityIds=[];
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[missingFromEvent]}),/evento no incluye al personaje/u);
 const missingFromCharacter=report("c1","Texto","e1","ana");
 missingFromCharacter.characters[0].cooccurringEventIds=[];
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[missingFromCharacter]}),/no devuelve el evento/u);
 const unindexedCharacter=report("c1","Texto","e1","ana");
 unindexedCharacter.events[0].cooccurringEntityIds.push("bob");
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[unindexedCharacter]}),/personaje ausente del índice/u);
});
test("rejects duplicate cooccurring character IDs on one event",()=>{
 const r=report("c1","Texto","e1","ana");
 r.events[0].cooccurringEntityIds=["ana","ana"];
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/coocurrentes duplicados/u);
});
test("requires every impact to appear in both participant indexes",()=>{
 const r=report("c1","Texto","e1","ana");
 r.characterImpacts=[{impactId:"impact-one",eventId:"e1",sourceCharacterId:"ana",targetCharacterId:"bob",impactKind:"harms",relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence("c1","Texto")}];
 r.characters[0]={...r.characters[0],sourceImpactIds:["impact-one"]};
 r.characters.push({characterId:"bob",cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:[],identityStatus:"upstream-id-unverified"});
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/no figura en el índice destino/u);
});

test("requires temporal edge indexes to match both event endpoints",()=>{
 const r=report("c1","Texto","e1","ana");
 const second={...r.events[0],eventId:"e2",evidence:evidence("c1","Texto")};
 r.events.push(second);r.characters[0]={...r.characters[0],cooccurringEventIds:["e1","e2"]};
 r.events[0]={...r.events[0],outgoingTemporalRelationIds:["time-1"]};
 r.temporalEdges=[{relationId:"time-1",fromEventId:"e1",toEventId:"e2",relation:"before",status:"candidate",referenceEventCandidateIds:[],evidence:evidence("c1","Texto")}];
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/índices de entrada y salida/u);
});
test("rejects event indexes that point to nonexistent temporal or causal edges",()=>{
 const temporal=report("c1","Texto","e1","ana");
 temporal.events[0].outgoingTemporalRelationIds=["missing-time"];
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[temporal]}),/índice temporal saliente/u);
 const causal=report("c1","Texto","e1","ana");
 causal.events[0].incomingCausalLinkIds=["missing-cause"];
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[causal]}),/índice causal entrante/u);
});
test("requires causal edge indexes to match both event endpoints",()=>{
 const r=report("c1","Texto","e1","ana");
 const second={...r.events[0],eventId:"e2",evidence:evidence("c1","Texto")};
 r.events.push(second);r.characters[0]={...r.characters[0],cooccurringEventIds:["e1","e2"]};
 r.events[0]={...r.events[0],outgoingCausalLinkIds:["cause-1"]};
 r.causalEdges=[{linkId:"cause-1",causeEventId:"e1",effectEventId:"e2",relation:"causes",status:"supported",evidence:evidence("c1","Texto")}];
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/índices de entrada y salida/u);
});
test("requires each event impact index to list the impact assigned to it",()=>{
 const r=report("c1","Texto","e1","ana");
 r.characterImpacts=[{impactId:"impact-one",eventId:"e1",sourceCharacterId:"ana",targetCharacterId:"bob",impactKind:"harms",relation:"direct",parentImpactIds:[],status:"supported",evidence:evidence("c1","Texto")}];
 r.characters[0]={...r.characters[0],sourceImpactIds:["impact-one"]};
 r.characters.push({characterId:"bob",cooccurringEventIds:[],sourceImpactIds:[],targetImpactIds:["impact-one"],identityStatus:"upstream-id-unverified"});
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/no figura en el índice de impactos de su evento/u);
});
test("accepts a parent impact declared later in the same document when participant continuity matches",()=>{
 const r=report("c1","Texto","e1","ana");
 addImpact(r,"child","bob","cora",["parent"]);addImpact(r,"parent","ana","bob");
 const result=buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]});
 assert.equal(result.characterImpacts.length,2);
});
test("rejects parent impact references that are not inventoried",()=>{
 const r=report("c1","Texto","e1","ana");addImpact(r,"child","bob","cora",["missing"]);
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/impacto no inventariado/u);
});
test("rejects parent impact references that cross document boundaries",()=>{
 const first=report("c1","Texto uno","e1","ana"),second=report("c2","Texto dos","e2","bob");
 addImpact(first,"parent","ana","bob");addImpact(second,"child","bob","cora",["parent"]);
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto uno"),snap("c2","Texto dos")],reports:[first,second]}),/cruza documentos/u);
});
test("rejects parent impacts whose target is not the derived impact source",()=>{
 const r=report("c1","Texto","e1","ana");addImpact(r,"parent","ana","bob");addImpact(r,"child","cora","dana",["parent"]);
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[r]}),/no termina en el personaje fuente/u);
});
test("rejects self-referential and duplicate parent impact IDs",()=>{
 const self=report("c1","Texto","e1","ana");addImpact(self,"impact","ana","bob",["impact"]);
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[self]}),/autorreferencia/u);
 const duplicate=report("c1","Texto","e1","ana");addImpact(duplicate,"parent","ana","bob");addImpact(duplicate,"child","bob","cora",["parent","parent"]);
 assert.throws(()=>buildNarrativeWorkContext({snapshots:[snap("c1","Texto")],reports:[duplicate]}),/autorreferencia o duplicados/u);
});
