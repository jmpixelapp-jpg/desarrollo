import test from "node:test";
import assert from "node:assert/strict";
import {segmentMultilingualSentenceUnits} from "../dist/multilingual-sentence-units.js";
const langs=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const snap=(language,text,overrides={})=>({projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt",...overrides});
test("accepts and reports all 30 configured language codes",()=>{for(const language of langs){const r=segmentMultilingualSentenceUnits(snap(language,"Una prueba."));assert.equal(r.language,language);assert.equal(r.units.length,1);}});
test("segments terminal punctuation while retaining exact source offsets",()=>{const text="Uno. Dos?";const r=segmentMultilingualSentenceUnits(snap("es",text));assert.deepEqual(r.units.map(x=>x.evidence.excerpt),["Uno","Dos"]);assert.equal(text.slice(r.units[0].boundaryAfter.start,r.units[0].boundaryAfter.end),".");});
test("preserves grouped terminal punctuation and closing quotes",()=>{const text="¿Qué?!» Siguiente.";const r=segmentMultilingualSentenceUnits(snap("es",text));assert.equal(r.units[0].evidence.excerpt,"¿Qué");assert.equal(text.slice(r.units[0].boundaryAfter.start,r.units[0].boundaryAfter.end),"?!»");});
test("does not split decimal numbers",()=>{const r=segmentMultilingualSentenceUnits(snap("en","El valor es 3.14 exacto."));assert.equal(r.units.length,1);assert.equal(r.units[0].evidence.excerpt,"El valor es 3.14 exacto");});
test("treats CRLF as one line boundary",()=>{const text="Primero\r\nSegundo";const r=segmentMultilingualSentenceUnits(snap("es",text));assert.equal(r.units.length,2);assert.equal(text.slice(r.units[0].boundaryAfter.start,r.units[0].boundaryAfter.end),"\r\n");});
test("uses UTF-16 offsets with supplementary characters",()=>{const text="😀Hola. Fin.";const r=segmentMultilingualSentenceUnits(snap("es",text));assert.equal(r.units[1].evidence.start,8);assert.equal(text.slice(r.units[1].evidence.start,r.units[1].evidence.end),"Fin");});
test("returns no units for empty or whitespace-only documents",()=>{assert.equal(segmentMultilingualSentenceUnits(snap("es","")).units.length,0);assert.equal(segmentMultilingualSentenceUnits(snap("es"," \n ")).units.length,0);});
test("labels outputs as orthographic units, never propositions",()=>{const r=segmentMultilingualSentenceUnits(snap("en","A sentence."));assert.equal(r.units[0].status,"orthographic-unit-not-proposition");});
test("preserves unpunctuated final text",()=>{const r=segmentMultilingualSentenceUnits(snap("pt","Texto sem ponto"));assert.equal(r.units[0].boundaryKind,"document-end");assert.equal(r.units[0].evidence.excerpt,"Texto sem ponto");});
test("rejects unsupported language and oversized text",()=>{assert.throws(()=>segmentMultilingualSentenceUnits(snap("und","Text")));assert.throws(()=>segmentMultilingualSentenceUnits(snap("es","x".repeat(2_000_001))),/límite/u);});

test("recognizes native terminal punctuation across CJK, Arabic and Indic scripts",()=>{
 const cases=[
  ["zh","第一句。第二句！",["第一句","第二句"]],
  ["ja","第一文。第二文？",["第一文","第二文"]],
  ["ar","الجملة الأولى؟الجملة الثانية۔",["الجملة الأولى","الجملة الثانية"]],
  ["ur","پہلا جملہ؟دوسرا جملہ۔",["پہلا جملہ","دوسرا جملہ"]],
  ["hi","पहला वाक्य।दूसरा वाक्य॥",["पहला वाक्य","दूसरा वाक्य"]],
  ["bn","প্রথম বাক্য।দ্বিতীয় বাক্য।",["প্রথম বাক্য","দ্বিতীয় বাক্য"]]
 ];
 for(const [language,text,expected] of cases){
  const report=segmentMultilingualSentenceUnits(snap(language,text));
  assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),expected,language+" native punctuation");
  for(const unit of report.units){
   assert.equal(text.slice(unit.evidence.start,unit.evidence.end),unit.evidence.excerpt);
   assert.ok(unit.boundaryAfter);
   assert.equal(text.slice(unit.boundaryAfter.start,unit.boundaryAfter.end),unit.boundaryAfter.excerpt);
  }
 }
});
test("keeps CJK closing quotation marks attached to the terminal boundary",()=>{
 const text="彼は「行く。」と言った。次です。";
 const report=segmentMultilingualSentenceUnits(snap("ja",text));
 assert.equal(report.units.length,2);
 assert.equal(report.units[0].evidence.excerpt,"彼は「行く。」と言った");
 assert.equal(text.slice(report.units[0].boundaryAfter.start,report.units[0].boundaryAfter.end),"。");
});


test("keeps German low-opening quotation marks paired across a terminal boundary",()=>{
 const text="Er sagte: „Hallo“. Danach.";
 const report=segmentMultilingualSentenceUnits(snap("de",text));
 assert.equal(report.units.length,2);
 assert.equal(report.units[0].evidence.excerpt,"Er sagte: „Hallo“");
 assert.equal(report.units[1].evidence.excerpt,"Danach");
});

test("recognizes CJK angle quotation pairs without splitting quoted punctuation",()=>{
 const text="她说：《明天见。》然后离开。";
 const report=segmentMultilingualSentenceUnits(snap("zh",text));
 assert.equal(report.units.length,1);
 assert.equal(report.units[0].evidence.excerpt,text.slice(0,-1));
});

test("keeps terminal punctuation inside straight symmetric double quotes",()=>{
 const text='He said "Wait. Stay." Then left.';
 const report=segmentMultilingualSentenceUnits(snap("en",text));
 assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),['He said "Wait. Stay." Then left']);
 assert.equal(text.slice(report.units[0].evidence.start,report.units[0].evidence.end),report.units[0].evidence.excerpt);
});

test("does not split at punctuation before a straight quote closes",()=>{
 const text='"First. Still quoted.". Next.';
 const report=segmentMultilingualSentenceUnits(snap("en",text));
 assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),['"First. Still quoted."','Next']);
});

test("does not split line breaks inside straight symmetric double quotes",()=>{
 const text='He said "Wait.\nStay." Then left.';
 const report=segmentMultilingualSentenceUnits(snap("en",text));
 assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),['He said "Wait.\nStay." Then left']);
});

test("does not open a symmetric quote when the quote mark is escaped",()=>{
 const text=String.raw`He wrote \"Wait. Still text.`;
 const report=segmentMultilingualSentenceUnits(snap("en",text));
 assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),[String.raw`He wrote \"Wait`,"Still text"]);
});
