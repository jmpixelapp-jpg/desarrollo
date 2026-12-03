import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeNumericSequences } from "../dist/index.js";

function snapshot(language, text, overrides = {}) {
  return { projectId:"project-numeric",documentId:"document-numeric",revision:3,language,text,sourceFormat:"txt",...overrides };
}

test("reconoce ocho bloques decimales explícitos sin convertir valores", () => {
  const samples=[
    ["en","2026","ascii"],["ar","٢٠٢٦","arabic-indic"],["fa","۲۰۲۶","extended-arabic-indic"],
    ["hi","२०२६","devanagari"],["bn","২০২৬","bengali"],["ta","௨௦௨௬","tamil"],
    ["th","๒๐๒๖","thai"],["ja","２０２６","fullwidth"]
  ];
  for(const [language,text,system] of samples){
    const result=observeNarrativeNumericSequences(snapshot(language,text));
    assert.equal(result.status,"complete",language);assert.equal(result.candidates.length,1,language);
    assert.equal(result.candidates[0].surface,text,language);assert.deepEqual(result.candidates[0].digitSystems,[system],language);
    assert.equal(result.countsByDigitSystem[system],4,language);assert.equal(text.slice(result.candidates[0].start,result.candidates[0].end),text,language);
  }
});
test("conserva separadores solo cuando están flanqueados por dígitos",()=>{
  const text="IDs 1,234.50; ٢٠٢٦/١٢/٠١; 1\u202f234";
  const result=observeNarrativeNumericSequences(snapshot("en",text));
  assert.deepEqual(result.candidates.map(x=>x.surface),["1,234.50","٢٠٢٦/١٢/٠١","1\u202f234"]);
  assert.deepEqual(result.candidates.map(x=>x.separatorCount),[2,2,1]);
  for(const item of result.candidates)assert.equal(text.slice(item.start,item.end),item.surface);
});
test("preserva sistemas mezclados sin normalizar",()=>{
  const result=observeNarrativeNumericSequences(snapshot("ar","١2٣"));
  assert.equal(result.candidates[0].surface,"١2٣");
  assert.deepEqual(result.candidates[0].digitSystems,["arabic-indic","ascii"]);
  assert.equal(result.candidates[0].mixedDigitSystems,true);assert.equal(result.digitCount,3);
});
test("mantiene offsets UTF-16 exactos tras caracteres suplementarios",()=>{
  const text="😀a١٢",result=observeNarrativeNumericSequences(snapshot("ar",text));
  assert.deepEqual([result.candidates[0].start,result.candidates[0].end,result.candidates[0].surface],[3,5,"١٢"]);
});
test("declara el primer candidato omitido al alcanzar el presupuesto",()=>{
  const text="1 and 2 and 3",result=observeNarrativeNumericSequences(snapshot("en",text),{maxCandidates:2});
  assert.deepEqual(result.candidates.map(x=>x.surface),["1","2"]);assert.equal(result.status,"partial");
  assert.deepEqual(result.unprocessedRange,{start:12,end:text.length});assert.equal(result.processedTextUnits,12);
});
test("no declara parcialidad si no existe otra secuencia tras el presupuesto",()=>{
  const text="1 and nothing",result=observeNarrativeNumericSequences(snapshot("en",text),{maxCandidates:1});
  assert.equal(result.status,"complete");assert.equal(result.unprocessedRange,null);assert.equal(result.processedTextUnits,text.length);
});
test("no incorpora separadores iniciales ni finales huérfanos",()=>{
  const result=observeNarrativeNumericSequences(snapshot("en","− 12, x /34 56."));
  assert.deepEqual(result.candidates.map(x=>x.surface),["12","34","56"]);
});

test("preserva signo inicial y porcentaje/per-mil como sufijos literales en los cuatro idiomas RTL",()=>{
  const samples=[
    ["ar","😀−١٢٫٥٪","−","٪",2],
    ["ur","−۱۲۳٪","−","٪",0],
    ["fa","+۱۲٬۳۴۵٫۶۷‰","+","‰",0],
    ["he","−12.5%","−","%",0]
  ];
  for(const [language,text,sign,marker,prefix] of samples){
    const result=observeNarrativeNumericSequences(snapshot(language,text));
    assert.equal(result.status,"complete",language);
    assert.equal(result.candidates.length,1,language);
    const candidate=result.candidates[0];
    assert.equal(candidate.leadingSign,sign,language);
    assert.equal(candidate.trailingScaleMarker,marker,language);
    assert.equal(candidate.surface,text.slice(prefix),language);
    assert.equal(text.slice(candidate.start,candidate.end),candidate.surface,language);
    assert.equal(candidate.start,prefix,language);
  }
});

test("no absorbe signos de palabras, marcadores aislados ni signos separados",()=>{
  const result=observeNarrativeNumericSequences(snapshot("en","A-12 − 13 + ‰ %"));
  assert.deepEqual(result.candidates.map(item=>item.surface),["12","13"]);
  assert.equal(result.candidates[0].leadingSign,null);
  assert.equal(result.candidates[1].leadingSign,null);
  assert.equal(result.candidates[0].trailingScaleMarker,null);
});

test("el presupuesto de candidatos empieza en el signo de la secuencia pendiente",()=>{
  const text="−١٢ note +٣٤";
  const result=observeNarrativeNumericSequences(snapshot("ar",text),{maxCandidates:1});
  assert.deepEqual(result.candidates.map(item=>item.surface),["−١٢"]);
  assert.equal(result.status,"partial");
  assert.deepEqual(result.unprocessedRange,{start:text.indexOf("+"),end:text.length});
});

test("acepta los 30 códigos declarados con la misma muestra ASCII sintética",()=>{
  const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  for(const language of languages){const r=observeNarrativeNumericSequences(snapshot(language,"2026"));assert.equal(r.declaredLanguage,language);assert.equal(r.candidates[0].surface,"2026");}
});
test("un texto vacío produce resultado completo sin candidatos ficticios",()=>{
  const r=observeNarrativeNumericSequences(snapshot("ta",""));assert.equal(r.status,"complete");assert.deepEqual(r.candidates,[]);assert.equal(r.digitCount,0);
});
test("rechaza idiomas, formatos, getters y presupuestos inválidos",()=>{
  assert.throws(()=>observeNarrativeNumericSequences(snapshot("xx","123")),/30 idiomas/);
  assert.throws(()=>observeNarrativeNumericSequences(snapshot("en","123",{sourceFormat:"bin"})),/sourceFormat/);
  assert.throws(()=>observeNarrativeNumericSequences(snapshot("en","123"),{maxCandidates:0}),/maxCandidates/);
  const hostile=snapshot("en","123");Object.defineProperty(hostile,"text",{enumerable:true,get(){throw new Error("no ejecutar");}});
  assert.throws(()=>observeNarrativeNumericSequences(hostile),/propiedad ausente o ejecutable/);
});


test("reconoce numerales ideográficos chinos sin convertir ni afirmar su valor",()=>{
  const text="二〇二六年，第一百二十三章。";
  const result=observeNarrativeNumericSequences(snapshot("zh",text));
  assert.deepEqual(result.candidates.map(x=>x.surface),["二〇二六","一百二十三"]);
  assert.deepEqual(result.candidates.map(x=>x.numericSystems),[["cjk-ideographic"],["cjk-ideographic"]]);
  assert.equal(result.digitCount,0);
  assert.equal(result.ideographicNumeralCount,9);
  assert.equal(result.numericSymbolCount,9);
  assert.equal(result.countsByNumericSystem["cjk-ideographic"],9);
  for(const item of result.candidates)assert.equal(text.slice(item.start,item.end),item.surface);
});
test("reconoce formas japonesas tradicionales y conserva sus offsets",()=>{
  const text="😀二千二十六年、第三章。";
  const result=observeNarrativeNumericSequences(snapshot("ja",text));
  assert.deepEqual(result.candidates.map(x=>x.surface),["二千二十六","三"]);
  assert.equal(result.candidates[0].start,2);
  assert.equal(result.candidates[0].ideographicNumeralCount,5);
  assert.equal(result.candidates[1].surface,"三");
});
test("reconoce numerales Hanja en texto coreano sin convertir ni atribuir valores",()=>{
  const text="제三장, 二〇二六년";
  const result=observeNarrativeNumericSequences(snapshot("ko",text));
  assert.equal(result.status,"complete");
  assert.deepEqual(result.candidates.map(item=>item.surface),["三","二〇二六"]);
  assert.equal(result.ideographicNumeralCount,5);
  assert.equal(result.numericSymbolCount,5);
  assert.deepEqual(result.candidates.map(item=>item.numericSystems),[
    ["cjk-ideographic"],["cjk-ideographic"]
  ]);
  for(const item of result.candidates){
    assert.equal(text.slice(item.start,item.end),item.surface);
  }
});
test("mantiene separados los numerales ideográficos en idiomas fuera del alcance CJK",()=>{
  const text="二〇二六";
  const result=observeNarrativeNumericSequences(snapshot("en",text));
  assert.deepEqual(result.candidates,[]);
  assert.equal(result.ideographicNumeralCount,0);
});
test("los numerales ideográficos participan en los límites y omisiones",()=>{
  const text="二〇二六 三 四";
  const result=observeNarrativeNumericSequences(snapshot("zh",text),{maxCandidates:2});
  assert.deepEqual(result.candidates.map(x=>x.surface),["二〇二六","三"]);
  assert.equal(result.status,"partial");
  assert.deepEqual(result.unprocessedRange,{start:7,end:text.length});
});
test("no normaliza escrituras financieras CJK ni convierte los símbolos",()=>{
  const text="壹佰貳拾參";
  const result=observeNarrativeNumericSequences(snapshot("zh",text));
  assert.equal(result.candidates[0].surface,text);
  assert.equal(result.candidates[0].ideographicNumeralCount,5);
  assert.deepEqual(result.candidates[0].numericSystems,["cjk-ideographic"]);
});
