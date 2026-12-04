/**
 * RUNTIME-30 orchestration for exact-variant, project-owned approved lexicon packages.
 *
 * Only rows returned by the verified package loader can reach the document
 * segmenter. Pending, unavailable and rejected packages never contribute rows.
 */
import {
  loadApprovedLanguageLexiconFromPackage,
  MAX_APPROVED_LEXICON_PACKAGE_BYTES,
  type ApprovedLanguageLexiconPackageAsset,
  type ApprovedLanguageLexiconPackageResult
} from "./language-approved-lexicon-package.js";
import {
  inspectLanguageDocumentDeclaredLocales,
  processLanguageDocument,
  LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION,
  type LanguageDocumentRuntimeInput,
  type LanguageDocumentRuntimeResult
} from "./language-document-runtime.js";
import { MAX_CANONICAL_APPROVED_LEXICON_ENTRIES } from "./canonical-document-language-segmentation.js";
import { resolveLanguageTag } from "./language-catalog.js";
import { snapshotUint8Array } from "./uint8-array-snapshot.js";

export const LANGUAGE_DOCUMENT_LEXICON_PACKAGE_RUNTIME_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_LANGUAGE_DOCUMENT_LEXICON_PACKAGE_VARIANTS = 97;
export const MAX_LANGUAGE_DOCUMENT_LEXICON_PACKAGE_ASSETS = 256;

export interface LanguageDocumentLexiconPackageSource {
  readonly languageTag: string;
  readonly manifest: unknown;
  readonly assets: readonly ApprovedLanguageLexiconPackageAsset[];
}

export interface ProcessLanguageDocumentWithApprovedLexiconPackagesInput {
  readonly document: Omit<LanguageDocumentRuntimeInput, "approvedLexiconEntries">;
  readonly lexiconPackages?: readonly LanguageDocumentLexiconPackageSource[];
}

export type LanguageDocumentLexiconPackageStatus =
  | "loaded"
  | "pending"
  | "unavailable"
  | "rejected"
  | "not-supplied";

export interface LanguageDocumentLexiconPackageVariantCoverage {
  readonly languageTag: string;
  readonly status: LanguageDocumentLexiconPackageStatus;
  readonly packageId?: string;
  readonly entryCount: number;
  readonly resourceIds: readonly string[];
  readonly error?: {
    readonly code: string;
    readonly message: string;
    readonly resourceId?: string;
  };
}

export interface LanguageDocumentLexiconPackageCoverage {
  readonly declaredVariantCount: number;
  readonly suppliedPackageCount: number;
  readonly loadedPackageCount: number;
  readonly loadedEntryCount: number;
  readonly totalAssetBytesCaptured: number;
  readonly allSuppliedPackagesLoaded: boolean;
  readonly byVariant: readonly LanguageDocumentLexiconPackageVariantCoverage[];
}

export interface LanguageDocumentLexiconPackageRuntimeResult {
  readonly schemaVersion: typeof LANGUAGE_DOCUMENT_LEXICON_PACKAGE_RUNTIME_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION;
  readonly operation: "process-language-document-with-approved-lexicon-packages";
  readonly status: "complete" | "partial" | "rejected" | "unavailable";
  readonly document: LanguageDocumentRuntimeResult | null;
  readonly lexiconCoverage: LanguageDocumentLexiconPackageCoverage;
  readonly warnings: readonly string[];
  readonly error: {
    readonly code: string;
    readonly message: string;
  } | null;
  readonly limitations: readonly string[];
}

const LIMITATIONS = Object.freeze([
  "Solo las entradas entregadas por loadApprovedLanguageLexiconFromPackage tras validar manifiesto, bytes, SHA-256 y doble revisión pueden llegar al segmentador.",
  "Cada paquete se carga para un tag BCP 47 exacto declarado en uno o más bloques; no existe fallback silencioso a otra variante ni mezcla de locales.",
  "Los paquetes pending, unavailable, rejected o no suministrados no aportan entradas; el documento conserva las capacidades y limitaciones ordinarias del runtime.",
  "Un estado loaded verifica el contrato del paquete y sus recibos estructurales; no certifica por sí solo calidad lingüística gold ni aceptación integral del idioma.",
  "La suma de bytes capturados por operación está limitada a 32 MiB y el total de entradas aplicadas a 50.000."
]);

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: RecordValue, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function emptyCoverage(
  declaredTags: readonly string[] = [],
  suppliedPackageCount = 0,
  totalAssetBytesCaptured = 0
): LanguageDocumentLexiconPackageCoverage {
  return Object.freeze({
    declaredVariantCount: declaredTags.length,
    suppliedPackageCount,
    loadedPackageCount: 0,
    loadedEntryCount: 0,
    totalAssetBytesCaptured,
    allSuppliedPackagesLoaded: suppliedPackageCount === 0,
    byVariant: Object.freeze(declaredTags.map(languageTag => Object.freeze({
      languageTag,
      status: "not-supplied" as const,
      entryCount: 0,
      resourceIds: Object.freeze([])
    })))
  });
}

function buildResult(
  status: LanguageDocumentLexiconPackageRuntimeResult["status"],
  document: LanguageDocumentRuntimeResult | null,
  lexiconCoverage: LanguageDocumentLexiconPackageCoverage,
  warnings: readonly string[] = [],
  error: LanguageDocumentLexiconPackageRuntimeResult["error"] = null
): LanguageDocumentLexiconPackageRuntimeResult {
  return Object.freeze({
    schemaVersion: LANGUAGE_DOCUMENT_LEXICON_PACKAGE_RUNTIME_SCHEMA_VERSION,
    engineVersion: LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION,
    operation: "process-language-document-with-approved-lexicon-packages",
    status,
    document,
    lexiconCoverage,
    warnings: Object.freeze([...warnings]),
    error: error === null ? null : Object.freeze({ ...error }),
    limitations: LIMITATIONS
  });
}

function wrapperRejected(
  code: string,
  message: string,
  document: LanguageDocumentRuntimeResult | null = null,
  coverage: LanguageDocumentLexiconPackageCoverage = emptyCoverage()
): LanguageDocumentLexiconPackageRuntimeResult {
  return buildResult("rejected", document, coverage, [], { code, message });
}

function blockedCoverage(
  languageTag: string,
  blocked: Extract<ApprovedLanguageLexiconPackageResult, { readonly status: "pending" | "unavailable" | "rejected" }>
): LanguageDocumentLexiconPackageVariantCoverage {
  return Object.freeze({
    languageTag,
    status: blocked.status,
    ...(blocked.packageId === undefined ? {} : { packageId: blocked.packageId }),
    entryCount: 0,
    resourceIds: Object.freeze([]),
    error: Object.freeze({
      code: blocked.error.code,
      message: blocked.error.message,
      ...(blocked.error.resourceId === undefined ? {} : { resourceId: blocked.error.resourceId })
    })
  });
}

type PackageAssetSnapshot =
  | {
      readonly status: "snapshotted";
      readonly assets: readonly ApprovedLanguageLexiconPackageAsset[];
      readonly byteLength: number;
    }
  | { readonly status: "delegate" }
  | {
      readonly status: "rejected";
      readonly code: string;
      readonly message: string;
      readonly byteLength: number;
    };

function snapshotPackageAssets(rawAssets: unknown, remainingBytes: number): PackageAssetSnapshot {
  if (!Array.isArray(rawAssets)) return { status: "delegate" };
  if (rawAssets.length > MAX_LANGUAGE_DOCUMENT_LEXICON_PACKAGE_ASSETS) {
    return {
      status: "rejected",
      code: "lexicon-package-asset-count-exceeded",
      message: "El paquete excede el máximo de assets léxicos por variante.",
      byteLength: 0
    };
  }
  const seenResourceIds = new Set<string>();
  const assets: ApprovedLanguageLexiconPackageAsset[] = [];
  let byteLength = 0;
  for (const rawAsset of rawAssets as unknown[]) {
    if (!isRecord(rawAsset) || !onlyKeys(rawAsset, ["resourceId", "bytes"]) ||
        typeof rawAsset.resourceId !== "string" || rawAsset.resourceId.length === 0 ||
        seenResourceIds.has(rawAsset.resourceId)) {
      return {
        status: "rejected",
        code: "invalid-or-duplicate-lexicon-asset",
        message: "Asset léxico desconocido, duplicado o con campos inválidos.",
        byteLength
      };
    }
    const captured = snapshotUint8Array(rawAsset.bytes, remainingBytes - byteLength);
    if (captured.status !== "complete") {
      const overBudget = captured.error.code === "source-byte-budget-exceeded";
      return {
        status: "rejected",
        code: overBudget ? "lexicon-package-total-byte-budget-exceeded" : captured.error.code,
        message: captured.error.message,
        byteLength
      };
    }
    seenResourceIds.add(rawAsset.resourceId);
    byteLength += captured.byteLength;
    assets.push(Object.freeze({ resourceId: rawAsset.resourceId, bytes: captured.bytes }));
  }
  return Object.freeze({
    status: "snapshotted",
    assets: Object.freeze(assets),
    byteLength
  });
}

async function processLanguageDocumentWithApprovedLexiconPackagesUnchecked(
  input: unknown
): Promise<LanguageDocumentLexiconPackageRuntimeResult> {
  if (!isRecord(input) || !onlyKeys(input, ["document", "lexiconPackages"]) ||
      !isRecord(input.document)) {
    return wrapperRejected(
      "invalid-input",
      "Se requiere un documento RUNTIME-30 y una lista opcional de paquetes léxicos propios."
    );
  }

  const documentInput = input.document;
  if (Object.prototype.hasOwnProperty.call(documentInput, "approvedLexiconEntries")) {
    return wrapperRejected(
      "manual-lexicon-not-allowed",
      "Esta API solo admite entradas obtenidas por el cargador verificado de paquetes; no acepta approvedLexiconEntries manuales."
    );
  }

  const rawPackages = input.lexiconPackages === undefined ? [] : input.lexiconPackages;
  if (!Array.isArray(rawPackages) || rawPackages.length > MAX_LANGUAGE_DOCUMENT_LEXICON_PACKAGE_VARIANTS) {
    return wrapperRejected(
      "invalid-lexicon-package-list",
      "lexiconPackages debe ser una lista dentro del máximo de 97 variantes."
    );
  }

  // Lightweight preflight resolves only the actual exact locales of terminal
  // text blocks. It skips all linguistic evidence and segmentation work; the
  // final pass remains the single full runtime execution.
  const preflight = inspectLanguageDocumentDeclaredLocales(documentInput);
  if (preflight.status !== "resolved") {
    return buildResult(preflight.failure.status, preflight.failure, emptyCoverage());
  }
  const declaredTags = preflight.declaredTags;
  const declaredSet = new Set(declaredTags);
  const packagesByTag = new Map<string, RecordValue>();

  for (const rawPackage of rawPackages as unknown[]) {
    if (!isRecord(rawPackage) ||
        !onlyKeys(rawPackage, ["languageTag", "manifest", "assets"]) ||
        typeof rawPackage.languageTag !== "string" ||
        rawPackage.languageTag.length === 0 ||
        rawPackage.languageTag.length > 128) {
      return wrapperRejected(
        "invalid-lexicon-package-source",
        "Cada paquete requiere languageTag, manifest y assets, sin propiedades adicionales.",
        processLanguageDocument(documentInput),
        emptyCoverage(declaredTags, rawPackages.length)
      );
    }
    const resolved = resolveLanguageTag(rawPackage.languageTag);
    if (resolved.status !== "catalogued") {
      return wrapperRejected(
        "unsupported-lexicon-package-language-tag",
        "El tag del paquete no pertenece al catálogo explícito de RUNTIME-30.",
        processLanguageDocument(documentInput),
        emptyCoverage(declaredTags, rawPackages.length)
      );
    }
    if (!declaredSet.has(resolved.canonicalTag)) {
      return wrapperRejected(
        "lexicon-package-locale-not-declared",
        "No se puede cargar un paquete para un locale que no aparece en los bloques del documento.",
        processLanguageDocument(documentInput),
        emptyCoverage(declaredTags, rawPackages.length)
      );
    }
    if (packagesByTag.has(resolved.canonicalTag)) {
      return wrapperRejected(
        "duplicate-lexicon-package-language-tag",
        "Solo se admite un paquete agregado por variante exacta en cada operación.",
        processLanguageDocument(documentInput),
        emptyCoverage(declaredTags, rawPackages.length)
      );
    }
    packagesByTag.set(resolved.canonicalTag, rawPackage);
  }

  const coverageByTag: LanguageDocumentLexiconPackageVariantCoverage[] = [];
  const approvedEntries: Array<NonNullable<LanguageDocumentRuntimeInput["approvedLexiconEntries"]>[number]> = [];
  const warnings: string[] = [];
  let totalAssetBytesCaptured = 0;
  let loadedPackageCount = 0;

  // Sequential loading keeps the copied asset working set bounded.
  for (const languageTag of declaredTags) {
    const packageSource = packagesByTag.get(languageTag);
    if (packageSource === undefined) {
      coverageByTag.push(Object.freeze({
        languageTag,
        status: "not-supplied",
        entryCount: 0,
        resourceIds: Object.freeze([])
      }));
      continue;
    }

    const snapshot = snapshotPackageAssets(
      packageSource.assets,
      MAX_APPROVED_LEXICON_PACKAGE_BYTES - totalAssetBytesCaptured
    );
    if (snapshot.status === "rejected") {
      totalAssetBytesCaptured += snapshot.byteLength;
      coverageByTag.push(Object.freeze({
        languageTag,
        status: "rejected",
        entryCount: 0,
        resourceIds: Object.freeze([]),
        error: Object.freeze({ code: snapshot.code, message: snapshot.message })
      }));
      warnings.push("approved-lexicon-package-rejected:" + languageTag + ":" + snapshot.code);
      continue;
    }
    if (snapshot.status === "snapshotted") {
      totalAssetBytesCaptured += snapshot.byteLength;
    }

    const packageResult = await loadApprovedLanguageLexiconFromPackage({
      manifest: packageSource.manifest,
      languageTag,
      assets: snapshot.status === "snapshotted" ? snapshot.assets : packageSource.assets
    });
    if (packageResult.status !== "loaded") {
      coverageByTag.push(blockedCoverage(languageTag, packageResult));
      warnings.push(
        "approved-lexicon-package-" + packageResult.status + ":" +
        languageTag + ":" + packageResult.error.code
      );
      continue;
    }

    if (approvedEntries.length + packageResult.entries.length > MAX_CANONICAL_APPROVED_LEXICON_ENTRIES) {
      const code = "approved-lexicon-entry-budget-exceeded";
      coverageByTag.push(Object.freeze({
        languageTag,
        status: "rejected",
        packageId: packageResult.packageId,
        entryCount: 0,
        resourceIds: Object.freeze([]),
        error: Object.freeze({
          code,
          message: "El conjunto de paquetes excede el máximo de 50.000 entradas léxicas aplicables."
        })
      }));
      warnings.push("approved-lexicon-package-rejected:" + languageTag + ":" + code);
      continue;
    }

    approvedEntries.push(...packageResult.entries);
    loadedPackageCount++;
    coverageByTag.push(Object.freeze({
      languageTag,
      status: "loaded",
      packageId: packageResult.packageId,
      entryCount: packageResult.entryCount,
      resourceIds: packageResult.resourceIds
    }));
  }

  const lexiconCoverage: LanguageDocumentLexiconPackageCoverage = Object.freeze({
    declaredVariantCount: declaredTags.length,
    suppliedPackageCount: rawPackages.length,
    loadedPackageCount,
    loadedEntryCount: approvedEntries.length,
    totalAssetBytesCaptured,
    allSuppliedPackagesLoaded: loadedPackageCount === rawPackages.length,
    byVariant: Object.freeze(coverageByTag)
  });

  // Run the full linguistic runtime exactly once, after package resolution.
  // When nothing is approved, omit the optional property rather than passing
  // an invalid empty lexicon array.
  const finalDocument = processLanguageDocument({
    ...documentInput,
    ...(approvedEntries.length === 0
      ? {}
      : { approvedLexiconEntries: Object.freeze(approvedEntries) })
  });
  if (finalDocument.status === "rejected" || finalDocument.status === "unavailable") {
    return buildResult(finalDocument.status, finalDocument, lexiconCoverage, warnings);
  }

  const failedSuppliedPackages = rawPackages.length - loadedPackageCount;
  const status = finalDocument.status === "partial" || failedSuppliedPackages > 0
    ? "partial"
    : "complete";
  return buildResult(status, finalDocument, lexiconCoverage, warnings);
}

/**
 * Verifies and applies exact-variant approved lexicon packages as part of one
 * RUNTIME-30 operation. A pending or rejected package never contributes rows.
 */
export async function processLanguageDocumentWithApprovedLexiconPackages(
  input: unknown
): Promise<LanguageDocumentLexiconPackageRuntimeResult> {
  try {
    return await processLanguageDocumentWithApprovedLexiconPackagesUnchecked(input);
  } catch {
    return wrapperRejected(
      "lexicon-package-runtime-processing-failed",
      "No se pudo inspeccionar o procesar de forma segura el documento y sus paquetes léxicos."
    );
  }
}
