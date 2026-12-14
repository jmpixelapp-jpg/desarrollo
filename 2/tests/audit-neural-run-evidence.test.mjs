import test from "node:test";
import assert from "node:assert/strict";
import { auditNeuralRunEvidence, parseArgs, TASKS } from "../scripts/audit-neural-run-evidence.mjs";

function narrative() {
  const tags = ["ar","bn","cs","da","de","el","en","es","fa","fr","he","hi","id","it","ja","ko","nl","no","pl","pt","ro","ru","sv","ta","th","tr","uk","ur","vi","zh"];
  const byTask = Object.fromEntries(TASKS.map(task => [task, {
    examples: 100, macroF1: 0.5, balancedAccuracy: 0.5,
    byLabel: { "signal-present": { support: task === "memory" ? 30 : 10, recall: task === "memory" ? 0 : 0.4 } }
  }]));
  return {
    schemaVersion: "2.1.0", model: "locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2", modelVersion: "0.5.0",
    trainingExamples: 6301, calibrationExamples: 1496, evaluationExamples: 10368, evaluationAccuracyWeakLabels: 0.6788,
    externalExamples: 2615, externalExamplesByTask: { causal:359, character:333, coherence:313, dialogue:505, event:218, memory:253, reference:393, temporal:241 },
    externalSourceCount: 1, externalWorkCount: 30, externalAnnotationCounts: { weak:2615 },
    externalExamplesBySplit: { train:2615, calibration:0, test:0 }, externalEvaluationExamples: 0,
    externalExamplesByLanguageVariant: Object.fromEntries(tags.map((lang,i) => [lang+"/"+lang, i===23?8:80+i])),
    externalCoverage: { targetBaseLanguages:30, representedBaseLanguages:30, missingBaseLanguages:[], targetVariantTags:97, representedExactVariantTags:30, missingVariantTags:Array.from({length:67},(_,i)=>"missing-"+i), representedExactLanguageVariantPairs:30 },
    externalSourceManifests: Array.from({length:30},(_,i)=>({provider:"Wikisource",sourceId:"wikimedia-wikisource",workId:"work-"+i})),
    trainingCoverage:{languages:30,targetLanguages:30,variants:97,targetVariants:97}, evaluationByTaskWeakLabels:byTask,
    goldEvaluation:false, productionEligible:false
  };
}
const LANGUAGES=["ar","bn","cs","da","de","el","en","es","fa","fr","he","hi","id","it","ja","ko","nl","no","pl","pt","ro","ru","sv","ta","th","tr","uk","ur","vi","zh"];
const LOCALES=LANGUAGES.flatMap((language,index)=>[
  language+"/"+language,
  ...(index<7?[language+"/"+language+"-REGION-A",language+"/"+language+"-REGION-B",language+"/"+language+"-REGION-C"]:[
    language+"/"+language+"-REGION-A",language+"/"+language+"-REGION-B"
  ])
]).slice(0,97);
function subwordModel(kind, overrides={}) {
  const samplesByLocale=Object.fromEntries(LOCALES.map(locale=>[locale,3]));
  const samplesByLanguage=Object.fromEntries(LANGUAGES.map(language=>[
    language,Object.entries(samplesByLocale).filter(([locale])=>locale.startsWith(language+"/")).reduce((sum,[,count])=>sum+count,0)
  ]));
  const samplesBySource={"AREA2-DATA30-ORIGINAL":194,"tatoeba-cc0":97};
  const samplesBySourceFamily={"project-original":194,"licensed-external":97};
  const samplesByLocaleAndSourceFamily=Object.fromEntries(LOCALES.flatMap(locale=>[[locale+"|project-original",2],[locale+"|licensed-external",1]]));
  const samplesByLocaleAndSource=Object.fromEntries(LOCALES.flatMap(locale=>[
    [locale+"|AREA2-DATA30-ORIGINAL",2],[locale+"|tatoeba-cc0",1]
  ]));
  const heldOutByLanguage=Object.fromEntries(LANGUAGES.map(language=>[language,{
    samples:10,crossEntropy:2.1,perplexity:8.166,nextTokenAccuracy:.3,bitsPerByte:3.0
  }]));
  const heldOutByVariant=Object.fromEntries(LOCALES.map(locale=>[locale,{
    samples:5,crossEntropy:2.1,perplexity:8.166,nextTokenAccuracy:.3,bitsPerByte:3.0
  }]));
  return {
    status:kind==="mlp"?"trained-and-evaluated-experimental-bpe-neural-model":"trained-and-evaluated-experimental-bpe-transformer",
    modelVersion:kind==="mlp"?"0.2.0":"0.1.0-experimental",
    architecture:kind==="mlp"?"bpe-mlp":"bpe-transformer",
    tokenizerVersion:"data30-bpe-1.0",
    trainingDocuments:5000,trainingSamples:291,trainingLanguages:30,trainingVariants:97,
    trainingSamplesByLanguage:samplesByLanguage,trainingSamplesByLocale:samplesByLocale,
    trainingSamplesBySource:samplesBySource,trainingSamplesBySourceFamily:samplesBySourceFamily,trainingSamplesByLocaleAndSource:samplesByLocaleAndSource,trainingSamplesByLocaleAndSourceFamily:samplesByLocaleAndSourceFamily,
    sourceFamilyBalancing:true,samplingStrategy:"round-robin-by-base-language-and-source-family-across-variants-v5",
    evaluation:{samples:500,crossEntropy:2.1,perplexity:8.166,nextTokenAccuracy:.3,bitsPerByte:3.0},
    heldOutByLanguage,heldOutByVariant,
    heldOutVariantEvaluationDepth:{adequate:true,variantsWithMinimumSamples:97,minimumSamplesPerVariant:32},
    generationChecks:LANGUAGES.map(language=>({language,trained:true,generatedTokens:24})),
    selectedForProduction:false,
    ...overrides
  };
}
function autoregressive() {
  return {
    status:"trained-and-evaluated-experimental-autoregressive-model",modelVersion:"0.3.0",architecture:"unicode-configurable-context-character-embedding-tanh-softmax-autoregressive-v3",
    trainingDocuments:88888,projectOriginalTrainingDocuments:457,externalTrainingExamples:2615,tatoebaTrainingDocuments:86954,tatoebaLanguageCount:20,tatoebaLicense:"CC0-1.0",
    trainingSamples:16000,trainingCharacters:6525660,epochs:2,trainingLanguages:30,trainingVariants:97,
    trainingSamplesByLocale:Object.fromEntries(Array.from({length:97},(_,i)=>["tag-"+i,10])),
    evaluationByLanguage:Object.fromEntries(Array.from({length:30},(_,i)=>["lang-"+i,{}])),evaluationByVariant:Object.fromEntries(Array.from({length:97},(_,i)=>["tag-"+i,{}])),evaluationLocalePairs:97,
    evaluation:{samples:5000,crossEntropy:3.92704,perplexity:50.756491,nextCharacterAccuracy:0.1976},
    macroEvaluationByLanguage:{meanNextCharacterAccuracy:0.189323},macroEvaluationByVariant:{meanNextCharacterAccuracy:0.207474},
    generationChecks:Array.from({length:30},(_,i)=>({language:"lang-"+i,trained:true,generated:true})),
    subwordNeuralModel:subwordModel("mlp"),subwordTransformer:subwordModel("transformer"),
    subwordCandidateSelection:{sameSampleBudgetVerified:true,equalBaseLanguageTrainingBudget:true,completeLocaleTrainingCoverage:true,
      commonTrainingSamples:291,commonBaseLanguageSamples:subwordModel("mlp").trainingSamplesByLanguage,
      commonSourceSamples:subwordModel("mlp").trainingSamplesBySource,
      commonLocaleSourceSamples:subwordModel("mlp").trainingSamplesByLocaleAndSource,
      selectedCandidateId:"bpe-mlp",selectedForProduction:false},
    humanGold:false,productionEligible:false,rawTextPublished:false
  };
}
const audit = () => auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:autoregressive()});

test("separa cobertura externa 30/97 de cobertura combinada DATA-77", () => {
  const r=audit().auditedComponents.narrativeRnn;
  assert.equal(r.external.coverage.exactTags,30); assert.equal(r.external.coverage.percent,30.93); assert.equal(r.combinedProjectTraining.tags,97);
});
test("mantiene el corpus narrativo externo en train-only", () => {
  const r=audit().auditedComponents.narrativeRnn.external;
  assert.deepEqual(r.splits,{train:2615,calibration:0,test:0}); assert.equal(r.externalEvaluationExamples,0);
});
test("avisa de poco volumen y recall positivo bajo", () => {
  const r=audit(); assert.equal(r.auditedComponents.narrativeRnn.external.lowestVolumeLocales[0].examples,8);
  assert.ok(r.warnings.some(w=>w.code==="positive-recall-critical-memory"));
});
test("no interpreta los smoke checks de generación como fluidez", () => {
  const r=audit(); assert.equal(r.auditedComponents.autoregressiveCharacterModel.generationChecks,30);
  assert.equal(r.auditedComponents.autoregressiveCharacterModel.evaluation.nextCharacterAccuracy,0.1976);
  assert.ok(r.warnings.some(w=>w.code==="human-gold-evaluation-unavailable"));
});
test("rechaza reclasificar weak-label como gold", () => {
  const n=narrative(); n.externalAnnotationCounts={gold:2615};
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:n,autoregressiveReport:autoregressive()}),/weak-only/u);
});
test("rechaza falsa cobertura externa 97/97", () => {
  const n=narrative(); n.externalCoverage.representedExactVariantTags=97;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:n,autoregressiveReport:autoregressive()}),/97 target tags/u);
});
test("rechaza fuga externa a test/calibration", () => {
  const n=narrative(); n.externalExamplesBySplit.test=5;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:n,autoregressiveReport:autoregressive()}),/train-only/u);
});
test("rechaza falta de evaluación de uno de los 97 tags generativos", () => {
  const a=autoregressive(); delete a.evaluationByVariant["tag-96"];
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/30 languages and 97 tags/u);
});
test("la salida agregada no expone URLs, IDs de obra ni hashes", () => {
  const r=audit(), json=JSON.stringify(r);
  assert.equal(json.includes("https://"),false); assert.equal(json.includes("workId"),false); assert.equal(json.includes("checksumSha256"),false);
  assert.equal(r.privacy.rawTextIncluded,false); assert.equal(r.privacy.documentHashesIncluded,false);
});

test("CLI accepts the required reports and optional output", () => {
  assert.deepEqual(parseArgs(["--narrative","n.json","--autoregressive","a.json","--output","out.json"]),
    {narrative:"n.json",autoregressive:"a.json",output:"out.json"});
});
test("CLI rejects duplicate, unknown, and missing flags", () => {
  assert.throws(()=>parseArgs(["--narrative","n.json","--narrative","other.json","--autoregressive","a.json"]),/duplicate/u);
  assert.throws(()=>parseArgs(["--narrative","n.json","--autoregressive","a.json","--force","yes"]),/invalid/u);
  assert.throws(()=>parseArgs(["--narrative","n.json"]),/required/u);
  assert.throws(()=>parseArgs(["--narrative","--autoregressive","a.json"]),/invalid/u);
});
test("CLI rejects a flag without a value", () => {
  assert.throws(()=>parseArgs(["--narrative","n.json","--autoregressive"]),/invalid/u);
});


test("audita ambos modelos BPE con evaluación held-out completa 30/97", () => {
  const r=audit().auditedComponents.subwordModels;
  assert.equal(r.sameTrainingDistributionVerified,true);
  assert.equal(r.mlp.heldOutByLanguage && Object.keys(r.mlp.heldOutByLanguage).length,30);
  assert.equal(Object.keys(r.transformer.heldOutByVariant).length,97);
  assert.equal(r.pairedHeldOutComparison.variantsCompared,97);
  assert.equal(r.pairedHeldOutComparison.variantsRegressedByMoreThan002,0);
});
test("rechaza un BPE sin evaluación held-out para una variante", () => {
  const a=autoregressive(); delete a.subwordTransformer.heldOutByVariant[LOCALES[96]];
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/requiere evaluación held-out por 30 idiomas y 97 variantes/u);
});
test("rechaza comparación BPE con distribución de entrenamiento distinta", () => {
  const a=autoregressive();
  a.subwordTransformer.trainingSamplesBySource["AREA2-DATA30-ORIGINAL"]-=1;
  a.subwordTransformer.trainingSamplesBySource["tatoeba-cc0"]+=1;
  a.subwordTransformer.trainingSamplesByLocaleAndSource["en/en|AREA2-DATA30-ORIGINAL"]-=1;
  a.subwordTransformer.trainingSamplesByLocaleAndSource["en/en|tatoeba-cc0"]+=1;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/difieren en trainingSamplesBySource/u);
});
test("rechaza evaluación BPE emparejada con distinto número de objetivos por variante", () => {
  const a=autoregressive(); a.subwordTransformer.heldOutByVariant[LOCALES[0]].samples=4;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/mismo número de muestras/u);
});
test("avisa cuando Transformer empeora bits por byte o demasiadas variantes", () => {
  const a=autoregressive();
  a.subwordTransformer.evaluation.bitsPerByte=3.4;
  for(const locale of LOCALES.slice(0,25))a.subwordTransformer.heldOutByVariant[locale].crossEntropy=2.2;
  const r=auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a});
  assert.ok(r.warnings.some(w=>w.code==="bpe-transformer-bits-per-byte-worse"));
  assert.ok(r.warnings.some(w=>w.code==="bpe-transformer-variant-regression-rate-high"));
});

test("rechaza una distribución locale/fuente que no concilia por variante", () => {
  const a=autoregressive(), map=a.subwordNeuralModel.trainingSamplesByLocaleAndSource;
  map["en/en|AREA2-DATA30-ORIGINAL"]-=1;
  map["fr/fr|AREA2-DATA30-ORIGINAL"]+=1;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/no concilia muestras de locale\/fuente/u);
});
test("rechaza conteos por fuente que no concilian aunque cada locale conserve su total", () => {
  const a=autoregressive(), map=a.subwordNeuralModel.trainingSamplesByLocaleAndSource;
  map["en/en|AREA2-DATA30-ORIGINAL"]-=1;
  map["en/en|tatoeba-cc0"]+=1;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/no concilia muestras por fuente/u);
});
test("rechaza 30 claves de idioma que no corresponden al inventario DATA-30", () => {
  const a=autoregressive(), map=a.subwordNeuralModel.trainingSamplesByLanguage;
  delete map.en; map.xx=map.ar; delete map.ar;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/exactamente los 30 idiomas DATA-30/u);
});

test("rechaza familias de fuentes que no concilian por locale", () => {
  const a=autoregressive(), map=a.subwordNeuralModel.trainingSamplesByLocaleAndSourceFamily;
  map["en/en|project-original"]-=1;
  map["fr/fr|project-original"]+=1;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/no concilia muestras por locale\/familia/u);
});
test("rechaza recibo de selección que no coincide con las muestras entrenadas", () => {
  const a=autoregressive();
  a.subwordCandidateSelection.commonSourceSamples["tatoeba-cc0"]+=1;
  assert.throws(()=>auditNeuralRunEvidence({narrativeReport:narrative(),autoregressiveReport:a}),/recibo de selección BPE no coincide/u);
});

test("expone la distribución agregada por familias sin publicar texto ni IDs de documentos", () => {
  const r=audit().auditedComponents.subwordModels;
  assert.equal(r.mlp.sourceFamilyBalancing,true);
  assert.deepEqual(r.mlp.trainingSamplesBySourceFamily,{"project-original":194,"licensed-external":97});
  assert.deepEqual(r.transformer.trainingSamplesBySourceFamily,r.mlp.trainingSamplesBySourceFamily);
  assert.equal(JSON.stringify(r).includes("utterance"),false);
});
function autoregressiveWithMotTraining() {
  const report = autoregressive();
  const languages = ["bn","el","fa","ko","pt","th","ur","vi","zh"];
  report.motTrainingStatus = "admitted-to-training-input";
  report.motPreparedDocuments = 300;
  report.motTrainingDocuments = 288;
  report.motLanguageCount = 9;
  report.motDuplicateTrainingTextsRejected = 12;
  report.motCalibrationOrTestOverlapRejected = 0;
  report.motDownloadConcurrency = 2;
  report.motDownloadStrategy = "bounded-parallel-download-pairs; sequential-archive-validation-and-extraction";
  report.motTrainingDocumentsByLanguage = Object.fromEntries(languages.map(language => [language,32]));
  report.trainingSamplesBySource = {"multilingual-open-text-mot":900};
  report.motCharacterSamplesByLanguage = Object.fromEntries(languages.map(language => [language,100]));
  report.motModelSamplesByLanguage = Object.fromEntries(languages.map(language => [
    language,{bpeMlp:80,transformer:90}
  ]));
  return report;
}

test("audita MOT adquirido, preparado y consumido separadamente en tres optimizadores", () => {
  const result = auditNeuralRunEvidence({
    narrativeReport:narrative(),
    autoregressiveReport:autoregressiveWithMotTraining()
  }).auditedComponents.autoregressiveCharacterModel;
  assert.deepEqual(result.mot, {
    status:"admitted-to-training-input",
    preparedDocuments:300,
    acceptedTrainingDocuments:288,
    languageCount:9,
    duplicateTextsRejected:12,
    calibrationOrTestOverlapRejected:0,
    downloadConcurrency:2,
    downloadStrategy:"bounded-parallel-download-pairs; sequential-archive-validation-and-extraction",
    optimizerSamples:{characterLm:900,bpeMlp:720,transformer:810}
  });
});
test("rechaza un recibo MOT cuya concurrencia o estrategia de descarga no coincide", () => {
  const report=autoregressiveWithMotTraining();
  report.motDownloadConcurrency=1;
  assert.throws(()=>auditNeuralRunEvidence({
    narrativeReport:narrative(),autoregressiveReport:report
  }),/bounded parallel-download strategy/u);
});
test("rechaza MOT admitido que no llegó al optimizador de caracteres en todos los idiomas", () => {
  const report=autoregressiveWithMotTraining();
  report.motCharacterSamplesByLanguage.bn=0;
  assert.throws(()=>auditNeuralRunEvidence({
    narrativeReport:narrative(),autoregressiveReport:report
  }),/MOT character-LM samples bn invalid/u);
});
