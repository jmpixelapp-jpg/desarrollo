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


test("treats Unicode line and paragraph separators as orthographic boundaries",()=>{
 const text="Primero\u2028Segundo\u2029Tercero";
 const report=segmentMultilingualSentenceUnits(snap("es",text));
 assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),["Primero","Segundo","Tercero"]);
 assert.deepEqual(report.units.map(unit=>unit.boundaryKind),["line-break","line-break","document-end"]);
 assert.equal(text.slice(report.units[0].boundaryAfter.start,report.units[0].boundaryAfter.end),"\u2028");
 assert.equal(text.slice(report.units[1].boundaryAfter.start,report.units[1].boundaryAfter.end),"\u2029");
});


test("retains Unicode closing punctuation in the boundary evidence",()=>{
 const text="Primero.\u2e03 Segundo.";
 const report=segmentMultilingualSentenceUnits(snap("es",text));
 assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),["Primero","Segundo"]);
 assert.equal(text.slice(report.units[0].boundaryAfter.start,report.units[0].boundaryAfter.end),".\u2e03");
});


test("rejects snapshots with missing identity or invalid revision metadata",()=>{
 assert.throws(()=>segmentMultilingualSentenceUnits(snap("es","Texto",{projectId:" "})),/Snapshot documental inválido/u);
 assert.throws(()=>segmentMultilingualSentenceUnits(snap("es","Texto",{documentId:""})),/Snapshot documental inválido/u);
 assert.throws(()=>segmentMultilingualSentenceUnits(snap("es","Texto",{revision:-1})),/Snapshot documental inválido/u);
 assert.throws(()=>segmentMultilingualSentenceUnits(snap("es","Texto",{revision:1.5})),/Snapshot documental inválido/u);
});


test("recognizes Unicode Pe and Pf closing punctuation without swallowing the next unit",()=>{
 const text="Primero.\u2046 Segundo.\u2e05 Tercero.";
 const report=segmentMultilingualSentenceUnits(snap("es",text));
 assert.deepEqual(report.units.map(unit=>unit.evidence.excerpt),["Primero","Segundo","Tercero"]);
 assert.equal(text.slice(report.units[0].boundaryAfter.start,report.units[0].boundaryAfter.end),".\u2046");
 assert.equal(text.slice(report.units[1].boundaryAfter.start,report.units[1].boundaryAfter.end),".\u2e05");
});
