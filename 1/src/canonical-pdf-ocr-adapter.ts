/**
 * Compone un documento/libro canónico desde las salidas de OCR local por página.
 * No rasteriza, no reconoce imágenes y no vuelve a abrir el PDF. Cada página
 * OCR se valida de nuevo con el contrato de evidencia antes de incorporarse.
 */
import {
  buildLocalOcrPageEvidence,
  MAX_LOCAL_OCR_PDF_BYTES,
  type CanonicalLocalOcrPageEvidence
} from "./local-ocr-evidence.js";
import type { LocalOcrPageInput } from "./local-ocr-evidence.js";
import {
  readTextDocument,
  MAX_TEXT_SOURCE_BYTES,
  MAX_TEXT_SOURCE_UNITS
} from "./text-document-reader.js";
import { segmentTextDocument } from "./structural-segmenter.js";
import {
  buildCanonicalTextDocumentModel,
  type CanonicalTextDocumentModel
} from "./canonical-document-model.js";
import {
  buildCanonicalBookModel,
  type CanonicalBookModel
} from "./canonical-book-model.js";

export const CANONICAL_PDF_OCR_ADAPTER_VERSION = "1.0.0" as const;
export const CANONICAL_PDF_OCR_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_CANONICAL_PDF_OCR_PAGES = 20_000;
export const MAX_CANONICAL_PDF_OCR_TEXT_UNITS = MAX_TEXT_SOURCE_UNITS;
export const MAX_CANONICAL_PDF_OCR_TEXT_BYTES = MAX_TEXT_SOURCE_BYTES;
export const MAX_CANONICAL_PDF_OCR_BLOCKS = 200_000;
export const MAX_CANONICAL_PDF_OCR_LINES = 1_000_000;
export const MAX_CANONICAL_PDF_OCR_TOKENS = 2_000_000;
export const MAX_CANONICAL_PDF_OCR_WARNINGS = 20_000;

export type CanonicalPdfOcrOmissionCode =
  | "not-attempted"
  | "rasterization-failed"
  | "recognition-failed"
  | "omitted-by-budget"
  | "unsupported-page";

export interface CanonicalPdfOcrPageInput {
  readonly pageNumber: number;
  readonly widthPoints: number;
  readonly heightPoints: number;
  readonly rotation: 0 | 90 | 180 | 270;
  readonly outcome:
    | { readonly type: "ocr"; readonly input: LocalOcrPageInput }
    | {
        readonly type: "omitted";
        readonly code: CanonicalPdfOcrOmissionCode;
        readonly reason: string;
      };
}

export interface CanonicalPdfOcrImportInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly bookId: string;
  readonly bookRevision: number;
  readonly title?: string;
  readonly sourcePdf: {
    readonly fileName: string;
    readonly byteLength: number;
    readonly sha256: string;
  };
  /** Debe incluir una entrada explícita por cada página 1..pageCount. */
  readonly pageCount: number;
  readonly pages: readonly CanonicalPdfOcrPageInput[];
}

export interface CanonicalPdfOcrSeparator {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: "\n\n";
  readonly beforePageNumber: number;
}

export interface CanonicalPdfOcrPage {
  readonly pageNumber: number;
  readonly widthPoints: number;
  readonly heightPoints: number;
  readonly rotation: 0 | 90 | 180 | 270;
  readonly status: "complete" | "partial" | "no-text" | "omitted";
  readonly text: string;
  /** Rango absoluto dentro de document.text, inicio inclusivo/fin exclusivo. */
  readonly startUtf16: number;
  readonly endUtf16: number;
  /** Sumar esta base a los offsets locales de evidence.blocks/lines/tokens. */
  readonly textOffsetBaseUtf16: number;
  readonly separatorBefore?: CanonicalPdfOcrSeparator;
  readonly evidence?: CanonicalLocalOcrPageEvidence;
  readonly omission?: {
    readonly code: CanonicalPdfOcrOmissionCode;
    readonly reason: string;
  };
}

export interface CanonicalPdfOcrImportResult {
  readonly schemaVersion: typeof CANONICAL_PDF_OCR_SCHEMA_VERSION;
  readonly adapterVersion: typeof CANONICAL_PDF_OCR_ADAPTER_VERSION;
  readonly status: "complete" | "partial";
  readonly source: {
    readonly fileName: string;
    readonly byteLength: number;
    readonly sha256: string;
    readonly sourceFormat: "pdf";
    readonly textOrigin: "local-ocr-only";
    readonly language: "und";
  };
  readonly book: CanonicalBookModel;
  readonly document: CanonicalTextDocumentModel;
  readonly pages: readonly CanonicalPdfOcrPage[];
  readonly separators: readonly CanonicalPdfOcrSeparator[];
  readonly coverage: {
    readonly expectedPages: number;
    readonly processedPages: number;
    readonly completePages: number;
    readonly partialPages: number;
    readonly noTextPages: number;
    readonly omittedPages: number;
    readonly extractedTextUnitsUtf16: number;
    readonly blockCount: number;
    readonly lineCount: number;
    readonly tokenCount: number;
    readonly reviewRequiredCount: number;
    readonly possibleDigitalDuplicates: number;
  };
  readonly warnings: readonly string[];
}

export type CanonicalPdfOcrImportBuildResult =
  | { readonly status: "complete" | "partial"; readonly result: CanonicalPdfOcrImportResult }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type Obj = Record<string, unknown>;
const isRecord = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const isSha256 = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
const allowedOmissions = new Set<CanonicalPdfOcrOmissionCode>([
  "not-attempted", "rasterization-failed", "recognition-failed",
  "omitted-by-budget", "unsupported-page"
]);

function reject(code: string, message: string): CanonicalPdfOcrImportBuildResult {
  return { status: "rejected", error: { code, message } };
}

function onlyKeys(value: Obj, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function deepFreeze<T>(value: T, seen = new Set<object>()): T {
  if (typeof value !== "object" || value === null || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value as Obj)) deepFreeze(child, seen);
  return Object.freeze(value);
}

function safeTitle(value: unknown): value is string {
  return value === undefined || nonempty(value, 1024);
}

/**
 * Consume resultados OCR locales por página y crea un único documento TXT derivado.
 * Los offsets del documento son UTF-16 sobre ese transcript OCR, nunca sobre bytes
 * PDF, XML ni píxeles. No combina texto OCR con la capa digital del PDF.
 */
export function buildCanonicalPdfOcrImport(input: unknown): CanonicalPdfOcrImportBuildResult {
  if (!isRecord(input) ||
      !nonempty(input.projectId, 256) || !nonempty(input.documentId, 256) ||
      !safeInteger(input.revision) || input.revision < 0 ||
      !nonempty(input.bookId, 256) || !safeInteger(input.bookRevision) || input.bookRevision < 0 ||
      !safeTitle(input.title)) {
    return reject("invalid-pdf-ocr-identity", "Se requieren proyecto, documento, libro y revisiones válidas; el título, si existe, debe ser texto no vacío.");
  }
  const sourcePdf = input.sourcePdf;
  if (!isRecord(sourcePdf) || !onlyKeys(sourcePdf, ["fileName", "byteLength", "sha256"]) ||
      !nonempty(sourcePdf.fileName, 1024) || !safeInteger(sourcePdf.byteLength) ||
      sourcePdf.byteLength < 8 || sourcePdf.byteLength > MAX_LOCAL_OCR_PDF_BYTES ||
      !isSha256(sourcePdf.sha256)) {
    return reject("invalid-pdf-ocr-source", "La identidad del PDF requiere nombre, tamaño admisible y SHA-256 hexadecimal.");
  }
  if (!safeInteger(input.pageCount) || input.pageCount < 1 || input.pageCount > MAX_CANONICAL_PDF_OCR_PAGES ||
      !Array.isArray(input.pages) || input.pages.length !== input.pageCount) {
    return reject("invalid-pdf-ocr-page-coverage", "Debe declararse una entrada ordenada por cada página del PDF dentro del presupuesto.");
  }

  const pages: CanonicalPdfOcrPage[] = [];
  const separators: CanonicalPdfOcrSeparator[] = [];
  const warnings: string[] = [
    "El transcript se construyó exclusivamente con resultados OCR locales; no incorpora ni reemplaza la capa de texto digital del PDF.",
    "Los offsets del documento corresponden al texto UTF-8 derivado; no son offsets de bytes del PDF ni coordenadas raster.",
    "El SHA-256 del PDF se conserva como procedencia declarada; este adaptador no recibe los bytes originales y no vuelve a calcularlo."
  ];
  let textLength = 0;
  let seenTextPage = false;
  let blockCount = 0;
  let lineCount = 0;
  let tokenCount = 0;
  let reviewRequiredCount = 0;
  let possibleDigitalDuplicates = 0;
  let completePages = 0;
  let partialPages = 0;
  let noTextPages = 0;
  let omittedPages = 0;
  const textParts: string[] = [];

  for (let index = 0; index < input.pages.length; index += 1) {
    const raw = input.pages[index];
    if (!isRecord(raw) || !onlyKeys(raw, ["pageNumber", "widthPoints", "heightPoints", "rotation", "outcome"]) ||
        raw.pageNumber !== index + 1 ||
        !finite(raw.widthPoints) || raw.widthPoints <= 0 || raw.widthPoints > 100_000 ||
        !finite(raw.heightPoints) || raw.heightPoints <= 0 || raw.heightPoints > 100_000 ||
        ![0, 90, 180, 270].includes(raw.rotation as number) ||
        !isRecord(raw.outcome)) {
      return reject("invalid-pdf-ocr-page", "Cada página debe ser consecutiva y declarar dimensiones/rotación válidas.");
    }

    const pageGeometry = {
      pageNumber: raw.pageNumber as number,
      widthPoints: raw.widthPoints as number,
      heightPoints: raw.heightPoints as number,
      rotation: raw.rotation as 0 | 90 | 180 | 270
    };
    let pageStatus: CanonicalPdfOcrPage["status"];
    let pageText = "";
    let evidence: CanonicalLocalOcrPageEvidence | undefined;
    let omission: CanonicalPdfOcrPage["omission"];

    if (raw.outcome.type === "ocr") {
      if (!onlyKeys(raw.outcome, ["type", "input"]) || !("input" in raw.outcome)) {
        return reject("invalid-pdf-ocr-page-outcome", "La salida OCR de página contiene propiedades no admitidas.");
      }
      const built = buildLocalOcrPageEvidence(raw.outcome.input);
      if (built.status === "rejected") {
        return reject(
          "pdf-ocr-page-" + pageGeometry.pageNumber + "-" + built.error.code,
          "La evidencia OCR de la página " + pageGeometry.pageNumber + " fue rechazada: " + built.error.message
        );
      }
      evidence = built.page;
      if (evidence.identity.projectId !== input.projectId ||
          evidence.identity.documentId !== input.documentId ||
          evidence.identity.revision !== input.revision) {
        return reject("pdf-ocr-page-identity-mismatch", "La evidencia OCR de cada página debe pertenecer al mismo proyecto, documento y revisión.");
      }
      if (evidence.sourcePdf.fileName !== sourcePdf.fileName ||
          evidence.sourcePdf.byteLength !== sourcePdf.byteLength ||
          evidence.sourcePdf.sha256 !== sourcePdf.sha256) {
        return reject("pdf-ocr-source-identity-mismatch", "Las páginas OCR no corresponden al mismo archivo PDF declarado.");
      }
      if (evidence.page.pageNumber !== pageGeometry.pageNumber ||
          evidence.page.widthPoints !== pageGeometry.widthPoints ||
          evidence.page.heightPoints !== pageGeometry.heightPoints ||
          evidence.page.rotation !== pageGeometry.rotation) {
        return reject("pdf-ocr-page-geometry-mismatch", "La evidencia OCR y la geometría de página del manifiesto no coinciden exactamente.");
      }
      pageText = evidence.text;
      if (evidence.status === "partial") pageStatus = "partial";
      else if (evidence.status === "no-text") pageStatus = "no-text";
      else pageStatus = "complete";

      blockCount += evidence.integrity.blockCount;
      lineCount += evidence.integrity.lineCount;
      tokenCount += evidence.integrity.tokenCount;
      reviewRequiredCount += evidence.integrity.reviewRequiredCount;
      possibleDigitalDuplicates += evidence.integrity.possibleDigitalDuplicates;
      if (pageStatus === "complete") completePages += 1;
      else if (pageStatus === "partial") partialPages += 1;
      else {
        noTextPages += 1;
        warnings.push("Página " + pageGeometry.pageNumber + ": el OCR no reconoció texto; no se infiere que la página esté en blanco.");
      }
      for (const warning of evidence.warnings) {
        warnings.push("Página " + pageGeometry.pageNumber + ": " + warning);
      }
    } else if (raw.outcome.type === "omitted") {
      if (!onlyKeys(raw.outcome, ["type", "code", "reason"]) ||
          !allowedOmissions.has(raw.outcome.code as CanonicalPdfOcrOmissionCode) ||
          !nonempty(raw.outcome.reason, 2_048)) {
        return reject("invalid-pdf-ocr-omission", "Una página omitida requiere código y motivo explícitos.");
      }
      pageStatus = "omitted";
      omission = {
        code: raw.outcome.code as CanonicalPdfOcrOmissionCode,
        reason: raw.outcome.reason
      };
      omittedPages += 1;
      warnings.push("Página " + pageGeometry.pageNumber + " omitida (" + omission.code + "): " + omission.reason);
    } else {
      return reject("invalid-pdf-ocr-page-outcome", "El resultado de cada página debe ser OCR validable u omisión explícita.");
    }

    if (blockCount > MAX_CANONICAL_PDF_OCR_BLOCKS ||
        lineCount > MAX_CANONICAL_PDF_OCR_LINES ||
        tokenCount > MAX_CANONICAL_PDF_OCR_TOKENS ||
        warnings.length > MAX_CANONICAL_PDF_OCR_WARNINGS) {
      return reject("pdf-ocr-aggregate-budget-exceeded", "La composición supera el presupuesto agregado de bloques, líneas, tokens o advertencias.");
    }

    let separatorBefore: CanonicalPdfOcrSeparator | undefined;
    let startUtf16 = textLength;
    let endUtf16 = textLength;
    let textOffsetBaseUtf16 = textLength;
    if (pageText.length > 0) {
      if (seenTextPage) {
        separatorBefore = {
          startUtf16: textLength,
          endUtf16: textLength + 2,
          excerpt: "\n\n",
          beforePageNumber: pageGeometry.pageNumber
        };
        separators.push(separatorBefore);
        textParts.push("\n\n");
        textLength += 2;
      }
      startUtf16 = textLength;
      textOffsetBaseUtf16 = startUtf16;
      textLength += pageText.length;
      endUtf16 = textLength;
      textParts.push(pageText);
      seenTextPage = true;
    }
    if (textLength > MAX_CANONICAL_PDF_OCR_TEXT_UNITS) {
      return reject("pdf-ocr-text-unit-budget-exceeded", "El transcript OCR supera el límite de unidades UTF-16.");
    }
    pages.push(Object.freeze({
      ...pageGeometry,
      status: pageStatus,
      text: pageText,
      startUtf16,
      endUtf16,
      textOffsetBaseUtf16,
      ...(separatorBefore ? { separatorBefore: Object.freeze(separatorBefore) } : {}),
      ...(evidence ? { evidence } : {}),
      ...(omission ? { omission: Object.freeze(omission) } : {})
    }));
  }

  const text = textParts.join("");
  if (text.length !== textLength) {
    return reject("pdf-ocr-text-reconstruction-failed", "Los rangos de página no reconstruyen el transcript OCR.");
  }
  const bytes = new TextEncoder().encode(text);
  if (bytes.byteLength > MAX_CANONICAL_PDF_OCR_TEXT_BYTES) {
    return reject("pdf-ocr-text-byte-budget-exceeded", "El transcript OCR excede el límite UTF-8 del documento canónico.");
  }
  const read = readTextDocument({
    fileName: "local-ocr-derived.txt",
    bytes,
    encoding: "utf-8",
    maxBytes: MAX_CANONICAL_PDF_OCR_TEXT_BYTES,
    maxTextUnits: MAX_CANONICAL_PDF_OCR_TEXT_UNITS
  });
  if (read.status === "rejected") return reject("pdf-ocr-document-" + read.error.code, read.error.message);

  const segmentation = segmentTextDocument({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    document: read.document
  });
  if (segmentation.status === "rejected") {
    return reject("pdf-ocr-segmentation-failed", "No se pudo segmentar el transcript OCR: " + segmentation.issues.map(issue => issue.code).join(", "));
  }
  const builtDocument = buildCanonicalTextDocumentModel({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    document: read.document,
    segmentation
  });
  if (builtDocument.status === "rejected") {
    return reject("pdf-ocr-canonical-document-" + builtDocument.error.code, builtDocument.error.message);
  }

  const status: "complete" | "partial" =
    partialPages > 0 || omittedPages > 0 || builtDocument.model.status === "partial"
      ? "partial" : "complete";
  const document: CanonicalTextDocumentModel =
    status === "partial" && builtDocument.model.status === "complete"
      ? Object.freeze({ ...builtDocument.model, status: "partial" })
      : builtDocument.model;

  const bookBuild = buildCanonicalBookModel({
    projectId: input.projectId,
    bookId: input.bookId,
    revision: input.bookRevision,
    ...(input.title !== undefined ? { title: input.title } : {}),
    documents: [{
      model: document,
      order: 0,
      ...(input.title !== undefined ? { title: input.title } : {})
    }],
    containers: []
  });
  if (bookBuild.status === "rejected") {
    return reject("pdf-ocr-canonical-book-" + bookBuild.error.code, bookBuild.error.message);
  }

  const result: CanonicalPdfOcrImportResult = {
    schemaVersion: CANONICAL_PDF_OCR_SCHEMA_VERSION,
    adapterVersion: CANONICAL_PDF_OCR_ADAPTER_VERSION,
    status,
    source: {
      fileName: sourcePdf.fileName as string,
      byteLength: sourcePdf.byteLength as number,
      sha256: sourcePdf.sha256 as string,
      sourceFormat: "pdf",
      textOrigin: "local-ocr-only",
      language: "und"
    },
    book: bookBuild.model,
    document,
    pages: Object.freeze(pages),
    separators: Object.freeze(separators),
    coverage: Object.freeze({
      expectedPages: input.pageCount as number,
      processedPages: (input.pageCount as number) - omittedPages,
      completePages,
      partialPages,
      noTextPages,
      omittedPages,
      extractedTextUnitsUtf16: text.length,
      blockCount,
      lineCount,
      tokenCount,
      reviewRequiredCount,
      possibleDigitalDuplicates
    }),
    warnings: Object.freeze(warnings)
  };
  return { status, result: deepFreeze(result) };
}
