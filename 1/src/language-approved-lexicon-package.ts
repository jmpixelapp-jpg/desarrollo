/**
 * Puente seguro entre los paquetes propios verificados y RUNTIME-30.
 *
 * Solo entrega entradas de un tag exacto cuando los bytes JSONL, SHA-256,
 * propiedad del proyecto y revisiones del recurso y de cada fila están aprobados.
 * No promueve borradores ni acepta corpus o software de terceros.
 */
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  type LanguageDataPackageIntegritySuccess,
  type LanguageDataPackageResource
} from "./language-data-package.js";
import {
  validateLanguageLexiconCollection,
  validateLanguageLexiconJsonl,
  MIN_LANGUAGE_LEXICON_ENTRIES_PER_VARIANT,
  type LanguageLexiconJsonlEntry
} from "./language-lexicon-jsonl.js";
import { resolveLanguageTag } from "./language-catalog.js";

export const LANGUAGE_APPROVED_LEXICON_PACKAGE_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_APPROVED_LEXICON_PACKAGE_BYTES = 32 * 1024 * 1024;
export const MAX_APPROVED_LEXICON_ASSET_CHUNK_BYTES = 1024 * 1024;

const TYPED_ARRAY_INTRINSICS = Object.getPrototypeOf(Uint8Array.prototype);
const GET_TYPED_ARRAY_BUFFER = Object.getOwnPropertyDescriptor(TYPED_ARRAY_INTRINSICS, "buffer")?.get;
const GET_TYPED_ARRAY_BYTE_OFFSET = Object.getOwnPropertyDescriptor(TYPED_ARRAY_INTRINSICS, "byteOffset")?.get;
const GET_TYPED_ARRAY_BYTE_LENGTH = Object.getOwnPropertyDescriptor(TYPED_ARRAY_INTRINSICS, "byteLength")?.get;

function intrinsicByteLength(bytes: Uint8Array): number {
  if (GET_TYPED_ARRAY_BYTE_LENGTH === undefined) {
    throw new TypeError("No está disponible el lector intrínseco de longitud typed-array.");
  }
  return Reflect.apply(GET_TYPED_ARRAY_BYTE_LENGTH, bytes, []) as number;
}

function snapshotUint8Array(bytes: Uint8Array, expectedByteLength: number): Uint8Array {
  if (GET_TYPED_ARRAY_BUFFER === undefined || GET_TYPED_ARRAY_BYTE_OFFSET === undefined ||
      GET_TYPED_ARRAY_BYTE_LENGTH === undefined) {
    throw new TypeError("No están disponibles los lectores intrínsecos de Uint8Array.");
  }
  const buffer = Reflect.apply(GET_TYPED_ARRAY_BUFFER, bytes, []) as ArrayBufferLike;
  if (typeof SharedArrayBuffer !== "undefined" && buffer instanceof SharedArrayBuffer) {
    throw new TypeError("Los búferes compartidos no ofrecen una instantánea estable.");
  }
  const byteOffset = Reflect.apply(GET_TYPED_ARRAY_BYTE_OFFSET, bytes, []) as number;
  const byteLength = Reflect.apply(GET_TYPED_ARRAY_BYTE_LENGTH, bytes, []) as number;
  if (byteLength !== expectedByteLength) {
    throw new RangeError("El tamaño del asset cambió durante la captura.");
  }
  // A fixed-length view prevents a growable backing buffer from expanding the copy.
  const source = new Uint8Array(buffer, byteOffset, expectedByteLength);
  const snapshot = new Uint8Array(expectedByteLength);
  snapshot.set(source);
  return snapshot;
}

export interface ApprovedLanguageLexiconPackageAsset {
  readonly resourceId: string;
  readonly bytes: Uint8Array;
}

export interface LoadApprovedLanguageLexiconPackageInput {
  readonly manifest: unknown;
  readonly languageTag: string;
  readonly assets: readonly ApprovedLanguageLexiconPackageAsset[];
}

export interface ApprovedLanguageLexiconPackageLoaded {
  readonly schemaVersion: typeof LANGUAGE_APPROVED_LEXICON_PACKAGE_SCHEMA_VERSION;
  readonly status: "loaded";
  readonly packageId: string;
  readonly baseLanguage: string;
  readonly languageTag: string;
  readonly entryCount: number;
  readonly resourceIds: readonly string[];
  readonly resourceIntegrity: LanguageDataPackageIntegritySuccess["resources"];
  readonly entries: readonly LanguageLexiconJsonlEntry[];
}

export interface ApprovedLanguageLexiconPackageBlocked {
  readonly schemaVersion: typeof LANGUAGE_APPROVED_LEXICON_PACKAGE_SCHEMA_VERSION;
  readonly status: "pending" | "unavailable" | "rejected";
  readonly packageId?: string;
  readonly baseLanguage?: string;
  readonly languageTag: string;
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly resourceId?: string;
  };
}

export type ApprovedLanguageLexiconPackageResult =
  | ApprovedLanguageLexiconPackageLoaded
  | ApprovedLanguageLexiconPackageBlocked;

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: RecordValue, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function blocked(
  status: ApprovedLanguageLexiconPackageBlocked["status"],
  code: string,
  message: string,
  languageTag: string,
  packageId?: string,
  baseLanguage?: string,
  resourceId?: string
): ApprovedLanguageLexiconPackageBlocked {
  return Object.freeze({
    schemaVersion: LANGUAGE_APPROVED_LEXICON_PACKAGE_SCHEMA_VERSION,
    status,
    ...(packageId === undefined ? {} : { packageId }),
    ...(baseLanguage === undefined ? {} : { baseLanguage }),
    languageTag,
    error: Object.freeze({
      code,
      message,
      ...(resourceId === undefined ? {} : { resourceId })
    })
  });
}

async function* byteChunks(bytes: Uint8Array): AsyncIterable<Uint8Array> {
  for (let offset = 0; offset < bytes.byteLength; offset += MAX_APPROVED_LEXICON_ASSET_CHUNK_BYTES) {
    yield bytes.subarray(
      offset,
      Math.min(bytes.byteLength, offset + MAX_APPROVED_LEXICON_ASSET_CHUNK_BYTES)
    );
  }
}

function hasUtf8Bom(bytes: Uint8Array): boolean {
  return bytes.byteLength >= 3 &&
    bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
}

/**
 * Loads only the lexicon resources applicable to one exact, catalogued tag.
 * The supplied byte arrays are snapshotted before hashing and parsing so the
 * verified bytes are exactly the bytes passed to the JSONL validator.
 */
export async function loadApprovedLanguageLexiconFromPackage(
  input: unknown
): Promise<ApprovedLanguageLexiconPackageResult> {
  if (!isRecord(input) ||
      !onlyKeys(input, ["manifest", "languageTag", "assets"]) ||
      typeof input.languageTag !== "string" ||
      input.languageTag.length === 0 || input.languageTag.length > 128) {
    return blocked("rejected", "invalid-input",
      "Se requieren un manifiesto, un tag lingüístico y una lista de recursos.", "und");
  }

  const languageTag = input.languageTag;
  const resolved = resolveLanguageTag(languageTag);
  if (resolved.status !== "catalogued") {
    return blocked("rejected", "unsupported-language-tag",
      "El tag no pertenece al catálogo de los 30 idiomas y sus variantes.", languageTag);
  }

  const checked = validateLanguageDataPackageManifest(input.manifest);
  if (checked.status !== "valid") {
    return blocked("rejected", "invalid-language-package",
      checked.error.message, resolved.canonicalTag);
  }
  const manifest = checked.manifest;
  if (manifest.baseLanguage !== resolved.baseLanguage ||
      !manifest.targetVariantTags.includes(resolved.canonicalTag)) {
    return blocked("rejected", "package-language-variant-mismatch",
      "El paquete no declara exactamente el idioma y la variante solicitados.",
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
  }

  const resources = manifest.resources.filter(resource =>
    resource.family === "lexicon" && resource.variantTags.includes(resolved.canonicalTag)
  );
  if (resources.length === 0) {
    return blocked("unavailable", "approved-lexicon-resource-not-found",
      "El paquete no contiene un recurso léxico para esta variante.",
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
  }

  const rejectedResource = resources.find(resource => resource.review.status === "rejected");
  if (rejectedResource !== undefined) {
    return blocked("rejected", "lexicon-resource-review-rejected",
      "Un recurso léxico aplicable fue rechazado y no puede entrar al runtime.",
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, rejectedResource.resourceId);
  }
  const pendingResource = resources.find(resource => resource.review.status !== "approved");
  if (pendingResource !== undefined) {
    return blocked("pending", "lexicon-resource-review-pending",
      "El recurso léxico aún no tiene aprobación humana doble; no se entregan entradas al runtime.",
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, pendingResource.resourceId);
  }

  const unsupportedFormat = resources.find(resource => resource.format !== "jsonl");
  if (unsupportedFormat !== undefined) {
    return blocked("rejected", "lexicon-resource-format-not-jsonl",
      "Los recursos léxicos aprobados deben almacenarse como JSONL tipado.",
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, unsupportedFormat.resourceId);
  }

  if (!Array.isArray(input.assets) || input.assets.length !== resources.length) {
    return blocked("unavailable", "lexicon-assets-incomplete",
      "Debe facilitarse exactamente un archivo de bytes para cada recurso léxico aplicable.",
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
  }

  const resourceById = new Map(resources.map(resource => [resource.resourceId, resource]));
  const assetById = new Map<string, Uint8Array>();
  let totalBytes = 0;
  for (const rawAsset of input.assets as readonly unknown[]) {
    if (!isRecord(rawAsset) || !onlyKeys(rawAsset, ["resourceId", "bytes"]) ||
        typeof rawAsset.resourceId !== "string" ||
        !(rawAsset.bytes instanceof Uint8Array) ||
        !resourceById.has(rawAsset.resourceId) ||
        assetById.has(rawAsset.resourceId)) {
      return blocked("rejected", "invalid-or-duplicate-lexicon-asset",
        "Asset léxico desconocido, duplicado o sin Uint8Array.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
    }
    let sourceByteLength: number;
    try {
      // Read the actual typed-array length, bypassing an own byteLength property.
      sourceByteLength = intrinsicByteLength(rawAsset.bytes);
    } catch {
      return blocked("rejected", "invalid-lexicon-asset-bytes",
        "No se pudo leer de forma segura la vista Uint8Array del recurso.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, rawAsset.resourceId);
    }
    if (sourceByteLength > MAX_APPROVED_LEXICON_PACKAGE_BYTES - totalBytes) {
      return blocked("rejected", "lexicon-package-byte-budget-exceeded",
        "Los recursos léxicos exceden el presupuesto seguro de carga.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
    }
    let snapshot: Uint8Array;
    try {
      // Copy the exact fixed view through intrinsic buffer/offset/length accessors.
      // This avoids overridden .slice(), .byteLength and growable-view length changes.
      snapshot = snapshotUint8Array(rawAsset.bytes, sourceByteLength);
    } catch {
      return blocked("rejected", "invalid-lexicon-asset-bytes",
        "No se pudo capturar una copia estable del recurso léxico.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, rawAsset.resourceId);
    }
    totalBytes += snapshot.byteLength;
    if (totalBytes > MAX_APPROVED_LEXICON_PACKAGE_BYTES) {
      return blocked("rejected", "lexicon-package-byte-budget-exceeded",
        "Los recursos léxicos exceden el presupuesto seguro de carga.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
    }
    if (hasUtf8Bom(snapshot)) {
      return blocked("rejected", "unexpected-utf8-bom",
        "El JSONL léxico no admite BOM UTF-8.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, rawAsset.resourceId);
    }
    assetById.set(rawAsset.resourceId, snapshot);
  }

  const selectedResources: readonly LanguageDataPackageResource[] = Object.freeze([...resources]);
  const assetStreams = selectedResources.map(resource => ({
    resourceId: resource.resourceId,
    chunks: byteChunks(assetById.get(resource.resourceId)!)
  }));
  const integrity = await verifyLanguageDataPackageAssets({
    manifest: { ...manifest, resources: selectedResources },
    assets: assetStreams,
    limits: {
      maxResourceBytes: MAX_APPROVED_LEXICON_PACKAGE_BYTES,
      maxTotalBytes: MAX_APPROVED_LEXICON_PACKAGE_BYTES,
      maxChunkBytes: MAX_APPROVED_LEXICON_ASSET_CHUNK_BYTES
    }
  });
  if (integrity.status !== "verified") {
    const status = integrity.status === "unavailable" ? "unavailable" : "rejected";
    return blocked(status, "lexicon-resource-integrity-failed",
      integrity.status === "mismatch"
        ? "El hash SHA-256 o la longitud de un recurso léxico no coincide con el manifiesto."
        : integrity.error.message,
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage,
      integrity.status === "mismatch" ? integrity.resourceId : undefined);
  }

  const groups: Array<{ resourceId: string; entries: readonly LanguageLexiconJsonlEntry[] }> = [];
  const targetEntries: LanguageLexiconJsonlEntry[] = [];
  for (const resource of selectedResources) {
    const bytes = assetById.get(resource.resourceId)!;
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return blocked("rejected", "invalid-utf8-lexicon-resource",
        "Un recurso léxico contiene bytes que no forman UTF-8 válido.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, resource.resourceId);
    }

    const parsed = validateLanguageLexiconJsonl({
      text,
      baseLanguage: manifest.baseLanguage,
      targetVariantTags: resource.variantTags
    });
    if (parsed.status !== "valid") {
      return blocked("rejected", "invalid-lexicon-jsonl",
        parsed.error.message, resolved.canonicalTag, manifest.packageId,
        manifest.baseLanguage, resource.resourceId);
    }
    if (parsed.reviewStatus !== "approved") {
      return blocked("pending", "lexicon-row-review-pending",
        "El recurso tiene filas sin doble aprobación lingüística; no se entregan entradas parciales.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, resource.resourceId);
    }
    const entries = parsed.entries.filter(entry => entry.variantTag === resolved.canonicalTag);
    if (entries.length === 0) {
      return blocked("rejected", "lexicon-variant-has-no-entries",
        "El recurso declara la variante pero no contiene entradas para ella.",
        resolved.canonicalTag, manifest.packageId, manifest.baseLanguage, resource.resourceId);
    }
    groups.push(Object.freeze({
      resourceId: resource.resourceId,
      entries: Object.freeze(entries)
    }));
    targetEntries.push(...entries);
  }

  const collection = validateLanguageLexiconCollection(groups);
  if (collection.status !== "valid") {
    return blocked("rejected", "lexicon-resource-collection-invalid",
      collection.error.message, resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
  }
  if (targetEntries.length < MIN_LANGUAGE_LEXICON_ENTRIES_PER_VARIANT) {
    return blocked("pending", "lexicon-variant-entry-count-below-minimum",
      "La variante no alcanza el mínimo de 16 entradas léxicas aprobadas.",
      resolved.canonicalTag, manifest.packageId, manifest.baseLanguage);
  }

  return Object.freeze({
    schemaVersion: LANGUAGE_APPROVED_LEXICON_PACKAGE_SCHEMA_VERSION,
    status: "loaded",
    packageId: manifest.packageId,
    baseLanguage: manifest.baseLanguage,
    languageTag: resolved.canonicalTag,
    entryCount: targetEntries.length,
    resourceIds: Object.freeze(selectedResources.map(resource => resource.resourceId)),
    resourceIntegrity: integrity.resources,
    entries: Object.freeze(targetEntries)
  });
}
