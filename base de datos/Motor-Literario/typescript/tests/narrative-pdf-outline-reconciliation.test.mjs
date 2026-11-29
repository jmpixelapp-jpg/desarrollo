import test from "node:test";
import assert from "node:assert/strict";
import { reconcileNarrativePdfOutline } from "../dist/motor-literario.js";

const chapter = (id, title, index, start = index * 100, end = index * 100 + 100) => ({
  id, index, title, heading: title, start, end
});
const entry = (title, objectNumber, targetPageNumber = 1, destinationKind = "internal") => ({
  title, level: 1, objectNumber, ...(targetPageNumber !== null ? { targetPageNumber } : {}), destinationKind
});

test("alinea títulos exactos y conserva páginas de evidencia", () => {
  const result = reconcileNarrativePdfOutline({
    outline: [entry("Capítulo I: La llegada", 10, 2)],
    chapters: [chapter("c1", "Capítulo I: La llegada", 0)],
    sourceReferences: [{ start: 0, end: 100, pageNumber: 2 }]
  });
  assert.equal(result.matchedCount, 1);
  assert.equal(result.findings[0].kind, "matched");
  assert.deepEqual(result.findings[0].chapterPageRange, [2, 2]);
  assert.equal(result.hasDiscrepancies, false);
});

test("normaliza tildes, mayúsculas y espacios sin alterar títulos originales", () => {
  const chapters = [chapter("c1", "Capítulo II: La habitación vacía", 0)];
  const outline = [entry("CAPITULO II: La habitacion   vacia", 11)];
  const before = structuredClone({ chapters, outline });
  const result = reconcileNarrativePdfOutline({ chapters, outline });
  assert.equal(result.findings[0].kind, "matched");
  assert.deepEqual({ chapters, outline }, before);
});

test("detecta discrepancia de ordinales explícitos", () => {
  const result = reconcileNarrativePdfOutline({
    outline: [entry("Capítulo II: El viaje", 12)],
    chapters: [chapter("c1", "Capítulo III: El viaje", 0)]
  });
  assert.ok(result.findings.some(item => item.kind === "ordinal-mismatch"));
  assert.equal(result.hasDiscrepancies, true);
});

test("informa capítulos y marcadores sin correspondencia en ambos sentidos", () => {
  const result = reconcileNarrativePdfOutline({
    outline: [entry("Prólogo", 1), entry("Capítulo I: Inicio", 2), entry("Epílogo", 3)],
    chapters: [chapter("c1", "Capítulo I: Inicio", 0), chapter("c2", "Capítulo II: Final", 1)]
  });
  assert.equal(result.matchedCount, 1);
  assert.ok(result.findings.some(item => item.kind === "outline-without-text-chapter" && item.outlineTitle === "Prólogo"));
  assert.ok(result.findings.some(item => item.kind === "chapter-without-outline" && item.chapterId === "c2"));
});

test("no confunde títulos repetidos si el orden y el resto de títulos aportan evidencia", () => {
  const result = reconcileNarrativePdfOutline({
    outline: [entry("Prólogo", 1), entry("Capítulo I: La casa", 2), entry("Prólogo", 3)],
    chapters: [chapter("c1", "Prólogo", 0), chapter("c2", "Capítulo I: La casa", 1), chapter("c3", "Prólogo", 2)]
  });
  assert.equal(result.matchedCount, 3);
  assert.deepEqual(result.findings.filter(item => item.kind === "matched").map(item => item.chapterId), ["c1", "c2", "c3"]);
});

test("marca destinos no resueltos y destinos repetidos sin asumir que sean errores", () => {
  const result = reconcileNarrativePdfOutline({
    outline: [entry("Capítulo I: Uno", 1, 1), entry("Capítulo II: Dos", 2, 1), entry("Capítulo III: Tres", 3, null, "unresolved")],
    chapters: [chapter("c1", "Capítulo I: Uno", 0), chapter("c2", "Capítulo II: Dos", 1), chapter("c3", "Capítulo III: Tres", 2)]
  });
  assert.ok(result.findings.some(item => item.kind === "repeated-outline-destination"));
  assert.ok(result.findings.some(item => item.kind === "unresolved-outline-destination"));
});

test("no inventa validación de página cuando faltan referencias de origen", () => {
  const result = reconcileNarrativePdfOutline({
    outline: [entry("Capítulo I: Uno", 1, 99)],
    chapters: [chapter("c1", "Capítulo I: Uno", 0)]
  });
  assert.ok(result.findings[0].evidence.some(text => text.includes("No hay referencias de página")));
  assert.equal(result.findings[0].chapterPageRange, undefined);
});

test("distingue ausencia de esquema, ausencia de capítulos y entrada vacía", () => {
  assert.equal(reconcileNarrativePdfOutline({ outline: [], chapters: [chapter("c1", "Texto completo", 0)] }).status, "no-outline");
  assert.equal(reconcileNarrativePdfOutline({ outline: [entry("Capítulo I", 1)], chapters: [] }).status, "no-chapters");
  assert.equal(reconcileNarrativePdfOutline({ outline: [], chapters: [] }).status, "insufficient-input");
});

test("rechaza rangos y marcadores inválidos", () => {
  assert.throws(() => reconcileNarrativePdfOutline({ outline: [], chapters: [{ ...chapter("c", "x", 0), end: -1 }] }));
  assert.throws(() => reconcileNarrativePdfOutline({ outline: [{ ...entry("x", 1), level: 0 }], chapters: [] }));
});
