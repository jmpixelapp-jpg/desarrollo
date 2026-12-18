import test from "node:test";
import assert from "node:assert/strict";
import {auditNarrativeEpistemicTrajectories} from "../dist/index.js";
const entry=(id,g,doc,kind,epi="fact",status="supported",tie="ordered")=>({entryId:id,domain:"knowledge",continuityGroupId:g,sourceCharacterId:g,scopedCharacterId:doc+"@1::"+g,itemId:"secret",timelineId:"main",documentId:doc,revision:1,documentOrder:Number(doc.slice(1)),chronologyOrder:1,eventKind:kind,epistemicOrOriginKind:epi,evidence:{projectId:"p",documentId:doc,revision:1,start:0,end:1,excerpt:"x"},sourceStatus:status,sequenceStatus:tie});
const continuity={version:"0.1.0",projectId:"p",groups:[{groupId:"ana",memberScopedCharacterIds:["d1@1::ana","d2@1::ana","d3@1::ana"],status:"unlinked"},{groupId:"luis",memberScopedCharacterIds:["d1@1::luis","d2@1::luis","d3@1::luis"],status:"unlinked"}]};
function run(entries,groups=continuity){return auditNarrativeEpistemicTrajectories({continuity:groups,evolution:{version:"0.1.0",projectId:"p",tracks:[{trackId:"track-ana",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"ana",entries:entries.filter(e=>e.continuityGroupId==="ana")},{trackId:"track-luis",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"luis",entries:entries.filter(e=>e.continuityGroupId==="luis")} ]}});}
test("preserves within-document chronology for every comparison checkpoint",()=>{
 const r=run([
  entry("a1","ana","d1","acquired","fact"),
  {...entry("a2","ana","d1","corrected","fact"),chronologyOrder:3},
  entry("l1","luis","d1","acquired","fact"),
  {...entry("l2","luis","d1","corrected","fact"),chronologyOrder:2}
 ]);
 const checkpoints=r.findings[0].checkpoints;
 assert.deepEqual(checkpoints.map(c=>c.chronologyOrder),[1,2,3]);
 assert.equal(checkpoints[1].leftChronologyOrder,1);
 assert.equal(checkpoints[1].rightChronologyOrder,2);
 assert.equal(checkpoints[2].leftChronologyOrder,3);
 assert.equal(checkpoints[2].rightChronologyOrder,2);
 assert.equal(r.findings[0].firstComparableDifference,1);
 assert.equal(r.findings[0].firstComparableDifferenceChronologyOrder,2);
 assert.equal(r.findings[0].firstComparableAgreement,1);
 assert.equal(r.findings[0].firstComparableAgreementChronologyOrder,1);
});

test("marca convergencia cuando ambas anotaciones terminan iguales",()=>{const r=run([entry("a1","ana","d1","acquired","rumor"),entry("a2","ana","d2","corrected","fact"),entry("l1","luis","d1","acquired","suspicion"),entry("l2","luis","d2","corrected","fact")]);assert.equal(r.findings[0].status,"annotation-states-converge");});
test("marca divergencia cuando primero coinciden y después difieren",()=>{const r=run([entry("a1","ana","d1","acquired"),entry("a2","ana","d2","rejected"),entry("l1","luis","d1","acquired"),entry("l2","luis","d2","used")]);assert.equal(r.findings[0].status,"annotation-states-diverge");});
test("conserva diferencias persistentes sin inventar resolución",()=>{const r=run([entry("a1","ana","d1","acquired","fact"),entry("a2","ana","d2","acquired","fact"),entry("l1","luis","d1","acquired","suspicion"),entry("l2","luis","d2","acquired","suspicion")]);assert.equal(r.findings[0].status,"annotation-states-remain-different");});
test("marca observaciones ambiguas como no comparables",()=>{const r=run([entry("a1","ana","d1","acquired"),entry("l1","luis","d1","acquired","fact","ambiguous")]);assert.equal(r.findings[0].status,"ambiguous-or-tied-history");});
test("no compara grupos con identidad conflictiva",()=>{const c={...continuity,groups:[{...continuity.groups[0],status:"identity-conflict"},continuity.groups[1]]};const r=run([entry("a1","ana","d1","acquired"),entry("l1","luis","d1","used")],c);assert.equal(r.findings[0].status,"identity-conflict");});
test("no crea pares cuando solo un personaje tiene la anotación",()=>{const r=run([entry("a1","ana","d1","acquired")]);assert.equal(r.findings.length,0);});
test("marca empates de orden como historial ambiguo",()=>{const r=run([entry("a1","ana","d1","acquired","fact","supported","order-tie"),entry("l1","luis","d1","used")]);assert.equal(r.findings[0].status,"ambiguous-or-tied-history");});
test("no concluye una trayectoria persistente con un solo punto comparable",()=>{const r=run([entry("a1","ana","d1","acquired"),entry("l1","luis","d1","used")]);assert.equal(r.findings[0].status,"insufficient-comparable-history");});

test("rejects evolution entries that contradict their parent track",()=>{const entries=[entry("a1","ana","d1","acquired"),entry("l1","luis","d1","acquired")];const r={...continuity};const bad={version:"0.1.0",projectId:"p",tracks:[{trackId:"track-ana",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"ana",entries:[{...entries[0],itemId:"different"}]},{trackId:"track-luis",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"luis",entries:[entries[1]]}]};assert.throws(()=>auditNarrativeEpistemicTrajectories({continuity:r,evolution:bad}),/identidad de su pista/u);});
test("rejects duplicate evolution entry IDs across tracks",()=>{const entries=[entry("same","ana","d1","acquired"),entry("same","luis","d1","acquired")];const evolution={version:"0.1.0",projectId:"p",tracks:[{trackId:"track-ana",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"ana",entries:[entries[0]]},{trackId:"track-luis",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"luis",entries:[entries[1]]}]};assert.throws(()=>auditNarrativeEpistemicTrajectories({continuity,evolution}),/entryId inválido o duplicado/u);});
test("rejects unsupported evolution and continuity report versions",()=>{const evolution={version:"0.9.0",projectId:"p",tracks:[]};assert.throws(()=>auditNarrativeEpistemicTrajectories({continuity,evolution}),/informes compatibles/u);});


test("classifies a return to agreement after an intermediate divergence as convergence",()=>{
 const r=run([
  entry("a1","ana","d1","acquired"),entry("a2","ana","d2","rejected"),entry("a3","ana","d3","acquired"),
  entry("l1","luis","d1","acquired"),entry("l2","luis","d2","acquired"),entry("l3","luis","d3","acquired")
 ]);
 assert.equal(r.findings[0].checkpoints.at(-1).sameAnnotationState,true);
 assert.equal(r.findings[0].status,"annotation-states-converge");
});

test("classifies a final divergence after earlier agreement as divergence",()=>{
 const r=run([
  entry("a1","ana","d1","acquired"),entry("a2","ana","d2","acquired"),entry("a3","ana","d3","rejected"),
  entry("l1","luis","d1","acquired"),entry("l2","luis","d2","acquired"),entry("l3","luis","d3","acquired")
 ]);
 assert.equal(r.findings[0].checkpoints.at(-1).sameAnnotationState,false);
 assert.equal(r.findings[0].status,"annotation-states-diverge");
});

test("mantiene el último estado de cada personaje en historiales extensos ordenados",()=>{
 const entries=[];
 for(let i=1;i<=250;i++){
  entries.push({...entry("ana-"+i,"ana","d1","state-"+i),chronologyOrder:i});
  entries.push({...entry("luis-"+i,"luis","d1","state-"+i),chronologyOrder:i});
 }
 const result=run(entries);
 const checkpoints=result.findings[0].checkpoints;
 assert.equal(checkpoints.length,250);
 assert.equal(checkpoints[0].leftEntryId,"ana-1");
 assert.equal(checkpoints[124].leftEntryId,"ana-125");
 assert.equal(checkpoints[249].leftEntryId,"ana-250");
 assert.equal(checkpoints[249].rightEntryId,"luis-250");
});

test("rechaza trackIds duplicados",()=>{
 const entries=[entry("a1","ana","d1","acquired"),entry("l1","luis","d1","acquired")];
 const evolution={version:"0.1.0",projectId:"p",tracks:[
  {trackId:"same",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"ana",entries:[entries[0]]},
  {trackId:"same",domain:"knowledge",itemId:"secret",timelineId:"main",continuityGroupId:"luis",entries:[entries[1]]}
 ]};
 assert.throws(()=>auditNarrativeEpistemicTrajectories({continuity,evolution}),/trackId inválido o duplicado/u);
});
test("rechaza miembros duplicados en un grupo de continuidad",()=>{
 const bad={...continuity,groups:[{...continuity.groups[0],memberScopedCharacterIds:["d1@1::ana","d1@1::ana"]},continuity.groups[1]]};
 assert.throws(()=>run([entry("a1","ana","d1","acquired"),entry("l1","luis","d1","acquired")],bad),/Grupo de continuidad inválido/u);
});
test("rechaza revisión negativa en entradas de evolución",()=>{
 const a={...entry("a1","ana","d1","acquired"),revision:-1};
 assert.throws(()=>run([a,entry("l1","luis","d1","acquired")]),/personaje acotado/u);
});
test("rechaza estados de anotación no admitidos",()=>{
 const a={...entry("a1","ana","d1","acquired"),sourceStatus:"verified"};
 assert.throws(()=>run([a,entry("l1","luis","d1","acquired")]),/evidencia o el orden/u);
});


test("preserves source provenance at each epistemic comparison checkpoint",()=>{
 const ana={...entry("a1","ana","d1","acquired","rumor"),sourceId:"speaker:bea",sourceRelation:"transmitted",sourceChain:["speaker:bea","archive:one"]};
 const luis={...entry("l1","luis","d1","acquired","rumor"),sourceId:"archive:one",sourceRelation:"corroborated"};
 const result=run([ana,luis]);
 const checkpoint=result.findings[0].checkpoints[0];
 assert.equal(checkpoint.leftSourceId,"speaker:bea");
 assert.equal(checkpoint.leftSourceRelation,"transmitted");
 assert.deepEqual(checkpoint.leftSourceChain,["speaker:bea","archive:one"]);
 assert.equal(Object.isFrozen(checkpoint.leftSourceChain),true);
 assert.equal(checkpoint.rightSourceId,"archive:one");
 assert.equal(checkpoint.rightSourceRelation,"corroborated");
 assert.equal(checkpoint.sameAnnotationState,true);
 assert.equal(checkpoint.sameDeclaredProvenance,false);
});

test("recognizes identical declared provenance without merging it with annotation equality",()=>{
 const shared={...entry("a1","ana","d1","acquired","rumor"),sourceId:"archive:one",sourceRelation:"corroborated",sourceChain:["archive:one","registry:two"]};
 const result=run([shared,{...shared,entryId:"l1",continuityGroupId:"luis",sourceCharacterId:"luis",scopedCharacterId:"d1@1::luis"}]);
 const checkpoint=result.findings[0].checkpoints[0];
 assert.equal(checkpoint.sameDeclaredProvenance,true);
 assert.equal(checkpoint.sameAnnotationState,true);
});

test("rejects source chains whose first source differs from sourceId",()=>{
 const malformed={...entry("a1","ana","d1","acquired"),sourceId:"archive:one",sourceChain:["speaker:bea","archive:one"]};
 assert.throws(()=>run([malformed,entry("l1","luis","d1","acquired")]),/procedencia de la anotación/u);
});

test("rejects malformed provenance instead of silently dropping it",()=>{
 const malformed={...entry("a1","ana","d1","acquired"),sourceRelation:"contradicted"};
 assert.throws(()=>run([malformed,entry("l1","luis","d1","acquired")]),/procedencia de la anotación/u);
});
