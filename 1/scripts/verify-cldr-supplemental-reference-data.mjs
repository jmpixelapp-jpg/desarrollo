#!/usr/bin/env node
/**
 * Verificador propio del snapshot CLDR 49 supplemental.
 * Valida bytes/licencia/procedencia. No importa estos datos al runtime.
 */
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(areaRoot, "data/reference/cldr/49");
const manifestPath = resolve(datasetRoot, "SUPPLEMENTAL_MANIFEST.json");
const EXPECTED_COMMIT = "96e54b273d2da4ec6fbad350ba19ff23fa24a588";
const EXPECTED_COUNT = 20;

function isInside(root, candidate) {
  const rel = relative(root, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + "/") && !isAbsolute(rel);
}

function safeResolve(root, relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0 ||
      relativePath.startsWith("/") || relativePath.includes("\\") ||
      relativePath.includes(":")) {
    throw new Error("Ruta relativa inválida: " + String(relativePath));
  }
  const resolved = resolve(root, relativePath);
  if (!isInside(root, resolved)) throw new Error("Ruta fuera del snapshot CLDR: " + relativePath);
  return resolved;
}

async function main() {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  if (manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== "REF-CLDR49-SUPPLEMENTAL-20" ||
      manifest.release !== "49" ||
      manifest.source?.commit !== EXPECTED_COMMIT ||
      manifest.role !== "external-reference-only" ||
      manifest.runtimeUse !== false ||
      manifest.productDependency !== false ||
      manifest.license?.identifier !== "Unicode-3.0" ||
      manifest.license?.noticePath !== "LICENSE") {
    throw new Error("Metadatos del manifiesto suplementario CLDR no válidos.");
  }
  if (!Array.isArray(manifest.files) || manifest.files.length !== EXPECTED_COUNT) {
    throw new Error("Se esperaban exactamente " + EXPECTED_COUNT + " recursos suplementarios.");
  }

  const licensePath = safeResolve(datasetRoot, manifest.license.noticePath);
  const licenseBytes = await readFile(licensePath);
  const licenseText = new TextDecoder("utf-8", { fatal: true }).decode(licenseBytes);
  if (!licenseText.includes("UNICODE LICENSE V3") ||
      !licenseText.includes("SPDX-License-Identifier: Unicode-3.0")) {
    throw new Error("No se encontró el aviso global completo de licencia Unicode-3.0.");
  }

  const names = new Set();
  const paths = new Set();
  let totalBytes = 0;
  const shaMismatches = [];
  for (const descriptor of manifest.files) {
    if (names.has(descriptor.name) || paths.has(descriptor.path)) {
      throw new Error("Nombre o ruta duplicados: " + descriptor.name);
    }
    names.add(descriptor.name);
    paths.add(descriptor.path);
    if (descriptor.path !== "common/supplemental/" + descriptor.name ||
        descriptor.license !== undefined ||
        !Number.isSafeInteger(descriptor.bytes) || descriptor.bytes <= 0 ||
        !/^[a-f0-9]{64}$/.test(descriptor.sha256)) {
      throw new Error(descriptor.name + ": descriptor de recurso inválido.");
    }
    const filePath = safeResolve(datasetRoot, descriptor.path);
    const stat = await lstat(filePath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new Error(descriptor.name + ": el recurso no es un archivo regular.");
    }
    const real = await realpath(filePath);
    if (!isInside(datasetRoot, real)) throw new Error(descriptor.name + ": el archivo escapa del snapshot.");
    const bytes = await readFile(filePath);
    if (bytes.byteLength !== descriptor.bytes) {
      throw new Error(descriptor.name + ": byteLength esperado " + descriptor.bytes + "; recibido " + bytes.byteLength);
    }
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== descriptor.sha256) shaMismatches.push({ name: descriptor.name, expected: descriptor.sha256, actual: digest });
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const hasCopyrightNotice = xml.includes("Copyright") || xml.includes("©");
    const hasTermsNotice = /For terms[\\s\\S]{0,32}of use/i.test(xml);
    if (!xml.includes("<supplementalData") ||
        !hasCopyrightNotice ||
        !xml.includes("Unicode, Inc.") ||
        !hasTermsNotice) {
      throw new Error(descriptor.name + ": falta la identidad supplemental o aviso de procedencia/licencia.");
    }
    if (descriptor.spdxInFile === true &&
        !xml.includes("SPDX-License-Identifier: Unicode-3.0")) {
      throw new Error(descriptor.name + ": falta SPDX Unicode-3.0.");
    }
    totalBytes += bytes.byteLength;
  }
  if (shaMismatches.length > 0) {
    console.error("CLDR supplemental SHA diagnostics:", JSON.stringify(shaMismatches, null, 2));
    throw new Error("Hay SHA-256 suplementarios que no coinciden con el manifiesto.");
  }
  if (totalBytes !== manifest.summary?.totalBytes ||
      manifest.summary?.fileCount !== EXPECTED_COUNT) {
    throw new Error("El resumen de recursos suplementarios no coincide.");
  }
  console.log(
    "CLDR 49 supplemental: " + names.size + "/" + EXPECTED_COUNT +
    " archivos verificados, " + totalBytes + " bytes; SHA-256 y Unicode-3.0 confirmados."
  );
}

main().catch((error) => {
  console.error("CLDR supplemental verification failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
