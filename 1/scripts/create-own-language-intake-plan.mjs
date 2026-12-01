#!/usr/bin/env node
/**
 * Genera la matriz operativa de recepción de recursos propios.
 * No descarga, crea, valida ni aprueba datos lingüísticos: solo expande
 * manifiestos existentes a pares familia × variante para seguimiento.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES } from "../dist/language-data-package.js";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const registryPath = resolve(areaRoot, "data/own-language-packs/registry.json");

export function buildOwnLanguageIntakePlan(registry, manifests, requiredFamilies = LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES) {
  if (!registry || registry.registryId !== "OWN-LANGUAGE-PACKS-30" ||
      registry.requiredLanguageCount !== 30 || !Array.isArray(registry.packages) ||
      registry.packages.length !== 30) {
    throw new Error("El registro debe declarar exactamente los 30 idiomas oficiales.");
  }
  if (!Array.isArray(requiredFamilies) || requiredFamilies.length !== 14 ||
      new Set(requiredFamilies).size !== 14) {
    throw new Error("La matriz requiere las 14 familias oficiales, sin duplicados.");
  }

  const rows = [];
  const packageSummaries = [];
  const seenLanguages = new Set();

  for (const entry of registry.packages) {
    const language = entry?.baseLanguage;
    if (typeof language !== "string" || seenLanguages.has(language)) {
      throw new Error("El registro contiene idiomas inválidos o duplicados.");
    }
    seenLanguages.add(language);
    const manifest = manifests[language];
    if (!manifest || manifest.baseLanguage !== language ||
        !Array.isArray(manifest.targetVariantTags) ||
        !Array.isArray(manifest.resources)) {
      throw new Error("Falta un manifiesto válido para " + language + ".");
    }
    const variants = manifest.targetVariantTags;
    if (new Set(variants).size !== variants.length) {
      throw new Error("El manifiesto contiene variantes duplicadas: " + language);
    }

    let declaredPairs = 0;
    let pendingPairs = 0;
    let approvedPairs = 0;
    for (const variantTag of variants) {
      for (const family of requiredFamilies) {
        const resources = manifest.resources.filter((resource) =>
          resource.family === family && Array.isArray(resource.variantTags) &&
          resource.variantTags.includes(variantTag)
        );
        const reviewStatuses = resources.map((resource) => resource.review?.status);
        let status = "not-declared";
        if (resources.length > 0) {
          declaredPairs++;
          if (reviewStatuses.every((value) => value === "approved")) {
            status = "declared-review-approved-integrity-unchecked";
            approvedPairs++;
          } else {
            status = "declared-review-pending-or-invalid";
            pendingPairs++;
          }
        }
        rows.push({
          baseLanguage: language,
          variantTag,
          family,
          status,
          resourceIds: resources.map((resource) => resource.resourceId),
          reviewStatuses
        });
      }
    }
    packageSummaries.push({
      baseLanguage: language,
      targetVariantCount: variants.length,
      requiredPairCount: variants.length * requiredFamilies.length,
      declaredPairCount: declaredPairs,
      undeclaredPairCount: variants.length * requiredFamilies.length - declaredPairs,
      declaredWithPendingOrInvalidReviewCount: pendingPairs,
      declaredWithApprovedReviewCount: approvedPairs,
      note: "La aprobación declarada no sustituye la verificación de bytes, derechos ni calidad lingüística."
    });
  }

  return {
    schemaVersion: "1.0.0",
    planId: "OWN-LANGUAGE-INTAKE-30",
    generatedAt: new Date().toISOString(),
    mode: "tracking-only",
    source: "local registry and package manifests",
    acquisitionClaim: false,
    requiredLanguageCount: 30,
    targetVariantCount: rows.reduce((sum, row) => sum + (row.family === requiredFamilies[0] ? 1 : 0), 0),
    requiredFamilyCountPerVariant: requiredFamilies.length,
    requiredFamilyVariantPairCount: rows.length,
    declaredFamilyVariantPairCount: rows.filter((row) => row.status !== "not-declared").length,
    undeclaredFamilyVariantPairCount: rows.filter((row) => row.status === "not-declared").length,
    rows,
    packages: packageSummaries,
    disclaimer: "Esta matriz es una cola de trabajo derivada de manifiestos. No es corpus, no acredita adquisición, no verifica integridad ni derechos y no cambia G-DATA-30."
  };
}

async function main() {
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const manifests = {};
  for (const entry of registry.packages) {
    const path = resolve(areaRoot, "data/own-language-packs", entry.manifestPath);
    manifests[entry.baseLanguage] = JSON.parse(await readFile(path, "utf8"));
  }
  const plan = buildOwnLanguageIntakePlan(registry, manifests);
  const json = JSON.stringify(plan, null, 2) + "\n";
  const writeIndex = process.argv.indexOf("--write");
  if (writeIndex >= 0) {
    const destination = resolve(process.argv[writeIndex + 1] ?? "");
    const rel = relative(areaRoot, destination);\n    if (rel === "" || rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
      throw new Error("--write debe apuntar a un archivo dentro de la carpeta 1/.");
    }
    await writeFile(destination, json, { flag: "wx" });
    process.stdout.write("Matriz de captación creada: " + destination + "\n");
  } else {
    process.stdout.write(json);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write("OWN-LANGUAGE intake plan failed: " +
      (error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
