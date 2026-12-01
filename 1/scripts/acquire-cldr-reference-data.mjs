#!/usr/bin/env node
/**
 * Proyecto propio: adquisidor/verificador de snapshot CLDR de referencia.
 * No ejecuta programas externos ni usa paquetes de terceros.
 * Los archivos descargados quedan aislados como datos externos de referencia;
 * no deben importarse en el runtime del Motor Literario.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(packageRoot, "data/reference/cldr/49");
const manifestPath = resolve(datasetRoot, "MANIFEST.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const checkOnly = process.argv.includes("--check");
const rawBase = manifest.source.baseUrl.replace(/\/$/, "");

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
  let bytes;

  if (checkOnly) {
    bytes = await readFile(localPath);
  } else {
    const url = `${rawBase}/${descriptor.path}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} al obtener ${url}`);
    }
    bytes = new Uint8Array(await response.arrayBuffer());
  }

  validate(bytes, descriptor, kind);

  if (!checkOnly) {
    await mkdir(dirname(localPath), { recursive: true });
    const temporary = `${localPath}.partial`;
    try {
      await writeFile(temporary, bytes, { flag: "w" });
      await rename(temporary, localPath);
    } catch (error) {
      await rm(temporary, { force: true });
      throw error;
    }
  }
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
    `CLDR ${manifest.release}: ${manifest.localeFiles.length}/${manifest.localeFiles.length} locales, ${completed} archivos verificados, ${totalBytes} bytes; ${checkOnly ? "verificación local" : "adquisición fijada"}; referencia externa, no runtime.`
  );
} catch (error) {
  console.error(
    `CLDR reference ${checkOnly ? "check" : "acquisition"} failed:`,
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
}
