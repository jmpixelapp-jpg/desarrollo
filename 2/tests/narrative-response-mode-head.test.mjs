import test from "node:test";
import assert from "node:assert/strict";
import { extractNarrativeResponseFeatures, predictNarrativeResponseMode, trainNarrativeResponseModeHead } from "../scripts/train-narrative-response-mode-head.mjs";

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
 assert.ok(first.length<=80);
});

test("retains coarse event order instead of treating a narrative as an unordered n-gram bag",()=>{
 const first=extractNarrativeResponseFeatures("Mara entregó la llave a Leo antes del amanecer.");
 const reordered=extractNarrativeResponseFeatures("Antes del amanecer Leo entregó la llave a Mara.");
 assert.notDeepEqual(first,reordered,"el orden y la posición relativa de los mismos elementos deben alterar la representación");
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

test("reserves question features when long context competes for a small feature budget",()=>{
 const question=String.fromCodePoint(0x241e)+"QUESTION"+String.fromCodePoint(0x241e)+"\n¿Quién conservó la llave?";
 const contextA="Mara caminó junto al río y encontró una caja. ".repeat(900);
 const contextB="Leo esperó junto a la estación y encontró una carta. ".repeat(900);
 const first=extractNarrativeResponseFeatures(contextA+question,{maxFeatures:8,maxCodepoints:24000});
 const second=extractNarrativeResponseFeatures(contextB+question,{maxFeatures:8,maxCodepoints:24000});
 const overlap=first.filter(id=>second.includes(id)).length;
 assert.ok(overlap>=1,"la pregunta compartida debe conservar alguna señal aunque cambie el contexto largo");
 assert.ok(first.length<=8&&second.length<=8);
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
 assert.equal(result.model.labels.length,4);
 assert.ok(result.limitations.some(item=>item.includes("does not generate answer text")));
 const prediction=predictNarrativeResponseMode(result.model,{question:"¿Dónde estaba el mapa?",contextDocuments:[{documentId:"infer-1",revision:1,text:"Mara dejó el mapa junto al faro."}]});
 assert.ok(kinds.includes(prediction.targetKind));
 assert.equal(Object.keys(prediction.probabilities).length,4);
 assert.ok(Math.abs(Object.values(prediction.probabilities).reduce((sum,value)=>sum+value,0)-1)<1e-9);
});

test("rejects missing independent calibration/test partitions",()=>{
 const records=dataset().filter(record=>record.split!=="test");
 assert.throws(()=>trainNarrativeResponseModeHead(records),/train, calibration y test/u);
});
