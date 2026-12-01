import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCanonicalTextDocumentModel,
  profileUnicodeScriptAndDirection,
  segmentCanonicalDocumentLanguage,
  segmentTextDocument
} from "../dist/index.js";

const samples = [
  { tag: "en", name: "inglés", text: "The brass compass rests beside a folded map.", scripts: ["Latn"], direction: "ltr" },
  { tag: "zh", name: "chino mandarín", text: "窗边的陶杯盛着半杯温茶。", scripts: ["Hani"], direction: "ltr" },
  { tag: "es", name: "español", text: "Una luciérnaga cruzó el patio después de la lluvia.", scripts: ["Latn"], direction: "ltr" },
  { tag: "fr", name: "francés", text: "Le carnet bleu garde les esquisses d’un vieux phare.", scripts: ["Latn"], direction: "ltr" },
  { tag: "de", name: "alemán", text: "Zwischen den Tannen blieb ein schmaler Pfad sichtbar.", scripts: ["Latn"], direction: "ltr" },
  { tag: "ru", name: "ruso", text: "В маленькой мастерской пахло деревом и свежей краской.", scripts: ["Cyrl"], direction: "ltr" },
  { tag: "ja", name: "japonés", text: "古い時計は真夜中に三度だけ鳴った。", scripts: ["Hani", "Hira"], direction: "ltr" },
  { tag: "pt", name: "portugués", text: "A janela aberta deixava entrar o cheiro das laranjeiras.", scripts: ["Latn"], direction: "ltr" },
  { tag: "it", name: "italiano", text: "Sul tavolo riposava una conchiglia raccolta in estate.", scripts: ["Latn"], direction: "ltr" },
  { tag: "ar", name: "árabe", text: "وضعت مريم المفتاح النحاسي قرب النافذة.", scripts: ["Arab"], direction: "rtl" },
  { tag: "ko", name: "coreano", text: "작은 배는 안개 속에서 천천히 항구를 떠났다.", scripts: ["Hang"], direction: "ltr" },
  { tag: "nl", name: "neerlandés", text: "De tuinman zette de lege potten onder het afdak.", scripts: ["Latn"], direction: "ltr" },
  { tag: "hi", name: "hindi", text: "पुरानी डायरी के पन्नों पर नीले फूल बने थे।", scripts: ["Deva"], direction: "ltr" },
  { tag: "bn", name: "bengalí", text: "বৃষ্টির পরে উঠোনে ছোট ছোট পায়ের ছাপ দেখা গেল।", scripts: ["Beng"], direction: "ltr" },
  { tag: "ur", name: "urdu", text: "کتاب کے درمیان ایک خشک پتا محفوظ تھا۔", scripts: ["Arab"], direction: "rtl" },
  { tag: "tr", name: "turco", text: "Kıyıdaki fener her akşam aynı saatte yanardı.", scripts: ["Latn"], direction: "ltr" },
  { tag: "pl", name: "polaco", text: "Na półce czekała drewniana szkatułka bez zamka.", scripts: ["Latn"], direction: "ltr" },
  { tag: "sv", name: "sueco", text: "Den sista färjan lämnade ön före solnedgången.", scripts: ["Latn"], direction: "ltr" },
  { tag: "fa", name: "persa", text: "در حیاط کوچک، گلدانی کنار در باقی مانده بود.", scripts: ["Arab"], direction: "rtl" },
  { tag: "id", name: "indonesio", text: "Penjaga museum mencatat nomor pada setiap kotak.", scripts: ["Latn"], direction: "ltr" },
  { tag: "vi", name: "vietnamita", text: "Chiếc đèn giấy treo trước hiên khẽ lay động.", scripts: ["Latn"], direction: "ltr" },
  { tag: "el", name: "griego", text: "Στο λιμάνι περίμενε ένα καράβι με λευκά πανιά.", scripts: ["Grek"], direction: "ltr" },
  { tag: "he", name: "hebreo", text: "המכתב האחרון נשאר סגור בתוך המגירה.", scripts: ["Hebr"], direction: "rtl" },
  { tag: "uk", name: "ucraniano", text: "На полиці стояла чашка з тріснутою ручкою.", scripts: ["Cyrl"], direction: "ltr" },
  { tag: "ro", name: "rumano", text: "În sertar se afla o cheie învelită într-o pânză.", scripts: ["Latn"], direction: "ltr" },
  { tag: "cs", name: "checo", text: "Za mostem začínala cesta vedoucí k mlýnu.", scripts: ["Latn"], direction: "ltr" },
  { tag: "th", name: "tailandés", text: "บนชั้นไม้มีตะเกียงเก่าวางอยู่ข้างหนังสือ", scripts: ["Thai"], direction: "ltr" },
  { tag: "da", name: "danés", text: "Fyrtårnet blinkede gennem regnen hele natten.", scripts: ["Latn"], direction: "ltr" },
  { tag: "no", name: "noruego", text: "En liten fugl bygde rede under takskjegget.", scripts: ["Latn"], direction: "ltr" },
  { tag: "ta", name: "tamil", text: "மழைக்குப் பிறகு தோட்டத்தில் புதிய இலைகள் முளைத்தன.", scripts: ["Taml"], direction: "ltr" }
];

function createOffsetMap(text) {
  const byteLength = Buffer.byteLength(text, "utf8");
  const checkpoints = [{ byteOffset: 0, utf16Offset: 0 }];
  let byteOffset = 0;
  let utf16Offset = 0;
  let lastCheckpointByteOffset = 0;

  while (utf16Offset < text.length) {
    const point = text.codePointAt(utf16Offset);
    assert.notEqual(point, undefined);
    const scalar = String.fromCodePoint(point);
    byteOffset += Buffer.byteLength(scalar, "utf8");
    utf16Offset += point > 0xffff ? 2 : 1;

    if (byteOffset - lastCheckpointByteOffset >= 4096) {
      checkpoints.push({ byteOffset, utf16Offset });
      lastCheckpointByteOffset = byteOffset;
    }
  }

  if (checkpoints.at(-1).byteOffset !== byteLength || checkpoints.at(-1).utf16Offset !== text.length) {
    checkpoints.push({ byteOffset: byteLength, utf16Offset: text.length });
  }

  return {
    version: 1,
    encoding: "utf-8",
    bomLength: 0,
    byteLength,
    textLengthUtf16: text.length,
    checkpointIntervalBytes: 4096,
    checkpoints
  };
}

function buildCanonicalDocument(sample) {
  const projectId = "runtime-30-" + sample.tag;
  const documentId = "runtime-30-document-" + sample.tag;
  const structural = segmentTextDocument({
    projectId,
    documentId,
    revision: 1,
    document: {
      fileName: sample.tag + ".txt",
      sourceFormat: "txt",
      text: sample.text,
      encoding: "utf-8",
      bom: "none"
    }
  });

  assert.equal(structural.status, "complete", sample.tag + ": lectura estructural");
  const byteLength = Buffer.byteLength(sample.text, "utf8");
  const built = buildCanonicalTextDocumentModel({
    projectId,
    documentId,
    revision: 1,
    document: {
      fileName: sample.tag + ".txt",
      sourceFormat: "txt",
      encoding: "utf-8",
      bom: "none",
      byteLength,
      textLengthUtf16: sample.text.length,
      text: sample.text,
      offsetMap: createOffsetMap(sample.text)
    },
    segmentation: structural
  });

  assert.equal(built.status, "complete", sample.tag + ": documento canónico");
  return built.model;
}

for (const sample of samples) {
  test("RUNTIME-30 integrado: " + sample.tag + " (" + sample.name + ")", () => {
    const document = buildCanonicalDocument(sample);
    const profile = profileUnicodeScriptAndDirection({
      projectId: document.identity.projectId,
      documentId: document.identity.documentId,
      revision: document.identity.revision,
      blockId: "language-body",
      startUtf16: 0,
      documentTextLengthUtf16: sample.text.length,
      text: sample.text
    });

    assert.equal(profile.status, "complete", sample.tag + ": perfil Unicode");
    assert.deepEqual(
      profile.writingSystem.scripts.map((script) => script.code),
      sample.scripts,
      sample.tag + ": escritura observada"
    );
    assert.equal(profile.direction.flow, sample.direction, sample.tag + ": dirección observada");
    assert.equal(profile.language.tag, "und", sample.tag + ": el perfil no debe inventar detección de idioma");

    for (const granularity of ["grapheme", "word", "sentence"]) {
      const result = segmentCanonicalDocumentLanguage({
        document,
        granularity,
        ...(granularity === "grapheme" ? {} : { languageTag: sample.tag })
      });
      assert.equal(result.status, "complete", sample.tag + ": " + granularity);
      assert.equal(result.coverage.terminalTextBlocks, 1, sample.tag + ": bloque terminal");
      assert.equal(result.coverage.processedBlocks, 1, sample.tag + ": bloque procesado");
      assert.equal(result.coverage.omittedBlocks, 0, sample.tag + ": sin bloques omitidos");
      assert.equal(result.coverage.uncoveredTextUnitsUtf16, 0, sample.tag + ": sin huecos");
      assert.equal(result.coverage.structuralCoverageComplete, true, sample.tag + ": cobertura estructural");
      assert.equal(result.segments.map((segment) => segment.text).join(""), sample.text,
        sample.tag + ": reconstrucción exacta de " + granularity);

      let expectedStart = 0;
      for (const segment of result.segments) {
        assert.equal(segment.startUtf16, expectedStart, sample.tag + ": offset inicial " + granularity);
        assert.equal(segment.endUtf16, segment.startUtf16 + segment.text.length,
          sample.tag + ": longitud UTF-16 " + granularity);
        assert.equal(segment.text, sample.text.slice(segment.startUtf16, segment.endUtf16),
          sample.tag + ": evidencia literal " + granularity);
        expectedStart = segment.endUtf16;
        assert.equal(segment.languageTag, granularity === "grapheme" ? "und" : sample.tag,
          sample.tag + ": locale del segmento " + granularity);
      }
      assert.equal(expectedStart, sample.text.length, sample.tag + ": cobertura final " + granularity);

      if (granularity === "grapheme") {
        assert.ok(result.segments.every((segment) => segment.kind === "grapheme"),
          sample.tag + ": clasificación de grafemas");
        assert.equal(result.language.scope, "language-neutral");
      } else {
        assert.equal(result.language.tag, sample.tag, sample.tag + ": locale declarado");
        assert.equal(result.language.scope, "single-locale");
        assert.equal(result.blocks[0].locales.length, 1, sample.tag + ": locale resuelto");
        assert.equal(result.blocks[0].locales[0].resolution, "exact",
          sample.tag + ": sin fallback silencioso del runtime");
        if (granularity === "sentence") {
          assert.ok(result.segments.every((segment) => segment.kind === "sentence"),
            sample.tag + ": clasificación de oraciones");
        }
      }
    }
  });
}

test("RUNTIME-30: catálogo de pruebas completo, único y en el orden oficial", () => {
  assert.equal(samples.length, 30);
  assert.equal(new Set(samples.map((sample) => sample.tag)).size, 30);
  assert.deepEqual(samples.map((sample) => sample.tag), [
    "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
    "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
    "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
  ]);
});
