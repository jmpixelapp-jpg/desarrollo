import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals, identifyNarrativeDialogueAttributionCandidates } from "../dist/index.js";

function snapshot(language,text){return {requestId:"dialogue-attribution-"+language,projectId:"dialogue-attribution-tests",documentId:"sample-"+language,revision:1,language,sourceFormat:"txt",text};}

test("links a quoted span to one same-sentence speech cue without inventing a speaker",()=>{
  const report=analyzeNarrativeSignals({requestId:"es-1",snapshot:snapshot("es","Mara dijo: «Vuelve mañana».")});
  const result=identifyNarrativeDialogueAttributionCandidates(report);
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.counts.candidateLinks,1);
  assert.equal(result.spans[0].status,"attribution-candidate-found");
  assert.equal(result.candidates[0].relativeOrder,"speech-before-quote");
  assert.equal(result.candidates[0].speakerResolution,"not-assessed");
  assert.equal(result.candidates[0].speechEvidence.excerpt,"dijo");
  assert.equal(result.candidates[0].dialogueEvidence.excerpt,"Vuelve mañana");
});

test("keeps multiple speech cues ambiguous instead of choosing the nearest",()=>{
  const report=analyzeNarrativeSignals({requestId:"en-1",snapshot:snapshot("en",'Mara said and replied, “Come back tomorrow.”')});
  const result=identifyNarrativeDialogueAttributionCandidates(report);
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.spans[0].status,"multiple-attribution-candidates");
  assert.equal(result.candidates.length,2);
  assert.ok(result.candidates.every(candidate=>candidate.status==="ambiguous-multiple-speech-predicates"));
});

test("retains quoted text without a speech cue as unattributed",()=>{
  const report=analyzeNarrativeSignals({requestId:"es-2",snapshot:snapshot("es",'«Vuelve mañana».')});
  const result=identifyNarrativeDialogueAttributionCandidates(report);
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.counts.unattributedSpans,1);
  assert.equal(result.candidates.length,0);
  assert.equal(result.spans[0].status,"no-same-sentence-speech-cue");
});

test("supports CJK quotation marks while retaining unresolved speaker identity",()=>{
  const report=analyzeNarrativeSignals({requestId:"zh-1",snapshot:snapshot("zh","她说：「明天回来。」")});
  const result=identifyNarrativeDialogueAttributionCandidates(report);
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.candidates.length,1);
  assert.equal(result.candidates[0].speakerResolution,"not-assessed");
});

test("rejects a signal whose evidence is detached from its declared sentence",()=>{
  const report=analyzeNarrativeSignals({requestId:"es-3",snapshot:snapshot("es","Mara dijo: «Vuelve».")});
  const broken={...report,signals:report.signals.map(signal=>signal.kind==="speech"?{...signal,evidence:{...signal.evidence,excerpt:"otra"}}:signal)};
  assert.throws(()=>identifyNarrativeDialogueAttributionCandidates(broken),/señal inválida/u);
});
