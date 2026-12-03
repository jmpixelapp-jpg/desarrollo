import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  addCharacterNgramRecord,
  createCharacterNgramAccumulator,
  finalizeCharacterNgramModel
} from "../scripts/train-character-ngram-profiles.mjs";
import {
  createCharacterNgramProfileScorer,
  createCharacterNgramProfileJsonScorer,
  scoreCharacterNgramProfileEvidence,
  scoreCharacterNgramProfileJsonEvidence,
  sha256Utf8
} from "../dist/index.js";
import { LANGUAGE_CATALOG } from "../dist/language-catalog.js";

const TRAINING_ROWS = [
  ["en", "eng", "the quiet garden glows beside an old stone wall"],
  ["en", "eng", "the small lantern rests beside the garden gate"],
  ["en", "eng", "a silver key was hidden under the wooden table"],
  ["es", "spa", "la casa tranquila brilla junto al muro de piedra"],
  ["es", "spa", "una pequeña lámpara descansa junto a la puerta"],
  ["es", "spa", "la llave plateada estaba bajo la mesa de madera"],
  ["zh", "zho", "夜晚的花园里亮起了一盏小灯。"],
  ["zh", "zho", "小船沿着河流缓缓驶向远方。"],
  ["ja", "jpn", "夜の庭に小さな灯りがともった。"],
  ["ja", "jpn", "古い船は静かな海をゆっくり進んだ。"],
  ["th", "tha", "ในสวนยามค่ำคืนมีแสงไฟดวงเล็กส่องสว่าง"],
  ["th", "tha", "เรือลำน้อยแล่นผ่านแม่น้ำอย่างช้าๆ"],
  ["ta", "tam", "இரவு தோட்டத்தில் ஒரு சிறிய விளக்கு ஒளிர்ந்தது"],
  ["ta", "tam", "பழைய படகு அமைதியான ஆற்றில் சென்றது"],
  ["ur", "urd", "رات کے باغ میں ایک چھوٹی روشنی روشن ہوئی۔"],
  ["ur", "urd", "کشتی خاموش دریا کے ساتھ آہستہ آہستہ چلی"]
];

function makeProfile() {
  const accumulator = createCharacterNgramAccumulator();
  for (const [languageBase, sourceLanguageCode, text] of TRAINING_ROWS) {
    addCharacterNgramRecord(accumulator, {
      languageBase,
      sourceLanguageCode,
      text,
      source: "tatoeba",
      license: "CC0 1.0"
    });
  }
  const profile = finalizeCharacterNgramModel(accumulator, {
    alpha: 0.1,
    manifestSha256: "a".repeat(64)
  });
  const profileSha256 = createHash("sha256")
    .update(JSON.stringify(profile, null, 2) + "\n", "utf8")
    .digest("hex");
  return { profile, profileSha256 };
}

function makeFullCoverageProfile() {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  const accumulator = createCharacterNgramAccumulator();
  for (const language of LANGUAGE_CATALOG) {
    addCharacterNgramRecord(accumulator, {
      languageBase: language.tag,
      sourceLanguageCode: "eng",
      text: "synthetic coverage fixture for " + language.tag,
      source: "synthetic-contract-fixture",
      license: "CC0 1.0"
    });
  }
  const profile = finalizeCharacterNgramModel(accumulator, {
    alpha: 0.1,
    manifestSha256: "b".repeat(64)
  });
  const profileJson = JSON.stringify(profile, null, 2) + "\n";
  return { profile, profileJson, profileSha256: sha256Utf8(profileJson) };
}

function makeInput(profile, profileSha256, text, overrides = {}) {
  return {
    projectId: "ngram-evidence-project",
    documentId: "ngram-evidence-document",
    revision: 7,
    blockId: "block-000004",
    startUtf16: 120,
    text,
    profile,
    profileSha256,
    ...overrides
  };
}

test("SHA-256 UTF-8 puro coincide con los vectores públicos conocidos", () => {
  assert.equal(
    sha256Utf8(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  );
  assert.equal(
    sha256Utf8("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
  assert.equal(
    sha256Utf8("El faro 🌊"),
    createHash("sha256").update("El faro 🌊", "utf8").digest("hex")
  );
});

test("puntúa un bloque contra un perfil privado y devuelve candidatos sin asignar idioma", () => {
  const { profile, profileSha256 } = makeProfile();
  const text = "the quiet garden glows beside an old stone wall";
  const result = scoreCharacterNgramProfileEvidence(makeInput(profile, profileSha256, text));

  assert.equal(result.status, "partial", "a two-language profile must not claim complete 30-language coverage");
  assert.equal(result.scoring.sampled, false);
  assert.equal(result.scoring.profileCoversAllCataloguedLanguages, false);
  assert.ok(result.warnings.some(item => item.includes("sólo cubre 7/30")));
  assert.equal(result.language.tag, "und");
  assert.equal(result.language.status, "undetermined");
  assert.equal(result.language.decision, "not-performed");
  assert.equal(result.profile.modelSha256, profileSha256);
  assert.equal(result.profile.manifestSha256, "a".repeat(64));
  assert.equal(result.profile.languageCount, 7);
  assert.equal(result.profile.totalTrainingRecords, TRAINING_ROWS.length);
  assert.equal(typeof result.profile.trainingRuntime.node, "string");
  assert.ok(result.warnings.some(item => item.includes("Full Case Folding propios") && item.includes("Unicode 18.0.0")));
  assert.ok(result.warnings.some(item => item.includes("paridad Node/browser/WebView/Electron")));
  assert.equal(result.warnings.some(item => item.includes("usa datos del host")), false);
  assert.equal(result.scoring.calibrated, false);
  assert.equal(result.scoring.independentGoldValidation, false);
  assert.equal(result.scoring.probabilitiesProduced, false);
  assert.equal(result.scoring.languageAssignmentProduced, false);
  assert.equal(result.candidates[0].baseLanguage, "en");
  assert.ok(
    result.candidates[0].logLikelihoodScore > result.candidates[1].logLikelihoodScore,
    "the matching orthographic profile should rank above the unrelated fixture profile"
  );
  assert.equal(result.source.startUtf16, 120);
  assert.equal(result.source.endUtf16, 120 + text.length);
  assert.equal(result.source.textLengthUtf16, text.length);
  assert.equal(result.privacy.sourceTextStored, false);
  assert.equal(result.privacy.sourceTextPrinted, false);
  assert.equal(result.privacy.normalizedTextReturned, false);
  assert.equal(result.privacy.literalNgramsReturned, false);
  assert.equal(JSON.stringify(result).includes("quiet garden"), false);
  assert.ok(result.warnings.some(item => item.includes("no probabilidades")));
});

test("muestrea ventanas de forma determinista y marca la puntuación como partial", () => {
  const { profile, profileSha256 } = makeProfile();
  const text = "the quiet garden glows beside an old stone wall and the lantern rests nearby";
  const input = makeInput(profile, profileSha256, text, {
    limits: { maxWindowsPerOrder: 4 }
  });
  const first = scoreCharacterNgramProfileEvidence(input);
  const second = scoreCharacterNgramProfileEvidence(input);

  assert.equal(first.status, "partial");
  assert.equal(first.scoring.sampled, true);
  assert.ok(first.scoring.totalWindows > first.scoring.sampledWindows);
  for (const candidate of first.candidates) {
    for (const order of ["1", "2", "3"]) {
      assert.equal(candidate.perOrder[order].sampledWindows, 4, order + ": uses the complete sampling budget");
    }
  }
  assert.deepEqual(first.candidates, second.candidates);
  assert.ok(first.warnings.some(item => item.includes("muestreo uniforme")));
  assert.equal(first.language.tag, "und");
});

test("rechaza el perfil si el digest no coincide con los bytes JSON canónicos", () => {
  const { profile } = makeProfile();
  const result = scoreCharacterNgramProfileEvidence(
    makeInput(profile, "f".repeat(64), "the quiet garden glows beside an old stone wall")
  );
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "profile-digest-mismatch");
});

test("rechaza perfiles que no cumplen el contrato privado aunque su digest sea correcto", () => {
  const { profile } = makeProfile();
  const altered = structuredClone(profile);
  altered.privacy.rawSentencesStored = true;
  const digest = createHash("sha256")
    .update(JSON.stringify(altered, null, 2) + "\n", "utf8")
    .digest("hex");
  const result = scoreCharacterNgramProfileEvidence(
    makeInput(altered, digest, "the quiet garden glows beside an old stone wall")
  );
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "profile-privacy-contract-failed");
});

test("rechaza códigos de idioma fuera del catálogo incluso con un digest coherente", () => {
  const { profile } = makeProfile();
  const altered = structuredClone(profile);
  altered.languages[0].languageBase = "xx";
  const digest = createHash("sha256")
    .update(JSON.stringify(altered, null, 2) + "\n", "utf8")
    .digest("hex");
  const result = scoreCharacterNgramProfileEvidence(
    makeInput(altered, digest, "the quiet garden glows beside an old stone wall")
  );
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-profile-language-entry");
});

test("preserva rangos UTF-16 con emoji inicial y rechaza texto UTF-16 malformado", () => {
  const { profile, profileSha256 } = makeProfile();
  const text = "🌊 the quiet garden glows beside an old stone wall";
  const result = scoreCharacterNgramProfileEvidence(makeInput(profile, profileSha256, text, {
    startUtf16: 900
  }));
  assert.notEqual(result.status, "rejected");
  assert.equal(result.source.startUtf16, 900);
  assert.equal(result.source.endUtf16, 900 + text.length);
  assert.equal(result.source.textLengthUtf16, text.length);

  const malformed = scoreCharacterNgramProfileEvidence(
    makeInput(profile, profileSha256, "\uD800")
  );
  assert.equal(malformed.status, "rejected");
  assert.equal(malformed.error.code, "invalid-source");
});

test("rechaza límites excesivos y bloques fuera del presupuesto", () => {
  const { profile, profileSha256 } = makeProfile();
  const invalid = scoreCharacterNgramProfileEvidence(makeInput(
    profile, profileSha256, "the quiet garden", { limits: { maxWindowsPerOrder: 65_537 } }
  ));
  assert.equal(invalid.status, "rejected");
  assert.equal(invalid.error.code, "invalid-limits");

  const oversized = scoreCharacterNgramProfileEvidence(makeInput(
    profile, profileSha256, "a".repeat(32), { limits: { maxTextUnits: 1 } }
  ));
  assert.equal(oversized.status, "rejected");
  assert.equal(oversized.error.code, "text-budget-exceeded");
});

test("puntúa escrituras CJK, tailandesa, tamil y urdu sin asignar idioma ni devolver texto", () => {
  const { profile, profileSha256 } = makeProfile();
  const samples = [
    ["zh", "夜晚的花园里亮起了一盏小灯。"],
    ["ja", "夜の庭に小さな灯りがともった。"],
    ["th", "ในสวนยามค่ำคืนมีแสงไฟดวงเล็กส่องสว่าง"],
    ["ta", "இரவு தோட்டத்தில் ஒரு சிறிய விளக்கு ஒளிர்ந்தது"],
    ["ur", "رات کے باغ میں ایک چھوٹی روشنی روشن ہوئی۔"]
  ];
  for (const [language, text] of samples) {
    const result = scoreCharacterNgramProfileEvidence(makeInput(profile, profileSha256, text));
    assert.equal(result.status, "partial", language + ": profile is only a subset of the 30-language catalog");
    assert.equal(result.language.tag, "und", language + ": no assignment");
    assert.equal(result.scoring.profileCoversAllCataloguedLanguages, false);
    assert.ok(result.candidates.some(candidate =>
      candidate.baseLanguage === language && Number.isFinite(candidate.logLikelihoodScore)
    ), language + ": finite orthographic score");
    assert.equal(result.source.endUtf16, result.source.startUtf16 + text.length);
    assert.equal(JSON.stringify(result).includes(text), false, language + ": source text is not returned");
    assert.equal(result.privacy.literalNgramsReturned, false, language + ": literal grams are not returned");
  }
});

test("consume the exact private profile JSON artifact with a verified SHA-256", () => {
  const { profile } = makeProfile();
  const profileJson = JSON.stringify(profile, null, 2) + "\n";
  const profileSha256 = sha256Utf8(profileJson);
  const text = "the quiet garden glows beside an old stone wall";
  const result = scoreCharacterNgramProfileJsonEvidence({
    projectId: "ngram-json-project",
    documentId: "ngram-json-document",
    revision: 1,
    blockId: "json-block",
    startUtf16: 64,
    text,
    profileJson,
    profileSha256
  });
  assert.equal(result.status, "partial", "the fixture profile covers only 7/30 catalogued languages");
  assert.equal(result.profile.modelSha256, profileSha256);
  assert.equal(result.language.tag, "und");
  assert.equal(result.privacy.sourceTextStored, false);
  assert.equal(JSON.stringify(result).includes(text), false);
});

test("rejects modified profile JSON before parsing when its original digest is supplied", () => {
  const { profile } = makeProfile();
  const profileJson = JSON.stringify(profile, null, 2) + "\n";
  const result = scoreCharacterNgramProfileJsonEvidence({
    projectId: "ngram-json-project",
    documentId: "ngram-json-document",
    revision: 1,
    blockId: "json-block",
    startUtf16: 0,
    text: "the quiet garden",
    profileJson: profileJson + " ",
    profileSha256: sha256Utf8(profileJson)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "profile-digest-mismatch");
});

test("rejects non-canonical but self-hashed profile JSON", () => {
  const { profile } = makeProfile();
  const profileJson = JSON.stringify(profile, null, 2) + "\n";
  const nonCanonicalJson = " " + profileJson;
  const result = scoreCharacterNgramProfileJsonEvidence({
    projectId: "ngram-json-project",
    documentId: "ngram-json-document",
    revision: 1,
    blockId: "json-block",
    startUtf16: 0,
    text: "the quiet garden",
    profileJson: nonCanonicalJson,
    profileSha256: sha256Utf8(nonCanonicalJson)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "profile-json-not-canonical");
});

test("perfil completo de 30 idiomas devuelve cobertura técnica complete sin asignar idioma", () => {
  const { profile, profileJson, profileSha256 } = makeFullCoverageProfile();
  const result = scoreCharacterNgramProfileJsonEvidence({
    projectId: "ngram-full-coverage-project",
    documentId: "ngram-full-coverage-document",
    revision: 2,
    blockId: "all-30-block",
    startUtf16: 14,
    text: "the quiet garden glows beside an old stone wall",
    profileJson,
    profileSha256
  });

  assert.equal(result.status, "complete");
  assert.equal(result.profile.languageCount, 30);
  assert.equal(result.scoring.profileCoversAllCataloguedLanguages, true);
  assert.equal(result.scoring.sampled, false);
  assert.equal(result.candidates.length, 30);
  assert.equal(new Set(result.candidates.map(candidate => candidate.baseLanguage)).size, 30);
  assert.equal(result.language.tag, "und");
  assert.equal(result.language.status, "undetermined");
  assert.equal(result.scoring.calibrated, false);
  assert.equal(result.scoring.probabilitiesProduced, false);
  assert.equal(result.scoring.languageAssignmentProduced, false);
  assert.equal(result.privacy.sourceTextStored, false);
});


test("el scorer n-grama contiene getters y proxies hostiles sin filtrar excepciones", () => {
  const { profile, profileSha256 } = makeProfile();
  const valid = makeInput(profile, profileSha256, "the quiet garden");
  Object.defineProperty(valid, "profile", {
    enumerable: true,
    get() { throw new Error("private model accessor"); }
  });
  const getterResult = scoreCharacterNgramProfileEvidence(valid);
  assert.equal(getterResult.status, "rejected");
  assert.equal(getterResult.error.code, "invalid-input");
  assert.equal(getterResult.error.message.includes("private model accessor"), false);

  const objectProxy = new Proxy({}, {
    get(_target, property) {
      if (property === "projectId") throw new Error("ngram object proxy");
      return undefined;
    }
  });
  const objectProxyResult = scoreCharacterNgramProfileEvidence(objectProxy);
  assert.equal(objectProxyResult.status, "rejected");
  assert.equal(objectProxyResult.error.code, "invalid-input");

  const jsonProxy = new Proxy({}, {
    get(_target, property) {
      if (property === "profileJson") throw new Error("ngram json proxy");
      return undefined;
    }
  });
  const jsonProxyResult = scoreCharacterNgramProfileJsonEvidence(jsonProxy);
  assert.equal(jsonProxyResult.status, "rejected");
  assert.equal(jsonProxyResult.error.code, "invalid-input");
});


test("la sesión de scorer valida el perfil una vez y reutiliza su snapshot para varios fragmentos", () => {
  const { profile, profileSha256 } = makeProfile();
  const session = createCharacterNgramProfileScorer({ profile, profileSha256 });
  assert.equal(session.status, "ready");
  assert.equal(session.profile.modelSha256, profileSha256);
  assert.equal(session.profile.languageCount, 7);

  const firstText = "the quiet garden glows beside a stone wall";
  const secondText = "una pequeña lámpara junto a la puerta";
  const first = session.scoreBlock({
    projectId: "incremental-book",
    documentId: "chapter-1",
    revision: 4,
    blockId: "paragraph-1",
    startUtf16: 0,
    text: firstText
  });
  const second = session.scoreBlock({
    projectId: "incremental-book",
    documentId: "chapter-1",
    revision: 4,
    blockId: "paragraph-2",
    startUtf16: firstText.length + 1,
    text: secondText
  });
  assert.notEqual(first.status, "rejected");
  assert.notEqual(second.status, "rejected");
  assert.equal(first.source.blockId, "paragraph-1");
  assert.equal(second.source.blockId, "paragraph-2");
  assert.equal(first.language.tag, "und");
  assert.equal(second.language.tag, "und");
  assert.equal(first.profile.modelSha256, profileSha256);
  assert.equal(second.profile.modelSha256, profileSha256);

  // The validated snapshot is independent from the caller-owned mutable object.
  profile.totalRecords += 1;
  const third = session.scoreBlock({
    projectId: "incremental-book",
    documentId: "chapter-1",
    revision: 5,
    blockId: "paragraph-3",
    startUtf16: firstText.length + secondText.length + 2,
    text: "the lantern rests by the gate"
  });
  assert.notEqual(third.status, "rejected");
  assert.equal(third.profile.totalTrainingRecords, TRAINING_ROWS.length);

  const invalidBlock = session.scoreBlock(new Proxy({}, {
    get(_target, property) {
      if (property === "projectId") throw new Error("session block proxy");
      return undefined;
    }
  }));
  assert.equal(invalidBlock.status, "rejected");
  assert.equal(invalidBlock.error.code, "invalid-input");
});

test("la sesión rechaza perfiles antes de exponer el método incremental", () => {
  const { profile, profileSha256 } = makeProfile();
  const invalid = createCharacterNgramProfileScorer({
    profile,
    profileSha256: "0".repeat(64)
  });
  assert.equal(invalid.status, "rejected");
  assert.equal(invalid.error.code, "profile-digest-mismatch");
});


test("la sesión y el scorer de un solo bloque conservan los mismos puntajes default/Turkic", () => {
  const { profile, profileSha256 } = makeFullCoverageProfile();
  const text = "I İ ı i İstanbul; naïve straße and 東京.";
  const startUtf16 = 74;
  const direct = scoreCharacterNgramProfileEvidence(
    makeInput(profile, profileSha256, text, { startUtf16 })
  );
  const session = createCharacterNgramProfileScorer({ profile, profileSha256 });
  assert.equal(session.status, "ready");
  const incremental = session.scoreBlock({
    projectId: "ngram-evidence-project",
    documentId: "ngram-evidence-document",
    revision: 7,
    blockId: "block-000004",
    startUtf16,
    text
  });
  assert.equal(direct.status, "complete");
  assert.equal(incremental.status, "complete");
  assert.deepEqual(incremental.candidates, direct.candidates);
  assert.deepEqual(incremental.scoring, direct.scoring);
  assert.equal(incremental.source.startUtf16, startUtf16);
  assert.equal(incremental.source.endUtf16, startUtf16 + text.length);
  assert.equal(incremental.language.tag, "und");
});


test("la sesión JSON valida el artefacto exacto una vez y puntúa fragmentos sin reparsear el modelo", () => {
  const { profileJson, profileSha256 } = makeFullCoverageProfile();
  const session = createCharacterNgramProfileJsonScorer({ profileJson, profileSha256 });
  assert.equal(session.status, "ready");
  assert.equal(session.profile.modelSha256, profileSha256);
  assert.equal(session.profile.languageCount, 30);

  const text = "I İ ı i İstanbul; la lumière brille dans le jardin.";
  const first = session.scoreBlock({
    projectId: "private-json-session",
    documentId: "chapter-a",
    revision: 2,
    blockId: "paragraph-a",
    startUtf16: 0,
    text
  });
  const second = session.scoreBlock({
    projectId: "private-json-session",
    documentId: "chapter-a",
    revision: 2,
    blockId: "paragraph-b",
    startUtf16: text.length + 1,
    text: "夜の庭に小さな灯りがともった。"
  });
  assert.equal(first.status, "complete");
  assert.equal(second.status, "complete");
  assert.equal(first.profile.modelSha256, profileSha256);
  assert.equal(second.profile.languageCount, 30);
  assert.equal(first.language.tag, "und");
  assert.equal(second.language.tag, "und");

  const tampered = createCharacterNgramProfileJsonScorer({
    profileJson: profileJson + " ",
    profileSha256
  });
  assert.equal(tampered.status, "rejected");
  assert.equal(tampered.error.code, "profile-digest-mismatch");

  const hostile = createCharacterNgramProfileJsonScorer(new Proxy({}, {
    get(_target, property) {
      if (property === "profileJson") throw new Error("private JSON getter");
      return undefined;
    }
  }));
  assert.equal(hostile.status, "rejected");
  assert.equal(hostile.error.code, "invalid-input");
});


test("la fábrica JSON exige canonicalidad aunque la huella del JSON alternativo sea válida", () => {
  const { profile } = makeFullCoverageProfile();
  const nonCanonicalJson = JSON.stringify(profile);
  const result = createCharacterNgramProfileJsonScorer({
    profileJson: nonCanonicalJson,
    profileSha256: sha256Utf8(nonCanonicalJson)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "profile-json-not-canonical");
});


test("la fábrica JSON captura una sola vez el digest de un objeto con getter mutable", () => {
  const { profileJson, profileSha256 } = makeFullCoverageProfile();
  let reads = 0;
  const input = new Proxy({
    profileJson,
    limits: undefined
  }, {
    get(target, property, receiver) {
      if (property === "profileSha256") {
        reads++;
        return reads === 1 ? profileSha256 : "0".repeat(64);
      }
      return Reflect.get(target, property, receiver);
    }
  });
  const result = createCharacterNgramProfileJsonScorer(input);
  assert.equal(reads, 1);
  assert.equal(result.status, "ready");
  assert.equal(result.profile.modelSha256, profileSha256);
});
