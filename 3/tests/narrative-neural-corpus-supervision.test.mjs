import test from "node:test";
import assert from "node:assert/strict";
import { annotateArea2OriginalWriting, hasNarrativeWeakSignal, rebalanceArea2OriginalWritingSplits, summarizeNarrativeWeakLabelSupportBySplit } from "../dist/narrative-neural-corpus-supervision.js";
const valid = {
  documentId: "A2-DATA77-en-NOTICE-001", sourceId: "A2-DATA77-en-SOURCE-NOTICE-001",
  baseLanguage: "en", variantTag: "en", partition: "development", genre: "original-public-notice",
  text: "Yesterday, Mara remembered the promise, opened the archive because the report had arrived. She explained the delay.",
  authorshipClass: "assistant-generated-original-project-writing", origin: "project-created",
  humanAuthored: false, thirdPartyContentUsed: false, goldStatus: "not-gold"
};
test("recognizes explicit reason and purpose clauses in original DATA-77 narratives", () => {
  const examples = [
    "El acceso norte permanecerá cerrado por una revisión del mecanismo de la puerta.",
    "L’entrée nord sera fermée pour le contrôle du mécanisme de la porte.",
    "扉の点検のため、北側入口は通行できません。",
    "A entrada norte estará fechada para verificação do mecanismo da porta.",
    "L’ingresso nord resterà chiuso per il controllo del meccanismo della porta.",
    "سيُغلق المدخل الشمالي لإجراء فحص لآلية الباب.",
    "Afastei as caixas do chão para evitar novos danos.",
    "Deixei a anotação no livro de turno para evitar que alguém misture as peças."
  ];
  for (const text of examples) {
    assert.equal(hasNarrativeWeakSignal("causal", text), true, text);
  }
  assert.equal(hasNarrativeWeakSignal("causal", "La revisión del mecanismo está programada para el lunes."), false);
});

test("recognizes explicit causative predicates in additional DATA-77 language families", () => {
  const examples = [
    "La pluie a causé des dégâts importants.",
    "Der Sturm verursachte schwere Schäden.",
    "La tempesta causò gravi danni.",
    "Пожар вызвал серьёзные повреждения.",
    "Пожежа спричинила значні руйнування.",
    "أدى الحريق إلى أضرار كبيرة.",
    "Trận bão gây ra thiệt hại lớn.",
    "Badai menyebabkan kerusakan besar.",
    "Fırtına büyük hasara yol açtı.",
    "Η καταιγίδα προκάλεσε μεγάλες ζημιές.",
    "הסערה גרמה לנזק כבד.",
    "बारिश की वजह से बाढ़ आई।"
  ];
  for (const text of examples) {
    assert.equal(hasNarrativeWeakSignal("causal", text), true, text);
  }
});

test("recognizes explicit causative verbs as weak causal evidence across English, Spanish and Portuguese", () => {
  const examples = [
    "The storm caused the bridge to collapse.",
    "Repeated delays triggered the investigation.",
    "La tormenta provocó el derrumbe del puente.",
    "El fallo causó una interrupción prolongada.",
    "A falha causou uma interrupção prolongada.",
    "A chuva provocou o cancelamento da viagem."
  ];
  for (const text of examples) {
    assert.equal(hasNarrativeWeakSignal("causal", text), true, text);
  }
  assert.equal(hasNarrativeWeakSignal("causal", "The cause of the delay remained unknown."), false);
});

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
test("splits multi-paragraph original narratives into ordered recurrent spans without document leakage",()=>{
  const document={...valid,text:"Mara entered the archive and remembered the brass key.\n\nThe next morning, she opened the locked cabinet because the note explained the delay.\n\nHowever, she returned the key before sunset."};
  const examples=annotateArea2OriginalWriting(document);
  assert.equal(examples.length,24);
  const memory=examples.filter(example=>example.task==="memory");
  assert.deepEqual(memory.map(example=>example.continuity.sequenceIndex),[0,1,2]);
  assert.ok(memory[0].continuity.sequenceOffset<memory[1].continuity.sequenceOffset);
  assert.ok(memory[1].continuity.sequenceOffset<memory[2].continuity.sequenceOffset);
  assert.ok(examples.every(example=>example.provenance.workId===document.documentId));
  assert.ok(examples.every(example=>example.provenance.split==="train"));
});
test("preserves ordered speaker turns as recurrent dialogue spans",()=>{
  const document={...valid,genre:"original-dialogue",text:"Mara: Did you find the brass key?\nLuis: I left it beside the archive.\nMara: I remember the promise.\nLuis: Then we should return it before sunset."};
  const examples=annotateArea2OriginalWriting(document);
  assert.equal(examples.length,32);
  const dialogue=examples.filter(example=>example.task==="dialogue");
  assert.deepEqual(dialogue.map(example=>example.continuity.sequenceIndex),[0,1,2,3]);
  assert.ok(dialogue[0].continuity.sequenceOffset<dialogue[1].continuity.sequenceOffset);
  assert.ok(dialogue[1].continuity.sequenceOffset<dialogue[2].continuity.sequenceOffset);
  assert.ok(dialogue[2].continuity.sequenceOffset<dialogue[3].continuity.sequenceOffset);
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
  const exchange = "—Did you leave the lantern on? asked Mara.\n—No. I put it out before sunset.";
  assert.equal(hasNarrativeWeakSignal("dialogue", exchange, "original-short-prose"), true);
  assert.equal(hasNarrativeWeakSignal("character", exchange, "original-short-prose"), true);
  const cjkExchange = "「你听见楼上有脚步声了吗？」林问。\n「听见了。」阿青回答。";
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

test("recognizes memory and causal cues in Turkish, Indonesian, Persian, Hebrew and Thai", () => {
  for (const text of [
    "Onu hatırladı ve o günü asla unutmadı.",
    "Dia teringat janji itu dan tidak pernah lupa.",
    "او خاطره را به یاد آورد و هرگز فراموش نکرد.",
    "הוא נזכר במכתב ולא שכח אותו.",
    "เขาจำได้ถึงคำสัญญาและไม่เคยลืม."
  ]) {
    assert.equal(hasNarrativeWeakSignal("memory", text), true, text);
  }
  for (const text of [
    "Yağmur yağdı, bu yüzden evde kaldılar.",
    "Karena hujan turun, mereka tinggal di rumah.",
    "چون باران بارید، در خانه ماندند.",
    "בגלל הגשם, הם נשארו בבית.",
    "เพราะฝนตก พวกเขาจึงอยู่บ้าน."
  ]) {
    assert.equal(hasNarrativeWeakSignal("causal", text), true, text);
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


test("stratifies rare memory and causal positives into calibration without consuming the test holdout",()=>{
  const docs=Array.from({length:20},(_,i)=>({
    documentId:"strat-"+i,sourceId:"strat-source-"+i,baseLanguage:"en",variantTag:"en-US",
    partition:"development",
    text:i<7?"She remembered the promise.":i<14?"Because the bridge collapsed, they turned back.":"The road was quiet."
  }));
  docs.push({documentId:"strat-test",sourceId:"strat-test-source",baseLanguage:"en",variantTag:"en-US",
    partition:"test",text:"He remembered everything because he was there."});
  const split=rebalanceArea2OriginalWritingSplits(docs);
  const calibration=split.filter(x=>x.partition==="validation");
  const training=split.filter(x=>x.partition==="development");
  const testRows=split.filter(x=>x.partition==="test");
  assert.equal(calibration.length,4);
  assert.ok(calibration.some(x=>hasNarrativeWeakSignal("memory",x.text)));
  assert.ok(calibration.some(x=>hasNarrativeWeakSignal("causal",x.text)));
  assert.ok(training.some(x=>hasNarrativeWeakSignal("memory",x.text)));
  assert.ok(training.some(x=>hasNarrativeWeakSignal("causal",x.text)));
  assert.ok(training.filter(x=>hasNarrativeWeakSignal("memory",x.text)).length>=6);
  assert.ok(calibration.filter(x=>hasNarrativeWeakSignal("memory",x.text)).length>=1);
  assert.ok(training.filter(x=>hasNarrativeWeakSignal("causal",x.text)).length>=5);
  assert.equal(testRows.length,1);
  assert.equal(testRows[0].documentId,"strat-test");
});

test("keeps the minimum causal calibration support while retaining additional positive works in training",()=>{
  const docs=Array.from({length:100},(_,i)=>({
    documentId:"causal-support-"+i,sourceId:"causal-support-source-"+i,
    baseLanguage:"en",variantTag:"en-US",partition:"development",
    text:i<13?"Because the bridge collapsed, they turned back.":"The road was quiet."
  }));
  const split=rebalanceArea2OriginalWritingSplits(docs);
  const calibration=split.filter(x=>x.partition==="validation");
  const training=split.filter(x=>x.partition==="development");
  const countCausal=rows=>rows.filter(x=>hasNarrativeWeakSignal("causal",x.text)).length;
  assert.equal(countCausal(calibration),5);
  assert.equal(countCausal(training),8);
});

test("calibration stratification is deterministic when original text is unavailable",()=>{
  const docs=Array.from({length:12},(_,i)=>({
    documentId:"no-text-"+i,sourceId:"no-text-source-"+i,baseLanguage:"en",variantTag:"en-US",partition:"development"
  }));
  assert.deepEqual(rebalanceArea2OriginalWritingSplits(docs),rebalanceArea2OriginalWritingSplits(docs));
});


test("reserves sparse memory support across calibration and training without starving either split",()=>{
  const docs=Array.from({length:60},(_,i)=>({
    documentId:"memory-cal-"+i,sourceId:"memory-cal-source-"+i,baseLanguage:"en",variantTag:"en-US",
    partition:"development",text:i<15?"She remembered the promise.":"The road was quiet."
  }));
  const split=rebalanceArea2OriginalWritingSplits(docs);
  const calibration=split.filter(x=>x.partition==="validation");
  const training=split.filter(x=>x.partition==="development");
  const countMemory=rows=>rows.filter(x=>hasNarrativeWeakSignal("memory",x.text)).length;
  assert.equal(calibration.length,12);
  // Multi-task stratification may select an overlapping document for another
  // label after the memory target is met; require the target as a floor while
  // preserving the minimum independent training support.
  assert.ok(countMemory(calibration)>=6);
  assert.ok(countMemory(training)>=5);
});


test("preserves ten calibration positives for tasks with sufficient training support",()=>{
  const docs=Array.from({length:80},(_,i)=>({
    documentId:"dense-memory-cal-"+i,sourceId:"dense-memory-cal-source-"+i,baseLanguage:"en",variantTag:"en-US",
    partition:"development",text:i<40?"She remembered the promise.":"The road was quiet."
  }));
  const split=rebalanceArea2OriginalWritingSplits(docs);
  const calibration=split.filter(x=>x.partition==="validation");
  const training=split.filter(x=>x.partition==="development");
  const countMemory=rows=>rows.filter(x=>hasNarrativeWeakSignal("memory",x.text)).length;
  assert.equal(countMemory(calibration),10);
  assert.equal(countMemory(training),30);
});
test("calibrates available sparse memory positives without consuming the five training examples",()=>{
  const docs=Array.from({length:60},(_,i)=>({
    documentId:"sparse-memory-cal-"+i,sourceId:"sparse-memory-cal-source-"+i,baseLanguage:"en",variantTag:"en-US",
    partition:"development",text:i<8?"She remembered the promise.":"The road was quiet."
  }));
  const split=rebalanceArea2OriginalWritingSplits(docs);
  const calibration=split.filter(x=>x.partition==="validation");
  const training=split.filter(x=>x.partition==="development");
  const countMemory=rows=>rows.filter(x=>hasNarrativeWeakSignal("memory",x.text)).length;
  assert.equal(countMemory(calibration),3);
  assert.equal(countMemory(training),5);
});


test("balances calibration by paragraph-level positives rather than document-level any-match",()=>{
  const docs=Array.from({length:20},(_,i)=>({
    documentId:"para-"+i,sourceId:"para-source-"+i,baseLanguage:"en",variantTag:"en",
    partition:"development",
    text:i===0
      ? Array.from({length:5},()=> "She remembered the promise.").join("\n\n")
      : i<7 ? "She remembered the promise." : "The road was quiet."
  }));
  const split=rebalanceArea2OriginalWritingSplits(docs);
  const calibration=split.filter(x=>x.partition==="validation");
  const training=split.filter(x=>x.partition==="development");
  const positiveParagraphs=rows=>rows.reduce((sum,row)=>
    sum+row.text.split(/\r?\n\s*\r?\n/u).filter(paragraph=>
      hasNarrativeWeakSignal("memory",paragraph.trim())).length,0);
  assert.equal(calibration.length,4);
  const calibrationPrevalence=positiveParagraphs(calibration)/
    calibration.reduce((sum,row)=>sum+row.text.split(/\r?\n\s*\r?\n/u).filter(Boolean).length,0);
  const poolPrevalence=docs.reduce((sum,row)=>sum+
    row.text.split(/\r?\n\s*\r?\n/u).filter(paragraph=>
      hasNarrativeWeakSignal("memory",paragraph.trim())).length,0)/
    docs.reduce((sum,row)=>sum+row.text.split(/\r?\n\s*\r?\n/u).filter(Boolean).length,0);
  assert.ok(Math.abs(calibrationPrevalence-poolPrevalence)<0.2,
    "one multi-paragraph work must not overwhelm calibration prevalence");
  assert.ok(training.filter(row=>hasNarrativeWeakSignal("memory",row.text)).length>=5,
    "at least five independent positive works must remain in training");
});
test("reports per-task label support and split drift without exposing text or selecting on test",()=>{
  const rows=[
    {task:"memory",label:"signal-present",provenance:{split:"train"}},
    {task:"memory",label:"signal-absent",provenance:{split:"train"}},
    {task:"memory",label:"signal-present",provenance:{split:"calibration"}},
    {task:"memory",label:"signal-present",provenance:{split:"test"}},
    {task:"memory",label:"signal-present",provenance:{split:"test"}},
    {task:"causal",label:"signal-absent",provenance:{split:"train"}}
  ];
  const report=summarizeNarrativeWeakLabelSupportBySplit(rows);
  const memory=report.byTask.memory;
  assert.deepEqual(memory.train,{examples:2,positive:1,negative:1,positivePrevalence:0.5});
  assert.deepEqual(memory.calibration,{examples:1,positive:1,negative:0,positivePrevalence:1});
  assert.deepEqual(memory.test,{examples:2,positive:2,negative:0,positivePrevalence:1});
  assert.equal(memory.calibrationToTrainPositivePrevalenceRatio,2);
  assert.equal(memory.testToTrainPositivePrevalenceRatio,2);
  assert.match(report.selectionUsage,/diagnostic-only/u);
  assert.equal(JSON.stringify(report).includes("remembered"),false);
  assert.equal(report.byTask.causal.train.positive,0);
  assert.throws(()=>summarizeNarrativeWeakLabelSupportBySplit([
    {task:"memory",label:"unknown",provenance:{split:"train"}}
  ]),/Etiqueta débil inválida/u);
});


test("recognizes weak narrative cues across additional DATA-77 writing systems", () => {
  for (const text of ["তিনি বললেন, সে গতকাল দরজা খুলল।", "Εκείνη είπε ότι χθες άνοιξε την πόρτα.", "Hôm qua cô ấy nói rằng họ đã mở cửa.", "Dün o dedi ki kapıyı açtı.", "Kemarin dia berkata bahwa mereka membuka pintu.", "Včera řekl, že otevřel dveře.", "Вчора він сказав, що відкрив двері.", "او دیروز گفت که در را باز کرد.", "הוא אמר שאתמול פתח את הדלת.", "เมื่อวานเขาพูดว่าเปิดประตูแล้ว."]) {
    assert.equal(hasNarrativeWeakSignal("character", text), true, text);
    assert.equal(hasNarrativeWeakSignal("event", text), true, text);
    assert.equal(hasNarrativeWeakSignal("temporal", text), true, text);
  }
  for (const text of ["তবে সে ফিরে এল।", "Ωστόσο εκείνος επέστρεψε.", "Tuy nhiên, anh ấy đã quay lại.", "Ancak o geri döndü.", "Namun dia kembali.", "עם זאת הוא חזר.", "อย่างไรก็ตามเขากลับมาแล้ว."]) {
    assert.equal(hasNarrativeWeakSignal("coherence", text), true, text);
    assert.equal(hasNarrativeWeakSignal("reference", text), true, text);
  }
});


test("keeps reference cues token-bounded and avoids Latin substring collisions", () => {
  assert.equal(hasNarrativeWeakSignal("reference", "The wooden door opened beside the road."), false);
  assert.equal(hasNarrativeWeakSignal("reference", "Dün o dedi ki kapıyı açtı."), true);
  assert.equal(hasNarrativeWeakSignal("reference", "Ele voltou para casa."), true);
  assert.equal(hasNarrativeWeakSignal("reference", "Kemarin dia kembali ke rumah."), true);
});


test("recognizes high-precision memory morphology in Dutch, Polish, Swedish, Danish, Norwegian and Romanian", () => {
  const positives = [
    "Zij herinnerde zich de belofte.",
    "Hij vergat de afspraak nooit.",
    "On pamiętał obietnicę i wspominał tamten wieczór.",
    "Hon mindes löftet.",
    "Hon glömde aldrig löftet.",
    "Hun huskede løftet.",
    "Hun glemte aldrig løftet.",
    "Hun husket løftet og minnes fortsatt den kvelden.",
    "Ea și-a amintit promisiunea și nu a uitat-o."
  ];
  for (const text of positives) {
    assert.equal(hasNarrativeWeakSignal("memory", text), true, text);
  }
  const negatives = [
    "De deur stond open en de straat was stil.",
    "Droga była pusta, a dom pozostawał zamknięty.",
    "Huset låg vid vägen och lampan lyste.",
    "Huset lå ved veien og døren var åpen.",
    "Casa era lângă drum, iar fereastra era deschisă."
  ];
  for (const text of negatives) {
    assert.equal(hasNarrativeWeakSignal("memory", text), false, text);
  }
});


test("uses newly covered memory morphology during development/calibration stratification and preserves test", () => {
  const development = Array.from({ length: 20 }, (_, index) => ({
    documentId: "sv-memory-" + index,
    sourceId: "sv-memory-source-" + index,
    baseLanguage: "sv",
    variantTag: "sv",
    partition: "development",
    text: index < 10 ? "Hon mindes löftet från den gamla resan." : "Huset låg vid vägen och lampan lyste."
  }));
  const holdout = {
    documentId: "sv-memory-test",
    sourceId: "sv-memory-test-source",
    baseLanguage: "sv",
    variantTag: "sv",
    partition: "test",
    text: "Hon mindes löftet från den gamla resan."
  };
  const split = rebalanceArea2OriginalWritingSplits([...development, holdout]);
  const training = split.filter(document => document.partition === "development");
  const calibration = split.filter(document => document.partition === "validation");
  const testRows = split.filter(document => document.partition === "test");
  assert.equal(calibration.length, 4);
  assert.ok(calibration.some(document => hasNarrativeWeakSignal("memory", document.text)));
  assert.ok(calibration.filter(document => hasNarrativeWeakSignal("memory", document.text)).length <= 1);
  assert.ok(training.filter(document => hasNarrativeWeakSignal("memory", document.text)).length >= 5);
  assert.deepEqual(testRows, [holdout]);
});
