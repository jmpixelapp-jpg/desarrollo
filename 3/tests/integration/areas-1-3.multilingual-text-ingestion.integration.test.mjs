import test from "node:test";
import assert from "node:assert/strict";
import {
  readTextDocument,
  segmentTextDocument,
  buildCanonicalTextDocumentModel,
  mapByteOffsetToUtf16,
  mapUtf16OffsetToByte
} from "../../../1/dist/index.js";
import { resolveLiteraryDocumentSnapshots } from "../../dist/literary-document-resolver.js";

const samples = [
  ["en", "The old house stood beside the river."],
  ["zh", "古老的房子矗立在河边。"],
  ["es", "La casa antigua estaba junto al río."],
  ["fr", "La vieille maison se tenait près de la rivière."],
  ["de", "Das alte Haus stand am Fluss."],
  ["ru", "Старый дом стоял у реки."],
  ["ja", "古い家は川のそばに建っていた。"],
  ["pt", "A casa antiga ficava junto ao rio."],
  ["it", "La vecchia casa sorgeva vicino al fiume."],
  ["ar", "كان المنزل القديم يقف بجانب النهر."],
  ["ko", "오래된 집은 강가에 서 있었다."],
  ["nl", "Het oude huis stond aan de rivier."],
  ["hi", "पुराना घर नदी के किनारे खड़ा था।"],
  ["bn", "পুরোনো বাড়িটি নদীর ধারে দাঁড়িয়ে ছিল।"],
  ["ur", "پرانا گھر دریا کے کنارے کھڑا تھا۔"],
  ["tr", "Eski ev nehrin yanında duruyordu."],
  ["pl", "Stary dom stał nad rzeką."],
  ["sv", "Det gamla huset stod vid floden."],
  ["fa", "خانه قدیمی کنار رودخانه ایستاده بود."],
  ["id", "Rumah tua itu berdiri di tepi sungai."],
  ["vi", "Ngôi nhà cũ nằm bên bờ sông."],
  ["el", "Το παλιό σπίτι στεκόταν δίπλα στο ποτάμι."],
  ["he", "הבית הישן עמד ליד הנהר."],
  ["uk", "Старий будинок стояв біля річки."],
  ["ro", "Casa veche stătea lângă râu."],
  ["cs", "Starý dům stál u řeky."],
  ["th", "บ้านเก่าตั้งอยู่ริมแม่น้ำ"],
  ["da", "Det gamle hus lå ved floden."],
  ["no", "Det gamle huset lå ved elven."],
  ["ta", "பழைய வீடு ஆற்றங்கரையில் நின்றது."]
];

test("reads real UTF-8 TXT bytes and preserves exact canonical text for all 30 language samples", async () => {
  assert.equal(samples.length, 30);
  assert.equal(new Set(samples.map(([language]) => language)).size, 30);

  for (const [language, sourceText] of samples) {
    const bytes = new TextEncoder().encode(sourceText);
    const read = readTextDocument({ fileName: language + ".txt", bytes });
    assert.equal(read.status, "complete", language);
    if (read.status !== "complete") continue;
    assert.equal(read.document.text, sourceText, language + " reader text");
    assert.equal(read.document.encoding, "utf-8", language + " encoding");

    const segmentation = segmentTextDocument({
      projectId: "multilingual-ingestion",
      documentId: "doc-" + language,
      revision: 1,
      document: read.document
    });
    assert.equal(segmentation.status, "complete", language);

    const canonical = buildCanonicalTextDocumentModel({
      projectId: "multilingual-ingestion",
      documentId: "doc-" + language,
      revision: 1,
      document: read.document,
      segmentation
    });
    assert.equal(canonical.status, "complete", language);
    if (canonical.status !== "complete") continue;
    assert.equal(canonical.model.text, sourceText, language + " canonical text");
    assert.equal(canonical.model.integrity.reconstructionExact, true, language);
    assert.equal(canonical.model.integrity.uncoveredUnitsUtf16, 0, language);
    assert.equal(canonical.model.source.offsetMap.textLengthUtf16, sourceText.length, language);

    const byteEnd = mapByteOffsetToUtf16(bytes, read.document.offsetMap, bytes.length);
    const utf16End = mapUtf16OffsetToByte(bytes, read.document.offsetMap, sourceText.length);
    assert.deepEqual(byteEnd, { status: "complete", offset: sourceText.length }, language + " byte→UTF-16");
    assert.deepEqual(utf16End, { status: "complete", offset: bytes.length }, language + " UTF-16→byte");

    const [snapshot] = await resolveLiteraryDocumentSnapshots({
      requestId: "actual-ingestion-" + language,
      projectId: "multilingual-ingestion",
      documentIds: ["doc-" + language],
      operation: "text-quality"
    }, () => [{
      projectId: "multilingual-ingestion",
      documentId: "doc-" + language,
      revision: 1,
      language,
      text: canonical.model.text,
      sourceFormat: "txt"
    }]);
    assert.equal(snapshot.text, sourceText, language + " Área 3 consumer");
  }
});

test("keeps mixed-script and non-BMP source text intact through the real UTF-8 reader", () => {
  const sourceText = "A😀e\u0301 | தமிழ் | ไทย | العربية | עברית | 漢字 | 👩‍👩‍👧‍👦";
  const bytes = new TextEncoder().encode(sourceText);
  const read = readTextDocument({ fileName: "mixed.txt", bytes });
  assert.equal(read.status, "complete");
  if (read.status !== "complete") return;
  assert.equal(read.document.text, sourceText);
  const end = mapByteOffsetToUtf16(bytes, read.document.offsetMap, bytes.length);
  assert.deepEqual(end, { status: "complete", offset: sourceText.length });
  assert.notEqual(read.document.text, sourceText.normalize("NFC"));
});
