import test from "node:test";
import assert from "node:assert/strict";
import {
  assessMultilingualCorpusReadiness,
  MULTILINGUAL_CORPUS_READINESS_VERSION,
  TARGET_CORPUS_LANGUAGES
} from "../dist/multilingual-corpus-readiness.js";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";

assert.equal(MULTILINGUAL_CORPUS_READINESS_VERSION, "0.5.1");

// Synthetic control-flow fixtures only. They are never corpus data or acquisition evidence.
function fixtureHash(value) {
  return value.split("").map(char => char.charCodeAt(0).toString(16).padStart(2, "0")).join("").padEnd(64, "0").slice(0, 64);
}

function record(language, index, overrides = {}) {
  const partitions = ["development", "validation", "test"];
  return {
    recordId: language + "-record-" + index,
    sourceDocumentId: language + "-document-" + index,
    sourceOwnerId: language + "-owner-" + index,
    sourceReference: "fixture-source:" + language + ":" + index,
    language,
    variantTag: language + "-x-fixture",
    scripts: ["Latn"],
    genre: index === 0 ? "fiction" : "journalism",
    partition: partitions[index % 3],
    sourceOrigin: "original",
    recordKind: "single-language",
    goldBaseLanguages: [language],
    rightsBasis: "author-owned",
    dataClassification: "owned-nonpersonal",
    piiDisposition: "none-identified",
    sourceAvailable: true,
    sourceSha256: fixtureHash(language + "-source-" + index),
    sourceByteLength: 1024 + index,
    canonicalTextSha256: fixtureHash(language + "-canonical-" + index),
    canonicalTextUtf8ByteLength: 512 + index,
    canonicalTextLengthUtf16: 500 + index,
    rightsStatus: "approved",
    rightsReviewReference: "fixture-rights-review",
    privacyStatus: "approved",
    privacyReviewReference: "fixture-privacy-review",
    goldReviewStatus: "approved",
    goldReviewReference: "fixture-gold-review",
    goldReviewerReferences: ["reviewer-a", "reviewer-b"],
    goldAdjudicated: true,
    sourceDigestStatus: "verified",
    canonicalDigestStatus: "verified",
    extractionStatus: "complete",
    snapshotReference: "fixture-snapshot:" + language + ":" + index,
    ...overrides
  };
}

function completeFixture() {
  return TARGET_CORPUS_LANGUAGES.flatMap(language =>
    [0, 1, 2].map(index => record(language, index))
  );
}

test("defines the exact 30 target languages", () => {
  assert.equal(TARGET_CORPUS_LANGUAGES.length, 30);
  assert.equal(new Set(TARGET_CORPUS_LANGUAGES).size, 30);
});

test("reports candidate readiness only when all structural thresholds are met", () => {
  const report = assessMultilingualCorpusReadiness({
    records: completeFixture(),
    targetVariantTagsByLanguage: Object.fromEntries(TARGET_CORPUS_LANGUAGES.map(language => [language, [language + "-x-fixture"]]))
  });
  assert.equal(report.status, "candidate-ready-30");
  assert.equal(report.candidateReadyLanguageCount, 30);
  assert.equal(report.partialLanguageCount, 0);
  assert.equal(report.blockedLanguageCount, 0);
  for (const language of report.languages) {
    assert.equal(language.status, "candidate-ready", language.language);
    assert.equal(language.acceptedDocumentCount, 3, language.language);
    assert.deepEqual(language.partitions, ["development", "validation", "test"]);
  }
  assert.ok(report.limitations.some(value => /certificación independiente/u.test(value)));
  assert.ok(report.limitations.some(value => /identificadores declarados por el productor/u.test(value)));
  assert.ok(report.limitations.some(value => /alias/u.test(value)));
});

test("requiere el mínimo de tres originales en cada una de las 97 variantes para candidate-ready-30", () => {
  const scope = createTargetCorpusVariantScope();
  const records = [];
  for (const language of TARGET_CORPUS_LANGUAGES) {
    for (const variantTag of scope[language]) {
      for (let index = 0; index < 3; index++) {
        const suffix = variantTag + "-" + index;
        records.push(record(language, index, {
          recordId: suffix + "-record",
          sourceDocumentId: suffix + "-document",
          sourceReference: suffix + "-source",
          sourceOwnerId: variantTag + "-owner-" + index,
          sourceSha256: fixtureHash(suffix + "-source-bytes"),
          canonicalTextSha256: fixtureHash(suffix + "-canonical-bytes"),
          snapshotReference: suffix + "-snapshot",
          scripts: variantTag.includes("-Hans") ? ["Hans"] : variantTag.includes("-Hant") ? ["Hant"] : ["Latn"],
          variantTag
        }));
      }
    }
  }
  assert.equal(records.length, 291);
  const report = assessMultilingualCorpusReadiness({
    records,
    targetVariantTagsByLanguage: scope
  });
  assert.equal(report.status, "candidate-ready-30", JSON.stringify(report.languages.map(language => ({
    language: language.language,
    acceptedDocumentCount: language.acceptedDocumentCount,
    blockers: language.blockers,
    rejectedRecords: language.rejectedRecords.slice(0, 3)
  }))));
  for (const language of report.languages) {
    assert.equal(language.variantCoverage.variants.length, scope[language.language].length);
    assert.ok(language.variantCoverage.variants.every(variant =>
      variant.acceptedDocumentCount === 3 &&
      variant.distinctSourceCount === 3 &&
      variant.distinctSourceOwnerCount === 3 &&
      variant.distinctGenreCount === 2 &&
      variant.partitions.length === 3 &&
      variant.blockers.length === 0
    ), language.language);
  }
});

test("does not count translated, unknown, or unapproved source material", () => {
  const records = [
    record("es", 0, { sourceOrigin: "translated" }),
    record("es", 1, { rightsStatus: "pending" }),
    record("es", 2, { privacyStatus: "rejected" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.status, "blocked");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.equal(spanish.rejectedRecords.length, 3);
});

test("requires two distinct gold reviewers and adjudication", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [record("es", 0, { goldReviewerReferences: ["same", "same"], goldAdjudicated: false })]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.ok(spanish.rejectedRecords[0].reasons.includes("two-independent-gold-reviewers-required"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("gold-review-not-adjudicated"));
});

test("rejects invalid hashes, absent snapshots and unverified extraction digests", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [record("zh", 0, {
      sourceSha256: "not-a-hash",
      canonicalDigestStatus: "not-checked",
      snapshotReference: ""
    })]
  });
  const chinese = report.languages.find(item => item.language === "zh");
  assert.ok(chinese.rejectedRecords[0].reasons.includes("source-sha256-invalid"));
  assert.ok(chinese.rejectedRecords[0].reasons.includes("canonical-digest-not-verified"));
  assert.ok(chinese.rejectedRecords[0].reasons.includes("canonical-snapshot-reference-missing"));
});

test("does not inflate independent-document count with excerpts from one work", () => {
  const records = [
    record("pt", 0, { sourceDocumentId: "same-book", sourceOwnerId: "same-owner", sourceReference: "same-source-reference", sourceSha256: fixtureHash("same-original"), canonicalTextSha256: fixtureHash("same-canonical"), snapshotReference: "same-snapshot", partition: "development" }),
    record("pt", 1, { sourceDocumentId: "same-book", sourceOwnerId: "same-owner", sourceReference: "same-source-reference", sourceSha256: fixtureHash("same-original"), canonicalTextSha256: fixtureHash("same-canonical"), snapshotReference: "same-snapshot", partition: "development" }),
    record("pt", 2, { sourceDocumentId: "same-book", sourceOwnerId: "same-owner", sourceReference: "same-source-reference", sourceSha256: fixtureHash("same-original"), canonicalTextSha256: fixtureHash("same-canonical"), snapshotReference: "same-snapshot", partition: "development" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const portuguese = report.languages.find(item => item.language === "pt");
  assert.equal(portuguese.acceptedDocumentCount, 1);
  assert.ok(portuguese.blockers.includes("requires-at-least-3-independent-original-documents"));
});

test("rejects document leakage between evaluation partitions", () => {
  const records = [
    record("ar", 0, { sourceDocumentId: "same-source-document", partition: "development" }),
    record("ar", 1, { sourceDocumentId: "same-source-document", partition: "test" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const arabic = report.languages.find(item => item.language === "ar");
  assert.ok(arabic.rejectedRecords.some(item => item.reasons.includes("document-leaks-across-partitions")));
});

test("requires source independence and genre diversity", () => {
  const records = [
    record("ja", 0, { sourceOwnerId: "one-owner", genre: "fiction" }),
    record("ja", 1, { sourceOwnerId: "one-owner", genre: "fiction" }),
    record("ja", 2, { sourceOwnerId: "one-owner", genre: "fiction" })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  const japanese = report.languages.find(item => item.language === "ja");
  assert.ok(japanese.blockers.includes("requires-at-least-2-independent-source-owners"));
  assert.ok(japanese.blockers.includes("requires-at-least-2-genres-or-records"));
});

test("does not count case or Unicode normalization variants as distinct genres", () => {
  const records = [
    record("ja", 0, { genre: "café" }),
    record("ja", 1, { genre: "CAFÉ" }),
    record("ja", 2, { genre: "cafe\u0301" })
  ];
  const report = assessMultilingualCorpusReadiness({
    records,
    targetVariantTagsByLanguage: { ja: ["ja-x-fixture"] }
  });
  const japanese = report.languages.find(item => item.language === "ja");
  const variant = japanese.variantCoverage.variants.find(item => item.variantTag === "ja-x-fixture");
  assert.ok(variant.blockers.includes("requires-at-least-2-genres-or-records"), JSON.stringify({ variant, languageBlockers: japanese.blockers }));
  assert.equal(variant.distinctGenreCount, 1);
});

test("rejects identical source or canonical content claimed as distinct documents within one language", () => {
  const sharedSource = fixtureHash("same-spanish-original");
  const sharedCanonical = fixtureHash("same-spanish-canonical");
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceSha256: sharedSource, canonicalTextSha256: sharedCanonical }),
      record("es", 1, { sourceSha256: sharedSource, canonicalTextSha256: fixtureHash("es-canonical-distinct") }),
      record("es", 2, { sourceSha256: fixtureHash("es-source-distinct"), canonicalTextSha256: sharedCanonical })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  const first = spanish.rejectedRecords.find(item => item.recordId === "es-record-0");
  const second = spanish.rejectedRecords.find(item => item.recordId === "es-record-1");
  const third = spanish.rejectedRecords.find(item => item.recordId === "es-record-2");
  assert.ok(first.reasons.includes("duplicate-source-content-across-documents"));
  assert.ok(first.reasons.includes("duplicate-canonical-content-across-documents"));
  assert.ok(second.reasons.includes("duplicate-source-content-across-documents"));
  assert.ok(third.reasons.includes("duplicate-canonical-content-across-documents"));
});

test("rejects duplicate record IDs and languages outside the fixed scope", () => {
  assert.throws(() => assessMultilingualCorpusReadiness({
    records: [record("es", 0), record("es", 0)]
  }), /recordId duplicado/u);
  assert.throws(() => assessMultilingualCorpusReadiness({
    records: [{ ...record("es", 0), language: "xx" }]
  }), /fuera del objetivo/u);
});

test("returns blocked status for empty evidence without claiming any language acquired", () => {
  const report = assessMultilingualCorpusReadiness({ records: [] });
  assert.equal(report.status, "blocked");
  assert.equal(report.candidateReadyLanguageCount, 0);
  assert.equal(report.languages.length, 30);
  assert.ok(report.languages.every(item => item.status === "blocked"));
});


test("rejects synthetic records even when rights, privacy and gold flags are approved", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [record("es", 0, {
      rightsBasis: "synthetic",
      dataClassification: "synthetic"
    })]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.ok(spanish.rejectedRecords[0].reasons.includes("synthetic-record-not-admissible"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("rights-basis-invalid-or-synthetic"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("data-classification-invalid-or-synthetic"));
});

test("requires a monolingual record and an exact gold base-language match", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { recordKind: "mixed-language", goldBaseLanguages: ["es", "pt"] }),
      record("pt", 1, { goldBaseLanguages: ["es"] })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  const portuguese = report.languages.find(item => item.language === "pt");
  assert.ok(spanish.rejectedRecords[0].reasons.includes("record-is-not-single-language"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("gold-base-language-does-not-match-record-language"));
  assert.ok(portuguese.rejectedRecords[0].reasons.includes("gold-base-language-does-not-match-record-language"));
});

test("rejects malformed BCP 47 tags and non-canonical ISO 15924 script codes", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { variantTag: "es--MX" }),
      record("es", 1, { variantTag: "es-u", scripts: ["latn"] })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.rejectedRecords.length, 2);
  assert.ok(spanish.rejectedRecords.some(item => item.reasons.includes("gold-variant-tag-invalid")));
  assert.ok(spanish.rejectedRecords.some(item => item.reasons.includes("gold-script-invalid")));
});

test("rejects an explicit BCP 47 script that conflicts with the declared ISO 15924 script", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("zh", 0, { variantTag: "zh-Hans-CN", scripts: ["Hant"] }),
      record("zh", 1, { variantTag: "zh-Hant-TW", scripts: ["Hans"] })
    ]
  });
  const chinese = report.languages.find(item => item.language === "zh");
  assert.equal(chinese.rejectedRecords.length, 2);
  assert.ok(chinese.rejectedRecords.every(item =>
    item.reasons.includes("gold-script-does-not-match-variant-tag")
  ));
});

test("accepts well-formed regional, script, extension and private-use BCP 47 tags", () => {
  const records = [
    record("zh", 0, { variantTag: "zh-Hans-CN", scripts: ["Hans"] }),
    record("zh", 1, { variantTag: "zh-Hant-TW", scripts: ["Hant"] }),
    record("pt", 2, { variantTag: "pt-BR", scripts: ["Latn"] }),
    record("ar", 3, { variantTag: "ar-Arab-EG", scripts: ["Arab"] }),
    record("en", 4, { variantTag: "en-US-u-ca-gregory", scripts: ["Latn"] }),
    record("es", 5, { variantTag: "es-x-proyecto", scripts: ["Latn"] })
  ];
  const report = assessMultilingualCorpusReadiness({ records });
  for (const evidence of records) {
    const language = report.languages.find(item => item.language === evidence.language);
    assert.equal(language.rejectedRecords.length, 0, evidence.variantTag);
    assert.equal(language.acceptedRecordIds.includes(evidence.recordId), true);
  }
});

test("rejects incoherent rights basis, data classification and PII disposition", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { rightsBasis: "public-domain", dataClassification: "owned-nonpersonal" }),
      record("es", 1, { dataClassification: "deidentified", piiDisposition: "none-identified" })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.ok(spanish.rejectedRecords.some(item => item.reasons.includes("rights-basis-data-classification-mismatch")));
  assert.ok(spanish.rejectedRecords.some(item => item.reasons.includes("deidentified-data-must-be-redacted")));
});


test("rejects identical source and canonical content under different document identities", () => {
  const sharedSource = fixtureHash("shared-source");
  const sharedCanonical = fixtureHash("shared-canonical");
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceSha256: sharedSource, canonicalTextSha256: sharedCanonical }),
      record("es", 1, { sourceSha256: sharedSource, canonicalTextSha256: sharedCanonical }),
      record("es", 2)
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.acceptedDocumentCount, 1);
  assert.ok(spanish.rejectedRecords.some(item => item.recordId === "es-record-0" &&
    item.reasons.includes("duplicate-source-content-across-document-identities")));
  assert.ok(spanish.rejectedRecords.some(item => item.recordId === "es-record-1" &&
    item.reasons.includes("duplicate-canonical-content-across-document-identities")));
});

test("rejects every record when one source document leaks across partitions", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("ar", 0, { sourceDocumentId: "same-source", partition: "development" }),
      record("ar", 1, { sourceDocumentId: "same-source", partition: "test" })
    ]
  });
  const arabic = report.languages.find(item => item.language === "ar");
  assert.equal(arabic.acceptedDocumentCount, 0);
  assert.equal(arabic.rejectedRecords.length, 2);
  assert.ok(arabic.rejectedRecords.every(item => item.reasons.includes("document-leaks-across-partitions")));
});

test("rejects inconsistent owner, reference or original digest within one source document", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("pt", 0, { sourceDocumentId: "same-source", partition: "development" }),
      record("pt", 1, { sourceDocumentId: "same-source", partition: "development", sourceOwnerId: "other-owner" })
    ]
  });
  const portuguese = report.languages.find(item => item.language === "pt");
  assert.equal(portuguese.acceptedDocumentCount, 0);
  assert.ok(portuguese.rejectedRecords.every(item => item.reasons.includes("source-document-metadata-inconsistent")));
});


test("reports target-variant coverage separately from base-language readiness", () => {
  const records = [
    record("es", 0, { variantTag: "es-ES" }),
    record("es", 1, { variantTag: "es-ES" }),
    record("es", 2, { variantTag: "es-ES" })
  ];
  const report = assessMultilingualCorpusReadiness({
    records,
    targetVariantTagsByLanguage: { es: ["es-ES", "es-MX"] }
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.status, "partial");
  assert.equal(spanish.variantCoverage.status, "partial");
  assert.deepEqual(spanish.variantCoverage.targetVariantTags, ["es-ES", "es-MX"]);
  assert.deepEqual(spanish.variantCoverage.coveredVariantTags, ["es-ES"]);
  assert.deepEqual(spanish.variantCoverage.missingVariantTags, ["es-MX"]);
  assert.ok(spanish.blockers.includes("missing-target-variant:es-MX"));
});

test("no marca candidate-ready cuando hay presencia de tags pero faltan mínimos por variante", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { variantTag: "es-ES" }),
      record("es", 1, { variantTag: "es-MX" }),
      record("es", 2, { variantTag: "es-ES" })
    ],
    targetVariantTagsByLanguage: { es: ["es-ES", "es-MX"] }
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.status, "partial");
  assert.equal(spanish.variantCoverage.status, "complete");
  assert.deepEqual(spanish.variantCoverage.missingVariantTags, []);
  const esEs = spanish.variantCoverage.variants.find(item => item.variantTag === "es-ES");
  const esMx = spanish.variantCoverage.variants.find(item => item.variantTag === "es-MX");
  assert.equal(esEs.acceptedDocumentCount, 2);
  assert.equal(esMx.acceptedDocumentCount, 1);
  assert.ok(esEs.blockers.includes("requires-at-least-3-independent-original-documents"));
  assert.ok(esMx.blockers.includes("requires-at-least-3-independent-original-documents"));
  assert.ok(spanish.blockers.some(reason => reason.startsWith("variant-below-minimum:es-ES:")));
});

test("exige tres fuentes independientes por variante además de dos titulares", () => {
  const records = [0, 1, 2].map(index => record("pt", index, {
    variantTag: "pt-BR",
    sourceReference: "independent-source-" + index,
    sourceOwnerId: "independent-owner-" + index
  }));
  const report = assessMultilingualCorpusReadiness({
    records,
    targetVariantTagsByLanguage: { pt: ["pt-BR"] }
  });
  const portuguese = report.languages.find(item => item.language === "pt");
  const ptBr = portuguese.variantCoverage.variants.find(item => item.variantTag === "pt-BR");
  assert.equal(ptBr.acceptedDocumentCount, 3);
  assert.equal(ptBr.distinctSourceCount, 3);
  assert.equal(ptBr.distinctSourceOwnerCount, 3);
  assert.deepEqual(ptBr.blockers, []);
  assert.equal(portuguese.status, "candidate-ready");
});

test("rejects evidence outside declared variant scope and validates target declarations", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [record("es", 0, { variantTag: "es-AR" })],
    targetVariantTagsByLanguage: { es: ["es-ES", "es-MX"] }
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.ok(spanish.rejectedRecords[0].reasons.includes("variant-not-in-declared-target-scope"));
  assert.throws(() => assessMultilingualCorpusReadiness({
    records: [],
    targetVariantTagsByLanguage: { es: ["es-ES", "es-ES"] }
  }), /duplicadas/u);
  assert.throws(() => assessMultilingualCorpusReadiness({
    records: [],
    targetVariantTagsByLanguage: { xx: ["xx"] }
  }), /fuera del alcance/u);
});


test("never marks complete-looking evidence candidate-ready without declared variant scope", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [record("es", 0), record("es", 1), record("es", 2)]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.variantCoverage.status, "not-scoped");
  assert.ok(spanish.blockers.includes("target-variant-scope-not-declared"));
  assert.notEqual(spanish.status, "candidate-ready");
});


test("rejects identical source or canonical content reused across different languages", () => {
  const sharedSource = fixtureHash("cross-language-source");
  const sharedCanonical = fixtureHash("cross-language-canonical");
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceSha256: sharedSource, canonicalTextSha256: sharedCanonical }),
      record("pt", 1, { sourceSha256: sharedSource, canonicalTextSha256: fixtureHash("pt-canonical") }),
      record("en", 2, { sourceSha256: fixtureHash("en-source"), canonicalTextSha256: sharedCanonical })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  const portuguese = report.languages.find(item => item.language === "pt");
  const english = report.languages.find(item => item.language === "en");
  assert.ok(spanish.rejectedRecords[0].reasons.includes("duplicate-source-content-across-languages"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("duplicate-canonical-content-across-languages"));
  assert.ok(portuguese.rejectedRecords[0].reasons.includes("duplicate-source-content-across-languages"));
  assert.ok(english.rejectedRecords[0].reasons.includes("duplicate-canonical-content-across-languages"));
});
test("rejects source-owner and source-reference leakage across distinct document IDs", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceOwnerId: "same-owner", sourceReference: "source-a", partition: "development" }),
      record("es", 1, { sourceOwnerId: "same-owner", sourceReference: "source-b", partition: "test" }),
      record("es", 2, { sourceOwnerId: "owner-c", sourceReference: "shared-source", partition: "validation" }),
      record("es", 3, { sourceOwnerId: "owner-d", sourceReference: "shared-source", partition: "test" })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.ok(spanish.rejectedRecords.some(item => item.recordId === "es-record-0" &&
    item.reasons.includes("source-owner-leaks-across-partitions")));
  assert.ok(spanish.rejectedRecords.some(item => item.recordId === "es-record-1" &&
    item.reasons.includes("source-owner-leaks-across-partitions")));
  assert.ok(spanish.rejectedRecords.some(item => item.recordId === "es-record-2" &&
    item.reasons.includes("source-reference-leaks-across-partitions")));
  assert.ok(spanish.rejectedRecords.some(item => item.recordId === "es-record-3" &&
    item.reasons.includes("source-reference-leaks-across-partitions")));
});
test("enforces provenance split isolation across different languages", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceOwnerId: "shared-owner", sourceReference: "source-es", partition: "development" }),
      record("pt", 1, { sourceOwnerId: "shared-owner", sourceReference: "source-pt", partition: "test" }),
      record("fr", 2, { sourceOwnerId: "owner-fr", sourceReference: "shared-source-ref", partition: "validation" }),
      record("de", 3, { sourceOwnerId: "owner-de", sourceReference: "shared-source-ref", partition: "test" })
    ]
  });
  for (const [languageCode, recordId, reason] of [
    ["es", "es-record-0", "source-owner-leaks-across-partitions"],
    ["pt", "pt-record-1", "source-owner-leaks-across-partitions"],
    ["fr", "fr-record-2", "source-reference-leaks-across-partitions"],
    ["de", "de-record-3", "source-reference-leaks-across-partitions"]
  ]) {
    const language = report.languages.find(item => item.language === languageCode);
    assert.ok(language.rejectedRecords.some(item => item.recordId === recordId && item.reasons.includes(reason)));
  }
});

test("rejects one provenance reference attributed to multiple owners across languages", () => {
  const sharedReference = "project-source:shared-001";
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceReference: sharedReference, sourceOwnerId: "owner-es-001" }),
      record("fr", 0, { sourceReference: sharedReference, sourceOwnerId: "owner-fr-001" }),
      record("de", 0, { sourceReference: sharedReference, sourceOwnerId: "owner-de-001" })
    ]
  });
  for (const language of ["es", "fr", "de"]) {
    const result = report.languages.find(item => item.language === language);
    assert.equal(result.acceptedDocumentCount, 0);
    assert.ok(result.rejectedRecords.some(item =>
      item.reasons.includes("source-reference-owner-inconsistent")
    ));
  }
});

test("keeps a provenance reference valid when it consistently identifies one owner", () => {
  const sharedReference = "project-source:shared-owner-001";
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceReference: sharedReference, sourceOwnerId: "owner-es-shared", partition: "development" }),
      record("es", 1, { sourceReference: sharedReference, sourceOwnerId: "owner-es-shared", partition: "development" }),
      record("es", 2, { sourceReference: sharedReference, sourceOwnerId: "owner-es-shared", partition: "development" })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.rejectedRecords.length, 0);
  assert.equal(spanish.acceptedDocumentCount, 3);
});

test("rejects conflicting canonical snapshots for one source document identity", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, {
        sourceDocumentId: "same-original-document",
        sourceSha256: fixtureHash("same-original-bytes"),
        canonicalTextSha256: fixtureHash("canonical-version-a"),
        partition: "development"
      }),
      record("es", 1, {
        sourceDocumentId: "same-original-document",
        sourceOwnerId: "same-owner",
        sourceReference: "same-source-reference",
        sourceSha256: fixtureHash("same-original-bytes"),
        snapshotReference: "same-snapshot",
        canonicalTextSha256: fixtureHash("canonical-version-b"),
        partition: "development"
      })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.equal(spanish.rejectedRecords.length, 2);
  assert.ok(spanish.rejectedRecords.every(item =>
    item.reasons.includes("source-document-metadata-inconsistent")
  ));
});

test("allows repeated records for one source document when original and canonical digests agree", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, {
        sourceDocumentId: "same-original-document",
        sourceOwnerId: "same-owner",
        sourceReference: "same-source-reference",
        sourceSha256: fixtureHash("same-original-bytes"),
        canonicalTextSha256: fixtureHash("same-canonical-snapshot"),
        snapshotReference: "same-snapshot",
        partition: "development"
      }),
      record("es", 1, {
        sourceDocumentId: "same-original-document",
        sourceOwnerId: "same-owner",
        sourceReference: "same-source-reference",
        sourceSha256: fixtureHash("same-original-bytes"),
        canonicalTextSha256: fixtureHash("same-canonical-snapshot"),
        snapshotReference: "same-snapshot",
        partition: "development"
      })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.rejectedRecords.length, 0);
  assert.equal(spanish.acceptedDocumentCount, 1);
});

test("rejects one source document assigned to multiple regional variants", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, {
        sourceDocumentId: "one-source-document",
        sourceSha256: fixtureHash("same-source"),
        canonicalTextSha256: fixtureHash("same-snapshot"),
        snapshotReference: "snapshot:one",
        variantTag: "es-ES",
        partition: "development"
      }),
      record("es", 1, {
        sourceDocumentId: "one-source-document",
        sourceSha256: fixtureHash("same-source"),
        canonicalTextSha256: fixtureHash("same-snapshot"),
        snapshotReference: "snapshot:one",
        variantTag: "es-MX",
        partition: "development"
      })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.ok(spanish.rejectedRecords.every(item =>
    item.reasons.includes("source-document-metadata-inconsistent")
  ));
});

test("rejects multiple snapshot references for one source document", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, {
        sourceDocumentId: "one-source-document",
        sourceSha256: fixtureHash("same-source"),
        canonicalTextSha256: fixtureHash("same-snapshot"),
        snapshotReference: "snapshot:one",
        variantTag: "es-ES",
        partition: "development"
      }),
      record("es", 1, {
        sourceDocumentId: "one-source-document",
        sourceSha256: fixtureHash("same-source"),
        canonicalTextSha256: fixtureHash("same-snapshot"),
        snapshotReference: "snapshot:two",
        variantTag: "es-ES",
        partition: "development"
      })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.ok(spanish.rejectedRecords.every(item =>
    item.reasons.includes("source-document-metadata-inconsistent")
  ));
});

test("rejects a snapshot reference reused for distinct documents across languages", () => {
  const sharedSnapshot = "snapshot:reused-globally";
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, {
        sourceDocumentId: "spanish-document",
        snapshotReference: sharedSnapshot,
        sourceSha256: fixtureHash("spanish-source"),
        canonicalTextSha256: fixtureHash("spanish-canonical"),
        partition: "development"
      }),
      record("fr", 0, {
        sourceDocumentId: "french-document",
        snapshotReference: sharedSnapshot,
        sourceSha256: fixtureHash("french-source"),
        canonicalTextSha256: fixtureHash("french-canonical"),
        partition: "development"
      })
    ]
  });
  for (const language of ["es", "fr"]) {
    const result = report.languages.find(item => item.language === language);
    assert.equal(result.acceptedDocumentCount, 0);
    assert.ok(result.rejectedRecords[0].reasons.includes("snapshot-reference-reused-across-documents"));
  }
});

test("allows one snapshot reference to recur for records of the same document", () => {
  const sharedSnapshot = "snapshot:one-document";
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, {
        sourceDocumentId: "one-document",
        snapshotReference: sharedSnapshot,
        sourceOwnerId: "one-owner",
        sourceReference: "one-source-reference",
        sourceSha256: fixtureHash("one-source"),
        canonicalTextSha256: fixtureHash("one-canonical"),
        partition: "development"
      }),
      record("es", 1, {
        sourceDocumentId: "one-document",
        snapshotReference: sharedSnapshot,
        sourceOwnerId: "one-owner",
        sourceReference: "one-source-reference",
        sourceSha256: fixtureHash("one-source"),
        canonicalTextSha256: fixtureHash("one-canonical"),
        partition: "development"
      })
    ]
  });
  const result = report.languages.find(item => item.language === "es");
  assert.equal(result.rejectedRecords.length, 0);
  assert.equal(result.acceptedDocumentCount, 1);
});

test("rejects a source owner listed as a gold reviewer on their own record", () => {
  const owner = "owner-self-review";
  const report = assessMultilingualCorpusReadiness({
    records: [record("es", 0, {
      sourceOwnerId: owner,
      goldReviewerReferences: [owner, "independent-reviewer"]
    })]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.ok(spanish.rejectedRecords[0].reasons.includes("gold-reviewer-is-source-owner"));
});

test("rejects a gold reviewer who is a source owner elsewhere in the multilingual corpus", () => {
  const owner = "cross-language-owner-reviewer";
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { goldReviewerReferences: [owner, "reviewer-independent"] }),
      record("fr", 0, { sourceOwnerId: owner })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.ok(spanish.rejectedRecords[0].reasons.includes("gold-reviewer-is-source-owner"));
});

 
test("rejects malformed or duplicated gold reviewer references in corpus evidence", () => {
  const malformed = assessMultilingualCorpusReadiness({
    records: [record("es", 0, { goldReviewerReferences: ["reviewer-a", "reviewer-b", ""] })]
  });
  const duplicate = assessMultilingualCorpusReadiness({
    records: [record("es", 0, { goldReviewerReferences: ["reviewer-a", "reviewer-a"] })]
  });
  for (const report of [malformed, duplicate]) {
    const spanish = report.languages.find(item => item.language === "es");
    assert.equal(spanish.acceptedDocumentCount, 0);
    assert.ok(spanish.rejectedRecords[0].reasons.includes("two-independent-gold-reviewers-required"));
  }
});

test("rejects non-string digest values without throwing regex coercion errors", () => {
  for (const digest of [Symbol("digest"), 42, null, {}]) {
    const report = assessMultilingualCorpusReadiness({
      records: [record("es", 0, { sourceSha256: digest })]
    });
    const spanish = report.languages.find(item => item.language === "es");
    assert.ok(spanish.rejectedRecords[0].reasons.includes("source-sha256-invalid"));
  }
});

test("reports symbol-valued partition metadata instead of crashing during grouping", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceDocumentId: "shared-doc", partition: Symbol("invalid-partition") }),
      record("es", 1, { sourceDocumentId: "shared-doc", partition: "development" })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  const malformed = spanish.rejectedRecords.find(item => item.recordId === "es-record-0");
  assert.ok(malformed.reasons.includes("partition-invalid"));
});



test("rejects C1 Unicode control characters in corpus provenance and review metadata", () => {
  const report = assessMultilingualCorpusReadiness({
    records: [
      record("es", 0, { sourceReference: "source\u0085reference" }),
      record("es", 1, { sourceOwnerId: "owner\u009freference" }),
      record("es", 2, { genre: "genre\u0085label" }),
      record("es", 3, { rightsReviewReference: "rights\u009freview" })
    ]
  });
  const spanish = report.languages.find(item => item.language === "es");
  const reasonsById = new Map(spanish.rejectedRecords.map(item => [item.recordId, item.reasons]));
  assert.ok(reasonsById.get("es-record-0").includes("source-reference-missing"));
  assert.ok(reasonsById.get("es-record-1").includes("source-owner-id-missing"));
  assert.ok(reasonsById.get("es-record-2").includes("genre-missing"));
  assert.ok(reasonsById.get("es-record-3").includes("rights-not-approved-or-not-traceable"));
});
