import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LANGUAGE_CATALOG, processLanguageDocument } from "../dist/index.js";

const TEST_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const EXPECTED_TAGS = new Set(
  LANGUAGE_CATALOG.flatMap((entry) => [entry.tag, ...entry.variants])
);

async function firstSamplePerTag(relativePath) {
  const source = await readFile(resolve(TEST_DIRECTORY, relativePath), "utf8");
  const rows = source.trimEnd().split(/\r?\n/u).map((line) => JSON.parse(line));
  const byTag = new Map();

  for (const row of rows) {
    if (row.offsetUnit !== undefined) {
      assert.equal(row.offsetUnit, "utf16-code-unit", row.sampleId + ": unidad de offsets");
    }
    assert.equal(row.goldStatus, "not-gold", row.sampleId + ": conservar estado no-gold");
    assert.equal(row.empiricalCorpusStatus, "not-empirical-corpus",
      row.sampleId + ": conservar estado no empírico");
    assert.equal(row.packageIntegration, false, row.sampleId + ": no integrar borrador");
    assert.ok(EXPECTED_TAGS.has(row.variantTag), row.sampleId + ": tag regional catalogado");
    if (!byTag.has(row.variantTag)) byTag.set(row.variantTag, row);
  }

  assert.equal(byTag.size, 97, relativePath + ": una muestra para cada tag catalogado");
  return byTag;
}

function withoutHostSegmenter(callback) {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  if (!descriptor || descriptor.configurable !== true) {
    throw new Error("Intl.Segmenter must be replaceable in the deterministic runtime test");
  }
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
    return callback();
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
}

function assertPublicRuntimeResult(row, granularity, result) {
  const tag = row.variantTag;
  const baseLanguage = row.baseLanguage ?? row.languageCode;
  const label = tag + "/" + granularity;
  const requiresApprovedDictionary = ["zh", "ja", "th", "vi"].includes(baseLanguage);
  const expectedDocumentStatus = requiresApprovedDictionary ? "partial" : "complete";
  const expectedSegmentationStatus = requiresApprovedDictionary && granularity === "word"
    ? "partial"
    : "complete";

  assert.equal(result.status, expectedDocumentStatus, label + ": runtime conservador y explícito");
  assert.equal(result.operation, "process-language-document", label + ": API pública");
  assert.equal(result.language.requestedTag, tag, label + ": locale solicitado");
  assert.equal(result.language.canonicalTag, tag, label + ": locale canónico exacto");
  assert.equal(result.language.baseLanguage, row.baseLanguage ?? row.languageCode,
    label + ": idioma base conservado");
  assert.equal(result.language.runtimeProfile.profileId,
    "language-runtime:" + (row.baseLanguage ?? row.languageCode) + ":1.3.0",
    label + ": perfil runtime identificable");
  assert.equal(result.language.runtimeProfile.schemaVersion, "1.3.0",
    label + ": versión de perfil");
  assert.equal(result.language.runtimeProfile.policyInheritance,
    tag === (row.baseLanguage ?? row.languageCode)
      ? "base-language-exact"
      : "inherited-from-base-language",
    label + ": política regional no fingida");
  assert.equal(result.language.declaration, "caller-explicit", label + ": idioma declarado");
  assert.equal(result.language.detection, "not-performed", label + ": no fingir detección");
  assert.equal(result.source.reconstructionExact, true, label + ": reconstrucción fuente");
  assert.equal(result.document.text, row.text, label + ": fuente literal");
  assert.equal(result.segmentation[granularity].status, expectedSegmentationStatus, label + ": estado de segmentación");
  assert.equal(result.segmentation[granularity].segmenter, "project-owned",
    label + ": backend project-owned sin ICU/CLDR del host");
  if (requiresApprovedDictionary && granularity === "word") {
    assert.ok(result.segmentation[granularity].warnings.some(warning =>
      warning.includes("no hay léxico propio aprobado")
    ), label + ": dictionary limitation is explicit");
    assert.equal(result.segmentation[granularity].segmenter, "project-owned",
      label + ": no host ICU/CLDR fallback");
  }
  assert.equal(result.segmentation[granularity].coverage.omittedBlocks, 0,
    label + ": ningún bloque omitido");
  assert.equal(result.segmentation[granularity].coverage.uncoveredTextUnitsUtf16, 0,
    label + ": cobertura UTF-16 completa");
  assert.equal(result.segmentation[granularity].coverage.structuralCoverageComplete, true,
    label + ": cobertura estructural");
  assert.equal(result.segmentation[granularity].segments.map((part) => part.text).join(""), row.text,
    label + ": reconstrucción por segmentos");

  const blocks = result.segmentation[granularity].blocks;
  assert.equal(blocks.length, 1, label + ": un bloque de texto");
  assert.equal(blocks[0].locales.length, 1, label + ": locale único");
  assert.equal(blocks[0].locales[0].requestedTag, tag, label + ": tag de bloque solicitado");
  assert.equal(blocks[0].locales[0].resolvedTag, tag, label + ": tag de bloque resuelto");
  assert.equal(blocks[0].locales[0].resolution, "exact", label + ": sin fallback");

  let expectedStart = 0;
  for (const part of result.segmentation[granularity].segments) {
    assert.equal(part.startUtf16, expectedStart, label + ": offsets contiguos");
    assert.equal(part.endUtf16, part.startUtf16 + part.text.length, label + ": ancho UTF-16");
    assert.equal(part.text, row.text.slice(part.startUtf16, part.endUtf16),
      label + ": segmento ligado a la fuente");
    expectedStart = part.endUtf16;
  }
  assert.equal(expectedStart, row.text.length, label + ": cobertura hasta el final");
}

test("RUNTIME-97: la API pública procesa muestras de palabra y oración en los 97 tags exactos", async () => {
  const wordRows = await firstSamplePerTag(
    "../data/own-language-packs/drafts/word-segmentation-97-v0.1.0/samples.jsonl"
  );
  const sentenceRows = await firstSamplePerTag(
    "../data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0/samples.jsonl"
  );

  let processedDocuments = 0;
  withoutHostSegmenter(() => {
    for (const [tag, wordRow] of wordRows) {
      const sentenceRow = sentenceRows.get(tag);
      assert.ok(sentenceRow, tag + ": muestra de oración presente");
      assert.equal(wordRow.variantTag, sentenceRow.variantTag, tag + ": tag común");
      assert.equal(wordRow.baseLanguage ?? wordRow.languageCode,
        sentenceRow.baseLanguage ?? sentenceRow.languageCode, tag + ": base común");
  
      for (const [granularity, row] of [["word", wordRow], ["sentence", sentenceRow]]) {
        const outcome = processLanguageDocument({
          projectId: "runtime-97-public-api",
          documentId: row.sampleId,
          revision: 1,
          fileName: row.sampleId + ".txt",
          bytes: new TextEncoder().encode(row.text),
          languageTag: tag
        });
  
        assertPublicRuntimeResult(row, granularity, outcome);
        processedDocuments++;
      }
    }
  });

  assert.equal(processedDocuments, 194, "97 tags × una muestra de palabra y una de oración");
  assert.equal(EXPECTED_TAGS.size, 97, "el catálogo conserva exactamente 97 tags");
  assert.equal(LANGUAGE_CATALOG.length, 30, "el conjunto base conserva 30 idiomas");
});

test("RUNTIME-97: la API pública rechaza un tag no catalogado sin sustituirlo por el idioma base", () => {
  const invalidTags = ["es-XX", "pt-BR-x-private", "zh-Hant-MO", "ta-001"];
  for (const tag of invalidTags) {
    const outcome = processLanguageDocument({
      projectId: "runtime-97-invalid-locale",
      documentId: "invalid-" + tag,
      revision: 1,
      fileName: "sample.txt",
      bytes: new TextEncoder().encode("Texto de prueba."),
      languageTag: tag
    });

    assert.equal(outcome.status, "rejected", tag + ": rechazo explícito");
    assert.equal(outcome.error.stage, "language", tag + ": rechazo antes de leer/procesar");
    assert.equal(outcome.error.code, "unsupported-language-tag", tag + ": código estable");
    assert.equal(outcome.source, null, tag + ": no fingir documento procesado");
    assert.equal(outcome.languageTag, tag, tag + ": conservar tag rechazado");
  }
});
