#!/usr/bin/env node
/* Reconciles DATA-30 aggregate reports; never certifies comprehension or fluency. */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
export const TASKS = ["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const LANGS=30, TAGS=97;
const fail=m=>{throw new TypeError("DATA-30 audit: "+m);};
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const num=(x,n,min=0)=>{if(!Number.isSafeInteger(x)||x<min)fail(n+" invalid");return x;};
const pct=(x,n)=>{if(typeof x!=="number"||!Number.isFinite(x)||x<0||x>1)fail(n+" invalid");return x;};
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
function auditNarrative(r){
 if(!obj(r)||r.schemaVersion!=="2.1.0"||r.model!=="locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2")fail("unexpected RNN schema/model");
 if(r.goldEvaluation!==false||r.productionEligible!==false)fail("RNN must remain non-gold and non-production");
 const c=r.externalCoverage;
 if(!obj(c)||c.targetBaseLanguages!==LANGS||c.representedBaseLanguages!==LANGS||c.missingBaseLanguages?.length!==0)fail("external languages must reconcile 30/30");
 if(c.targetVariantTags!==TAGS||!Number.isSafeInteger(c.representedExactVariantTags)||c.representedExactVariantTags<0||c.representedExactVariantTags>TAGS||c.missingVariantTags?.length!==TAGS-c.representedExactVariantTags)fail("external exact tags must reconcile 97 target tags");
 const ex=num(r.externalExamples,"externalExamples",1),src=num(r.externalSourceCount,"externalSourceCount",1),works=num(r.externalWorkCount,"externalWorkCount",1),sp=r.externalExamplesBySplit;
 if(!obj(sp)||sp.train!==ex||(sp.calibration??0)!==0||(sp.test??0)!==0||r.externalEvaluationExamples!==0)fail("external data must remain train-only; no external test exists");
 if(!obj(r.externalAnnotationCounts)||Object.keys(r.externalAnnotationCounts).join(",")!=="weak"||r.externalAnnotationCounts.weak!==ex)fail("external annotations must remain weak-only");
 const bt=r.externalExamplesByTask;
 if(!obj(bt)||TASKS.some(t=>!Number.isSafeInteger(bt[t])||bt[t]<0)||TASKS.reduce((s,t)=>s+bt[t],0)!==ex)fail("per-task external examples do not reconcile");
 const manifests=r.externalSourceManifests;
 if(!Array.isArray(manifests)||manifests.length!==works||new Set(manifests.map(x=>x?.sourceId).filter(x=>typeof x==="string")).size!==src||manifests.some(x=>typeof x?.workId!=="string"||!x.workId)||new Set(manifests.map(x=>x.workId)).size!==works)fail("source/work manifests do not reconcile");
 if(!obj(r.externalExamplesByLanguageVariant))fail("missing external exact locale counts");
 const locales=Object.entries(r.externalExamplesByLanguageVariant).map(([key,count])=>{if(!/^[a-z]{2,3}\/[A-Za-z0-9-]+$/u.test(key))fail("invalid locale key");num(count,"locale examples",1);return {locale:key,examples:count};}).sort((a,b)=>a.examples-b.examples);
 if(locales.length!==c.representedExactVariantTags||locales.length!==c.representedExactLanguageVariantPairs)fail("exact locale totals do not reconcile");
 const taskMetrics={};
 for(const t of TASKS){const row=r.evaluationByTaskWeakLabels?.[t],p=row?.byLabel?.["signal-present"];if(!obj(row)||!obj(p))fail("missing weak-label task "+t);taskMetrics[t]={examples:num(row.examples,t+" examples",1),macroF1:pct(row.macroF1,t+" macroF1"),balancedAccuracy:pct(row.balancedAccuracy,t+" balanced accuracy"),positiveSupport:num(p.support,t+" positive support"),positiveRecall:pct(p.recall,t+" positive recall")};}
 const cc=r.trainingCoverage;if(!obj(cc)||cc.languages!==LANGS||cc.targetLanguages!==LANGS||cc.variants!==TAGS||cc.targetVariants!==TAGS)fail("combined DATA-77 training coverage is not 30/97");
 return {modelVersion:r.modelVersion,combinedProjectTraining:{languages:LANGS,tags:TAGS},training:{train:num(r.trainingExamples,"train",1),calibration:num(r.calibrationExamples,"calibration",1),evaluation:num(r.evaluationExamples,"evaluation",1)},external:{examples:ex,providers:[...new Set(manifests.map(x=>x.provider))],sourceCount:src,works,annotationKind:"weak",splits:{train:ex,calibration:0,test:0},externalEvaluationExamples:0,coverage:{languages:LANGS,exactTags:locales.length,targetTags:TAGS,percent:Number((100*locales.length/TAGS).toFixed(2)),missingTags:TAGS-locales.length},lowestVolumeLocales:locales.slice(0,8),examplesByTask:bt},evaluation:{weakLabelAccuracy:pct(r.evaluationAccuracyWeakLabels,"weak-label accuracy"),meanTaskMacroF1:Number(avg(Object.values(taskMetrics).map(x=>x.macroF1)).toFixed(6)),meanTaskBalancedAccuracy:Number(avg(Object.values(taskMetrics).map(x=>x.balancedAccuracy)).toFixed(6)),meanPositiveRecall:Number(avg(Object.values(taskMetrics).map(x=>x.positiveRecall)).toFixed(6)),byTask:taskMetrics},humanGold:false,productionEligible:false};
}
function auditLanguageModel(r){
 if(!obj(r)||r.status!=="trained-and-evaluated-experimental-autoregressive-model"||r.humanGold!==false||r.productionEligible!==false||r.rawTextPublished!==false)fail("character LM must remain experimental/private/non-gold");
 if(r.trainingLanguages!==LANGS||r.trainingVariants!==TAGS||Object.keys(r.trainingSamplesByLocale??{}).length!==TAGS||Object.keys(r.evaluationByLanguage??{}).length!==LANGS||Object.keys(r.evaluationByVariant??{}).length!==TAGS||r.evaluationLocalePairs!==TAGS)fail("character LM must reconcile 30 languages and 97 tags in training and evaluation");
 if(!Array.isArray(r.generationChecks)||r.generationChecks.length!==LANGS||!r.generationChecks.every(x=>x?.trained&&x?.generated))fail("generation smoke tests must cover 30 languages");
 const e=r.evaluation;if(!obj(e))fail("missing character LM evaluation");
 return {modelVersion:r.modelVersion,training:{documents:num(r.trainingDocuments,"LM documents",1),projectOriginalDocuments:num(r.projectOriginalTrainingDocuments,"project documents"),wikisourceExamples:num(r.externalTrainingExamples,"Wikisource examples"),tatoebaDocuments:num(r.tatoebaTrainingDocuments,"Tatoeba documents"),tatoebaLanguages:num(r.tatoebaLanguageCount,"Tatoeba languages"),tatoebaLicense:r.tatoebaLicense,samples:num(r.trainingSamples,"LM samples",1),characters:num(r.trainingCharacters,"LM characters",1),epochs:num(r.epochs,"LM epochs",1),languages:LANGS,tags:TAGS},evaluation:{samples:num(e.samples,"LM eval samples",1),crossEntropy:Number(e.crossEntropy.toFixed(6)),perplexity:Number(e.perplexity.toFixed(6)),nextCharacterAccuracy:pct(e.nextCharacterAccuracy,"next-character accuracy"),macroByLanguage:pct(r.macroEvaluationByLanguage.meanNextCharacterAccuracy,"language macro"),macroByTag:pct(r.macroEvaluationByVariant.meanNextCharacterAccuracy,"tag macro")},generationChecks:r.generationChecks.length,humanGold:false,productionEligible:false};
}
export function auditNeuralRunEvidence({narrativeReport,autoregressiveReport}){
 const n=auditNarrative(narrativeReport),a=auditLanguageModel(autoregressiveReport),warnings=[],add=(code,message)=>warnings.push({code,message});
 if(n.external.coverage.exactTags<TAGS)add("external-exact-variant-coverage-incomplete","External narrative corpus covers "+n.external.coverage.exactTags+"/97 exact tags; combined 30/97 includes project-original data.");
 if(n.external.splits.test===0)add("external-held-out-evaluation-absent","No external examples in test; generalization to unseen works is not measured.");
 if(n.external.sourceCount<2||n.external.providers.length<2)add("external-source-diversity-low","External narrative supervision has only one provider.");
 if(n.evaluation.meanTaskMacroF1<.6)add("weak-label-task-macro-f1-low","Mean task macro-F1 is below 0.60 against weak labels.");
 if(n.evaluation.meanTaskBalancedAccuracy<.6)add("weak-label-balanced-accuracy-low","Mean task balanced accuracy is below 0.60.");
 for(const [t,x] of Object.entries(n.evaluation.byTask))if(x.positiveSupport>0&&x.positiveRecall<.1)add("positive-recall-critical-"+t,t+" positive recall is below 10%.");
 if(n.external.lowestVolumeLocales.some(x=>x.examples<30))add("external-locale-volume-low","At least one external locale has fewer than 30 examples.");
 if(a.evaluation.nextCharacterAccuracy<.3)add("autoregressive-next-character-accuracy-low","Next-character accuracy is below 30%; the LM remains experimental.");
 add("human-gold-evaluation-unavailable","The audited runs do not include an independent human-gold evaluation.");add("production-gate-closed","Both models remain experimental and not production-eligible.");
 return {schemaVersion:"data30-neural-run-evidence/1.0.0",status:"experimental-with-evidence-gaps",auditedComponents:{narrativeRnn:n,autoregressiveCharacterModel:a},warnings,nextPriorities:["Hold out external works for independent evaluation.","Acquire exact regional tags; do not infer them from base languages.","Increase data for the least represented locales.","Improve memory, causality and coherence positive recall.","Keep human-original, synthetic, weak-label, derived and external provenance separate."],privacy:{rawTextIncluded:false,sourceUrlsIncluded:false,sourceRecordIdsIncluded:false,documentHashesIncluded:false}};
}
export function parseArgs(argv){
 const allowed=new Set(["narrative","autoregressive","output"]),a={};
 if(!Array.isArray(argv))fail("arguments must be an array");
 for(let i=0;i<argv.length;){
  const flag=argv[i];
  if(typeof flag!=="string"||!flag.startsWith("--"))fail("usage: --narrative REPORT.json --autoregressive REPORT.json [--output AUDIT.json]");
  const key=flag.slice(2),value=argv[i+1];
  if(!allowed.has(key)||Object.hasOwn(a,key)||typeof value!=="string"||!value||value.startsWith("--"))fail("invalid or duplicate CLI argument: "+flag);
  a[key]=value;i+=2;
 }
 if(!a.narrative||!a.autoregressive)fail("both --narrative and --autoregressive are required");
 return a;
}
export async function main(argv=process.argv.slice(2)){const a=parseArgs(argv),[n,l]=await Promise.all([a.narrative,a.autoregressive].map(p=>readFile(resolve(p),"utf8").then(JSON.parse))),json=JSON.stringify(auditNeuralRunEvidence({narrativeReport:n,autoregressiveReport:l}),null,2)+"\n";if(a.output)await writeFile(resolve(a.output),json,{mode:0o600});process.stdout.write(json);}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
