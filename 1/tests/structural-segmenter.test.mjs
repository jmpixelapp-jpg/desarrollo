import test from "node:test";
import assert from "node:assert/strict";
import { segmentTextDocument as segment } from "../dist/index.js";

const run = (text, sourceFormat = "md", extra = {}) => segment({
  projectId: "project-1", documentId: "book-1", revision: 7,
  document: { fileName: sourceFormat === "md" ? "book.md" : "book.txt", sourceFormat, text },
  ...extra
});
const reconstruct = (result) => [...result.blocks, ...result.separators]
  .sort((a, b) => a.start - b.start)
  .map((part) => part.excerpt)
  .join("");

test("detecta encabezados ATX y preserva offsets exactos", () => {
  const text = "Inicio 😀\n\n## Capítulo dos\n";
  const r = run(text);
  assert.equal(r.status, "complete");
  assert.equal(r.blocks[0].kind, "paragraph");
  assert.equal(r.blocks[1].kind, "heading");
  assert.equal(r.blocks[1].headingLevel, 2);
  assert.equal(r.blocks[1].start, text.indexOf("##"));
  assert.equal(r.reconstruction.exact, true);
  assert.equal(reconstruct(r), text);
});

test("detecta encabezados Setext nivel 1 y 2", () => {
  const r = run("Título principal\n===\n\nSubtítulo\n---\n");
  assert.deepEqual(r.blocks.map(x => [x.kind, x.headingLevel, x.headingStyle]), [
    ["heading", 1, "setext"], ["heading", 2, "setext"]
  ]);
});

test("agrupa líneas físicas en párrafos sin normalizar CRLF/LF", () => {
  const text = "Primera línea\r\nsegunda línea\n\nTercer párrafo\r\n";
  const r = run(text, "txt");
  assert.equal(r.blocks.length, 2);
  assert.equal(r.blocks[0].excerpt, "Primera línea\r\nsegunda línea\n");
  assert.equal(r.separators[0].excerpt, "\n");
  assert.equal(reconstruct(r), text);
});

test("agrupa listas ordenadas y no ordenadas con elementos exactos", () => {
  const text = "- Uno\n- Dos\n\n1. Tres\n2. Cuatro\n";
  const r = run(text);
  assert.deepEqual(r.blocks.map(x => [x.kind, x.listKind]), [
    ["list", "unordered"], ["list", "ordered"]
  ]);
  assert.equal(r.blocks[0].listItems.length, 2);
  assert.equal(r.blocks[1].listItems.length, 2);
  assert.equal(r.blocks[1].listItems[0].excerpt, "1. Tres\n");
  assert.equal(reconstruct(r), text);
});

test("preserva listas Markdown sueltas con línea en blanco interna", () => {
  const text = "- Uno\n\n- Dos\n";
  const r = run(text);
  assert.equal(r.blocks.length, 1);
  assert.equal(r.blocks[0].listItems.length, 2);
  assert.equal(r.blocks[0].excerpt, text);
  assert.equal(r.reconstruction.exact, true);
});

test("no fusiona listas con marcadores incompatibles", () => {
  const r = run("- Uno\n\n+ Dos\n");
  assert.deepEqual(r.blocks.map(x => x.listMarker), ["-", "+"]);
});

test("reconoce elementos anidados y mantiene offsets individuales", () => {
  const text = "- Principal\n  - Anidado\n";
  const r = run(text);
  const items = r.blocks[0].listItems;
  assert.equal(items.length, 2);
  assert.equal(items[1].indent, 2);
  assert.equal(text.slice(items[1].start, items[1].end), items[1].excerpt);
});

test("agrupa líneas consecutivas de cita", () => {
  const text = "> Primera línea\n> Segunda línea\n\nTexto";
  const r = run(text);
  assert.equal(r.blocks[0].kind, "blockquote");
  assert.equal(r.blocks[0].lineEnd, 2);
  assert.equal(reconstruct(r), text);
});

test("detecta tablas por fila de delimitación", () => {
  const text = "| Nombre | Edad |\n| --- | ---: |\n| Ana | 30 |\n";
  const r = run(text);
  assert.equal(r.blocks[0].kind, "table");
  assert.equal(r.blocks[0].excerpt, text);
});

test("conserva cercas de código e información de lenguaje", () => {
  const fence = String.fromCharCode(96).repeat(3);
  const text = fence + "ts\nconst n = 1;\n" + fence + "\n";
  const r = run(text);
  assert.equal(r.blocks[0].kind, "code");
  assert.equal(r.blocks[0].fenceMarker, fence);
  assert.equal(r.blocks[0].fenceInfo, "ts");
  assert.equal(reconstruct(r), text);
});

test("informa una cerca no cerrada y conserva su contenido hasta EOF", () => {
  const text = "~~~js\nconst x = 1;";
  const r = run(text);
  assert.equal(r.status, "partial");
  assert.ok(r.issues.some(x => x.code === "unclosed-fenced-code"));
  assert.equal(r.blocks[0].excerpt, text);
});

test("distingue bloque temático de encabezado Setext", () => {
  const r = run("Texto\n\n---\n");
  assert.equal(r.blocks[0].kind, "paragraph");
  assert.equal(r.blocks[1].kind, "thematic-break");
});

test("no interpreta sintaxis Markdown dentro de TXT", () => {
  const text = "# No es encabezado\n- No es lista\n> No es cita\n";
  const r = run(text, "txt");
  assert.ok(r.blocks.every(x => x.kind === "paragraph"));
});

test("offsets UTF-16 absolutos permanecen correctos después de emoji", () => {
  const text = "😀\n\n# Capítulo\n";
  const r = run(text);
  const heading = r.blocks.find(x => x.kind === "heading");
  assert.equal(heading.start, text.indexOf("#"));
  assert.equal(text.slice(heading.start, heading.end), heading.excerpt);
});

test("reconoce LF, CRLF y CR sin cambiar ninguno", () => {
  const text = "A\rB\nC\r\nD";
  const r = run(text, "txt");
  assert.equal(r.blocks.length, 1);
  assert.equal(r.blocks[0].excerpt, text);
  assert.equal(r.blocks[0].lineEnd, 4);
  assert.equal(reconstruct(r), text);
});

test("documentos vacíos y solo separadores se reconstruyen exactamente", () => {
  const empty = run("");
  const blanks = run("\r\n\n\r");
  assert.equal(empty.status, "complete");
  assert.equal(empty.blocks.length, 0);
  assert.equal(blanks.blocks.length, 0);
  assert.equal(reconstruct(blanks), "\r\n\n\r");
});

test("IDs y resultados son deterministas", () => {
  const text = "# Título\n\nPárrafo.";
  const a = run(text), b = run(text);
  assert.deepEqual(a.blocks.map(x => x.id), b.blocks.map(x => x.id));
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test("rechaza snapshot, límites y exceso de líneas inválidos", () => {
  assert.equal(segment(null).status, "rejected");
  assert.equal(run("abc", "md", { limits: { maxTextUnits: 2 } }).status, "rejected");
  assert.equal(run("a\nb\nc", "txt", { limits: { maxLines: 2 } }).status, "rejected");
});

test("respeta el límite de bloques sin devolver resultado parcial silencioso", () => {
  const r = run("A\n\nB\n\nC", "txt", { limits: { maxBlocks: 2 } });
  assert.equal(r.status, "rejected");
  assert.ok(r.issues.some(x => x.code === "block-budget-exceeded"));
});

test("reconoce U+2028 y U+2029 como finales de línea y conserva los offsets", () => {
  const text = "Primera línea\u2028segunda línea\u2029tercera línea";
  const r = run(text, "txt");
  assert.equal(r.status, "complete");
  assert.equal(r.blocks.length, 1);
  assert.equal(r.blocks[0].lineStart, 1);
  assert.equal(r.blocks[0].lineEnd, 3);
  assert.equal(r.blocks[0].excerpt, text);
  assert.equal(reconstruct(r), text);
});

test("U+2028 repetido delimita párrafos sin perder separadores", () => {
  const text = "Ana llegó.\u2028\u2028Ella se sentó.";
  const r = run(text, "txt");
  assert.equal(r.blocks.length, 2);
  assert.equal(r.separators.length, 1);
  assert.equal(r.separators[0].excerpt, "\u2028");
  assert.equal(reconstruct(r), text);
});


test("interpreta separadores Unicode en la estructura Markdown sin normalizar el origen",()=>{
 const text="# Capítulo\u2028\u2028- Primer punto\u2028- Segundo punto\u2029\u2029Cierre";
 const r=run(text,"md");
 assert.equal(r.status,"complete");
 assert.deepEqual(r.blocks.map(block=>block.kind),["heading","list","paragraph"]);
 assert.equal(r.blocks[0].lineStart,1);
 assert.equal(r.blocks[1].lineStart,3);
 assert.equal(r.blocks[1].lineEnd,4);
 assert.equal(reconstruct(r),text);
});

test("mantiene cercas de código y bloques posteriores a separadores Unicode mixtos",()=>{
 const fence=String.fromCharCode(96).repeat(3);
 const text=fence+"txt\u2028línea interna\u2029"+fence+"\u2029# Después";
 const r=run(text,"md");
 assert.equal(r.status,"complete");
 assert.deepEqual(r.blocks.map(x=>x.kind),["code","heading"]);
 assert.equal(r.blocks[0].excerpt,fence+"txt\u2028línea interna\u2029"+fence+"\u2029");
 assert.equal(r.blocks[0].end,text.indexOf("# Después"));
 assert.equal(r.blocks[1].lineStart,4);
 assert.equal(reconstruct(r),text);
});
