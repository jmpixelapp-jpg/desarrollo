import test from "node:test";
import assert from "node:assert/strict";
import { extractNarrativeResponseFeatures, fitNarrativeAnswerThreshold, fitNarrativeResponseTemperature, predictNarrativeResponseMode, trainNarrativeResponseModeHead } from "../scripts/train-narrative-response-mode-head.mjs";

function makeRecord(index,split,kind){
 const first="Relato "+index+": Mara escondió el mapa "+(index%2?"junto al faro":"bajo el puente")+" antes del amanecer.";
 const second="Más tarde Leo encontró el mapa donde Mara lo había dejado en el relato "+index+".";
 const docs=[{documentId:"story-"+index+"-chapter-1",revision:1,text:first},
  {documentId:"story-"+index+"-chapter-2",revision:1,text:second}];
 const location=index%2?"junto al faro":"bajo el puente";
 const evidence=[{documentId:docs[0].documentId,revision:1,start:first.indexOf(location),end:first.indexOf(location)+location.length,excerpt:location,interpretation:"explicit"},
  {documentId:docs[1].documentId,revision:1,start:second.indexOf("donde Mara lo había dejado"),end:second.indexOf("donde Mara lo había dejado")+"donde Mara lo había dejado".length,excerpt:"donde Mara lo había dejado",interpretation:"explicit"}];
 const question={id:"q-"+index,task:"cross-document",question:"¿Dónde encontró Leo el mapa?",answerability:"answerable",expectedAnswer:location,evidence,rationale:"La referencia conecta el segundo capítulo con el primero."};
 if(kind==="abstain")Object.assign(question,{task:"insufficient-information",question:"¿Qué ocurrió después de cien años?",answerability:"insufficient",expectedAnswer:null,evidence:[]});
 if(kind==="contradiction")Object.assign(question,{task:"contradiction",answerability:"contradictory",expectedAnswer:"La historia presenta dos ubicaciones incompatibles.",evidence});
 if(kind==="continuation")Object.assign(question,{task:"story-continuation",question:"Continúa manteniendo la ubicación del mapa.",answerability:"answerable",expectedAnswer:"Leo devolvió el mapa a Mara junto al faro.",evidence});
 return {contractVersion:"1.0.0",storyId:"story-"+index,language:"es",variantTag:"es-ES",split,
  source:{kind:"original",sourceId:"test-owned-"+index,licenseId:"PROJECT-ORIGINAL"},
  documents:docs,questions:[question],review:{status:"human-verified",reviewerId:"reviewer-test",reviewedAt:"2026-12-17T12:00:00Z"}};
}
const kinds=["answer","abstain","contradiction","continuation"];
function dataset(){
 const records=[];let id=0;
 for(const split of ["train","calibration","test"])for(const kind of kinds)records.push(makeRecord(id++,split,kind));
 return records;
}

test("extracts deterministic Unicode character n-gram features from complete narrative context",()=>{
 const text="第一章：Mara escondió la llave. الفصل الثاني: وجدها Leo.";
 const first=extractNarrativeResponseFeatures(text),second=extractNarrativeResponseFeatures(text);
 assert.deepEqual(first,second);
 assert.ok(first.length>0);
 assert.ok(first.every(id=>Number.isSafeInteger(id)&&id>=0&&id<8192));
});

test("preserves question signal when long story context exceeds the feature budget",()=>{
 const contextA="Relato largo: Mara caminó junto al río. ".repeat(1200);
 const contextB="Relato largo: Leo esperó junto a la estación. ".repeat(1200);
 const questionA="\u241eQUESTION\u241e\n¿Dónde dejó Mara la llave?";
 const questionB="\u241eQUESTION\u241e\n¿Quién esperó junto a la estación?";
 const first=extractNarrativeResponseFeatures(contextA+questionA,{maxCodepoints:24000});
 const second=extractNarrativeResponseFeatures(contextA+questionB,{maxCodepoints:24000});
 const changedContext=extractNarrativeResponseFeatures(contextB+questionA,{maxCodepoints:24000});
 assert.notDeepEqual(first,second,"la pregunta debe influir en las características aunque el relato sea largo");
 assert.notDeepEqual(first,changedContext,"el contexto narrativo también debe seguir representado");
 assert.ok(first.length<=80);
});

test("trains a response-mode MLP on train stories, selects by calibration and reports held-out test",()=>{
 const result=trainNarrativeResponseModeHead(dataset(),{epochs:5,patience:2});
 assert.equal(result.scope,"response-mode-classification-only");
 assert.equal(result.splitAudit.recordsBySplit.train,4);
 assert.deepEqual(result.splitAudit.examples,{train:4,calibration:4,test:4});
 assert.equal(result.trainingClassCounts.answer,1);
 assert.equal(result.trainingClassCounts.abstain,1);
 assert.equal(result.test.examples,4);
 assert.equal(result.testMajorityBaseline.examples,4);
 assert.equal(result.testMajorityBaseline.baseline,"train-majority-class");
 assert.equal(result.test.confusion.length,4);
 assert.equal(result.configuration.bestEpoch>=1,true);
 assert.equal(result.testByLanguage.es.examples,4);
 assert.equal(result.testByVariant["es-ES"].examples,4);
 const expectedPolicy=result.answerDecisionCalibration.threshold===null?
  "uncalibrated-argmax":"calibration-answer-recall-at-precision-floor";
 assert.equal(result.testByVariant["es-ES"].decisionPolicy,expectedPolicy);
 assert.equal(result.testByLanguage.es.decisionPolicy,expectedPolicy);
 assert.equal(result.model.labels.length,4);
 assert.ok(result.limitations.some(item=>item.includes("does not generate answer text")));
 const prediction=predictNarrativeResponseMode(result.model,{question:"¿Dónde estaba el mapa?",contextDocuments:[{documentId:"infer-1",revision:1,text:"Mara dejó el mapa junto al faro."}]});
 assert.ok(kinds.includes(prediction.targetKind));
 assert.equal(Object.keys(prediction.probabilities).length,4);
 assert.ok(Math.abs(Object.values(prediction.probabilities).reduce((sum,value)=>sum+value,0)-1)<1e-9);
});

test("fits probability temperature on calibration rows and preserves normalized inference",()=>{
 const records=dataset();
 const result=trainNarrativeResponseModeHead(records,{epochs:5,patience:2});
 const changedTest=structuredClone(records);
 for(const record of changedTest.filter(item=>item.split==="test")){
  const question=record.questions[0];
  if(question.answerability==="answerable"){
   question.answerability="insufficient";question.task="insufficient-information";question.expectedAnswer=null;question.evidence=[];
  }else{
   question.answerability="answerable";question.task="cross-document";question.expectedAnswer="Respuesta de prueba.";question.evidence=[{
    documentId:record.documents[0].documentId,revision:1,start:0,end:6,excerpt:record.documents[0].text.slice(0,6),interpretation:"explicit"
   }];
  }
 }
 const changedResult=trainNarrativeResponseModeHead(changedTest,{epochs:5,patience:2});
 assert.equal(result.temperatureCalibration.temperature,changedResult.temperatureCalibration.temperature,
  "cambiar etiquetas test no puede alterar la temperatura ajustada con calibration");
 assert.equal(result.answerDecisionCalibration.threshold,changedResult.answerDecisionCalibration.threshold,
  "cambiar etiquetas test no puede alterar el umbral de respuesta ajustado con calibration");
 assert.equal(result.temperatureCalibration.fitSplit,"calibration");
 assert.ok(result.temperatureCalibration.temperature>=0.25&&result.temperatureCalibration.temperature<=4);
 assert.ok(Number.isFinite(result.temperatureCalibration.calibrated.crossEntropy));
 assert.ok(Number.isFinite(result.test.crossEntropy));
 assert.equal(result.schemaVersion,"data30-narrative-response-mode-head/1.3.0");
 assert.equal(result.configuration.minimumAnswerPrecision,0.8);
 assert.equal(result.calibrationByLanguage.es.examples,4);
 assert.equal(result.calibrationByVariant["es-ES"].examples,4);
 assert.equal(result.answerDecisionCalibration.fitSplit,"calibration");
 assert.equal(result.answerDecisionCalibration.selection,"maximum-answer-recall-subject-to-minimum-answer-precision");
 assert.equal(result.answerDecisionCalibration.minimumPrecision,0.8);
 assert.ok(result.answerDecisionCalibration.threshold===null||
  (result.answerDecisionCalibration.threshold>=0&&result.answerDecisionCalibration.threshold<=1));
 const modelWithoutTemperature={...result.model};delete modelWithoutTemperature.temperature;
 const defaultPrediction=predictNarrativeResponseMode(modelWithoutTemperature,{
  question:"¿Dónde estaba el mapa?",contextDocuments:[{documentId:"infer-1",revision:1,text:"Mara dejó el mapa junto al faro."}]
 });
 const calibrated=predictNarrativeResponseMode(result.model,{
  question:"¿Dónde estaba el mapa?",contextDocuments:[{documentId:"infer-1",revision:1,text:"Mara dejó el mapa junto al faro."}]
 });
 assert.ok(Math.abs(Object.values(calibrated.probabilities).reduce((sum,value)=>sum+value,0)-1)<1e-9);
 assert.ok(kinds.includes(defaultPrediction.targetKind));
 assert.ok(kinds.includes(calibrated.targetKind));
 assert.ok(["uncalibrated-argmax","calibration-answer-recall-at-precision-floor"].includes(calibrated.decisionPolicy));
 assert.equal(calibrated.decisionPolicy,result.model.answerThreshold===null?
  "uncalibrated-argmax":"calibration-answer-recall-at-precision-floor");
 assert.throws(()=>predictNarrativeResponseMode({...result.model,temperature:0},{
  question:"¿Dónde estaba el mapa?",contextDocuments:[{documentId:"infer-1",revision:1,text:"Mara dejó el mapa junto al faro."}]
 }),/temperatura serializada/u);
 assert.throws(()=>predictNarrativeResponseMode({...result.model,answerThreshold:1.5},{
  question:"¿Dónde estaba el mapa?",contextDocuments:[{documentId:"infer-1",revision:1,text:"Mara dejó el mapa junto al faro."}]
 }),/umbral answer serializado/u);
 assert.throws(()=>predictNarrativeResponseMode({...result.model,answerThresholdMinimumPrecision:0},{
  question:"¿Dónde estaba el mapa?",contextDocuments:[{documentId:"infer-1",revision:1,text:"Mara dejó el mapa junto al faro."}]
 }),/precisión mínima serializada/u);
});
test("answer threshold chooses maximum calibration recall under a precision floor",()=>{
 const result=trainNarrativeResponseModeHead(dataset(),{epochs:5,patience:2});
 const rows=[
  {features:extractNarrativeResponseFeatures("Mara escondió el mapa bajo el puente."),target:0},
  {features:extractNarrativeResponseFeatures("No hay datos suficientes para responder."),target:1},
  {features:extractNarrativeResponseFeatures("La historia se contradice."),target:2},
  {features:extractNarrativeResponseFeatures("Continúa la historia."),target:3}
 ];
 const selected=fitNarrativeAnswerThreshold(rows,result.model,{minimumPrecision:0.5});
 assert.ok(selected.threshold===null||selected.threshold>=0&&selected.threshold<=1);
 assert.equal(selected.minimumPrecision,0.5);
 assert.throws(()=>fitNarrativeAnswerThreshold([],result.model),/calibration/u);
 assert.throws(()=>fitNarrativeAnswerThreshold(rows,result.model,{minimumPrecision:0}),/minimumPrecision/u);
});
test("allows an explicit precision floor and rejects unsafe values",()=>{
 const records=dataset();
 const relaxed=trainNarrativeResponseModeHead(records,{epochs:5,patience:2,minimumAnswerPrecision:0.5});
 assert.equal(relaxed.configuration.minimumAnswerPrecision,0.5);
 assert.equal(relaxed.answerDecisionCalibration.minimumPrecision,0.5);
 assert.equal(relaxed.answerDecisionCalibration.fitSplit,"calibration");
 assert.throws(()=>trainNarrativeResponseModeHead(records,{minimumAnswerPrecision:0}),/precisión mínima/u);
 assert.throws(()=>trainNarrativeResponseModeHead(records,{minimumAnswerPrecision:1.1}),/precisión mínima/u);
});
test("rejects invalid calibration temperature search parameters",()=>{
 assert.throws(()=>fitNarrativeResponseTemperature([],{},{}),/calibration/u);
 assert.throws(()=>fitNarrativeResponseTemperature([{features:[],target:0}],{}, {minimum:2,maximum:1}),/temperatura/u);
});
test("rejects missing independent calibration/test partitions",()=>{
 const records=dataset().filter(record=>record.split!=="test");
 assert.throws(()=>trainNarrativeResponseModeHead(records),/train, calibration y test/u);
});

test("threshold sweep keeps tied probabilities together and reports consistent counts",()=>{
 const result=trainNarrativeResponseModeHead(dataset(),{epochs:5,patience:2});
 const positive=extractNarrativeResponseFeatures("Mara encontró la llave junto al faro.");
 const negative=extractNarrativeResponseFeatures("No hay información suficiente en el relato.");
 const rows=[
  ...Array.from({length:12},(_,index)=>({features:index%2?positive:negative,target:index%2?0:1})),
  ...Array.from({length:8},(_,index)=>({features:index%2?positive:negative,target:index%2?0:2}))
 ];
 const selected=fitNarrativeAnswerThreshold(rows,result.model,{minimumPrecision:0.5});
 if(selected.threshold!==null){
  assert.ok(selected.precision+1e-12>=0.5);
  assert.equal(selected.truePositive+selected.falseNegative,10);
  assert.equal(selected.truePositive+selected.falsePositive,selected.coverage*rows.length);
  assert.ok(Math.abs(selected.recall-selected.truePositive/10)<1e-12);
  assert.ok(Math.abs(selected.precision-selected.truePositive/(selected.truePositive+selected.falsePositive||1))<1e-12);
 }
});
