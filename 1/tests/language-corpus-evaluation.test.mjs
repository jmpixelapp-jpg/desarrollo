import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { evaluateLanguageCorpusPartition } from "../dist/language-corpus-evaluation.js";

const timestamp = "2026-11-30T12:00:00.000Z";
const sha = (text) => createHash("sha256").update(text).digest("hex");
const record = (text, overrides = {}) => ({
  recordId: "chapter-001",
  sourceDocumentReference: "source:book-01",
  sourceRevision: 3,
  sourceStartUtf16: 0,
  partition: "test",
  contentSha256: "a".repeat(64),
  byteLength: 1234,
  canonicalTextSha256: sha(text),
  canonicalTextUtf8ByteLength: new TextEncoder().encode(text).byteLength,
  textLengthUtf16: text.length,
  format: "txt",
  genre: "Fantasy Adventure",
  kind: "single-language",
  goldBaseLanguages: ["en"],
  goldVariantTags: [],
  observedScripts: ["Latn"],
  direction: "ltr",
  rightsBasis: "synthetic",
  rightsHolderReference: "owner:internal",
  licenseIdentifier: "synthetic",
  attributionText: "Generated internal fixture.",
  rightsEvidenceReference: "rights:synthetic",
  dataClassification: "synthetic",
  piiDisposition: "none-identified",
  goldReview: {
    status: "approved",
    reviewReference: "gold:001",
    reviewerReferences: ["reviewer:a", "reviewer:b"],
    reviewedAt: timestamp
  },
  ...overrides
});
const manifest = (records) => ({
  schemaVersion: "1.1.0",
  manifestId: "manifest-eval-01",
  datasetId: "dataset-eval-01",
  datasetVersion: "1.0.0",
  title: "Synthetic integration fixture",
  provenance: {
    sourceName: "Internal generator",
    sourceReference: "internal:synthetic",
    collectedAt: timestamp
  },
  rightsReview: {
    status: "approved",
    usageScope: "evaluation-only",
    reviewerReference: "reviewer:rights",
    reviewReference: "rights:review",
    evidenceReference: "rights:evidence",
    reviewedAt: timestamp
  },
  privacyReview: {
    status: "approved",
    reviewerReference: "reviewer:privacy",
    reviewReference: "privacy:review",
    evidenceReference: "privacy:evidence",
    retentionPolicyReference: "retention:synthetic",
    reviewedAt: timestamp
  },
  records
});

test("evalúa una partición desde manifiesto y no devuelve el texto", () => {
  const text = "The moon and the stars are bright.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text)]),
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }]
  });
  assert.equal(result.status, "complete");
  assert.equal(result.partition, "test");
  assert.equal(result.evaluation.metrics.fixtureCount, 1);
  assert.equal(result.evaluation.metrics.languageAssignmentCount, 0);
  assert.ok(!JSON.stringify(result).includes(text));
  assert.match(result.manifestSha256, /^[a-f0-9]{64}$/u);
});

test("rechaza texto cuyo hash o longitud no coincide con el manifiesto", () => {
  const expected = "The moon and the stars are bright.";
  const altered = "The Mars and the stars are bright.";
  const m = manifest([record(expected)]);
  const digestMismatch = evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text: altered }]
  });
  const lengthMismatch = evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text: "short" }]
  });
  assert.equal(digestMismatch.status, "rejected");
  assert.equal(digestMismatch.error.code, "canonical-text-digest-mismatch");
  assert.equal(lengthMismatch.status, "rejected");
  assert.equal(lengthMismatch.error.code, "canonical-text-length-mismatch");
});

test("solo evalúa la partición seleccionada y exige su conjunto completo de textos", () => {
  const devText = "The draft is still evolving.";
  const testText = "The final chapter starts here.";
  const m = manifest([
    record(devText, {
      recordId: "development-01",
      sourceDocumentReference: "source:dev",
      partition: "development",
      contentSha256: "b".repeat(64)
    }),
    record(testText, {
      recordId: "test-01",
      sourceDocumentReference: "source:test",
      partition: "test",
      contentSha256: "c".repeat(64)
    })
  ]);
  const result = evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "test-01", text: testText }]
  });
  assert.equal(result.status, "complete");
  assert.equal(result.evaluation.metrics.fixtureCount, 1);
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [
      { recordId: "test-01", text: testText },
      { recordId: "development-01", text: devText }
    ]
  }).status, "rejected");
});

test("rechaza fuentes duplicadas, faltantes o con campos adicionales", () => {
  const text = "The story begins.";
  const m = manifest([record(text)]);
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }, { recordId: "chapter-001", text }]
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: []
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text, raw: text }]
  }).status, "rejected");
});

test("mantiene offsets absolutos y señala variantes todavía no medidas", () => {
  const text = "The house and moon.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text, {
      sourceStartUtf16: 4096,
      goldVariantTags: ["en-GB"]
    })]),
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }]
  });
  assert.equal(result.status, "complete");
  assert.ok(result.warnings.some((warning) => warning.includes("variantes gold")));
  assert.equal(result.evaluation.fixtures[0].fixtureId, "chapter-001");
  assert.equal(result.evaluation.metrics.languageAssignmentCount, 0);
});

test("rechaza particiones vacías, manifiestos inválidos y UTF-16 malformado", () => {
  const text = "The story.";
  const m = manifest([record(text)]);
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "validation",
    textSources: []
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: { ...m, rightsReview: { status: "pending" } },
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }]
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text: "\ud800" }]
  }).status, "rejected");
});


test("evalúa recuperación de evidencia regional contra gold sin asignar variante", () => {
  const text = "The colour centre and the grey pavement.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text, { goldVariantTags: ["en-GB"] })]),
    partition: "test", textSources: [{ recordId: "chapter-001", text }]
  });
  assert.equal(result.status, "complete");
  assert.equal(result.variantAnalysis.status, "complete");
  assert.equal(result.variantAnalysis.metrics.expectedVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.retrievedGoldVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.candidateEvidenceRecall, 1);
  assert.deepEqual(result.variantAnalysis.fixtures[0].retrievedGoldVariantTags, ["en-GB"]);
  assert.equal(result.evaluation.metrics.languageAssignmentCount, 0);
  assert.ok(!JSON.stringify(result).includes(text));
});

test("distingue evidencia regional adicional de una ausencia gold", () => {
  const text = "The color center and the gray pavement.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text, { goldVariantTags: ["en-GB"] })]),
    partition: "test", textSources: [{ recordId: "chapter-001", text }]
  });
  const fixture = result.variantAnalysis.fixtures[0];
  assert.deepEqual(fixture.missedGoldVariantTags, ["en-GB"]);
  assert.deepEqual(fixture.additionalCandidateVariantTags, ["en-US"]);
  assert.equal(result.variantAnalysis.metrics.missedGoldVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.additionalCandidateVariantOccurrences, 1);
  assert.equal(result.evaluation.metrics.languageAssignmentCount, 0);
});

test("conserva ambigüedad regional y no elige entre candidatos opuestos", () => {
  const text = "The color centre and the colour center are discussed.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text, { goldVariantTags: ["en-GB"] })]),
    partition: "test", textSources: [{ recordId: "chapter-001", text }]
  });
  const fixture = result.variantAnalysis.fixtures[0];
  assert.deepEqual(fixture.ambiguousBaseLanguages, ["en"]);
  assert.deepEqual(fixture.candidateVariantTags, ["en-GB", "en-US"]);
  assert.deepEqual(fixture.additionalCandidateVariantTags, ["en-US"]);
  assert.equal(result.variantAnalysis.metrics.ambiguousRecordCount, 1);
});

test("no extrapola una gold regional fuera de los seis tags cubiertos", () => {
  const text = "The color center is near the station.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text, { goldVariantTags: ["en-CA"] })]),
    partition: "test", textSources: [{ recordId: "chapter-001", text }]
  });
  assert.equal(result.variantAnalysis.status, "partial");
  assert.deepEqual(result.variantAnalysis.notEvaluatedGoldVariantTags, ["en-CA"]);
  assert.equal(result.variantAnalysis.metrics.expectedVariantOccurrences, 0);
  assert.equal(result.variantAnalysis.metrics.candidateEvidenceRecall, null);
  assert.equal(result.variantAnalysis.fixtures[0].status, "not-evaluated");
});

test("distingue ausencia de etiquetas gold regionales de recall cero", () => {
  const text = "The colour and centre are here.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text)]),
    partition: "test", textSources: [{ recordId: "chapter-001", text }]
  });
  assert.equal(result.variantAnalysis.status, "not-evaluated");
  assert.equal(result.variantAnalysis.metrics.goldVariantRecordCount, 0);
  assert.equal(result.variantAnalysis.metrics.candidateEvidenceRecall, null);
  assert.ok(result.variantAnalysis.warnings.some((warning) => warning.includes("no contiene etiquetas gold")));
});

test("el presupuesto agregado deja registros pendientes y no cuenta ausencias parciales como misses", () => {
  const firstText = "one two three colour";
  const secondText = "colour centre";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([
      record(firstText, { goldVariantTags: ["en-GB"] }),
      record(secondText, { recordId: "chapter-002", sourceStartUtf16: 500,
        sourceDocumentReference: "source:book-02", contentSha256: "d".repeat(64),
        goldVariantTags: ["en-GB"] })
    ]),
    partition: "test",
    textSources: [
      { recordId: "chapter-001", text: firstText },
      { recordId: "chapter-002", text: secondText }
    ],
    variantLimits: { maxAggregateTokens: 1 }
  });
  assert.equal(result.status, "partial");
  assert.equal(result.variantAnalysis.status, "partial");
  assert.equal(result.variantAnalysis.metrics.tokenBudgetReached, true);
  assert.equal(result.variantAnalysis.metrics.expectedVariantOccurrences, 0);
  assert.equal(result.variantAnalysis.metrics.partialGoldVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.notEvaluatedGoldVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.missedGoldVariantOccurrences, 0);
  assert.ok(result.variantAnalysis.fixtures.some((fixture) => fixture.status === "not-evaluated"));
});

test("rechaza presupuestos regionales inválidos o campos no admitidos", () => {
  const text = "The story begins.";
  const m = manifest([record(text)]);
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m, partition: "test", textSources: [{ recordId: "chapter-001", text }],
    variantLimits: { maxAggregateTokens: 0 }
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m, partition: "test", textSources: [{ recordId: "chapter-001", text }],
    variantLimits: { maxAggregateTokens: 2, unexpected: true }
  }).status, "rejected");
});

test("la evaluación regional es determinista, inmutable y no conserva el texto canónico", () => {
  const text = "The colour centre and aluminium wheel.";
  const input = {
    manifest: manifest([record(text, { goldVariantTags: ["en-GB"] })]),
    partition: "test", textSources: [{ recordId: "chapter-001", text }]
  };
  const first = evaluateLanguageCorpusPartition(input);
  const second = evaluateLanguageCorpusPartition(input);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.variantAnalysis));
  assert.ok(Object.isFrozen(first.variantAnalysis.perVariant));
  assert.ok(first.variantAnalysis.fixtures.every((fixture) => Object.isFrozen(fixture)));
  assert.ok(!JSON.stringify(first).includes(text));
});


test("registra gold cubierto y no cubierto en un registro multilingüe sin crear misses", () => {
  const text = "The colour centre and color center, beside an autocarro.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text, {
      kind: "mixed-language",
      goldBaseLanguages: ["en", "es"],
      goldVariantTags: ["en-GB", "es-AR"]
    })]),
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }]
  });

  assert.equal(result.status, "partial");
  assert.equal(result.variantAnalysis.status, "partial");
  assert.deepEqual(result.variantAnalysis.notEvaluatedGoldVariantTags, ["es-AR"]);
  assert.equal(result.variantAnalysis.metrics.goldVariantRecordCount, 1);
  assert.equal(result.variantAnalysis.metrics.partialRecordCount, 1);
  assert.equal(result.variantAnalysis.metrics.expectedVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.retrievedGoldVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.missedGoldVariantOccurrences, 0);
  assert.equal(result.variantAnalysis.metrics.notEvaluatedGoldVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.additionalCandidateVariantOccurrences, 1);
  assert.equal(result.variantAnalysis.metrics.candidateEvidenceRecall, 1);

  const fixture = result.variantAnalysis.fixtures[0];
  assert.equal(fixture.status, "partial");
  assert.deepEqual(fixture.evaluatedGoldVariantTags, ["en-GB"]);
  assert.deepEqual(fixture.notEvaluatedGoldVariantTags, ["es-AR"]);
  assert.deepEqual(fixture.retrievedGoldVariantTags, ["en-GB"]);
  assert.deepEqual(fixture.missedGoldVariantTags, []);
  assert.deepEqual(fixture.additionalCandidateVariantTags, ["en-US"]);
});


test("evalúa recuperación gold de zh-Hans y zh-Hant sin inferir etiquetas territoriales", () => {
  const simplified = "国门书车学东体电话网时见长风万。";
  const traditional = "國門書車學東體電話網時見長風萬。";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([
      record(simplified, {
        recordId: "zh-hans-01",
        sourceDocumentReference: "source:zh-hans",
        contentSha256: "b".repeat(64),
        goldBaseLanguages: ["zh"],
        goldVariantTags: ["zh-Hans"],
        observedScripts: ["Hani"],
        direction: "ltr"
      }),
      record(traditional, {
        recordId: "zh-hant-01",
        sourceDocumentReference: "source:zh-hant",
        contentSha256: "c".repeat(64),
        goldBaseLanguages: ["zh"],
        goldVariantTags: ["zh-Hant"],
        observedScripts: ["Hani"],
        direction: "ltr"
      })
    ]),
    partition: "test",
    textSources: [
      { recordId: "zh-hans-01", text: simplified },
      { recordId: "zh-hant-01", text: traditional }
    ]
  });

  assert.equal(result.status, "complete");
  assert.equal(result.variantAnalysis.status, "complete");
  assert.equal(result.variantAnalysis.metrics.expectedVariantOccurrences, 2);
  assert.equal(result.variantAnalysis.metrics.retrievedGoldVariantOccurrences, 2);
  assert.equal(result.variantAnalysis.metrics.missedGoldVariantOccurrences, 0);
  assert.equal(result.variantAnalysis.metrics.candidateEvidenceRecall, 1);
  assert.deepEqual(
    result.variantAnalysis.fixtures.map(fixture => fixture.retrievedGoldVariantTags),
    [["zh-Hans"], ["zh-Hant"]]
  );
  assert.ok(result.variantAnalysis.perVariant.some(item =>
    item.variantTag === "zh-Hans" && item.candidateEvidenceRecall === 1
  ));
  assert.ok(result.variantAnalysis.perVariant.some(item =>
    item.variantTag === "zh-Hant" && item.candidateEvidenceRecall === 1
  ));
});
