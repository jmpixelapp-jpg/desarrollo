#!/usr/bin/env node
/**
 * DATA-30 narrative response-mode neural head.
 * Learns only the response mode (answer/abstain/contradiction/continuation)
 * from complete story context plus question. It does NOT generate answers.
 */
import { createHash } from "node:crypto";
import { chmod, mkdir, readFile, realpath, rename, rm, writeFile, lstat } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, relative, resolve, sep, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateNarrativeSupervisionDataset } from "../dist/index.js";

export const NARRATIVE_RESPONSE_KINDS = Object.freeze(["answer","abstain","contradiction","continuation"]);
const VOCAB_SIZE=8192, EMBEDDING_DIM=16, HIDDEN_DIM=32, FEATURE_LIMIT=80;
const DEFAULT_OUTPUT=resolve(homedir(),".data30-narrative-response-head");
function invariant(value,message){if(!value)throw new TypeError("DATA-30 narrative head: "+message);}
function fnv1a(value){let hash=0x811c9dc5;for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,0x01000193);}return hash>>>0;}
function random(seed){let state=(seed>>>0)||1;return()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296;};}
function sha256(value){return createHash("sha256").update(value,"utf8").digest("hex");}
function targetKind(question){
 if(question.answerability==="insufficient")return "abstain";
 if(question.answerability==="contradictory")return "contradiction";
 if(question.task==="story-continuation")return "continuation";
 return "answer";
}
function narrativeText(question){
 const context=question.documents.map((document,index)=>"\u241eDOCUMENT_"+index+"\u241e\n"+document.text).join("\n");
 return context+"\n\u241eQUESTION\u241e\n"+question.question;
}
/** Hash Unicode character n-grams over the complete story/question input. */
export function extractNarrativeResponseFeatures(text,{vocabSize=VOCAB_SIZE,maxFeatures=FEATURE_LIMIT,maxCodepoints=24000}={}){
 invariant(typeof text==="string"&&text.length>0,"se necesita contexto narrativo y pregunta.");
 invariant(Number.isSafeInteger(vocabSize)&&vocabSize>1&&Number.isSafeInteger(maxFeatures)&&maxFeatures>0&&Number.isSafeInteger(maxCodepoints)&&maxCodepoints>=100,"parámetros de características inválidos.");
 const normalized=text.normalize("NFKC").toLocaleLowerCase("und");
 let chars=Array.from(normalized);
 const questionMarker="\u241eQUESTION\u241e\n";
 const markerIndex=normalized.lastIndexOf(questionMarker);
 if(chars.length>maxCodepoints){
  const sampleEvenly=(source,limit)=>{
   if(source.length<=limit)return source;
   if(limit<=0)return [];
   if(limit===1)return [source[Math.floor((source.length-1)/2)]];
   const sampled=[];for(let i=0;i<limit;i++)sampled.push(source[Math.floor(i*(source.length-1)/(limit-1))]);
   return sampled;
  };
  if(markerIndex>=0){
   const context=Array.from(normalized.slice(0,markerIndex));
   const question=Array.from(normalized.slice(markerIndex+questionMarker.length));
   const marker=Array.from(questionMarker);
   const questionBudget=Math.min(question.length,Math.max(1,Math.floor(maxCodepoints/4)));
   const contextBudget=Math.max(0,maxCodepoints-marker.length-questionBudget);
   chars=[...sampleEvenly(context,contextBudget),...marker,...sampleEvenly(question,questionBudget)];
  }else{
   chars=sampleEvenly(chars,maxCodepoints);
  }
 }
 const frequencies=new Map();
 for(let n=2;n<=5;n++)for(let i=0;i+n<=chars.length;i++){
  const gram=chars.slice(i,i+n).join("");const id=fnv1a(gram)%vocabSize;
  frequencies.set(id,(frequencies.get(id)??0)+1);
 }
 return [...frequencies.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,maxFeatures).map(([id])=>id);
}
function initialize(seed){
 const rand=random(seed),embed=new Float32Array(VOCAB_SIZE*EMBEDDING_DIM),w1=new Float32Array(EMBEDDING_DIM*HIDDEN_DIM),
  b1=new Float32Array(HIDDEN_DIM),w2=new Float32Array(HIDDEN_DIM*NARRATIVE_RESPONSE_KINDS.length),b2=new Float32Array(NARRATIVE_RESPONSE_KINDS.length);
 const e=Math.sqrt(3/EMBEDDING_DIM),h=Math.sqrt(6/(EMBEDDING_DIM+HIDDEN_DIM)),o=Math.sqrt(6/(HIDDEN_DIM+4));
 for(let i=0;i<embed.length;i++)embed[i]=(rand()*2-1)*e;
 for(let i=0;i<w1.length;i++)w1[i]=(rand()*2-1)*h;
 for(let i=0;i<w2.length;i++)w2[i]=(rand()*2-1)*o;
 return {embed,w1,b1,w2,b2};
}
function forward(features,model,temperature=1){
 const x=new Float32Array(EMBEDDING_DIM),h=new Float32Array(HIDDEN_DIM),pre=new Float32Array(HIDDEN_DIM),logits=new Float64Array(4);
 for(const id of features){const offset=id*EMBEDDING_DIM;for(let d=0;d<EMBEDDING_DIM;d++)x[d]+=model.embed[offset+d]/features.length;}
 for(let j=0;j<HIDDEN_DIM;j++){let sum=model.b1[j];for(let d=0;d<EMBEDDING_DIM;d++)sum+=x[d]*model.w1[d*HIDDEN_DIM+j];pre[j]=sum;h[j]=Math.max(0,sum);}
 let max=-Infinity;for(let c=0;c<4;c++){let sum=model.b2[c];for(let j=0;j<HIDDEN_DIM;j++)sum+=h[j]*model.w2[j*4+c];logits[c]=sum;max=Math.max(max,sum);}
 let total=0;for(let c=0;c<4;c++){logits[c]=Math.exp((logits[c]-max)/temperature);total+=logits[c];}for(let c=0;c<4;c++)logits[c]/=total;
 return {x,h,pre,probabilities:logits};
}
/** Inference adapter for a serialized private model; returns mode probabilities only. */
export function predictNarrativeResponseMode(model,{question,contextDocuments}={}){
 invariant(model&&typeof model==="object"&&Array.isArray(model.labels)&&
  JSON.stringify(model.labels)===JSON.stringify(NARRATIVE_RESPONSE_KINDS),"modelo o etiquetas de salida incompatibles.");
 const lengths={embed:VOCAB_SIZE*EMBEDDING_DIM,w1:EMBEDDING_DIM*HIDDEN_DIM,b1:HIDDEN_DIM,w2:HIDDEN_DIM*4,b2:4};
 for(const [name,length] of Object.entries(lengths))invariant((Array.isArray(model[name])||(ArrayBuffer.isView(model[name])&&!(model[name] instanceof DataView)))&&model[name].length===length&&Array.from(model[name]).every(Number.isFinite),"pesos inválidos: "+name);
 invariant(typeof question==="string"&&Array.isArray(contextDocuments)&&contextDocuments.length>0&&
  contextDocuments.every(item=>item&&typeof item.text==="string"),"se requiere una pregunta y todos los documentos de contexto.");
 if(Object.hasOwn(model,"temperature"))invariant(Number.isFinite(model.temperature)&&model.temperature>0,
  "la temperatura serializada debe ser positiva y finita.");
 if(Object.hasOwn(model,"answerThreshold")&&model.answerThreshold!==null)
  invariant(Number.isFinite(model.answerThreshold)&&model.answerThreshold>=0&&model.answerThreshold<=1,
   "el umbral answer serializado debe estar entre 0 y 1.");
 if(Object.hasOwn(model,"answerThresholdMinimumPrecision"))
  invariant(Number.isFinite(model.answerThresholdMinimumPrecision)&&model.answerThresholdMinimumPrecision>0&&
   model.answerThresholdMinimumPrecision<=1,"la precisión mínima serializada debe estar entre 0 y 1.");
 const features=extractNarrativeResponseFeatures(narrativeText({question,documents:contextDocuments}));
 const temperature=Object.hasOwn(model,"temperature")?model.temperature:1;
 const output=forward(features,{embed:model.embed,w1:model.w1,b1:model.b1,w2:model.w2,b2:model.b2},temperature).probabilities;
 const threshold=model.answerThreshold??null;
 const best=predictClass(output,threshold);
 return {targetKind:NARRATIVE_RESPONSE_KINDS[best],probabilities:Object.fromEntries(NARRATIVE_RESPONSE_KINDS.map((label,index)=>[label,output[index]])),
  decisionPolicy:threshold===null?"uncalibrated-argmax":"calibration-answer-recall-at-precision-floor"};
}
function trainOne(features,target,model,rate,weight){
 const f=forward(features,model),delta=Float32Array.from(f.probabilities);for(let c=0;c<4;c++)delta[c]*=weight;delta[target]-=weight;
 const deltaH=new Float32Array(HIDDEN_DIM),deltaX=new Float32Array(EMBEDDING_DIM);
 for(let j=0;j<HIDDEN_DIM;j++){let grad=0;for(let c=0;c<4;c++){const offset=j*4+c;grad+=delta[c]*model.w2[offset];model.w2[offset]-=rate*f.h[j]*delta[c];}deltaH[j]=f.pre[j]>0?grad:0;model.b1[j]-=rate*deltaH[j];}
 for(let d=0;d<EMBEDDING_DIM;d++){let grad=0;for(let j=0;j<HIDDEN_DIM;j++){const offset=d*HIDDEN_DIM+j;grad+=deltaH[j]*model.w1[offset];model.w1[offset]-=rate*f.x[d]*deltaH[j];}deltaX[d]=grad;}
 for(const id of features){const offset=id*EMBEDDING_DIM;for(let d=0;d<EMBEDDING_DIM;d++)model.embed[offset+d]-=rate*deltaX[d]/features.length;}
 for(let c=0;c<4;c++)model.b2[c]-=rate*delta[c];
 return -Math.log(Math.max(1e-12,f.probabilities[target]));
}
function score(rows,model,temperature=1){
 const confusion=Array.from({length:4},()=>Array(4).fill(0));let correct=0,loss=0;
 for(const row of rows){const p=forward(row.features,model,temperature).probabilities;let predicted=0;for(let i=1;i<4;i++)if(p[i]>p[predicted])predicted=i;
  confusion[row.target][predicted]++;if(predicted===row.target)correct++;loss-=Math.log(Math.max(1e-12,p[row.target]));}
 const perClass=confusion.map((line,c)=>{const tp=line[c],support=line.reduce((a,b)=>a+b,0),predicted=confusion.reduce((sum,row)=>sum+row[c],0),precision=tp/(predicted||1),recall=tp/(support||1),f1=precision+recall?2*precision*recall/(precision+recall):0;return{support,predicted,precision,recall,f1};});
 const active=perClass.filter(x=>x.support>0);
 return {examples:rows.length,accuracy:rows.length?correct/rows.length:0,macroF1:active.length?active.reduce((s,x)=>s+x.f1,0)/active.length:null,balancedAccuracy:active.length?active.reduce((s,x)=>s+x.recall,0)/active.length:null,crossEntropy:rows.length?loss/rows.length:null,confusion,perClass};
}
/** Fit one scalar temperature on calibration only; test labels are never consulted. */
export function fitNarrativeResponseTemperature(rows,model,{minimum=0.25,maximum=4,steps=76}={}){
 invariant(Array.isArray(rows)&&rows.length>0,"se requieren ejemplos de calibration.");
 invariant(Number.isFinite(minimum)&&minimum>0&&Number.isFinite(maximum)&&maximum>minimum&&
  Number.isSafeInteger(steps)&&steps>=2&&steps<=500,"rango de temperatura inválido.");
 let best={temperature:1,crossEntropy:score(rows,model,1).crossEntropy};
 for(let index=0;index<=steps;index++){
  const fraction=index/steps;
  const temperature=Math.exp(Math.log(minimum)+(Math.log(maximum)-Math.log(minimum))*fraction);
  const candidate=score(rows,model,temperature);
  if(candidate.crossEntropy<best.crossEntropy-1e-12){
   best={temperature,crossEntropy:candidate.crossEntropy};
  }
 }
 return Object.freeze(best);
}
/** Choose the highest-recall answer threshold whose calibration precision meets the floor. */
export function fitNarrativeAnswerThreshold(rows,model,{minimumPrecision=0.8,temperature=1}={}){
 invariant(Array.isArray(rows)&&rows.length>0,"se requieren ejemplos de calibration.");
 invariant(Number.isFinite(minimumPrecision)&&minimumPrecision>0&&minimumPrecision<=1&&
  Number.isFinite(temperature)&&temperature>0,"minimumPrecision o temperature inválidos.");
 // Compute each calibration probability once, then sweep unique thresholds
 // from high to low. The previous nested scan recomputed the neural forward
 // pass for every row/threshold pair (quadratic in calibration size).
 const scored=rows.map(row=>({probability:forward(row.features,model,temperature).probabilities[0],
  positive:row.target===0}));
 const positives=scored.reduce((sum,row)=>sum+(row.positive?1:0),0);
 scored.sort((a,b)=>b.probability-a.probability);
 const thresholds=[...new Set([1,...scored.map(row=>row.probability),0])].sort((a,b)=>b-a);
 let cursor=0,truePositive=0,falsePositive=0,best=null;
 for(const threshold of thresholds){
  while(cursor<scored.length&&scored[cursor].probability>=threshold){
   if(scored[cursor].positive)truePositive++;else falsePositive++;
   cursor++;
  }
  const falseNegative=positives-truePositive;
  const precision=truePositive/(truePositive+falsePositive||1);
  const recall=truePositive/(positives||1);
  if(precision+1e-12<minimumPrecision)continue;
  const candidate={threshold,precision,recall,truePositive,falsePositive,falseNegative,
   coverage:(truePositive+falsePositive)/rows.length,minimumPrecision};
  if(!best||candidate.recall>best.recall+1e-12||
   (Math.abs(candidate.recall-best.recall)<=1e-12&&candidate.precision>best.precision+1e-12)||
   (Math.abs(candidate.recall-best.recall)<=1e-12&&Math.abs(candidate.precision-best.precision)<=1e-12&&candidate.threshold>best.threshold)){
   best=candidate;
  }
 }
 return Object.freeze(best??{threshold:null,precision:null,recall:0,truePositive:0,falsePositive:0,
  falseNegative:rows.filter(row=>row.target===0).length,coverage:0,minimumPrecision,
  status:"no-threshold-meets-calibration-precision-floor"});
}
function predictClass(probabilities,answerThreshold=null){
 if(Number.isFinite(answerThreshold)&&probabilities[0]>=answerThreshold)return 0;
 let best=answerThreshold===null?0:1;
 for(let index=best+1;index<4;index++)if(probabilities[index]>probabilities[best])best=index;
 return best;
}
function scoreWithAnswerThreshold(rows,model,temperature,answerThreshold){
 const confusion=Array.from({length:4},()=>Array(4).fill(0));let correct=0,loss=0;
 for(const row of rows){
  const p=forward(row.features,model,temperature).probabilities;
  const predicted=predictClass(p,answerThreshold);
  confusion[row.target][predicted]++;if(predicted===row.target)correct++;
  loss-=Math.log(Math.max(1e-12,p[row.target]));
 }
 const perClass=confusion.map((line,index)=>{
  const tp=line[index],support=line.reduce((sum,value)=>sum+value,0);
  const predicted=confusion.reduce((sum,row)=>sum+row[index],0);
  const precision=tp/(predicted||1),recall=tp/(support||1);
  return{support,predicted,precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0};
 });
 const active=perClass.filter(item=>item.support>0);
 return{examples:rows.length,accuracy:correct/rows.length,
  macroF1:active.reduce((sum,item)=>sum+item.f1,0)/active.length,
  balancedAccuracy:active.reduce((sum,item)=>sum+item.recall,0)/active.length,
  crossEntropy:loss/rows.length,confusion,perClass,
  decisionPolicy:answerThreshold===null?"uncalibrated-argmax":"calibration-answer-recall-at-precision-floor"};
}
function recordsToRows(records,split){
 const rows=[];
 for(const record of records.filter(item=>item.split===split))for(const question of record.questions){
  const kind=targetKind(question);rows.push({storyId:record.storyId,questionId:question.id,language:record.language,variantTag:record.variantTag,
   target:NARRATIVE_RESPONSE_KINDS.indexOf(kind),features:extractNarrativeResponseFeatures(narrativeText({...question,documents:record.documents}))});
 }
 return rows;
}
function cloneModel(model){return Object.fromEntries(Object.entries(model).map(([key,value])=>[key,value.slice()]));}
function scoreConstant(rows,classIndex){
 const confusion=Array.from({length:4},()=>Array(4).fill(0));for(const row of rows)confusion[row.target][classIndex]++;
 const perClass=confusion.map((line,c)=>{const tp=line[c],support=line.reduce((a,b)=>a+b,0),predicted=confusion.reduce((sum,row)=>sum+row[c],0),precision=tp/(predicted||1),recall=tp/(support||1),f1=precision+recall?2*precision*recall/(precision+recall):0;return{support,predicted,precision,recall,f1};});
 const active=perClass.filter(item=>item.support>0);
 return {baseline:"train-majority-class",predictedKind:NARRATIVE_RESPONSE_KINDS[classIndex],examples:rows.length,
  accuracy:rows.length?confusion.reduce((sum,row,index)=>sum+row[index],0)/rows.length:0,
  macroF1:active.length?active.reduce((sum,item)=>sum+item.f1,0)/active.length:null,
  balancedAccuracy:active.length?active.reduce((sum,item)=>sum+item.recall,0)/active.length:null,confusion,perClass};
}
function summarizeGroups(rows,model,key,temperature=1,answerThreshold=null){
 const groups=new Map();for(const row of rows){const value=row[key];if(!groups.has(value))groups.set(value,[]);groups.get(value).push(row);}
 return Object.fromEntries([...groups].sort(([a],[b])=>a.localeCompare(b)).map(([name,items])=>
  [name,scoreWithAnswerThreshold(items,model,temperature,answerThreshold)]));
}
export function trainNarrativeResponseModeHead(records,{epochs=12,learningRate=0.035,seed=30121701,patience=3,minimumAnswerPrecision=0.8}={}){
 invariant(Number.isSafeInteger(epochs)&&epochs>=1&&epochs<=40&&Number.isFinite(learningRate)&&learningRate>0&&learningRate<=0.2&&Number.isSafeInteger(patience)&&patience>=1&&patience<=10&&
  Number.isFinite(minimumAnswerPrecision)&&minimumAnswerPrecision>0&&minimumAnswerPrecision<=1,"configuración de entrenamiento o precisión mínima fuera de rango.");
 const audit=validateNarrativeSupervisionDataset(records);
 invariant(audit.recordsBySplit.train>0&&audit.recordsBySplit.calibration>0&&audit.recordsBySplit.test>0,"se requieren historias independientes en train, calibration y test.");
 const normalized=records.map(record=>record);
 const train=recordsToRows(normalized,"train"),calibration=recordsToRows(normalized,"calibration"),test=recordsToRows(normalized,"test");
 invariant(train.length>=4&&calibration.length>0&&test.length>0,"las particiones narrativas no contienen suficientes preguntas.");
 const counts=Array(4).fill(0);for(const row of train)counts[row.target]++;
 invariant(counts.filter(count=>count>0).length>=2,"train debe incluir al menos dos clases de respuesta.");
 const weights=counts.map(count=>count?Math.min(4,Math.sqrt(train.length/(4*count))):0);
 const model=initialize(seed),history=[];let best=null,bestScore=-Infinity,bestLoss=Infinity,bestEpoch=0,stale=0,completed=0;
 for(let epoch=0;epoch<epochs&&stale<patience;epoch++){
  const order=Array.from({length:train.length},(_,i)=>i),rand=random(seed+epoch+1);
  for(let i=order.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  let trainLoss=0;for(const index of order)trainLoss+=trainOne(train[index].features,train[index].target,model,learningRate/Math.sqrt(epoch+1),weights[train[index].target]);
  const validation=score(calibration,model);completed=epoch+1;
  history.push({epoch:completed,trainCrossEntropy:trainLoss/train.length,calibrationAccuracy:validation.accuracy,calibrationMacroF1:validation.macroF1,calibrationCrossEntropy:validation.crossEntropy});
  const improved=validation.macroF1>bestScore||(validation.macroF1===bestScore&&validation.crossEntropy<bestLoss);
  if(improved){bestScore=validation.macroF1;bestLoss=validation.crossEntropy;best=cloneModel(model);bestEpoch=completed;stale=0;}else stale++;
 }
 invariant(best!==null,"no se obtuvo un modelo seleccionado por calibración.");
 const temperatureFit=fitNarrativeResponseTemperature(calibration,best);
 const answerThreshold=fitNarrativeAnswerThreshold(calibration,best,{temperature:temperatureFit.temperature,minimumPrecision:minimumAnswerPrecision});
 const calibratedModel={...best,temperature:temperatureFit.temperature,
  answerThreshold:answerThreshold.threshold,answerThresholdMinimumPrecision:answerThreshold.minimumPrecision};
 const rawCalibration=score(calibration,best),calibratedCalibration=score(calibration,best,temperatureFit.temperature);
 const policyCalibration=scoreWithAnswerThreshold(calibration,best,temperatureFit.temperature,answerThreshold.threshold);
 const rawTest=score(test,best),temperatureTest=score(test,best,temperatureFit.temperature);
 const heldout=scoreWithAnswerThreshold(test,best,temperatureFit.temperature,answerThreshold.threshold);
 const majorityClass=counts.indexOf(Math.max(...counts)),majorityBaseline=scoreConstant(test,majorityClass);
 return {schemaVersion:"data30-narrative-response-mode-head/1.3.0",architecture:"hashed-unicode-character-ngram-embedding-mlp",scope:"response-mode-classification-only",labels:[...NARRATIVE_RESPONSE_KINDS],
  configuration:{vocabularySize:VOCAB_SIZE,embeddingSize:EMBEDDING_DIM,hiddenSize:HIDDEN_DIM,featureLimit:FEATURE_LIMIT,epochsRequested:epochs,epochsCompleted:completed,bestEpoch,learningRate,seed,patience,minimumAnswerPrecision},
  splitAudit:{stories:audit.storyCount,records:audit.recordCount,questions:audit.questionCount,recordsBySplit:audit.recordsBySplit,examples:{train:train.length,calibration:calibration.length,test:test.length}},
  trainingClassCounts:Object.fromEntries(NARRATIVE_RESPONSE_KINDS.map((label,i)=>[label,counts[i]])),
  calibrationHistory:history,temperatureCalibration:{fitSplit:"calibration",temperature:temperatureFit.temperature,raw:rawCalibration,calibrated:calibratedCalibration},
  answerDecisionCalibration:{fitSplit:"calibration",selection:"maximum-answer-recall-subject-to-minimum-answer-precision",
   threshold:answerThreshold.threshold,minimumPrecision:answerThreshold.minimumPrecision,
   calibrationOperatingPoint:answerThreshold,calibrationPolicyMetrics:policyCalibration},
  calibration:policyCalibration,test:heldout,testTemperatureOnly:temperatureTest,testRaw:rawTest,testMajorityBaseline:majorityBaseline,
  calibrationByLanguage:summarizeGroups(calibration,best,"language",temperatureFit.temperature,answerThreshold.threshold),
  calibrationByVariant:summarizeGroups(calibration,best,"variantTag",temperatureFit.temperature,answerThreshold.threshold),
  testByLanguage:summarizeGroups(test,best,"language",temperatureFit.temperature,answerThreshold.threshold),
  testByVariant:summarizeGroups(test,best,"variantTag",temperatureFit.temperature,answerThreshold.threshold),
  limitations:["This head predicts only answer/abstain/contradiction/continuation mode; it does not generate answer text.","Character n-gram features are a small supervised baseline, not proof of narrative understanding or long-range reasoning.","Test metrics are meaningful only when records are independently human-reviewed and story-disjoint.",
   "A single scalar temperature is fitted on calibration cross-entropy; it does not improve class ranking or establish semantic understanding.",
   "The answer threshold maximizes calibration answer recall subject to a precision floor; the floor is a policy choice and may be infeasible on small or imbalanced calibration sets.",
   "The global threshold can have uneven precision across languages and variants; calibration and test group reports expose this, but no group-specific threshold is inferred from sparse samples."],
  model:{...calibratedModel,labels:[...NARRATIVE_RESPONSE_KINDS]}};
}
async function ensurePrivateDirectory(requested,projectRoot){
 const target=resolve(requested);await mkdir(target,{recursive:true,mode:0o700});await chmod(target,0o700);
 const info=await lstat(target);invariant(!info.isSymbolicLink()&&info.isDirectory(),"la salida debe ser un directorio privado real.");
 const actual=await realpath(target),rel=relative(resolve(projectRoot),actual);
 invariant(!(rel===""||(rel!==".."&&!rel.startsWith(".."+sep)&&!isAbsolute(rel))),"los pesos y reportes deben quedar fuera del repositorio.");
 if(process.platform!=="win32")invariant(((await lstat(actual)).mode&0o077)===0,"el directorio de artefactos debe ser privado.");
 return actual;
}
async function atomicJson(path,value){const temp=path+".tmp-"+process.pid;try{await writeFile(temp,JSON.stringify(value,null,2)+"\n",{encoding:"utf8",mode:0o600,flag:"wx"});await rename(temp,path);}catch(error){await rm(temp,{force:true});throw error;}}
function parseArgs(argv){const out={};for(let i=0;i<argv.length;i++){const key=argv[i];if(key==="--help"||key==="-h"){out.help=true;continue;}if(!["--records","--output","--minimum-answer-precision"].includes(key))throw new Error("argumento no reconocido: "+key);if(!argv[i+1]||argv[i+1].startsWith("--"))throw new Error("falta el valor de "+key);out[key.slice(2).replaceAll("-","")]=argv[++i];}return out;}
async function main(){
 const args=parseArgs(process.argv.slice(2));if(args.help){process.stdout.write("Uso: npm run train:narrative-response-head -- --records reviewed-narrative.jsonl [--output ~/.data30-narrative-response-head] [--minimum-answer-precision 0.80]\n");return;}
 invariant(args.records,"se requiere --records con registros narrativos revisados.");
 const raw=await readFile(resolve(args.records),"utf8"),lines=raw.split(/\r?\n/u);if(lines.at(-1)==="")lines.pop();
 invariant(lines.length>0&&lines.every(line=>line.trim()),"JSONL vacío o con líneas en blanco.");
 const records=lines.map((line,index)=>{try{return JSON.parse(line);}catch{throw new SyntaxError("JSON inválido en línea "+(index+1));}});
 const projectRoot=resolve(dirname(fileURLToPath(import.meta.url)),".."),output=await ensurePrivateDirectory(args.output??process.env.DATA30_NARRATIVE_HEAD_DIR??DEFAULT_OUTPUT,projectRoot);
 const minimumAnswerPrecision=args.minimumanswerprecision===undefined?0.8:Number(args.minimumanswerprecision);
 const result=trainNarrativeResponseModeHead(records,{minimumAnswerPrecision}),model=result.model;delete result.model;
 const modelText=JSON.stringify(model),modelSha256=sha256(modelText);
 await atomicJson(join(output,"narrative-response-mode-head.json"),model);
 await atomicJson(join(output,"report.json"),{...result,modelArtifact:{file:"narrative-response-mode-head.json",sha256:modelSha256,bytes:Buffer.byteLength(modelText,"utf8")}});
 process.stdout.write(JSON.stringify({status:"experimental-supervised-response-mode-head-trained",scope:result.scope,
  examples:result.splitAudit.examples,bestEpoch:result.configuration.bestEpoch,test:result.test,
  evaluatedLanguages:Object.keys(result.testByLanguage).length,evaluatedVariants:Object.keys(result.testByVariant).length,
  modelSha256,artifactDirectory:output},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{process.stderr.write(String(error?.stack??error)+"\n");process.exitCode=1;});
