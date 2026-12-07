import assert from "node:assert/strict";
import test from "node:test";
import { LANGUAGE_CATALOG } from "../dist/language-catalog.js";
import {
  Runtime30NeuralEngine,
  allocateRuntime30VocabularyQuotas,
  evaluateRuntime30NeuralModel,
  evaluateRuntime30NeuralVocabularyCoverage,
  parseRuntime30NeuralCheckpoint,
  predictRuntime30NextCodePoint,
  serializeRuntime30NeuralCheckpoint,
  trainRuntime30NeuralModel,
} from "../dist/runtime30-neural-engine.js";

const allowlist = new Set(["source-en", "source-es"]);
const docs = [
  { sourceId: "source-en", languageTag: "en", text: "the cat sat on the mat. the cat ran." },
  { sourceId: "source-es", languageTag: "es", text: "el gato duerme. el gato corre." },
];
const options = {
  authorizedSourceIds: allowlist,
  manifestSha256: "a".repeat(64),
  seed: 7,
  epochs: 3,
  embeddingSize: 8,
  maxVocabulary: 64,
};


test("allocates neural vocabulary proportionally to distinct script inventory and redistributes saturated slots", () => {
  const quotas = allocateRuntime30VocabularyQuotas(new Map([
    ["en", 26], ["es", 30], ["zh", 2400], ["ja", 1800], ["ta", 180],
  ]), 120);
  assert.equal([...quotas.values()].reduce((sum, value) => sum + value, 0), 120);
  assert.ok([...quotas].every(([tag, quota]) => quota >= 1 &&
    quota <= new Map([["en", 26], ["es", 30], ["zh", 2400], ["ja", 1800], ["ta", 180]]).get(tag)));
  assert.ok(quotas.get("zh") > quotas.get("en"));
  assert.ok(quotas.get("ja") > quotas.get("es"));
  assert.equal(allocateRuntime30VocabularyQuotas(new Map([["en", 26], ["es", 30]]), 100).get("en"), 26);
  assert.equal(allocateRuntime30VocabularyQuotas(new Map([["en", 26], ["es", 30]]), 100).get("es"), 30);
  assert.throws(() => allocateRuntime30VocabularyQuotas(new Map([["en", 26], ["zh", 2400]]), 1),
    /at least one code point for every non-empty language/);
  assert.throws(() => allocateRuntime30VocabularyQuotas(new Map([["en", -1]]), 8),
    /non-negative integer counts/);
});

test("supports the expanded 8192-codepoint multilingual vocabulary budget and rejects overflow", () => {
  const expanded = trainRuntime30NeuralModel(docs, { ...options, epochs: 1, maxVocabulary: 8192 });
  assert.ok(expanded.vocabulary.length <= 8192);
  assert.throws(() => trainRuntime30NeuralModel(docs, {
    ...options, epochs: 1, maxVocabulary: 8193,
  }), /between 8 and 8192/);
});

test("trains on approved documents and evaluates a disjoint holdout across all 30 base languages", () => {
  const trainingDocuments = LANGUAGE_CATALOG.map((language, index) => ({
    sourceId: "approved-training-" + language.tag,
    languageTag: language.tag,
    text: [
      "RUNTIME-30 training sample " + index,
      "Unicode script and language-specific characters: " + language.tag,
      "A second sentence provides a distinct local context."
    ].join(". "),
  }));
  const holdoutDocuments = LANGUAGE_CATALOG.map((language, index) => ({
    sourceId: "approved-holdout-" + language.tag,
    languageTag: language.tag,
    text: [
      "Independent evaluation passage " + index,
      "A different sentence tests generalization for " + language.tag,
      "This held-out material was not supplied to gradient updates."
    ].join(". "),
  }));
  const checkpoint = trainRuntime30NeuralModel(trainingDocuments, {
    authorizedSourceIds: new Set(trainingDocuments.map(document => document.sourceId)),
    manifestSha256: "c".repeat(64),
    seed: 30120626,
    epochs: 1,
    embeddingSize: 4,
    maxVocabulary: 128,
  });
  assert.equal(checkpoint.languageTags.length, 30);
  assert.deepEqual(checkpoint.languageTags, LANGUAGE_CATALOG.map(language => language.tag).sort());
  assert.equal(checkpoint.sourceIds.length, 30);
  assert.ok(checkpoint.training.examples > 0);
  const report = evaluateRuntime30NeuralModel(checkpoint, holdoutDocuments, {
    authorizedEvaluationSourceIds: new Set(holdoutDocuments.map(document => document.sourceId)),
    requireDisjointSources: true,
  });
  assert.equal(report.languagesEvaluated, 30);
  assert.deepEqual(report.missingLanguages, []);
  assert.equal(report.completeLanguageCoverage, true);
  assert.equal(report.perLanguage.length, 30);
  assert.ok(report.perLanguage.every(row => row.examples > 0));
  assert.equal(holdoutDocuments.some(document => checkpoint.sourceIds.includes(document.sourceId)), false);
});

test("trains a deterministic own neural checkpoint and lowers its training loss", () => {
  const first = trainRuntime30NeuralModel(docs, options);
  const second = trainRuntime30NeuralModel(docs, options);
  assert.deepEqual(first, second);
  assert.equal(first.schema, "runtime30-position-aware-char-context-v4");
  assert.equal(first.contextWindowSize, 8);
  assert.equal(first.languageEmbeddings.length, first.languageTags.length * first.embeddingSize);
  assert.equal(first.positionEmbeddings.length, first.contextWindowSize * first.embeddingSize);
  assert.ok(first.positionEmbeddings.every(Number.isFinite));
  assert.ok(first.training.examples > 0);
  assert.ok(first.training.finalLoss < first.training.lossByEpoch[0]);
  assert.deepEqual(first.languageTags, ["en", "es"]);
});


test("continues neural SGD from a compatible checkpoint and accumulates its training ledger",()=>{
  const first=trainRuntime30NeuralModel(docs,options);
  const nextDocuments=docs.map(document=>({...document,sourceId:document.sourceId+"-next"}));
  const continued=trainRuntime30NeuralModel(nextDocuments,{
    ...options,
    authorizedSourceIds:new Set([...allowlist,"source-en-next","source-es-next"]),
    manifestSha256:"b".repeat(64),
    initialCheckpoint:first,
    epochs:1,
  });
  assert.equal(continued.epochs,first.epochs+1);
  assert.equal(continued.training.examples,first.training.examples*2);
  assert.equal(continued.training.lossByEpoch.length,first.training.lossByEpoch.length+1);
  assert.deepEqual(continued.sourceIds,["source-en","source-en-next","source-es","source-es-next"]);
  assert.equal(continued.manifestSha256,"b".repeat(64));
  assert.notDeepEqual(continued.embeddings,first.embeddings);
});

test("keeps the learned vocabulary stable and maps new code points to unknown during continuation",()=>{
  const first=trainRuntime30NeuralModel(docs,options);
  const continued=trainRuntime30NeuralModel([
    {sourceId:"source-en-next",languageTag:"en",text:"a completely novel glyph ΩЖ"},
    {sourceId:"source-es-next",languageTag:"es",text:"un glifo completamente nuevo ΩЖ"},
  ],{
    ...options,
    authorizedSourceIds:new Set([...allowlist,"source-en-next","source-es-next"]),
    initialCheckpoint:first,
    epochs:1,
  });
  assert.deepEqual(continued.vocabulary,first.vocabulary);
  assert.deepEqual(continued.languageTags,first.languageTags);
  assert.equal(continued.epochs,first.epochs+1);
  assert.notDeepEqual(continued.embeddings,first.embeddings);
});

test("rejects replaying a source already present in the neural checkpoint ledger",()=>{
  const first=trainRuntime30NeuralModel(docs,options);
  assert.throws(()=>trainRuntime30NeuralModel([docs[0]],{
    ...options,initialCheckpoint:first
  }),/cannot replay a source already recorded/);
});

test("learns separate relative-position parameters instead of averaging context order away",()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const positionRows=Array.from({length:checkpoint.contextWindowSize},(_,index)=>
    checkpoint.positionEmbeddings.slice(index*checkpoint.embeddingSize,(index+1)*checkpoint.embeddingSize));
  assert.equal(positionRows.length,8);
  assert.ok(positionRows.every(row=>row.length===checkpoint.embeddingSize));
  assert.notDeepEqual(positionRows[0],positionRows[1]);
  assert.notDeepEqual(positionRows[1],positionRows[2]);
});

test("blocks any source outside the exact caller-supplied allowlist", () => {
  assert.throws(
    () => trainRuntime30NeuralModel([{ ...docs[0], sourceId: "unapproved" }], options),
    /not in the approved RUNTIME-30 allowlist/,
  );
});

test("rejects checkpoints containing unknown or non-canonical language tags", () => {
  const checkpoint = trainRuntime30NeuralModel(docs, options);
  const invalid = JSON.parse(serializeRuntime30NeuralCheckpoint(checkpoint));
  invalid.languageTags[0] = "en-ZZ";
  assert.throws(
    () => parseRuntime30NeuralCheckpoint(JSON.stringify(invalid)),
    /checkpoint integrity validation failed/,
  );
});

test("predicts Unicode code points and round-trips a private checkpoint", () => {
  const checkpoint = trainRuntime30NeuralModel(docs, options);
  const predictions = predictRuntime30NextCodePoint(checkpoint, "gat");
  assert.ok(predictions.length > 0);
  assert.ok(predictions.every((item) => Array.from(item.codePoint).length <= 1));
  assert.ok(predictRuntime30NextCodePoint(checkpoint, "gat", 5, "en-US").length > 0);
  assert.throws(() => predictRuntime30NextCodePoint(checkpoint, "gat", 5, "fr"), /no parameters for language/);
  const restored = parseRuntime30NeuralCheckpoint(serializeRuntime30NeuralCheckpoint(checkpoint));
  assert.deepEqual(restored, checkpoint);
});

test("rejects invalid topK at neural engine construction rather than first inference", () => {
  const checkpoint = trainRuntime30NeuralModel(docs, options);
  for (const topK of [0, -1, 1.5, 33, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () => new Runtime30NeuralEngine({ checkpoint, topK }),
      /topK must be an integer between 1 and 32/,
    );
  }
  assert.doesNotThrow(() => new Runtime30NeuralEngine({ checkpoint, topK: 1 }));
  assert.doesNotThrow(() => new Runtime30NeuralEngine({ checkpoint, topK: 32 }));
});

test("exposes neural evidence to the common runtime contract without claiming semantic parsing", async () => {
  const checkpoint = trainRuntime30NeuralModel(docs, options);
  const engine = new Runtime30NeuralEngine({ checkpoint });
  const response = await engine.analyze({
    text: "the cat",
    languageTag: "en",
    requestedLayers: ["orthography", "semantics"],
  });
  assert.equal(response.engine, "neural");
  assert.equal(response.evidence[0]?.layer, "orthography");
  assert.equal(response.evidence[0]?.status, "candidate");
  assert.match(response.diagnostics[0] ?? "", /not yet a semantic or syntactic parser/);
});

test("evaluates disjoint holdout data with per-language metrics and provenance guard",()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const report=evaluateRuntime30NeuralModel(checkpoint,[
    {sourceId:"source-en",languageTag:"en",text:"the cat slept by the door"},
    {sourceId:"source-es",languageTag:"es",text:"el gato duerme junto a la puerta"},
  ]);
  assert.equal(report.languagesEvaluated,2);
  assert.deepEqual(report.missingLanguages, LANGUAGE_CATALOG.map(language => language.tag).filter(tag => !["en","es"].includes(tag)).sort());
  assert.equal(report.completeLanguageCoverage, false);
  assert.ok(report.examples>0);
  assert.ok(Number.isFinite(report.meanNegativeLogLikelihood));
  assert.ok(report.nextCodePointTop1Accuracy>=0&&report.nextCodePointTop1Accuracy<=1);
  assert.throws(()=>evaluateRuntime30NeuralModel(checkpoint,[
    {sourceId:"not-approved",languageTag:"en",text:"una frase"}
  ]),/not in the checkpoint provenance/);
});

test("evaluates genuinely disjoint approved holdout sources and rejects training leakage",()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const holdout=[
    {sourceId:"holdout-en",languageTag:"en",text:"the quiet cat sleeps"},
    {sourceId:"holdout-es",languageTag:"es",text:"el gato tranquilo duerme"},
  ];
  const authorizedEvaluationSourceIds=new Set(["holdout-en","holdout-es"]);
  const report=evaluateRuntime30NeuralModel(checkpoint,holdout,{
    authorizedEvaluationSourceIds,requireDisjointSources:true
  });
  assert.equal(report.languagesEvaluated,2);
  assert.ok(report.examples>0);
  assert.throws(()=>evaluateRuntime30NeuralModel(checkpoint,[
    {...holdout[0],sourceId:"source-en"}
  ],{authorizedEvaluationSourceIds:new Set(["source-en"]),requireDisjointSources:true}),
  /disjoint from checkpoint training sources/);
  assert.throws(()=>evaluateRuntime30NeuralModel(checkpoint,holdout,{
    authorizedEvaluationSourceIds
  }),/requireDisjointSources=true/);
  assert.throws(()=>evaluateRuntime30NeuralModel(checkpoint,holdout,{
    authorizedEvaluationSourceIds:new Set(["holdout-en"]),requireDisjointSources:true
  }),/not in the checkpoint provenance/);
});

test("measures vocabulary coverage on disjoint approved holdout sources and rejects leakage",()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const holdout=[{sourceId:"holdout-en",languageTag:"en",text:"the quiet cat sleeps"}];
  const authorizedEvaluationSourceIds=new Set(["holdout-en"]);
  const report=evaluateRuntime30NeuralVocabularyCoverage(checkpoint,holdout,{
    authorizedEvaluationSourceIds,requireDisjointSources:true
  });
  assert.equal(report.languagesEvaluated,1);
  assert.ok(report.codePoints>0);
  assert.ok(report.codePointCoverage>=0&&report.codePointCoverage<=1);
  assert.throws(()=>evaluateRuntime30NeuralVocabularyCoverage(checkpoint,[
    {...holdout[0],sourceId:"source-en"}
  ],{authorizedEvaluationSourceIds:new Set(["source-en"]),requireDisjointSources:true}),
  /disjoint from checkpoint training sources/);
  assert.throws(()=>evaluateRuntime30NeuralVocabularyCoverage(checkpoint,holdout,{
    authorizedEvaluationSourceIds
  }),/requireDisjointSources=true/);
});

test("conditions shared neural predictions on a eight-codepoint context and language embedding",()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const english=predictRuntime30NextCodePoint(checkpoint,"the c",5,"en");
  const spanish=predictRuntime30NextCodePoint(checkpoint,"the c",5,"es");
  assert.equal(checkpoint.contextWindowSize,8);
  assert.equal(checkpoint.languageTags.length,2);
  assert.ok(english.length>0&&spanish.length>0);
  assert.ok(english.every(item=>Number.isFinite(item.score)));
  assert.ok(spanish.every(item=>Number.isFinite(item.score)));
  assert.notDeepEqual(english,spanish);
});

test("uses the pinned project-owned Unicode NFC implementation for neural training",()=>{
  const sourceOptions={...options,authorizedSourceIds:new Set(["source-en"])};
  const composed=trainRuntime30NeuralModel([
    {sourceId:"source-en",languageTag:"en",text:"café café"},
  ],sourceOptions);
  const decomposed=trainRuntime30NeuralModel([
    {sourceId:"source-en",languageTag:"en",text:"cafe\u0301 cafe\u0301"},
  ],sourceOptions);
  assert.deepEqual(decomposed,composed);
});

test("uses preceding document context for fragment prediction and never consumes future context",async()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const engine=new Runtime30NeuralEngine({checkpoint,topK:5});
  const base=await engine.analyze({text:"the ",languageTag:"en",requestedLayers:["orthography"]});
  const withBefore=await engine.analyze({text:"the ",contextBefore:"a quiet garden beside ",contextAfter:"future words",languageTag:"en",requestedLayers:["orthography"]});
  const withoutFuture=await engine.analyze({text:"the ",contextBefore:"a quiet garden beside ",languageTag:"en",requestedLayers:["orthography"]});
  assert.deepEqual(withBefore.evidence[0]?.payload,withoutFuture.evidence[0]?.payload);
  // Evidence IDs are intentionally unique per request, so compare the stable
  // prediction payload rather than the request-sequence-bearing envelope.
  assert.notEqual(withBefore.evidence[0]?.evidenceId,withoutFuture.evidence[0]?.evidenceId);
  assert.equal(withBefore.evidence[0]?.payload.precedingContextUsed,true);
  assert.equal(base.evidence[0]?.payload.precedingContextUsed,false);
  assert.equal(withBefore.evidence[0]?.payload.contextWindowSize,8);
});


test("rejects malformed private checkpoint metadata, duplicate provenance and corrupt loss traces",()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const corruptions=[
    {...checkpoint,sourceIds:[...checkpoint.sourceIds,checkpoint.sourceIds[0]]},
    {...checkpoint,languageTags:[...checkpoint.languageTags,checkpoint.languageTags[0]]},
    {...checkpoint,vocabulary:checkpoint.vocabulary.slice(0,-1)},
    {...checkpoint,training:{...checkpoint.training,lossByEpoch:[]}},
    {...checkpoint,training:{...checkpoint.training,finalLoss:Number.NaN}},
    {...checkpoint,outputBias:[...checkpoint.outputBias,0]},
  ];
  for(const corrupted of corruptions){
    assert.throws(
      ()=>parseRuntime30NeuralCheckpoint(JSON.stringify(corrupted)),
      /integrity validation failed/,
    );
  }
});

test("rejects checkpoint metadata with an absent training ledger",()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const corrupted={...checkpoint};
  delete corrupted.training;
  assert.throws(
    ()=>parseRuntime30NeuralCheckpoint(JSON.stringify(corrupted)),
    /integrity validation failed/,
  );
});


test("reports exact training-locale use and never hides a regional fallback",async()=>{
  const checkpoint=trainRuntime30NeuralModel([
    {sourceId:"source-en",languageTag:"pt-PT",text:"A rapariga abriu a janela."},
  ],{...options,authorizedSourceIds:new Set(["source-en"])});
  const engine=new Runtime30NeuralEngine({checkpoint});
  const fallback=await engine.analyze({text:"A menina",languageTag:"pt-BR",requestedLayers:["orthography"]});
  assert.equal(fallback.evidence[0]?.payload.requestedLanguageTag,"pt-BR");
  assert.equal(fallback.evidence[0]?.payload.modelLanguageTag,"pt-PT");
  assert.equal(fallback.evidence[0]?.payload.languageResolution,"base-language-fallback");
  assert.match(fallback.diagnostics.join(" "),/base-language fallback/);
  const exact=await engine.analyze({text:"A rapariga",languageTag:"pt-PT",requestedLayers:["orthography"]});
  assert.equal(exact.evidence[0]?.payload.languageResolution,"exact-training-locale");
});

test("abstains when the checkpoint has no exact or same-base language embedding",async()=>{
  const checkpoint=trainRuntime30NeuralModel([
    {sourceId:"source-en",languageTag:"en",text:"the quick brown fox"},
  ],{...options,authorizedSourceIds:new Set(["source-en"])});
  const engine=new Runtime30NeuralEngine({checkpoint});
  const result=await engine.analyze({text:"bonjour",languageTag:"fr",requestedLayers:["orthography"]});
  assert.equal(result.evidence.length,0);
  assert.match(result.diagnostics.join(" "),/abstained/);
});

test("rejects unapproved regional locales before same-base neural fallback", () => {
  const checkpoint=trainRuntime30NeuralModel([
    {sourceId:"source-en",languageTag:"pt-PT",text:"A rapariga abriu a janela."},
  ],{...options,authorizedSourceIds:new Set(["source-en"])});
  assert.throws(
    () => predictRuntime30NextCodePoint(checkpoint,"A menina",5,"pt-AO"),
    /exact canonical RUNTIME-30 language tag/,
  );
  assert.throws(
    () => predictRuntime30NextCodePoint(checkpoint,"A menina",5,"PT-pt"),
    /exact canonical RUNTIME-30 language tag/,
  );
});

test("rejects non-safe-integer seeds before neural initialization", () => {
  for (const seed of [Number.NaN, Number.POSITIVE_INFINITY, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(
      () => trainRuntime30NeuralModel(docs, { ...options, seed }),
      /seed must be a safe integer/,
    );
  }
});

test("rejects unknown and non-canonical language tags before training", () => {
  assert.throws(
    () => trainRuntime30NeuralModel([{ ...docs[0], languageTag: "EN-us" }], options),
    /exact canonical RUNTIME-30 language tags/,
  );
  assert.throws(
    () => trainRuntime30NeuralModel([{ ...docs[0], languageTag: "xx" }], options),
    /exact canonical RUNTIME-30 language tags/,
  );
});

test("rejects blank source identifiers even when present in the supplied allowlist", () => {
  assert.throws(
    () => trainRuntime30NeuralModel([{ ...docs[0], sourceId: " " }], {
      ...options,
      authorizedSourceIds: new Set([" "]),
    }),
    /non-empty source IDs/,
  );
});


test("skips next-codepoint inference when orthography was not requested",async()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const engine=new Runtime30NeuralEngine({checkpoint});
  const result=await engine.analyze({
    text:"the cat",languageTag:"en",requestedLayers:["semantics"]
  });
  assert.equal(result.evidence.length,0);
  assert.match(result.diagnostics.join(" "),/Orthography was not requested/);
});

test("assigns distinct neural evidence IDs to repeated identical requests",async()=>{
  const checkpoint=trainRuntime30NeuralModel(docs,options);
  const engine=new Runtime30NeuralEngine({checkpoint});
  const request={text:"the cat",languageTag:"en",requestedLayers:["orthography"]};
  const first=await engine.analyze(request);
  const second=await engine.analyze(request);
  assert.notEqual(first.evidence[0]?.evidenceId,second.evidence[0]?.evidenceId);
});


test("reserves neural vocabulary entries for every language instead of letting frequent scripts dominate",()=>{
  const multilingual=[
    {sourceId:"source-en",languageTag:"en",text:"aaaaaaaaaa"},
    {sourceId:"source-es",languageTag:"es",text:"bbbbbbbbbb"},
    {sourceId:"source-zh",languageTag:"zh-Hans",text:"漢漢漢漢漢字字字字字"},
    {sourceId:"source-ar",languageTag:"ar",text:"س".repeat(10)+"لام"},
    {sourceId:"source-ta",languageTag:"ta",text:"த".repeat(10)+"மிழ்"},
  ];
  const checkpoint=trainRuntime30NeuralModel(multilingual,{
    ...options,
    authorizedSourceIds:new Set(multilingual.map(document=>document.sourceId)),
    maxVocabulary:16,
  });
  for(const point of ["a","b","漢","س","த"])assert.ok(checkpoint.vocabulary.includes(point),`missing script code point: ${point}`);
});

test("requires enough neural vocabulary slots to represent every training language",()=>{
  const multilingual=[
    {sourceId:"source-en",languageTag:"en",text:"aaaaaaaa"},
    {sourceId:"source-es",languageTag:"es",text:"bbbbbbbb"},
    {sourceId:"source-zh",languageTag:"zh-Hans",text:"漢字漢字"},
    {sourceId:"source-ar",languageTag:"ar",text:"سلامسلام"},
    {sourceId:"source-ta",languageTag:"ta",text:"தமிழ்தமிழ்"},
    {sourceId:"source-fr",languageTag:"fr",text:"cccccccc"},
    {sourceId:"source-de",languageTag:"de",text:"dddddddd"},
    {sourceId:"source-ru",languageTag:"ru",text:"жжжжжжжж"},
  ];
  assert.throws(()=>trainRuntime30NeuralModel(multilingual,{
    ...options,
    authorizedSourceIds:new Set(multilingual.map(document=>document.sourceId)),
    maxVocabulary:8,
  }),/at least one code point for every training language/);
});


test("routes all 97 catalogued base and regional tags to an explicit neural base-language model",async()=>{
  const allDocuments=LANGUAGE_CATALOG.map(entry=>({
    sourceId:"source-"+entry.tag,
    languageTag:entry.tag,
    text:"A small original test sentence for "+entry.tag+"."
  }));
  const checkpoint=trainRuntime30NeuralModel(allDocuments,{
    ...options,
    authorizedSourceIds:new Set(allDocuments.map(document=>document.sourceId)),
    maxVocabulary:512,
  });
  const engine=new Runtime30NeuralEngine({checkpoint});
  let checked=0;
  for(const entry of LANGUAGE_CATALOG){
    const tags=[entry.tag,...entry.variants];
    for(const tag of tags){
      const result=await engine.analyze({text:"sample",languageTag:tag,requestedLayers:["orthography"]});
      const evidence=result.evidence[0];
      assert.ok(evidence, "expected explicit model evidence for "+tag);
      assert.equal(evidence.payload.requestedLanguageTag,tag);
      assert.equal(evidence.payload.modelLanguageTag,entry.tag);
      assert.equal(evidence.payload.languageResolution,tag===entry.tag?"exact-training-locale":"base-language-fallback");
      checked++;
    }
  }
  assert.equal(checked,97);
});


test("measures holdout vocabulary coverage separately for each trained language", () => {
  const checkpoint = trainRuntime30NeuralModel(docs, options);
  const report = evaluateRuntime30NeuralVocabularyCoverage(checkpoint, [
    { sourceId: "source-en", languageTag: "en", text: "the cat sleeps" },
    { sourceId: "source-es", languageTag: "es", text: "el gato duerme" },
  ]);
  assert.equal(report.languagesEvaluated, 2);
  assert.equal(report.perLanguage.length, 2);
  assert.equal(report.codePoints, 28);
  assert.equal(report.inVocabularyCodePoints + report.unknownCodePoints, report.codePoints);
  assert.ok(report.codePointCoverage >= 0 && report.codePointCoverage <= 1);
  assert.ok(report.distinctCodePointCoverage >= 0 && report.distinctCodePointCoverage <= 1);
  assert.ok(report.perLanguage.every(row =>
    row.inVocabularyCodePoints + row.unknownCodePoints === row.codePoints &&
    row.coveredDistinctCodePoints + row.unknownDistinctCodePoints === row.distinctCodePoints
  ));
  assert.throws(() => evaluateRuntime30NeuralVocabularyCoverage(checkpoint, [
    { sourceId: "not-approved", languageTag: "en", text: "not allowed" },
  ]), /not in the checkpoint provenance/);
  assert.throws(() => evaluateRuntime30NeuralVocabularyCoverage(checkpoint, [
    { sourceId: "source-en", languageTag: "fr", text: "bonjour" },
  ]), /language is not represented/);
});


test("uses reproducible seeded epoch shuffling without changing sequence boundaries",()=>{
  const first=trainRuntime30NeuralModel(docs,options);
  const repeated=trainRuntime30NeuralModel(docs,options);
  const otherSeed=trainRuntime30NeuralModel(docs,{...options,seed:options.seed+1});
  assert.deepEqual(first,repeated,"same seed must reproduce initialization and epoch shuffles");
  assert.notDeepEqual(first.embeddings,otherSeed.embeddings,
    "a different seed must produce a different seeded training trajectory");
  assert.equal(first.training.examples,otherSeed.training.examples);
  assert.ok(first.training.lossByEpoch.every(Number.isFinite));
});
