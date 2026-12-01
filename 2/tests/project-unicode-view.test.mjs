import test from "node:test";
import assert from "node:assert/strict";
import { createProjectUnicodeView, normalizeProjectLookupKey, PROJECT_UNICODE_VIEW_VERSION } from "../dist/index.js";

test("normaliza pares compuestos/descompuestos Latin y conserva límites originales",()=>{
  assert.equal(normalizeProjectLookupKey("María"),normalizeProjectLookupKey("MARi\u0301A"));
  const view=createProjectUnicodeView("María");
  assert.equal(view.value,"mari\u0301a");
  assert.equal(view.normalizationVersion,PROJECT_UNICODE_VIEW_VERSION);
  assert.deepEqual(view.originalStarts,[0,1,2,3,3,4]);
  assert.deepEqual(view.originalEnds,[1,2,3,4,4,5]);
});

test("case-fold propio para ASCII, Latin-1, griego, cirílico y ß",()=>{
  assert.equal(normalizeProjectLookupKey("STRAẞE"),"strasse");
  assert.equal(normalizeProjectLookupKey("ЁЛКА"),normalizeProjectLookupKey("Е\u0308лка"));
  assert.equal(normalizeProjectLookupKey("Άννα"),normalizeProjectLookupKey("Α\u0301ννα"));
  assert.equal(normalizeProjectLookupKey("ÑANDÚ"),normalizeProjectLookupKey("n\u0303andu\u0301"));
});

test("aplica reglas explícitas para I/İ turcas cuando el idioma es tr",()=>{
  assert.equal(normalizeProjectLookupKey("IŞIK",{language:"tr"}),normalizeProjectLookupKey("ışık",{language:"tr"}));
  assert.equal(normalizeProjectLookupKey("İPEK",{language:"tr"}),normalizeProjectLookupKey("ipek",{language:"tr"}));
  assert.notEqual(normalizeProjectLookupKey("I",{language:"tr"}),normalizeProjectLookupKey("i",{language:"tr"}));
  assert.equal(normalizeProjectLookupKey("IŞIK",{language:"TR-tr"}),normalizeProjectLookupKey("ışık",{language:"tr"}));
});

test("descompone Hangul algorítmicamente y conserva CJK",()=>{
  assert.equal(normalizeProjectLookupKey("가"),normalizeProjectLookupKey("가"));
  assert.equal(normalizeProjectLookupKey("漢字"),"漢字");
});

test("colapsa espacios propios y conserva el intervalo UTF-16 de cada espacio",()=>{
  const view=createProjectUnicodeView("  La\t\tViajera　 del   Reino  ",{collapseWhitespace:true});
  assert.equal(view.value,"la viajera del reino");
  const index=view.value.indexOf(" ");
  assert.equal(view.originalStarts[index],4);
  assert.equal(view.originalEnds[index],6);
  assert.equal(view.value.trim(),view.value);
});

test("mapea ambas unidades UTF-16 de un carácter suplementario",()=>{
  const view=createProjectUnicodeView("😀A");
  assert.equal(view.value,"😀a");
  assert.deepEqual(view.originalStarts,[0,0,2]);
  assert.deepEqual(view.originalEnds,[2,2,3]);
});

test("preserva sustitutos aislados",()=>{
  const malformed=String.fromCharCode(0xd800)+"A";
  const view=createProjectUnicodeView(malformed);
  assert.equal(view.value,String.fromCharCode(0xd800)+"a");
  assert.deepEqual(view.originalStarts,[0,1]);
  assert.deepEqual(view.originalEnds,[1,2]);
});

test("no delega segmentación o normalización al runtime",async()=>{
  const {readFile}=await import("node:fs/promises");
  const source=await readFile(new URL("../src/project-unicode-view.ts",import.meta.url),"utf8");
  const executableSource=source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/gu,"");
  assert.equal(executableSource.includes("Intl.Segmenter"),false);
  assert.equal(executableSource.includes(".normalize("),false);
  assert.equal(executableSource.includes(".toLowerCase("),false);
  assert.equal(executableSource.includes(".toLocaleLowerCase("),false);
});

test("declara el alcance Unicode acotado",()=>{
  const view=createProjectUnicodeView("中文");
  assert.equal(view.normalizationScope,"project-canonical-subset");
  assert.equal(view.limitations.length,3);
});
