#!/usr/bin/env node
/**
 * Auditor propio de los 30 paquetes de datos lingüísticos.
 * No descarga ni genera corpus. Lee únicamente manifiestos/archivos locales,
 * valida derechos y metadatos y calcula SHA-256 por streaming.
 */
import { createReadStream } from "node:fs";
import { lstat, readFile, realpath } from "node:fs/promises";
import { dirname, relative, resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets
} from "../dist/language-data-package.js";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataRoot = resolve(areaRoot, "data/own-language-packs");
const registryPath = resolve(dataRoot, "registry.json");

function isInside(root, candidate) {
  const rel = relative(root, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + "/") && !isAbsolute(rel);
}

function safeResolve(root, relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0 ||
      relativePath.startsWith("/") || relativePath.includes("\\") || relativePath.includes(":")) {
    throw new Error("Ruta relativa inválida: " + String(relativePath));
  }
  const resolved = resolve(root, relativePath);
  if (!isInside(root, resolved)) throw new Error("Ruta fuera de la carpeta autorizada: " + relativePath);
  return resolved;
}

async function* streamFile(path) {
  const stream = createReadStream(path, { highWaterMark: 64 * 1024 });
  for await (const chunk of stream) {
    if (!(chunk instanceof Uint8Array)) throw new Error("El sistema entregó un bloque que no es Uint8Array.");
    yield chunk;
  }
}

async function main() {
  const registryBytes = await readFile(registryPath);
  const registry = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(registryBytes));
  if (registry.schemaVersion !== "1.0.0" ||
      registry.registryId !== "OWN-LANGUAGE-PACKS-30" ||
      registry.requiredLanguageCount !== 30 ||
      !Array.isArray(registry.packages) ||
      registry.packages.length !== 30) {
    throw new Error("El registro maestro debe declarar exactamente los 30 idiomas.");
  }

  const codes = registry.packages.map((item) => item?.baseLanguage);
  if (codes.some((code) => typeof code !== "string") || new Set(codes).size !== 30) {
    throw new Error("El registro contiene códigos inválidos o duplicados.");
  }

  const packages = [];
  for (const entry of registry.packages) {
    const language = entry.baseLanguage;
    try {
      const manifestPath = safeResolve(dataRoot, entry.manifestPath);
      const manifestStat = await lstat(manifestPath);
      if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) {
        throw new Error("El manifiesto no es un archivo regular.");
      }
      const manifestRealPath = await realpath(manifestPath);
      if (!isInside(dataRoot, manifestRealPath)) throw new Error("El manifiesto escapa de data/own-language-packs.");
      const manifestText = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(manifestPath));
      const validation = validateLanguageDataPackageManifest(JSON.parse(manifestText));
      if (validation.status !== "valid") {
        packages.push({
          baseLanguage: language,
          status: "BLOCKED",
          resourceCount: 0,
          error: validation.error
        });
        continue;
      }
      if (validation.manifest.baseLanguage !== language) {
        throw new Error("El idioma del manifiesto no coincide con el registro maestro.");
      }
      if (validation.manifest.resources.length === 0) {
        packages.push({
          baseLanguage: language,
          status: "PENDING",
          resourceCount: 0,
          missingFamilyVariantPairs: validation.completeness.missingFamilyVariantPairs.length,
          reason: "El paquete es una plantilla vacía; no se ha adquirido ningún dato."
        });
        continue;
      }

      const packageDir = dirname(manifestPath);
      const assets = [];
      for (const resource of validation.manifest.resources) {
        const assetPath = safeResolve(packageDir, resource.relativePath);
        const assetStat = await lstat(assetPath);
        if (!assetStat.isFile() || assetStat.isSymbolicLink()) {
          throw new Error("El recurso no es un archivo regular: " + resource.relativePath);
        }
        const assetRealPath = await realpath(assetPath);
        if (!isInside(packageDir, assetRealPath)) {
          throw new Error("El recurso escapa de la carpeta del paquete: " + resource.relativePath);
        }
        assets.push({ resourceId: resource.resourceId, chunks: streamFile(assetPath) });
      }

      const integrity = await verifyLanguageDataPackageAssets({
        manifest: validation.manifest,
        assets
      });
      if (integrity.status !== "verified") {
        packages.push({
          baseLanguage: language,
          status: "BLOCKED",
          resourceCount: validation.manifest.resources.length,
          error: integrity.status === "mismatch" ? {
            code: integrity.reason,
            message: "El archivo no coincide con el SHA-256 o longitud declarados.",
            resourceId: integrity.resourceId
          } : integrity.error
        });
        continue;
      }
      packages.push({
        baseLanguage: language,
        status: integrity.readinessStatus === "ready-offline" ? "READY_OFFLINE" : "PARTIAL",
        resourceCount: integrity.verifiedResourceCount,
        totalByteLength: integrity.totalByteLength,
        missingFamilyVariantPairs: validation.completeness.missingFamilyVariantPairs.length
      });
    } catch (error) {
      packages.push({
        baseLanguage: language,
        status: "BLOCKED",
        resourceCount: 0,
        error: { message: error instanceof Error ? error.message : String(error) }
      });
    }
  }

  const count = (status) => packages.filter((item) => item.status === status).length;
  const ready = count("READY_OFFLINE");
  const report = {
    schemaVersion: "1.0.0",
    registryId: registry.registryId,
    packageCount: packages.length,
    readyOffline: ready,
    partial: count("PARTIAL"),
    pending: count("PENDING"),
    blocked: count("BLOCKED"),
    gateGData30: ready === 30 ? "READY" : "BLOCKED",
    packages
  };
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (report.blocked > 0) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write("OWN-DATA audit failed: " +
    (error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
