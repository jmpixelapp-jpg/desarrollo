import test from "node:test";
import assert from "node:assert/strict";
import { integrateNarrativeReferenceCoherenceGlobally } from "../dist/index.js";

const base={version:"0.1.0",projectId:"p",globalCoherence:{},epistemicSignals:[],counts:{signals:0,reviewRequired:0,notComparable:0,converged:0,diverged:0,persistentlyDifferent:0},limitations:[]};
const relations={version:"0.1.0",projectId:"p",comparisons:[{entityPair:["a","b"],claimIds:["c1","c2"],documentIds:["d1","d2"],relationKinds:["kinship","alliance"],directions:["forward"],annotationStatuses:["supported"],signals:["relation-kind-variation"],reviewStatus:"annotation-variation-requires-review-not-proven-contradiction"}],counts:{contexts:1,uniqueClaims:2,entityPairs:1,pairsWithSignals:1,relationKindVariations:1,oppositeDirectionPairs:0,annotationStatusVariations:0,endpointBindingVariations:0},limitations:[]};
const cycles={version:"0.1.0",projectId:"p",cycles:[{entityIds:["a","b","c"],claimIds:["c1","c2","c3"],cycleKind:"directed-cycle",reviewStatus:"structural-cycle-not-semantic-contradiction"}],reciprocalPatterns:[{entityPair:["a","b"],forwardClaimIds:["c1"],reverseClaimIds:["c2"],relationKinds:["alliance"],reviewStatus:"reciprocal-direction-review-not-proven-contradiction"}],counts:{contexts:1,uniqueClaims:3,cyclicComponents:1,entitiesInCycles:3,reciprocalPatterns:1,ambiguousClaimsInCycles:0,identityConflictClaimsInCycles:0},limitations:[]};
const run=(overrides={})=>integrateNarrativeReferenceCoherenceGlobally({epistemicCoherence:base,relationComparison:relations,cycleAudit:cycles,...overrides});

test("integrates relation variation, cycle and reciprocal pattern",()=>{const r=run();assert.equal(r.referenceSignals.length,3);assert.equal(r.counts.relationVariations,1);assert.equal(r.counts.directedCycles,1);assert.equal(r.counts.reciprocalPatterns,1);});
test("preserves original epistemic report by reference",()=>{const r=run();assert.equal(r.epistemicCoherence,base);});
test("keeps every reference signal non-conclusive",()=>{const r=run();assert.ok(r.referenceSignals.every(s=>s.interpretation==="review-required-not-proven-contradiction"));});
test("counts unique claims across overlapping signals",()=>{const r=run();assert.equal(r.counts.uniqueClaims,3);});
test("rejects project mismatch",()=>{assert.throws(()=>run({cycleAudit:{...cycles,projectId:"other"}}),/mismo proyecto/u);});
test("rejects unsupported report version",()=>{assert.throws(()=>run({relationComparison:{...relations,version:"9.0.0"}}),/compatibles/u);});
test("rejects invalid cycle classification",()=>{assert.throws(()=>run({cycleAudit:{...cycles,cycles:[{...cycles.cycles[0],reviewStatus:"contradiction"}]}}),/Ciclo estructural inválido/u);});
test("returns a frozen report and signal collection",()=>{const r=run();assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.referenceSignals));});

test("integrates unresolved indirect reference-chain context as a review signal",()=>{const chainContext={version:"0.1.0",projectId:"p",items:[{findingId:"finding-1",candidateEntityId:"entity-1",relatedDocumentIds:["d1","d2"],linkedIndirectClaims:[{claimId:"claim-1"}],chainContextStatus:"identity-conflict-context"},{findingId:"finding-2",candidateEntityId:"entity-2",relatedDocumentIds:["d3"],linkedIndirectClaims:[{claimId:"claim-2"}],chainContextStatus:"ambiguous-indirect-claims"}],counts:{},limitations:[]};const r=run({chainContext});assert.equal(r.counts.referenceChainContexts,2);assert.equal(r.counts.identityConflictContexts,1);assert.equal(r.counts.ambiguousChainContexts,1);assert.ok(r.referenceSignals.every(s=>s.interpretation==="review-required-not-proven-contradiction"));assert.ok(r.referenceSignals.some(s=>s.signalId==="global-reference:chain-context:finding-1"&&s.claimIds[0]==="claim-1"));});
test("rejects reference-chain context from another project",()=>{const chainContext={version:"0.1.0",projectId:"other",items:[],counts:{},limitations:[]};assert.throws(()=>run({chainContext}),/mismo proyecto/u);});

test("orders global reference signals by locale-independent ordinal order",()=>{
 const comparisons=["ä","a","Z"].map(id=>({...relations.comparisons[0],entityPair:[id,"other"]}));
 const r=run({relationComparison:{...relations,comparisons},cycleAudit:{...cycles,cycles:[],reciprocalPatterns:[]}});
 assert.deepEqual(r.referenceSignals.map(x=>x.signalId),[
  "global-reference:relation:Z::other",
  "global-reference:relation:a::other",
  "global-reference:relation:ä::other"
 ]);
});

test("rejects malformed entity and provenance identifiers in nested relation signals",()=>{
 assert.throws(()=>run({relationComparison:{...relations,comparisons:[{...relations.comparisons[0],entityPair:["a"," "]}]}}),/identificador canónico/u);
 assert.throws(()=>run({relationComparison:{...relations,comparisons:[{...relations.comparisons[0],claimIds:["c1","c1"]}]}}),/duplicados/u);
 assert.throws(()=>run({relationComparison:{...relations,comparisons:[{...relations.comparisons[0],signals:[]}]}}),/lista de textos/u);
});
test("rejects malformed cycle and reciprocal provenance arrays",()=>{
 assert.throws(()=>run({cycleAudit:{...cycles,cycles:[{...cycles.cycles[0],entityIds:["a"]}]}}),/lista acotada/u);
 assert.throws(()=>run({cycleAudit:{...cycles,reciprocalPatterns:[{...cycles.reciprocalPatterns[0],forwardClaimIds:[]}]}}),/lista acotada/u);
});
test("rejects malformed or inconsistent indirect chain context",()=>{
 const malformed={version:"0.1.0",projectId:"p",items:[{findingId:"f1",candidateEntityId:" ",relatedDocumentIds:["d1"],linkedIndirectClaims:[{claimId:"c1"}],chainContextStatus:"identity-conflict-context"}]};
 assert.throws(()=>run({chainContext:malformed}),/identificador canónico/u);
 const empty={version:"0.1.0",projectId:"p",items:[{findingId:"f1",candidateEntityId:"e1",relatedDocumentIds:["d1"],linkedIndirectClaims:[],chainContextStatus:"identity-conflict-context"}]};
 assert.throws(()=>run({chainContext:empty}),/al menos una afirmación/u);
 const contradictory={version:"0.1.0",projectId:"p",items:[{findingId:"f1",candidateEntityId:"e1",relatedDocumentIds:["d1"],linkedIndirectClaims:[{claimId:"c1"}],chainContextStatus:"no-linked-indirect-claims"}]};
 assert.throws(()=>run({chainContext:contradictory}),/no puede contener/u);
});
