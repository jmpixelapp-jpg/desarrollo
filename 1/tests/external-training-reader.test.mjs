import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  inspectExternalTrainingManifest,
  iterateExternalTrainingRecords,
  parseOptions
} from "../scripts/read-external-training-manifest.mjs";

const sha = (value) => createHash("sha256").update(value, "utf8").digest("hex");
const capturedAt = "2026-12-02T14:00:00.000Z";
const TATOEBA_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const CV_URL = "https://creativecommons.org/publicdomain/zero/1.0/";

function createTatoebaRecord() {
  const text = "The lantern is beside the window.";
  const sourceSentenceId = 910001;
  const sourceSentenceUrl = "https://tatoeba.org/en/sentences/show/" + sourceSentenceId;
  return {
    schemaVersion: "external-training-record/1.0.0",
    recordId: "tatoeba:" + sourceSentenceId,
    source: "tatoeba",
    sourceSentenceId,
    sourceSentenceUrl,
    sourceApiQueryUrl: "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC0%201.0&sort=created",
    languageBase: "en",
    languageName: "English",
    sourceLanguageCode: "eng",
    text,
    license: "CC0 1.0",
    licenseUrl: TATOEBA_URL,
    contributor: "test_contributor",
    attributionRequired: false,
    attributionText: "test_contributor, Tatoeba sentence " + sourceSentenceId + ", " + sourceSentenceUrl + " (CC0 1.0)",
    capturedAt,
    textSha256: sha(text),
    trainingPurpose: "model-training-only",
    split: "train",
    reviewStatus: "external-source-not-human-adjudicated",
    privacyScreen: "contact-pattern-filter-passed; full privacy review pending"
  };
}

function createCommonVoiceRecord() {
  const text = "A bright star appears above the hill.";
  return {
    schemaVersion: "external-training-record/1.0.0",
    recordId: "common-voice-27:pt:" + "a".repeat(24),
    source: "mozilla-common-voice",
    sourceDataset: "Common Voice Scripted Speech",
    sourceDatasetId: "cmu5wui2w00e8nq07idithpm6",
    sourceDatasetUrl: "https://mozilladatacollective.com/datasets/cmu5wui2w00e8nq07idithpm6",
    sourceRelease: "27.0",
    languageBase: "pt",
    sourceLocale: "pt",
    sourceLanguageCode: "por",
    sourceDocumentationUrl: "https://common-voice.github.io/common-voice-docs/en/datasets/",
    sourceDataPlatformUrl: "https://mozilladatacollective.com/",
    sourceFileName: "train.tsv",
    sourceFileSha256: sha("source-artifact"),
    sourceRowNumber: 2,
    text,
    license: "CC0-1.0",
    licenseUrl: CV_URL,
    contributor: "Mozilla Common Voice community (speaker identifiers intentionally discarded)",
    capturedAt,
    textSha256: sha(text),
    trainingPurpose: "model-training-only",
    split: "train",
    reviewStatus: "externally-validated-training-partition; not-human-adjudicated-for-project",
    privacyScreen: "speaker-id, clip-path, audio and demographic fields discarded; no re-identification"
  };
}

async function makeFixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-training-reader-"));
  const acquired = path.join(root, "acquired");
  const manifests = path.join(acquired, "training-manifests");
  const tatoeba = path.join(acquired, "tatoeba");
  const commonVoice = path.join(acquired, "common-voice");
  await mkdir(acquired, { recursive: true });
  await Promise.all([mkdir(manifests), mkdir(tatoeba), mkdir(commonVoice)]);

  const tatoebaRecord = createTatoebaRecord();
  const cvRecord = createCommonVoiceRecord();
  const tatoebaContent = JSON.stringify(tatoebaRecord) + "\n";
  const cvContent = JSON.stringify(cvRecord) + "\n";
  const tatoebaFile = "tatoeba-en-2026-12-02.training.jsonl";
  const cvFile = "common-voice-pt-27.0-2026-12-02.training.jsonl";
  await Promise.all([
    writeFile(path.join(tatoeba, tatoebaFile), tatoebaContent, "utf8"),
    writeFile(path.join(commonVoice, cvFile), cvContent, "utf8")
  ]);
  const manifest = {
    schemaVersion: "external-training-input-manifest/1.0.0",
    status: "ready-with-coverage-gaps",
    createdAt: capturedAt,
    purpose: "external-corpora-model-training-only",
    split: "train-only",
    targetLanguageCount: 30,
    languagesWithDataCount: 2,
    languagesWithoutData: ["zh", "es", "fr", "de"],
    languageCoveragePercent: 6.67,
    totalRecords: 2,
    fileCount: 2,
    recordsByLanguage: { en: 1, pt: 1 },
    recordsBySource: { "mozilla-common-voice": 1, tatoeba: 1 },
    audits: [
      { source: "tatoeba", status: "pass-with-coverage-gaps", totalRecords: 1, issueCount: 0 },
      { source: "mozilla-common-voice", status: "pass-with-coverage-gaps", totalRecords: 1, issueCount: 0 }
    ],
    files: [
      {
        source: "tatoeba",
        sourceRecordSchema: "external-training-record/1.0.0",
        languageBase: "en",
        sourceLanguageCode: "eng",
        licenses: ["CC0 1.0"],
        split: "train",
        purpose: "model-training-only",
        relativePath: "../tatoeba/" + tatoebaFile,
        fileSha256: sha(tatoebaContent),
        recordCount: 1,
        sourceManifest: "tatoeba-2026-12-02.summary.json"
      },
      {
        source: "mozilla-common-voice",
        sourceRecordSchema: "external-training-record/1.0.0",
        release: "27.0",
        languageBase: "pt",
        locale: "pt",
        sourceLanguageCode: "por",
        sourceDatasetId: "cmu5wui2w00e8nq07idithpm6",
        sourceDatasetUrl: "https://mozilladatacollective.com/datasets/cmu5wui2w00e8nq07idithpm6",
        locale: "pt",
        licenses: ["CC0-1.0"],
        split: "train",
        purpose: "model-training-only",
        relativePath: "../common-voice/" + cvFile,
        fileSha256: sha(cvContent),
        sourceArtifactSha256: sha("source-artifact"),
        recordCount: 1,
        sourceManifest: "common-voice-pt-27.0-2026-12-02.summary.json"
      }
    ],
    dataPolicy: {
      transcriptTextCopiedIntoManifest: false,
      externalDataMergedIntoOwnCorpus: false,
      validationOrTestRowsIncluded: false,
      commonVoiceAudioIncluded: false,
      commonVoiceSpeakerIdentifiersIncluded: false,
      commonVoiceDatasetMayBeRehostedOrReshared: false
    },
    integrationBoundary: "This manifest indexes audited training files only; it does not train a model or define validation/test data."
  };
  const manifestPath = path.join(manifests, "external-training-input-2026-12-02.manifest.json");
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return { root, manifestPath, manifest, tatoebaFilePath: path.join(tatoeba, tatoebaFile), cvFilePath: path.join(commonVoice, cvFile) };
}

test("verifica todos los SHA-256 antes de exponer registros train por streaming", async () => {
  const fixture = await makeFixture();
  try {
    const inspection = await inspectExternalTrainingManifest({ manifestPath: fixture.manifestPath });
    assert.equal(inspection.status, "verified");
    assert.equal(inspection.fileCount, 2);
    assert.equal(inspection.totalRecords, 2);
    assert.equal(inspection.languagesWithDataCount, 2);
    assert.equal(inspection.totalVerifiedBytes > 0, true);

    const records = [];
    for await (const record of iterateExternalTrainingRecords({ manifestPath: fixture.manifestPath })) {
      records.push(record);
    }
    assert.equal(records.length, 2);
    assert.deepEqual(new Set(records.map((record) => record.source)), new Set(["tatoeba", "mozilla-common-voice"]));
    assert.ok(records.every((record) => record.split === "train"));
    assert.ok(records.every((record) => record.trainingPurpose === "model-training-only"));
    assert.equal(records.some((record) => record.text === "The lantern is beside the window."), true);
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rechaza modificaciones del JSONL antes de entregar el primer registro", async () => {
  const fixture = await makeFixture();
  try {
    await writeFile(fixture.tatoebaFilePath, JSON.stringify(createTatoebaRecord()) + "\nchanged\n", "utf8");
    await assert.rejects(
      inspectExternalTrainingManifest({ manifestPath: fixture.manifestPath }),
      (error) => error.code === "file-hash-mismatch"
    );
    const iterator = iterateExternalTrainingRecords({ manifestPath: fixture.manifestPath });
    await assert.rejects(iterator.next(), (error) => error.code === "file-hash-mismatch");
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rechaza registros train con licencia o privacidad incorrecta aunque se regenere el SHA del archivo", async () => {
  const fixture = await makeFixture();
  try {
    const record = createCommonVoiceRecord();
    record.client_id = "speaker-secret";
    const content = JSON.stringify(record) + "\n";
    await writeFile(fixture.cvFilePath, content, "utf8");
    fixture.manifest.files[1].fileSha256 = sha(content);
    await writeFile(fixture.manifestPath, JSON.stringify(fixture.manifest, null, 2) + "\n", "utf8");
    const iterator = iterateExternalTrainingRecords({ manifestPath: fixture.manifestPath });
    const first = await iterator.next();
    assert.equal(first.done, false);
    await assert.rejects(iterator.next(), (error) => error.code === "common-voice-record-contract");
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rechaza rutas del manifiesto que escapan del directorio privado de adquisición", async () => {
  const fixture = await makeFixture();
  try {
    fixture.manifest.files[0].relativePath = "../../../../etc/passwd";
    await writeFile(fixture.manifestPath, JSON.stringify(fixture.manifest, null, 2) + "\n", "utf8");
    await assert.rejects(
      inspectExternalTrainingManifest({ manifestPath: fixture.manifestPath }),
      (error) => error.code === "ENOENT" || error.code === "path-outside-acquired-root"
    );
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});


test("rechaza IDs Common Voice ajenos al idioma/locale en el manifiesto", async () => {
  const fixture = await makeFixture();
  try {
    fixture.manifest.files[1].sourceDatasetId = "cmu5x7cbc00dqo1071wdidlpf";
    fixture.manifest.files[1].sourceDatasetUrl =
      "https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf";
    await writeFile(fixture.manifestPath, JSON.stringify(fixture.manifest, null, 2) + "\n", "utf8");
    await assert.rejects(
      inspectExternalTrainingManifest({ manifestPath: fixture.manifestPath }),
      (error) => error.code === "common-voice-package-id-mismatch"
    );
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rechaza locales regionales y manifiestos Common Voice sin paquete oficial", async () => {
  for (const mutate of [
    file => { file.locale = "pt-BR"; },
    file => { delete file.sourceDatasetId; delete file.sourceDatasetUrl; }
  ]) {
    const fixture = await makeFixture();
    try {
      mutate(fixture.manifest.files[1]);
      await writeFile(fixture.manifestPath, JSON.stringify(fixture.manifest, null, 2) + "\n", "utf8");
      await assert.rejects(
        inspectExternalTrainingManifest({ manifestPath: fixture.manifestPath }),
        error => error.code === "common-voice-entry-contract"
      );
    } finally {
      await rm(fixture.root, { recursive: true, force: true });
    }
  }
});

test("rechaza un catálogo oficial local alterado que introduce un locale regional", async () => {
  const fixture = await makeFixture();
  try {
    const catalog = JSON.parse(await readFile(
      new URL("../data/external-corpus/common-voice-v27-availability.json", import.meta.url),
      "utf8"
    ));
    const portuguese = catalog.packages.find(item => item.languageBase === "pt");
    assert.ok(portuguese, "el catálogo debe incluir el paquete base portugués");
    portuguese.locale = "pt-BR";
    const alteredCatalogPath = path.join(fixture.root, "altered-common-voice-catalog.json");
    await writeFile(alteredCatalogPath, JSON.stringify(catalog), "utf8");
    await assert.rejects(
      inspectExternalTrainingManifest(
        { manifestPath: fixture.manifestPath },
        { commonVoiceCatalogPath: alteredCatalogPath }
      ),
      error => error.code === "common-voice-catalog-invalid"
    );
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rechaza IDs Common Voice del registro que difieren del manifiesto aunque el SHA del JSONL se regenere", async () => {
  const fixture = await makeFixture();
  try {
    const record = createCommonVoiceRecord();
    record.sourceDatasetId = "cmu5x7cbc00dqo1071wdidlpf";
    record.sourceDatasetUrl = "https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf";
    const content = JSON.stringify(record) + "\n";
    await writeFile(fixture.cvFilePath, content, "utf8");
    fixture.manifest.files[1].fileSha256 = sha(content);
    await writeFile(fixture.manifestPath, JSON.stringify(fixture.manifest, null, 2) + "\n", "utf8");
    const iterator = iterateExternalTrainingRecords({ manifestPath: fixture.manifestPath });
    assert.equal((await iterator.next()).done, false);
    await assert.rejects(
      iterator.next(),
      (error) => error.code === "common-voice-record-contract"
    );
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
  }
});

test("rechaza opciones ausentes, duplicadas y desconocidas", () => {
  assert.equal(parseOptions(["--help"]).help, true);
  assert.equal(parseOptions(["--manifest=RUTA/file.json"]).manifestPath.endsWith("RUTA/file.json"), true);
  assert.throws(() => parseOptions([]), (error) => error instanceof Error);
  assert.throws(() => parseOptions(["--manifest=a", "--manifest=b"]), /Use una única opción/u);
  assert.throws(() => parseOptions(["--unknown=x"]), /Use una única opción/u);
});
