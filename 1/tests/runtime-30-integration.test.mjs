import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildCanonicalTextDocumentModel,
  LANGUAGE_CATALOG,
  profileUnicodeScriptAndDirection,
  segmentCanonicalDocumentLanguage,
  segmentTextDocument
} from "../dist/index.js";

const TEST_DIRECTORY = dirname(fileURLToPath(import.meta.url));

const DICTIONARY_REQUIRED_WORD_BASES = new Set(["zh", "ja", "th", "vi"]);
function expectedSegmentationStatus(tag, granularity) {
  return granularity === "word" && DICTIONARY_REQUIRED_WORD_BASES.has(String(tag).split("-")[0])
    ? "partial"
    : "complete";
}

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
      assert.equal(result.status, expectedSegmentationStatus(sample.tag, granularity), sample.tag + ": " + granularity);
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


const edgeSamples = [
  { tag: "en", name: "inglés", text: "The cafe\u0301's façade stood beside an old co-operative.", scripts: ["Latn"], direction: "ltr", mark: true },
  { tag: "zh", name: "chino mandarín", text: "臺灣的圖書館裡，讀者正在閱讀《春天的故事》。", scripts: ["Hani"], direction: "ltr" },
  { tag: "es", name: "español", text: "¿Dónde está el pingüino? ¡Aquí, junto al árbol y al cafe\u0301!", scripts: ["Latn"], direction: "ltr", mark: true },
  { tag: "fr", name: "francés", text: "L'œuvre paraît déjà étonnamment légère.", scripts: ["Latn"], direction: "ltr", mark: true },
  { tag: "de", name: "alemán", text: "Für größere Fußwege öffnet die Tür später.", scripts: ["Latn"], direction: "ltr" },
  { tag: "ru", name: "ruso", text: "Ёжик съел яблоко, а пчёлы улетели.", scripts: ["Cyrl"], direction: "ltr" },
  { tag: "ja", name: "japonés", text: "駅のカフェでコーヒーを飲み、新聞を読む。", scripts: ["Hani", "Hira", "Kana"], direction: "partially-determined" },
  { tag: "pt", name: "portugués", text: "A ação começou às três; ninguém sabia por quê.", scripts: ["Latn"], direction: "ltr" },
  { tag: "it", name: "italiano", text: "Perché l’idea è già così difficile?", scripts: ["Latn"], direction: "ltr" },
  { tag: "ar", name: "árabe", text: "هٰذَا كِتَابٌ جَدِيدٌ، وَفِيهِ مَعْلُومَاتٌ مُفِيدَةٌ.", scripts: ["Arab"], direction: "rtl", mark: true },
  { tag: "ko", name: "coreano", text: "한글 자모와 한글의 조합을 확인합니다.", scripts: ["Hang"], direction: "ltr" },
  { tag: "nl", name: "neerlandés", text: "De officiële enquête vroeg om één duidelijke uitleg.", scripts: ["Latn"], direction: "ltr" },
  { tag: "hi", name: "hindi", text: "कृपया क्षमा करें, विद्यालय के द्वार बंद हैं।", scripts: ["Deva"], direction: "ltr", mark: true },
  { tag: "bn", name: "bengalí", text: "ক্ষুদ্র পাখিটি উড়ে গিয়ে নতুন বাসায় ফিরল।", scripts: ["Beng"], direction: "ltr", mark: true },
  { tag: "ur", name: "urdu", text: "یہ ایک نَئی کِتاب ہے، جس میں اعراب بھی ہیں۔", scripts: ["Arab"], direction: "rtl", mark: true },
  { tag: "tr", name: "turco", text: "İğde ağacının gölgesinde üç çocuk gülüyordu.", scripts: ["Latn"], direction: "ltr" },
  { tag: "pl", name: "polaco", text: "Źdźbło trawy leżało między łąką a źródłem.", scripts: ["Latn"], direction: "ltr" },
  { tag: "sv", name: "sueco", text: "Återigen låg sjön stilla bakom de blå äppelträden.", scripts: ["Latn"], direction: "ltr" },
  { tag: "fa", name: "persa", text: "می‌خواهم واژه‌های فارسی را با نیم‌فاصله بررسی کنم؛ آموزشِ درست مهم است.", scripts: ["Arab"], direction: "rtl", mark: true },
  { tag: "id", name: "indonesio", text: "Ibu membeli kue lapis, lalu membaginya menjadi tiga.", scripts: ["Latn"], direction: "ltr" },
  { tag: "vi", name: "vietnamita", text: "Tiếng Việt có dấu: a\u0301, a\u0300, a\u0309, a\u0303, a\u0323.", scripts: ["Latn"], direction: "ltr", mark: true },
  { tag: "el", name: "griego", text: "Η γειτονιά άνοιξε νωρίς, παρότι έβρεχε.", scripts: ["Grek"], direction: "ltr" },
  { tag: "he", name: "hebreo", text: "שָׁלוֹם, הַסֵּפֶר נִשְׁאַר עַל הַשֻּׁלְחָן.", scripts: ["Hebr"], direction: "rtl", mark: true },
  { tag: "uk", name: "ucraniano", text: "Ґанок був тихий; їжак сховався під кущем.", scripts: ["Cyrl"], direction: "ltr" },
  { tag: "ro", name: "rumano", text: "Știința începe cu întrebări și răbdare.", scripts: ["Latn"], direction: "ltr" },
  { tag: "cs", name: "checo", text: "Příliš žluťoučký kůň úpěl ďábelské ódy.", scripts: ["Latn"], direction: "ltr" },
  { tag: "th", name: "tailandés", text: "เด็กผู้หญิงกำลังอ่านหนังสืออยู่ใต้ต้นไม้", scripts: ["Thai"], direction: "ltr", mark: true },
  { tag: "da", name: "danés", text: "Æbletræet står ved søen, og øen er grøn.", scripts: ["Latn"], direction: "ltr" },
  { tag: "no", name: "noruego", text: "Blåbær, fjell og sjø hører sammen.", scripts: ["Latn"], direction: "ltr" },
  { tag: "ta", name: "tamil", text: "தமிழ் எழுத்துகளில் உயிர், மெய், உயிர்மெய் வேறுபடுகின்றன.", scripts: ["Taml"], direction: "ltr", mark: true }
];

for (const sample of edgeSamples) {
  test("RUNTIME-30 casos difíciles: " + sample.tag + " (" + sample.name + ")", () => {
    const document = buildCanonicalDocument(sample);
    const profile = profileUnicodeScriptAndDirection({
      projectId: document.identity.projectId,
      documentId: document.identity.documentId,
      revision: document.identity.revision,
      blockId: "language-edge-body",
      startUtf16: 0,
      documentTextLengthUtf16: sample.text.length,
      text: sample.text
    });

    assert.equal(profile.status, "complete", sample.tag + ": perfil de escritura");
    assert.deepEqual(
      profile.writingSystem.scripts.map((script) => script.code),
      sample.scripts,
      sample.tag + ": script específico"
    );
    assert.equal(profile.direction.flow, sample.direction, sample.tag + ": flujo direccional");

    const graphemes = segmentCanonicalDocumentLanguage({ document, granularity: "grapheme" });
    assert.equal(graphemes.status, "complete", sample.tag + ": grafemas");
    assert.equal(graphemes.segments.map((part) => part.text).join(""), sample.text,
      sample.tag + ": grafemas reconstruyen la fuente");
    let graphemeCursor = 0;
    for (const part of graphemes.segments) {
      assert.equal(part.startUtf16, graphemeCursor, sample.tag + ": continuidad de grafemas");
      assert.equal(part.text, sample.text.slice(part.startUtf16, part.endUtf16),
        sample.tag + ": grafema ligado a su rango");
      graphemeCursor = part.endUtf16;
    }
    assert.equal(graphemeCursor, sample.text.length, sample.tag + ": fin de grafemas");
    if (sample.mark) {
      assert.ok(graphemes.segments.some((part) =>
        /\p{Letter}/u.test(part.text) && /\p{Mark}/u.test(part.text)),
        sample.tag + ": marcas combinantes conservadas con su base");
    }
    if (sample.tag === "ko") {
      assert.ok(graphemes.segments.some((part) => part.text.includes("한")) &&
        graphemes.segments.some((part) => part.text.includes("글")),
        "ko: cada secuencia de jamo silábico conserva su límite grapheme");
    }

    for (const granularity of ["word", "sentence"]) {
      const result = segmentCanonicalDocumentLanguage({
        document,
        granularity,
        languageTag: sample.tag
      });
      assert.equal(result.status, expectedSegmentationStatus(sample.tag, granularity), sample.tag + ": " + granularity);
      assert.equal(result.segments.map((part) => part.text).join(""), sample.text,
        sample.tag + ": reconstrucción " + granularity);
      assert.equal(result.coverage.uncoveredTextUnitsUtf16, 0);
      assert.equal(result.coverage.omittedBlocks, 0);
      assert.equal(result.blocks[0].locales[0].resolution, "exact",
        sample.tag + ": no usar locale de reemplazo");
    }
  });
}

test("RUNTIME-30 edge cases: contiene 30 idiomas únicos en el orden oficial", () => {
  assert.equal(edgeSamples.length, 30);
  assert.equal(new Set(edgeSamples.map((sample) => sample.tag)).size, 30);
  assert.deepEqual(edgeSamples.map((sample) => sample.tag), samples.map((sample) => sample.tag));
});


test("RUNTIME-30 integrado: conserva y audita controles bidi en texto mixto RTL/LTR", () => {
  const balancedText = "The margin note contains \u2067שלום\u2069 beside the map.";
  const balancedDocument = buildCanonicalDocument({
    tag: "en",
    name: "inglés con inserción hebrea",
    text: balancedText
  });
  const balancedProfile = profileUnicodeScriptAndDirection({
    projectId: balancedDocument.identity.projectId,
    documentId: balancedDocument.identity.documentId,
    revision: balancedDocument.identity.revision,
    blockId: "language-body",
    startUtf16: 0,
    documentTextLengthUtf16: balancedText.length,
    text: balancedText
  });

  assert.equal(balancedProfile.status, "complete");
  assert.equal(balancedProfile.direction.flow, "mixed");
  assert.equal(balancedProfile.direction.controlAudit.balanced, true);
  assert.equal(balancedProfile.direction.controlAudit.controlCount, 2);
  assert.equal(balancedProfile.direction.controlAudit.matchedPairCount, 1);
  assert.deepEqual(balancedProfile.direction.controlAudit.issues, []);
  assert.equal(balancedProfile.source.endUtf16, balancedText.length);

  const unbalancedText = "The margin note contains \u2067שלום without an isolate close.";
  const unbalancedDocument = buildCanonicalDocument({
    tag: "en",
    name: "inglés con isolate abierto",
    text: unbalancedText
  });
  const unbalancedProfile = profileUnicodeScriptAndDirection({
    projectId: unbalancedDocument.identity.projectId,
    documentId: unbalancedDocument.identity.documentId,
    revision: unbalancedDocument.identity.revision,
    blockId: "language-body",
    startUtf16: 0,
    documentTextLengthUtf16: unbalancedText.length,
    text: unbalancedText
  });

  assert.equal(unbalancedProfile.status, "complete");
  assert.equal(unbalancedProfile.direction.controlAudit.balanced, false);
  assert.equal(unbalancedProfile.direction.controlAudit.unclosedIsolateCount, 1);
  assert.equal(unbalancedProfile.direction.controlAudit.issues[0].startUtf16, unbalancedText.indexOf("\u2067"));
  assert.equal(unbalancedProfile.source.endUtf16, unbalancedText.length);
});

test("RUNTIME-97 integrado: ejecuta muestras propias de palabra y oración para cada tag regional", async () => {
  const draftFiles = [
    {
      granularity: "word",
      path: "../data/own-language-packs/drafts/word-segmentation-97-v0.1.0/samples.jsonl"
    },
    {
      granularity: "sentence",
      path: "../data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0/samples.jsonl"
    }
  ];
  const expectedTags = new Set(LANGUAGE_CATALOG.flatMap(entry => [entry.tag, ...entry.variants]));
  let totalRows = 0;
  const rowsPerTag = new Map();

  for (const draft of draftFiles) {
    const content = await readFile(resolve(TEST_DIRECTORY, draft.path), "utf8");
    const rows = content.trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
    assert.equal(rows.length, 194, draft.granularity + ": cantidad de muestras del registro");

    for (const row of rows) {
      const tag = row.variantTag;
      assert.ok(expectedTags.has(tag), draft.granularity + ": tag explícito admitido " + tag);
      const baseLanguage = row.baseLanguage ?? row.languageCode;
      assert.equal(row.languageTag, baseLanguage, draft.granularity + ": idioma base conservado");
      assert.equal(row.variantTag, tag, draft.granularity + ": variante coincide");
      assert.equal(row.goldStatus, "not-gold", draft.granularity + ": no promover borradores a gold");
      assert.equal(row.empiricalCorpusStatus, "not-empirical-corpus", draft.granularity + ": no declarar corpus empírico");
      assert.equal(row.packageIntegration, false, draft.granularity + ": borrador no integrado");
      assert.equal(typeof row.text, "string", draft.granularity + ": texto presente");
      assert.ok(row.text.length > 0, draft.granularity + ": texto no vacío");
      rowsPerTag.set(tag, (rowsPerTag.get(tag) ?? 0) + 1);
      totalRows++;

      const document = buildCanonicalDocument({ tag, text: row.text });
      for (const granularity of ["word", "sentence"]) {
        const result = segmentCanonicalDocumentLanguage({
          document,
          granularity,
          languageTag: tag
        });
        assert.equal(result.status, expectedSegmentationStatus(tag, granularity), tag + ": " + draft.granularity + " → " + granularity);
        assert.equal(result.coverage.terminalTextBlocks, 1, tag + ": bloque terminal");
        assert.equal(result.coverage.processedBlocks, 1, tag + ": bloque procesado");
        assert.equal(result.coverage.omittedBlocks, 0, tag + ": sin bloques omitidos");
        assert.equal(result.coverage.uncoveredTextUnitsUtf16, 0, tag + ": sin huecos UTF-16");
        assert.equal(result.coverage.structuralCoverageComplete, true, tag + ": cobertura íntegra");
        assert.equal(result.segments.map(segment => segment.text).join(""), row.text,
          tag + ": reconstrucción literal de " + granularity);
        assert.equal(result.blocks.length, 1, tag + ": un bloque de idioma");
        assert.equal(result.blocks[0].locales.length, 1, tag + ": locale único");
        assert.equal(result.blocks[0].locales[0].requestedTag, tag, tag + ": locale solicitado");
        assert.equal(result.blocks[0].locales[0].resolvedTag, tag, tag + ": locale resuelto");
        assert.equal(result.blocks[0].locales[0].resolution, "exact", tag + ": sin fallback");

        let expectedStart = 0;
        for (const segment of result.segments) {
          assert.equal(segment.startUtf16, expectedStart, tag + ": offset contiguo " + granularity);
          assert.equal(segment.endUtf16, segment.startUtf16 + segment.text.length, tag + ": ancho UTF-16");
          assert.equal(segment.text, row.text.slice(segment.startUtf16, segment.endUtf16),
            tag + ": tramo literal " + granularity);
          expectedStart = segment.endUtf16;
        }
        assert.equal(expectedStart, row.text.length, tag + ": cobertura final");
      }
    }
  }

  assert.equal(totalRows, 388, "194 muestras de palabra + 194 de oración");
  assert.equal(rowsPerTag.size, 97, "todos los tags tienen muestras regionales");
  for (const tag of expectedTags) {
    assert.equal(rowsPerTag.get(tag), 4, tag + ": dos muestras en cada familia");
  }
  assert.equal(LANGUAGE_CATALOG.length, 30);
});

test("RUNTIME-30 integrado: ejecuta los 97 tags catalogados sin fallback silencioso", () => {
  const targets = LANGUAGE_CATALOG.flatMap(entry =>
    [entry.tag, ...entry.variants].map(tag => ({ baseLanguage: entry.tag, tag }))
  );
  assert.equal(LANGUAGE_CATALOG.length, 30);
  assert.equal(targets.length, 97);
  assert.equal(new Set(targets.map(item => item.tag.toLowerCase())).size, 97);

  for (const entry of LANGUAGE_CATALOG) {
    const sample = samples.find(item => item.tag === entry.tag);
    assert.ok(sample, entry.tag + ": muestra de idioma base");
    const document = buildCanonicalDocument(sample);

    for (const tag of [entry.tag, ...entry.variants]) {
      for (const granularity of ["word", "sentence"]) {
        const result = segmentCanonicalDocumentLanguage({
          document,
          granularity,
          languageTag: tag
        });
        assert.equal(result.status, expectedSegmentationStatus(tag, granularity), tag + ": " + granularity);
        assert.equal(result.language.tag, tag, tag + ": tag declarado");
        assert.equal(result.coverage.uncoveredTextUnitsUtf16, 0, tag + ": sin huecos");
        assert.equal(result.coverage.omittedBlocks, 0, tag + ": sin bloques omitidos");
        assert.equal(result.segments.map(part => part.text).join(""), sample.text,
          tag + ": reconstrucción " + granularity);
        assert.equal(result.blocks.length, 1, tag + ": bloque procesado");
        assert.equal(result.blocks[0].locales.length, 1, tag + ": locale único");
        assert.equal(result.blocks[0].locales[0].requestedTag, tag, tag + ": tag solicitado");
        assert.equal(result.blocks[0].locales[0].resolvedTag, tag, tag + ": locale exacto");
        assert.equal(result.blocks[0].locales[0].resolution, "exact", tag + ": no fallback");
        let expectedStart = 0;
        for (const part of result.segments) {
          assert.equal(part.startUtf16, expectedStart, tag + ": offset contiguo " + granularity);
          assert.equal(part.endUtf16, part.startUtf16 + part.text.length, tag + ": ancho UTF-16");
          assert.equal(part.text, sample.text.slice(part.startUtf16, part.endUtf16),
            tag + ": tramo literal " + granularity);
          expectedStart = part.endUtf16;
        }
        assert.equal(expectedStart, sample.text.length, tag + ": cobertura final " + granularity);
      }
    }
  }
});


test("RUNTIME-30 integrado: informa overrides direccionales sin confundirlos con desbalance estructural", () => {
  const source = "The displayed file is report.txt. " + String.fromCodePoint(0x202e) + "gpj" + String.fromCodePoint(0x202c);
  const document = buildCanonicalDocument({
    tag: "en",
    name: "nombre con override bidi",
    text: source
  });
  const profile = profileUnicodeScriptAndDirection({
    projectId: document.identity.projectId,
    documentId: document.identity.documentId,
    revision: document.identity.revision,
    blockId: "language-body",
    startUtf16: 90,
    documentTextLengthUtf16: 90 + source.length,
    text: source
  });
  assert.equal(profile.status, "complete");
  const audit = profile.direction.controlAudit;
  assert.equal(audit.balanced, true);
  assert.equal(audit.overrideControlCount, 1);
  assert.deepEqual(audit.overrideControls, [{
    kind: "right-to-left-override",
    startUtf16: 90 + source.indexOf(String.fromCodePoint(0x202e)),
    endUtf16: 91 + source.indexOf(String.fromCodePoint(0x202e))
  }]);
  assert.equal(profile.source.endUtf16, 90 + source.length);
  assert.equal(profile.direction.limitation, "not-full-unicode-bidi-resolution");
});

test("RUNTIME-30 determinismo: la segmentación no delega en Intl.Segmenter del host", () => {
  const documents = samples.map(sample => ({
    sample,
    document: buildCanonicalDocument(sample)
  }));
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor?.configurable, "Intl.Segmenter debe poder aislarse durante esta regresión");

  Object.defineProperty(Intl, "Segmenter", {
    configurable: true,
    get() {
      throw new Error("El runtime no debe depender del ICU del host");
    }
  });

  try {
    for (const { sample, document } of documents) {
      for (const granularity of ["grapheme", "word", "sentence"]) {
        const result = segmentCanonicalDocumentLanguage({
          document,
          granularity,
          ...(granularity === "grapheme" ? {} : { languageTag: sample.tag })
        });
        assert.equal(
          result.status,
          expectedSegmentationStatus(sample.tag, granularity),
          sample.tag + ": " + granularity + " debe ejecutarse sin Intl.Segmenter"
        );
        assert.equal(result.segmenter, "project-owned", sample.tag + ": motor propio");
        assert.equal(
          result.segments.map(segment => segment.text).join(""),
          sample.text,
          sample.tag + ": reconstrucción íntegra sin ICU"
        );
      }
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

test("RUNTIME-30 abstención léxica: zh/ja/th/vi no inventan palabras sin léxico aprobado", () => {
  const dictionaryRequired = samples.filter(sample =>
    ["zh", "ja", "th", "vi"].includes(sample.tag)
  );
  assert.equal(dictionaryRequired.length, 4);

  for (const sample of dictionaryRequired) {
    const document = buildCanonicalDocument(sample);
    const result = segmentCanonicalDocumentLanguage({
      document,
      granularity: "word",
      languageTag: sample.tag
    });

    assert.equal(result.status, "partial", sample.tag + ": brecha léxica explícita");
    assert.equal(result.segmenter, "project-owned", sample.tag + ": motor propio");
    assert.equal(result.segments.map(segment => segment.text).join(""), sample.text,
      sample.tag + ": conserva el texto original");
    const lexicalSegments = result.segments.filter(segment => /[\\p{Letter}\\p{Mark}]/u.test(segment.text));
    assert.ok(lexicalSegments.length > 0, sample.tag + ": hay secuencias léxicas que evaluar");
    assert.ok(lexicalSegments.every(segment =>
      segment.kind === "other" && segment.isWordLike === false
    ), sample.tag + ": no convierte secuencias desconocidas en palabras");
    assert.ok(result.warnings.some(warning =>
      warning.includes("no hay léxico propio aprobado")
    ), sample.tag + ": explica por qué se abstiene");
  }
});
