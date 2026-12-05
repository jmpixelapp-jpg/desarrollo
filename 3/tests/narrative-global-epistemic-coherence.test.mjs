import test from "node:test";
import assert from "node:assert/strict";
import {integrateNarrativeEpistemicTrajectoriesIntoGlobalCoherence} from "../dist/index.js";
const ev=(doc)=>({projectId:"p",documentId:doc,revision:1,start:0,end:1,excerpt:"x"});
const cp=(n,comparable,same)=>({documentOrder:n,leftEntryId:"l"+n,rightEntryId:"r"+n,leftEventKind:"acquired",rightEventKind:"acquired",leftEpistemicKind:"fact",rightEpistemicKind:"rumor",leftSourceStatus:"supported",rightSourceStatus:"supported",leftEvidence:ev("d"+n),rightEvidence:ev("e"+n),comparable,sameAnnotationState:same});
const global={indexedObservations:0,indexedAudits:0,indexedLinks:0,indexedClusters:0,excludedAmbiguousItems:0,clusters:[],signals:[],limitations:[]};
const finding=(status,checkpoints=[cp(1,true,false),cp(2,true,true)])=>({findingId:"f",knowledgeId:"k",timelineId:"main",leftContinuityGroupId:"a",rightContinuityGroupId:"b",status,checkpoints});
function run(status="annotation-states-converge",projectId="p",checkpoints){return integrateNarrativeEpistemicTrajectoriesIntoGlobalCoherence({globalCoherence:global,globalCoherenceProjectId:projectId,trajectories:{version:"0.1.0",projectId,findings:[finding(status,checkpoints)],counts:{pairs:1,converged:0,diverged:0,persistentlyDifferent:0,ambiguous:0,insufficient:0,identityConflicts:0},limitations:[]}});}
test("integra convergencia como señal para revisión",()=>{const r=run();assert.equal(r.epistemicSignals[0].kind,"epistemic-states-converge");assert.equal(r.epistemicSignals[0].interpretation,"review-required");assert.equal(r.epistemicSignals[0].documentIds.length,4);});
test("integra divergencia sin llamarla contradicción factual",()=>{const r=run("annotation-states-diverge");assert.equal(r.epistemicSignals[0].kind,"epistemic-states-diverge");assert.equal(r.epistemicSignals[0].interpretation,"review-required");});
test("conserva diferencias persistentes",()=>{const r=run("annotation-states-remain-different");assert.equal(r.counts.persistentlyDifferent,1);});
test("ambigüedad queda no comparable",()=>{const r=run("ambiguous-or-tied-history","p",[cp(1,false,false)]);assert.equal(r.epistemicSignals[0].interpretation,"not-comparable");});
test("conflicto de identidad queda no comparable",()=>{assert.equal(run("identity-conflict","p",[cp(1,false,false)]).epistemicSignals[0].kind,"epistemic-identity-conflict");});
test("rechaza projectId distinto",()=>{assert.throws(()=>run("annotation-states-converge","otro"),/no coincide/u);});
test("conserva intacto el informe global original",()=>{const r=run();assert.equal(r.globalCoherence,global);assert.equal(r.globalCoherence.indexedClusters,0);});

test("orders global epistemic signals by locale-independent ordinal order",()=>{
 const ids=["ä","a","Z"];
 const findings=ids.map(id=>({...finding("annotation-states-converge"),findingId:id}));
 const trajectories={version:"0.1.0",projectId:"p",findings,counts:{pairs:3,converged:3,diverged:0,persistentlyDifferent:0,ambiguous:0,insufficient:0,identityConflicts:0},limitations:[]};
 const r=integrateNarrativeEpistemicTrajectoriesIntoGlobalCoherence({globalCoherence:global,globalCoherenceProjectId:"p",trajectories});
 assert.deepEqual(r.epistemicSignals.map(x=>x.signalId),["global-epistemic:Z","global-epistemic:a","global-epistemic:ä"]);
});
