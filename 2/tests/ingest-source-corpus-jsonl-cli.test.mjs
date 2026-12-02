import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { execFile as execFileCallback } from "node:child_process";
import { ingestSourceCorpusJsonlResource } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import {
  decodeStrictUtf8,
  validateSourceCorpusJsonlManifest
} from "../scripts/ingest-source-corpus-jsonl.mjs";

const execFile = promisify(execFileCallback);
const SCRIPT_PATH = fileURLToPath(new URL("../scripts/ingest-source-corpus-jsonl.mjs", import.meta.url));

const LANGUAGE_SAMPLES = [
  ["en", "The cat waits.", "Latn", "ltr"],
  ["zh", "中文故事。", "Hani", "ltr"],
  ["es", "El niño llegó.", "Latn", "ltr"],
  ["fr", "Élève calme.", "Latn", "ltr"],
  ["de", "Die Straße.", "Latn", "ltr"],
  ["ru", "Привет, мир.", "Cyrl", "ltr"],
  ["ja", "日本語の物語。", "Hani", "ltr"],
  ["pt", "Coração aberto.", "Latn", "ltr"],
  ["it", "L'azione continua.", "Latn", "ltr"],
  ["ar", "مرحبا بالعالم؟", "Arab", "rtl"],
  ["ko", "한국어 문장.", "Hang", "ltr"],
  ["nl", "De jongen wacht.", "Latn", "ltr"],
  ["hi", "नमस्ते दुनिया।", "Deva", "ltr"],
  ["bn", "বাংলা ভাষা।", "Beng", "ltr"],
  ["ur", "اردو زبان۔", "Arab", "rtl"],
  ["tr", "Türkçe öykü.", "Latn", "ltr"],
  ["pl", "Żółć rośnie.", "Latn", "ltr"],
  ["sv", "Åäö står här.", "Latn", "ltr"],
  ["fa", "فارسی زبان۔", "Arab", "rtl"],
  ["id", "Bahasa cerita.", "Latn", "ltr"],
  ["vi", "Tiếng Việt hay.", "Latn", "ltr"],
  ["el", "Ελληνικά λόγια.", "Grek", "ltr"],
  ["he", "שלום עולם!", "Hebr", "rtl"],
  ["uk", "Україна живе.", "Cyrl", "ltr"],
  ["ro", "Știință nouă.", "Latn", "ltr"],
  ["cs", "Příliš žluťoučký.", "Latn", "ltr"],
  ["th", "ภาษาไทยวันนี้.", "Thai", "ltr"],
  ["da", "Rødgrød smager.", "Latn", "ltr"],
  ["no", "Bokmål tekst.", "Latn", "ltr"],
  ["ta", "தமிழ் மொழி.", "Taml", "ltr"]
];

function createRows(language, variantTag, text) {
  const partitions = ["development", "validation", "test"];
  const tagKey = variantTag.replace(/[^A-Za-z0-9]/gu, "-");
  return partitions.map((partition, index) => ({
    schemaVersion: "1.0.0",
    documentId: "qa-" + language + "-" + tagKey + "-document-" + index,
    variantTag,
    script: LANGUAGE_SAMPLES.find(item => item[0] === language)[2],
    direction: LANGUAGE_SAMPLES.find(item => item[0] === language)[3],
    genre: index === 1 ? "memoir" : "short-story",
    sourceId: "qa-" + language + "-" + tagKey + "-source-" + index,
    sourceOwnerId: index === 1 ? "qa-" + language + "-owner-b" : "qa-" + language + "-owner-a",
    partition,
    text: text + " " + (index + 1),
    sourceOrigin: "original",
    recordKind: "single-language",
    goldBaseLanguages: [language],
    rightsBasis: "author-owned",
    dataClassification: "owned-nonpersonal",
    piiDisposition: "none-identified",
    sourceAvailable: true,
    rightsStatus: "approved",
    rightsGrantReference: "qa-rights:" + language,
    rightsReviewReference: "qa-rights-review:" + language,
    privacyStatus: "approved",
    privacyReviewReference: "qa-privacy-review:" + language,
    goldReviewStatus: "pending",
    goldAdjudicated: false
  }));
}

function buildJsonl(rows) {
  return rows.map(row => JSON.stringify(row)).join("\n") + "\n";
}

function buildManifest(language, variantTag, bytes, tags, resourceVariantTags = [variantTag]) {
  const [, , script, direction] = LANGUAGE_SAMPLES.find(item => item[0] === language);
  return {
    schemaVersion: "1.0.0",
    projectId: "qa-jsonl-ingestion-" + language,
    baseLanguage: language,
    targetVariantTags: [...tags],
    resource: {
      resourceId: "qa-" + language + "-literary-resource",
      family: "literary-corpus",
      relativePath: "fixtures/" + language + "/literary.jsonl",
      languageTag: variantTag,
      variantTags: [...resourceVariantTags],
      observedScripts: [script],
      direction,
      origin: "project-authored",
      rightsHolderReference: "project",
      rightsGrantReference: "qa-rights:" + language,
      creatorReference: "qa-creator:" + language,
      sourceReference: "qa-source-record:" + language,
      createdAt: "2026-12-02T00:00:00.000Z",
      privacyStatus: "non-personal",
      review: {
        status: "pending",
        reviewerReferences: [],
        evidenceReference: "qa-review-pending:" + language
      }
    }
  };
}

test("el importador de corpus recorre los 30 idiomas y los 97 tags con tres documentos por variante", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  assert.equal(catalog.baseLanguageCount, 30);
  assert.equal(catalog.targetVariantCount, 97);

  let observedVariants = 0;
  for (const [language, sample, script, direction] of LANGUAGE_SAMPLES) {
    const targetTags = catalog.packages.get(language).targetVariantTags;
    const rows = targetTags.flatMap(variantTag => createRows(language, variantTag, sample));
    const jsonlText = buildJsonl(rows);
    const rawBytes = new TextEncoder().encode(jsonlText);
    const manifest = buildManifest(
      language, targetTags[0], rawBytes, targetTags, targetTags
    );
    const validated = await validateSourceCorpusJsonlManifest(manifest, rawBytes, catalog);
    const result = ingestSourceCorpusJsonlResource({ ...validated, jsonlText });

    assert.equal(result.baseLanguage, language, language);
    assert.equal(result.documentCount, targetTags.length * 3, language);
    assert.equal(result.resourceReviewStatus, "pending", language);
    assert.equal(result.reviewAssurance, "caller-attested-not-authenticated", language);
    assert.equal(result.variantResults.length, targetTags.length, language);
    assert.equal(result.gateEffect, "none", language);
    assert.ok(result.documents.every(document => document.script === script), language);
    assert.ok(result.documents.every(document => document.sourceDirection === direction), language);
    for (const variant of result.variantResults) {
      assert.ok(targetTags.includes(variant.languageTag), language + ":" + variant.languageTag);
      assert.equal(variant.meetsStructuralMinimum, true, language + ":" + variant.languageTag);
      assert.equal(variant.documentCount, 3, language + ":" + variant.languageTag);
      assert.equal(variant.completeDocumentCount, 3, language + ":" + variant.languageTag);
      observedVariants += 1;
    }
    const serialized = JSON.stringify(result);
    for (const row of rows) assert.equal(serialized.includes(row.text), false, language);
  }
  assert.equal(observedVariants, 97);
});

test("rechaza alcances de variante incompletos, mezclados o ajenos al idioma base", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const language = "es";
  const variantTag = catalog.packages.get(language).targetVariantTags[0];
  const text = buildJsonl(createRows(language, variantTag, "La historia empieza."));
  const bytes = new TextEncoder().encode(text);
  const manifest = buildManifest(
    language, variantTag, bytes, catalog.packages.get(language).targetVariantTags
  );

  await assert.rejects(
    validateSourceCorpusJsonlManifest({
      ...manifest,
      targetVariantTags: ["es", "es-MX"]
    }, bytes, catalog),
    /exactamente los tags/
  );
  await assert.rejects(
    validateSourceCorpusJsonlManifest({
      ...manifest,
      baseLanguage: "pt"
    }, bytes, catalog),
    /exactamente los tags/
  );
  await assert.rejects(
    validateSourceCorpusJsonlManifest({
      ...manifest,
      resource: { ...manifest.resource, origin: "third-party-import" }
    }, bytes, catalog),
    /Solo se admiten originales/
  );
});

test("no permite que la ruta de literatura/diálogo declare revisiones o gold inexistentes", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const variantTag = catalog.packages.get("es").targetVariantTags[0];
  const text = buildJsonl(createRows("es", variantTag, "La historia empieza."));
  const bytes = new TextEncoder().encode(text);
  const manifest = buildManifest(
    "es", variantTag, bytes, catalog.packages.get("es").targetVariantTags
  );

  await assert.rejects(
    validateSourceCorpusJsonlManifest({
      ...manifest,
      resource: { ...manifest.resource, family: "gold-evaluation" }
    }, bytes, catalog),
    /literary-corpus o dialogue-corpus/
  );
  await assert.rejects(
    validateSourceCorpusJsonlManifest({
      ...manifest,
      resource: {
        ...manifest.resource,
        review: {
          status: "pending",
          reviewerReferences: ["reviewer-ficticio"],
          evidenceReference: "qa-review"
        }
      }
    }, bytes, catalog),
    /pending no puede declarar revisores/
  );
});

test("el decodificador JSONL rechaza UTF-8 inválido y BOM y conserva texto literal", () => {
  const original = "Tiếng Việt — e\u0301";
  assert.equal(decodeStrictUtf8(new TextEncoder().encode(original)), original);
  assert.throws(() => decodeStrictUtf8(Uint8Array.from([0xc3, 0x28])), /UTF-8 válido/);
  assert.throws(
    () => decodeStrictUtf8(new TextEncoder().encode("\uFEFF{}")),
    /BOM UTF-8/
  );
});

test("el CLI ejecuta el JSONL local, informa revisión pendiente y no sobrescribe reportes", async t => {
  const directory = await mkdtemp(join(tmpdir(), "area2-jsonl-cli-"));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const language = "es";
  const variantTag = catalog.packages.get(language).targetVariantTags[0];
  const rows = createRows(language, variantTag, "El capítulo original de prueba.");
  const jsonlText = buildJsonl(rows);
  const bytes = new TextEncoder().encode(jsonlText);
  const manifest = buildManifest(
    language, variantTag, bytes, catalog.packages.get(language).targetVariantTags
  );
  const manifestPath = join(directory, "manifest.json");
  const inputPath = join(directory, "original.jsonl");
  const outputPath = join(directory, "report.json");
  await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
  await writeFile(inputPath, bytes);

  const { stdout, stderr } = await execFile(process.execPath, [
    SCRIPT_PATH,
    "--manifest", manifestPath,
    "--input", inputPath,
    "--output", outputPath,
    "--pretty"
  ]);
  assert.equal(stdout, "");
  assert.equal(stderr, "");
  const reportText = await readFile(outputPath, "utf8");
  const report = JSON.parse(reportText);
  assert.equal(report.tool, "area2-source-corpus-jsonl-ingestion");
  assert.equal(report.baseLanguage, language);
  assert.equal(report.documentCount, 3);
  assert.equal(report.resourceReviewStatus, "pending");
  assert.equal(report.reviewAssurance, "caller-attested-not-authenticated");
  assert.equal(report.sourceTextIncluded, false);
  assert.equal(report.sourceCorpusPersisted, false);
  assert.equal(report.gateEffect, "none");
  assert.equal(reportText.includes(rows[0].text), false);

  await assert.rejects(
    execFile(process.execPath, [
      SCRIPT_PATH, "--manifest", manifestPath, "--input", inputPath,
      "--output", outputPath
    ]),
    error => error && error.code === 2
  );
});

test("el parser CLI rechaza argumentos duplicados y manifiestos fuera de ruta local", async () => {
  const { parseSourceCorpusJsonlCliArguments } =
    await import("../scripts/ingest-source-corpus-jsonl.mjs");
  assert.throws(() => parseSourceCorpusJsonlCliArguments(["--manifest", "a.json"]), /obligatoria/);
  assert.throws(() => parseSourceCorpusJsonlCliArguments([
    "--manifest", "a.json", "--input", "a.jsonl", "--input", "b.jsonl"
  ]), /repetida/);
  assert.throws(() => parseSourceCorpusJsonlCliArguments([
    "--manifest", "-", "--input", "-"
  ]), /archivo local/);
});
