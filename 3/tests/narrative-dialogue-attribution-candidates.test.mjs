import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals, identifyNarrativeDialogueAttributionCandidates } from "../dist/index.js";

function snapshot(language,text){return {requestId:"dialogue-attribution-"+language,projectId:"dialogue-attribution-tests",documentId:"sample-"+language,revision:1,language,sourceFormat:"txt",text};}
function analyze(language,text){const source=snapshot(language,text);return {source,report:analyzeNarrativeSignals({requestId:"run-"+language,snapshot:source})};}

test("links a quoted span to one same-sentence speech cue without inventing a speaker",()=>{
  const {source,report}=analyze("es","Mara dijo: «Vuelve mañana».");
  const result=identifyNarrativeDialogueAttributionCandidates({snapshot:source,report});
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.counts.candidateLinks,1);
  assert.equal(result.spans[0].status,"attribution-candidate-found");
  assert.equal(result.candidates[0].relativeOrder,"speech-before-quote");
  assert.equal(result.candidates[0].speakerResolution,"not-assessed");
  assert.equal(result.candidates[0].speechEvidence.excerpt,"dijo");
  assert.equal(result.candidates[0].dialogueEvidence.excerpt,"Vuelve mañana");
});

test("keeps multiple speech cues ambiguous instead of choosing the nearest",()=>{
  const {source,report}=analyze("en",'Mara said and replied, “Come back tomorrow.”');
  const result=identifyNarrativeDialogueAttributionCandidates({snapshot:source,report});
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.spans[0].status,"multiple-attribution-candidates");
  assert.equal(result.candidates.length,2);
  assert.ok(result.candidates.every(candidate=>candidate.status==="ambiguous-multiple-speech-predicates"));
});

test("retains quoted text without a speech cue as unattributed",()=>{
  const {source,report}=analyze("es",'«Vuelve mañana».');
  const result=identifyNarrativeDialogueAttributionCandidates({snapshot:source,report});
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.counts.unattributedSpans,1);
  assert.equal(result.candidates.length,0);
  assert.equal(result.spans[0].status,"no-same-sentence-speech-cue");
});

test("supports CJK quotation marks while retaining unresolved speaker identity",()=>{
  const {source,report}=analyze("zh","她说：「明天回来。」");
  const result=identifyNarrativeDialogueAttributionCandidates({snapshot:source,report});
  assert.equal(result.counts.dialogueSpans,1);
  assert.equal(result.candidates.length,1);
  assert.equal(result.candidates[0].speakerResolution,"not-assessed");
});

test("rejects a signal whose evidence is detached from its declared sentence",()=>{
  const {source,report}=analyze("es","Mara dijo: «Vuelve».");
  const broken={...report,signals:report.signals.map(signal=>signal.kind==="speech"?{...signal,evidence:{...signal.evidence,excerpt:"otra"}}:signal)};
  assert.throws(()=>identifyNarrativeDialogueAttributionCandidates({snapshot:source,report:broken}),/señal inválida/u);
  assert.throws(()=>identifyNarrativeDialogueAttributionCandidates({snapshot:{...source,text:"Texto alterado"},report}),/no coincide exactamente con el snapshot/u);
});
