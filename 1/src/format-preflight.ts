import {
  FORMAT_CAPABILITY_MATRIX_VERSION,
  getFormatCapability,
  getFormatCapabilityMatrix,
  type FormatCapabilityId,
  type FormatMaturity
} from "./format-capability-matrix.js";

/**
 * Prevalidación binaria superficial y acotada. No abre rutas, no descomprime,
 * no parsea ZIP/PDF/OOXML y no sustituye a los lectores propietarios.
 */
export const FORMAT_PREFLIGHT_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_FORMAT_PREFLIGHT_SOURCE_BYTES = 64 * 1024 * 1024;
export const DEFAULT_FORMAT_PREFLIGHT_SOURCE_BYTES = 64 * 1024 * 1024;
export const MAX_FORMAT_PREFLIGHT_FILE_NAME_UNITS = 512;
export const MAX_FORMAT_PREFLIGHT_MIME_UNITS = 160;
export const PDF_HEADER_SEARCH_BYTES = 1024;
export const MAX_CONTAINER_SOURCE_BYTES = 20_000_000;

export type FormatPreflightStatus =
  | "ready-for-reader"
  | "requires-container-validation"
  | "extension-only"
  | "metadata-only"
  | "recognized-but-not-implemented"
  | "rejected";

export type FormatSignatureKind =
  | "pdf"
  | "zip-container"
  | "png"
  | "jpeg"
  | "tiff"
  | "rtf"
  | "html-hint"
  | "text-bom"
  | "unknown"
  | "truncated";

export type FormatSignatureState =
  | "exact"
  | "generic-container"
  | "weak-text-hint"
  | "encoding-bom"
  | "not-found"
  | "truncated"
  | "mismatch";

export type FormatPreflightCheck =
  | "matched"
  | "mismatch"
  | "not-provided"
  | "not-recognized"
  | "not-available"
  | "generic-container"
  | "generic"
  | "truncated"
  | "not-inspected"
  | "not-performed";

export interface FormatPreflightInput {
  readonly fileName: string;
  readonly bytes: Uint8Array;
  readonly claimedMimeType?: string;
  /** Puede reducir el máximo global, nunca ampliarlo. */
  readonly maxBytes?: number;
}

export interface FormatPreflightReport {
  readonly schemaVersion: typeof FORMAT_PREFLIGHT_SCHEMA_VERSION;
  readonly matrixVersion: typeof FORMAT_CAPABILITY_MATRIX_VERSION;
  readonly status: FormatPreflightStatus;
  readonly source: {
    readonly fileName: string;
    readonly extension: string | null;
    readonly byteLength: number;
    readonly effectiveByteLimit: number;
    readonly claimedMimeType?: string;
    readonly normalizedMimeType?: string;
  };
  readonly evidence: {
    readonly signature: FormatSignatureKind;
    readonly signatureState: FormatSignatureState;
    readonly signatureOffset?: number;
    readonly encodingHint?: "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be";
    readonly formatCandidates: readonly FormatCapabilityId[];
    readonly extensionCheck: FormatPreflightCheck;
    readonly mimeCheck: FormatPreflightCheck;
    readonly signatureCheck: FormatPreflightCheck;
    readonly readerMaturity: readonly FormatMaturity[];
  };
  readonly security: {
    readonly fileName: "leaf-name-checked";
    readonly sourceSize: "within-limit" | "exceeds-limit";
    readonly encryption: "not-inspected";
    readonly archiveEntryPaths: "not-inspected";
    readonly archiveExpansion: "not-inspected";
    readonly archiveDecompression: "not-performed";
    readonly internalFormatStructure: "not-inspected";
  };
  readonly warnings: readonly string[];
}

export interface FormatPreflightResult {
  readonly status: FormatPreflightStatus;
  readonly report: FormatPreflightReport | null;
  readonly error?: {
    readonly code: string;
    readonly message: string;
  };
}

type RecordValue = Record<string, unknown>;
interface ExtensionDescriptor {
  readonly extension: string;
  readonly candidates: readonly FormatCapabilityId[];
  readonly mimeTypes: readonly string[];
  readonly exactSignature?: "pdf" | "png" | "jpeg" | "tiff" | "rtf" | "zip-container";
  readonly container: boolean;
}

interface SignatureDetection {
  readonly kind: FormatSignatureKind;
  readonly state: FormatSignatureState;
  readonly offset?: number;
  readonly encodingHint?: FormatPreflightReport["evidence"]["encodingHint"];
}

const EXTENSIONS: Readonly<Record<string, ExtensionDescriptor>> = Object.freeze({
  ".txt": { extension: ".txt", candidates: ["txt"], mimeTypes: ["text/plain"], container: false },
  ".md": { extension: ".md", candidates: ["markdown"], mimeTypes: ["text/markdown", "text/x-markdown", "text/plain"], container: false },
  ".markdown": { extension: ".markdown", candidates: ["markdown"], mimeTypes: ["text/markdown", "text/x-markdown", "text/plain"], container: false },
  ".epub": { extension: ".epub", candidates: ["epub"], mimeTypes: ["application/epub+zip"], exactSignature: "zip-container", container: true },
  ".zip": { extension: ".zip", candidates: [], mimeTypes: ["application/zip", "application/x-zip-compressed"], exactSignature: "zip-container", container: true },
  ".pdf": { extension: ".pdf", candidates: ["pdf-digital", "pdf-scanned"], mimeTypes: ["application/pdf"], exactSignature: "pdf", container: false },
  ".docx": { extension: ".docx", candidates: ["docx"], mimeTypes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"], exactSignature: "zip-container", container: true },
  ".odt": { extension: ".odt", candidates: ["odt"], mimeTypes: ["application/vnd.oasis.opendocument.text"], exactSignature: "zip-container", container: true },
  ".png": { extension: ".png", candidates: ["raster-image"], mimeTypes: ["image/png"], exactSignature: "png", container: false },
  ".jpg": { extension: ".jpg", candidates: ["raster-image"], mimeTypes: ["image/jpeg"], exactSignature: "jpeg", container: false },
  ".jpeg": { extension: ".jpeg", candidates: ["raster-image"], mimeTypes: ["image/jpeg"], exactSignature: "jpeg", container: false },
  ".tif": { extension: ".tif", candidates: ["raster-image"], mimeTypes: ["image/tiff"], exactSignature: "tiff", container: false },
  ".tiff": { extension: ".tiff", candidates: ["raster-image"], mimeTypes: ["image/tiff"], exactSignature: "tiff", container: false },
  ".html": { extension: ".html", candidates: ["html"], mimeTypes: ["text/html"], container: false },
  ".htm": { extension: ".htm", candidates: ["html"], mimeTypes: ["text/html"], container: false },
  ".rtf": { extension: ".rtf", candidates: ["rtf"], mimeTypes: ["application/rtf", "text/rtf"], exactSignature: "rtf", container: false }
});

const GENERIC_BINARY_MIME_TYPES = new Set(["application/octet-stream", "binary/octet-stream"]);
const GENERIC_ARCHIVE_MIME_TYPES = new Set(["application/zip", "application/x-zip-compressed"]);

const MIME_CANDIDATES = new Map<string, readonly FormatCapabilityId[]>();
for (const capability of getFormatCapabilityMatrix()) {
  for (const mime of capability.detection.mimeTypes) {
    const current = MIME_CANDIDATES.get(mime) ?? [];
    MIME_CANDIDATES.set(mime, Object.freeze([...new Set([...current, capability.id])]));
  }
}

const SIGNATURE_FORMATS: Readonly<Record<Exclude<FormatSignatureKind, "unknown" | "truncated" | "html-hint" | "text-bom">, readonly FormatCapabilityId[]>> = Object.freeze({
  pdf: ["pdf-digital", "pdf-scanned"],
  "zip-container": [],
  png: ["raster-image"],
  jpeg: ["raster-image"],
  tiff: ["raster-image"],
  rtf: ["rtf"]
});

const PDF_PREFIX = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;
const ZIP_PREFIXES = [
  [0x50, 0x4b, 0x03, 0x04],
  [0x50, 0x4b, 0x01, 0x02],
  [0x50, 0x4b, 0x05, 0x06],
  [0x50, 0x4b, 0x07, 0x08]
] as const;
const PNG_PREFIX = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const JPEG_PREFIX = [0xff, 0xd8, 0xff] as const;
const TIFF_LE_PREFIX = [0x49, 0x49, 0x2a, 0x00] as const;
const TIFF_BE_PREFIX = [0x4d, 0x4d, 0x00, 0x2a] as const;
const RTF_PREFIX = [0x7b, 0x5c, 0x72, 0x74, 0x66] as const;

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const isControl = (value: string): boolean => /[\u0000-\u001f\u007f\u0080-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value);
const lower = (value: string): string => value.toLowerCase();
const unique = <T>(values: readonly T[]): readonly T[] => Object.freeze([...new Set(values)]);
const startsWith = (bytes: Uint8Array, pattern: readonly number[], offset = 0): boolean => {
  if (offset < 0 || offset + pattern.length > bytes.length) return false;
  for (let index = 0; index < pattern.length; index += 1) {
    if (bytes[offset + index] !== pattern[index]) return false;
  }
  return true;
};
const isPrefix = (bytes: Uint8Array, pattern: readonly number[]): boolean => {
  if (bytes.length < 2 || bytes.length >= pattern.length) return false;
  for (let index = 0; index < bytes.length; index += 1) {
    if (bytes[index] !== pattern[index]) return false;
  }
  return true;
};
const intersects = (left: readonly FormatCapabilityId[], right: readonly FormatCapabilityId[]): boolean =>
  left.some((value) => right.includes(value));

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function rejected(code: string, message: string): FormatPreflightResult {
  return Object.freeze({ status: "rejected", report: null, error: Object.freeze({ code, message }) });
}

function rejectedWithReport(report: FormatPreflightReport, code: string, message: string): FormatPreflightResult {
  return Object.freeze({
    status: "rejected",
    report,
    error: Object.freeze({ code, message })
  });
}

function parseExtension(fileName: string): string | null {
  const dot = fileName.lastIndexOf(".");
  if (dot <= 0 || dot === fileName.length - 1) return null;
  return lower(fileName.slice(dot));
}

function normalizeMime(value: string): string {
  return lower(value.split(";", 1)[0]?.trim() ?? "");
}

function validMime(value: string): boolean {
  return value.length > 0 && value.length <= MAX_FORMAT_PREFLIGHT_MIME_UNITS &&
    /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/u.test(value);
}

function detectEncodingBom(bytes: Uint8Array): SignatureDetection | null {
  if (startsWith(bytes, [0xff, 0xfe, 0x00, 0x00])) return { kind: "text-bom", state: "encoding-bom", encodingHint: "utf-32le" };
  if (startsWith(bytes, [0x00, 0x00, 0xfe, 0xff])) return { kind: "text-bom", state: "encoding-bom", encodingHint: "utf-32be" };
  if (startsWith(bytes, [0xef, 0xbb, 0xbf])) return { kind: "text-bom", state: "encoding-bom", encodingHint: "utf-8" };
  if (startsWith(bytes, [0xff, 0xfe])) return { kind: "text-bom", state: "encoding-bom", encodingHint: "utf-16le" };
  if (startsWith(bytes, [0xfe, 0xff])) return { kind: "text-bom", state: "encoding-bom", encodingHint: "utf-16be" };
  return null;
}

function detectHtmlHint(bytes: Uint8Array): boolean {
  const sample = bytes.subarray(0, Math.min(bytes.length, 1024));
  let start = 0;
  while (start < sample.length && (sample[start] === 0x20 || sample[start] === 0x09 || sample[start] === 0x0a || sample[start] === 0x0d)) start += 1;
  const token = (ascii: string): boolean => {
    if (start + ascii.length > sample.length) return false;
    for (let index = 0; index < ascii.length; index += 1) {
      const byte = sample[start + index] ?? 0;
      if (byte > 0x7f || String.fromCharCode(byte).toLowerCase() !== ascii[index]) return false;
    }
    return true;
  };
  return token("<!doctype html") || token("<html");
}

function detectSignature(bytes: Uint8Array): SignatureDetection {
  // Search only a bounded prefix; this is a hint, not full PDF validation.
  const pdfLastStart = Math.min(bytes.length - PDF_PREFIX.length, PDF_HEADER_SEARCH_BYTES - 1);
  for (let offset = 0; offset <= pdfLastStart; offset += 1) {
    if (startsWith(bytes, PDF_PREFIX, offset)) return { kind: "pdf", state: "exact", offset };
  }
  if (isPrefix(bytes, PDF_PREFIX)) return { kind: "truncated", state: "truncated", offset: 0 };

  for (const prefix of ZIP_PREFIXES) {
    if (startsWith(bytes, prefix)) return { kind: "zip-container", state: "generic-container", offset: 0 };
  }
  if (ZIP_PREFIXES.some((prefix) => isPrefix(bytes, prefix))) return { kind: "truncated", state: "truncated", offset: 0 };

  if (startsWith(bytes, PNG_PREFIX)) return { kind: "png", state: "exact", offset: 0 };
  if (isPrefix(bytes, PNG_PREFIX)) return { kind: "truncated", state: "truncated", offset: 0 };

  if (startsWith(bytes, JPEG_PREFIX)) return { kind: "jpeg", state: "exact", offset: 0 };
  if (isPrefix(bytes, JPEG_PREFIX)) return { kind: "truncated", state: "truncated", offset: 0 };

  if (startsWith(bytes, TIFF_LE_PREFIX) || startsWith(bytes, TIFF_BE_PREFIX)) return { kind: "tiff", state: "exact", offset: 0 };
  if (isPrefix(bytes, TIFF_LE_PREFIX) || isPrefix(bytes, TIFF_BE_PREFIX)) return { kind: "truncated", state: "truncated", offset: 0 };

  if (startsWith(bytes, RTF_PREFIX)) return { kind: "rtf", state: "exact", offset: 0 };
  if (isPrefix(bytes, RTF_PREFIX)) return { kind: "truncated", state: "truncated", offset: 0 };

  const bom = detectEncodingBom(bytes);
  if (bom) return bom;
  if (detectHtmlHint(bytes)) return { kind: "html-hint", state: "weak-text-hint", offset: 0 };
  return { kind: "unknown", state: "not-found" };
}

function signatureFamilyMatchesExtension(signature: FormatSignatureKind, extension: string | null): boolean {
  if (extension === null) return true;
  const descriptor = EXTENSIONS[extension];
  if (!descriptor) return true;
  if (signature === "zip-container") return descriptor.exactSignature === "zip-container";
  if (signature === "pdf" || signature === "png" || signature === "jpeg" || signature === "tiff" || signature === "rtf") {
    return descriptor.exactSignature === signature;
  }
  if (signature === "text-bom" || signature === "html-hint") return descriptor.candidates.includes("txt") ||
    descriptor.candidates.includes("markdown") || descriptor.candidates.includes("html");
  return true;
}

function formatCandidatesFromSignature(signature: FormatSignatureKind, extensionCandidates: readonly FormatCapabilityId[]): readonly FormatCapabilityId[] {
  if (signature === "zip-container") return extensionCandidates.filter((id) => id === "epub" || id === "docx" || id === "odt");
  if (signature === "pdf" || signature === "png" || signature === "jpeg" || signature === "tiff" || signature === "rtf") {
    return SIGNATURE_FORMATS[signature];
  }
  if (signature === "text-bom" || signature === "html-hint") return extensionCandidates;
  return extensionCandidates;
}

function hasUnimplementedCandidate(candidates: readonly FormatCapabilityId[]): boolean {
  return candidates.some((candidate) => getFormatCapability(candidate)?.maturity === "not-implemented");
}

function buildReport(
  input: FormatPreflightInput,
  extension: string | null,
  normalizedMime: string | undefined,
  descriptor: ExtensionDescriptor | undefined,
  signature: SignatureDetection,
  formatCandidates: readonly FormatCapabilityId[],
  effectiveLimit: number,
  status: FormatPreflightStatus,
  extensionCheck: FormatPreflightCheck,
  mimeCheck: FormatPreflightCheck,
  signatureCheck: FormatPreflightCheck,
  warnings: readonly string[]
): FormatPreflightReport {
  const maturities = unique(formatCandidates.map((id) => getFormatCapability(id)?.maturity).filter((value): value is FormatMaturity => value !== undefined));
  return deepFreeze({
    schemaVersion: FORMAT_PREFLIGHT_SCHEMA_VERSION,
    matrixVersion: FORMAT_CAPABILITY_MATRIX_VERSION,
    status,
    source: {
      fileName: input.fileName,
      extension,
      byteLength: input.bytes.byteLength,
      effectiveByteLimit: effectiveLimit,
      ...(input.claimedMimeType === undefined ? {} : { claimedMimeType: input.claimedMimeType }),
      ...(normalizedMime === undefined ? {} : { normalizedMimeType: normalizedMime })
    },
    evidence: {
      signature: signature.kind,
      signatureState: signature.state,
      ...(signature.offset === undefined ? {} : { signatureOffset: signature.offset }),
      ...(signature.encodingHint === undefined ? {} : { encodingHint: signature.encodingHint }),
      formatCandidates: unique(formatCandidates),
      extensionCheck,
      mimeCheck,
      signatureCheck,
      readerMaturity: maturities
    },
    security: {
      fileName: "leaf-name-checked",
      sourceSize: input.bytes.byteLength <= effectiveLimit ? "within-limit" : "exceeds-limit",
      encryption: "not-inspected",
      archiveEntryPaths: "not-inspected",
      archiveExpansion: "not-inspected",
      archiveDecompression: "not-performed",
      internalFormatStructure: "not-inspected"
    },
    warnings: Object.freeze([...warnings])
  });
}

function isAllowedInputKey(key: string): boolean {
  return key === "fileName" || key === "bytes" || key === "claimedMimeType" || key === "maxBytes";
}

/**
 * Inspecciona solo nombre, MIME, tamaño y una pequeña cabecera binaria.
 * Nunca decodifica texto ni abre/descomprime el archivo.
 */
export function preflightDocumentFormat(value: unknown): FormatPreflightResult {
  if (!isRecord(value) || Object.keys(value).some((key) => !isAllowedInputKey(key))) {
    return rejected("invalid-input", "La solicitud de prevalidación contiene campos inválidos o no admitidos.");
  }
  const fileName = value.fileName;
  const bytes = value.bytes;
  const claimedMimeType = value.claimedMimeType;
  const maxBytes = value.maxBytes === undefined ? DEFAULT_FORMAT_PREFLIGHT_SOURCE_BYTES : value.maxBytes;
  if (typeof fileName !== "string" || fileName.trim().length === 0 ||
      fileName.length > MAX_FORMAT_PREFLIGHT_FILE_NAME_UNITS || fileName.trim() !== fileName ||
      fileName === "." || fileName === ".." || isControl(fileName) ||
      fileName.includes("/") || fileName.includes("\\") || fileName.includes(":")) {
    return rejected("invalid-file-name", "Se requiere un nombre de archivo simple, sin rutas ni controles.");
  }
  if (!(bytes instanceof Uint8Array)) return rejected("invalid-byte-buffer", "El contenido debe entregarse como Uint8Array.");
  if (claimedMimeType !== undefined && (typeof claimedMimeType !== "string" ||
      claimedMimeType.length > MAX_FORMAT_PREFLIGHT_MIME_UNITS || isControl(claimedMimeType) ||
      !validMime(normalizeMime(claimedMimeType)))) {
    return rejected("invalid-mime-type", "El MIME declarado no tiene una forma type/subtype válida.");
  }
  if (!safeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_FORMAT_PREFLIGHT_SOURCE_BYTES) {
    return rejected("invalid-read-limit", "maxBytes debe estar entre 1 y el máximo duro de 64 MiB.");
  }

  const extension = parseExtension(fileName);
  const descriptor = extension === null ? undefined : EXTENSIONS[extension];
  const normalizedMime = claimedMimeType === undefined ? undefined : normalizeMime(claimedMimeType);
  const mimeCandidates = normalizedMime === undefined ? [] : MIME_CANDIDATES.get(normalizedMime) ?? [];
  const signature = detectSignature(bytes);
  const archiveMime = normalizedMime !== undefined && GENERIC_ARCHIVE_MIME_TYPES.has(normalizedMime);
  const genericMime = normalizedMime !== undefined && (GENERIC_BINARY_MIME_TYPES.has(normalizedMime) ||
    (archiveMime && (descriptor?.container === true || signature.kind === "zip-container")));
  const extCandidates = descriptor?.candidates ?? [];
  const containerSignature = signature.kind === "zip-container";
  const containerCap = (descriptor?.container === true || containerSignature || signature.kind === "pdf" ||
    extCandidates.some((id) => id === "epub" || id === "docx" || id === "pdf-digital" || id === "pdf-scanned" || id === "odt") ||
    mimeCandidates.some((id) => id === "epub" || id === "docx" || id === "pdf-digital" || id === "pdf-scanned" || id === "odt"))
    ? MAX_CONTAINER_SOURCE_BYTES : MAX_FORMAT_PREFLIGHT_SOURCE_BYTES;
  const effectiveLimit = Math.min(Number(maxBytes), containerCap);
  const warnings: string[] = [];

  const mimeExtensionConflict = descriptor !== undefined && normalizedMime !== undefined && !genericMime &&
    ((mimeCandidates.length > 0 && !descriptor.mimeTypes.includes(normalizedMime)) ||
      (archiveMime && descriptor.container !== true));
  const archiveMimeConflict = archiveMime && signature.kind !== "zip-container";
  const mimeConflict = mimeExtensionConflict || archiveMimeConflict ||
    (mimeCandidates.length > 0 && extCandidates.length > 0 && !intersects(extCandidates, mimeCandidates));
  const exactSignatureMime: Readonly<Record<string, readonly string[]>> = {
    pdf: ["application/pdf"],
    png: ["image/png"],
    jpeg: ["image/jpeg"],
    tiff: ["image/tiff"],
    rtf: ["application/rtf", "text/rtf"]
  };
  const signatureMimeConflict = normalizedMime !== undefined && !genericMime && mimeCandidates.length > 0 &&
    signature.kind in exactSignatureMime &&
    !exactSignatureMime[signature.kind]!.includes(normalizedMime);
  const zipMimeConflict = containerSignature && mimeCandidates.length > 0 &&
    !mimeCandidates.some((id) => id === "epub" || id === "docx" || id === "odt");
  const textBomMimeConflict = signature.kind === "text-bom" && normalizedMime !== undefined &&
    !genericMime && mimeCandidates.length > 0 && !normalizedMime.startsWith("text/");
  const mimeSignatureConflict = zipMimeConflict || textBomMimeConflict || signatureMimeConflict || (mimeCandidates.length > 0 && signature.kind !== "unknown" &&
    signature.kind !== "truncated" && signature.kind !== "text-bom" && signature.kind !== "html-hint" &&
    !containerSignature &&
    !intersects(formatCandidatesFromSignature(signature.kind, extCandidates), mimeCandidates));

  if (bytes.byteLength > effectiveLimit) {
    const report = buildReport(value as FormatPreflightInput, extension, normalizedMime, descriptor, signature,
      unique(extCandidates), effectiveLimit, "rejected", "not-available",
      normalizedMime === undefined ? "not-provided" : "not-recognized", "not-available",
      ["El tamaño excede el límite efectivo; no se inspeccionó el contenido restante."]);
    return rejectedWithReport(report, "source-byte-budget-exceeded", "El archivo supera el límite efectivo de prevalidación.");
  }
  if (bytes.byteLength === 0 && !(extCandidates.includes("txt") || extCandidates.includes("markdown"))) {
    const report = buildReport(value as FormatPreflightInput, extension, normalizedMime, descriptor, signature,
      unique(extCandidates), effectiveLimit, "rejected", descriptor ? "matched" : "not-recognized",
      normalizedMime === undefined ? "not-provided" : "not-recognized", "truncated",
      ["El archivo binario está vacío."]);
    return rejectedWithReport(report, "empty-binary-source", "El archivo no contiene bytes.");
  }

  const truncatedRelevant = signature.kind === "truncated" &&
    (descriptor?.exactSignature !== undefined || archiveMime ||
      mimeCandidates.some((id) => id !== "txt" && id !== "markdown" && id !== "html"));
  if (truncatedRelevant) {
    const report = buildReport(value as FormatPreflightInput, extension, normalizedMime, descriptor, signature,
      unique(extCandidates), effectiveLimit, "rejected", "matched",
      normalizedMime === undefined ? "not-provided" : "not-recognized", "truncated",
      ["La cabecera coincide parcialmente con una firma conocida y se encuentra truncada."]);
    return rejectedWithReport(report, "truncated-format-signature", "La firma binaria está incompleta.");
  }
  if (mimeConflict || mimeSignatureConflict) {
    const report = buildReport(value as FormatPreflightInput, extension, normalizedMime, descriptor, signature,
      unique(extCandidates), effectiveLimit, "rejected",
      mimeConflict ? "mismatch" : descriptor ? "matched" : "not-recognized",
      "mismatch", "mismatch",
      ["La extensión, el MIME declarado y/o la firma binaria presentan una contradicción."]);
    return rejectedWithReport(report, "format-metadata-conflict", "La extensión, el MIME y la firma no son coherentes.");
  }

  const unknownExtensionSignatureConflict = extension !== null && descriptor === undefined &&
    (signature.state === "exact" || signature.state === "generic-container") && signature.kind !== "html-hint";
  const bomBinaryExtensionConflict = signature.state === "encoding-bom" && descriptor?.exactSignature !== undefined;
  const containerExtensionConflict = containerSignature && extension !== null && descriptor?.container !== true;
  const signatureExtensionConflict = bomBinaryExtensionConflict || containerExtensionConflict || unknownExtensionSignatureConflict ||
    (signature.state === "exact" && signature.kind !== "html-hint" &&
      !signatureFamilyMatchesExtension(signature.kind, extension));
  if (signatureExtensionConflict) {
    const report = buildReport(value as FormatPreflightInput, extension, normalizedMime, descriptor, signature,
      unique(formatCandidatesFromSignature(signature.kind, extCandidates)), effectiveLimit,
      "rejected", "mismatch", normalizedMime === undefined ? "not-provided" : "not-recognized", "mismatch",
      ["La firma binaria contradice la extensión declarada."]);
    return rejectedWithReport(report, "signature-extension-conflict", "La firma binaria no corresponde a la extensión declarada.");
  }

  if (normalizedMime !== undefined && !genericMime && mimeCandidates.length === 0) {
    warnings.push("El MIME declarado no está en la matriz de formatos; no se usa como prueba de contenido.");
  }
  if (signature.state === "weak-text-hint") warnings.push("La marca HTML es un indicio textual débil y no autentica el formato.");
  if (signature.state === "encoding-bom") warnings.push("El BOM informa codificación, no distingue TXT de Markdown ni prueba la estructura del contenido.");
  if (signature.state === "not-found") warnings.push("No se encontró firma de formato; la extensión/MIME solo orientan y el lector estricto debe validar el contenido.");
  if (signature.state === "truncated") warnings.push("Se observó un prefijo parecido a una firma binaria, pero no coincide con el tipo declarado y no se usa para autenticarlo.");
  if (containerSignature) warnings.push("ZIP es un contenedor genérico: EPUB/DOCX/ODT requieren validar estructura, mimetype, relaciones y rutas con el lector propietario.");
  if (containerSignature) warnings.push("No se descomprimió el archivo ni se inspeccionaron cifrado, rutas internas, tamaños expandidos o CRC.");
  if (signature.kind === "pdf") warnings.push("La cabecera PDF no distingue documentos digitales de escaneados ni prueba que el cuerpo sea íntegro o no cifrado.");
  if (signature.kind === "png" || signature.kind === "jpeg" || signature.kind === "tiff") warnings.push("Se reconoció una firma raster; esta Área no implementa todavía un importador de imágenes independientes.");

  const candidates = unique(formatCandidatesFromSignature(signature.kind, extCandidates));
  const effectiveCandidates = candidates.length > 0 ? candidates : unique(extCandidates.length > 0 ? extCandidates : mimeCandidates);
  let status: FormatPreflightStatus;
  const unimplemented = hasUnimplementedCandidate(effectiveCandidates);
  if (unimplemented) {
    status = "recognized-but-not-implemented";
  } else if (containerSignature) {
    status = "requires-container-validation";
  } else if (signature.kind === "pdf" || signature.kind === "rtf" ||
      signature.kind === "png" || signature.kind === "jpeg" || signature.kind === "tiff") {
    status = "ready-for-reader";
  } else if (extCandidates.length > 0) {
    status = "extension-only";
  } else if (mimeCandidates.length > 0 || signature.kind === "html-hint") {
    status = "metadata-only";
  } else {
    const report = buildReport(value as FormatPreflightInput, extension, normalizedMime, descriptor, signature,
      effectiveCandidates, effectiveLimit, "rejected", "not-recognized",
      normalizedMime === undefined ? "not-provided" : "not-recognized", "not-found",
      ["No hay una extensión, MIME o firma reconocida para derivar este archivo a un lector soportado."]);
    return rejectedWithReport(report, "unsupported-file-type", "No se reconoce un candidato de formato soportado.");
  }

  const extensionCheck: FormatPreflightCheck = descriptor
    ? (signature.kind === "unknown" || signature.state === "truncated" ? "not-available"
      : signature.kind === "text-bom" || signature.kind === "html-hint" || containerSignature || signature.kind === descriptor.exactSignature
        ? "matched" : "mismatch")
    : "not-recognized";
  const mimeCheck: FormatPreflightCheck = normalizedMime === undefined
    ? "not-provided"
    : genericMime ? ((containerSignature || descriptor?.container === true) ? "generic-container" : "generic")
      : mimeCandidates.length === 0 ? "not-recognized"
        : mimeConflict || mimeSignatureConflict ? "mismatch" : "matched";
  const signatureCheck: FormatPreflightCheck = signature.state === "exact" ? "matched"
    : signature.state === "generic-container" ? "generic-container"
      : signature.state === "truncated" ? "truncated"
      : signature.state === "weak-text-hint" || signature.state === "encoding-bom" ? "not-available"
        : "not-found";
  if (status === "extension-only" && signature.state === "not-found") warnings.push("El tipo de texto se selecciona por extensión; la codificación y bytes se validan en el lector de texto.");
  const report = buildReport(value as FormatPreflightInput, extension, normalizedMime, descriptor, signature,
    effectiveCandidates, effectiveLimit, status, extensionCheck, mimeCheck, signatureCheck, warnings);
  return Object.freeze({ status, report });
}

