#!/usr/bin/env node
/**
 * Verificador local de un snapshot CLDR de referencia ya presente en el repositorio.
 * No descarga, adquiere ni escribe archivos externos; solo comprueba los bytes locales.
 * La adquisición directa queda bloqueada por la política vigente del propietario.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";

const args = process.argv.slice(2);
if (args.length !== 1 || args[0] !== "--check") {
  assertExternalCorpusOperationDisabled("acquire-cldr-reference-data.mjs");
}

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(packageRoot, "data/reference/cldr/49");
const manifestPath = resolve(datasetRoot, "MANIFEST.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${expected}; recibido ${actual}`);
  }
}

function validate(bytes, descriptor, kind) {
  assertEqual(bytes.byteLength, descriptor.bytes, `${descriptor.path} byteLength`);
  assertEqual(sha256(bytes), descriptor.sha256, `${descriptor.path} SHA-256`);
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);

  if (kind === "locale") {
    if (!text.includes(`<language type="${descriptor.code}"/>`)) {
      throw new Error(`${descriptor.path}: la identidad XML no corresponde a ${descriptor.code}`);
    }
    if (!text.includes("SPDX-License-Identifier: Unicode-3.0")) {
      throw new Error(`${descriptor.path}: falta el aviso SPDX Unicode-3.0`);
    }
  } else if (kind === "root") {
    if (!text.includes('<language type="root"/>')) {
      throw new Error("common/main/root.xml: identidad root incorrecta");
    }
    if (!text.includes("SPDX-License-Identifier: Unicode-3.0")) {
      throw new Error("common/main/root.xml: falta el aviso SPDX Unicode-3.0");
    }
  } else if (kind === "license") {
    if (!text.includes("UNICODE LICENSE V3") || !text.includes("SPDX-License-Identifier: Unicode-3.0")) {
      throw new Error("LICENSE: no contiene los términos completos esperados");
    }
  }
}

async function obtain(descriptor, kind) {
  const localPath = resolve(datasetRoot, descriptor.path);
  const bytes = await readFile(localPath);
  validate(bytes, descriptor, kind);
  return bytes.byteLength;
}

let totalBytes = 0;
let completed = 0;

try {
  for (const file of manifest.localeFiles) {
    totalBytes += await obtain(file, "locale");
    completed++;
  }
  for (const file of manifest.sharedFiles) {
    totalBytes += await obtain(file, "root");
    completed++;
  }
  totalBytes += await obtain(manifest.license, "license");
  completed++;

  console.log(
    `CLDR ${manifest.release}: ${manifest.localeFiles.length}/${manifest.localeFiles.length} locales, ${completed} archivos verificados, ${totalBytes} bytes; verificación offline local, sin descarga ni escritura.`
  );
} catch (error) {
  console.error(
    `CLDR reference verification failed:`,
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
}
