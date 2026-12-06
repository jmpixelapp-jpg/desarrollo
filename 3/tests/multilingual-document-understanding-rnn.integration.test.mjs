import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/narrative-neural-sequence-engine.js";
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

function sourceModel(origin, variants) {
  const examples=[];
  for(const [language,variant] of variants){
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      for(let i=0;i<2;i+=1){
        const provenance={origin,sourceId:origin==="external-corpus"?"litbank-fixture":"project-fixture",
          workId:origin+"-"+language+"-"+task+"-"+i,release:"1.0.0",
          licenseId:origin==="external-corpus"?"CC-BY-4.0":"project-created-internal",
          rightsVerified:true,
          ...(origin==="external-corpus"?{rightsEvidenceUrl:"https://creativecommons.org/licenses/by/4.0/"}:{}),
          purpose:"training",split:"train"};
        examples.push({
          id:origin+":"+language+":"+task+":"+i,task,
          text:"Narrative sequence training example "+task+" "+i,
          label:i===0?"label-a":"label-b",language,variant,provenance,
          ...(origin==="external-corpus"?{annotationProvenance:{
            status:"source-annotation",method:"fixture-only annotation contract",
            licenseId:"CC-BY-4.0",rightsVerified:true,
            rightsEvidenceUrl:"https://creativecommons.org/licenses/by/4.0/"
          }}:{})
        });
      }
    }
  }
  return NarrativeNeuralSequenceEngine.train(examples,{tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,learningRate:0.025,seed:81});
}
\nfunction snapshot(language,text){
  return {projectId:"rnn-integration",documentId:"story-1",revision:1,language,
    variantTag:language==="es"?"es-ES":"en",text,sourceFormat:"txt"};
}
test("connects all eight RNN heads to document analysis as exact-span candidates",()=>{
  const text='Mara dijo: “Volveré porque es necesario”. Después, ella salió.';
  const start=text.indexOf("Mara");
  const engine=trainedEngine();
  const report=understandMultilingualDocument(snapshot("es",text),{
    neuralEngine:engine,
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
  assert.ok(report.neuralMemoryState && report.neuralMemoryState.processedChunks > 0);
  assert.equal(report.neuralMemoryState.chaptersSeen,1);
  const nextChapter=understandMultilingualDocument(snapshot("es","Mara volvió al pueblo al amanecer."),{
    neuralEngine:engine,neuralMemoryState:report.neuralMemoryState
  });
  assert.ok(nextChapter.neuralMemoryState);
  assert.ok(nextChapter.neuralMemoryState.processedChunks>report.neuralMemoryState.processedChunks);
  assert.equal(nextChapter.neuralMemoryState.chaptersSeen,2);
});

test("routes English to the external specialist and other trained variants to the multilingual project model",()=>{
  const external=sourceModel("external-corpus",[["en","en"]]);
  const project=sourceModel("project-original",[["en","en"],["es","es-ES"]]);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project,external],"en","en"),external);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project,external],"es","es-ES"),project);
  const english=understandMultilingualDocument(snapshot("en",'Mara said: “I will return because it is safe.” Later, she left.'),{neuralEngines:[project,external]});
  assert.ok((english.neuralEvidence?.modelProvenanceCounts["external-corpus"]??0)>0);
  const spanish=understandMultilingualDocument(snapshot("es",'Mara dijo: “Volveré porque es necesario”. Después, ella salió.'),{neuralEngines:[project,external]});
  assert.ok((spanish.neuralEvidence?.modelProvenanceCounts["project-original"]??0)>0);
});
\ntest("abstains when a document's language or exact variant was not present in training",()=>{
  const report=understandMultilingualDocument(snapshot("en",'Mara said: “I will return because it is safe.” Later, she left.'),{
    neuralEngine:trainedEngine()
  });
  assert.equal(report.neuralEvidence?.languageSupported,false);
  assert.equal(report.neuralEvidence?.variantSupported,false);
  assert.equal(report.neuralEvidence?.abstainedCount,report.neuralEvidence?.candidateCount);
  assert.ok(report.limitations.some(x=>x.includes("tag exacto de variante")));
});
