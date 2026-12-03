import test from "node:test";
import assert from "node:assert/strict";
import {buildMultilingualDocumentInterpretationLedger} from "../dist/multilingual-document-interpretation-ledger.js";
const base={projectId:"p",documentId:"d",revision:1};
const snapshot={...base,language:"es",text:"Ana abre la puerta.",sourceFormat:"txt"};
const ev=(start,end)=>({...base,start,end,excerpt:snapshot.text.slice(start,end)});
const proposition={propositionId:"prop1",propositionEvidence:ev(0,19),frame:{propositionId:"prop1",documentId:"d",revision:1,annotationOrigin:"synthetic-test",predicateEvidence:ev(4,8),participants:[]},operatorPairs:[]};
const input=()=>({snapshot:structuredClone(snapshot),clauseGraph:{version:"0.1.0",...base,language:"es",propositionIds:["prop1"],relations:[],roots:["prop1"],unreachablePropositionIds:[],isolatedPropositionIds:["prop1"],cycles:[]},
 entities:{version:"0.1.1",...base,propositionEntityLinks:[{mentionId:"m1",propositionId:"prop1",entityId:"e1",evidence:ev(0,3),annotationOrigin:"synthetic-test"}],counts:{mentions:1,entities:1,syntheticMentions:1,humanAuthoredMentions:0}},
 propositionFrames:{version:"0.1.0",...base,language:"es",propositions:[structuredClone(proposition)],counts:{propositions:1,expressedParticipants:0,operatorPairs:0,propositionsWithOperatorPairs:0}},
 eventParticipants:{version:"0.3.1",...base,links:[],counts:{links:0,syntheticLinks:0,humanAuthoredLinks:0,ambiguousLinks:0}},
 concordance:{version:"0.3.1",...base,language:"es",concordances:[],counts:{concordances:0,sameRoleLabels:0,differentRoleLabels:0,syntheticConcordances:0,humanAuthoredConcordances:0}}});
test("assembles one proposition with its entity mention",()=>{const r=buildMultilingualDocumentInterpretationLedger(input());assert.equal(r.propositions.length,1);assert.equal(r.propositions[0].entityMentions.length,1);});
test("preserves clause graph roots and cycles",()=>{const x=input();x.clauseGraph.roots=["prop1"];x.clauseGraph.cycles=[{propositionIds:["prop1"],relationIds:["r1"],status:"structural-cycle-review-only"}];const r=buildMultilingualDocumentInterpretationLedger(x);assert.equal(r.graph.cycles.length,1);});
test("rejects reports from another revision",()=>{const x=input();x.entities.revision=2;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects frame graph inventory mismatch",()=>{const x=input();x.clauseGraph.propositionIds=[];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects entity evidence not matching snapshot",()=>{const x=input();x.entities.propositionEntityLinks[0].evidence={...ev(0,3),excerpt:"ZZZ"};assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects event participant with unknown proposition",()=>{const x=input();x.eventParticipants.links=[{eventId:"e",propositionId:"missing",eventEvidence:ev(0,19),mentionEvidence:ev(0,3)}];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("rejects concordance with evidence outside snapshot",()=>{const x=input();x.concordance.concordances=[{propositionId:"prop1",mentionEvidence:{...ev(0,3),revision:4}}];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x));});
test("retains operator pair count",()=>{const x=input();x.propositionFrames.propositions[0].operatorPairs=[{id:"op1"}];x.propositionFrames.counts.operatorPairs=1;x.propositionFrames.counts.propositionsWithOperatorPairs=1;const r=buildMultilingualDocumentInterpretationLedger(x);assert.equal(r.counts.operatorPairs,1);});
test("keeps synthetic provenance visible in aggregate counts",()=>{const r=buildMultilingualDocumentInterpretationLedger(input());assert.equal(r.counts.syntheticEntityMentions,1);assert.equal(r.counts.humanAuthoredEntityMentions,0);});
test("does not invent event participants when none are annotated",()=>{const r=buildMultilingualDocumentInterpretationLedger(input());assert.equal(r.propositions[0].eventParticipants.length,0);});

test("rejects duplicate entity mention identifiers before composing the ledger",()=>{const x=input();x.entities.propositionEntityLinks.push({...x.entities.propositionEntityLinks[0],evidence:ev(4,10)});x.entities.counts.mentions=2;x.entities.counts.syntheticMentions=2;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/mentionId único/u);});
test("rejects duplicate event-dependency links instead of inflating participant counts",()=>{const x=input();const link={eventId:"event1",dependencyRelationId:"dep1",propositionId:"prop1",eventEvidence:ev(0,19),mentionEvidence:ev(0,3)};x.eventParticipants.links=[link,{...link}];x.eventParticipants.counts={links:2,syntheticLinks:2,humanAuthoredLinks:0,ambiguousLinks:0};assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/enlaces evento-dependencia duplicados/u);});
test("rejects duplicate clause relation identifiers",()=>{const x=input();const relation={relationId:"rel1",headPropositionId:"prop1",dependentPropositionId:"prop1",relationEvidence:ev(0,3)};x.clauseGraph.relations=[relation,{...relation}];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/relationId único/u);});
test("rejects entity aggregate counts that do not match the concrete annotation list",()=>{const x=input();x.entities.counts.mentions=2;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores.*no coinciden/u);});
test("rejects event provenance totals that do not reconcile with event links",()=>{const x=input();x.eventParticipants.counts.syntheticLinks=1;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores.*no coinciden/u);});
test("rejects proposition operator aggregates that do not match integrated pairs",()=>{const x=input();x.propositionFrames.counts.operatorPairs=1;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores.*no coinciden/u);});
test("keeps frame-only status when no entity or event annotations exist",()=>{const x=input();x.entities.propositionEntityLinks=[];x.entities.counts={mentions:0,entities:0,syntheticMentions:0,humanAuthoredMentions:0};const r=buildMultilingualDocumentInterpretationLedger(x);assert.equal(r.propositions[0].annotationState,"frame-only");});
test("rejects predicate evidence that does not match its proposition snapshot",()=>{const x=input();x.propositionFrames.propositions[0].frame.predicateEvidence={...ev(4,8),excerpt:"XXXX"};assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/marco integrado|evidencia proposicional/u);});
test("rejects participant evidence that does not match its proposition snapshot",()=>{const x=input();x.propositionFrames.propositions[0].frame.participants=[{participantId:"agent",role:"agent",expressionStatus:"expressed",evidence:{...ev(0,3),excerpt:"XXX"}}];x.propositionFrames.counts.expressedParticipants=1;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/evidencia del participante/u);});
test("rejects expressed participants without textual evidence in the ledger",()=>{const x=input();x.propositionFrames.propositions[0].frame.participants=[{participantId:"agent",role:"agent",expressionStatus:"expressed"}];x.propositionFrames.counts.expressedParticipants=1;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/requiere evidencia textual/u);});
test("rejects textual evidence attached to a non-expressed participant",()=>{const x=input();x.propositionFrames.propositions[0].frame.participants=[{participantId:"agent",role:"agent",expressionStatus:"not-expressed",evidence:ev(0,3)}];assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/no puede aportar evidencia/u);});
test("rejects nested predicate frames from another document revision",()=>{const x=input();x.propositionFrames.propositions[0].frame.revision=2;assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/marco integrado/u);});

test("rejects ledger evidence that splits a supplementary Unicode character",()=>{
 const x=input();x.snapshot.text="😀"+snapshot.text;
 const shifted=(start,end)=>({projectId:"p",documentId:"d",revision:1,start,end,excerpt:x.snapshot.text.slice(start,end)});
 x.propositionFrames.propositions[0].propositionEvidence=shifted(2,21);
 x.propositionFrames.propositions[0].frame.predicateEvidence=shifted(6,10);
 x.entities.propositionEntityLinks[0].evidence=shifted(1,3);
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/fuera de la proposición o snapshot/u);
});
test("rejects snapshots beyond the ledger UTF-16 budget",()=>{
 const x=input();x.snapshot.text="x".repeat(2_000_001);
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/2\.000\.000/u);
});
test("rejects oversized proposition collections before assembling the ledger",()=>{
 const x=input();x.propositionFrames.propositions=new Array(20_001);
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/20\.000 proposiciones/u);
});

test("requires the current entity, event-participant, and concordance bridge contracts",()=>{
 for(const [report,version] of [["entities","0.1.0"],["eventParticipants","0.3.0"],["concordance","0.3.0"]]){
  const x=input();x[report].version=version;
  assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/Versión de informe no compatible/u);
 }
});
test("orders propositions by stable code-unit IDs when spans tie",()=>{
 const x=input();const second={...x.propositionFrames.propositions[0],propositionId:"A",frame:{...x.propositionFrames.propositions[0].frame,propositionId:"A"}};
 x.propositionFrames.propositions.push(second,{...second,propositionId:"a",frame:{...second.frame,propositionId:"a"}});
 x.clauseGraph.propositionIds=["prop1","A","a"];x.clauseGraph.isolatedPropositionIds=["prop1","A","a"];x.clauseGraph.roots=["prop1","A","a"];
 x.propositionFrames.counts.propositions=3;
 x.propositionFrames.counts.expressedParticipants=x.propositionFrames.propositions.reduce((n,p)=>n+p.frame.participants.filter(x=>x.expressionStatus==="expressed").length,0);
 x.propositionFrames.counts.operatorPairs=x.propositionFrames.propositions.reduce((n,p)=>n+p.operatorPairs.length,0);
 x.propositionFrames.counts.propositionsWithOperatorPairs=x.propositionFrames.propositions.filter(p=>p.operatorPairs.length>0).length;
 const r=buildMultilingualDocumentInterpretationLedger(x);
 assert.deepEqual(r.propositions.map(p=>p.propositionId),["A","a","prop1"]);
});

test("rejects forged event ambiguity totals",()=>{
 const x=input();x.eventParticipants.counts.ambiguousLinks=1;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores.*no coinciden/u);
});
test("rejects forged frame expressed-participant totals",()=>{
 const x=input();x.propositionFrames.counts.expressedParticipants=1;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores.*no coinciden/u);
});
test("rejects forged concordance role and provenance aggregates",()=>{
 const x=input();x.concordance.counts.sameRoleLabels=1;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(x),/contadores.*no coinciden/u);
 const y=input();y.concordance.counts.syntheticConcordances=1;
 assert.throws(()=>buildMultilingualDocumentInterpretationLedger(y),/contadores.*no coinciden/u);
});
