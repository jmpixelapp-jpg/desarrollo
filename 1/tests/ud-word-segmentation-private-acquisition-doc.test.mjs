import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TEST_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const ROOT_DIRECTORY = resolve(TEST_DIRECTORY, "..");

const [catalogText, protocol, workflow] = await Promise.all([
  readFile(resolve(ROOT_DIRECTORY, "data/external-corpus/word-segmentation-candidates.json"), "utf8"),
  readFile(resolve(ROOT_DIRECTORY, "docs/UD_WORD_SEGMENTATION_PRIVATE_ACQUISITION.md"), "utf8"),
  readFile(resolve(ROOT_DIRECTORY, "../../.github/workflows/area-1-runtime-and-corpus.yml"), "utf8")
]);
const catalog = JSON.parse(catalogText);

assert.equal(catalog.sources.length, 5);

test("el protocolo privado UD coincide con las cuatro fuentes y variantes fijadas", () => {
  assert.equal(catalog.schemaVersion, "ud-word-segmentation-source-catalog/1.0.0");
  assert.equal(catalog.purpose, "external-training-only");
  assert.deepEqual(
    catalog.sources.map(source => [source.languageBase, source.variantTag]),
    [["zh", "zh-Hant"], ["zh", "zh-Hans"], ["ja", "ja-JP"], ["vi", "vi-VN"], ["th", "th-TH"]]
  );
  assert.ok(catalog.sources.every(source => source.license === "CC BY-SA 4.0"));
  assert.ok(catalog.sources.every(source => /^[a-f0-9]{40}$/u.test(source.repositoryCommit)));
  assert.ok(catalog.sources.every(source => source.trainFile.endsWith("-train.conllu")));
  assert.equal(catalog.policy.devAndTestMayEnterTraining, false);
  assert.equal(catalog.policy.rawCorpusTextMayBeStoredInRepository, false);
  assert.equal(catalog.policy.externalRowsMayBeMergedIntoOwnLanguagePackages, false);
  assert.equal(catalog.policy.shareAlikeRequired, true);
  assert.equal(catalog.policy.modelDistributionRequiresLicenseReview, true);
});

test("la documentación declara variante, licencia, límites y retención temporal sin sobreafirmar", () => {
  for (const variant of ["zh-Hant", "zh-Hans", "ja-JP", "vi-VN", "th-TH"]) {
    assert.ok(protocol.includes(variant), "falta documentar " + variant);
  }
  assert.ok(protocol.includes("CC BY-SA 4.0"));
  assert.match(protocol, /Solo se descarga la partición `train`/u);
  assert.match(protocol, /fuera del repositorio/u);
  assert.match(protocol, /No acredita integración en `processLanguageDocument`/u);
  assert.match(protocol, /no acredita.*segmentación gold/isu);
  assert.match(protocol, /RUNTIME-30.*no.*cerrado|No acredita integración/is);
});

test("el disparador live verifica cuatro perfiles y prohíbe persistencia pública", () => {
  const start = workflow.indexOf("- name: One-time live UD annotated word segmentation acquisition");
  const end = workflow.indexOf("- name: One-time live Common Voice catalog metadata discovery", start);
  assert.ok(start >= 0, "falta el paso de adquisición UD");
  assert.ok(end > start, "no se pudo delimitar el paso UD del workflow");
  const step = workflow.slice(start, end);
  assert.ok(step.includes("[live-ud-word-segmentation]"));
  assert.ok(step.includes("RUNNER_TEMP"));
  assert.ok(step.includes("prepareUdWordSegmentationProfiles"));
  assert.ok(step.includes("recomputedSha256"));
  assert.ok(step.includes("storedInRepository: false"));
  assert.ok(step.includes("uploadedAsArtifact: false"));
  assert.ok(step.includes("devFilesDownloaded: false"));
  assert.ok(step.includes("testFilesDownloaded: false"));
  assert.ok(step.includes("result.training?.languagesTrained !== 4"));
});
