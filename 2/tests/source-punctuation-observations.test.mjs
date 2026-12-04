import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { observeNarrativePunctuation } from "../dist/index.js";
import { runOwnPunctuationDraftAudit } from "../scripts/audit-own-punctuation-drafts.mjs";

const TEST_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const AREA1_DATA_ROOT = resolve(TEST_DIRECTORY, "../../1/data/own-language-packs");

function snapshot(language, text, documentId = "punctuation-test") {
  return {
    projectId: "project-punctuation-tests",
    documentId,
    revision: 0,
    language,
    text,
    sourceFormat: "txt"
  };
}

test("observa signos ASCII, árabes, CJK, comillas y delimitadores con roles tipográficos", () => {
  const text = "A, B? «C!» (D) 雨，鐘。 مرحبا؟";
  const result = observeNarrativePunctuation(snapshot("zh", text));
  assert.equal(result.status, "complete");
  assert.equal(result.processedTextUnits, text.length);
  assert.deepEqual(result.marks.map(mark => mark.surface), [
    ",", "?", "«", "!", "»", "(", ")", "，", "。", "؟"
  ]);
  assert.deepEqual(result.marks.map(mark => mark.role), [
    "separator", "interrogative", "quotation-open", "sentence-terminal",
    "quotation-close", "bracket-open", "bracket-close", "separator",
    "sentence-terminal", "interrogative"
  ]);
  assert.ok(result.marks.every(mark =>
    text.slice(mark.start, mark.end) === mark.surface &&
    mark.end - mark.start === mark.surface.length
  ));
  assert.equal(result.countsByRole.separator, 2);
  assert.equal(result.countsByRole.interrogative, 2);
  assert.equal(result.countsByRole["quotation-open"], 1);
  assert.equal(result.countsByRole["quotation-close"], 1);
  assert.equal(result.countsByRole["bracket-open"], 1);
  assert.equal(result.countsByRole["bracket-close"], 1);
});

test("clasifica los signos tailandeses de sección y capítulo fuera de la puntuación de oración", () => {
  const text = "บทแรก๚ะ บทสอง๚ะ๛";
  const result = observeNarrativePunctuation(snapshot("th", text));
  const sectionMarks = result.marks.filter(mark => mark.role === "section-boundary");
  assert.equal(result.status, "complete");
  assert.deepEqual(sectionMarks.map(mark => mark.surface), ["๚", "๚", "๛"]);
  assert.deepEqual(sectionMarks.map(mark => [mark.start, mark.end]), [
    ...[...text.matchAll(/๚|๛/gu)].map(match => [match.index, match.index + match[0].length])
  ]);
  assert.equal(result.countsByRole["section-boundary"], 3);
  assert.equal(result.countsByRole["other-mark"], 0);
  assert.equal(result.countsByRole["sentence-terminal"], 0);
});

test("conserva offsets UTF-16 después de emoji y no confunde puntos de código con unidades", () => {
  const text = "📘،正文。";
  const result = observeNarrativePunctuation(snapshot("zh", text));
  assert.equal(result.status, "complete");
  assert.deepEqual(result.marks.map(mark => [mark.start, mark.end, mark.surface]), [
    [2, 3, "،"], [5, 6, "。"]
  ]);
  assert.equal(result.processedCodePointCount, 5);
  assert.equal(result.processedTextUnits, 6);
});

test("corta antes del siguiente signo al agotar maxMarks y conserva la cola exacta", () => {
  const text = "uno, dos? tres.";
  const result = observeNarrativePunctuation(snapshot("es", text), { maxMarks: 1 });
  assert.equal(result.status, "partial");
  assert.equal(result.marks.length, 1);
  assert.equal(result.marks[0].surface, ",");
  assert.equal(result.processedTextUnits, text.indexOf("?"));
  assert.deepEqual(result.unprocessedRange, { start: text.indexOf("?"), end: text.length });
  assert.equal(text.slice(result.unprocessedRange.start), "? tres.");
});

test("un presupuesto igual al total de marcas no inventa parcialidad", () => {
  const text = "uno, dos";
  const result = observeNarrativePunctuation(snapshot("es", text), { maxMarks: 1 });
  assert.equal(result.status, "complete");
  assert.equal(result.markCount, 1);
  assert.equal(result.unprocessedRange, null);
});

test("ajusta maxTextUnits para no dividir un par surrogate UTF-16", () => {
  const text = "A😀?fin";
  const result = observeNarrativePunctuation(snapshot("en", text), { maxTextUnits: 2 });
  assert.equal(result.status, "partial");
  assert.equal(result.processedTextUnits, 1);
  assert.deepEqual(result.unprocessedRange, { start: 1, end: text.length });
  assert.equal(text.slice(result.unprocessedRange.start), "😀?fin");
});

test("el presupuesto de puntos de código deja un rango pendiente exacto", () => {
  const text = "A😀,B";
  const result = observeNarrativePunctuation(snapshot("en", text), { maxCodePoints: 2 });
  assert.equal(result.status, "partial");
  assert.equal(result.processedCodePointCount, 2);
  assert.equal(result.processedTextUnits, 3);
  assert.deepEqual(result.unprocessedRange, { start: 3, end: text.length });
  assert.equal(text.slice(result.unprocessedRange.start), ",B");
});

test("los 30 códigos de idioma admitidos conservan el idioma declarado sin inferencia", () => {
  const languages = [
    "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
    "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
  ];
  for (const language of languages) {
    const result = observeNarrativePunctuation(snapshot(language, "Texto, «propio»。"));
    assert.equal(result.declaredLanguage, language);
    assert.equal(result.status, "complete");
    assert.ok(result.markCount > 0);
  }
});

test("preserva una sustituta aislada y la marca como mal formada sin alterar el texto", () => {
  const text = "\uD800?";
  const result = observeNarrativePunctuation(snapshot("en", text));
  assert.equal(result.status, "complete");
  assert.equal(result.malformedSurrogateCount, 1);
  assert.equal(result.marks.length, 1);
  assert.equal(result.marks[0].surface, "?");
  assert.equal(result.marks[0].start, 1);
});

test("rechaza idioma inválido, getters y presupuestos fuera de rango", () => {
  assert.throws(() => observeNarrativePunctuation(snapshot("xx", ".")), /30 idiomas/);
  const malicious = Object.create({ language: "en" });
  Object.assign(malicious, snapshot("en", "."));
  Object.defineProperty(malicious, "text", { enumerable: true, get() { throw new Error("no"); } });
  assert.throws(() => observeNarrativePunctuation(malicious), /objeto plano|propiedad/);
  assert.throws(() => observeNarrativePunctuation(snapshot("en", "."), { maxMarks: 0 }), /maxMarks/);
  assert.throws(() => observeNarrativePunctuation(snapshot("en", "."), { unknown: 1 }), /clave no admitida/);
});

test("audita 30 idiomas, 97 variantes y 582 muestras propias sin convertirlas en corpus", async () => {
  const report = await runOwnPunctuationDraftAudit();
  assert.equal(report.status, "draft-integrity-and-extraction-complete");
  assert.equal(report.baseLanguageCount, 30);
  assert.equal(report.targetVariantCount, 97);
  assert.equal(report.sampleCount, 582);
  assert.equal(report.collectionCount, 3);
  assert.equal(report.collections.find(item => item.collectionId === "punctuation-typography-v0.1.0").sampleCount, 180);
  assert.equal(report.collections.find(item => item.collectionId === "punctuation-regional-variants-67-v0.1.0").sampleCount, 372);
  assert.equal(report.collections.find(item => item.collectionId === "punctuation-traditional-chinese-v0.1.0").sampleCount, 30);
  assert.ok(report.variants.every(item => item.sampleCount === 6));
  assert.ok(report.variants.every(item => Object.keys(item.sampleTypes).length === 6));
  assert.deepEqual(
    Object.values(report.bySampleType).map(item => item.sampleCount),
    [97,97,97,97,97,97]
  );
  assert.ok(report.punctuationCandidateCount > 0);
  assert.equal(report.humanAuthored, false);
  assert.equal(report.empiricalStatus, "non-empirical");
  assert.equal(report.productIntakeEligible, false);
  assert.equal(report.packageIntegration, true);
  assert.equal(report.runtimeIntegration, false);
  assert.equal(report.registeredBaseResourceCount,30);
  assert.equal(report.registeredBaseSampleCount,180);
  assert.equal(report.approvedBaseSampleCount,0);
  assert.equal(report.collections.find(item=>item.collectionId==="punctuation-typography-v0.1.0").status,"staged-pending-review");
  assert.equal(report.collections.find(item=>item.collectionId==="punctuation-regional-variants-67-v0.1.0").status,"unregistered-draft");
  assert.equal(report.gateEffect, "none");
  assert.equal(report.officialGData30, "unchanged");
  assert.equal(report.officialGExtract30, "unchanged");
  assert.equal(report.interpretation, "BLOCKED");
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes('"text":'), false);
  assert.equal(serialized.includes('"noteEs":'), false);
  assert.equal(serialized.includes("At dusk, the harbor bell sounded once."), false);
});

test("rechaza bytes alterados en el borrador base incluso si el JSONL sigue siendo legible", async t => {
  const temp = await mkdtemp(join(tmpdir(), "area2-punctuation-audit-"));
  t.after(async () => rm(temp, { recursive: true, force: true }));
  const target = join(temp, "data", "own-language-packs");
  await cp(AREA1_DATA_ROOT, target, { recursive: true });
  const samplePath = join(target, "drafts", "punctuation-typography-v0.1.0", "samples.jsonl");
  const bytes = await readFile(samplePath);
  const changed = Buffer.from(bytes);
  const first = changed.indexOf(Buffer.from('"text":"At dusk'));
  assert.ok(first >= 0);
  const textIndex = changed.indexOf(Buffer.from("At dusk"), first);
  changed[textIndex] = "B".charCodeAt(0);
  await writeFile(samplePath, changed);
  await assert.rejects(
    () => runOwnPunctuationDraftAudit({ area1Root: temp }),
    /byteLength o SHA-256/
  );
});
