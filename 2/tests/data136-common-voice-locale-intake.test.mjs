import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import test from "node:test";
import { auditCommonVoiceLocaleIntake } from "../scripts/audit-common-voice-locale-intake.mjs";

const RELEASE = "v27.0";
const catalog = {
  targets: [
    { languageTag: "en", baseLanguage: "en" },
    { languageTag: "en-US", baseLanguage: "en" },
    { languageTag: "es", baseLanguage: "es" },
    { languageTag: "no", baseLanguage: "no" }
  ],
  packages: new Map([["en", {}], ["es", {}], ["no", {}]])
};

function commonVoiceTsv(sentence = "The harbor is quiet tonight.") {
  return [
    "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count",
    "cv-1\t" + sentence + "\ten\tgeneral\toriginal\ttrue\t3",
    "cv-2\tIgnored sentence\ten\tgeneral\toriginal\tfalse\t4",
    "cv-3\tNo clip sentence\ten\tgeneral\toriginal\ttrue\t0",
    ""
  ].join("\n");
}

async function setup() {
  const root = await mkdtemp(join(tmpdir(), "data136-cv-"));
  const input = resolve(root, "input");
  const manifestPath = resolve(root, "manifest.json");
  await mkdir(input, { recursive: true });
  return { root, input, manifestPath };
}

async function writeManifest(path, datasets) {
  await writeFile(path, JSON.stringify({
    schemaVersion: "1.0.0",
    provider: "Mozilla Data Collective",
    release: RELEASE,
    datasets
  }), "utf8");
}

async function writeLocale(input, tag, content = commonVoiceTsv()) {
  const directory = resolve(input, tag);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, "validated_sentences.tsv"), content, "utf8");
}

function attestation(languageTag, id = "abc123") {
  return {
    languageTag,
    datasetUrl: "https://mozilladatacollective.com/datasets/" + id,
    license: "CC0-1.0",
    verifiedAt: "2026-12-03"
  };
}

test("DATA-136 prepara solo locale exacta con atestación CC0 y agrega por tag", async () => {
  const temp = await setup();
  try {
    await writeLocale(temp.input, "en-US");
    await writeManifest(temp.manifestPath, [attestation("en-US")]);
    const report = await auditCommonVoiceLocaleIntake({
      inputDirectory: temp.input,
      manifestPath: temp.manifestPath,
      datasetVersion: RELEASE,
      catalog,
      writeReport: false
    });
    const us = report.perTag.find(item => item.languageTag === "en-US");
    assert.equal(us.status, "ready-for-import");
    assert.equal(us.selectedRows, 1);
    assert.equal(us.acceptedDocuments, 1);
    assert.equal(us.languageTag, "en-US");
    assert.equal(us.baseLanguage, "en");
    assert.equal(report.summary.acceptedDocuments, 1);
    assert.equal(report.summary.allTargetTagsReady, false);
    assert.equal(report.summary.allBaseLanguagesHaveAcceptedRows, false);
    assert.equal(report.policy.baseLanguageFallbackForbidden, true);
    assert.equal(report.privacy.sourceTextIncluded, false);
    assert.equal(JSON.stringify(report).includes("The harbor"), false);
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});

test("DATA-136 no procesa un archivo sin atestación CC0", async () => {
  const temp = await setup();
  try {
    await writeLocale(temp.input, "en-US", "esto no es un TSV válido");
    await writeManifest(temp.manifestPath, []);
    const report = await auditCommonVoiceLocaleIntake({
      inputDirectory: temp.input,
      manifestPath: temp.manifestPath,
      catalog,
      writeReport: false
    });
    const us = report.perTag.find(item => item.languageTag === "en-US");
    assert.equal(us.status, "blocked-file-without-cc0-attestation");
    assert.equal(us.selectedRows, 0);
    assert.equal(report.summary.acceptedDocuments, 0);
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});

test("DATA-136 rechaza directorios alias como si fueran tags canónicos", async () => {
  const temp = await setup();
  try {
    await writeLocale(temp.input, "eng");
    await writeManifest(temp.manifestPath, [attestation("en")]);
    await assert.rejects(
      auditCommonVoiceLocaleIntake({
        inputDirectory: temp.input,
        manifestPath: temp.manifestPath,
        catalog,
        writeReport: false
      }),
      /directorio no coincide con el tag canónico/
    );
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});

test("DATA-136 rechaza dos archivos para el mismo locale con guion y guion bajo", async () => {
  const temp = await setup();
  try {
    await writeLocale(temp.input, "en-US");
    await writeLocale(temp.input, "en_US");
    await writeManifest(temp.manifestPath, [attestation("en-US")]);
    await assert.rejects(
      auditCommonVoiceLocaleIntake({
        inputDirectory: temp.input,
        manifestPath: temp.manifestPath,
        catalog,
        writeReport: false
      }),
      /más de un validated_sentences.tsv/
    );
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});

test("DATA-136 rechaza licencia compuesta o URL ajena a Mozilla Data Collective", async () => {
  const temp = await setup();
  try {
    await writeManifest(temp.manifestPath, [{
      languageTag: "en-US",
      datasetUrl: "https://example.org/datasets/abc123",
      license: "CC0-1.0 and additional restrictions",
      verifiedAt: "2026-12-03"
    }]);
    await assert.rejects(
      auditCommonVoiceLocaleIntake({
        inputDirectory: temp.input,
        manifestPath: temp.manifestPath,
        catalog,
        writeReport: false
      }),
      /atestación CC0 rechazada/
    );
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});

test("DATA-136 separa locale con licencia verificada pero sin archivo local", async () => {
  const temp = await setup();
  try {
    await writeManifest(temp.manifestPath, [attestation("en-US")]);
    const report = await auditCommonVoiceLocaleIntake({
      inputDirectory: temp.input,
      manifestPath: temp.manifestPath,
      catalog,
      writeReport: false
    });
    const us = report.perTag.find(item => item.languageTag === "en-US");
    assert.equal(us.status, "license-attested-no-local-file");
    assert.equal(us.filePresent, false);
    assert.equal(us.licenseAttested, true);
    assert.equal(us.licenseAttestationIndependentlyVerified, false);
    assert.equal(report.dataset.licenseEvidence, "manifest-declared-not-independently-verified");
    assert.equal(report.policy.rightsIndependentlyVerified, false);
    assert.equal(report.summary.acceptedDocuments, 0);
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});


test("DATA-136 rechaza un manifiesto de licencia al que se accede mediante enlace simbólico", async () => {
  const temp = await setup();
  const realManifest = resolve(temp.root, "real-manifest.json");
  const linkedManifest = resolve(temp.root, "linked-manifest.json");
  try {
    await writeManifest(realManifest, [attestation("en-US")]);
    await symlink(realManifest, linkedManifest);
    await assert.rejects(
      auditCommonVoiceLocaleIntake({
        inputDirectory: temp.input,
        manifestPath: linkedManifest,
        catalog,
        writeReport: false
      }),
      /archivo regular, no vacío y dentro del límite/
    );
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});

test("DATA-136 rechaza un directorio raíz de entrada que sea enlace simbólico", async () => {
  const temp = await setup();
  const linkedInput = resolve(temp.root, "linked-input");
  try {
    await writeManifest(temp.manifestPath, [attestation("en-US")]);
    await symlink(temp.input, linkedInput, "dir");
    await assert.rejects(
      auditCommonVoiceLocaleIntake({
        inputDirectory: linkedInput,
        manifestPath: temp.manifestPath,
        catalog,
        writeReport: false
      }),
      /directorio de entrada debe ser una carpeta real/
    );
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});

test("DATA-136 no sigue un validated_sentences.tsv enlazado fuera de la carpeta de entrada", async () => {
  const temp = await setup();
  const outside = resolve(temp.root, "outside.tsv");
  const localeDir = resolve(temp.input, "en-US");
  try {
    await mkdir(localeDir, { recursive: true });
    await writeFile(outside, commonVoiceTsv(), "utf8");
    await symlink(outside, resolve(localeDir, "validated_sentences.tsv"));
    await writeManifest(temp.manifestPath, [attestation("en-US")]);
    const report = await auditCommonVoiceLocaleIntake({
      inputDirectory: temp.input,
      manifestPath: temp.manifestPath,
      catalog,
      writeReport: false
    });
    const us = report.perTag.find(item => item.languageTag === "en-US");
    assert.equal(us.filePresent, false);
    assert.equal(us.status, "license-attested-no-local-file");
    assert.equal(report.summary.acceptedDocuments, 0);
  } finally {
    await rm(temp.root, { recursive: true, force: true });
  }
});
