import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_OUTPUT_DIR,
  DEFAULT_MAX_CODE_POINTS,
  parseApprovedLiteratureData30Options,
  trainApprovedLiteratureData30
} from "../scripts/train-approved-literature-data30.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ALLOWLIST = path.resolve(HERE, "../../1/data/external-corpus/authorized-literature-sources-v1.json");
const registry = JSON.parse(await readFile(ALLOWLIST, "utf8"));
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");

function sampleFor(languageBase) {
  const unit = languageBase + " — DATA-185 source acquisition sample. «A short paragraph records an observation.» 123.\n";
  return unit.repeat(Math.ceil(4500 / Array.from(unit).length));
}
function fakeValidation({ omitLanguage = null, duplicateText = false } = {}) {
  return async (_options, dependencies) => {
    for (const source of registry.sources) {
      if (source.languageBase === omitLanguage) continue;
      const sample = duplicateText ? sampleFor("en") : sampleFor(source.languageBase);
      await dependencies.onAcquiredSample(source, sample, {
        rawSha256: sha256("raw:" + source.sourceId),
        textSha256: sha256(sample),
        rawBytes: Buffer.byteLength(sample, "utf8"),
        license: source.collectionLicense ?? source.workLicense,
        sourceUrl: source.path
          ? "https://raw.githubusercontent.com/" + source.sourceRepo + "/" + source.sourceCommit + "/" + source.path
          : source.sourceUrl,
        proofUrl: source.licenseProofUrl ?? source.rightsProofUrl,
        ocr: source.sourceType === "commons-public-domain-scan"
          ? { engine: "Tesseract", languageModel: source.ocrLanguage, unreviewed: true }
          : null
      });
    }
    return {
      status: "validated-30-language-runtime-against-allowlisted-real-text",
      languagesWithTemporaryText: 30 - (omitLanguage ? 1 : 0),
      languagesRuntimeValidated: 30 - (omitLanguage ? 1 : 0),
      trainingPerformed: false,
      layerCoverage: { syntheticTestDouble: true }
    };
  };
}

test("DATA-185 opciones limitan los artefactos al workspace privado", () => {
  const defaults = parseApprovedLiteratureData30Options([]);
  assert.equal(defaults.maxCodePoints, DEFAULT_MAX_CODE_POINTS);
  assert.equal(defaults.outputDir, DEFAULT_OUTPUT_DIR);
  assert.equal(parseApprovedLiteratureData30Options(["--max-code-points=4000"]).maxCodePoints, 4000);
  assert.equal(parseApprovedLiteratureData30Options(["--help"]).help, true);
  assert.throws(
    () => parseApprovedLiteratureData30Options(["--output-dir=C:\\temp\\external-data"]),
    error => error?.code === "OUTPUT_PATH_NOT_PRIVATE"
  );
  assert.throws(
    () => parseApprovedLiteratureData30Options(["--max-code-points=3999"]),
    error => error?.code === "INVALID_ARGUMENT"
  );
  assert.throws(
    () => parseApprovedLiteratureData30Options(["--max-code-points=4000","--max-code-points=5000"]),
    error => error?.code === "INVALID_ARGUMENT"
  );
});

test("procesa la allowlist canónica en 30 idiomas y prepara señales sin escribir corpus propio", async () => {
  const progress = [];
  const result = await trainApprovedLiteratureData30({
    maxCodePoints: 12000,
    writeArtifacts: false
  }, {
    registry,
    validateImpl: fakeValidation(),
    onProgress: item => progress.push(item)
  });
  assert.equal(progress.length, 30);
  assert.ok(progress.every(item => item.event === "source-prepared" &&
    item.expectedSources === 30 && item.completedSources >= 1 &&
    Number.isSafeInteger(item.sampledCodePoints) &&
    Number.isSafeInteger(item.rawSourceBytes)));
  assert.equal(JSON.stringify(progress).includes("A short paragraph records an observation."), false);
  assert.equal(result.status, "complete-30-language-external-auxiliary-training");
  assert.equal(result.report.sourceCount, 30);
  assert.equal(result.report.baseLanguageCount, 30);
  assert.equal(result.report.exactSourceLocaleCount, 27);
  assert.equal(result.report.sources.find(item => item.languageBase === "en").sourceLocale, "en-CA");
  assert.equal(result.report.sources.find(item => item.languageBase === "ro").sourceLocale, null);
  assert.equal(result.report.sources.find(item => item.languageBase === "ro").sourceLanguageDescription, "Romanian");
  assert.equal(result.report.targetVariantCoverageCount, 0);
  assert.equal(result.report.trainingRecordCount, 30);
  assert.equal(result.report.holdoutEvaluation.recordsEvaluated, 30);
  assert.equal(result.report.holdoutEvaluation.independentGoldValidation, false);
  assert.equal(result.report.classification.data30OwnedCorpusEffect, "none");
  assert.equal(result.report.classification.productIncorporationAllowed, false);
  assert.equal(result.report.provenance.rawSourceTextPersisted, false);
  assert.equal(result.report.provenance.rawSourceTextPrinted, false);
  assert.equal(result.report.sources.length, 30);
  assert.equal(result.profile.languageCount, 30);
  assert.equal(result.profile.languages.length, 30);
  assert.ok(result.profile.languages.every(item => item.recordCount === 1));
  assert.equal(result.artifacts, null);

  const serialized = JSON.stringify({ report: result.report, profile: result.profile });
  for (const source of registry.sources) {
    const sample = sampleFor(source.languageBase);
    assert.equal(serialized.includes(sample), false, "El texto fuente no debe salir del callback.");
  }
  assert.equal(serialized.includes("A short paragraph records an observation."), false);
  assert.equal(serialized.includes('"ngramStringsStored":false'), true);
  assert.equal(serialized.includes('"countsBySha256"'), true);
});

test("la cobertura incompleta se bloquea y no se declara un entrenamiento 30/30", async () => {
  await assert.rejects(
    () => trainApprovedLiteratureData30({ writeArtifacts: false }, {
      registry,
      validateImpl: fakeValidation({ omitLanguage: "ta" })
    }),
    error => error?.code === "DATA30_ACQUISITION_INCOMPLETE"
  );
});

test("registra duplicados entre fuentes externas sin ocultarlos ni reasignar idioma", async () => {
  const result = await trainApprovedLiteratureData30({ writeArtifacts: false }, {
    registry,
    validateImpl: fakeValidation({ duplicateText: true })
  });
  assert.equal(result.report.sourceCount, 30);
  assert.ok(result.report.duplicateSampleGroups.length > 0);
  assert.ok(result.report.duplicateSampleGroups.every(group => group.languages.length > 1));
  assert.equal(result.report.baseLanguageCount, 30);
});

test("no acepta una allowlist alterada ni fuentes fuera de la identidad exacta permitida", async () => {
  const altered = structuredClone(registry);
  altered.sources[0].sourceId = "unapproved-source";
  await assert.rejects(
    () => trainApprovedLiteratureData30({ writeArtifacts: false }, {
      registry: altered,
      validateImpl: fakeValidation()
    }),
    error => error?.code === "SOURCE_NOT_ALLOWLISTED" || error?.code === "SOURCE_REGISTRY_INVALID"
  );
});
