import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectProjectTestFiles, RETIRED_EXTERNAL_CORPUS_TEST_FILES } from "../scripts/run-project-tests.mjs";
import {
  normalizeCommonCorpusRows,
  parseCommonVoiceValidatedSentencesTsv,
  validateCommonVoiceLicenseManifest,
  findCommonVoiceValidatedSentencesTsvFiles,
  parseTatoebaCc0Tsv,
  prepareExternalTrainingRecords,
  trainCharacterNgramProfiles,
  scoreTextAgainstNgramProfile,
  evaluateCharacterNgramHoldout,
  main as prepareExternalTrainingMain
} from "../scripts/prepare-external-training-corpus.mjs";
import {
  assertArea2ExternalDatasetAllowed,
  assertArea2CommonVoicePreparedRecords
} from "../scripts/external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import {
  auditCommonVoiceLocaleIntake,
  runCommonVoiceLocaleIntakeCli
} from "../scripts/audit-common-voice-locale-intake.mjs";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = join(packageRoot, "src");

async function collectTypeScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectTypeScriptFiles(absolute));
    } else if (entry.isFile() && entry.name.endsWith(".ts")) {
      files.push(absolute);
    }
  }
  return files.sort();
}

function getStaticImportSpecifiers(source) {
  const specifiers = [];
  const lines = source.split(/\r?\n/u);
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^\s*import\b/u.test(lines[index])) continue;
    let statement = lines[index];
    while (!/\bfrom\s*["']|^\s*import\s*["']/mu.test(statement) &&
        index + 1 < lines.length) {
      statement += "\n" + lines[index + 1];
      index += 1;
      if (/;\s*$/u.test(lines[index])) break;
    }
    const match = /^\s*import\s*["']([^"']+)["']/u.exec(statement) ??
      /\bfrom\s*["']([^"']+)["']/u.exec(statement);
    if (match) specifiers.push(match[1]);
  }
  return specifiers;
}

test("el paquete mantiene cero dependencias de runtime y fija solo herramientas de desarrollo aprobadas", async () => {
  const manifest = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));
  assert.deepEqual(manifest.dependencies ?? {}, {});
  assert.deepEqual(manifest.optionalDependencies ?? {}, {});
  assert.deepEqual(manifest.peerDependencies ?? {}, {});
  assert.deepEqual(Object.keys(manifest.devDependencies ?? {}).sort(), ["hyparquet", "typescript"]);
  assert.equal(manifest.devDependencies.hyparquet, "1.34.1");
  assert.equal(manifest.engines?.node, ">=22.13.0");
});

test("los imports de producto son propios salvo infraestructura Node explícitamente permitida", async () => {
  const files = await collectTypeScriptFiles(sourceRoot);
  const allowedNodeBuiltins = new Set(["node:crypto"]);
  assert.ok(files.length > 0, "debe existir al menos un módulo TypeScript");
  for (const file of files) {
    const source = await readFile(file, "utf8");
    for (const specifier of getStaticImportSpecifiers(source)) {
      assert.ok(
        specifier.startsWith("./") ||
          specifier.startsWith("../") ||
          allowedNodeBuiltins.has(specifier),
        file + " importa un módulo externo no permitido: " + specifier
      );
    }
  }
});

test("el código de producto no delega trabajo a procesos, ejecutables o red", async () => {
  const files = await collectTypeScriptFiles(sourceRoot);
  const forbidden = [
    [/\brequire\s*\(/u, "require"],
    [/\bawait\s+import\s*\(/u, "dynamic import"],
    [/=\s*import\s*\(/u, "dynamic import"],
    [/\breturn\s+import\s*\(/u, "dynamic import"],
    [/\bchild_process\b/u, "child_process"],
    [/\bspawn(?:Sync)?\s*\(/u, "spawn"],
    [/\bexecFile(?:Sync)?\s*\(/u, "execFile"],
    [/\bexecSync\s*\(/u, "execSync"],
    [/\bfetch\s*\(/u, "fetch"],
    [/\bnew\s+WebSocket\s*\(/u, "WebSocket"],
    [/\bnew\s+XMLHttpRequest\s*\(/u, "XMLHttpRequest"]
  ];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    for (const [pattern, label] of forbidden) {
      assert.doesNotMatch(source, pattern, file + " contiene una operación externa: " + label);
    }
  }
});

test("la suite global excluye de forma explícita las pruebas de pipelines externos retirados", async () => {
  const manifest = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));
  assert.equal(manifest.scripts.test, "npm run build && node scripts/run-project-tests.mjs");
  const files = await collectProjectTestFiles();
  const names = new Set(files.map(file => basename(file)));
  assert.ok(names.has("own-development-policy.test.mjs"));
  for (const retiredFile of RETIRED_EXTERNAL_CORPUS_TEST_FILES) {
    assert.equal(names.has(retiredFile), false, retiredFile + " no debe ejecutarse en la suite global");
  }
});

test("Common Voice training requires the complete 97-tag catalog and rejects non-target tags", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const allowedTags = catalog.targets.map(target => target.languageTag);
  assert.equal(allowedTags.length, 97);
  const valid = {
    datasetId: "mozilla-common-voice",
    datasetVersion: "v27.0",
    license: "cc0-1.0",
    textType: "sentence",
    audioIncluded: false,
    speakerMetadataIncluded: false,
    languageTag: "en-US",
    languageTagWasExplicit: true,
    sourceLanguageCode: "en-US",
    baseLanguage: "en",
    text: "sample text",
    sourceUrl: "https://mozilladatacollective.com/datasets/example",
    textSha256: "bc658c641ef71739fb9995bded59b21150bbff4367f6e4e4c7934b489b9d2c00"
  };
  assert.equal(assertArea2CommonVoicePreparedRecords([valid], { allowedTags }), true);
  assert.throws(
    () => assertArea2CommonVoicePreparedRecords([{ ...valid, languageTag: "en-XX", sourceLanguageCode: "en-XX" }], { allowedTags }),
    /exact-tag sentence-only schema/u
  );
  assert.throws(
    () => assertArea2CommonVoicePreparedRecords([{ ...valid, languageTagWasExplicit: false }], { allowedTags }),
    /exact-tag sentence-only schema/u
  );
  assert.throws(
    () => assertArea2CommonVoicePreparedRecords([valid]),
    /complete, exact, unique 97-tag DATA-30 allowlist/u
  );
  assert.throws(
    () => assertArea2CommonVoicePreparedRecords([valid], { allowedTags: ["en-US"] }),
    /complete, exact, unique 97-tag DATA-30 allowlist/u
  );
  const forgedAllowlist = [...allowedTags];
  forgedAllowlist[0] = "xx-ZZ";
  assert.throws(
    () => assertArea2CommonVoicePreparedRecords([valid], { allowedTags: forgedAllowlist }),
    /does not exactly match the canonical DATA-30 97-tag registry/u
  );
});

test("DATA-30 permits only the source-specific Common Voice and Wikisource intake paths", async () => {
  assert.doesNotThrow(() => assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training"));
  assert.doesNotThrow(() => assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "text-import"));
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training"), /not currently admitted/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"), /not currently admitted/u);
  await assert.rejects(prepareExternalTrainingMain(["--mode", "download-tatoeba-cc0", "--dataset-version", "v1"]), /not currently admitted/u);
  await assert.rejects(prepareExternalTrainingMain(["--mode", "prepare", "--format", "common-corpus-jsonl", "--dataset-version", "v1", "--input", "/tmp/blocked.jsonl"]), /not currently admitted/u);
  await assert.rejects(auditCommonVoiceLocaleIntake({}), /inputDirectory es obligatorio/u);
  const output = { stdout: { write() {} } };
  assert.equal(await runCommonVoiceLocaleIntakeCli(["--help"], output), 0);
});
