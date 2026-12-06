import test from "node:test";
import assert from "node:assert/strict";
import {
  RUNTIME30_SPECIALIST_TRAINING_LAYERS,
  trainRuntime30SpecialistCorpusProfiles
} from "../dist/index.js";

const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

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
  assert.equal(result.schema,"runtime30-specialist-corpus-pretraining/1.2.0");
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
    if(["zh","ja","th","vi"].includes(language.languageTag)) {
      assert.equal(language.tokenizationStrategy,
        typeof Intl.Segmenter === "function"
          ? "icu-word-segmentation"
          : ["zh","ja","th"].includes(language.languageTag)
            ? "unicode-codepoint-fallback"
            : "unicode-letter-number-runs");
    } else {
      assert.equal(language.tokenizationStrategy,"unicode-letter-number-runs");
    }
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

test("specialist pretraining rejects empty or malformed input",()=>{
  assert.throws(()=>trainRuntime30SpecialistCorpusProfiles([]),/non-empty approved training documents/u);
  assert.throws(()=>trainRuntime30SpecialistCorpusProfiles([{sourceId:"x",languageTag:"en",text:" "}]),/metadata and text are required/u);
});
