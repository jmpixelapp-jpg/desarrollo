import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals } from "../dist/narrative-signal-analysis.js";
import { identifyNarrativeTemporalRelationCandidates } from "../dist/narrative-temporal-relation-candidates.js";

function analyze(text,language="es") {
 const snapshot={projectId:"synthetic",documentId:"temporal-1",revision:1,language,sourceFormat:"txt",text};
 return analyzeNarrativeSignals({requestId:"temporal-candidates",snapshot});
}
test("detects explicit after relation between adjacent event candidates",()=>{
 const report=analyze("Mara abrió la puerta. Después, ella salió.");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"unresolved");
 assert.equal(result.relations[0].status,"ambiguous");
 assert.equal(result.unresolvedCueCount,1);
});
test("recognizes unambiguous English before/after cues conservatively",()=>{
 const report=analyze("Mara opened the door. Later, she left.","en");
 const result=identifyNarrativeTemporalRelationCandidates(report);
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"after");
 assert.equal(result.relations[0].status,"candidate");
 assert.equal(report.sentences[result.relations[0].cue.sentenceIndex].evidence.excerpt,"Later, she left.");
});
test("orients before relative to the current event, not the earlier event",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Mara abrió la puerta. Antes, ella salió."));
 assert.equal(result.relations.length,1);
 const relation=result.relations[0];
 assert.equal(relation.relation,"before");
 assert.equal(relation.referenceEventEvidence.excerpt,"Mara abrió la puerta.");
 assert.equal(relation.currentEventEvidence.excerpt,"Antes, ella salió.");
 assert.ok(relation.referenceEventId.length>0);
 assert.ok(relation.currentEventId.length>0);
 assert.notEqual(relation.referenceEventId,relation.currentEventId);
 assert.equal("earlierOrReferenceEventId" in relation,false);
});
test("recognizes simultaneous markers only as candidates, never as causal links",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Mara abrió la ventana. Mientras tanto, Leo abrió la puerta."));
 assert.equal(result.relations.length,1);
 assert.equal(result.relations[0].relation,"simultaneous");
 assert.equal(result.relations[0].status,"candidate");
 assert.equal("causalRelation" in result.relations[0],false);
});
test("does not invent a reference event when the temporal cue is first",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Antes, Mara abrió la puerta."));
 assert.equal(result.relations.length,0);
 assert.equal(result.unresolvedCueCount,1);
});
test("preserves evidence and distinguishes temporal order from causality",()=>{
 const result=identifyNarrativeTemporalRelationCandidates(analyze("Mara abrió la puerta. Luego, ella salió."));
 const relation=result.relations[0];
 assert.equal(relation.relation,"sequence-unspecified");
 assert.equal(relation.cue.evidence.excerpt,"Luego");
 assert.equal(relation.referenceEventEvidence.excerpt,"Mara abrió la puerta.");
 assert.equal(relation.currentEventEvidence.excerpt,"Luego, ella salió.");
});
