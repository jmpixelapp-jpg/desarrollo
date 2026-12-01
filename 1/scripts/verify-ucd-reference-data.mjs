#!/usr/bin/env node
/**
 * Verificador local de una selección fijada de Unicode Character Database 18.0.0.
 * Los datos permanecen como referencia externa y nunca se cargan en runtime.
 */
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(areaRoot, "data/reference/ucd/18.0.0");
const manifestPath = resolve(datasetRoot, "MANIFEST.json");
const EXPECTED_COUNT = 28;
const EXPECTED_TOTAL_BYTES = 10_214_045;
const EXPECTED_COMMIT = "013a5971c6dd7b2129a4048a58a0db38d289f2dd";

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
  if (!isInside(root, resolved)) throw new Error("Ruta fuera del snapshot UCD: " + relativePath);
  return resolved;
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function gitBlobSha(bytes) {
  const header = Buffer.from("blob " + bytes.byteLength + "\0", "utf8");
  return createHash("sha1").update(header).update(bytes).digest("hex");
}

async function main() {
  const manifestBytes = await readFile(manifestPath);
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  if (manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== "REF-UCD-18.0.0-28" ||
      manifest.release !== "18.0.0" ||
      manifest.releaseDate !== "2026-09-16" ||
      manifest.source?.repository !== "https://github.com/unicode-org/unicodetools" ||
      manifest.source?.commit !== EXPECTED_COMMIT ||
      manifest.source?.pathPrefix !== "unicodetools/data/ucd/18.0.0/" ||
      manifest.role !== "external-reference-only" ||
      manifest.runtimeUse !== false ||
      manifest.productDependency !== false ||
      manifest.license?.identifier !== "Unicode License V3" ||
      manifest.license?.path !== "LICENSE") {
    throw new Error("Metadatos del manifiesto UCD 18.0.0 no válidos.");
  }
  if (!Array.isArray(manifest.files) || manifest.files.length !== EXPECTED_COUNT) {
    throw new Error("Se esperaban exactamente " + EXPECTED_COUNT + " archivos UCD.");
  }

  const licensePath = safeResolve(datasetRoot, manifest.license.path);
  const licenseStat = await lstat(licensePath);
  if (!licenseStat.isFile() || licenseStat.isSymbolicLink()) {
    throw new Error("LICENSE debe ser un archivo regular.");
  }
  const licenseBytes = await readFile(licensePath);
  const licenseText = new TextDecoder("utf-8", { fatal: true }).decode(licenseBytes);
  if (!licenseText.includes("UNICODE LICENSE V3") ||
      !licenseText.includes("Copyright © 2001-2024 Unicode, Inc.") ||
      !licenseText.includes("Permission is hereby granted, free of charge") ||
      !licenseText.includes("SPDX-License-Identifier: Unicode-3.0")) {
    throw new Error("No se encontró el texto oficial completo de Unicode License V3.");
  }

  const paths = new Set();
  const names = new Set();
  let totalBytes = 0;
  const shaMismatches = [];
  const blobMismatches = [];
  for (const descriptor of manifest.files) {
    if (typeof descriptor.name !== "string" || typeof descriptor.path !== "string" ||
        names.has(descriptor.name) || paths.has(descriptor.path)) {
      throw new Error("Nombre o ruta UCD duplicados o inválidos: " + String(descriptor.name));
    }
    names.add(descriptor.name);
    paths.add(descriptor.path);
    if (descriptor.path !== descriptor.name ||
        typeof descriptor.sourcePath !== "string" ||
        descriptor.sourcePath !== manifest.source.pathPrefix + descriptor.path ||
        !/^[a-f0-9]{40}$/.test(descriptor.sourceBlobSha) ||
        !/^[a-f0-9]{64}$/.test(descriptor.sha256) ||
        !Number.isSafeInteger(descriptor.bytes) || descriptor.bytes <= 0 ||
        descriptor.license !== "Unicode License V3" ||
        typeof descriptor.family !== "string" || descriptor.family.length === 0) {
      throw new Error(descriptor.name + ": descriptor de procedencia/integridad inválido.");
    }
    const filePath = safeResolve(datasetRoot, descriptor.path);
    const stat = await lstat(filePath);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new Error(descriptor.name + ": el recurso no es un archivo regular.");
    }
    const real = await realpath(filePath);
    if (!isInside(datasetRoot, real)) {
      throw new Error(descriptor.name + ": el archivo escapa del directorio UCD.");
    }
    const bytes = await readFile(filePath);
    if (bytes.byteLength !== descriptor.bytes) {
      throw new Error(descriptor.name + ": byteLength esperado " + descriptor.bytes + "; recibido " + bytes.byteLength);
    }
    const digest = sha256(bytes);
    if (digest !== descriptor.sha256) {
      shaMismatches.push({ name: descriptor.name, expected: descriptor.sha256, actual: digest });
    }
    const blobDigest = gitBlobSha(bytes);
    if (blobDigest !== descriptor.sourceBlobSha) {
      blobMismatches.push({ name: descriptor.name, expected: descriptor.sourceBlobSha, actual: blobDigest });
    }
    const dataText = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (descriptor.name !== "UnicodeData.txt") {
      const header = dataText.slice(0, 1600);
      if (!header.includes("Unicode") || !header.toLowerCase().includes("terms of use")) {
        throw new Error(descriptor.name + ": falta el aviso de procedencia o términos oficiales.");
      }
    }
    totalBytes += bytes.byteLength;
  }

  if (shaMismatches.length > 0 || blobMismatches.length > 0) {
    console.error("UCD digest diagnostics:", JSON.stringify({ shaMismatches, blobMismatches }, null, 2));
    throw new Error("Hay hashes UCD que no coinciden con los valores del manifiesto.");
  }

  if (totalBytes !== EXPECTED_TOTAL_BYTES ||
      manifest.summary?.fileCount !== EXPECTED_COUNT ||
      manifest.summary?.totalBytes !== EXPECTED_TOTAL_BYTES ||
      manifest.summary?.sha256PerFile !== true) {
    throw new Error("El resumen UCD no coincide con sus 28 archivos y bytes.");
  }
  console.log(
    "Unicode UCD " + manifest.release + ": " + names.size + "/" + EXPECTED_COUNT +
    " archivos verificados, " + totalBytes + " bytes; SHA-256, Git blob SHA y Unicode License V3 correctos; referencia externa, no runtime."
  );
}

main().catch((error) => {
  console.error("UCD reference verification failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
