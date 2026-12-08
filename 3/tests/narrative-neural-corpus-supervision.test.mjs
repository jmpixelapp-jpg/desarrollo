import test from "node:test";
import assert from "node:assert/strict";
import { annotateArea2OriginalWriting, hasNarrativeWeakSignal, rebalanceArea2OriginalWritingSplits } from "../dist/narrative-neural-corpus-supervision.js";
const valid = {
  documentId: "A2-DATA77-en-NOTICE-001", sourceId: "A2-DATA77-en-SOURCE-NOTICE-001",
  baseLanguage: "en", variantTag: "en", partition: "development", genre: "original-public-notice",
  text: "Yesterday, Mara remembered the promise, opened the archive because the report had arrived. She explained the delay.",
  authorshipClass: "assistant-generated-original-project-writing", origin: "project-created",
  humanAuthored: false, thirdPartyContentUsed: false, goldStatus: "not-gold"
};
test("creates all eight weakly supervised tasks from verified project-original writing", () => {
  const examples = annotateArea2OriginalWriting(valid);
  assert.equal(examples.length, 8);
  assert.deepEqual(examples.map(x => x.task), ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"]);
  assert.ok(examples.every(x => x.provenance.origin === "project-original" && x.provenance.split === "train"));
  assert.equal(examples.find(x => x.task === "memory").label, "signal-present");
  assert.equal(examples.find(x => x.task === "temporal").label, "signal-present");
  assert.equal(examples.find(x => x.task === "causal").label, "signal-present");
  assert.equal(examples.find(x => x.task === "reference").label, "signal-present");
});
test("keeps source test partition out of training", () => {
  const examples = annotateArea2OriginalWriting({ ...valid, partition: "test" });
  assert.ok(examples.every(x => x.provenance.split === "test" && x.provenance.purpose === "evaluation"));
});
test("routes validation to calibration and rejects unknown partitions",()=>{
  const examples=annotateArea2OriginalWriting({...valid,partition:"validation"});
  assert.ok(examples.every(x=>x.provenance.split==="calibration"&&x.provenance.purpose==="calibration"));
  assert.throws(()=>annotateArea2OriginalWriting({...valid,partition:"unknown"}),/Solo se admite/u);
});
test("rejects non-project, human-mislabeled, or third-party source material", () => {
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, thirdPartyContentUsed: true }), /Solo se admite/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, humanAuthored: true }), /Solo se admite/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, origin: "external-corpus" }), /Solo se admite/u);
});

test("does not leak genre metadata into character or dialogue weak labels", () => {
  const plain = "The lantern stood beside the empty road. No one entered the garden.";
  assert.equal(hasNarrativeWeakSignal("character", plain, "original-dialogue"), false);
  assert.equal(hasNarrativeWeakSignal("dialogue", plain, "original-dialogue"), false);
  const exchange = "—Did you leave the lantern on? asked Mara.\\n—No. I put it out before sunset.";
  assert.equal(hasNarrativeWeakSignal("dialogue", exchange, "original-short-prose"), true);
  assert.equal(hasNarrativeWeakSignal("character", exchange, "original-short-prose"), true);
  const cjkExchange = "「你听见楼上有脚步声了吗？」林问。\\n「听见了。」阿青回答。";
  assert.equal(hasNarrativeWeakSignal("dialogue", cjkExchange), true);
  assert.equal(hasNarrativeWeakSignal("character", cjkExchange), true);
});

test("recognizes non-Latin narrative cues without ASCII word-boundary failures", () => {
  assert.equal(hasNarrativeWeakSignal("reference", "她把钥匙交给他。"), true);
  assert.equal(hasNarrativeWeakSignal("memory", "他记得那封信。"), true);
  assert.equal(hasNarrativeWeakSignal("event", "她打开门，发现一封信。"), true);
  assert.equal(hasNarrativeWeakSignal("temporal", "昨天她回来了。"), true);
  assert.equal(hasNarrativeWeakSignal("causal", "因为下雨，所以他们留下。"), true);
  assert.equal(hasNarrativeWeakSignal("coherence", "然而，他没有离开。"), true);
  assert.equal(hasNarrativeWeakSignal("reference", "هو عاد إلى البيت."), true);
  assert.equal(hasNarrativeWeakSignal("memory", "هو تذكر الرسالة."), true);
});


test("recognizes memory, causal and coherence cues in the exact Wikisource training languages", () => {
  for (const text of ["Он згадав листа.", "Ona si vzpomněla na dopis.", "उसे पुरानी बात याद आई।", "সে চিঠির কথা মনে করল।", "அவருக்கு அந்த நினைவு வந்தது.", "Θυμήθηκε το γράμμα.", "Anh ấy nhớ lại lời hứa."]) {
    assert.equal(hasNarrativeWeakSignal("memory", text), true, text);
  }
  for (const text of ["Protože pršelo, zůstali doma.", "Оскільки почався дощ, вони залишилися.", "যেহেতু বৃষ্টি হচ্ছিল, তারা রইল।", "बारिश हुई, इसलिए वे रुके।", "மழை பெய்ததால் அவர்கள் தங்கினர்.", "Επειδή έβρεχε, έμειναν.", "Vì trời mưa nên họ ở lại."]) {
    assert.equal(hasNarrativeWeakSignal("causal", text), true, text);
  }
  for (const text of ["Nicméně pokračovali.", "Однак вони продовжили.", "তবে তারা এগিয়ে গেল।", "हालाँकि वे आगे बढ़े।", "இருப்பினும் அவர்கள் தொடர்ந்தனர்.", "Ωστόσο συνέχισαν.", "Tuy nhiên, họ vẫn tiếp tục."]) {
    assert.equal(hasNarrativeWeakSignal("coherence", text), true, text);
  }
});

test("rebalances development and validation per exact variant while preserving test holdout", () => {
  const base = Array.from({length:15},(_,i)=>({
    documentId:"base-"+i,sourceId:"base-source-"+i,baseLanguage:"en",variantTag:"en",partition:"development"
  }));
  const baseValidation = Array.from({length:2},(_,i)=>({
    documentId:"base-val-"+i,sourceId:"base-val-source-"+i,baseLanguage:"en",variantTag:"en",partition:"validation"
  }));
  const regionalValidation = Array.from({length:2},(_,i)=>({
    documentId:"regional-val-"+i,sourceId:"regional-val-source-"+i,baseLanguage:"es",variantTag:"es-MX",partition:"validation"
  }));
  const regionalTest = Array.from({length:18},(_,i)=>({
    documentId:"regional-test-"+i,sourceId:"regional-test-source-"+i,baseLanguage:"es",variantTag:"es-MX",partition:"test"
  }));
  const docs=[...base,...baseValidation,...regionalValidation,...regionalTest];
  const first=rebalanceArea2OriginalWritingSplits(docs);
  const second=rebalanceArea2OriginalWritingSplits(docs);
  assert.deepEqual(first,second);
  const count=(variant,partition)=>first.filter(x=>x.variantTag===variant&&x.partition===partition).length;
  assert.equal(count("en","development"),13);
  assert.equal(count("en","validation"),4);
  assert.equal(count("es-MX","development"),1);
  assert.equal(count("es-MX","validation"),1);
  assert.equal(count("es-MX","test"),18);
  assert.equal(first.length,docs.length);
  assert.equal(new Set(first.map(x=>x.documentId)).size,first.length);
  assert.equal(new Set(first.map(x=>x.sourceId)).size,first.length);
  assert.throws(()=>rebalanceArea2OriginalWritingSplits([...docs,{...docs[0],documentId:"duplicate-doc",sourceId:docs[0].sourceId}]),/IDs de documento y source deben ser únicos/u);
});


test("expands positive memory, causal and coherence cues across major language families", () => {
  assert.equal(hasNarrativeWeakSignal("memory", "She recollected the promise and thought back to that winter."), true);
  assert.equal(hasNarrativeWeakSignal("memory", "Ela se lembrou da promessa e nunca esqueceu aquela noite."), true);
  assert.equal(hasNarrativeWeakSignal("memory", "Él evocó el recuerdo de su infancia."), true);
  assert.equal(hasNarrativeWeakSignal("memory", "Она вспомнила письмо и свои воспоминания."), true);
  assert.equal(hasNarrativeWeakSignal("causal", "The storm caused the bridge to collapse, resulting in a delay."), true);
  assert.equal(hasNarrativeWeakSignal("causal", "Como consequência, a viagem foi cancelada."), true);
  assert.equal(hasNarrativeWeakSignal("causal", "Por esta razón, decidió regresar."), true);
  assert.equal(hasNarrativeWeakSignal("causal", "В результате они изменили план."), true);
  assert.equal(hasNarrativeWeakSignal("coherence", "Nevertheless, they continued; afterwards, the road became quiet."), true);
  assert.equal(hasNarrativeWeakSignal("coherence", "Aun así, siguieron adelante; más tarde regresaron."), true);
  assert.equal(hasNarrativeWeakSignal("coherence", "No obstante, continuaron; posteriormente volvieron."), true);
  assert.equal(hasNarrativeWeakSignal("coherence", "Тем не менее, они продолжили; впоследствии вернулись."), true);
});


test("moves rare positive works into calibration to reach five examples while preserving training locale support and the immutable test split", () => {
  const development = Array.from({length:40}, (_, index) => ({
    documentId: "rare-positive-" + index,
    sourceId: "rare-positive-source-" + index,
    baseLanguage: "en",
    variantTag: "en",
    partition: "development",
    text: index < 8
      ? "Yesterday Mara remembered the promise because the storm changed everything."
      : "The quiet garden stood beside the old road."
  }));
  const evaluation = Array.from({length:4}, (_, index) => ({
    documentId: "fixed-test-" + index,
    sourceId: "fixed-test-source-" + index,
    baseLanguage: "en",
    variantTag: "en",
    partition: "test",
    text: "The quiet garden stood beside the old road."
  }));
  const first = rebalanceArea2OriginalWritingSplits([...development, ...evaluation]);
  const second = rebalanceArea2OriginalWritingSplits([...development, ...evaluation]);
  assert.deepEqual(first, second);
  const calibration = first.filter(document => document.partition === "validation");
  const training = first.filter(document => document.partition === "development");
  const test = first.filter(document => document.partition === "test");
  assert.equal(calibration.filter(document => hasNarrativeWeakSignal("memory", document.text)).length, 5);
  assert.equal(calibration.filter(document => hasNarrativeWeakSignal("causal", document.text)).length, 5);
  assert.ok(training.some(document => hasNarrativeWeakSignal("memory", document.text)));
  assert.ok(training.some(document => hasNarrativeWeakSignal("causal", document.text)));
  assert.equal(test.length, evaluation.length);
  assert.deepEqual(test.map(document => document.documentId), evaluation.map(document => document.documentId));
});
