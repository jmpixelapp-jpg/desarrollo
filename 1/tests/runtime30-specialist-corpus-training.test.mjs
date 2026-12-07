import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  RUNTIME30_SPECIALIST_TRAINING_LAYERS,
  trainRuntime30SpecialistCorpusProfiles
} from "../dist/index.js";

const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

test("retains cross-document specialist evidence ahead of highly repetitive single-document patterns",()=>{
  const repeated=Array.from({length:420},(_,index)=>"token"+index).join(" ");
  const documents=[
    {sourceId:"long-repetitive-source",languageTag:"en",text:repeated+" repeated repeated repeated repeated repeated"},
    {sourceId:"independent-source-a",languageTag:"en",text:"cross context appears here."},
    {sourceId:"independent-source-b",languageTag:"en",text:"cross context appears there."},
  ];
  const result=trainRuntime30SpecialistCorpusProfiles(documents);
  const syntax=result.languages.find(language=>language.languageTag==="en")?.layers.syntax;
  assert.ok(syntax);
  assert.ok(syntax.distinctFeatureCount>256,"fixture must exceed the retained feature budget");
  const crossContextHash=createHash("sha256").update("adjacent:cross>context").digest("hex");
  assert.ok(syntax.features.some(feature=>feature.keyHash===crossContextHash),
    "a pattern supported by two independent documents must survive the compact profile");
  assert.ok(syntax.features.every((feature,index,array)=>
    index===0 || array[index-1].documentSupport>=feature.documentSupport),
  "retained evidence must be ordered by independent document support first");
});

test("all nine specialist objectives receive language-specific corpus signals in one pass",()=>{
  const documents=languages.map((languageTag,index)=>({
    sourceId:"approved-source-"+languageTag,
    languageTag,
    text:["zh","ja","th"].includes(languageTag)
      ? "语言结构和语境关系。语言表达意义，语境影响解释！"
      : "The writer observes language, context, meaning and relations. Words change form and meaning in context!"
  }));
  const result=trainRuntime30SpecialistCorpusProfiles(documents);
  assert.equal(result.languagesTrained,30);
  assert.equal(result.documentsTrained,30);
  assert.deepEqual(result.layersTrained,RUNTIME30_SPECIALIST_TRAINING_LAYERS);
  assert.equal(result.schema,"runtime30-specialist-corpus-pretraining/1.3.0");
  assert.equal(result.trainingMode,"self-supervised-distributional-pretraining");
  assert.equal(result.privacy.rawTextStored,false);
  assert.equal(result.privacy.literalFeaturesStored,false);
  assert.ok(result.limitations.some(item=>/not anonymization.*dictionary-guessed/iu.test(item)),
    "SHA-256 feature keys must not be represented as anonymization");
  assert.equal(result.languages.length,30);
  for(const language of result.languages){
    assert.equal(Object.keys(language.layers).length,9);
    if(["zh","ja","th"].includes(language.languageTag)) {
      assert.ok(language.sentenceCount>=2,"CJK/Thai sentence boundaries must not depend on spaces");
    }
    assert.equal(language.tokenizationStrategy,
      ["zh","ja","th"].includes(language.languageTag)
        ? "project-deterministic-codepoint-fallback"
        : "project-deterministic-letter-number-runs",
      language.languageTag + ": tokenizer strategy must reflect actual locale-aware segmentation availability");
    assert.ok(language.tokenCount>0);
    for(const layer of Object.values(language.layers)){
      assert.ok(layer.observations>0);
      assert.ok(layer.distinctFeatureCount>0);
      assert.ok(layer.retainedFeatureCount>0);
      assert.ok(layer.features.every(feature=>/^[a-f0-9]{64}$/u.test(feature.keyHash)));
      assert.equal(new Set(layer.features.map(feature=>feature.keyHash)).size,layer.retainedFeatureCount,
        "distinct retained features must keep distinct SHA-256 identifiers");
    }
  }
});

test("specialist pretraining uses deterministic project-owned tokenization instead of host ICU",()=>{
  const samples=[
    ["ar","هذا اختبار لغوي باللغة العربية.","project-deterministic-letter-number-runs"],
    ["hi","यह हिंदी भाषा का परीक्षण है।","project-deterministic-letter-number-runs"],
    ["bn","এটি বাংলা ভাষার একটি পরীক্ষা।","project-deterministic-letter-number-runs"],
    ["ur","یہ اردو زبان کا ایک امتحان ہے۔","project-deterministic-letter-number-runs"],
    ["ta","இது தமிழ் மொழி சோதனை.","project-deterministic-letter-number-runs"],
    ["ru","Это проверка русского языка.","project-deterministic-letter-number-runs"],
    ["zh","语言结构和上下文。","project-deterministic-codepoint-fallback"],
    ["ja","これは日本語の文章です。","project-deterministic-codepoint-fallback"],
    ["th","นี่คือข้อความภาษาไทย","project-deterministic-codepoint-fallback"]
  ];
  for(const [languageTag,text,strategy] of samples){
    const result=trainRuntime30SpecialistCorpusProfiles([{sourceId:"deterministic-"+languageTag,languageTag,text}]);
    assert.equal(result.languages[0].tokenizationStrategy,strategy,languageTag);
    assert.ok(result.languages[0].tokenCount>1,languageTag+": deterministic training units must be produced");
  }
});

test("specialist pretraining rejects duplicate source/language documents",()=>{
  const duplicate=[
    {sourceId:"same-approved-source",languageTag:"en",text:"A first sentence."},
    {sourceId:"same-approved-source",languageTag:"en",text:"A first sentence."}
  ];
  assert.throws(()=>trainRuntime30SpecialistCorpusProfiles(duplicate),/Duplicate specialist training document/u);
});

test("duplicate detection uses project-owned canonical NFC, independent of host ICU",()=>{
  const equivalent=[
    {sourceId:"canonical-source",languageTag:"es",text:"café y acción"},
    {sourceId:"canonical-source",languageTag:"es",text:"cafe\u0301 y accio\u0301n"}
  ];
  assert.throws(
    ()=>trainRuntime30SpecialistCorpusProfiles(equivalent),
    /Duplicate specialist training document/u
  );
});

test("specialist pretraining rejects empty or malformed input",()=>{
  assert.throws(()=>trainRuntime30SpecialistCorpusProfiles([]),/non-empty approved training documents/u);
  assert.throws(()=>trainRuntime30SpecialistCorpusProfiles([{sourceId:"x",languageTag:"en",text:" "}]),/metadata and text are required/u);
});

test("specialist pretraining rejects unsupported and non-canonical language tags",()=>{
  for(const languageTag of ["xx","en-ZZ"," EN "]) {
    assert.throws(
      ()=>trainRuntime30SpecialistCorpusProfiles([{sourceId:"invalid-tag",languageTag,text:"A valid-looking sentence."}]),
      /exact canonical RUNTIME-30 language tag/u
    );
  }
});

test("sentence pretraining uses locale-aware Unicode boundaries across scripts",()=>{
  const samples=[
    {languageTag:"zh",text:"你好世界。世界你好！"},
    {languageTag:"ja",text:"これは一文です。これは二文です！"},
    {languageTag:"ar",text:"هل هذا صحيح؟ نعم، بالتأكيد."},
    {languageTag:"hi",text:"यह पहला वाक्य है। यह दूसरा वाक्य है॥"},
    {languageTag:"th",text:"นี่คือประโยคแรก!นี่คือประโยคที่สอง?"}
  ];
  for(const sample of samples){
    const result=trainRuntime30SpecialistCorpusProfiles([{
      sourceId:"sentence-boundary-"+sample.languageTag,
      languageTag:sample.languageTag,
      text:sample.text
    }]);
    assert.ok(result.languages[0].sentenceCount>=2,
      sample.languageTag+": sentence count must recognize locale-specific punctuation");
    for(const layer of Object.values(result.languages[0].layers)){
      assert.ok(layer.observations>0,sample.languageTag+": every specialist layer receives sentence-level signals ("+Object.entries(result.languages[0].layers).find(([,value])=>value===layer)?.[0]+")");
    }
  }
});


test("specialist checkpoint ordering is deterministic across input and host locale order",()=>{
  const documents=[
    {sourceId:"source-z",languageTag:"zh",text:"语言关系和上下文。语境影响解释！"},
    {sourceId:"source-en",languageTag:"en",text:"Context changes meaning. Words have different forms!"},
    {sourceId:"source-en-2",languageTag:"en",text:"Meaning depends on context. Forms vary with usage!"},
    {sourceId:"source-zh-2",languageTag:"zh",text:"上下文影响意义。语言形式各不相同！"}
  ];
  const forward=trainRuntime30SpecialistCorpusProfiles(documents);
  const reverse=trainRuntime30SpecialistCorpusProfiles([...documents].reverse());
  assert.deepEqual(forward,reverse,
    "sorted language summaries and tied feature hashes must not depend on insertion order or host locale");
});
