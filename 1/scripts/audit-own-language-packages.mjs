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
  LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES,
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets
} from "../dist/language-data-package.js";
import {MAX_LANGUAGE_LEXICON_JSONL_TEXT_UNITS,validateLanguageLexiconJsonl,validateLanguageLexiconCollection} from "../dist/language-lexicon-jsonl.js";
import {MAX_ORTHOGRAPHY_JSONL_TEXT_UNITS,validateLanguageOrthographyJsonl,validateLanguageOrthographyCollection} from "../dist/language-orthography-jsonl.js";
import {MAX_PUNCTUATION_JSONL_TEXT_UNITS,validateLanguagePunctuationJsonl,validateLanguagePunctuationCollection} from "../dist/language-punctuation-jsonl.js";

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

function coverageSummary(manifest, completeness, integrityStatus) {
  const requiredFamilies = [...LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES];
  const resourcesByPair = new Map();
  for (const resource of manifest.resources) {
    for (const variantTag of resource.variantTags) {
      const pair = resource.family + "@" + variantTag;
      const existing = resourcesByPair.get(pair) ?? [];
      existing.push(resource);
      resourcesByPair.set(pair, existing);
    }
  }

  const requiredPairs = [];
  for (const family of requiredFamilies) {
    for (const variantTag of manifest.targetVariantTags) {
      requiredPairs.push(family + "@" + variantTag);
    }
  }
  const declaredPairs = new Set(resourcesByPair.keys());
  const verifiedPairs = new Set();
  const approvedPairs = new Set();
  if (integrityStatus === "verified") {
    for (const [pair, resources] of resourcesByPair) {
      verifiedPairs.add(pair);
      if (resources.every((resource) => resource.review.status === "approved")) {
        approvedPairs.add(pair);
      }
    }
  }
  const missingDeclaredPairs = requiredPairs.filter((pair) => !declaredPairs.has(pair));
  const missingVerifiedPairs = requiredPairs.filter((pair) => !verifiedPairs.has(pair));
  const missingApprovedPairs = requiredPairs.filter((pair) => !approvedPairs.has(pair));

  const variantCoverage = manifest.targetVariantTags.map((variantTag) => {
    const declaredFamilies = requiredFamilies.filter((family) =>
      resourcesByPair.has(family + "@" + variantTag)
    );
    const integrityVerifiedFamilies = requiredFamilies.filter((family) =>
      verifiedPairs.has(family + "@" + variantTag)
    );
    const reviewApprovedFamilies = requiredFamilies.filter((family) =>
      approvedPairs.has(family + "@" + variantTag)
    );
    const missingFamilies = requiredFamilies.filter((family) =>
      !resourcesByPair.has(family + "@" + variantTag)
    );
    const unverifiedFamilies = requiredFamilies.filter((family) =>
      !verifiedPairs.has(family + "@" + variantTag)
    );
    const unapprovedFamilies = requiredFamilies.filter((family) =>
      !approvedPairs.has(family + "@" + variantTag)
    );
    return {
      variantTag,
      requiredFamilyCount: requiredFamilies.length,
      declaredFamilyCount: declaredFamilies.length,
      integrityVerifiedFamilyCount: integrityVerifiedFamilies.length,
      reviewApprovedFamilyCount: reviewApprovedFamilies.length,
      missingFamilyCount: missingFamilies.length,
      unverifiedFamilyCount: unverifiedFamilies.length,
      unapprovedFamilyCount: unapprovedFamilies.length,
      declaredFamilies,
      integrityVerifiedFamilies,
      reviewApprovedFamilies,
      missingFamilies,
      unverifiedFamilies,
      unapprovedFamilies,
      familyCoverageStatus: missingFamilies.length === 0 ? "complete" : "partial",
      integrityCoverageStatus:
        integrityVerifiedFamilies.length === requiredFamilies.length ? "complete" : "partial",
      reviewCoverageStatus:
        reviewApprovedFamilies.length === requiredFamilies.length ? "complete" : "partial"
    };
  });
  return {
    targetVariantCount: manifest.targetVariantTags.length,
    targetVariantTags: [...manifest.targetVariantTags],
    requiredFamilyVariantPairCount: requiredPairs.length,
    declaredFamilyVariantPairCount: declaredPairs.size,
    integrityVerifiedFamilyVariantPairCount: verifiedPairs.size,
    reviewApprovedFamilyVariantPairCount: approvedPairs.size,
    missingFamilyVariantPairCount: missingDeclaredPairs.length,
    unverifiedFamilyVariantPairCount: missingVerifiedPairs.length,
    unapprovedFamilyVariantPairCount: missingApprovedPairs.length,
    missingFamilyVariantPairs: missingDeclaredPairs,
    unverifiedFamilyVariantPairs: missingVerifiedPairs,
    unapprovedFamilyVariantPairs: missingApprovedPairs,
    integrityStatus,
    pendingReviewResourceIds: [...completeness.pendingReviewResourceIds],
    rejectedReviewResourceIds: [...completeness.rejectedReviewResourceIds],
    variantCoverage
  };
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
    // Preserve valid manifest scope even when a referenced asset is missing,
    // corrupt, or escapes the package directory. Integrity failures must not
    // silently remove declared language/variant pairs from the global report.
    let coverageManifest;
    let coverageCompleteness;
    let coverageResourceCount = 0;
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
      coverageManifest = validation.manifest;
      coverageCompleteness = validation.completeness;
      coverageResourceCount = validation.manifest.resources.length;
      if (validation.manifest.resources.length === 0) {
        packages.push({
          baseLanguage: language,
          status: "PENDING",
          resourceCount: 0,
          ...coverageSummary(validation.manifest, validation.completeness, "no-resources"),
          reason: "El paquete es una plantilla vacía; no se ha adquirido ningún dato."
        });
        continue;
      }

      const packageDir = dirname(manifestPath);
      const assets = [];
      const lexiconGroups = [];
      const orthographyGroups = [];
      const punctuationGroups = [];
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
        if(resource.family==="lexicon"){
          if(resource.format!=="jsonl")throw new Error("Recurso lexicon debe ser JSONL.");
          const bytes=await readFile(assetPath);if(bytes.byteLength>MAX_LANGUAGE_LEXICON_JSONL_TEXT_UNITS*4)throw new Error("Léxico JSONL supera límite.");
          let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{throw new Error("Léxico JSONL no es UTF-8.");}
          const result=validateLanguageLexiconJsonl({text,baseLanguage:language,targetVariantTags:resource.variantTags});
          if(result.status!=="valid")throw new Error("Lexicon inválido "+resource.resourceId+": "+result.error.code);
          if(resource.review.status==="approved"&&result.reviewStatus!=="approved")throw new Error("Manifiesto aprueba lexicon con filas pendientes.");
          lexiconGroups.push({resourceId:resource.resourceId,entries:result.entries});
        }
        if(resource.family==="orthography-unicode"&&resource.format==="jsonl"){
          const bytes=await readFile(assetPath);if(bytes.byteLength>MAX_ORTHOGRAPHY_JSONL_TEXT_UNITS*4)throw new Error("Orthography JSONL supera límite.");
          let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{throw new Error("Orthography JSONL no es UTF-8.");}
          const result=validateLanguageOrthographyJsonl({text,baseLanguage:language,targetVariantTags:resource.variantTags});
          if(result.status!=="valid")throw new Error("Orthography inválida "+resource.resourceId+": "+result.error.code);
          if(resource.review.status==="approved"&&result.reviewStatus!=="approved")throw new Error("Manifiesto aprueba muestras orthography pendientes.");
          orthographyGroups.push({resourceId:resource.resourceId,samples:result.samples});
        }
        if(resource.family==="punctuation-typography"&&resource.format==="jsonl"){
          const bytes=await readFile(assetPath);if(bytes.byteLength>MAX_PUNCTUATION_JSONL_TEXT_UNITS*4)throw new Error("Punctuation JSONL supera límite.");
          let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{throw new Error("Punctuation JSONL no es UTF-8.");}
          const result=validateLanguagePunctuationJsonl({text,baseLanguage:language,targetVariantTags:resource.variantTags});
          if(result.status!=="valid")throw new Error("Punctuation inválida "+resource.resourceId+": "+result.error.code);
          if(resource.review.status==="approved"&&(result.reviewStatus!=="approved"||result.rightsReviewStatus!=="approved"))throw new Error("Manifiesto aprueba punctuation con revisión de fila pendiente.");
          punctuationGroups.push({resourceId:resource.resourceId,samples:result.samples});
        }
        assets.push({ resourceId: resource.resourceId, chunks: streamFile(assetPath) });
      }
      const collection=validateLanguageLexiconCollection(lexiconGroups);
      if(collection.status!=="valid")throw new Error("Colección lexicon duplicada: "+collection.error.code);
      const orthographyCollection=validateLanguageOrthographyCollection(orthographyGroups);
      if(orthographyCollection.status!=="valid")throw new Error("Colección orthography-unicode duplicada: "+orthographyCollection.error.code);
      const punctuationCollection=validateLanguagePunctuationCollection(punctuationGroups);
      if(punctuationCollection.status!=="valid")throw new Error("Colección punctuation-typography duplicada: "+punctuationCollection.error.code);
      const integrity = await verifyLanguageDataPackageAssets({
        manifest: validation.manifest,
        assets
      });
      if (integrity.status !== "verified") {
        packages.push({
          baseLanguage: language,
          status: "BLOCKED",
          resourceCount: validation.manifest.resources.length,
          ...coverageSummary(validation.manifest, validation.completeness, "blocked"),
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
        ...coverageSummary(validation.manifest, validation.completeness, "verified")
      });
    } catch (error) {
      const blockedCoverage = coverageManifest !== undefined && coverageCompleteness !== undefined
        ? coverageSummary(coverageManifest, coverageCompleteness, "blocked")
        : {};
      packages.push({
        baseLanguage: language,
        status: "BLOCKED",
        resourceCount: coverageResourceCount,
        ...blockedCoverage,
        error: { message: error instanceof Error ? error.message : String(error) }
      });
    }
  }

  const count = (status) => packages.filter((item) => item.status === status).length;
  const ready = count("READY_OFFLINE");
  const scopedPackages = packages.filter((item) => Array.isArray(item.targetVariantTags));
  const targetVariantCount = scopedPackages.reduce((sum, item) => sum + item.targetVariantCount, 0);
  const requiredFamilyVariantPairCount = scopedPackages.reduce(
    (sum, item) => sum + item.requiredFamilyVariantPairCount, 0
  );
  const declaredFamilyVariantPairCount = scopedPackages.reduce(
    (sum, item) => sum + item.declaredFamilyVariantPairCount, 0
  );
  const integrityVerifiedFamilyVariantPairCount = scopedPackages.reduce(
    (sum, item) => sum + item.integrityVerifiedFamilyVariantPairCount, 0
  );
  const reviewApprovedFamilyVariantPairCount = scopedPackages.reduce(
    (sum, item) => sum + item.reviewApprovedFamilyVariantPairCount, 0
  );
  const collectPairs = (field) => scopedPackages.flatMap((item) =>
    item[field].map((pair) => {
      const separator = pair.indexOf("@");
      return {
        baseLanguage: item.baseLanguage,
        family: pair.slice(0, separator),
        variantTag: pair.slice(separator + 1),
        pair
      };
    })
  );
  const missingFamilyVariantPairs = collectPairs("missingFamilyVariantPairs");
  const unverifiedFamilyVariantPairs = collectPairs("unverifiedFamilyVariantPairs");
  const unapprovedFamilyVariantPairs = collectPairs("unapprovedFamilyVariantPairs");
  const report = {
    schemaVersion: "1.1.0",
    registryId: registry.registryId,
    packageCount: packages.length,
    scopedPackageCount: scopedPackages.length,
    unscopedPackageCount: packages.length - scopedPackages.length,
    manifestCoverageScopeComplete: scopedPackages.length === registry.requiredLanguageCount,
    targetVariantCount,
    requiredFamilyCountPerVariant: LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length,
    requiredFamilyVariantPairCount,
    declaredFamilyVariantPairCount,
    integrityVerifiedFamilyVariantPairCount,
    reviewApprovedFamilyVariantPairCount,
    missingFamilyVariantPairCount: missingFamilyVariantPairs.length,
    unverifiedFamilyVariantPairCount: unverifiedFamilyVariantPairs.length,
    unapprovedFamilyVariantPairCount: unapprovedFamilyVariantPairs.length,
    missingFamilyVariantPairs,
    unverifiedFamilyVariantPairs,
    unapprovedFamilyVariantPairs,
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
