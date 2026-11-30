import type {
  CanonicalLocalOcrPageEvidence,
  CanonicalLocalOcrBlock,
  CanonicalLocalOcrLine,
  CanonicalLocalOcrToken,
  LocalOcrCalibrationProfile,
  LocalOcrWritingDirection,
  LocalOcrBlockRole
} from "./local-ocr-evidence.js";
import {
  LOCAL_OCR_EVIDENCE_SCHEMA_VERSION,
  MAX_LOCAL_OCR_BLOCKS,
  MAX_LOCAL_OCR_LINES,
  MAX_LOCAL_OCR_PAGE_PIXELS,
  MAX_LOCAL_OCR_PDF_BYTES,
  MAX_LOCAL_OCR_TEXT_UNITS,
  MAX_LOCAL_OCR_TOKENS
} from "./local-ocr-evidence.js";
import {
  MAX_SCRIPT_PROFILE_TEXT_UNITS,
  profileUnicodeScriptAndDirection
} from "./unicode-script-profile.js";
import type {
  ScriptDirection,
  ScriptProfileComplete,
  UnicodeScriptCode
} from "./unicode-script-profile.js";

export const DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_BLOCKS = 10_000;
export const MAX_LOCAL_OCR_SCRIPT_PROFILE_BLOCKS = MAX_LOCAL_OCR_BLOCKS;
export const DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_LINES = 100_000;
export const MAX_LOCAL_OCR_SCRIPT_PROFILE_LINES = MAX_LOCAL_OCR_LINES;
export const DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TOKENS = 500_000;
export const MAX_LOCAL_OCR_SCRIPT_PROFILE_TOKENS = MAX_LOCAL_OCR_TOKENS;
export const DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TEXT_UNITS = 15_000_000;
export const MAX_LOCAL_OCR_SCRIPT_PROFILE_TEXT_UNITS = 15_000_000;
export const MAX_LOCAL_OCR_SCRIPT_PROFILE_OMISSIONS = 20_000;

export interface LocalOcrScriptProfileLimits {
  readonly maxBlocks?: number;
  readonly maxLines?: number;
  readonly maxTokens?: number;
  /** Shared by block, line and token profiling; nested text is counted per analysis. */
  readonly maxTotalAnalyzedTextUnits?: number;
}

export type OcrClaimAssessment = "not-provided" | "consistent" | "conflict" | "inconclusive";

export interface CanonicalLocalOcrTokenScriptProfile {
  readonly id: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly excerpt: string;
  readonly box: CanonicalLocalOcrToken["box"];
  readonly rawScore?: CanonicalLocalOcrToken["rawScore"];
  readonly calibratedConfidence?: CanonicalLocalOcrToken["calibratedConfidence"];
  readonly needsReview: boolean;
  readonly profile: ScriptProfileComplete;
}

export interface CanonicalLocalOcrLineScriptProfile {
  readonly id: string;
  readonly order: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly excerpt: string;
  readonly box: CanonicalLocalOcrLine["box"];
  readonly rawScore?: CanonicalLocalOcrLine["rawScore"];
  readonly calibratedConfidence?: CanonicalLocalOcrLine["calibratedConfidence"];
  readonly needsReview: boolean;
  readonly digitalTextMatch: CanonicalLocalOcrLine["digitalTextMatch"];
  readonly profile: ScriptProfileComplete;
  readonly tokens: readonly CanonicalLocalOcrTokenScriptProfile[];
  readonly omittedTokenCount: number;
}

export interface CanonicalLocalOcrBlockScriptProfile {
  readonly id: string;
  readonly order: number;
  readonly role: LocalOcrBlockRole;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly excerpt: string;
  readonly box: CanonicalLocalOcrBlock["box"];
  readonly languageTag?: string;
  readonly scriptTag?: string;
  readonly writingDirection?: LocalOcrWritingDirection;
  readonly scriptClaimAssessment: OcrClaimAssessment;
  readonly directionClaimAssessment: OcrClaimAssessment;
  readonly needsReview: boolean;
  readonly profile: ScriptProfileComplete;
  readonly lines: readonly CanonicalLocalOcrLineScriptProfile[];
  readonly omittedLineCount: number;
  readonly omittedTokenCount: number;
}

export interface CanonicalLocalOcrScriptProfileResult {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-local-ocr-page-writing-systems";
  readonly status: "complete" | "partial";
  readonly source: {
    readonly schemaVersion: typeof LOCAL_OCR_EVIDENCE_SCHEMA_VERSION;
    readonly evidenceStatus: CanonicalLocalOcrPageEvidence["status"];
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly sourcePdf: CanonicalLocalOcrPageEvidence["sourcePdf"];
    readonly page: CanonicalLocalOcrPageEvidence["page"];
    readonly raster: CanonicalLocalOcrPageEvidence["raster"];
    readonly engine: CanonicalLocalOcrPageEvidence["engine"];
    readonly calibrationProfiles: readonly LocalOcrCalibrationProfile[];
    readonly textLengthUtf16: number;
    readonly omittedRegions: number;
    readonly warnings: readonly string[];
    readonly possibleDigitalDuplicates: number;
    readonly reviewRequiredCount: number;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "unicode-script-profile-does-not-detect-language";
  };
  readonly coverage: {
    readonly sourceBlocks: number;
    readonly profiledBlocks: number;
    readonly omittedBlocks: number;
    readonly sourceLines: number;
    readonly profiledLines: number;
    readonly omittedLines: number;
    readonly sourceTokens: number;
    readonly profiledTokens: number;
    readonly omittedTokens: number;
    readonly profiledBlockTextUnitsUtf16: number;
    readonly profiledLineTextUnitsUtf16: number;
    readonly profiledTokenTextUnitsUtf16: number;
    readonly totalAnalyzedTextUnitsUtf16: number;
    readonly blockCoverageComplete: boolean;
    readonly lineCoverageComplete: boolean;
    readonly tokenCoverageComplete: boolean;
    readonly evidenceCoverageComplete: boolean;
    readonly allGranularitiesComplete: boolean;
  };
  readonly writingSystem: {
    readonly status: "single-script" | "mixed-script" | "unclassified" | "no-letters" | "not-profiled" | "coverage-incomplete";
    readonly scripts: readonly {
      readonly code: UnicodeScriptCode;
      readonly count: number;
      readonly direction: ScriptDirection;
    }[];
    readonly unclassifiedLetterCount: number;
    readonly letterCount: number;
    readonly codePointCount: number;
    readonly blocksWithLetters: number;
    readonly blocksWithoutLetters: number;
    readonly coverageComplete: boolean;
  };
  readonly direction: {
    readonly observedFlow: "ltr" | "rtl" | "mixed" | "neutral" | "partially-determined" | "unclassified";
    readonly firstStrong: "ltr" | "rtl" | "none";
    readonly firstStrongScope: "complete-ocr-page" | "profiled-blocks-only";
    readonly ltrLetterCount: number;
    readonly rtlLetterCount: number;
    readonly blocksPartiallyDetermined: number;
    readonly blocksUnclassified: number;
    readonly bidiControlCount: number;
    readonly limitation: "first-strong-script-heuristic-not-full-bidi";
  };
  readonly blocks: readonly CanonicalLocalOcrBlockScriptProfile[];
  readonly omissions: readonly {
    readonly level: "block" | "line" | "token";
    readonly blockId: string;
    readonly lineId?: string;
    readonly itemId?: string;
    readonly reason: "block-budget-exceeded" | "line-budget-exceeded" | "token-budget-exceeded" | "text-budget-exceeded" | "parent-block-not-profiled" | "parent-line-not-profiled" | "profile-unavailable";
  }[];
  readonly omittedOmissionDetails: number;
  readonly warnings: readonly string[];
}

export interface CanonicalLocalOcrScriptProfileFailure {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-local-ocr-page-writing-systems";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly error: { readonly code: string; readonly message: string };
}

export type CanonicalLocalOcrScriptProfileOutcome =
  | CanonicalLocalOcrScriptProfileResult
  | CanonicalLocalOcrScriptProfileFailure;

type RecordValue = Record<string, unknown>;
type ScriptCount = { count: number; direction: ScriptDirection };
type Omission = CanonicalLocalOcrScriptProfileResult["omissions"][number];

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const sha256 = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);

function failure(status: "rejected" | "unavailable", code: string, message: string): CanonicalLocalOcrScriptProfileFailure {
  return {
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-local-ocr-page-writing-systems",
    status,
    source: null,
    error: { code, message }
  };
}

function illFormedUtf16(text: string): boolean {
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index++;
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

function validBox(value: unknown, width: number, height: number): value is CanonicalLocalOcrBlock["box"] {
  if (!isRecord(value)) return false;
  return finite(value.x) && finite(value.y) && finite(value.width) && finite(value.height) &&
    value.x >= 0 && value.y >= 0 && value.width > 0 && value.height > 0 &&
    value.x + value.width <= width && value.y + value.height <= height;
}

function containsBox(parent: RecordValue, child: RecordValue): boolean {
  const epsilon = 0.01;
  return finite(parent.x) && finite(parent.y) && finite(parent.width) && finite(parent.height) &&
    finite(child.x) && finite(child.y) && finite(child.width) && finite(child.height) &&
    child.x + epsilon >= parent.x && child.y + epsilon >= parent.y &&
    child.x + child.width <= parent.x + parent.width + epsilon &&
    child.y + child.height <= parent.y + parent.height + epsilon;
}

function validScore(value: unknown): boolean {
  return isRecord(value) && finite(value.value) && finite(value.minimum) && finite(value.maximum) &&
    value.minimum < value.maximum && value.value >= value.minimum && value.value <= value.maximum &&
    nonempty(value.metric, 128);
}

function validCalibration(value: unknown): value is LocalOcrCalibrationProfile {
  return isRecord(value) && nonempty(value.id, 128) && nonempty(value.version, 64) &&
    nonempty(value.corpusId, 256) && typeof value.languageTag === "string" &&
    /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u.test(value.languageTag) &&
    safeInteger(value.sampleCount) && value.sampleCount > 0 && nonempty(value.method, 128) &&
    (value.metric === "brier" || value.metric === "expected-calibration-error") &&
    finite(value.metricValue) && value.metricValue >= 0 && value.metricValue <= 1;
}

function resolveLimits(value: unknown):
  | { readonly ok: true; readonly limits: Required<LocalOcrScriptProfileLimits> }
  | { readonly ok: false } {
  if (value === undefined) {
    return {
      ok: true,
      limits: {
        maxBlocks: DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_BLOCKS,
        maxLines: DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_LINES,
        maxTokens: DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TOKENS,
        maxTotalAnalyzedTextUnits: DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TEXT_UNITS
      }
    };
  }
  if (!isRecord(value)) return { ok: false };
  const limits = {
    maxBlocks: value.maxBlocks === undefined ? DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_BLOCKS : value.maxBlocks,
    maxLines: value.maxLines === undefined ? DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_LINES : value.maxLines,
    maxTokens: value.maxTokens === undefined ? DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TOKENS : value.maxTokens,
    maxTotalAnalyzedTextUnits: value.maxTotalAnalyzedTextUnits === undefined
      ? DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TEXT_UNITS : value.maxTotalAnalyzedTextUnits
  };
  if (!safeInteger(limits.maxBlocks) || limits.maxBlocks < 0 || limits.maxBlocks > MAX_LOCAL_OCR_SCRIPT_PROFILE_BLOCKS ||
      !safeInteger(limits.maxLines) || limits.maxLines < 0 || limits.maxLines > MAX_LOCAL_OCR_SCRIPT_PROFILE_LINES ||
      !safeInteger(limits.maxTokens) || limits.maxTokens < 0 || limits.maxTokens > MAX_LOCAL_OCR_SCRIPT_PROFILE_TOKENS ||
      !safeInteger(limits.maxTotalAnalyzedTextUnits) || limits.maxTotalAnalyzedTextUnits < 0 ||
      limits.maxTotalAnalyzedTextUnits > MAX_LOCAL_OCR_SCRIPT_PROFILE_TEXT_UNITS) {
    return { ok: false };
  }
  return { ok: true, limits: limits as Required<LocalOcrScriptProfileLimits> };
}

function equalCalibration(a: LocalOcrCalibrationProfile, b: LocalOcrCalibrationProfile): boolean {
  return a.id === b.id && a.version === b.version && a.corpusId === b.corpusId &&
    a.languageTag === b.languageTag && a.sampleCount === b.sampleCount && a.method === b.method &&
    a.metric === b.metric && a.metricValue === b.metricValue;
}

function profileText(
  evidence: CanonicalLocalOcrPageEvidence,
  id: string,
  startUtf16: number,
  text: string
): ScriptProfileComplete | null {
  const result = profileUnicodeScriptAndDirection({
    projectId: evidence.identity.projectId,
    documentId: evidence.identity.documentId,
    revision: evidence.identity.revision,
    blockId: id,
    startUtf16,
    documentTextLengthUtf16: evidence.textLengthUtf16,
    text
  });
  return result.status === "complete" ? result : null;
}

function assessScriptClaim(claim: string | undefined, profile: ScriptProfileComplete): OcrClaimAssessment {
  if (claim === undefined) return "not-provided";
  if (profile.writingSystem.scripts.length !== 1 || profile.writingSystem.unclassifiedLetterCount > 0) {
    return "inconclusive";
  }
  return profile.writingSystem.scripts[0]!.code === claim ? "consistent" : "conflict";
}

function assessDirectionClaim(claim: LocalOcrWritingDirection | undefined, profile: ScriptProfileComplete): OcrClaimAssessment {
  if (claim === undefined) return "not-provided";
  if (claim === "unknown") return "inconclusive";
  const derived = profile.direction.flow;
  if (derived === "ltr" || derived === "rtl") return derived === claim ? "consistent" : "conflict";
  if (derived === "mixed" && claim === "mixed") return "consistent";
  if (derived === "mixed") return claim === "mixed" ? "consistent" : "inconclusive";
  return "inconclusive";
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    if (!Object.isFrozen(value)) Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
}

interface ValidatedEvidence {
  readonly evidence: CanonicalLocalOcrPageEvidence;
  readonly lines: number;
  readonly tokens: number;
  readonly calibrationById: ReadonlyMap<string, LocalOcrCalibrationProfile>;
}

function validateEvidence(value: unknown):
  | { readonly ok: true; readonly value: ValidatedEvidence }
  | { readonly ok: false; readonly code: string; readonly message: string } {
  if (!isRecord(value) || value.schemaVersion !== LOCAL_OCR_EVIDENCE_SCHEMA_VERSION ||
      (value.status !== "complete" && value.status !== "partial" && value.status !== "no-text") ||
      !isRecord(value.identity) || !nonempty(value.identity.projectId, 256) ||
      !nonempty(value.identity.documentId, 256) || !safeInteger(value.identity.revision) || value.identity.revision < 0 ||
      !isRecord(value.sourcePdf) || !nonempty(value.sourcePdf.fileName, 1024) ||
      !safeInteger(value.sourcePdf.byteLength) || value.sourcePdf.byteLength <= 0 ||
      value.sourcePdf.byteLength > MAX_LOCAL_OCR_PDF_BYTES || !sha256(value.sourcePdf.sha256) ||
      !isRecord(value.page) || !safeInteger(value.page.pageNumber) || value.page.pageNumber < 1 ||
      !finite(value.page.widthPoints) || value.page.widthPoints <= 0 || value.page.widthPoints > 100_000 ||
      !finite(value.page.heightPoints) || value.page.heightPoints <= 0 || value.page.heightPoints > 100_000 ||
      ![0, 90, 180, 270].includes(value.page.rotation as number) ||
      !isRecord(value.raster) || !["png", "jpeg", "webp", "tiff"].includes(String(value.raster.format)) ||
      !safeInteger(value.raster.widthPixels) || value.raster.widthPixels <= 0 ||
      !safeInteger(value.raster.heightPixels) || value.raster.heightPixels <= 0 ||
      value.raster.widthPixels * value.raster.heightPixels > MAX_LOCAL_OCR_PAGE_PIXELS ||
      !finite(value.raster.dpi) || value.raster.dpi < 36 || value.raster.dpi > 1200 ||
      !sha256(value.raster.sha256) || typeof value.raster.rotationApplied !== "boolean" ||
      value.raster.coordinateSpace !== "raster-pixel-top-left" ||
      !isRecord(value.engine) || value.engine.execution !== "local" ||
      !nonempty(value.engine.id, 128) || !nonempty(value.engine.version, 64) ||
      !nonempty(value.engine.modelId, 128) || !nonempty(value.engine.modelVersion, 64) ||
      !sha256(value.engine.modelSha256) || !Array.isArray(value.engine.requestedLanguageTags) ||
      value.engine.requestedLanguageTags.length > 64 ||
      !value.engine.requestedLanguageTags.every(tag => typeof tag === "string" && /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u.test(tag)) ||
      !Array.isArray(value.calibrationProfiles) || value.calibrationProfiles.length > 256 ||
      !value.calibrationProfiles.every(validCalibration) ||
      typeof value.text !== "string" || value.text.length > MAX_LOCAL_OCR_TEXT_UNITS ||
      illFormedUtf16(value.text) || value.textLengthUtf16 !== value.text.length ||
      !Array.isArray(value.blocks) || value.blocks.length > MAX_LOCAL_OCR_BLOCKS ||
      !safeInteger(value.omittedRegions) || value.omittedRegions < 0 ||
      !Array.isArray(value.warnings) || value.warnings.length > 10_000 ||
      !value.warnings.every(item => nonempty(item, 2048)) ||
      !isRecord(value.integrity) ||
      !safeInteger(value.integrity.blockCount) || !safeInteger(value.integrity.lineCount) ||
      !safeInteger(value.integrity.tokenCount) || !safeInteger(value.integrity.reviewRequiredCount) ||
      !safeInteger(value.integrity.possibleDigitalDuplicates)) {
    return { ok: false, code: "invalid-local-ocr-page-evidence", message: "La página OCR no cumple su esquema, procedencia, raster, motor o límites." };
  }

  const evidence = value as unknown as CanonicalLocalOcrPageEvidence;
  if ((evidence.status === "complete" && (evidence.omittedRegions !== 0 || evidence.blocks.length === 0)) ||
      (evidence.status === "partial" && (evidence.omittedRegions === 0 || evidence.warnings.length === 0)) ||
      (evidence.status === "no-text" && (evidence.blocks.length !== 0 || evidence.text.length !== 0 || evidence.omittedRegions !== 0))) {
    return { ok: false, code: "ocr-evidence-status-mismatch", message: "El estado OCR no coincide con bloques, texto, omisiones y advertencias." };
  }

  const calibrationById = new Map<string, LocalOcrCalibrationProfile>();
  for (const item of evidence.calibrationProfiles) {
    if (calibrationById.has(item.id)) {
      return { ok: false, code: "duplicate-ocr-calibration-profile", message: "La página OCR contiene perfiles de calibración duplicados." };
    }
    calibrationById.set(item.id, item);
  }

  const blockIds = new Set<string>();
  const lineIds = new Set<string>();
  const tokenIds = new Set<string>();
  let previousBlockOrder = -1;
  let cursor = 0;
  let lineCount = 0;
  let tokenCount = 0;
  let hasReviewFlag = false;
  let exactDuplicateLines = 0;
  for (let blockIndex = 0; blockIndex < evidence.blocks.length; blockIndex++) {
    const block = evidence.blocks[blockIndex] as unknown as RecordValue;
    if (!isRecord(block) || !nonempty(block.id, 2_048) || blockIds.has(block.id) ||
        !safeInteger(block.order) || block.order <= previousBlockOrder ||
        !["paragraph", "heading", "table", "caption", "header", "footer", "footnote", "marginalia", "figure-text", "unknown"].includes(String(block.role)) ||
        !safeInteger(block.startUtf16) || !safeInteger(block.endUtf16) ||
        block.startUtf16 !== (blockIndex === 0 ? 0 : cursor + 2) || block.endUtf16 <= block.startUtf16 ||
        block.endUtf16 > evidence.text.length || typeof block.text !== "string" ||
        block.text !== block.excerpt || block.endUtf16 - block.startUtf16 !== block.text.length ||
        evidence.text.slice(block.startUtf16, block.endUtf16) !== block.text ||
        !validBox(block.box, evidence.raster.widthPixels, evidence.raster.heightPixels) ||
        !Array.isArray(block.lines) || block.lines.length === 0 ||
        typeof block.needsReview !== "boolean" ||
        (block.languageTag !== undefined && (typeof block.languageTag !== "string" || !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u.test(block.languageTag))) ||
        (block.scriptTag !== undefined && (typeof block.scriptTag !== "string" || !/^[A-Z][a-z]{3}$/u.test(block.scriptTag))) ||
        (block.writingDirection !== undefined && !["ltr", "rtl", "mixed", "unknown"].includes(String(block.writingDirection)))) {
      return { ok: false, code: "invalid-canonical-ocr-block", message: "Un bloque OCR contiene rango, orden, texto, rol, geometría o claims inválidos." };
    }
    if (blockIndex > 0 && evidence.text.slice(cursor, block.startUtf16) !== "\n\n") {
      return { ok: false, code: "ocr-block-separator-mismatch", message: "Los bloques OCR no conservan el separador de dos unidades esperado." };
    }
    if (!blockIds.has(block.id)) blockIds.add(block.id);
    previousBlockOrder = block.order;
    let lineCursor = block.startUtf16;
    let previousLineOrder = -1;
    let reconstructedBlockText = "";
    for (let lineIndex = 0; lineIndex < block.lines.length; lineIndex++) {
      const line = block.lines[lineIndex] as unknown as RecordValue;
      if (!isRecord(line) || !nonempty(line.id, 2_048) || lineIds.has(line.id) ||
          !safeInteger(line.order) || line.order <= previousLineOrder ||
          !safeInteger(line.startUtf16) || !safeInteger(line.endUtf16) ||
          line.startUtf16 !== (lineIndex === 0 ? lineCursor : lineCursor + 1) ||
          line.endUtf16 <= line.startUtf16 || line.endUtf16 > block.endUtf16 ||
          typeof line.text !== "string" || line.text !== line.excerpt ||
          line.endUtf16 - line.startUtf16 !== line.text.length ||
          evidence.text.slice(line.startUtf16, line.endUtf16) !== line.text ||
          !validBox(line.box, evidence.raster.widthPixels, evidence.raster.heightPixels) ||
          !containsBox(block.box as unknown as RecordValue, line.box as unknown as RecordValue) ||
          !Array.isArray(line.tokens) || typeof line.needsReview !== "boolean" ||
          !["exact-line-match", "no-exact-line-match", "not-compared"].includes(String(line.digitalTextMatch))) {
        return { ok: false, code: "invalid-canonical-ocr-line", message: "Una línea OCR contiene rango, orden, texto, geometría o tokens inválidos." };
      }
      if (lineIndex > 0 && evidence.text.slice(lineCursor, line.startUtf16) !== "\n") {
        return { ok: false, code: "ocr-line-separator-mismatch", message: "Las líneas OCR no conservan el separador de una unidad esperado." };
      }
      if (line.rawScore !== undefined && !validScore(line.rawScore)) {
        return { ok: false, code: "invalid-canonical-ocr-line-score", message: "La puntuación bruta de una línea es inválida." };
      }
      if (line.calibratedConfidence !== undefined) {
        const confidence = line.calibratedConfidence;
        if (!isRecord(confidence) || !finite(confidence.value) || confidence.value < 0 || confidence.value > 1 ||
            !isRecord(confidence.profile) || !validCalibration(confidence.profile)) {
          return { ok: false, code: "invalid-canonical-ocr-line-calibration", message: "La calibración de una línea es inválida." };
        }
        const registered = calibrationById.get(confidence.profile.id);
        if (!registered || !equalCalibration(registered, confidence.profile) ||
            (block.languageTag !== undefined && registered.languageTag.toLowerCase() !== String(block.languageTag).toLowerCase())) {
          return { ok: false, code: "unregistered-canonical-ocr-line-calibration", message: "La calibración de línea no coincide con el registro de la página." };
        }
      }
      if (line.needsReview) hasReviewFlag = true;
      if (line.digitalTextMatch === "exact-line-match") exactDuplicateLines++;
      let tokenCursor = 0;
      let previousTokenEnd = 0;
      for (const tokenValue of line.tokens as unknown[]) {
        const token = tokenValue as RecordValue;
        if (!isRecord(token) || !nonempty(token.id, 2_048) || tokenIds.has(token.id) ||
            !safeInteger(token.startUtf16) || !safeInteger(token.endUtf16) ||
            token.startUtf16 < line.startUtf16 + previousTokenEnd ||
            token.endUtf16 <= token.startUtf16 || token.startUtf16 < line.startUtf16 ||
            token.endUtf16 > line.endUtf16 ||
            splitsSurrogate(evidence.text, token.startUtf16) ||
            splitsSurrogate(evidence.text, token.endUtf16) || typeof token.text !== "string" ||
            token.text !== token.excerpt || token.text !== evidence.text.slice(token.startUtf16, token.endUtf16) ||
            !validBox(token.box, evidence.raster.widthPixels, evidence.raster.heightPixels) ||
            !containsBox(line.box as unknown as RecordValue, token.box as unknown as RecordValue) || typeof token.needsReview !== "boolean") {
          return { ok: false, code: "invalid-canonical-ocr-token", message: "Un token OCR contiene ID, offsets, extracto o geometría inválidos." };
        }
        if (token.rawScore !== undefined && !validScore(token.rawScore)) {
          return { ok: false, code: "invalid-canonical-ocr-token-score", message: "La puntuación bruta de un token es inválida." };
        }
        if (token.calibratedConfidence !== undefined) {
          const confidence = token.calibratedConfidence;
          if (!isRecord(confidence) || !finite(confidence.value) || confidence.value < 0 || confidence.value > 1 ||
              !isRecord(confidence.profile) || !validCalibration(confidence.profile)) {
            return { ok: false, code: "invalid-canonical-ocr-token-calibration", message: "La calibración de un token es inválida." };
          }
          const registered = calibrationById.get(confidence.profile.id);
          if (!registered || !equalCalibration(registered, confidence.profile)) {
            return { ok: false, code: "unregistered-canonical-ocr-token-calibration", message: "La calibración de token no coincide con el registro de la página." };
          }
          if (block.languageTag !== undefined && registered.languageTag.toLowerCase() !== String(block.languageTag).toLowerCase()) {
            return { ok: false, code: "ocr-token-calibration-language-mismatch", message: "La calibración del token no coincide con el idioma declarado del bloque." };
          }
        }
        if (token.needsReview) hasReviewFlag = true;
        tokenIds.add(token.id);
        previousTokenEnd = token.endUtf16 - line.startUtf16;
      }
      if (line.calibratedConfidence === undefined && (line as RecordValue).calibratedConfidence !== undefined) {
        return { ok: false, code: "invalid-canonical-ocr-line-calibration", message: "La confianza calibrada de la línea no es válida." };
      }
      tokenCount += line.tokens.length;
      lineCount++;
      lineIds.add(line.id);
      if (lineIndex > 0) reconstructedBlockText += "\n";
      reconstructedBlockText += line.text;
      lineCursor = line.endUtf16;
      previousLineOrder = line.order;
    }
    if (reconstructedBlockText !== block.text || lineCursor !== block.endUtf16) {
      return { ok: false, code: "canonical-ocr-block-reconstruction-mismatch", message: "Las líneas no reconstruyen exactamente el bloque OCR." };
    }
    if (block.needsReview) hasReviewFlag = true;
    cursor = block.endUtf16;
  }
  if (evidence.blocks.length > 0 && cursor !== evidence.text.length) {
    return { ok: false, code: "canonical-ocr-page-reconstruction-mismatch", message: "Los bloques OCR no reconstruyen toda la página." };
  }
  if (evidence.blocks.length === 0 && evidence.text.length !== 0) {
    return { ok: false, code: "orphaned-ocr-page-text", message: "La página contiene texto sin bloques de procedencia." };
  }

  if (lineCount > MAX_LOCAL_OCR_LINES || tokenCount > MAX_LOCAL_OCR_TOKENS ||
      evidence.integrity.blockCount !== evidence.blocks.length ||
      evidence.integrity.lineCount !== lineCount ||
      evidence.integrity.tokenCount !== tokenCount ||
      evidence.integrity.possibleDigitalDuplicates !== exactDuplicateLines ||
      evidence.integrity.reviewRequiredCount > evidence.blocks.length + lineCount + tokenCount ||
      ((evidence.integrity.reviewRequiredCount > 0) !== hasReviewFlag)) {
    return { ok: false, code: "ocr-evidence-integrity-mismatch", message: "Las métricas de bloques, líneas, tokens o revisión no coinciden con la evidencia." };
  }

  return { ok: true, value: { evidence, lines: lineCount, tokens: tokenCount, calibrationById } };
}

export function profileLocalOcrPageWritingSystems(
  input: unknown,
  limits?: LocalOcrScriptProfileLimits
): CanonicalLocalOcrScriptProfileOutcome {
  const validated = validateEvidence(input);
  if (!validated.ok) return failure("rejected", validated.code, validated.message);
  const limitsResult = resolveLimits(limits);
  if (!limitsResult.ok) {
    return failure("rejected", "invalid-local-ocr-script-profile-limits", "Los límites deben ser enteros no negativos y no superar los máximos.");
  }

  const evidence = validated.value.evidence;
  const limitsValue = limitsResult.limits;
  const blocks: CanonicalLocalOcrBlockScriptProfile[] = [];
  const omissions: Omission[] = [];
  let omittedOmissionDetails = 0;
  let attemptedBlocks = 0;
  let attemptedLines = 0;
  let attemptedTokens = 0;
  let omittedBlocks = 0;
  let omittedLines = 0;
  let omittedTokens = 0;
  let profiledBlockTextUnitsUtf16 = 0;
  let profiledLineTextUnitsUtf16 = 0;
  let profiledTokenTextUnitsUtf16 = 0;
  let totalAnalyzedTextUnitsUtf16 = 0;
  let letterCount = 0;
  let codePointCount = 0;
  let unclassifiedLetterCount = 0;
  let ltrLetterCount = 0;
  let rtlLetterCount = 0;
  let bidiControlCount = 0;
  let blocksWithLetters = 0;
  let blocksWithoutLetters = 0;
  let blocksPartiallyDetermined = 0;
  let blocksUnclassified = 0;
  let firstStrong: "ltr" | "rtl" | "none" = "none";
  const scriptCounts = new Map<UnicodeScriptCode, ScriptCount>();
  let remainingTextUnits = limitsValue.maxTotalAnalyzedTextUnits;

  const addOmission = (omission: Omission) => {
    if (omissions.length < MAX_LOCAL_OCR_SCRIPT_PROFILE_OMISSIONS) omissions.push(Object.freeze(omission));
    else omittedOmissionDetails++;
  };
  const profile = (id: string, start: number, text: string): ScriptProfileComplete | null =>
    profileText(evidence, id, start, text);
  const spend = (text: string): boolean => {
    if (text.length > remainingTextUnits) return false;
    remainingTextUnits -= text.length;
    totalAnalyzedTextUnitsUtf16 += text.length;
    return true;
  };
  const addAggregate = (profileValue: ScriptProfileComplete) => {
    const writing = profileValue.writingSystem;
    const direction = profileValue.direction;
    letterCount += writing.letterCount;
    codePointCount += writing.codePointCount;
    unclassifiedLetterCount += writing.unclassifiedLetterCount;
    ltrLetterCount += direction.ltrLetterCount;
    rtlLetterCount += direction.rtlLetterCount;
    bidiControlCount += direction.bidiControlCount;
    if (writing.letterCount > 0) blocksWithLetters++;
    else blocksWithoutLetters++;
    if (direction.flow === "partially-determined") blocksPartiallyDetermined++;
    if (direction.flow === "unclassified") blocksUnclassified++;
    if (firstStrong === "none" && direction.firstStrong !== "none") firstStrong = direction.firstStrong;
    for (const script of writing.scripts) {
      const current = scriptCounts.get(script.code);
      if (current) current.count += script.count;
      else scriptCounts.set(script.code, { count: script.count, direction: script.direction });
    }
  };

  for (const block of evidence.blocks) {
    let blockOmissionReason: Omission["reason"] | null = null;
    if (attemptedBlocks >= limitsValue.maxBlocks) blockOmissionReason = "block-budget-exceeded";
    else {
      attemptedBlocks++;
      if (block.text.length > MAX_SCRIPT_PROFILE_TEXT_UNITS || !spend(block.text)) {
        blockOmissionReason = "text-budget-exceeded";
      }
    }
    if (blockOmissionReason !== null) {
      omittedBlocks++;
      omittedLines += block.lines.length;
      omittedTokens += block.lines.reduce((sum, line) => sum + line.tokens.length, 0);
      addOmission({ level: "block", blockId: block.id, reason: blockOmissionReason });
      for (const line of block.lines) {
        addOmission({ level: "line", blockId: block.id, lineId: line.id, reason: "parent-block-not-profiled" });
        for (const token of line.tokens) {
          addOmission({ level: "token", blockId: block.id, lineId: line.id, itemId: token.id, reason: "parent-block-not-profiled" });
        }
      }
      continue;
    }
    const blockProfile = profile(block.id, block.startUtf16, block.text);
    if (!blockProfile) {
      omittedBlocks++;
      omittedLines += block.lines.length;
      omittedTokens += block.lines.reduce((sum, line) => sum + line.tokens.length, 0);
      addOmission({ level: "block", blockId: block.id, reason: "profile-unavailable" });
      continue;
    }
    profiledBlockTextUnitsUtf16 += block.text.length;
    addAggregate(blockProfile);
    const lines: CanonicalLocalOcrLineScriptProfile[] = [];
    let omittedLineCount = 0;
    let omittedTokenCountForBlock = 0;
    for (const line of block.lines) {
      let lineReason: Omission["reason"] | null = null;
      if (attemptedLines >= limitsValue.maxLines) lineReason = "line-budget-exceeded";
      else {
        attemptedLines++;
        if (line.text.length > MAX_SCRIPT_PROFILE_TEXT_UNITS || !spend(line.text)) lineReason = "text-budget-exceeded";
      }
      if (lineReason !== null) {
        omittedLines++;
        omittedLineCount++;
        omittedTokens += line.tokens.length;
        omittedTokenCountForBlock += line.tokens.length;
        addOmission({ level: "line", blockId: block.id, lineId: line.id, reason: lineReason });
        for (const token of line.tokens) {
          addOmission({ level: "token", blockId: block.id, lineId: line.id, itemId: token.id, reason: "parent-line-not-profiled" });
        }
        continue;
      }
      const lineProfile = profile(line.id, line.startUtf16, line.text);
      if (!lineProfile) {
        omittedLines++;
        omittedLineCount++;
        omittedTokens += line.tokens.length;
        omittedTokenCountForBlock += line.tokens.length;
        addOmission({ level: "line", blockId: block.id, lineId: line.id, reason: "profile-unavailable" });
        continue;
      }
      profiledLineTextUnitsUtf16 += line.text.length;
      const tokens: CanonicalLocalOcrTokenScriptProfile[] = [];
      let omittedTokenCountForLine = 0;
      for (const token of line.tokens) {
        let tokenReason: Omission["reason"] | null = null;
        if (attemptedTokens >= limitsValue.maxTokens) tokenReason = "token-budget-exceeded";
        else {
          attemptedTokens++;
          if (token.text.length > MAX_SCRIPT_PROFILE_TEXT_UNITS || !spend(token.text)) tokenReason = "text-budget-exceeded";
        }
        if (tokenReason !== null) {
          omittedTokens++;
          omittedTokenCountForLine++;
          omittedTokenCountForBlock++;
          addOmission({ level: "token", blockId: block.id, lineId: line.id, itemId: token.id, reason: tokenReason });
          continue;
        }
        const tokenProfile = profile(token.id, token.startUtf16, token.text);
        if (!tokenProfile) {
          omittedTokens++;
          omittedTokenCountForLine++;
          omittedTokenCountForBlock++;
          addOmission({ level: "token", blockId: block.id, lineId: line.id, itemId: token.id, reason: "profile-unavailable" });
          continue;
        }
        profiledTokenTextUnitsUtf16 += token.text.length;
        tokens.push(Object.freeze({
          id: token.id,
          startUtf16: token.startUtf16,
          endUtf16: token.endUtf16,
          text: token.text,
          excerpt: token.excerpt,
          box: { ...token.box },
          ...(token.rawScore ? { rawScore: { ...token.rawScore } } : {}),
          ...(token.calibratedConfidence ? {
            calibratedConfidence: {
              value: token.calibratedConfidence.value,
              profile: { ...token.calibratedConfidence.profile }
            }
          } : {}),
          needsReview: token.needsReview,
          profile: tokenProfile
        }));
      }
      lines.push(Object.freeze({
        id: line.id,
        order: line.order,
        startUtf16: line.startUtf16,
        endUtf16: line.endUtf16,
        text: line.text,
        excerpt: line.excerpt,
        box: { ...line.box },
        ...(line.rawScore ? { rawScore: { ...line.rawScore } } : {}),
        ...(line.calibratedConfidence ? {
          calibratedConfidence: {
            value: line.calibratedConfidence.value,
            profile: { ...line.calibratedConfidence.profile }
          }
        } : {}),
        needsReview: line.needsReview,
        digitalTextMatch: line.digitalTextMatch,
        profile: lineProfile,
        tokens: Object.freeze(tokens.slice()),
        omittedTokenCount: omittedTokenCountForLine
      }));
    }

    blocks.push(Object.freeze({
      id: block.id,
      order: block.order,
      role: block.role,
      startUtf16: block.startUtf16,
      endUtf16: block.endUtf16,
      text: block.text,
      excerpt: block.excerpt,
      box: { ...block.box },
      ...(block.languageTag !== undefined ? { languageTag: block.languageTag } : {}),
      ...(block.scriptTag !== undefined ? { scriptTag: block.scriptTag } : {}),
      ...(block.writingDirection !== undefined ? { writingDirection: block.writingDirection } : {}),
      scriptClaimAssessment: assessScriptClaim(block.scriptTag, blockProfile),
      directionClaimAssessment: assessDirectionClaim(block.writingDirection, blockProfile),
      needsReview: block.needsReview,
      profile: blockProfile,
      lines: Object.freeze(lines.slice()),
      omittedLineCount,
      omittedTokenCount: omittedTokenCountForBlock
    }));
  }

  const scripts = [...scriptCounts.entries()]
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([code, value]) => Object.freeze({ code, count: value.count, direction: value.direction }));
  const blockCoverageComplete = omittedBlocks === 0 && blocks.length === evidence.blocks.length;
  const lineCoverageComplete = omittedLines === 0 && blocks.reduce((sum, block) => sum + block.lines.length, 0) === validated.value.lines;
  const tokenCoverageComplete = omittedTokens === 0 &&
    blocks.reduce((sum, block) => sum + block.lines.reduce((lineSum, line) => lineSum + line.tokens.length, 0), 0) === validated.value.tokens;
  const evidenceCoverageComplete = evidence.status !== "partial" && evidence.omittedRegions === 0;
  const allGranularitiesComplete = blockCoverageComplete && lineCoverageComplete && tokenCoverageComplete && evidenceCoverageComplete;
  const scriptKinds = scripts.length + (unclassifiedLetterCount > 0 ? 1 : 0);
  const writingStatus: CanonicalLocalOcrScriptProfileResult["writingSystem"]["status"] =
    letterCount === 0
      ? (evidence.blocks.length > 0 && blocks.length === 0 ? "not-profiled"
        : allGranularitiesComplete ? "no-letters" : "coverage-incomplete")
      : !blockCoverageComplete || !evidenceCoverageComplete ? "coverage-incomplete"
      : scriptKinds === 0 ? "unclassified"
      : scriptKinds === 1 && unclassifiedLetterCount === 0 ? "single-script"
      : "mixed-script";
  const observedFlow: CanonicalLocalOcrScriptProfileResult["direction"]["observedFlow"] =
    ltrLetterCount > 0 && rtlLetterCount > 0 ? "mixed" :
    unclassifiedLetterCount > 0 && (ltrLetterCount > 0 || rtlLetterCount > 0) ? "partially-determined" :
    rtlLetterCount > 0 ? "rtl" :
    ltrLetterCount > 0 ? "ltr" :
    unclassifiedLetterCount > 0 ? "unclassified" : blockCoverageComplete ? "neutral" : "partially-determined";
  const status: "complete" | "partial" = allGranularitiesComplete ? "complete" : "partial";
  const warnings = [...evidence.warnings];
  if (omittedBlocks > 0) warnings.push("one-or-more-ocr-blocks-were-not-profiled");
  if (omittedLines > 0) warnings.push("one-or-more-ocr-lines-were-not-profiled");
  if (omittedTokens > 0) warnings.push("one-or-more-ocr-tokens-were-not-profiled");
  if (unclassifiedLetterCount > 0) warnings.push("one-or-more-ocr-block-letters-use-unclassified-scripts");

  return Object.freeze(deepFreeze({
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-local-ocr-page-writing-systems",
    status,
    source: {
      schemaVersion: evidence.schemaVersion,
      evidenceStatus: evidence.status,
      projectId: evidence.identity.projectId,
      documentId: evidence.identity.documentId,
      revision: evidence.identity.revision,
      sourcePdf: { ...evidence.sourcePdf },
      page: { ...evidence.page },
      raster: { ...evidence.raster },
      engine: {
        ...evidence.engine,
        requestedLanguageTags: [...evidence.engine.requestedLanguageTags]
      },
      calibrationProfiles: evidence.calibrationProfiles.map(item => ({ ...item })),
      textLengthUtf16: evidence.textLengthUtf16,
      omittedRegions: evidence.omittedRegions,
      warnings: [...evidence.warnings],
      possibleDigitalDuplicates: evidence.integrity.possibleDigitalDuplicates,
      reviewRequiredCount: evidence.integrity.reviewRequiredCount
    },
    language: {
      tag: "und",
      status: "undetermined",
      reason: "unicode-script-profile-does-not-detect-language"
    },
    coverage: {
      sourceBlocks: evidence.blocks.length,
      profiledBlocks: blocks.length,
      omittedBlocks,
      sourceLines: validated.value.lines,
      profiledLines: blocks.reduce((sum, block) => sum + block.lines.length, 0),
      omittedLines,
      sourceTokens: validated.value.tokens,
      profiledTokens: blocks.reduce((sum, block) => sum + block.lines.reduce((lineSum, line) => lineSum + line.tokens.length, 0), 0),
      omittedTokens,
      profiledBlockTextUnitsUtf16,
      profiledLineTextUnitsUtf16,
      profiledTokenTextUnitsUtf16,
      totalAnalyzedTextUnitsUtf16,
      blockCoverageComplete,
      lineCoverageComplete,
      tokenCoverageComplete,
      evidenceCoverageComplete,
      allGranularitiesComplete
    },
    writingSystem: {
      status: writingStatus,
      scripts,
      unclassifiedLetterCount,
      letterCount,
      codePointCount,
      blocksWithLetters,
      blocksWithoutLetters,
      coverageComplete: blockCoverageComplete && evidenceCoverageComplete
    },
    direction: {
      observedFlow,
      firstStrong,
      firstStrongScope: blockCoverageComplete && evidenceCoverageComplete ? "complete-ocr-page" : "profiled-blocks-only",
      ltrLetterCount,
      rtlLetterCount,
      blocksPartiallyDetermined,
      blocksUnclassified,
      bidiControlCount,
      limitation: "first-strong-script-heuristic-not-full-bidi"
    },
    blocks,
    omissions,
    omittedOmissionDetails,
    warnings
  })) as CanonicalLocalOcrScriptProfileOutcome;
}
