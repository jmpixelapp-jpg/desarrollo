import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS } from "../dist/narrative-neural-sequence-engine.js";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

const labels={
  character:["person","place"],memory:["first","recurring"],event:["event","non-event"],
  dialogue:["speaker-a","speaker-b"],reference:["entity-a","entity-b"],
  temporal:["earlier","later"],causal:["cause-cue","no-cause-cue"],coherence:["relation-a","relation-b"]
};
function trainedEngine(){
  const examples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    {id:task+"-a",task,text:"La narración presenta evidencia de "+task+" A.",label:labels[task][0],
      language:"es",variant:"es-ES",provenance:{origin:"synthetic-test",sourceId:"fixture-rnn-v1",workId:"train-"+task+"-a",
        release:"1.0.0",licenseId:"test-only",rightsVerified:false,purpose:"training",split:"train"}},
    {id:task+"-b",task,text:"La historia presenta evidencia distinta de "+task+" B.",label:labels[task][1],
      language:"es",variant:"es-ES",provenance:{origin:"synthetic-test",sourceId:"fixture-rnn-v1",workId:"train-"+task+"-b",
        release:"1.0.0",licenseId:"test-only",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  return NarrativeNeuralSequenceEngine.train(examples,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:77});
}
function snapshot(language,text){
  return {projectId:"rnn-integration",documentId:"story-1",revision:1,language,
    variantTag:language==="es"?"es-ES":"en",text,sourceFormat:"txt"};
}
test("connects all eight RNN heads to document analysis as exact-span candidates",()=>{
  const text='Mara dijo: “Volveré porque es necesario”. Después, ella salió.';
  const start=text.indexOf("Mara");
  const report=understandMultilingualDocument(snapshot("es",text),{
    neuralEngine:trainedEngine(),
    entityMentions:[{entityId:"mara",entityKind:"PER",status:"supported",annotationOrigin:"synthetic-test",
      evidence:{projectId:"rnn-integration",documentId:"story-1",revision:1,start,end:start+4,excerpt:"Mara"}}]
  });
  assert.equal(report.neuralEvidence?.languageSupported,true);
  assert.equal(report.neuralEvidence?.variantSupported,true);
  assert.ok(report.neuralEvidence && report.neuralEvidence.candidateCount>=8);
  const seen=new Set(report.neuralEvidence.results.map(x=>x.task));
  for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS)assert.ok(seen.has(task),task);
  assert.ok(report.neuralEvidence.results.every(x=>x.status==="candidate"||x.status==="insufficient-evidence"));
  assert.equal(report.counts.neuralEvidenceCandidates,report.neuralEvidence.candidateCount);
  assert.ok(report.limitations.some(x=>x.includes("no confirman personajes")));
});
test("abstains when a document's language or exact variant was not present in training",()=>{
  const report=understandMultilingualDocument(snapshot("en",'Mara said: “I will return because it is safe.” Later, she left.'),{
    neuralEngine:trainedEngine()
  });
  assert.equal(report.neuralEvidence?.languageSupported,false);
  assert.equal(report.neuralEvidence?.variantSupported,false);
  assert.equal(report.neuralEvidence?.abstainedCount,report.neuralEvidence?.candidateCount);
  assert.ok(report.limitations.some(x=>x.includes("tag exacto de variante")));
});
