#!/usr/bin/env node
/* Reconciles DATA-30 aggregate reports; never certifies comprehension or fluency. */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
export const TASKS = ["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const LANGS=30, TAGS=97;
const BASE_LANGUAGE_CODES=["ar","bn","cs","da","de","el","en","es","fa","fr","he","hi","id","it","ja","ko","nl","no","pl","pt","ro","ru","sv","ta","th","tr","uk","ur","vi","zh"];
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
 const motStatus=typeof r.motTrainingStatus==="string"?r.motTrainingStatus:"not-reported";
 const mot={status:motStatus,preparedDocuments:0,acceptedTrainingDocuments:0,languageCount:0,
  duplicateTextsRejected:0,calibrationOrTestOverlapRejected:0,downloadConcurrency:null,downloadStrategy:null,
  optimizerSamples:{characterLm:0,bpeMlp:0,transformer:0}};
 if(motStatus==="admitted-to-training-input"){
  const targetLanguages=["bn","el","fa","ko","pt","th","ur","vi","zh"];
  mot.preparedDocuments=num(r.motPreparedDocuments,"MOT prepared documents",1);
  mot.acceptedTrainingDocuments=num(r.motTrainingDocuments,"MOT train-admitted documents",1);
  mot.languageCount=num(r.motLanguageCount,"MOT language count",1);
  mot.duplicateTextsRejected=num(r.motDuplicateTrainingTextsRejected,"MOT duplicate rejections");
  mot.calibrationOrTestOverlapRejected=num(r.motCalibrationOrTestOverlapRejected,"MOT held-out overlap rejections");
  if(mot.acceptedTrainingDocuments>mot.preparedDocuments||mot.languageCount!==9||
     !sameKeySet(r.motTrainingDocumentsByLanguage,targetLanguages)||
     targetLanguages.some(language=>!Number.isSafeInteger(r.motTrainingDocumentsByLanguage[language])||r.motTrainingDocumentsByLanguage[language]<=0))
   fail("MOT prepared/admitted document counts or nine-language distribution do not reconcile");
  mot.downloadConcurrency=num(r.motDownloadConcurrency,"MOT download concurrency",1);
  mot.downloadStrategy=r.motDownloadStrategy;
  if(mot.downloadConcurrency!==2||
     mot.downloadStrategy!=="bounded-parallel-download-pairs; sequential-archive-validation-and-extraction")
   fail("MOT acquisition must declare the bounded parallel-download strategy");
  if(!sameKeySet(r.motCharacterSamplesByLanguage,targetLanguages)||
     !sameKeySet(r.motModelSamplesByLanguage,targetLanguages))
   fail("MOT optimizer receipts must cover its nine target languages");
  mot.optimizerSamples.characterLm=num(r.trainingSamplesBySource?.["multilingual-open-text-mot"],"MOT character-LM optimizer samples",1);
  for(const language of targetLanguages){
   mot.optimizerSamples.bpeMlp+=num(r.motModelSamplesByLanguage[language]?.bpeMlp,"MOT BPE-MLP samples "+language,1);
   mot.optimizerSamples.transformer+=num(r.motModelSamplesByLanguage[language]?.transformer,"MOT Transformer samples "+language,1);
   num(r.motCharacterSamplesByLanguage[language],"MOT character-LM samples "+language,1);
  }
 }else if(r.motTrainingStatus!==undefined&&motStatus!=="not-requested"&&motStatus!=="skipped-optional-source-gate"){
  fail("MOT training status is not recognized");
 }
 return {modelVersion:r.modelVersion,training:{documents:num(r.trainingDocuments,"LM documents",1),projectOriginalDocuments:num(r.projectOriginalTrainingDocuments,"project documents"),wikisourceExamples:num(r.externalTrainingExamples,"Wikisource examples"),tatoebaDocuments:num(r.tatoebaTrainingDocuments,"Tatoeba documents"),tatoebaLanguages:num(r.tatoebaLanguageCount,"Tatoeba languages"),tatoebaLicense:r.tatoebaLicense,samples:num(r.trainingSamples,"LM samples",1),characters:num(r.trainingCharacters,"LM characters",1),epochs:num(r.epochs,"LM epochs",1),languages:LANGS,tags:TAGS},mot,evaluation:{samples:num(e.samples,"LM eval samples",1),crossEntropy:Number(e.crossEntropy.toFixed(6)),perplexity:Number(e.perplexity.toFixed(6)),nextCharacterAccuracy:pct(e.nextCharacterAccuracy,"next-character accuracy"),macroByLanguage:pct(r.macroEvaluationByLanguage.meanNextCharacterAccuracy,"language macro"),macroByTag:pct(r.macroEvaluationByVariant.meanNextCharacterAccuracy,"tag macro")},generationChecks:r.generationChecks.length,humanGold:false,productionEligible:false};
}
function sumPositiveRecord(value,label,expectedCount){
 if(!obj(value)||Object.keys(value).length!==expectedCount)fail(label+" debe contener exactamente "+expectedCount+" entradas.");
 const entries=Object.entries(value);
 let total=0;
 for(const [key,count] of entries){
  if(typeof key!=="string"||!key||!Number.isSafeInteger(count)||count<=0)fail(label+" contiene una clave o conteo inválido.");
  total+=count;
 }
 return {total,count:entries.length,keys:entries.map(([key])=>key).sort()};
}
function auditTrainingDistribution(model,label,trainingSamples){
 const byLanguage=model.trainingSamplesByLanguage,byLocale=model.trainingSamplesByLocale;
 const bySource=model.trainingSamplesBySource,byLocaleSource=model.trainingSamplesByLocaleAndSource;
 if(!sameKeySet(byLanguage,BASE_LANGUAGE_CODES))fail(label+" no declara exactamente los 30 idiomas DATA-30.");
 const localeLanguageTotals=Object.fromEntries(BASE_LANGUAGE_CODES.map(language=>[language,0]));
 const localeTotals=Object.fromEntries(Object.keys(byLocale).map(locale=>[locale,0]));
 const sourceTotals=Object.fromEntries(Object.keys(bySource).map(source=>[source,0]));
 for(const [pair,count] of Object.entries(byLocaleSource)){
  const split=pair.indexOf("|");
  if(split<1||split===pair.length-1)fail(label+" contiene una clave locale/fuente inválida.");
  const locale=pair.slice(0,split),source=pair.slice(split+1);
  if(!(locale in localeTotals)||!(source in sourceTotals))fail(label+" contiene una pareja locale/fuente fuera de los recibos.");
  localeTotals[locale]+=count;sourceTotals[source]+=count;
 }
 for(const [locale,count] of Object.entries(byLocale)){
  const language=locale.split("/")[0];
  if(localeTotals[locale]!==count)fail(label+" no concilia muestras de locale/fuente para "+locale+".");
  localeLanguageTotals[language]+=count;
 }
 for(const language of BASE_LANGUAGE_CODES){
  if(localeLanguageTotals[language]!==byLanguage[language])fail(label+" no concilia muestras por idioma para "+language+".");
 }
 for(const source of Object.keys(bySource)){
  if(sourceTotals[source]!==bySource[source])fail(label+" no concilia muestras por fuente para "+source+".");
 }
 if(Object.values(localeTotals).reduce((sum,count)=>sum+count,0)!==trainingSamples||
    Object.values(sourceTotals).reduce((sum,count)=>sum+count,0)!==trainingSamples)
  fail(label+" no concilia el total de muestras por locale/fuente.");
}
function sameKeySet(value,keys){
 return obj(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
}
function metricRow(row,label){
 if(!obj(row))fail(label+" ausente.");
 const samples=num(row.samples,label+" samples",1);
 if(typeof row.crossEntropy!=="number"||!Number.isFinite(row.crossEntropy)||row.crossEntropy<=0)fail(label+" crossEntropy inválida.");
 if(typeof row.perplexity!=="number"||!Number.isFinite(row.perplexity)||row.perplexity<1)fail(label+" perplexity inválida.");
 pct(row.nextTokenAccuracy,label+" nextTokenAccuracy");
 if(typeof row.bitsPerByte!=="number"||!Number.isFinite(row.bitsPerByte)||row.bitsPerByte<=0)fail(label+" bitsPerByte inválido.");
 return {samples,crossEntropy:Number(row.crossEntropy.toFixed(6)),perplexity:Number(row.perplexity.toFixed(6)),
  nextTokenAccuracy:Number(row.nextTokenAccuracy.toFixed(6)),bitsPerByte:Number(row.bitsPerByte.toFixed(6))};
}
function auditSubwordModel(model,expectedStatus,label){
 if(!obj(model)||model.status!==expectedStatus||model.selectedForProduction!==false)fail(label+" debe permanecer experimental y no apto para producción.");
 if(typeof model.modelVersion!=="string"||!model.modelVersion||typeof model.architecture!=="string"||!model.architecture||
    typeof model.tokenizerVersion!=="string"||!model.tokenizerVersion)fail(label+" carece de identidad de modelo/tokenizador.");
 const trainingDocuments=num(model.trainingDocuments,label+" trainingDocuments",1);
 const trainingSamples=num(model.trainingSamples,label+" trainingSamples",1);
 if(model.trainingLanguages!==LANGS||model.trainingVariants!==TAGS)fail(label+" no declara cobertura de entrenamiento 30/97.");
 if(!sameKeySet(model.trainingSamplesByLanguage,BASE_LANGUAGE_CODES))
  fail(label+" no declara exactamente los 30 idiomas DATA-30.");
 const byLanguage=sumPositiveRecord(model.trainingSamplesByLanguage,label+" samplesByLanguage",LANGS);
 const byLocale=sumPositiveRecord(model.trainingSamplesByLocale,label+" samplesByLocale",TAGS);
 const bySource=sumPositiveRecord(model.trainingSamplesBySource,label+" samplesBySource",Object.keys(model.trainingSamplesBySource??{}).length);
 const byLocaleSource=sumPositiveRecord(model.trainingSamplesByLocaleAndSource,label+" samplesByLocaleAndSource",Object.keys(model.trainingSamplesByLocaleAndSource??{}).length);
 if([byLanguage.total,byLocale.total,bySource.total,byLocaleSource.total].some(total=>total!==trainingSamples))
  fail(label+" los conteos de muestras por idioma, locale y fuente no concilian.");
 if(!byLocale.keys.every(key=>{const parts=key.split("/");return parts.length===2&&/^[a-z]{2,3}$/u.test(parts[0])&&/^[A-Za-z0-9-]+$/u.test(parts[1])&&byLanguage.keys.includes(parts[0]);}))fail(label+" contiene locales fuera del inventario de idiomas.");
 auditTrainingDistribution(model,label,trainingSamples);
 if(model.sourceFamilyBalancing!==true||typeof model.samplingStrategy!=="string"||!model.samplingStrategy)
  fail(label+" no acredita balanceo por familias de fuentes.");
 const byFamily=sumPositiveRecord(model.trainingSamplesBySourceFamily,label+" samplesBySourceFamily",Object.keys(model.trainingSamplesBySourceFamily??{}).length);
 const byLocaleFamily=sumPositiveRecord(model.trainingSamplesByLocaleAndSourceFamily,label+" samplesByLocaleAndSourceFamily",Object.keys(model.trainingSamplesByLocaleAndSourceFamily??{}).length);
 if(byFamily.total!==trainingSamples||byLocaleFamily.total!==trainingSamples||
    !byFamily.keys.includes("project-original")||!byFamily.keys.includes("licensed-external"))
  fail(label+" no concilia familias originales y externas en el entrenamiento.");
 const familyLocaleTotals=Object.fromEntries(byFamily.keys.map(family=>[family,0]));
 const localeFamilyTotals=Object.fromEntries(byLocale.keys.map(locale=>[locale,0]));
 for(const [pair,count] of Object.entries(model.trainingSamplesByLocaleAndSourceFamily)){
  const split=pair.indexOf("|");
  if(split<1||split===pair.length-1)fail(label+" contiene una clave locale/familia inválida.");
  const locale=pair.slice(0,split),family=pair.slice(split+1);
  if(!(locale in localeFamilyTotals)||!(family in familyLocaleTotals))fail(label+" contiene una pareja locale/familia fuera de los recibos.");
  localeFamilyTotals[locale]+=count;familyLocaleTotals[family]+=count;
 }
 for(const [locale,count] of Object.entries(model.trainingSamplesByLocale))if(localeFamilyTotals[locale]!==count)
  fail(label+" no concilia muestras por locale/familia para "+locale+".");
 for(const [family,count] of Object.entries(model.trainingSamplesBySourceFamily))if(familyLocaleTotals[family]!==count)
  fail(label+" no concilia muestras por familia para "+family+".");
 const evaluation=metricRow(model.evaluation,label+" held-out global");
 if(!obj(model.heldOutByLanguage)||Object.keys(model.heldOutByLanguage).length!==LANGS||
    !obj(model.heldOutByVariant)||Object.keys(model.heldOutByVariant).length!==TAGS)
  fail(label+" requiere evaluación held-out por 30 idiomas y 97 variantes.");
 const heldOutByLanguage=Object.fromEntries(Object.entries(model.heldOutByLanguage).map(([key,row])=>
  [key,metricRow(row,label+" held-out "+key)]));
 const heldOutByVariant=Object.fromEntries(Object.entries(model.heldOutByVariant).map(([key,row])=>
  [key,metricRow(row,label+" held-out "+key)]));
 if(!Array.isArray(model.generationChecks)||model.generationChecks.length!==LANGS||
    model.generationChecks.some(row=>!row?.trained||!Number.isSafeInteger(row.generatedTokens)||row.generatedTokens<=0))
  fail(label+" debe generar tokens en los 30 idiomas.");
 const depth=model.heldOutVariantEvaluationDepth;
 if(!obj(depth)||typeof depth.adequate!=="boolean")fail(label+" carece del diagnóstico de profundidad held-out por variante.");
 return {modelVersion:model.modelVersion,architecture:model.architecture,tokenizerVersion:model.tokenizerVersion,
  trainingDocuments,trainingSamples,trainingSamplesBySource:model.trainingSamplesBySource,
  trainingSamplesBySourceFamily:model.trainingSamplesBySourceFamily,
  trainingSamplesByLanguage:model.trainingSamplesByLanguage,trainingSamplesByLocale:model.trainingSamplesByLocale,
  trainingSamplesByLocaleAndSourceFamily:model.trainingSamplesByLocaleAndSourceFamily,
  sourceFamilyBalancing:model.sourceFamilyBalancing,samplingStrategy:model.samplingStrategy,
  evaluation,generationChecks:model.generationChecks.length,heldOutByLanguage,heldOutByVariant,
  heldOutVariantEvaluationDepth:depth,selectedForProduction:false};
}
function sameRecord(left,right){
 if(!obj(left)||!obj(right))return false;
 const canonical=value=>JSON.stringify(Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))));
 return canonical(left)===canonical(right);
}
function auditSubwordModels(report){
 const mlp=auditSubwordModel(report.subwordNeuralModel,"trained-and-evaluated-experimental-bpe-neural-model","BPE-MLP");
 const transformer=auditSubwordModel(report.subwordTransformer,"trained-and-evaluated-experimental-bpe-transformer","BPE-Transformer");
 if(mlp.tokenizerVersion!==transformer.tokenizerVersion)fail("BPE-MLP y Transformer no comparten tokenizador.");
 const selection=report.subwordCandidateSelection;
 if(!obj(selection)||selection.sameSampleBudgetVerified!==true||selection.equalBaseLanguageTrainingBudget!==true||
    selection.completeLocaleTrainingCoverage!==true||selection.selectedForProduction!==false||
    !["bpe-mlp","bpe-transformer"].includes(selection.selectedCandidateId))
  fail("la comparación BPE no acredita presupuesto, distribución y selección experimental emparejados.");
 if(selection.commonTrainingSamples!==report.subwordNeuralModel.trainingSamples||
    !sameRecord(selection.commonBaseLanguageSamples,report.subwordNeuralModel.trainingSamplesByLanguage)||
    !sameRecord(selection.commonSourceSamples,report.subwordNeuralModel.trainingSamplesBySource)||
    !sameRecord(selection.commonLocaleSourceSamples,report.subwordNeuralModel.trainingSamplesByLocaleAndSource))
  fail("el recibo de selección BPE no coincide con las muestras realmente declaradas por el entrenador.");
 for(const key of ["trainingSamplesByLanguage","trainingSamplesBySource","trainingSamplesByLocale","trainingSamplesByLocaleAndSource","trainingSamplesBySourceFamily","trainingSamplesByLocaleAndSourceFamily"])
  if(!sameRecord(report.subwordNeuralModel[key],report.subwordTransformer[key]))
   fail("BPE-MLP y Transformer difieren en "+key+".");
 if(report.subwordNeuralModel.sourceFamilyBalancing!==true||report.subwordTransformer.sourceFamilyBalancing!==true||
    typeof report.subwordNeuralModel.samplingStrategy!=="string"||
    report.subwordNeuralModel.samplingStrategy!==report.subwordTransformer.samplingStrategy)
  fail("BPE-MLP y Transformer no acreditan la misma estrategia de balanceo por familia de fuentes.");
 const variants=Object.keys(mlp.heldOutByVariant);
 const deltas=variants.map(variant=>{
  const a=mlp.heldOutByVariant[variant],b=transformer.heldOutByVariant[variant];
  if(a.samples!==b.samples)fail("BPE held-out no usa el mismo número de muestras en "+variant+".");
  return {variant,crossEntropyDelta:Number((b.crossEntropy-a.crossEntropy).toFixed(6)),
   bitsPerByteDelta:Number((b.bitsPerByte-a.bitsPerByte).toFixed(6))};
 });
 const regressions=deltas.filter(item=>item.crossEntropyDelta>0.02);
 return {sameTrainingDistributionVerified:true,tokenizerVersion:mlp.tokenizerVersion,
  mlp,transformer,pairedHeldOutComparison:{
   commonHeldOutSamples:mlp.evaluation.samples,
   crossEntropyDelta:Number((transformer.evaluation.crossEntropy-mlp.evaluation.crossEntropy).toFixed(6)),
   bitsPerByteDelta:Number((transformer.evaluation.bitsPerByte-mlp.evaluation.bitsPerByte).toFixed(6)),
   nextTokenAccuracyDelta:Number((transformer.evaluation.nextTokenAccuracy-mlp.evaluation.nextTokenAccuracy).toFixed(6)),
   variantsCompared:deltas.length,variantsRegressedByMoreThan002:regressions.length,
   variantRegressionRate:Number((regressions.length/deltas.length).toFixed(6)),
   perVariantDeltas:deltas
  }};
}

export function auditNeuralRunEvidence({narrativeReport,autoregressiveReport}){
 const n=auditNarrative(narrativeReport),a=auditLanguageModel(autoregressiveReport),b=auditSubwordModels(autoregressiveReport),warnings=[],add=(code,message)=>warnings.push({code,message});
 if(n.external.coverage.exactTags<TAGS)add("external-exact-variant-coverage-incomplete","External narrative corpus covers "+n.external.coverage.exactTags+"/97 exact tags; combined 30/97 includes project-original data.");
 if(n.external.splits.test===0)add("external-held-out-evaluation-absent","No external examples in test; generalization to unseen works is not measured.");
 if(n.external.sourceCount<2||n.external.providers.length<2)add("external-source-diversity-low","External narrative supervision has only one provider.");
 if(n.evaluation.meanTaskMacroF1<.6)add("weak-label-task-macro-f1-low","Mean task macro-F1 is below 0.60 against weak labels.");
 if(n.evaluation.meanTaskBalancedAccuracy<.6)add("weak-label-balanced-accuracy-low","Mean task balanced accuracy is below 0.60.");
 for(const [t,x] of Object.entries(n.evaluation.byTask))if(x.positiveSupport>0&&x.positiveRecall<.1)add("positive-recall-critical-"+t,t+" positive recall is below 10%.");
 if(n.external.lowestVolumeLocales.some(x=>x.examples<30))add("external-locale-volume-low","At least one external locale has fewer than 30 examples.");
 if(a.evaluation.nextCharacterAccuracy<.3)add("autoregressive-next-character-accuracy-low","Next-character accuracy is below 30%; the LM remains experimental.");
 if(!b.mlp.heldOutVariantEvaluationDepth.adequate)add("bpe-mlp-heldout-depth-inadequate","BPE-MLP held-out samples are too shallow for robust per-variant comparison.");
 if(!b.transformer.heldOutVariantEvaluationDepth.adequate)add("bpe-transformer-heldout-depth-inadequate","BPE-Transformer held-out samples are too shallow for robust per-variant comparison.");
 if(b.pairedHeldOutComparison.bitsPerByteDelta>0)add("bpe-transformer-bits-per-byte-worse","BPE-Transformer has worse held-out bits/byte than BPE-MLP on the paired sample set.");
 if(b.pairedHeldOutComparison.variantRegressionRate>.2)add("bpe-transformer-variant-regression-rate-high","BPE-Transformer regresses by more than 0.02 cross-entropy on over 20% of exact variants.");
 add("human-gold-evaluation-unavailable","The audited runs do not include an independent human-gold evaluation.");add("production-gate-closed","All audited models remain experimental and not production-eligible.");
 return {schemaVersion:"data30-neural-run-evidence/1.0.0",status:"experimental-with-evidence-gaps",auditedComponents:{narrativeRnn:n,autoregressiveCharacterModel:a,subwordModels:b},warnings,nextPriorities:["Hold out external works for independent evaluation.","Acquire exact regional tags; do not infer them from base languages.","Increase data for the least represented locales.","Compare BPE architectures on identical held-out samples and inspect per-variant regressions.","Improve memory, causality and coherence positive recall.","Keep human-original, synthetic, weak-label, derived and external provenance separate."],privacy:{rawTextIncluded:false,sourceUrlsIncluded:false,sourceRecordIdsIncluded:false,documentHashesIncluded:false}};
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
