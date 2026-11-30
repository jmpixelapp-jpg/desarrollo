/**
 * Planificador y orquestador secuencial de rasterización PDF local.
 *
 * No analiza sintaxis PDF ni dibuja el contenido. Consume geometría de página
 * extraída por un lector aprobado y delega el dibujo en un backend local
 * inyectado. Verifica el hash del PDF, la estructura/CRC/dimensiones y los
 * datos DEFLATE/scanlines del PNG, además de presupuestos y entrega secuencial.
 */
import { Sha256 } from "./sha256.js";

export const LOCAL_PDF_RASTERIZATION_SCHEMA_VERSION = "1.0.0" as const;
export const LOCAL_PDF_RASTERIZATION_ADAPTER_VERSION = "1.0.0" as const;
export const MAX_LOCAL_PDF_RASTER_SOURCE_BYTES = 20_000_000;
export const MAX_LOCAL_PDF_RASTER_PAGES = 20_000;
export const MIN_LOCAL_PDF_RASTER_DPI = 36;
export const MAX_LOCAL_PDF_RASTER_DPI = 1_200;
export const MAX_LOCAL_PDF_RASTER_PAGE_PIXELS = 40_000_000;
export const MAX_LOCAL_PDF_RASTER_TOTAL_PIXELS = 2_000_000_000;
export const MAX_LOCAL_PDF_RASTER_PAGE_BYTES = 128 * 1024 * 1024;
export const MAX_LOCAL_PDF_RASTER_TOTAL_BYTES = 2 * 1024 * 1024 * 1024;
export const MAX_LOCAL_PDF_RASTER_PAGE_DIMENSION = 100_000;
export const MAX_LOCAL_PDF_RASTER_WORKING_BYTES = 512 * 1024 * 1024;

export const DEFAULT_LOCAL_PDF_RASTER_DPI = 300;
export const DEFAULT_LOCAL_PDF_RASTER_MAX_PAGE_PIXELS = 16_000_000;
export const DEFAULT_LOCAL_PDF_RASTER_MAX_TOTAL_PIXELS = 200_000_000;
export const DEFAULT_LOCAL_PDF_RASTER_MAX_PAGE_BYTES = 64 * 1024 * 1024;
export const DEFAULT_LOCAL_PDF_RASTER_MAX_TOTAL_BYTES = 512 * 1024 * 1024;
export const DEFAULT_LOCAL_PDF_RASTER_MAX_WORKING_BYTES = 256 * 1024 * 1024;

export type LocalPdfRasterRotation = 0 | 90 | 180 | 270;

export interface LocalPdfCropBox {
  /** Coordenadas PDF de usuario: x mínimo, y mínimo, x máximo, y máximo. */
  readonly xMin: number;
  readonly yMin: number;
  readonly xMax: number;
  readonly yMax: number;
}

export interface LocalPdfRasterPageInput {
  readonly pageNumber: number;
  readonly cropBox: LocalPdfCropBox;
  readonly rotation: LocalPdfRasterRotation;
  /** /UserUnit PDF; 1 unidad equivale a 1/72 de pulgada por defecto. */
  readonly userUnit?: number;
}

export interface LocalPdfRasterBudgets {
  readonly dpi?: number;
  readonly maxPagePixels?: number;
  readonly maxTotalPixels?: number;
  readonly maxPageBytes?: number;
  readonly maxTotalBytes?: number;
  /** Memoria máxima estimada para PDF + PNG + lienzo RGBA de una página. */
  readonly maxWorkingBytes?: number;
}

export interface LocalPdfRasterPagePlan {
  readonly pageNumber: number;
  readonly cropBox: LocalPdfCropBox;
  readonly rotation: LocalPdfRasterRotation;
  readonly userUnit: number;
  readonly dpi: number;
  /** Dimensiones de la página original antes de aplicar /Rotate. */
  readonly widthPoints: number;
  readonly heightPoints: number;
  /** Dimensiones del PNG ya orientado para lectura. */
  readonly widthPixels: number;
  readonly heightPixels: number;
  readonly pixelCount: number;
  readonly estimatedRgbaBytes: number;
  readonly estimatedPeakWorkingBytes: number;
  /** Matriz afín PDF user-space → píxel raster; origen destino arriba a la izquierda. */
  readonly pdfToRaster: readonly [number, number, number, number, number, number];
  readonly rotationApplied: true;
  readonly format: "png";
}

export interface LocalPdfRasterizationSource {
  readonly fileName: string;
  readonly byteLength: number;
  readonly sha256: string;
}

export interface LocalPdfRasterizationPlan {
  readonly schemaVersion: typeof LOCAL_PDF_RASTERIZATION_SCHEMA_VERSION;
  readonly identity: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
  };
  readonly sourcePdf: LocalPdfRasterizationSource;
  readonly rendererFormat: "png";
  readonly budgets: {
    readonly dpi: number;
    readonly maxPagePixels: number;
    readonly maxTotalPixels: number;
    readonly maxPageBytes: number;
    readonly maxTotalBytes: number;
    readonly maxWorkingBytes: number;
  };
  readonly pages: readonly LocalPdfRasterPagePlan[];
  readonly coverage: {
    readonly expectedPages: number;
    readonly plannedPages: number;
    readonly totalPlannedPixels: number;
    readonly peakEstimatedRgbaBytes: number;
    readonly peakEstimatedWorkingBytes: number;
  };
}

export type LocalPdfRasterPlanResult =
  | { readonly status: "complete"; readonly plan: LocalPdfRasterizationPlan }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

export interface LocalPdfRasterRenderSession {
  renderPage(input: {
    readonly page: LocalPdfRasterPagePlan;
    readonly signal?: AbortSignal;
  }): Promise<Uint8Array>;
  close(): void | Promise<void>;
}

export interface LocalPdfRasterRenderBackend {
  readonly id: string;
  readonly version: string;
  /** Declaración del backend. El contrato no puede demostrar aislamiento de red. */
  readonly execution: "local";
  openDocument(input: {
    /** Copia de los bytes PDF; no comparte el buffer mutable que entregó el usuario. */
    readonly pdfBytes: Uint8Array;
    readonly sourcePdf: LocalPdfRasterizationSource;
    readonly budgets: LocalPdfRasterizationPlan["budgets"];
    readonly signal?: AbortSignal;
  }): Promise<LocalPdfRasterRenderSession>;
}

export interface LocalPdfRasterPageArtifact {
  readonly pageNumber: number;
  readonly widthPixels: number;
  readonly heightPixels: number;
  readonly pixelCount: number;
  readonly dpi: number;
  readonly format: "png";
  readonly sha256: string;
  readonly encodedBytes: number;
  readonly rotationApplied: true;
  readonly coordinateSpace: "raster-pixel-top-left";
  readonly pdfToRaster: LocalPdfRasterPagePlan["pdfToRaster"];
}

export interface LocalPdfRasterPageConsumerInput {
  readonly artifact: LocalPdfRasterPageArtifact;
  /** Buffer efímero; debe consumirse localmente antes de que continúe la página siguiente. */
  readonly bytes: Uint8Array;
  readonly sourcePdf: LocalPdfRasterizationSource;
  readonly renderer: {
    readonly id: string;
    readonly version: string;
    readonly execution: "local";
  };
}

export interface LocalPdfRasterizationPageResult {
  readonly pageNumber: number;
  readonly status: "rendered" | "failed" | "cancelled";
  readonly artifact?: LocalPdfRasterPageArtifact;
  readonly error?: {
    readonly code:
      | "rasterization-failed"
      | "invalid-png-output"
      | "invalid-png-image-data"
      | "png-decoder-unavailable"
      | "png-dimensions-mismatch"
      | "rendered-page-budget-exceeded"
      | "raster-page-consumer-failed"
      | "raster-consumer-mutated-png"
      | "renderer-mutated-pdf";
    readonly message: string;
  };
  readonly reason?: string;
}

export interface LocalPdfRasterizationReport {
  readonly schemaVersion: typeof LOCAL_PDF_RASTERIZATION_SCHEMA_VERSION;
  readonly adapterVersion: typeof LOCAL_PDF_RASTERIZATION_ADAPTER_VERSION;
  readonly status: "complete" | "partial" | "cancelled";
  readonly identity: LocalPdfRasterizationPlan["identity"];
  readonly sourcePdf: LocalPdfRasterizationSource;
  readonly renderer: {
    readonly id: string;
    readonly version: string;
    readonly execution: "local";
  };
  readonly pages: readonly LocalPdfRasterizationPageResult[];
  readonly coverage: {
    readonly expectedPages: number;
    readonly renderedPages: number;
    readonly failedPages: number;
    readonly cancelledPages: number;
    readonly totalPixelsRendered: number;
    readonly totalEncodedBytes: number;
    readonly peakPagePixels: number;
    readonly peakEstimatedRgbaBytes: number;
    readonly peakEstimatedWorkingBytes: number;
  };
  readonly warnings: readonly string[];
}

export type LocalPdfRasterizationRunResult =
  | { readonly status: "complete" | "partial" | "cancelled"; readonly result: LocalPdfRasterizationReport }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

export interface LocalPdfRasterizationInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly sourcePdf: LocalPdfRasterizationSource & { readonly bytes: Uint8Array };
  readonly pages: readonly LocalPdfRasterPageInput[];
  readonly budgets?: LocalPdfRasterBudgets;
  readonly renderer: LocalPdfRasterRenderBackend;
  /** Se invoca en secuencia: la próxima página no se renderiza hasta resolver este callback. */
  readonly consumeRasterPage: (input: LocalPdfRasterPageConsumerInput) => void | Promise<void>;
  readonly signal?: AbortSignal;
  readonly onProgress?: (progress: {
    readonly completedPages: number;
    readonly expectedPages: number;
    readonly currentPageNumber: number;
    readonly status: "rendered" | "failed" | "cancelled";
  }) => void | Promise<void>;
}

type Obj = Record<string, unknown>;
const isRecord = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const nonempty = (value: unknown, maximum = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
const isSha256 = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
const isRotation = (value: unknown): value is LocalPdfRasterRotation =>
  value === 0 || value === 90 || value === 180 || value === 270;

function rejected(code: string, message: string): LocalPdfRasterPlanResult {
  return { status: "rejected", error: { code, message } };
}
function runRejected(code: string, message: string): LocalPdfRasterizationRunResult {
  return { status: "rejected", error: { code, message } };
}
function freezeDeep<T>(value: T, seen = new Set<object>()): T {
  if (typeof value !== "object" || value === null || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value as Obj)) freezeDeep(child, seen);
  return Object.freeze(value);
}
function normalizeBudgets(raw: unknown): LocalPdfRasterizationPlan["budgets"] | null {
  if (raw !== undefined && !isRecord(raw)) return null;
  const values = isRecord(raw) ? raw : {};
  const dpi = values.dpi ?? DEFAULT_LOCAL_PDF_RASTER_DPI;
  const maxPagePixels = values.maxPagePixels ?? DEFAULT_LOCAL_PDF_RASTER_MAX_PAGE_PIXELS;
  const maxTotalPixels = values.maxTotalPixels ?? DEFAULT_LOCAL_PDF_RASTER_MAX_TOTAL_PIXELS;
  const maxPageBytes = values.maxPageBytes ?? DEFAULT_LOCAL_PDF_RASTER_MAX_PAGE_BYTES;
  const maxTotalBytes = values.maxTotalBytes ?? DEFAULT_LOCAL_PDF_RASTER_MAX_TOTAL_BYTES;
  const maxWorkingBytes = values.maxWorkingBytes ?? DEFAULT_LOCAL_PDF_RASTER_MAX_WORKING_BYTES;
  if (!safeInteger(dpi) || dpi < MIN_LOCAL_PDF_RASTER_DPI || dpi > MAX_LOCAL_PDF_RASTER_DPI ||
      !safeInteger(maxPagePixels) || maxPagePixels < 1 || maxPagePixels > MAX_LOCAL_PDF_RASTER_PAGE_PIXELS ||
      !safeInteger(maxTotalPixels) || maxTotalPixels < 1 || maxTotalPixels > MAX_LOCAL_PDF_RASTER_TOTAL_PIXELS ||
      !safeInteger(maxPageBytes) || maxPageBytes < 64 || maxPageBytes > MAX_LOCAL_PDF_RASTER_PAGE_BYTES ||
      !safeInteger(maxTotalBytes) || maxTotalBytes < 64 || maxTotalBytes > MAX_LOCAL_PDF_RASTER_TOTAL_BYTES ||
      !safeInteger(maxWorkingBytes) || maxWorkingBytes < 4 || maxWorkingBytes > MAX_LOCAL_PDF_RASTER_WORKING_BYTES) {
    return null;
  }
  return Object.freeze({ dpi, maxPagePixels, maxTotalPixels, maxPageBytes, maxTotalBytes, maxWorkingBytes });
}

function createPagePlan(
  raw: unknown,
  index: number,
  sourceByteLength: number,
  budgets: LocalPdfRasterizationPlan["budgets"]
):
  | { readonly plan: LocalPdfRasterPagePlan }
  | { readonly error: { readonly code: string; readonly message: string } } {
  if (!isRecord(raw) || raw.pageNumber !== index + 1 || !isRecord(raw.cropBox) ||
      !finite(raw.cropBox.xMin) || !finite(raw.cropBox.yMin) ||
      !finite(raw.cropBox.xMax) || !finite(raw.cropBox.yMax) ||
      !isRotation(raw.rotation) ||
      (raw.userUnit !== undefined && (!finite(raw.userUnit) || raw.userUnit <= 0 || raw.userUnit > 75_000))) {
    return { error: { code: "invalid-pdf-raster-page", message: "La página debe tener número consecutivo, CropBox finito y rotación PDF válida." } };
  }
  const box = raw.cropBox;
  const x0 = box.xMin as number;
  const y0 = box.yMin as number;
  const x1 = box.xMax as number;
  const y1 = box.yMax as number;
  const widthUnits = x1 - x0;
  const heightUnits = y1 - y0;
  const userUnit = raw.userUnit === undefined ? 1 : raw.userUnit as number;
  if (widthUnits <= 0 || heightUnits <= 0 || widthUnits > 100_000 || heightUnits > 100_000 ||
      Math.abs(x0) > 10_000_000 || Math.abs(y0) > 10_000_000 ||
      Math.abs(x1) > 10_000_000 || Math.abs(y1) > 10_000_000) {
    return { error: { code: "invalid-pdf-raster-crop-box", message: "El CropBox está vacío, invertido o supera los límites de coordenadas." } };
  }
  const widthPoints = widthUnits * userUnit;
  const heightPoints = heightUnits * userUnit;
  const scale = userUnit * budgets.dpi / 72;
  const swaps = raw.rotation === 90 || raw.rotation === 270;
  const widthPixels = Math.ceil((swaps ? heightUnits : widthUnits) * scale);
  const heightPixels = Math.ceil((swaps ? widthUnits : heightUnits) * scale);
  const pixelCount = widthPixels * heightPixels;
  const estimatedRgbaBytes = pixelCount * 4;
  const estimatedPeakWorkingBytes = sourceByteLength * 2 + budgets.maxPageBytes + estimatedRgbaBytes;
  if (!Number.isSafeInteger(widthPixels) || !Number.isSafeInteger(heightPixels) ||
      widthPixels < 1 || heightPixels < 1 ||
      widthPixels > MAX_LOCAL_PDF_RASTER_PAGE_DIMENSION ||
      heightPixels > MAX_LOCAL_PDF_RASTER_PAGE_DIMENSION ||
      !Number.isSafeInteger(pixelCount) || pixelCount > budgets.maxPagePixels ||
      !Number.isSafeInteger(estimatedRgbaBytes) || estimatedPeakWorkingBytes > budgets.maxWorkingBytes) {
    return { error: { code: "pdf-raster-page-budget-exceeded", message: "La resolución de la página supera el presupuesto de píxeles, dimensiones o memoria PDF+PNG+RGBA." } };
  }
  const s = scale;
  let matrix: readonly [number, number, number, number, number, number];
  switch (raw.rotation) {
    case 0: matrix = [s, 0, 0, -s, -s * x0, s * y1]; break;
    case 90: matrix = [0, s, s, 0, -s * y0, -s * x0]; break;
    case 180: matrix = [-s, 0, 0, s, s * x1, -s * y0]; break;
    default: matrix = [0, -s, -s, 0, s * y1, s * x1]; break;
  }
  if (matrix.some(value => !Number.isFinite(value))) {
    return { error: { code: "invalid-pdf-raster-transform", message: "La matriz PDF→raster no es finita." } };
  }
  return {
    plan: Object.freeze({
      pageNumber: raw.pageNumber as number,
      cropBox: Object.freeze({ xMin: x0, yMin: y0, xMax: x1, yMax: y1 }),
      rotation: raw.rotation,
      userUnit,
      dpi: budgets.dpi,
      widthPoints,
      heightPoints,
      widthPixels,
      heightPixels,
      pixelCount,
      estimatedRgbaBytes,
      estimatedPeakWorkingBytes,
      pdfToRaster: Object.freeze([...matrix]) as unknown as readonly [number, number, number, number, number, number],
      rotationApplied: true,
      format: "png"
    })
  };
}

/** Planifica dimensiones, rotación, transformación y presupuestos antes de abrir el renderizador. */
export function buildLocalPdfRasterizationPlan(input: unknown): LocalPdfRasterPlanResult {
  if (!isRecord(input) || !nonempty(input.projectId, 256) || !nonempty(input.documentId, 256) ||
      !safeInteger(input.revision) || input.revision < 0) {
    return rejected("invalid-pdf-raster-identity", "Se requiere proyecto, documento y revisión válidos.");
  }
  const source = input.sourcePdf;
  if (!isRecord(source) || !nonempty(source.fileName, 1024) ||
      !safeInteger(source.byteLength) || source.byteLength < 8 ||
      source.byteLength > MAX_LOCAL_PDF_RASTER_SOURCE_BYTES || !isSha256(source.sha256)) {
    return rejected("invalid-pdf-raster-source", "La procedencia del PDF requiere nombre, tamaño y SHA-256 válidos.");
  }
  if (!Array.isArray(input.pages) || input.pages.length < 1 ||
      input.pages.length > MAX_LOCAL_PDF_RASTER_PAGES) {
    return rejected("invalid-pdf-raster-pages", "La lista de páginas supera el máximo o está vacía.");
  }
  const budgets = normalizeBudgets(input.budgets);
  if (!budgets) return rejected("invalid-pdf-raster-budgets", "Los presupuestos DPI/píxeles/bytes/memoria son inválidos.");
  const pages: LocalPdfRasterPagePlan[] = [];
  let totalPixels = 0;
  let peakRgba = 0;
  let peakWorking = 0;
  for (let index = 0; index < input.pages.length; index += 1) {
    const built = createPagePlan(input.pages[index], index, source.byteLength as number, budgets);
    if ("error" in built) return rejected(built.error.code, built.error.message);
    totalPixels += built.plan.pixelCount;
    peakRgba = Math.max(peakRgba, built.plan.estimatedRgbaBytes);
    peakWorking = Math.max(peakWorking, built.plan.estimatedPeakWorkingBytes);
    if (!Number.isSafeInteger(totalPixels) || totalPixels > budgets.maxTotalPixels) {
      return rejected("pdf-raster-total-pixel-budget-exceeded", "El total de píxeles de las páginas supera el presupuesto global.");
    }
    pages.push(built.plan);
  }
  const plan: LocalPdfRasterizationPlan = freezeDeep({
    schemaVersion: LOCAL_PDF_RASTERIZATION_SCHEMA_VERSION,
    identity: { projectId: input.projectId, documentId: input.documentId, revision: input.revision },
    sourcePdf: { fileName: source.fileName, byteLength: source.byteLength, sha256: source.sha256 },
    rendererFormat: "png",
    budgets,
    pages,
    coverage: {
      expectedPages: pages.length,
      plannedPages: pages.length,
      totalPlannedPixels: totalPixels,
      peakEstimatedRgbaBytes: peakRgba,
      peakEstimatedWorkingBytes: peakWorking
    }
  });
  return { status: "complete", plan };
}

/** Aplica la matriz afín PDF→raster de una página. */
export function mapPdfPointToRaster(
  page: LocalPdfRasterPagePlan,
  point: { readonly x: number; readonly y: number }
): { readonly x: number; readonly y: number } | null {
  if (!page || !point || !finite(point.x) || !finite(point.y)) return null;
  const [a, b, c, d, e, f] = page.pdfToRaster;
  const x = a * point.x + c * point.y + e;
  const y = b * point.x + d * point.y + f;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return Object.freeze({ x, y });
}

/** Convierte un rectángulo PDF en una caja raster que contiene sus cuatro esquinas. */
export function mapPdfRectToRaster(
  page: LocalPdfRasterPagePlan,
  rect: { readonly xMin: number; readonly yMin: number; readonly xMax: number; readonly yMax: number }
): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null {
  if (!rect || !finite(rect.xMin) || !finite(rect.yMin) ||
      !finite(rect.xMax) || !finite(rect.yMax) || rect.xMax < rect.xMin || rect.yMax < rect.yMin) return null;
  const points = [
    mapPdfPointToRaster(page, { x: rect.xMin, y: rect.yMin }),
    mapPdfPointToRaster(page, { x: rect.xMin, y: rect.yMax }),
    mapPdfPointToRaster(page, { x: rect.xMax, y: rect.yMin }),
    mapPdfPointToRaster(page, { x: rect.xMax, y: rect.yMax })
  ];
  if (points.some(point => point === null)) return null;
  const valid = points as { readonly x: number; readonly y: number }[];
  const xs = valid.map(point => point.x);
  const ys = valid.map(point => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return Object.freeze({ x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y });
}

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10] as const;
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let value = n;
    for (let k = 0; k < 8; k += 1) value = (value & 1) !== 0 ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    table[n] = value >>> 0;
  }
  return table;
})();
function crc32(bytes: Uint8Array, start: number, end: number): number {
  let crc = 0xffffffff;
  for (let index = start; index < end; index += 1) crc = CRC_TABLE[(crc ^ bytes[index]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function uint32be(bytes: Uint8Array, offset: number): number {
  return (((bytes[offset]! << 24) >>> 0) + (bytes[offset + 1]! << 16) +
    (bytes[offset + 2]! << 8) + bytes[offset + 3]!) >>> 0;
}
function chunkType(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(bytes[offset]!, bytes[offset + 1]!, bytes[offset + 2]!, bytes[offset + 3]!);
}
interface InspectedPng {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: number;
  readonly colorType: number;
  readonly interlace: number;
  readonly idatRanges: readonly { readonly start: number; readonly end: number }[];
}
function inspectPng(bytes: unknown): InspectedPng | null {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 45) return null;
  for (let index = 0; index < PNG_SIGNATURE.length; index += 1) if (bytes[index] !== PNG_SIGNATURE[index]) return null;
  let cursor = 8;
  let width = 0;
  let height = 0;
  let colorType = -1;
  let bitDepth = 0;
  let interlace = 0;
  const idatRanges: Array<{ readonly start: number; readonly end: number }> = [];
  let seenHeader = false;
  let seenPalette = false;
  let seenData = false;
  let closedData = false;
  let seenEnd = false;
  while (cursor + 12 <= bytes.length) {
    const length = uint32be(bytes, cursor);
    const typeOffset = cursor + 4;
    const dataOffset = cursor + 8;
    const crcOffset = dataOffset + length;
    const endOffset = crcOffset + 4;
    if (!Number.isSafeInteger(endOffset) || endOffset > bytes.length) return null;
    const type = chunkType(bytes, typeOffset);
    if (!/^[A-Za-z]{4}$/u.test(type) || type.charCodeAt(2) >= 97) return null;
    if (crc32(bytes, typeOffset, crcOffset) !== uint32be(bytes, crcOffset)) return null;
    if (!seenHeader && type !== "IHDR") return null;
    if (type === "IHDR") {
      if (seenHeader || length !== 13 || cursor !== 8) return null;
      width = uint32be(bytes, dataOffset);
      height = uint32be(bytes, dataOffset + 4);
      bitDepth = bytes[dataOffset + 8]!;
      colorType = bytes[dataOffset + 9]!;
      const validDepth =
        (colorType === 0 && [1, 2, 4, 8, 16].includes(bitDepth)) ||
        (colorType === 2 && [8, 16].includes(bitDepth)) ||
        (colorType === 3 && [1, 2, 4, 8].includes(bitDepth)) ||
        (colorType === 4 && [8, 16].includes(bitDepth)) ||
        (colorType === 6 && [8, 16].includes(bitDepth));
      interlace = bytes[dataOffset + 12]!;
      if (width < 1 || height < 1 || !safeInteger(width) || !safeInteger(height) ||
          !validDepth || bytes[dataOffset + 10] !== 0 || bytes[dataOffset + 11] !== 0 ||
          (interlace !== 0 && interlace !== 1)) return null;
      seenHeader = true;
    } else if (type === "PLTE") {
      if (!seenHeader || seenData || seenPalette || length === 0 || length > 768 || length % 3 !== 0 ||
          colorType === 0 || colorType === 4 ||
          (colorType === 3 && length / 3 > 2 ** bitDepth)) return null;
      seenPalette = true;
    } else if (type === "IDAT") {
      if (!seenHeader || closedData || (colorType === 3 && !seenPalette)) return null;
      seenData = true;
      idatRanges.push({ start: dataOffset, end: crcOffset });
    } else if (type === "IEND") {
      if (!seenData || length !== 0 || endOffset !== bytes.length) return null;
      seenEnd = true;
      cursor = endOffset;
      break;
    } else {
      if (seenData) closedData = true;
      const critical = type.charCodeAt(0) >= 65 && type.charCodeAt(0) <= 90;
      if (critical) return null;
      if (type === "acTL" || type === "fcTL" || type === "fdAT") return null;
    }
    cursor = endOffset;
  }
  if (!seenHeader || !seenData || !seenEnd || cursor !== bytes.length) return null;
  return Object.freeze({
    width,
    height,
    bitDepth,
    colorType,
    interlace,
    idatRanges: Object.freeze(idatRanges.map(range => Object.freeze({ ...range })))
  });
}

interface PngScanlinePass {
  readonly rowBytes: number;
  readonly rowCount: number;
}
type PngImageDataValidation = "valid" | "invalid" | "unavailable" | "cancelled";

function getPngScanlineLayout(png: InspectedPng): {
  readonly passes: readonly PngScanlinePass[];
  readonly expectedBytes: number;
} | null {
  const channelsByColorType: Readonly<Record<number, number>> = {
    0: 1, 2: 3, 3: 1, 4: 2, 6: 4
  };
  const channels = channelsByColorType[png.colorType];
  if (channels === undefined) return null;
  const specifications: ReadonlyArray<readonly [number, number, number, number]> = png.interlace === 0
    ? [[0, 0, 1, 1]]
    : [
        [0, 0, 8, 8],
        [4, 0, 8, 8],
        [0, 4, 4, 8],
        [2, 0, 4, 4],
        [0, 2, 2, 4],
        [1, 0, 2, 2],
        [0, 1, 1, 2]
      ];
  const passes: PngScanlinePass[] = [];
  let expectedBytes = 0;
  for (const [startX, startY, stepX, stepY] of specifications) {
    const passWidth = png.width > startX ? Math.ceil((png.width - startX) / stepX) : 0;
    const passHeight = png.height > startY ? Math.ceil((png.height - startY) / stepY) : 0;
    if (passWidth === 0 || passHeight === 0) continue;
    const rowBytes = Math.ceil(passWidth * channels * png.bitDepth / 8) + 1;
    const passBytes = rowBytes * passHeight;
    if (!Number.isSafeInteger(rowBytes) || !Number.isSafeInteger(passBytes) ||
        !Number.isSafeInteger(expectedBytes + passBytes)) return null;
    passes.push(Object.freeze({ rowBytes, rowCount: passHeight }));
    expectedBytes += passBytes;
  }
  if (passes.length === 0 || expectedBytes === 0) return null;
  return Object.freeze({ passes: Object.freeze(passes), expectedBytes });
}

/**
 * Descomprime IDAT como un único flujo zlib y valida longitud/filtros de todas
 * las scanlines. No reconstruye ni conserva un bitmap de píxeles.
 */
async function validatePngImageData(
  bytes: Uint8Array,
  png: InspectedPng,
  signal?: AbortSignal
): Promise<PngImageDataValidation> {
  if (typeof ReadableStream === "undefined" || typeof DecompressionStream === "undefined") {
    return "unavailable";
  }
  const layout = getPngScanlineLayout(png);
  if (!layout) return "invalid";
  let rangeIndex = 0;
  const compressed = new ReadableStream<Uint8Array>({
    pull(controller) {
      while (rangeIndex < png.idatRanges.length) {
        const range = png.idatRanges[rangeIndex++]!;
        if (range.end > range.start) {
          controller.enqueue(bytes.subarray(range.start, range.end));
          return;
        }
      }
      controller.close();
    }
  });

  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const decompressor = new DecompressionStream("deflate");
    // BufferSource acepta Uint8Array; esta conversión solo resuelve la diferencia
    // de genéricos ArrayBuffer/ArrayBufferLike entre las definiciones DOM.
    const transform = decompressor as unknown as ReadableWritablePair<Uint8Array, Uint8Array>;
    reader = compressed.pipeThrough(transform).getReader();
    let decodedBytes = 0;
    let passIndex = 0;
    let rowsRemaining = layout.passes[0]!.rowCount;
    let rowBytes = layout.passes[0]!.rowBytes;
    let rowOffset = 0;
    const advanceRow = (): void => {
      rowOffset = 0;
      rowsRemaining -= 1;
      if (rowsRemaining === 0) {
        passIndex += 1;
        const nextPass = layout.passes[passIndex];
        if (nextPass) {
          rowsRemaining = nextPass.rowCount;
          rowBytes = nextPass.rowBytes;
        }
      }
    };

    while (true) {
      if (signal && isAborted(signal)) {
        await reader.cancel();
        return "cancelled";
      }
      const result = await reader.read();
      if (result.done) break;
      const chunk = result.value;
      if (!(chunk instanceof Uint8Array) ||
          chunk.byteLength > layout.expectedBytes - decodedBytes) {
        await reader.cancel();
        return "invalid";
      }
      let offset = 0;
      while (offset < chunk.byteLength) {
        if (passIndex >= layout.passes.length) {
          await reader.cancel();
          return "invalid";
        }
        if (rowOffset === 0 && chunk[offset]! > 4) {
          await reader.cancel();
          return "invalid";
        }
        const count = Math.min(rowBytes - rowOffset, chunk.byteLength - offset);
        if (count < 1) {
          await reader.cancel();
          return "invalid";
        }
        rowOffset += count;
        offset += count;
        decodedBytes += count;
        if (rowOffset === rowBytes) advanceRow();
      }
    }
    if (signal && isAborted(signal)) return "cancelled";
    return decodedBytes === layout.expectedBytes && passIndex === layout.passes.length && rowOffset === 0
      ? "valid"
      : "invalid";
  } catch {
    return signal && isAborted(signal) ? "cancelled" : "invalid";
  } finally {
    if (reader) reader.releaseLock();
  }
}

function hash(bytes: Uint8Array): string {
  return new Sha256().update(bytes).digestHex();
}
function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message.slice(0, 1_000);
  if (typeof error === "string" && error.trim()) return error.slice(0, 1_000);
  return "El backend local no pudo completar la operación.";
}
function isAborted(signal: AbortSignal | undefined): boolean {
  return signal?.aborted === true;
}

/**
 * Ejecuta el renderizador una página cada vez. No guarda los PNG en el informe:
 * consume el buffer y solo conserva hashes, dimensiones y evidencia geométrica.
 */
export async function rasterizePdfPagesLocally(input: unknown): Promise<LocalPdfRasterizationRunResult> {
  if (!isRecord(input) || !nonempty(input.projectId, 256) || !nonempty(input.documentId, 256) ||
      !safeInteger(input.revision) || input.revision < 0) {
    return runRejected("invalid-pdf-raster-identity", "Se requiere proyecto, documento y revisión válidos.");
  }
  const source = input.sourcePdf;
  if (!isRecord(source) || !(source.bytes instanceof Uint8Array) ||
      !nonempty(source.fileName, 1024) || !safeInteger(source.byteLength) ||
      source.byteLength !== source.bytes.byteLength || source.byteLength < 8 ||
      source.byteLength > MAX_LOCAL_PDF_RASTER_SOURCE_BYTES || !isSha256(source.sha256) ||
      String.fromCharCode(...source.bytes.subarray(0, 5)) !== "%PDF-") {
    return runRejected("invalid-pdf-raster-source-bytes", "Se requiere PDF Uint8Array con firma %PDF-, longitud y SHA-256 declarados válidos.");
  }
  const actualPdfHash = hash(source.bytes);
  if (actualPdfHash !== source.sha256) {
    return runRejected("pdf-raster-source-hash-mismatch", "El SHA-256 real del PDF no coincide con el valor declarado.");
  }
  if (!isRecord(input.renderer) || !nonempty(input.renderer.id, 128) ||
      !nonempty(input.renderer.version, 64) || input.renderer.execution !== "local" ||
      typeof input.renderer.openDocument !== "function") {
    return runRejected("invalid-local-pdf-raster-renderer", "El renderizador debe declarar identidad/versión local e implementar openDocument().");
  }
  if (typeof input.consumeRasterPage !== "function") {
    return runRejected("missing-raster-page-consumer", "Se requiere un consumidor local para procesar y liberar cada PNG sin acumular páginas.");
  }
  const rawSignal = input.signal;
  if (rawSignal !== undefined &&
      (typeof rawSignal !== "object" || rawSignal === null ||
        typeof (rawSignal as { readonly aborted?: unknown }).aborted !== "boolean")) {
    return runRejected("invalid-raster-abort-signal", "La señal de cancelación no cumple AbortSignal.");
  }

  const planning = buildLocalPdfRasterizationPlan({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    sourcePdf: { fileName: source.fileName, byteLength: source.byteLength, sha256: source.sha256 },
    pages: input.pages,
    budgets: input.budgets
  });
  if (planning.status === "rejected") return runRejected(planning.error.code, planning.error.message);
  const plan = planning.plan;
  const renderer = input.renderer as unknown as LocalPdfRasterRenderBackend;
  const signal = rawSignal as AbortSignal | undefined;
  const renderIdentity = Object.freeze({ id: renderer.id, version: renderer.version, execution: "local" as const });
  const sourceIdentity = Object.freeze({ fileName: source.fileName as string, byteLength: source.byteLength as number, sha256: source.sha256 as string });
  const pageResults: LocalPdfRasterizationPageResult[] = [];
  const warnings: string[] = [];
  let session: LocalPdfRasterRenderSession | undefined;
  let rendererPdfCopy: Uint8Array | undefined;
  let totalPixelsRendered = 0;
  let totalEncodedBytes = 0;
  let peakPagePixels = 0;
  let peakRgbaBytes = 0;
  let peakWorkingBytes = 0;
  let renderedPages = 0;
  let failedPages = 0;
  let cancelledPages = 0;
  let cancelled = false;
  let progressDisabled = false;

  const progress = async (
    completedPages: number,
    currentPageNumber: number,
    status: "rendered" | "failed" | "cancelled"
  ): Promise<void> => {
    if (progressDisabled || typeof input.onProgress !== "function") return;
    try {
      await input.onProgress({ completedPages, expectedPages: plan.pages.length, currentPageNumber, status });
    } catch (error) {
      progressDisabled = true;
      warnings.push("Se desactivó onProgress después de un error del callback: " + errorMessage(error));
    }
  };

  try {
    if (!isAborted(signal)) {
      rendererPdfCopy = (source.bytes as Uint8Array).slice();
      const openedSession = await renderer.openDocument({
        pdfBytes: rendererPdfCopy,
        sourcePdf: sourceIdentity,
        budgets: plan.budgets,
        ...(signal ? { signal } : {})
      });
      if (!openedSession || typeof openedSession.renderPage !== "function" || typeof openedSession.close !== "function") {
        return runRejected("invalid-pdf-raster-session", "El backend no devolvió una sesión con renderPage() y close().");
      }
      session = openedSession;
      if (hash(rendererPdfCopy) !== sourceIdentity.sha256) {
        return runRejected("renderer-mutated-pdf", "El backend modificó la copia del PDF durante la apertura.");
      }
    }

    for (let index = 0; index < plan.pages.length; index += 1) {
      const page = plan.pages[index]!;
      if (isAborted(signal) || !session) {
        cancelled = true;
        const reason = session ? "Cancelación solicitada antes de iniciar la página." : "Cancelación solicitada antes de abrir el PDF.";
        cancelledPages += 1;
        pageResults.push({ pageNumber: page.pageNumber, status: "cancelled", reason });
        await progress(index + 1, page.pageNumber, "cancelled");
        for (let remaining = index + 1; remaining < plan.pages.length; remaining += 1) {
          cancelledPages += 1;
          pageResults.push({
            pageNumber: plan.pages[remaining]!.pageNumber,
            status: "cancelled",
            reason: "No se inició por cancelación previa."
          });
        }
        break;
      }

      let pngBytes: Uint8Array;
      try {
        pngBytes = await session.renderPage({ page, ...(signal ? { signal } : {}) });
        if (rendererPdfCopy && hash(rendererPdfCopy) !== sourceIdentity.sha256) {
          failedPages += 1;
          pageResults.push({ pageNumber: page.pageNumber, status: "failed",
            error: { code: "renderer-mutated-pdf", message: "La sesión modificó la copia del PDF después de abrirla." } });
          warnings.push("Página " + page.pageNumber + ": el renderizador alteró los bytes de origen.");
          for (let remaining = index + 1; remaining < plan.pages.length; remaining += 1) {
            failedPages += 1;
            pageResults.push({ pageNumber: plan.pages[remaining]!.pageNumber, status: "failed",
              error: { code: "renderer-mutated-pdf", message: "Se detuvo el render por mutación de la fuente." } });
          }
          break;
        }
      } catch (error) {
        failedPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "failed",
          error: { code: "rasterization-failed", message: errorMessage(error) }
        });
        warnings.push("Página " + page.pageNumber + ": falló la rasterización local.");
        await progress(index + 1, page.pageNumber, "failed");
        continue;
      }

      if (isAborted(signal)) {
        cancelled = true;
        cancelledPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "cancelled",
          reason: "La cancelación se recibió durante la rasterización."
        });
        await progress(index + 1, page.pageNumber, "cancelled");
        for (let remaining = index + 1; remaining < plan.pages.length; remaining += 1) {
          cancelledPages += 1;
          pageResults.push({
            pageNumber: plan.pages[remaining]!.pageNumber,
            status: "cancelled",
            reason: "No se inició por cancelación previa."
          });
        }
        break;
      }

      const png = inspectPng(pngBytes);
      if (!png) {
        failedPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "failed",
          error: { code: "invalid-png-output", message: "El resultado no es un PNG estructuralmente válido o contiene CRC/chunks inválidos." }
        });
        warnings.push("Página " + page.pageNumber + ": el backend entregó una salida PNG no válida.");
        await progress(index + 1, page.pageNumber, "failed");
        continue;
      }
      if (png.width !== page.widthPixels || png.height !== page.heightPixels) {
        failedPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "failed",
          error: { code: "png-dimensions-mismatch", message: "Las dimensiones PNG no coinciden con el plan de renderizado." }
        });
        warnings.push("Página " + page.pageNumber + ": dimensiones reales distintas a las planificadas.");
        await progress(index + 1, page.pageNumber, "failed");
        continue;
      }
      const pageWorkingBytes = sourceIdentity.byteLength + page.estimatedRgbaBytes + pngBytes.byteLength;
      if (pngBytes.byteLength > plan.budgets.maxPageBytes ||
          totalEncodedBytes + pngBytes.byteLength > plan.budgets.maxTotalBytes ||
          pageWorkingBytes > plan.budgets.maxWorkingBytes) {
        failedPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "failed",
          error: { code: "rendered-page-budget-exceeded", message: "El PNG excede los presupuestos de bytes o memoria de página." }
        });
        warnings.push("Página " + page.pageNumber + ": salida PNG rechazada por presupuesto.");
        await progress(index + 1, page.pageNumber, "failed");
        continue;
      }

      const imageDataStatus = await validatePngImageData(pngBytes, png, signal);
      if (imageDataStatus === "cancelled") {
        cancelled = true;
        cancelledPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "cancelled",
          reason: "La cancelación se recibió durante la verificación local del flujo PNG."
        });
        await progress(index + 1, page.pageNumber, "cancelled");
        for (let remaining = index + 1; remaining < plan.pages.length; remaining += 1) {
          cancelledPages += 1;
          pageResults.push({
            pageNumber: plan.pages[remaining]!.pageNumber,
            status: "cancelled",
            reason: "No se inició por cancelación previa."
          });
        }
        break;
      }
      if (imageDataStatus !== "valid") {
        failedPages += 1;
        const decoderUnavailable = imageDataStatus === "unavailable";
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "failed",
          error: decoderUnavailable
            ? { code: "png-decoder-unavailable", message: "El runtime no ofrece DecompressionStream/ReadableStream para verificar IDAT." }
            : { code: "invalid-png-image-data", message: "El flujo zlib/DEFLATE, la longitud de scanlines o un filtro PNG no son válidos." }
        });
        warnings.push(decoderUnavailable
          ? "Página " + page.pageNumber + ": runtime sin decodificador local de PNG."
          : "Página " + page.pageNumber + ": IDAT no supera la validación de scanlines.");
        await progress(index + 1, page.pageNumber, "failed");
        continue;
      }

      const pngHash = hash(pngBytes);
      const artifact: LocalPdfRasterPageArtifact = Object.freeze({
        pageNumber: page.pageNumber,
        widthPixels: png.width,
        heightPixels: png.height,
        pixelCount: png.width * png.height,
        dpi: page.dpi,
        format: "png",
        sha256: pngHash,
        encodedBytes: pngBytes.byteLength,
        rotationApplied: true,
        coordinateSpace: "raster-pixel-top-left",
        pdfToRaster: page.pdfToRaster
      });

      try {
        await input.consumeRasterPage({
          artifact,
          bytes: pngBytes,
          sourcePdf: sourceIdentity,
          renderer: renderIdentity
        });
      } catch (error) {
        failedPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "failed",
          artifact,
          error: { code: "raster-page-consumer-failed", message: errorMessage(error) }
        });
        warnings.push("Página " + page.pageNumber + ": el consumidor local no confirmó la recepción del PNG.");
        await progress(index + 1, page.pageNumber, "failed");
        continue;
      }
      if (hash(pngBytes) !== pngHash) {
        failedPages += 1;
        pageResults.push({
          pageNumber: page.pageNumber,
          status: "failed",
          artifact,
          error: { code: "raster-consumer-mutated-png", message: "El consumidor modificó el PNG durante la entrega." }
        });
        warnings.push("Página " + page.pageNumber + ": el consumidor modificó el buffer PNG entregado.");
        await progress(index + 1, page.pageNumber, "failed");
        continue;
      }

      renderedPages += 1;
      totalPixelsRendered += artifact.pixelCount;
      totalEncodedBytes += artifact.encodedBytes;
      peakPagePixels = Math.max(peakPagePixels, artifact.pixelCount);
      peakRgbaBytes = Math.max(peakRgbaBytes, page.estimatedRgbaBytes);
      peakWorkingBytes = Math.max(peakWorkingBytes, pageWorkingBytes);
      pageResults.push({ pageNumber: page.pageNumber, status: "rendered", artifact });
      await progress(index + 1, page.pageNumber, "rendered");

      // El callback debe haber liberado su buffer o transferido el archivo al
      // almacenamiento local. Esta función no acumula referencias de página.
    }
  } catch (error) {
    failedPages += 1;
    const nextPage = plan.pages[pageResults.length];
    if (nextPage) {
      pageResults.push({
        pageNumber: nextPage.pageNumber,
        status: "failed",
        error: { code: "rasterization-failed", message: errorMessage(error) }
      });
      warnings.push("No se pudo abrir la sesión de rasterización local.");
      for (let remaining = pageResults.length; remaining < plan.pages.length; remaining += 1) {
        failedPages += 1;
        pageResults.push({
          pageNumber: plan.pages[remaining]!.pageNumber,
          status: "failed",
          error: { code: "rasterization-failed", message: "La sesión local no estuvo disponible." }
        });
      }
    }
  } finally {
    if (session) {
      try {
        await session.close();
      } catch (error) {
        warnings.push("El backend local no pudo liberar la sesión correctamente: " + errorMessage(error));
      }
    }
  }

  const status: LocalPdfRasterizationReport["status"] =
    cancelled ? "cancelled" : failedPages > 0 || renderedPages !== plan.pages.length ? "partial" : "complete";
  const report: LocalPdfRasterizationReport = freezeDeep({
    schemaVersion: LOCAL_PDF_RASTERIZATION_SCHEMA_VERSION,
    adapterVersion: LOCAL_PDF_RASTERIZATION_ADAPTER_VERSION,
    status,
    identity: plan.identity,
    sourcePdf: sourceIdentity,
    renderer: renderIdentity,
    pages: pageResults,
    coverage: {
      expectedPages: plan.pages.length,
      renderedPages,
      failedPages,
      cancelledPages,
      totalPixelsRendered,
      totalEncodedBytes,
      peakPagePixels,
      peakEstimatedRgbaBytes: peakRgbaBytes,
      peakEstimatedWorkingBytes: peakWorkingBytes
    },
    warnings
  });
  return { status, result: report };
}
