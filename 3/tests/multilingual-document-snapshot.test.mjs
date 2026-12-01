import test from "node:test";
import assert from "node:assert/strict";
import { resolveLiteraryDocumentSnapshots } from "../dist/literary-document-resolver.js";

const languages = [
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

function request(documentIds = ["doc"]) {
  return {
    requestId: "multilingual-snapshot",
    projectId: "project-multilingual",
    documentIds,
    operation: "text-quality"
  };
}

test("accepts every one of the 30 catalogued base languages", async () => {
  assert.equal(languages.length, 30);
  assert.equal(new Set(languages.map(([language]) => language)).size, 30);

  for (const [language, text] of languages) {
    const [snapshot] = await resolveLiteraryDocumentSnapshots(
      request(),
      () => [{
        projectId: "project-multilingual",
        documentId: "doc",
        revision: 1,
        language,
        text,
        sourceFormat: "txt"
      }]
    );
    assert.equal(snapshot.language, language, language + " must be retained");
    assert.equal(snapshot.text, text, language + " text must remain exactly identical");
    assert.equal(snapshot.text.length, text.length, language + " UTF-16 length must remain stable");
  }
});

test("preserves mixed-script Unicode, combining marks, emoji and RTL controls without normalization", async () => {
  const source = "A😀e\u0301 | தமிழ் | ไทย | العربية | עברית | 漢字 | 👩‍👩‍👧‍👦";
  const [snapshot] = await resolveLiteraryDocumentSnapshots(
    request(),
    () => [{
      projectId: "project-multilingual",
      documentId: "doc",
      revision: 9,
      language: "und",
      text: source,
      sourceFormat: "epub"
    }]
  );

  assert.equal(snapshot.text, source);
  assert.equal(snapshot.text.length, source.length);
  for (const token of ["😀", "e\u0301", "தமிழ்", "ไทย", "العربية", "עברית", "漢字", "👩‍👩‍👧‍👦"]) {
    const start = source.indexOf(token);
    assert.notEqual(start, -1);
    assert.equal(snapshot.text.slice(start, start + token.length), token);
  }
  assert.notEqual(snapshot.text, source.normalize("NFC"));
});

test("rejects unknown language codes rather than silently falling back", async () => {
  for (const language of ["xx", "zh-Hans", "pt-BR", "mul", ""]) {
    await assert.rejects(
      resolveLiteraryDocumentSnapshots(request(), () => [{
        projectId: "project-multilingual",
        documentId: "doc",
        revision: 1,
        language,
        text: "Original",
        sourceFormat: "txt"
      }]),
      /idioma del snapshot/u,
      language || "(empty)"
    );
  }
});


test("round-trips serialized upstream snapshot fixtures without changing UTF-16 source offsets", async () => {
  const source = "😀e\\u0301 | தமிழ் | ไทย | العربية | עברית | 漢字 | 👩‍👩‍👧‍👦";
  const start = source.indexOf("e\\u0301");
  const end = start + "e\\u0301".length;
  const upstreamDto = {
    projectId: "project-serialized",
    documentId: "doc-serialized",
    revision: 12,
    language: "ta",
    text: source,
    sourceFormat: "txt"
  };
  const serializedFixture = JSON.stringify(upstreamDto);
  const parsedFixture = JSON.parse(serializedFixture);

  const [snapshot] = await resolveLiteraryDocumentSnapshots(
    {
      requestId: "serialized-upstream-fixture",
      projectId: "project-serialized",
      documentIds: ["doc-serialized"],
      operation: "text-quality"
    },
    () => [parsedFixture]
  );

  assert.equal(snapshot.text, source);
  assert.equal(snapshot.text.length, source.length);
  assert.equal(snapshot.text.slice(start, end), "e\\u0301");
  assert.equal(snapshot.text.slice(0, 2), "😀");
  assert.equal(snapshot.text.slice(-"👩‍👩‍👧‍👦".length), "👩‍👩‍👧‍👦");
  assert.equal(JSON.stringify(snapshot), JSON.stringify(upstreamDto));
});
