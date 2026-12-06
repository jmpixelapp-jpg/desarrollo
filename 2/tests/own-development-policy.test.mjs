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

test("DATA-30 permite el núcleo de entrenamiento autorizado y conserva bloqueado el auditor legacy Common Voice", async () => {
  assert.equal(await prepareExternalTrainingMain(["--help"]), 0);
  assert.deepEqual(parseTatoebaCc0Tsv("123\\ten\\thello world\\t2026-12-06", { datasetVersion: "v1" }).map(row => row.sourceRecordId), ["123"]);
  const registry = JSON.parse(await readFile(join(packageRoot, "data", "external-training-sources", "registry.json"), "utf8"));
  const { validateExternalTrainingSourceAuthorization } = await import("../scripts/prepare-external-training-corpus.mjs");
  assert.equal(validateExternalTrainingSourceAuthorization(registry, "tatoeba-cc0").license, "CC0-1.0");
  assert.throws(() => validateExternalTrainingSourceAuthorization(registry, "mozilla-common-voice"), /no tiene autorización DATA-30 vigente/u);
  await assert.rejects(auditCommonVoiceLocaleIntake({}), /EXTERNAL CORPUS OPERATION BLOCKED|external corpus operation disabled|BLOCKED:/iu);
  await assert.rejects(runCommonVoiceLocaleIntakeCli(["--help"]), /EXTERNAL CORPUS OPERATION BLOCKED|external corpus operation disabled|BLOCKED:/iu);
});
