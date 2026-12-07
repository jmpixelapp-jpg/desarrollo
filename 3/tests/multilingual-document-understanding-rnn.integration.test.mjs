import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/index.js";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";
import { understandMultilingualProject } from "../dist/multilingual-project-understanding.js";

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
function externalRightsFixture(){
  const layer=(name,licenseId)=>({
    layer:name,licenseId,evidenceUrl:"https://example.org/rights/"+name,
    permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},
    rightsReview:{status:"approved",reviewerReference:"fixture-reviewer-"+name,reviewedAt:"2026-12-07",
      method:"fixture layer review",jurisdiction:"Brazil",evidenceUrl:"https://example.org/review/"+name},
    attributionRequired:false
  });
  return {
    provider:"approved-pd-fixture",title:"Public-domain narrative fixture",authorOrRightsholder:"Fixture author",
    sourceUrl:"https://example.org/source",release:"1.0.0",retrievedAt:"2026-12-07T00:00:00Z",
    checksumSha256:"d".repeat(64),textLicenseId:"CC0-1.0",annotationLicenseId:"CC0-1.0",
    jurisdiction:"Brazil",
    permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},
    privacyReview:{status:"approved",reviewerReference:"fixture-privacy-reviewer",reviewedAt:"2026-12-07",
      evidenceUrl:"https://example.org/privacy",method:"fixture privacy review"},
    retention:"private test only",accessControl:"restricted fixture workspace",attributionRequired:false,
    rightsLayers:[layer("text","CC0-1.0"),layer("underlying-work","public-domain"),
      layer("transcription","CC0-1.0"),layer("annotation","CC0-1.0")]
  };
}
function sourceModel(origin,variants){
  const examples=[];
  for(const [language,variant] of variants){
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      for(let i=0;i<2;i+=1){
        const provenance={origin,sourceId:origin==="external-corpus"?"approved-pd-fixture":"project-fixture",
          workId:origin+"-"+language+"-"+task,release:"1.0.0",
          licenseId:origin==="external-corpus"?"CC0-1.0":"project-created-internal",rightsVerified:true,
          ...(origin==="external-corpus"?{rightsEvidenceUrl:"https://example.org/rights/public-domain"}:{}),
          purpose:"training",split:"train"};
        examples.push({id:origin+":"+language+":"+task+":"+i,task,
          text:"Narrative sequence training example "+task+" "+i,label:i===0?"label-a":"label-b",
          language,variant,provenance,
          ...(origin==="external-corpus"?{
            rightsManifest:externalRightsFixture(),
            continuity:{continuityId:provenance.workId,sequenceIndex:i},
            annotationProvenance:{status:"source-annotation",method:"fixture annotation",reviewerReference:"fixture-annotator",
              reviewedAt:"2026-12-07",licenseId:"CC0-1.0",rightsVerified:true,
              rightsEvidenceUrl:"https://example.org/rights/public-domain"},
            variantReview:variant!==language?{status:"approved",reviewerReference:"fixture-variant-reviewer",reviewedAt:"2026-12-07",method:"fixture exact-variant review",evidenceUrl:"https://example.org/variant"}:undefined
          }:{})});
      }
    }
  }
  return NarrativeNeuralSequenceEngine.train(examples,{tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,learningRate:0.025,seed:81});
}
test("connects all eight RNN heads to full-document analysis and returns persistent chapter memory",()=>{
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
  for (const result of report.neuralEvidence.results) {
    const prefixState=engine.advanceMemory(text.slice(0,result.evidence.end),"es","es-ES");
    const expected=engine.predictFromMemoryState(result.task,prefixState,0.55);
    assert.equal(result.prediction.label,expected.label,"prediction must use only the narrative prefix through its evidence");
    assert.equal(result.prediction.confidence,expected.confidence);
  }
  assert.ok(report.neuralMemoryState && report.neuralMemoryState.chaptersSeen===1);
  const next=understandMultilingualDocument(snapshot("es","Mara volvió al pueblo al amanecer."),{
    neuralEngine:engine,neuralMemoryState:report.neuralMemoryState
  });
  assert.equal(next.neuralMemoryState?.chaptersSeen,2);
  assert.ok(next.neuralMemoryState);
  assert.ok(next.neuralMemoryState.processedChunks>report.neuralMemoryState.processedChunks);
});
test("carries recurrent state only across ordered chapters of the same narrative and exact locale",()=>{
  const engine=trainedEngine();
  const first=snapshot("es","Mara llegó al pueblo al amanecer. La plaza estaba vacía.");
  first.documentId="chapter-1";
  const second=snapshot("es","Mara recordó la conversación anterior y volvió a casa.");
  second.documentId="chapter-2";
  second.revision=2;
  const report=understandMultilingualProject({
    projectId:"rnn-integration",
    neuralEngine:engine,
    documents:[
      {snapshot:first,narrativeId:"story-main",chapterOrder:1},
      {snapshot:second,narrativeId:"story-main",chapterOrder:2}
    ]
  });
  assert.equal(report.documents.length,2);
  assert.equal(report.documents[0].neuralMemoryState?.chaptersSeen,1);
  assert.equal(report.documents[1].neuralMemoryState?.chaptersSeen,2);
  assert.ok(report.documents[1].neuralMemoryState.processedChunks>
    report.documents[0].neuralMemoryState.processedChunks);
});

test("rejects ambiguous or out-of-order narrative memory assignments",()=>{
  const engine=trainedEngine();
  const first=snapshot("es","Mara llegó al pueblo.");
  first.documentId="chapter-a";
  const second=snapshot("es","Mara regresó a casa.");
  second.documentId="chapter-b";
  second.revision=2;
  assert.throws(()=>understandMultilingualProject({
    projectId:"rnn-integration",neuralEngine:engine,
    documents:[{snapshot:first,narrativeId:"story-main"},{snapshot:second,narrativeId:"story-main",chapterOrder:2}]
  }),/narrativeId y chapterOrder deben proporcionarse juntos/u);
  assert.throws(()=>understandMultilingualProject({
    projectId:"rnn-integration",neuralEngine:engine,
    documents:[{snapshot:first,narrativeId:"story-main",chapterOrder:2},{snapshot:second,narrativeId:"story-main",chapterOrder:1}]
  }),/orden editorial estrictamente creciente/u);
});

test("abstains when exact language or variant is absent from the training checkpoint",()=>{
  const report=understandMultilingualDocument(snapshot("en",'Mara said: “I will return because it is safe.” Later, she left.'),{
    neuralEngine:trainedEngine()
  });
  assert.equal(report.neuralEvidence?.languageSupported,false);
  assert.equal(report.neuralEvidence?.variantSupported,false);
  assert.equal(report.neuralEvidence?.abstainedCount,report.neuralEvidence?.candidateCount);
});
test("routes English to an external specialist and other trained variants to the project model",()=>{
  const external=sourceModel("external-corpus",[["en","en"]]);
  const project=sourceModel("project-original",[["en","en"],["es","es-ES"]]);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project,external],"en","en"),external);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project,external],"es","es-ES"),project);
  const english=understandMultilingualDocument(snapshot("en","Mara said she would return."),{neuralEngines:[project,external]});
  assert.ok((english.neuralEvidence?.modelProvenanceCounts["external-corpus"]??0)>0);
  const spanish=understandMultilingualDocument(snapshot("es","Mara dijo que volvería."),{neuralEngines:[project,external]});
  assert.ok((spanish.neuralEvidence?.modelProvenanceCounts["project-original"]??0)>0);
});
