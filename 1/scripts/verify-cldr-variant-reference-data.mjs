#!/usr/bin/env node
/**
 * Verificador propio del snapshot regional CLDR 49.
 * Solo verifica datos externos de referencia; no los habilita en runtime.
 */
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(areaRoot, "data/reference/cldr/49");
const manifestPath = resolve(datasetRoot, "VARIANT_MANIFEST.json");
const EXPECTED_COMMIT = "96e54b273d2da4ec6fbad350ba19ff23fa24a588";
const EXPECTED_FILE_COUNT = 29;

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

function parseTag(tag) {
  if (typeof tag !== "string" || !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(tag)) {
    throw new Error("Etiqueta BCP 47 no válida en manifiesto: " + String(tag));
  }
  const parts = tag.split("-");
  const language = parts[0].toLowerCase();
  let script = null;
  let region = null;
  for (const part of parts.slice(1)) {
    if (/^[A-Za-z]{4}$/.test(part)) script = part[0].toUpperCase() + part.slice(1).toLowerCase();
    else if (/^(?:[A-Za-z]{2}|[0-9]{3})$/.test(part)) region = /^[A-Za-z]{2}$/.test(part) ? part.toUpperCase() : part;
  }
  return { language, script, region };
}

function assertIdentity(xml, tag) {
  const identity = xml.match(/<identity>([\s\S]*?)<\/identity>/)?.[1];
  if (!identity) throw new Error(tag + ": falta <identity> en el XML.");
  const expected = parseTag(tag);
  const language = identity.match(/<language\s+type="([^"]+)"\s*\/>/)?.[1];
  if (language !== expected.language) {
    throw new Error(tag + ": idioma XML esperado " + expected.language + "; recibido " + String(language));
  }
  if (expected.script) {
    const script = identity.match(/<script\s+type="([^"]+)"\s*\/>/)?.[1];
    if (script !== expected.script) throw new Error(tag + ": script XML esperado " + expected.script);
  }
  if (expected.region) {
    const region = identity.match(/<territory\s+type="([^"]+)"\s*\/>/)?.[1];
    if (region !== expected.region) throw new Error(tag + ": región XML esperada " + expected.region);
  }
}

async function main() {
  const manifestText = await readFile(manifestPath, "utf8");
  const manifest = JSON.parse(manifestText);
  if (manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== "REF-CLDR49-REGIONAL-LOCALES-29" ||
      manifest.release !== "49" ||
      manifest.source?.commit !== EXPECTED_COMMIT ||
      manifest.role !== "external-reference-only" ||
      manifest.runtimeUse !== false ||
      manifest.productDependency !== false ||
      manifest.license?.identifier !== "Unicode-3.0") {
    throw new Error("Metadatos del manifiesto regional CLDR no válidos.");
  }
  if (!Array.isArray(manifest.variantFiles) || manifest.variantFiles.length !== EXPECTED_FILE_COUNT) {
    throw new Error("Se esperaban exactamente " + EXPECTED_FILE_COUNT + " variantes en el manifiesto.");
  }

  const tags = new Set();
  const paths = new Set();
  let totalBytes = 0;
  for (const descriptor of manifest.variantFiles) {
    if (tags.has(descriptor.tag)) throw new Error("Tag duplicado: " + descriptor.tag);
    if (paths.has(descriptor.path)) throw new Error("Ruta duplicada: " + descriptor.path);
    tags.add(descriptor.tag);
    paths.add(descriptor.path);
    if (descriptor.license !== "Unicode-3.0" ||
        !Number.isSafeInteger(descriptor.bytes) || descriptor.bytes <= 0 ||
        !/^[a-f0-9]{64}$/.test(descriptor.sha256)) {
      throw new Error(descriptor.tag + ": metadatos de bytes/licencia/hash inválidos.");
    }
    const expectedPath = "common/main/" + descriptor.tag.replaceAll("-", "_") + ".xml";
    if (descriptor.path !== expectedPath) throw new Error(descriptor.tag + ": ruta de locale inesperada.");
    const filePath = safeResolve(datasetRoot, descriptor.path);
    const stat = await lstat(filePath);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(descriptor.tag + ": el recurso no es un archivo regular.");
    const real = await realpath(filePath);
    if (!isInside(datasetRoot, real)) throw new Error(descriptor.tag + ": el archivo escapa del snapshot.");
    const bytes = await readFile(filePath);
    if (bytes.byteLength !== descriptor.bytes) {
      throw new Error(descriptor.tag + ": byteLength esperado " + descriptor.bytes + "; recibido " + bytes.byteLength);
    }
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== descriptor.sha256) throw new Error(descriptor.tag + ": SHA-256 no coincide.");
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!xml.includes("SPDX-License-Identifier: Unicode-3.0")) {
      throw new Error(descriptor.tag + ": falta el aviso SPDX Unicode-3.0.");
    }
    assertIdentity(xml, descriptor.tag);
    totalBytes += bytes.byteLength;
  }
  if (totalBytes !== manifest.summary?.totalBytes ||
      manifest.summary?.acquiredVariantFiles !== EXPECTED_FILE_COUNT) {
    throw new Error("El resumen del manifiesto no coincide con sus archivos.");
  }
  console.log(
    "CLDR 49 regional: " + tags.size + "/" + EXPECTED_FILE_COUNT +
    " locales verificados, " + totalBytes + " bytes; SHA-256, identidad XML y Unicode-3.0 correctos; referencia externa, no runtime."
  );
}

main().catch((error) => {
  console.error("CLDR regional verification failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
