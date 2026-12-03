import { foldUnicodeCase } from "./unicode-case-fold.js";
/**
 * Normaliza y valida la salida de un motor OCR ejecutado localmente.
 * Este módulo NO rasteriza PDF ni reconoce imágenes: recibe el resultado del
 * backend local y conserva su evidencia sin convertir puntuaciones brutas en
 * probabilidades ni mezclar OCR con el texto digital original.
 */
export const LOCAL_OCR_EVIDENCE_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_LOCAL_OCR_PDF_BYTES = 20_000_000;
export const MAX_LOCAL_OCR_PAGE_PIXELS = 40_000_000;
export const MAX_LOCAL_OCR_TEXT_UNITS = 5_000_000;
export const MAX_LOCAL_OCR_BLOCKS = 20_000;
export const MAX_LOCAL_OCR_LINES = 250_000;
export const MAX_LOCAL_OCR_TOKENS = 1_000_000;
export const MAX_LOCAL_OCR_WARNINGS = 10_000;
export const MAX_LOCAL_OCR_LANGUAGE_TAG_LENGTH = 64;

export type LocalOcrWritingDirection = "ltr" | "rtl" | "mixed" | "unknown";

export type LocalOcrBlockRole =
  | "paragraph" | "heading" | "table" | "caption" | "header" | "footer"
  | "footnote" | "marginalia" | "figure-text" | "unknown";

export interface LocalOcrBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LocalOcrScore {
  /** Puntuación nativa del backend. No se interpreta como probabilidad. */
  readonly value: number;
  readonly minimum: number;
  readonly maximum: number;
  readonly metric: string;
}

export interface LocalOcrCalibrationProfile {
  readonly id: string;
  readonly version: string;
  readonly corpusId: string;
  readonly languageTag: string;
  readonly sampleCount: number;
  readonly method: string;
  readonly metric: "brier" | "expected-calibration-error";
  readonly metricValue: number;
}

export interface LocalOcrCalibratedConfidence {
  readonly value: number;
  readonly profileId: string;
}

export interface LocalOcrTokenInput {
  readonly id: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly box: LocalOcrBox;
  readonly score?: LocalOcrScore;
  readonly calibratedConfidence?: LocalOcrCalibratedConfidence;
  readonly needsReview?: boolean;
}

export interface LocalOcrLineInput {
  readonly id: string;
  readonly order: number;
  readonly text: string;
  readonly box: LocalOcrBox;
  readonly tokens: readonly LocalOcrTokenInput[];
  readonly score?: LocalOcrScore;
  readonly calibratedConfidence?: LocalOcrCalibratedConfidence;
  readonly needsReview?: boolean;
}

export interface LocalOcrBlockInput {
  readonly id: string;
  readonly order: number;
  readonly role: LocalOcrBlockRole;
  readonly box: LocalOcrBox;
  readonly languageTag?: string;
  /** Escritura ISO 15924 detectada por el backend (p. ej. Latn, Arab, Hans, Hant). */
  readonly scriptTag?: string;
  readonly writingDirection?: LocalOcrWritingDirection;
  readonly lines: readonly LocalOcrLineInput[];
  readonly needsReview?: boolean;
}

export interface LocalOcrEngineDescriptor {
  readonly id: string;
  readonly version: string;
  /** Declaración del backend; el contrato no puede demostrar por sí mismo su aislamiento de red. */
  readonly execution: "local";
  readonly modelId: string;
  readonly modelVersion: string;
  readonly modelSha256: string;
  readonly requestedLanguageTags: readonly string[];
}

export interface LocalOcrPageInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly sourcePdf: {
    readonly fileName: string;
    readonly byteLength: number;
    readonly sha256: string;
  };
  readonly page: {
    readonly pageNumber: number;
    readonly widthPoints: number;
    readonly heightPoints: number;
    readonly rotation: 0 | 90 | 180 | 270;
  };
  readonly raster: {
    readonly format: "png" | "jpeg" | "webp" | "tiff";
    readonly widthPixels: number;
    readonly heightPixels: number;
    readonly dpi: number;
    readonly sha256: string;
    /** true cuando el raster ya aplica la rotación de la página a la orientación de lectura. */
    readonly rotationApplied: boolean;
  };
  readonly engine: LocalOcrEngineDescriptor;
  readonly calibrationProfiles?: readonly LocalOcrCalibrationProfile[];
  readonly blocks: readonly LocalOcrBlockInput[];
  /** Texto extraído digitalmente de la MISMA página. Se utiliza solo para marcar coincidencias exactas. */
  readonly digitalPageText?: string;
  readonly omittedRegions?: number;
  readonly warnings?: readonly string[];
};

export interface CanonicalLocalOcrToken {
  readonly id: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly excerpt: string;
  readonly box: LocalOcrBox;
  readonly rawScore?: LocalOcrScore;
  readonly calibratedConfidence?: {
    readonly value: number;
    readonly profile: LocalOcrCalibrationProfile;
  };
  readonly needsReview: boolean;
}

export interface CanonicalLocalOcrLine {
  readonly id: string;
  readonly order: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly excerpt: string;
  readonly box: LocalOcrBox;
  readonly tokens: readonly CanonicalLocalOcrToken[];
  readonly rawScore?: LocalOcrScore;
  readonly calibratedConfidence?: {
    readonly value: number;
    readonly profile: LocalOcrCalibrationProfile;
  };
  readonly needsReview: boolean;
  readonly digitalTextMatch: "exact-line-match" | "no-exact-line-match" | "not-compared";
}

export interface CanonicalLocalOcrBlock {
  readonly id: string;
  readonly order: number;
  readonly role: LocalOcrBlockRole;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly excerpt: string;
  readonly box: LocalOcrBox;
  readonly languageTag?: string;
  readonly scriptTag?: string;
  readonly writingDirection?: LocalOcrWritingDirection;
  readonly lines: readonly CanonicalLocalOcrLine[];
  readonly needsReview: boolean;
}

export interface CanonicalLocalOcrPageEvidence {
  readonly schemaVersion: typeof LOCAL_OCR_EVIDENCE_SCHEMA_VERSION;
  readonly status: "complete" | "partial" | "no-text";
  readonly identity: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
  };
  readonly sourcePdf: {
    readonly fileName: string;
    readonly byteLength: number;
    readonly sha256: string;
  };
  readonly page: {
    readonly pageNumber: number;
    readonly widthPoints: number;
    readonly heightPoints: number;
    readonly rotation: 0 | 90 | 180 | 270;
  };
  readonly raster: {
    readonly format: "png" | "jpeg" | "webp" | "tiff";
    readonly widthPixels: number;
    readonly heightPixels: number;
    readonly dpi: number;
    readonly sha256: string;
    readonly rotationApplied: boolean;
    readonly coordinateSpace: "raster-pixel-top-left";
  };
  readonly engine: LocalOcrEngineDescriptor;
  readonly calibrationProfiles: readonly LocalOcrCalibrationProfile[];
  readonly text: string;
  readonly textLengthUtf16: number;
  readonly blocks: readonly CanonicalLocalOcrBlock[];
  readonly omittedRegions: number;
  readonly warnings: readonly string[];
  readonly integrity: {
    readonly blockCount: number;
    readonly lineCount: number;
    readonly tokenCount: number;
    readonly reviewRequiredCount: number;
    readonly possibleDigitalDuplicates: number;
  };
}

export type LocalOcrEvidenceBuildResult =
  | { readonly status: "complete" | "partial" | "no-text"; readonly page: CanonicalLocalOcrPageEvidence }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type UnknownRecord = Record<string, unknown>;
const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const isSha256 = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
const validLanguageTag = (value: unknown): value is string =>
  typeof value === "string" && value.length <= MAX_LOCAL_OCR_LANGUAGE_TAG_LENGTH &&
  /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u.test(value);
const validScriptTag = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Z][a-z]{3}$/u.test(value);

function rejected(code: string, message: string): LocalOcrEvidenceBuildResult {
  return { status: "rejected", error: { code, message } };
}

function hasUnpairedSurrogate(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const unit = text.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return true;
  }
  return false;
}

function splitsSurrogate(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function validBox(value: unknown, rasterWidth: number, rasterHeight: number): value is LocalOcrBox {
  if (!isRecord(value)) return false;
  const { x, y, width, height } = value;
  return isFiniteNumber(x) && isFiniteNumber(y) && isFiniteNumber(width) && isFiniteNumber(height) &&
    x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= rasterWidth && y + height <= rasterHeight;
}

function containsBox(parent: LocalOcrBox, child: LocalOcrBox): boolean {
  const epsilon = 0.01;
  return child.x + epsilon >= parent.x && child.y + epsilon >= parent.y &&
    child.x + child.width <= parent.x + parent.width + epsilon &&
    child.y + child.height <= parent.y + parent.height + epsilon;
}

function validScore(value: unknown): value is LocalOcrScore {
  if (!isRecord(value)) return false;
  return isFiniteNumber(value.value) && isFiniteNumber(value.minimum) && isFiniteNumber(value.maximum) &&
    value.minimum < value.maximum && value.value >= value.minimum && value.value <= value.maximum &&
    nonempty(value.metric, 128);
}

function validCalibration(value: unknown): value is LocalOcrCalibrationProfile {
  if (!isRecord(value)) return false;
  return nonempty(value.id, 128) && nonempty(value.version, 64) && nonempty(value.corpusId, 256) &&
    validLanguageTag(value.languageTag) && isSafeInteger(value.sampleCount) && value.sampleCount > 0 &&
    nonempty(value.method, 128) &&
    (value.metric === "brier" || value.metric === "expected-calibration-error") &&
    isFiniteNumber(value.metricValue) && value.metricValue >= 0 && value.metricValue <= 1;
}

function validEngine(value: unknown): value is LocalOcrEngineDescriptor {
  if (!isRecord(value) || value.execution !== "local" || !nonempty(value.id, 128) ||
      !nonempty(value.version, 64) || !nonempty(value.modelId, 128) ||
      !nonempty(value.modelVersion, 64) || !isSha256(value.modelSha256) ||
      !Array.isArray(value.requestedLanguageTags) || value.requestedLanguageTags.length > 64) return false;
  return value.requestedLanguageTags.every(validLanguageTag);
}

function stableId(parts: readonly (string | number)[]): string {
  return parts.map(part => {
    const value = String(part);
    return `${value.length}:${value}`;
  }).join("/");
}

function normalizedLines(text: string): Set<string> {
  return new Set(text.split(/\r\n|\r|\n/u)
    .map(line => foldUnicodeCase(line.replace(/\s+/gu, " ").trim()))
    .filter(Boolean));
}

function freezeDeep<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) freezeDeep(child);
  }
  return value;
}

/**
 * Valida una página reconocida por un backend local y convierte sus rangos
 * relativos a offsets UTF-16 absolutos dentro del texto OCR de esa página.
 * No cambia, concatena ni descarta el texto digital original.
 */
export function buildLocalOcrPageEvidence(input: unknown): LocalOcrEvidenceBuildResult {
  if (!isRecord(input)) return rejected("invalid-input", "La entrada OCR debe ser un objeto.");
  const identity = input;
  if (!nonempty(identity.projectId, 256) || !nonempty(identity.documentId, 256) ||
      !isSafeInteger(identity.revision) || identity.revision < 0) {
    return rejected("invalid-identity", "La identidad de proyecto, documento o revisión no es válida.");
  }
  const source = identity.sourcePdf;
  if (!isRecord(source) || !nonempty(source.fileName, 1024) ||
      !isSafeInteger(source.byteLength) || source.byteLength <= 0 ||
      source.byteLength > MAX_LOCAL_OCR_PDF_BYTES || !isSha256(source.sha256)) {
    return rejected("invalid-pdf-provenance", "La procedencia del PDF o su checksum SHA-256 no es válida.");
  }
  const page = identity.page;
  if (!isRecord(page) || !isSafeInteger(page.pageNumber) || page.pageNumber < 1 ||
      !isFiniteNumber(page.widthPoints) || page.widthPoints <= 0 || page.widthPoints > 100_000 ||
      !isFiniteNumber(page.heightPoints) || page.heightPoints <= 0 || page.heightPoints > 100_000 ||
      ![0, 90, 180, 270].includes(page.rotation as number)) {
    return rejected("invalid-page", "Los metadatos de página PDF no son válidos.");
  }
  const raster = identity.raster;
  if (!isRecord(raster) || !["png", "jpeg", "webp", "tiff"].includes(String(raster.format)) ||
      !isSafeInteger(raster.widthPixels) || raster.widthPixels <= 0 || raster.widthPixels > 100_000 ||
      !isSafeInteger(raster.heightPixels) || raster.heightPixels <= 0 || raster.heightPixels > 100_000 ||
      raster.widthPixels * raster.heightPixels > MAX_LOCAL_OCR_PAGE_PIXELS ||
      !isFiniteNumber(raster.dpi) || raster.dpi < 36 || raster.dpi > 1200 ||
      !isSha256(raster.sha256) || typeof raster.rotationApplied !== "boolean") {
    return rejected("invalid-raster-provenance", "La imagen rasterizada o sus metadatos no son válidos.");
  }
  if (!validEngine(identity.engine)) {
    return rejected("invalid-local-engine", "El backend debe declarar identidad, versión, modelo y ejecución local.");
  }
  if (!Array.isArray(identity.blocks) || identity.blocks.length > MAX_LOCAL_OCR_BLOCKS) {
    return rejected("invalid-block-list", "La lista de bloques OCR no es válida o supera el presupuesto.");
  }
  if (identity.digitalPageText !== undefined &&
      (typeof identity.digitalPageText !== "string" || identity.digitalPageText.length > MAX_LOCAL_OCR_TEXT_UNITS ||
        hasUnpairedSurrogate(identity.digitalPageText))) {
    return rejected("invalid-digital-page-text", "El texto digital auxiliar no es válido.");
  }
  const omittedRegions = identity.omittedRegions === undefined ? 0 : identity.omittedRegions;
  if (!isSafeInteger(omittedRegions) || omittedRegions < 0) {
    return rejected("invalid-omitted-regions", "El recuento de regiones omitidas no es válido.");
  }
  const warnings = identity.warnings === undefined ? [] : identity.warnings;
  if (!Array.isArray(warnings) || warnings.length > MAX_LOCAL_OCR_WARNINGS ||
      !warnings.every(item => nonempty(item, 2048))) {
    return rejected("invalid-warnings", "La lista de advertencias OCR no es válida.");
  }
  const profiles = identity.calibrationProfiles === undefined ? [] : identity.calibrationProfiles;
  if (!Array.isArray(profiles) || profiles.length > 256 || !profiles.every(validCalibration)) {
    return rejected("invalid-calibration-profiles", "Los perfiles de calibración no son válidos.");
  }
  const profileMap = new Map<string, LocalOcrCalibrationProfile>();
  for (const profile of profiles as LocalOcrCalibrationProfile[]) {
    if (profileMap.has(profile.id)) return rejected("duplicate-calibration-profile", "Hay IDs de calibración duplicados.");
    profileMap.set(profile.id, { ...profile });
  }

  const blockInputs = identity.blocks as unknown[];
  const blockIds = new Set<string>();
  const blockOrders = new Set<number>();
  const allLineIds = new Set<string>();
  let lineCount = 0;
  let tokenCount = 0;
  let reviewRequiredCount = 0;
  let possibleDigitalDuplicates = 0;
  let textLength = 0;
  const textParts: string[] = [];
  const digitalLineSet = typeof identity.digitalPageText === "string"
    ? normalizedLines(identity.digitalPageText) : undefined;
  const sortedBlocks = [...blockInputs].sort((a, b) => {
    if (!isRecord(a) || !isRecord(b) || !isFiniteNumber(a.order) || !isFiniteNumber(b.order)) return 0;
    return a.order - b.order;
  });
  const outputBlocks: CanonicalLocalOcrBlock[] = [];

  for (let blockIndex = 0; blockIndex < sortedBlocks.length; blockIndex += 1) {
    const block = sortedBlocks[blockIndex];
    if (!isRecord(block) || !nonempty(block.id, 256) || blockIds.has(block.id) ||
        !isSafeInteger(block.order) || block.order < 0 || blockOrders.has(block.order) ||
        !["paragraph", "heading", "table", "caption", "header", "footer", "footnote", "marginalia", "figure-text", "unknown"].includes(String(block.role)) ||
        !validBox(block.box, raster.widthPixels as number, raster.heightPixels as number) ||
        !Array.isArray(block.lines) || block.lines.length === 0) {
      return rejected("invalid-ocr-block", "Un bloque OCR contiene identidad, orden, tipo, geometría o líneas inválidas.");
    }
    if (block.languageTag !== undefined && !validLanguageTag(block.languageTag)) {
      return rejected("invalid-block-language", "Un bloque contiene una etiqueta BCP 47 inválida.");
    }
    if (block.scriptTag !== undefined && !validScriptTag(block.scriptTag)) {
      return rejected("invalid-block-script", "Un bloque contiene una etiqueta de escritura ISO 15924 inválida.");
    }
    if (block.writingDirection !== undefined &&
        !["ltr", "rtl", "mixed", "unknown"].includes(String(block.writingDirection))) {
      return rejected("invalid-writing-direction", "Un bloque contiene una dirección de escritura inválida.");
    }
    if (blockIndex > 0) {
      textParts.push("\n\n");
      textLength += 2;
    }
    const blockStart = textLength;
    const blockLines = [...block.lines].sort((a, b) => {
      if (!isRecord(a) || !isRecord(b) || !isFiniteNumber(a.order) || !isFiniteNumber(b.order)) return 0;
      return a.order - b.order;
    });
    const outputLines: CanonicalLocalOcrLine[] = [];
    const lineOrders = new Set<number>();
    let blockText = "";
    for (let lineIndex = 0; lineIndex < blockLines.length; lineIndex += 1) {
      const line = blockLines[lineIndex];
      if (!isRecord(line) || !nonempty(line.id, 256) || allLineIds.has(line.id) ||
          !isSafeInteger(line.order) || line.order < 0 || lineOrders.has(line.order) ||
          typeof line.text !== "string" || line.text.length === 0 || line.text.length > MAX_LOCAL_OCR_TEXT_UNITS ||
          hasUnpairedSurrogate(line.text) || !validBox(line.box, raster.widthPixels as number, raster.heightPixels as number) ||
          !containsBox(block.box as LocalOcrBox, line.box as LocalOcrBox) || !Array.isArray(line.tokens)) {
        return rejected("invalid-ocr-line", "Una línea OCR contiene identidad, orden, texto, geometría o tokens inválidos.");
      }
      if (lineIndex > 0) {
        textParts.push("\n");
        textLength += 1;
        blockText += "\n";
      }
      const lineStart = textLength;
      const lineEnd = lineStart + line.text.length;
      const tokens: CanonicalLocalOcrToken[] = [];
      const tokenIds = new Set<string>();
      let previousEnd = 0;
      const tokenInputs = line.tokens as unknown[];
      if (tokenCount + tokenInputs.length > MAX_LOCAL_OCR_TOKENS) {
        return rejected("ocr-token-budget-exceeded", "La salida OCR supera el máximo global de tokens.");
      }
      for (const tokenValue of tokenInputs) {
        if (!isRecord(tokenValue) || !nonempty(tokenValue.id, 256) || tokenIds.has(tokenValue.id) ||
            !isSafeInteger(tokenValue.startUtf16) || !isSafeInteger(tokenValue.endUtf16) ||
            tokenValue.startUtf16 < previousEnd || tokenValue.endUtf16 <= tokenValue.startUtf16 ||
            tokenValue.endUtf16 > line.text.length || splitsSurrogate(line.text, tokenValue.startUtf16 as number) ||
            splitsSurrogate(line.text, tokenValue.endUtf16 as number) || typeof tokenValue.text !== "string" ||
            tokenValue.text.length === 0 || tokenValue.text !== line.text.slice(tokenValue.startUtf16 as number, tokenValue.endUtf16 as number) ||
            !validBox(tokenValue.box, raster.widthPixels as number, raster.heightPixels as number) ||
            !containsBox(line.box as LocalOcrBox, tokenValue.box as LocalOcrBox)) {
          return rejected("invalid-ocr-token", "Un token OCR tiene offsets, extracto o geometría inválidos.");
        }
        if (tokenValue.score !== undefined && !validScore(tokenValue.score)) {
          return rejected("invalid-ocr-token-score", "La puntuación bruta de un token OCR es inválida.");
        }
        let calibratedConfidence: CanonicalLocalOcrToken["calibratedConfidence"];
        if (tokenValue.calibratedConfidence !== undefined) {
          const supplied = tokenValue.calibratedConfidence;
          if (!isRecord(supplied) || !isFiniteNumber(supplied.value) || supplied.value < 0 || supplied.value > 1 ||
              !nonempty(supplied.profileId, 128) || !profileMap.has(supplied.profileId)) {
            return rejected("invalid-token-calibration", "Un token referencia una calibración ausente o inválida.");
          }
          const profile = profileMap.get(supplied.profileId)!;
          if (block.languageTag && profile.languageTag.toLowerCase() !== String(block.languageTag).toLowerCase()) {
            return rejected("calibration-language-mismatch", "El perfil calibrado no coincide con el idioma declarado del bloque.");
          }
          calibratedConfidence = { value: supplied.value, profile };
        }
        const tokenNeedsReview = tokenValue.needsReview === true;
        if (tokenValue.needsReview !== undefined && typeof tokenValue.needsReview !== "boolean") {
          return rejected("invalid-token-review-flag", "La marca de revisión de un token no es booleana.");
        }
        const tokenStart = lineStart + (tokenValue.startUtf16 as number);
        const tokenEnd = lineStart + (tokenValue.endUtf16 as number);
        tokens.push({
          id: stableId(["ocr", identity.projectId as string, identity.documentId as string, identity.revision as number,
            page.pageNumber as number, block.id, line.id, tokenValue.id as string]),
          startUtf16: tokenStart, endUtf16: tokenEnd, text: tokenValue.text, excerpt: tokenValue.text,
          box: { ...(tokenValue.box as LocalOcrBox) },
          ...(tokenValue.score !== undefined ? { rawScore: { ...(tokenValue.score as LocalOcrScore) } } : {}),
          ...(calibratedConfidence ? { calibratedConfidence } : {}),
          needsReview: tokenNeedsReview
        });
        if (tokenNeedsReview) reviewRequiredCount += 1;
        tokenIds.add(tokenValue.id as string);
        previousEnd = tokenValue.endUtf16 as number;
      }
      if (line.score !== undefined && !validScore(line.score)) {
        return rejected("invalid-line-score", "La puntuación bruta de una línea OCR es inválida.");
      }
      let lineCalibration: CanonicalLocalOcrLine["calibratedConfidence"];
      if (line.calibratedConfidence !== undefined) {
        const supplied = line.calibratedConfidence;
        if (!isRecord(supplied) || !isFiniteNumber(supplied.value) || supplied.value < 0 || supplied.value > 1 ||
            !nonempty(supplied.profileId, 128) || !profileMap.has(supplied.profileId)) {
          return rejected("invalid-line-calibration", "Una línea referencia una calibración ausente o inválida.");
        }
        const profile = profileMap.get(supplied.profileId)!;
        if (block.languageTag && profile.languageTag.toLowerCase() !== String(block.languageTag).toLowerCase()) {
          return rejected("calibration-language-mismatch", "El perfil calibrado de línea no coincide con el idioma declarado del bloque.");
        }
        lineCalibration = { value: supplied.value, profile };
      }
      const lineNeedsReview = line.needsReview === true;
      if (line.needsReview !== undefined && typeof line.needsReview !== "boolean") {
        return rejected("invalid-line-review-flag", "La marca de revisión de una línea no es booleana.");
      }
      const normalizedLine = foldUnicodeCase(line.text.replace(/\s+/gu, " ").trim());
      const digitalTextMatch = digitalLineSet === undefined ? "not-compared" as const :
        digitalLineSet.has(normalizedLine) ? "exact-line-match" as const : "no-exact-line-match" as const;
      if (digitalTextMatch === "exact-line-match") possibleDigitalDuplicates += 1;
      const lineNeedsReviewAll = lineNeedsReview || tokens.some(token => token.needsReview);
      if (lineNeedsReviewAll) reviewRequiredCount += lineNeedsReview ? 1 : 0;
      outputLines.push({
        id: stableId(["ocr", identity.projectId as string, identity.documentId as string, identity.revision as number,
          page.pageNumber as number, block.id, line.id]),
        order: line.order as number, startUtf16: lineStart, endUtf16: lineEnd,
        text: line.text, excerpt: line.text, box: { ...(line.box as LocalOcrBox) }, tokens,
        ...(line.score !== undefined ? { rawScore: { ...(line.score as LocalOcrScore) } } : {}),
        ...(lineCalibration ? { calibratedConfidence: lineCalibration } : {}),
        needsReview: lineNeedsReviewAll, digitalTextMatch
      });
      textParts.push(line.text);
      textLength = lineEnd;
      blockText += line.text;
      if (textLength > MAX_LOCAL_OCR_TEXT_UNITS) {
        return rejected("ocr-text-budget-exceeded", "El texto OCR de una página supera el presupuesto.");
      }
      lineCount += 1;
      tokenCount += tokens.length;
      allLineIds.add(line.id as string);
      lineOrders.add(line.order as number);
    }
    const blockEnd = textLength;
    const blockNeedsReview = block.needsReview === true || outputLines.some(line => line.needsReview);
    if (block.needsReview !== undefined && typeof block.needsReview !== "boolean") {
      return rejected("invalid-block-review-flag", "La marca de revisión de un bloque no es booleana.");
    }
    if (blockNeedsReview) reviewRequiredCount += block.needsReview === true ? 1 : 0;
    outputBlocks.push({
      id: stableId(["ocr", identity.projectId as string, identity.documentId as string, identity.revision as number,
        page.pageNumber as number, block.id]),
      order: block.order as number, role: block.role as LocalOcrBlockRole,
      startUtf16: blockStart, endUtf16: blockEnd, text: blockText, excerpt: blockText,
      box: { ...(block.box as LocalOcrBox) },
      ...(block.languageTag ? { languageTag: block.languageTag as string } : {}),
      ...(block.scriptTag ? { scriptTag: block.scriptTag as string } : {}),
      ...(block.writingDirection ? { writingDirection: block.writingDirection as LocalOcrWritingDirection } : {}),
      lines: outputLines, needsReview: blockNeedsReview
    });
    textLength = blockEnd;
    blockIds.add(block.id as string);
    blockOrders.add(block.order as number);
  }

  if (lineCount > MAX_LOCAL_OCR_LINES) return rejected("ocr-line-budget-exceeded", "La salida OCR supera el máximo de líneas.");
  const text = textParts.join("");
  if (text.length !== textLength || text.length > MAX_LOCAL_OCR_TEXT_UNITS || hasUnpairedSurrogate(text)) {
    return rejected("ocr-text-integrity-failed", "La reconstrucción OCR no coincide con sus rangos UTF-16.");
  }
  if (omittedRegions > 0 && warnings.length === 0) {
    return rejected("missing-omission-warning", "Las regiones omitidas requieren al menos una advertencia explicativa.");
  }
  const status: CanonicalLocalOcrPageEvidence["status"] = omittedRegions > 0
    ? "partial" : outputBlocks.length === 0 ? "no-text" : "complete";
  const pageOutput: CanonicalLocalOcrPageEvidence = {
    schemaVersion: LOCAL_OCR_EVIDENCE_SCHEMA_VERSION,
    status,
    identity: {
      projectId: identity.projectId as string,
      documentId: identity.documentId as string,
      revision: identity.revision as number
    },
    sourcePdf: {
      fileName: source.fileName as string,
      byteLength: source.byteLength as number,
      sha256: source.sha256 as string
    },
    page: {
      pageNumber: page.pageNumber as number,
      widthPoints: page.widthPoints as number,
      heightPoints: page.heightPoints as number,
      rotation: page.rotation as 0 | 90 | 180 | 270
    },
    raster: {
      format: raster.format as "png" | "jpeg" | "webp" | "tiff",
      widthPixels: raster.widthPixels as number,
      heightPixels: raster.heightPixels as number,
      dpi: raster.dpi as number,
      sha256: raster.sha256 as string,
      rotationApplied: raster.rotationApplied as boolean,
      coordinateSpace: "raster-pixel-top-left"
    },
    engine: {
      ...(identity.engine as LocalOcrEngineDescriptor),
      requestedLanguageTags: [...(identity.engine as LocalOcrEngineDescriptor).requestedLanguageTags]
    },
    calibrationProfiles: (profiles as LocalOcrCalibrationProfile[]).map(profile => ({ ...profile })),
    text, textLengthUtf16: text.length,
    blocks: outputBlocks,
    omittedRegions,
    warnings: [...(warnings as string[])],
    integrity: {
      blockCount: outputBlocks.length,
      lineCount,
      tokenCount,
      reviewRequiredCount,
      possibleDigitalDuplicates
    }
  };
  const frozen = freezeDeep(pageOutput);
  return { status, page: frozen };
}

export interface PdfOcrNeedInput {
  readonly pageNumber: number;
  readonly text: string;
}
export interface PdfOcrNeedAssessment {
  readonly pageNumber: number;
  readonly status: "no-digital-text-image-assessment-required" | "digital-text-present-image-coverage-unknown";
  readonly reason: string;
}

/** No confunde una página con texto digital con una página sin imágenes escaneadas. */
export function assessPdfPagesForOcr(pages: readonly PdfOcrNeedInput[]): readonly PdfOcrNeedAssessment[] {
  if (!Array.isArray(pages) || pages.length > 20_000) throw new TypeError("La lista de páginas PDF no es válida.");
  const seen = new Set<number>();
  const result = pages.map(page => {
    if (!page || !isSafeInteger(page.pageNumber) || page.pageNumber < 1 ||
        typeof page.text !== "string" || page.text.length > MAX_LOCAL_OCR_TEXT_UNITS ||
        hasUnpairedSurrogate(page.text) || seen.has(page.pageNumber)) {
      throw new TypeError("Una página PDF de entrada para evaluar OCR es inválida o está duplicada.");
    }
    seen.add(page.pageNumber);
    return page.text.trim()
      ? {
          pageNumber: page.pageNumber,
          status: "digital-text-present-image-coverage-unknown" as const,
          reason: "La página tiene texto digital; la extracción actual no demuestra que no contenga imágenes con texto adicional."
        }
      : {
          pageNumber: page.pageNumber,
          status: "no-digital-text-image-assessment-required" as const,
          reason: "No se obtuvo texto digital; primero debe comprobarse si la imagen contiene texto, no asumir que la página está escaneada."
        };
  });
  result.sort((left, right) => left.pageNumber - right.pageNumber);
  return Object.freeze(result.map(item => Object.freeze(item)));
}