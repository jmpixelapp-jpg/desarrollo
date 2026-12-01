import test from "node:test";
import assert from "node:assert/strict";
import { validateLanguageCorpusJsonl } from "../dist/language-corpus-jsonl.js";
import { listLanguageCatalog } from "../dist/language-catalog.js";

const base = {
  baseLanguage: "en",
  targetVariantTags: ["en"],
  family: "literary-corpus"
};

function record(overrides = {}) {
  return {
    schemaVersion: "1.0.0",
    documentId: "doc-001",
    variantTag: "en",
    script: "Latn",
    direction: "ltr",
    genre: "narrative",
    sourceId: "source-001",
    sourceOwnerId: "owner-001",
    rightsGrantReference: "rights:agreement-001",
    sourceOrigin: "original",
    recordKind: "single-language",
    goldBaseLanguages: ["en"],
    rightsBasis: "author-owned",
    dataClassification: "owned-nonpersonal",
    piiDisposition: "none-identified",
    sourceAvailable: true,
    rightsStatus: "approved",
    rightsReviewReference: "rights-review:001",
    privacyStatus: "approved",
    privacyReviewReference: "privacy-review:001",
    goldReviewStatus: "pending",
    goldAdjudicated: false,
    partition: "development",
    text: "A distinct original English passage.",
    ...overrides
  };
}

function corpus(records) {
  return records.map((item) => JSON.stringify(item)).join("\n") + "\n";
}

function minimumRecords(variantTag = "en", prefix = variantTag) {
  return [
    record({
      documentId: prefix + "-train-001",
      variantTag,
      sourceId: prefix + "-source-train",
      sourceOwnerId: prefix + "-owner-train",
      genre: "narrative",
      partition: "development",
      text: prefix + " original training passage."
    }),
    record({
      documentId: prefix + "-validation-001",
      variantTag,
      sourceId: prefix + "-source-validation",
      sourceOwnerId: prefix + "-owner-validation",
      genre: "dialogue",
      partition: "validation",
      text: prefix + " original validation passage."
    }),
    record({
      documentId: prefix + "-test-001",
      variantTag,
      sourceId: prefix + "-source-test",
      sourceOwnerId: prefix + "-owner-test",
      genre: "narrative",
      partition: "test",
      text: prefix + " original test passage."
    })
  ];
}

test("valida inventario real por documento y calcula cobertura train/validation/test", () => {
  const result = validateLanguageCorpusJsonl({
    ...base,
    text: corpus(minimumRecords())
  });
  assert.equal(result.status, "valid");
  assert.equal(result.documentCount, 3);
  assert.equal(result.independentSourceCount, 3);
  assert.equal(result.perVariant[0].distinctSourceOwnerCount, 3);
  assert.equal(result.genreCount, 2);
  assert.equal(result.testDocumentCount, 1);
  assert.deepEqual(result.variantTags, ["en"]);
  assert.deepEqual(result.targetVariantTags, ["en"]);
  assert.equal(result.perVariant.length, 1);
  assert.equal(result.perVariant[0].developmentDocumentCount, 1);
  assert.equal(result.perVariant[0].validationDocumentCount, 1);
  assert.equal(result.perVariant[0].testDocumentCount, 1);
  assert.equal(result.documents.length, 3);
  const document = result.documents[0];
  assert.equal(document.recordId, "en-train-001");
  assert.equal(document.sourceDocumentId, "en-train-001");
  assert.equal(document.sourceOrigin, "original");
  assert.equal(document.recordKind, "single-language");
  assert.equal(document.goldReviewStatus, "pending");
  assert.equal(document.goldAdjudicated, false);
  assert.equal(document.sourceDigestStatus, "verified");
  assert.equal(document.canonicalDigestStatus, "verified");
  assert.equal(document.extractionStatus, "complete");
  assert.equal(document.sourceSha256, document.canonicalTextSha256);
  assert.equal(document.sourceByteLength, document.canonicalTextUtf8ByteLength);
  assert.ok(document.sourceByteLength > 0);
  assert.ok(document.canonicalTextLengthUtf16 > 0);
  assert.ok(document.snapshotReference.includes(document.recordId));
  assert.equal(result.direction, "ltr");
  assert.deepEqual(result.observedScripts, ["Latn"]);
});

test("exige muestras completas para cada variante objetivo sin extrapolar cobertura", () => {
  const records = minimumRecords("en");
  const result = validateLanguageCorpusJsonl({
    ...base,
    targetVariantTags: ["en", "en-GB"],
    text: corpus(records)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "variant-corpus-below-minimum");
  assert.equal(result.error.variantTag, "en-GB");
});

test("calcula variantes realmente presentes y evita que se declaren variantes ausentes", () => {
  const records = [...minimumRecords("en"), ...minimumRecords("en-GB", "gb")];
  const result = validateLanguageCorpusJsonl({
    ...base,
    targetVariantTags: ["en", "en-GB"],
    text: corpus(records)
  });
  assert.equal(result.status, "valid");
  assert.deepEqual(result.variantTags, ["en", "en-GB"]);
  assert.equal(result.perVariant.length, 2);
  assert.equal(result.documentCount, 6);
});

test("rechaza una fuente que se reparte entre train y validation", () => {
  const records = minimumRecords();
  records[1] = { ...records[1], sourceId: records[0].sourceId };
  const result = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "source-split-leakage");
});

test("rechaza texto duplicado aunque los IDs y particiones sean diferentes", () => {
  const records = minimumRecords();
  records[2] = { ...records[2], text: records[0].text };
  const result = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "duplicate-document-text");
});

test("rechaza identificadores repetidos", () => {
  const records = minimumRecords();
  records[2] = { ...records[2], documentId: records[0].documentId };
  const result = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "duplicate-document-id");
});

test("rechaza etiquetas de idioma ajenas, no catalogadas o variantes no objetivo", () => {
  for (const variantTag of ["pt-BR", "en-AU", "not-a-tag"]) {
    const records = minimumRecords();
    records[0] = { ...records[0], variantTag };
    const result = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "unsupported-document-variant", variantTag);
  }
});

test("rechaza particiones incompletas y menos de tres fuentes por variante", () => {
  const noTest = minimumRecords().slice(0, 2);
  const first = validateLanguageCorpusJsonl({ ...base, text: corpus(noTest) });
  assert.equal(first.status, "rejected");
  assert.equal(first.error.code, "variant-corpus-below-minimum");

  const repeatedSource = minimumRecords().map((item) => ({ ...item, sourceId: "same-source" }));
  const second = validateLanguageCorpusJsonl({ ...base, text: corpus(repeatedSource) });
  assert.equal(second.status, "rejected");
  assert.equal(second.error.code, "source-split-leakage");
});

test("exige una referencia de derechos para cada documento", () => {
  const records = minimumRecords();
  records[0] = { ...records[0], rightsGrantReference: "" };
  const result = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "missing-document-rights-reference");
});

test("diálogo requiere al menos dos turnos por documento", () => {
  const records = minimumRecords().map((item) => ({ ...item, turnCount: 2 }));
  records[1] = { ...records[1], turnCount: 1 };
  const result = validateLanguageCorpusJsonl({
    ...base,
    family: "dialogue-corpus",
    text: corpus(records)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "dialogue-turn-evidence-missing");
});

test("gold requiere anotación, evidencia y adjudicación por documento", () => {
  const records = minimumRecords().map((item) => ({
    ...item,
    goldReviewStatus: "approved",
    goldReviewReference: "gold-review:" + item.documentId,
    goldReviewerReferences: ["reviewer:a", "reviewer:b"],
    goldAdjudicated: true,
    annotation: { sentenceType: "declarative" },
    annotationEvidenceReference: "review:gold-doc",
    adjudicationReference: "adjudication:gold"
  }));
  records[2] = { ...records[2], adjudicationReference: "" };
  const result = validateLanguageCorpusJsonl({
    ...base,
    family: "gold-evaluation",
    text: corpus(records)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "gold-document-adjudication-missing");
});

test("tolera CRLF y una última línea sin salto final sin cambiar el corpus", () => {
  const text = corpus(minimumRecords()).trimEnd().replaceAll("\n", "\r\n");
  const result = validateLanguageCorpusJsonl({ ...base, text });
  assert.equal(result.status, "valid");
  assert.equal(result.documentCount, 3);
});

test("rechaza líneas vacías, JSON malformado y Unicode no bien formado", () => {
  assert.equal(validateLanguageCorpusJsonl({ ...base, text: "\n" }).error.code, "blank-corpus-line");
  assert.equal(validateLanguageCorpusJsonl({ ...base, text: "{bad}\n" }).error.code, "invalid-jsonl-record");
  const records = minimumRecords();
  records[0] = { ...records[0], text: "\uD800" };
  const result = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-document-text");
});

test("rechaza contenido vacío y variantes objetivo no canónicas", () => {
  assert.equal(validateLanguageCorpusJsonl({ ...base, text: "" }).error.code, "corpus-text-out-of-bounds");
  const result = validateLanguageCorpusJsonl({
    ...base,
    targetVariantTags: ["en-AF"],
    text: corpus(minimumRecords("en-AF"))
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-target-variant");
});

test("rechaza traducciones, clasificación sintética y datos sin revisión de derechos o privacidad", () => {
  const records = minimumRecords();
  records[0] = { ...records[0], sourceOrigin: "translated" };
  const translated = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
  assert.equal(translated.status, "rejected");
  assert.equal(translated.error.code, "source-not-original");

  const synthetic = minimumRecords();
  synthetic[0] = { ...synthetic[0], rightsBasis: "synthetic", dataClassification: "synthetic" };
  const notOwned = validateLanguageCorpusJsonl({ ...base, text: corpus(synthetic) });
  assert.equal(notOwned.status, "rejected");
  assert.equal(notOwned.error.code, "rights-basis-not-owned");

  const unreviewed = minimumRecords();
  unreviewed[0] = { ...unreviewed[0], privacyStatus: "pending" };
  const noPrivacyReview = validateLanguageCorpusJsonl({ ...base, text: corpus(unreviewed) });
  assert.equal(noPrivacyReview.status, "rejected");
  assert.equal(noPrivacyReview.error.code, "rights-privacy-or-source-not-approved");
});

test("distingue al proveedor de la fuente y al titular de derechos", () => {
  const records = minimumRecords();
  records[0] = { ...records[0], sourceId: "provider-a", sourceOwnerId: "rights-owner-a" };
  records[1] = { ...records[1], sourceId: "provider-b", sourceOwnerId: "rights-owner-b" };
  records[2] = { ...records[2], sourceId: "provider-c", sourceOwnerId: "rights-owner-a" };
  const result = validateLanguageCorpusJsonl({ ...base, text: corpus(records) });
  assert.equal(result.status, "valid");
  assert.equal(result.perVariant[0].distinctSourceOwnerCount, 2);
});

test("gold no pasa sin dos revisores y adjudicación expresa", () => {
  const records = minimumRecords().map((item) => ({
    ...item,
    goldReviewStatus: "approved",
    goldReviewReference: "gold-review",
    goldReviewerReferences: ["reviewer:a"],
    goldAdjudicated: true,
    annotation: { label: "sentence" },
    annotationEvidenceReference: "annotation:evidence",
    adjudicationReference: "adjudication:evidence"
  }));
  const result = validateLanguageCorpusJsonl({ ...base, family: "gold-evaluation", text: corpus(records) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "gold-document-adjudication-missing");
});

test("no permite que una misma fuente se distribuya entre particiones al cambiar de variante", () => {
  const records = [...minimumRecords("en"), ...minimumRecords("en-GB", "gb")];
  records[4] = {
    ...records[4],
    sourceId: "en-source-train",
    sourceOwnerId: "en-owner-train"
  };
  const result = validateLanguageCorpusJsonl({
    ...base,
    targetVariantTags: ["en", "en-GB"],
    text: corpus(records)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "source-split-leakage");
});

test("no permite que una misma fuente cambie su titular de derechos entre variantes", () => {
  const records = [...minimumRecords("en"), ...minimumRecords("en-GB", "gb")];
  records[3] = {
    ...records[3],
    sourceId: "en-source-train",
    sourceOwnerId: "different-owner"
  };
  const result = validateLanguageCorpusJsonl({
    ...base,
    targetVariantTags: ["en", "en-GB"],
    text: corpus(records)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "source-owner-inconsistent");
});

test("evalúa duplicados de texto dentro de cada variante sin confundir textos iguales entre variantes", () => {
  const english = minimumRecords("en");
  const british = minimumRecords("en-GB", "gb").map((item, index) => ({
    ...item,
    text: english[index].text
  }));
  const result = validateLanguageCorpusJsonl({
    ...base,
    targetVariantTags: ["en", "en-GB"],
    text: corpus([...english, ...british])
  });
  assert.equal(result.status, "valid");
  assert.equal(result.documentCount, 6);
});

test("valida las escrituras declaradas en los 30 idiomas sin confundir idioma con script", () => {
  const samples = {
    Latn: "a", Cyrl: "я", Grek: "α", Arab: "ع", Hebr: "א",
    Hani: "中", Hira: "あ", Kana: "ア", Hang: "한", Deva: "अ",
    Beng: "অ", Thai: "ก", Taml: "அ"
  };
  const languages = listLanguageCatalog();
  assert.equal(languages.length, 30);
  for (const entry of languages) {
    const script = entry.scripts[0];
    const character = samples[script];
    assert.ok(character, entry.tag + " must have a test character for " + script);
    const records = ["development", "validation", "test"].map((partition, index) =>
      record({
        documentId: entry.tag + "-" + partition,
        variantTag: entry.tag,
        goldBaseLanguages: [entry.tag],
        script,
        direction: entry.defaultDirection,
        genre: index === 1 ? "dialogue" : "narrative",
        sourceId: entry.tag + "-source-" + index,
        sourceOwnerId: entry.tag + "-owner-" + index,
        partition,
        text: "Original " + entry.tag + " specimen " + character + " " + index
      })
    );
    const result = validateLanguageCorpusJsonl({
      baseLanguage: entry.tag,
      targetVariantTags: [entry.tag],
      family: "literary-corpus",
      text: corpus(records)
    });
    assert.equal(result.status, "valid", entry.tag + ": " + (result.status === "rejected" ? result.error.code : ""));
    if (result.status === "valid") {
      assert.deepEqual(result.perVariant[0].observedScripts, [script], entry.tag);
    }
  }
});

test("rechaza escrituras incompatibles con el perfil del idioma, aunque estén presentes en el texto", () => {
  const records = minimumRecords().map((item) => ({
    ...item,
    script: "Arab",
    direction: "rtl",
    text: "نص عربي صحيح " + item.documentId
  }));
  const result = validateLanguageCorpusJsonl({
    ...base,
    text: corpus(records)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "script-not-supported-by-language");
});

test("rechaza texto que no contiene la escritura declarada y dirección RTL incompatible", () => {
  const noScript = minimumRecords().map((item) => ({
    ...item,
    text: "نص عربي لا يحتوي على لاتينية " + item.documentId
  }));
  const scriptMismatch = validateLanguageCorpusJsonl({ ...base, text: corpus(noScript) });
  assert.equal(scriptMismatch.status, "rejected");
  assert.equal(scriptMismatch.error.code, "document-text-script-mismatch");

  const wrongDirection = ["development", "validation", "test"].map((partition, index) =>
    record({
      documentId: "ar-" + partition,
      variantTag: "ar",
      goldBaseLanguages: ["ar"],
      script: "Arab",
      direction: "ltr",
      sourceId: "ar-source-" + index,
      sourceOwnerId: "ar-owner-" + index,
      partition,
      text: "نص عربي أصلي " + index
    })
  );
  const directionMismatch = validateLanguageCorpusJsonl({
    baseLanguage: "ar",
    targetVariantTags: ["ar"],
    family: "literary-corpus",
    text: corpus(wrongDirection)
  });
  assert.equal(directionMismatch.status, "rejected");
  assert.equal(directionMismatch.error.code, "document-script-direction-mismatch");
});

test("exige cobertura independiente para Bokmål y Nynorsk dentro del paquete no", () => {
  const variants = ["no", "no-NO", "nb", "nb-NO", "nn", "nn-NO"];
  const allRecords = variants.flatMap((tag) =>
    minimumRecords(tag, tag).map((item) => ({ ...item, goldBaseLanguages: ["no"] }))
  );
  const complete = validateLanguageCorpusJsonl({
    baseLanguage: "no",
    targetVariantTags: variants,
    family: "literary-corpus",
    text: corpus(allRecords)
  });
  assert.equal(complete.status, "valid");
  assert.equal(complete.perVariant.length, 6);
  assert.deepEqual(complete.variantTags, variants);
  assert.deepEqual(complete.targetVariantTags, variants);

  const incomplete = validateLanguageCorpusJsonl({
    baseLanguage: "no",
    targetVariantTags: variants,
    family: "literary-corpus",
    text: corpus(allRecords.filter((item) => !item.variantTag.startsWith("nn")))
  });
  assert.equal(incomplete.status, "rejected");
  assert.equal(incomplete.error.code, "variant-corpus-below-minimum");
  assert.equal(incomplete.error.variantTag, "nn");
});

test("mantiene árabe, urdu y persa como tres idiomas distintos aunque compartan script Arab", () => {
  const samples = [
    ["ar", "العربية"],
    ["ur", "اردو"],
    ["fa", "فارسی"]
  ];
  for (const [language, text] of samples) {
    const records = ["development", "validation", "test"].map((partition, index) =>
      record({
        documentId: language + "-" + partition,
        variantTag: language,
        goldBaseLanguages: [language],
        script: "Arab",
        direction: "rtl",
        genre: index === 1 ? "dialogue" : "narrative",
        sourceId: language + "-source-" + index,
        sourceOwnerId: language + "-owner-" + index,
        partition,
        text: text + " " + index
      })
    );
    const result = validateLanguageCorpusJsonl({
      baseLanguage: language,
      targetVariantTags: [language],
      family: "literary-corpus",
      text: corpus(records)
    });
    assert.equal(result.status, "valid", language);
    assert.equal(result.baseLanguage, language);
    assert.deepEqual(result.observedScripts, ["Arab"]);
    assert.equal(result.direction, "rtl");
  }
});

test("mantiene chino simplificado y tradicional como variantes Han separadas", () => {
  const variants = ["zh-Hans", "zh-Hant"];
  const records = variants.flatMap((tag) =>
    minimumRecords(tag, tag).map((item) => ({
      ...item,
      goldBaseLanguages: ["zh"],
      script: "Hani",
      text: "原文 " + item.text
    }))
  );
  const result = validateLanguageCorpusJsonl({
    baseLanguage: "zh",
    targetVariantTags: variants,
    family: "literary-corpus",
    text: corpus(records)
  });
  assert.equal(result.status, "valid");
  assert.deepEqual(result.variantTags, variants);
  assert.deepEqual(result.observedScripts, ["Hani"]);
});

test("serializa evidencia gold adjudicada por documento sin convertirla en aprobación del paquete", () => {
  const records = minimumRecords().map((item) => ({
    ...item,
    goldReviewStatus: "approved",
    goldReviewReference: "gold-review:" + item.documentId,
    goldReviewerReferences: ["reviewer:a", "reviewer:b"],
    goldAdjudicated: true,
    annotation: { phenomenon: "sentence-type", label: "declarative" },
    annotationEvidenceReference: "annotation:evidence:" + item.documentId,
    adjudicationReference: "adjudication:" + item.documentId
  }));
  const result = validateLanguageCorpusJsonl({
    ...base,
    family: "gold-evaluation",
    text: corpus(records)
  });
  assert.equal(result.status, "valid");
  assert.ok(result.documents.every((item) => item.goldReviewStatus === "approved"));
  assert.ok(result.documents.every((item) => item.goldAdjudicated));
  assert.ok(result.documents.every((item) => item.goldReviewerReferences.length === 2));
  assert.ok(result.documents.every((item) => item.sourceDigestStatus === "verified"));
});
