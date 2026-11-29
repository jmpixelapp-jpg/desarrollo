import test from "node:test";
import assert from "node:assert/strict";
import {
  auditExtractionIntegrity as audit,
  ingestionAdapter,
  validateIngestionOperationRequest as validateRequest
} from "../dist/index.js";

const identity = { projectId: "project-a", documentId: "book-a", revision: 3, sourceFormat: "txt" };
const span = (id, start, end, excerpt, layer = "structure", more = {}) => ({ id, kind: "paragraph", layer, start, end, excerpt, ...more });
const run = (text, spans, more = {}) => audit({ ...identity, text, spans, ...more });
const book = "Ana abrió la puerta. 😀 Luego entró.";

// 1
 test("acepta evidencia UTF-16 exacta y cobertura completa", () => {
  const r = run(book, [span("p1", 0, 20, "Ana abrió la puerta."), span("p2", 21, 36, "😀 Luego entró.")]);
  assert.equal(r.status, "complete"); assert.equal(r.contractVersion, "1.0.0");
  assert.equal(r.source.revision, 3); assert.equal(r.spans.valid, 2); assert.equal(r.coverage.ratio, 1);
});
// 2
 test("detecta evidencia que no pertenece al texto de la revisión", () => {
  const r = run(book, [span("bad", 0, 3, "Eva", "segment")]);
  assert.equal(r.status, "partial"); assert.equal(r.spans.rejected, 1);
  assert.ok(r.issues.some(x => x.code === "evidence-text-mismatch"));
});
// 3
 test("rechaza rangos fuera de límite, vacíos e invertidos", () => {
  const r = run(book, [span("outside", 0, 500, "x"), span("empty", 2, 2, ""), span("negative", -1, 2, "An")]);
  assert.equal(r.spans.valid, 0); assert.equal(r.spans.rejected, 3);
  assert.equal(r.issues.filter(x => x.code === "span-range-out-of-bounds").length, 3);
});
// 4
 test("no permite dividir una pareja suplementaria UTF-16", () => {
  const r = run("A😀B", [span("split", 1, 2, "\ud83d", "segment")]);
  assert.ok(r.issues.some(x => x.code === "span-splits-surrogate-pair"));
});
// 5
 test("detecta unidades sustitutas aisladas en el texto fuente", () => {
  const r = run("Inicio \ud800 fin", [span("all", 0, 12, "Inicio \ud800 fin", "source")]);
  assert.ok(r.issues.some(x => x.code === "unpaired-surrogate-in-source-text" && x.offset === 7));
});
// 6
 test("expone los huecos de cobertura sin cambiar el texto", () => {
  const text = "Inicio sin bloque. Texto cubierto. Final pendiente.";
  const start = text.indexOf("Texto cubierto.");
  const r = run(text, [span("middle", start, start + 15, "Texto cubierto.")]);
  assert.equal(r.coverage.ranges.length, 2); assert.equal(r.status, "partial");
  assert.equal(r.coverage.ranges[0].excerpt, "Inicio sin bloque. ");
  assert.ok(r.issues.some(x => x.code === "uncovered-source-text"));
});
// 7
 test("verifica contención de padre e hijo y detecta un hijo fuera de rango", () => {
  const text = "Capítulo uno. Un párrafo.";
  const r = run(text, [
    span("chapter", 0, 25, text),
    span("paragraph", 14, 25, "Un párrafo.", "structure", { parentId: "chapter" }),
    span("orphan", 0, 13, "Capítulo uno.", "segment", { parentId: "paragraph" })
  ]);
  assert.ok(r.issues.some(x => x.code === "parent-span-does-not-contain-child" && x.spanId === "orphan"));
  assert.ok(!r.issues.some(x => x.code === "parent-span-does-not-contain-child" && x.spanId === "paragraph"));
});
// 8
 test("detecta IDs duplicados y solapamientos no anidados", () => {
  const r = run("abcdefghijklmnop", [
    span("a", 0, 8, "abcdefgh", "source"), span("a", 8, 16, "ijklmnop", "source"), span("b", 5, 12, "fghijkl", "source")
  ]);
  assert.equal(r.spans.duplicateIds, 1);
  assert.ok(r.issues.some(x => x.code === "duplicate-span-id"));
  assert.ok(r.issues.some(x => x.code === "non-nested-span-overlap"));
});
// 9
 test("avisa de dos spans con el mismo rango exacto", () => {
  const r = run("Una frase.", [span("one", 0, 10, "Una frase."), span("two", 0, 10, "Una frase.")]);
  assert.ok(r.issues.some(x => x.code === "identical-span-range"));
});
// 10
 test("contenido auxiliar no cubre el cuerpo principal", () => {
  const r = run("Texto principal. Nota lateral.", [
    span("main", 0, 16, "Texto principal."), span("note", 17, 30, "Nota lateral.", "auxiliary")
  ]);
  assert.equal(r.coverage.uncoveredUnits, "Nota lateral.".replace(/\s/gu, "").length);
});
// 11
 test("audita orden y secuencia de saltos de página", () => {
  const text = "Página uno. Página dos.";
  const r = run(text, [span("all", 0, text.length, text, "source")], {
    pageBreaks: [{ offset: 5, pageNumber: 1 }, { offset: 12, pageNumber: 3 }, { offset: 11, pageNumber: 4 }, { offset: 25, pageNumber: 5 }]
  });
  assert.equal(r.pageBreaks.valid, 2);
  for (const code of ["page-number-gap", "page-break-order-regression", "page-break-offset-invalid"]) assert.ok(r.issues.some(x => x.code === code));
});
// 12
 test("acepta texto vacío sin falsos huecos", () => {
  const r = run("", []); assert.equal(r.status, "complete"); assert.equal(r.coverage.ratio, 1);
});
// 13
 test("rechaza entrada y límites malformados o superiores al máximo", () => {
  assert.equal(audit(null).status, "rejected");
  for (const limits of [{ maxTextUnits: 100_000_001 }, "bad"]) {
    const r = audit({ ...identity, text: book, spans: [], limits });
    assert.equal(r.status, "rejected"); assert.ok(r.issues.some(x => x.code === "invalid-audit-limits"));
  }
});
// 14
 test("aplica presupuesto de texto, spans e incidencias", () => {
  assert.ok(audit({ ...identity, text: book, spans: [], limits: { maxTextUnits: 5 } }).issues.some(x => x.code === "text-budget-exceeded"));
  assert.equal(audit({ ...identity, text: book, spans: [span("a", 0, 1, "A"), span("b", 1, 2, "n")], limits: { maxSpans: 1 } }).status, "rejected");
  const r = run(book, [span("a", 0, 1, "A"), span("b", 1, 2, "n")], { limits: { maxIssues: 1 } });
  assert.ok(r.issues.length <= 1);
});
// 15
 test("el resultado es determinista y conserva la identidad de revisión", () => {
  const one = audit({ ...identity, text: book, spans: [span("all", 0, book.length, book, "source")] });
  const two = audit(structuredClone({ ...identity, text: book, spans: [span("all", 0, book.length, book, "source")] }));
  assert.equal(JSON.stringify(one), JSON.stringify(two));
});
// 16
 test("publica solo capacidades implementadas y valida el contrato de solicitud", () => {
  assert.equal(ingestionAdapter.areaId, "ingestion"); assert.equal(ingestionAdapter.contractVersion, "1.0.0");
  assert.ok(ingestionAdapter.getCapabilities().includes("audit-extraction-integrity"));
  assert.doesNotThrow(() => validateRequest({ requestId: "r", projectId: "p", documentIds: ["b"], operation: "audit-extraction-integrity" }));
  assert.throws(() => validateRequest({ requestId: "r", projectId: "p", documentIds: [], operation: "audit-extraction-integrity" }));
  assert.doesNotThrow(() => validateRequest({ requestId: "r2", projectId: "p", documentIds: ["b"], operation: "segment-structural-text" }));
  assert.throws(() => validateRequest({ requestId: "r3", projectId: "p", documentIds: ["b", "c"], operation: "segment-structural-text" }));
});
