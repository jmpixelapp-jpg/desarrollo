import { foldUnicodeCase } from "./unicode-case-fold.js";
/**
 * Optional, evidence-only scoring against a privately loaded character n-gram profile.
 *
 * This module does not assign a language, select a locale, or report probabilities.
 * It validates the exact private profile digest and returns only aggregate scores;
 * source text, normalized text, and literal n-grams are never returned or retained.
 */
import { LANGUAGE_CATALOG, type CataloguedLanguageCode } from "./language-catalog.js";

export const CHARACTER_NGRAM_EVIDENCE_SCHEMA_VERSION = "1.0.0" as const;
export const CHARACTER_NGRAM_EVIDENCE_OPERATION = "score-character-ngram-profile-evidence" as const;
export const DEFAULT_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS = 256 * 1024;
export const MAX_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS = 1024 * 1024;
export const DEFAULT_CHARACTER_NGRAM_EVIDENCE_WINDOWS_PER_ORDER = 16_384;
export const MAX_CHARACTER_NGRAM_EVIDENCE_WINDOWS_PER_ORDER = 65_536;
export const MAX_CHARACTER_NGRAM_PROFILE_JSON_BYTES = 64 * 1024 * 1024;

const MODEL_SCHEMA = "unicode-character-ngram-profile/1.1.0";
const MODEL_TYPE = "hashed-unicode-character-ngram-frequency-profile";
const MODEL_SCOPE = "per-language orthographic character distribution baseline";
const MODEL_NORMALIZATION = "Unicode 18.0.0 NFC followed by Unicode Full Case Folding 18.0.0; Turkic overrides for tr/az";
const MODEL_TOKENIZATION = "Unicode code points; no language-specific word tokenizer";
const MODEL_NGRAM_ORDERS = Object.freeze([1, 2, 3] as const);
const MODEL_NGRAM_WEIGHTS = Object.freeze({ 1: 0.2, 2: 0.3, 3: 0.5 });
const MODEL_PRIVACY_NGRAM_KEYS =
  "SHA-256 of order + NUL + normalized code-point n-gram";
const LANGUAGE_CODES = new Set<string>(LANGUAGE_CATALOG.map(item => item.tag));
const SHA256_HEX = /^[a-f0-9]{64}$/u;

function compareOrdinal(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

const SHA256_INITIAL = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
]);
const SHA256_CONSTANTS = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

export function sha256Utf8(value: string): string {
  if (typeof value !== "string") throw new TypeError("Se requiere texto UTF-8.");
  const input = new TextEncoder().encode(value);
  const paddedLength = Math.ceil((input.length + 9) / 64) * 64;
  const bytes = new Uint8Array(paddedLength);
  bytes.set(input);
  bytes[input.length] = 0x80;
  const view = new DataView(bytes.buffer);
  const bitLength = input.length * 8;
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x1_0000_0000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);

  const state = new Uint32Array(SHA256_INITIAL);
  const words = new Uint32Array(64);
  const rotateRight = (word: number, count: number): number =>
    ((word >>> count) | (word << (32 - count))) >>> 0;

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let index = 0; index < 16; index++) {
      words[index] = view.getUint32(offset + index * 4, false);
    }
    for (let index = 16; index < 64; index++) {
      const x = words[index - 15]!;
      const y = words[index - 2]!;
      const sigma0 = rotateRight(x, 7) ^ rotateRight(x, 18) ^ (x >>> 3);
      const sigma1 = rotateRight(y, 17) ^ rotateRight(y, 19) ^ (y >>> 10);
      words[index] = (words[index - 16]! + sigma0 + words[index - 7]! + sigma1) >>> 0;
    }

    let a = state[0]!, b = state[1]!, c = state[2]!, d = state[3]!;
    let e = state[4]!, f = state[5]!, g = state[6]!, h = state[7]!;
    for (let index = 0; index < 64; index++) {
      const sum1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + choose + SHA256_CONSTANTS[index]! + words[index]!) >>> 0;
      const sum0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + majority) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    state[0] = (state[0]! + a) >>> 0;
    state[1] = (state[1]! + b) >>> 0;
    state[2] = (state[2]! + c) >>> 0;
    state[3] = (state[3]! + d) >>> 0;
    state[4] = (state[4]! + e) >>> 0;
    state[5] = (state[5]! + f) >>> 0;
    state[6] = (state[6]! + g) >>> 0;
    state[7] = (state[7]! + h) >>> 0;
  }
  return [...state].map(word => word.toString(16).padStart(8, "0")).join("");
}

export interface CharacterNgramEvidenceLimits {
  readonly maxTextUnits?: number;
  readonly maxWindowsPerOrder?: number;
  readonly maxProfileJsonBytes?: number;
}

export interface CharacterNgramEvidenceCandidate {
  readonly baseLanguage: CataloguedLanguageCode;
  /** Weighted mean log-likelihood; this is not a probability or confidence. */
  readonly logLikelihoodScore: number | null;
  readonly codePointCount: number;
  readonly perOrder: Readonly<Record<"1" | "2" | "3", {
    readonly meanLogLikelihood: number | null;
    readonly totalWindows: number;
    readonly sampledWindows: number;
    readonly matchedHashedWindows: number;
  }>>;
}

export interface CharacterNgramProfileEvidenceSuccess {
  readonly schemaVersion: typeof CHARACTER_NGRAM_EVIDENCE_SCHEMA_VERSION;
  readonly operation: typeof CHARACTER_NGRAM_EVIDENCE_OPERATION;
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly blockId: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly decision: "not-performed";
  };
  readonly profile: {
    readonly schemaVersion: typeof MODEL_SCHEMA;
    readonly modelSha256: string;
    readonly manifestSha256: string;
    readonly languageCount: number;
    readonly totalTrainingRecords: number;
    readonly trainingRuntime: { readonly node: string; readonly icu: string | null; readonly unicode: string | null };
  };
  readonly scoring: {
    readonly method: "hashed-character-ngram-log-likelihood";
    readonly normalization: typeof MODEL_NORMALIZATION;
    readonly ngramOrders: readonly [1, 2, 3];
    readonly maxWindowsPerOrder: number;
    readonly totalWindows: number;
    readonly sampledWindows: number;
    readonly sampled: boolean;
    readonly profileCoversAllCataloguedLanguages: boolean;
    readonly calibrated: false;
    readonly independentGoldValidation: false;
    readonly probabilitiesProduced: false;
    readonly languageAssignmentProduced: false;
  };
  readonly candidates: readonly CharacterNgramEvidenceCandidate[];
  readonly warnings: readonly string[];
  readonly privacy: {
    readonly sourceTextStored: false;
    readonly sourceTextPrinted: false;
    readonly normalizedTextReturned: false;
    readonly literalNgramsReturned: false;
    readonly outputMustRemainPrivate: true;
  };
}

export interface CharacterNgramProfileEvidenceFailure {
  readonly schemaVersion: typeof CHARACTER_NGRAM_EVIDENCE_SCHEMA_VERSION;
  readonly operation: typeof CHARACTER_NGRAM_EVIDENCE_OPERATION;
  readonly status: "rejected";
  readonly source: null;
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly decision: "not-performed";
  };
  readonly candidates: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}
export type CharacterNgramProfileEvidenceOutcome =
  | CharacterNgramProfileEvidenceSuccess
  | CharacterNgramProfileEvidenceFailure;

export interface CharacterNgramProfileScorerSession {
  readonly status: "ready";
  readonly profile: {
    readonly schemaVersion: string;
    readonly modelSha256: string;
    readonly manifestSha256: string;
    readonly languageCount: number;
    readonly totalTrainingRecords: number;
  };
  /** Scores one source block using the already validated private profile snapshot. */
  scoreBlock(input: unknown): CharacterNgramProfileEvidenceOutcome;
}
export type CharacterNgramProfileScorerCreation =
  | CharacterNgramProfileScorerSession
  | CharacterNgramProfileEvidenceFailure;

type UnknownRecord = Record<string, unknown>;
interface ValidatedOrder {
  readonly order: 1 | 2 | 3;
  readonly totalNgrams: number;
  readonly vocabularySize: number;
  readonly countsBySha256: Readonly<Record<string, number>>;
}
interface ValidatedLanguage {
  readonly languageBase: CataloguedLanguageCode;
  readonly recordCount: number;
  readonly orders: Readonly<Record<"1" | "2" | "3", ValidatedOrder>>;
}
interface ValidatedProfile {
  readonly modelSha256: string;
  readonly manifestSha256: string;
  readonly languageCount: number;
  readonly totalRecords: number;
  readonly alpha: number;
  readonly trainingRuntime: { readonly node: string; readonly icu: string | null; readonly unicode: string | null };
  readonly languages: readonly ValidatedLanguage[];
}

interface PreverifiedProfileJsonDigest {
  /** UTF-8 byte length from the exact JSON string whose SHA-256 was verified. */
  readonly byteLength: number;
  /** SHA-256 of that exact UTF-8 string. */
  readonly sha256: string;
}

const fail = (code: string, message: string): CharacterNgramProfileEvidenceFailure =>
  Object.freeze({
    schemaVersion: CHARACTER_NGRAM_EVIDENCE_SCHEMA_VERSION,
    operation: CHARACTER_NGRAM_EVIDENCE_OPERATION,
    status: "rejected",
    source: null,
    language: Object.freeze({ tag: "und", status: "undetermined", decision: "not-performed" }),
    candidates: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const onlyKeys = (value: UnknownRecord, keys: readonly string[]): boolean =>
  Object.keys(value).every(key => keys.includes(key));
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validId = (value: unknown, maximum = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
const validHash = (value: unknown): value is string =>
  typeof value === "string" && SHA256_HEX.test(value);

function hasWellFormedUtf16(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return false;
  }
  return true;
}

function validateProfile(
  value: unknown,
  expectedSha256: unknown,
  maximumJsonBytes: number,
  preverifiedJson?: PreverifiedProfileJsonDigest
): ValidatedProfile | CharacterNgramProfileEvidenceFailure {
  if (!isRecord(value) || !onlyKeys(value, [
    "schemaVersion", "modelType", "modelScope", "normalization", "normalizationRuntime",
    "tokenization", "ngramOrders", "smoothing", "totalRecords", "languageCount",
    "manifestSha256", "languages", "privacy", "limitations"
  ])) return fail("invalid-profile-shape", "El perfil contiene campos no admitidos o no es un objeto.");

  if (!validHash(expectedSha256)) {
    return fail("invalid-profile-digest", "Se requiere el SHA-256 esperado del artefacto privado.");
  }
  let actualSha256: string;
  if (preverifiedJson !== undefined) {
    // Only the private JSON factory supplies this metadata, after verifying the
    // exact raw UTF-8 digest and proving canonical JSON equality. The object API
    // still serializes and hashes its caller-owned value in this validator.
    if (!safeInteger(preverifiedJson.byteLength) || preverifiedJson.byteLength < 0) {
      return fail("invalid-profile-json", "La longitud UTF-8 prevalidada del perfil no es válida.");
    }
    if (preverifiedJson.byteLength > maximumJsonBytes) {
      return fail("profile-size-exceeded", "El perfil supera el presupuesto de bytes admitido.");
    }
    if (!validHash(preverifiedJson.sha256) || preverifiedJson.sha256 !== expectedSha256) {
      return fail("profile-digest-mismatch", "La huella prevalidada no coincide con el digest esperado.");
    }
    actualSha256 = preverifiedJson.sha256;
  } else {
    let serialized: string;
    try { serialized = JSON.stringify(value, null, 2) + "\n"; }
    catch { return fail("invalid-profile-json", "El perfil no se puede serializar como JSON determinista."); }
    if (new TextEncoder().encode(serialized).byteLength > maximumJsonBytes) {
      return fail("profile-size-exceeded", "El perfil supera el presupuesto de bytes admitido.");
    }
    actualSha256 = sha256Utf8(serialized);
    if (actualSha256 !== expectedSha256) {
      return fail("profile-digest-mismatch", "El SHA-256 no coincide con el artefacto de perfil suministrado.");
    }
  }

  if (value.schemaVersion !== MODEL_SCHEMA || value.modelType !== MODEL_TYPE ||
      value.modelScope !== MODEL_SCOPE || value.normalization !== MODEL_NORMALIZATION ||
      value.tokenization !== MODEL_TOKENIZATION ||
      !isRecord(value.normalizationRuntime) ||
      !onlyKeys(value.normalizationRuntime, ["node", "icu", "unicode"]) ||
      !validId(value.normalizationRuntime.node, 128) ||
      !(value.normalizationRuntime.icu === null || validId(value.normalizationRuntime.icu, 128)) ||
      !(value.normalizationRuntime.unicode === null || validId(value.normalizationRuntime.unicode, 128))) {
    return fail("unsupported-profile-contract", "La versión, normalización o procedencia runtime del perfil no está admitida.");
  }
  if (!Array.isArray(value.ngramOrders) || value.ngramOrders.length !== 3 ||
      value.ngramOrders.some((item, index) => item !== MODEL_NGRAM_ORDERS[index]) ||
      !isRecord(value.smoothing) || !onlyKeys(value.smoothing, ["method", "alpha"]) ||
      value.smoothing.method !== "additive" || typeof value.smoothing.alpha !== "number" ||
      !Number.isFinite(value.smoothing.alpha) || value.smoothing.alpha <= 0 || value.smoothing.alpha > 10) {
    return fail("invalid-profile-scoring-contract", "Los órdenes n-grama o el suavizado del perfil no son válidos.");
  }
  if (!safeInteger(value.totalRecords) || value.totalRecords < 1 ||
      !safeInteger(value.languageCount) || value.languageCount < 1 || value.languageCount > LANGUAGE_CATALOG.length ||
      !Array.isArray(value.languages) || value.languages.length !== value.languageCount ||
      !validHash(value.manifestSha256)) {
    return fail("invalid-profile-coverage", "El perfil no tiene conteos, idiomas o manifiesto válidos.");
  }
  if (!isRecord(value.privacy) || !onlyKeys(value.privacy, [
    "rawSentencesStored", "rawSentencesPrinted", "ngramStringsStored", "ngramKeys", "outputMustRemainPrivate"
  ]) || value.privacy.rawSentencesStored !== false ||
      value.privacy.rawSentencesPrinted !== false || value.privacy.ngramStringsStored !== false ||
      value.privacy.ngramKeys !== MODEL_PRIVACY_NGRAM_KEYS || value.privacy.outputMustRemainPrivate !== true) {
    return fail("profile-privacy-contract-failed", "El perfil no demuestra el contrato privado de ausencia de frases y n-gramas literales.");
  }
  if (!Array.isArray(value.limitations) || value.limitations.length < 1 ||
      !value.limitations.every(item => validId(item, 2048))) {
    return fail("invalid-profile-limitations", "El perfil debe declarar sus limitaciones.");
  }

  const seenLanguages = new Set<string>();
  const languages: ValidatedLanguage[] = [];
  let recordsTotal = 0;
  for (const raw of value.languages) {
    if (!isRecord(raw) || !onlyKeys(raw, [
      "languageBase", "sourceLanguageCodes", "sources", "licenses",
      "recordCount", "totalCodePoints", "orders"
    ]) || typeof raw.languageBase !== "string" || !LANGUAGE_CODES.has(raw.languageBase) ||
        seenLanguages.has(raw.languageBase) ||
        !Array.isArray(raw.sourceLanguageCodes) || raw.sourceLanguageCodes.length < 1 ||
        !raw.sourceLanguageCodes.every(item => typeof item === "string" && /^[a-z]{3,4}$/u.test(item)) ||
        new Set(raw.sourceLanguageCodes).size !== raw.sourceLanguageCodes.length ||
        !Array.isArray(raw.sources) || raw.sources.length < 1 ||
        !raw.sources.every(item => validId(item, 256)) ||
        !isRecord(raw.licenses) || !safeInteger(raw.recordCount) || raw.recordCount < 1 ||
        !safeInteger(raw.totalCodePoints) || raw.totalCodePoints < 1 ||
        !isRecord(raw.orders) || !onlyKeys(raw.orders, ["1", "2", "3"])) {
      return fail("invalid-profile-language-entry", "Un idioma del perfil tiene metadatos inválidos o repetidos.");
    }
    let licenseRecords = 0;
    for (const [license, count] of Object.entries(raw.licenses)) {
      if (!validId(license, 128) || !safeInteger(count) || count < 1) {
        return fail("invalid-profile-license-count", "El recuento de licencias de un idioma no es válido.");
      }
      licenseRecords += count;
    }
    if (licenseRecords !== raw.recordCount) {
      return fail("profile-license-count-mismatch", "Las licencias no cubren exactamente los registros del idioma.");
    }

    const orders = {} as Record<"1" | "2" | "3", ValidatedOrder>;
    let previousTotal = Number.MAX_SAFE_INTEGER;
    for (const order of MODEL_NGRAM_ORDERS) {
      const key = String(order) as "1" | "2" | "3";
      const item = raw.orders[key];
      if (!isRecord(item) || !onlyKeys(item, ["order", "totalNgrams", "vocabularySize", "countsBySha256"]) ||
          item.order !== order || !safeInteger(item.totalNgrams) || item.totalNgrams < 0 ||
          !safeInteger(item.vocabularySize) || item.vocabularySize < 0 ||
          item.vocabularySize > item.totalNgrams || !isRecord(item.countsBySha256) ||
          Object.keys(item.countsBySha256).length !== item.vocabularySize ||
          item.totalNgrams > previousTotal) {
        return fail("invalid-profile-ngram-order", "Una tabla n-grama tiene órdenes o cantidades inconsistentes.");
      }
      let countTotal = 0;
      const counts: Record<string, number> = Object.create(null) as Record<string, number>;
      for (const [digest, count] of Object.entries(item.countsBySha256)) {
        if (!validHash(digest) || !safeInteger(count) || count < 1) {
          return fail("invalid-profile-ngram-count", "Una tabla n-grama contiene hashes o conteos inválidos.");
        }
        counts[digest] = count;
        countTotal += count;
      }
      if (countTotal !== item.totalNgrams || item.totalNgrams > raw.totalCodePoints ||
          (order === 1 && item.totalNgrams !== raw.totalCodePoints)) {
        return fail("profile-ngram-total-mismatch", "El total n-grama no coincide con los conteos de código del idioma.");
      }
      orders[key] = Object.freeze({
        order,
        totalNgrams: item.totalNgrams,
        vocabularySize: item.vocabularySize,
        countsBySha256: Object.freeze(counts)
      });
      previousTotal = item.totalNgrams;
    }
    seenLanguages.add(raw.languageBase);
    recordsTotal += raw.recordCount;
    languages.push(Object.freeze({
      languageBase: raw.languageBase as CataloguedLanguageCode,
      recordCount: raw.recordCount,
      orders: Object.freeze(orders)
    }));
  }
  if (recordsTotal !== value.totalRecords) {
    return fail("profile-record-total-mismatch", "El total de registros no coincide con la suma por idioma.");
  }
  return Object.freeze({
    modelSha256: actualSha256,
    manifestSha256: value.manifestSha256,
    languageCount: value.languageCount,
    totalRecords: value.totalRecords,
    alpha: value.smoothing.alpha,
    trainingRuntime: Object.freeze({
      node: value.normalizationRuntime.node,
      icu: value.normalizationRuntime.icu,
      unicode: value.normalizationRuntime.unicode
    }),
    languages: Object.freeze(languages)
  });
}

interface PreparedOrder {
  readonly totalWindows: number;
  readonly hashes: readonly string[];
}
interface PreparedText {
  readonly codePointCount: number;
  readonly orders: Readonly<Record<"1" | "2" | "3", PreparedOrder>>;
}

function prepareText(value: string, maximumWindows: number): PreparedText {
  const characters = Array.from(value);
  const hashCache = new Map<string, string>();
  const orders = {} as Record<"1" | "2" | "3", PreparedOrder>;
  for (const order of MODEL_NGRAM_ORDERS) {
    const totalWindows = Math.max(0, characters.length - order + 1);
    const sampleCount = Math.min(totalWindows, maximumWindows);
    const hashes: string[] = [];
    for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex++) {
      const index = Math.floor(sampleIndex * totalWindows / sampleCount);
      const gram = characters.slice(index, index + order).join("");
      const cacheKey = String(order) + "\u0000" + gram;
      let digest = hashCache.get(cacheKey);
      if (digest === undefined) {
        digest = sha256Utf8(cacheKey);
        hashCache.set(cacheKey, digest);
      }
      hashes.push(digest);
    }
    orders[String(order) as "1" | "2" | "3"] = Object.freeze({ totalWindows, hashes: Object.freeze(hashes) });
  }
  return Object.freeze({ codePointCount: characters.length, orders: Object.freeze(orders) });
}

function parseLimits(value: unknown): {
  readonly maxTextUnits: number;
  readonly maxWindowsPerOrder: number;
  readonly maxProfileJsonBytes: number;
} | null {
  if (value === undefined) {
    return Object.freeze({
      maxTextUnits: DEFAULT_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS,
      maxWindowsPerOrder: DEFAULT_CHARACTER_NGRAM_EVIDENCE_WINDOWS_PER_ORDER,
      maxProfileJsonBytes: MAX_CHARACTER_NGRAM_PROFILE_JSON_BYTES
    });
  }
  if (!isRecord(value) || !onlyKeys(value, ["maxTextUnits", "maxWindowsPerOrder", "maxProfileJsonBytes"])) return null;
  const maxTextUnits = value.maxTextUnits ?? DEFAULT_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS;
  const maxWindowsPerOrder = value.maxWindowsPerOrder ?? DEFAULT_CHARACTER_NGRAM_EVIDENCE_WINDOWS_PER_ORDER;
  const maxProfileJsonBytes = value.maxProfileJsonBytes ?? MAX_CHARACTER_NGRAM_PROFILE_JSON_BYTES;
  if (!safeInteger(maxTextUnits) || maxTextUnits < 1 || maxTextUnits > MAX_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS ||
      !safeInteger(maxWindowsPerOrder) || maxWindowsPerOrder < 1 ||
      maxWindowsPerOrder > MAX_CHARACTER_NGRAM_EVIDENCE_WINDOWS_PER_ORDER ||
      !safeInteger(maxProfileJsonBytes) || maxProfileJsonBytes < 1 ||
      maxProfileJsonBytes > MAX_CHARACTER_NGRAM_PROFILE_JSON_BYTES) return null;
  return Object.freeze({ maxTextUnits, maxWindowsPerOrder, maxProfileJsonBytes });
}

/** Scores one block against a verified private profile without assigning a language. */
function scoreCharacterNgramProfileEvidenceUnchecked(input: unknown): CharacterNgramProfileEvidenceOutcome {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "blockId", "startUtf16",
    "text", "profile", "profileSha256", "limits"
  ])) return fail("invalid-input", "La entrada contiene campos no admitidos o no es un objeto.");

  const { projectId, documentId, revision, blockId, startUtf16, text, profile, profileSha256 } = input;
  if (!validId(projectId) || !validId(documentId) || !validId(blockId, 2048) ||
      !safeInteger(revision) || revision < 0 || !safeInteger(startUtf16) || startUtf16 < 0 ||
      !Number.isSafeInteger(startUtf16 + (typeof text === "string" ? text.length : 0)) ||
      typeof text !== "string" || text.length === 0 || !hasWellFormedUtf16(text)) {
    return fail("invalid-source", "Se requieren identidad, offsets UTF-16 y texto Unicode válido.");
  }
  const limits = parseLimits(input.limits);
  if (!limits) return fail("invalid-limits", "Los presupuestos exceden los máximos admitidos.");
  if (text.length > limits.maxTextUnits) {
    return fail("text-budget-exceeded", "El bloque supera el presupuesto UTF-16 de puntuación n-grama.");
  }

  const validated = validateProfile(profile, profileSha256, limits.maxProfileJsonBytes);
  if ("status" in validated) return validated;
  return scoreValidatedProfileBlock({ projectId, documentId, revision, blockId, startUtf16, text }, validated, limits);
}

function scoreValidatedProfileBlock(
  input: unknown,
  validated: ValidatedProfile,
  limits: NonNullable<ReturnType<typeof parseLimits>>
): CharacterNgramProfileEvidenceOutcome {
  if (!isRecord(input) || !onlyKeys(input, ["projectId", "documentId", "revision", "blockId", "startUtf16", "text"])) {
    return fail("invalid-input", "La entrada del bloque contiene campos no admitidos o no es un objeto.");
  }
  const { projectId, documentId, revision, blockId, startUtf16, text } = input;
  if (!validId(projectId) || !validId(documentId) || !validId(blockId, 2048) ||
      !safeInteger(revision) || revision < 0 || !safeInteger(startUtf16) || startUtf16 < 0 ||
      !Number.isSafeInteger(startUtf16 + (typeof text === "string" ? text.length : 0)) ||
      typeof text !== "string" || text.length === 0 || !hasWellFormedUtf16(text)) {
    return fail("invalid-source", "Se requieren identidad, offsets UTF-16 y texto Unicode válido.");
  }
  if (text.length > limits.maxTextUnits) {
    return fail("text-budget-exceeded", "El bloque supera el presupuesto UTF-16 de puntuación n-grama.");
  }

  // The profile has at most two normalization modes: default and Turkic.
  // Reuse each prepared text across all languages in that mode, avoiding up
  // to 30 full NFC/case-fold passes for every incremental editor fragment.
  const preparedByMode = new Map<"default" | "turkic", PreparedText>();
  const candidates: CharacterNgramEvidenceCandidate[] = [];
  let totalWindows = 0;
  let sampledWindows = 0;
  for (const language of validated.languages) {
    const mode: "default" | "turkic" = language.languageBase === "tr" ? "turkic" : "default";
    let prepared = preparedByMode.get(mode);
    if (prepared === undefined) {
      const normalized = foldUnicodeCase(text, mode);
      prepared = prepareText(normalized, limits.maxWindowsPerOrder);
      preparedByMode.set(mode, prepared);
    }
    const perOrder = {} as Record<"1" | "2" | "3", {
      readonly meanLogLikelihood: number | null;
      readonly totalWindows: number;
      readonly sampledWindows: number;
      readonly matchedHashedWindows: number;
    }>;
    let weightedTotal = 0;
    let weightTotal = 0;
    let languageTotalWindows = 0;
    let languageSampledWindows = 0;
    for (const order of MODEL_NGRAM_ORDERS) {
      const key = String(order) as "1" | "2" | "3";
      const windows = prepared.orders[key];
      const counts = language.orders[key];
      const denominator = counts.totalNgrams + validated.alpha * (counts.vocabularySize + 1);
      let logTotal = 0;
      let matchedHashedWindows = 0;
      for (const digest of windows.hashes) {
        const count = counts.countsBySha256[digest] ?? 0;
        if (count > 0) matchedHashedWindows++;
        logTotal += Math.log((count + validated.alpha) / denominator);
      }
      const meanLogLikelihood = windows.hashes.length > 0 ? logTotal / windows.hashes.length : null;
      perOrder[key] = Object.freeze({
        meanLogLikelihood,
        totalWindows: windows.totalWindows,
        sampledWindows: windows.hashes.length,
        matchedHashedWindows
      });
      if (meanLogLikelihood !== null) {
        weightedTotal += meanLogLikelihood * MODEL_NGRAM_WEIGHTS[order];
        weightTotal += MODEL_NGRAM_WEIGHTS[order];
      }
      languageTotalWindows += windows.totalWindows;
      languageSampledWindows += windows.hashes.length;
    }
    totalWindows += languageTotalWindows;
    sampledWindows += languageSampledWindows;
    candidates.push(Object.freeze({
      baseLanguage: language.languageBase,
      logLikelihoodScore: weightTotal > 0 ? weightedTotal / weightTotal : null,
      codePointCount: prepared.codePointCount,
      perOrder: Object.freeze(perOrder)
    }));
  }
  candidates.sort((left, right) =>
    (right.logLikelihoodScore ?? Number.NEGATIVE_INFINITY) -
      (left.logLikelihoodScore ?? Number.NEGATIVE_INFINITY) ||
    compareOrdinal(left.baseLanguage, right.baseLanguage)
  );
  const sampled = candidates.some(candidate =>
    MODEL_NGRAM_ORDERS.some(order =>
      candidate.perOrder[String(order) as "1" | "2" | "3"].sampledWindows <
        candidate.perOrder[String(order) as "1" | "2" | "3"].totalWindows
    )
  );
  const profileCoversAllCataloguedLanguages = validated.languageCount === LANGUAGE_CATALOG.length;
  const warnings = [
    "Los puntajes son log-verosimilitudes ortográficas, no probabilidades, confianza ni detección calibrada.",
    "Los perfiles se entrenan con distribución de caracteres; no aportan análisis semántico, sintáctico ni morfológico.",
    "La selección de idioma y la reasignación del locale no se ejecutan.",
    "La normalización usa NFC y Full Case Folding propios con datos Unicode 18.0.0; la paridad Node/browser/WebView/Electron sigue pendiente de verificación."
  ];
  if (sampled) warnings.push("Se usó muestreo uniforme determinista de ventanas n-grama; la puntuación es parcial.");
  if (!profileCoversAllCataloguedLanguages) {
    warnings.push("El perfil sólo cubre " + validated.languageCount + "/" + LANGUAGE_CATALOG.length + " idiomas del catálogo; no compara los idiomas ausentes.");
  }
  return Object.freeze({
    schemaVersion: CHARACTER_NGRAM_EVIDENCE_SCHEMA_VERSION,
    operation: CHARACTER_NGRAM_EVIDENCE_OPERATION,
    status: sampled || !profileCoversAllCataloguedLanguages ? "partial" : "complete",
    source: Object.freeze({
      projectId,
      documentId,
      revision,
      blockId,
      startUtf16,
      endUtf16: startUtf16 + text.length,
      textLengthUtf16: text.length
    }),
    language: Object.freeze({ tag: "und", status: "undetermined", decision: "not-performed" }),
    profile: Object.freeze({
      schemaVersion: MODEL_SCHEMA,
      modelSha256: validated.modelSha256,
      manifestSha256: validated.manifestSha256,
      languageCount: validated.languageCount,
      totalTrainingRecords: validated.totalRecords,
      trainingRuntime: validated.trainingRuntime
    }),
    scoring: Object.freeze({
      method: "hashed-character-ngram-log-likelihood",
      normalization: MODEL_NORMALIZATION,
      ngramOrders: MODEL_NGRAM_ORDERS,
      maxWindowsPerOrder: limits.maxWindowsPerOrder,
      totalWindows,
      sampledWindows,
      sampled,
      profileCoversAllCataloguedLanguages,
      calibrated: false,
      independentGoldValidation: false,
      probabilitiesProduced: false,
      languageAssignmentProduced: false
    }),
    candidates: Object.freeze(candidates),
    warnings: Object.freeze(warnings),
    privacy: Object.freeze({
      sourceTextStored: false,
      sourceTextPrinted: false,
      normalizedTextReturned: false,
      literalNgramsReturned: false,
      outputMustRemainPrivate: true
    })
  });
}

/**
 * Cross-platform adapter for the exact private JSON artifact emitted by the
 * trainer. It checks the file-content digest before parsing and delegates to
 * the same schema/privacy validator used by the object API.
 */
function scoreCharacterNgramProfileJsonEvidenceUnchecked(input: unknown): CharacterNgramProfileEvidenceOutcome {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "blockId", "startUtf16",
    "text", "profileJson", "profileSha256", "limits"
  ])) return fail("invalid-input", "La entrada JSON contiene campos no admitidos o no es un objeto.");

  const profileJson = input.profileJson;
  if (typeof profileJson !== "string" || !hasWellFormedUtf16(profileJson)) {
    return fail("invalid-profile-json", "El artefacto del perfil debe ser JSON UTF-16 válido.");
  }
  const byteLength = new TextEncoder().encode(profileJson).byteLength;
  if (byteLength > MAX_CHARACTER_NGRAM_PROFILE_JSON_BYTES) {
    return fail("profile-size-exceeded", "El artefacto JSON supera el máximo de 64 MiB.");
  }
  if (!validHash(input.profileSha256) || sha256Utf8(profileJson) !== input.profileSha256) {
    return fail("profile-digest-mismatch", "La huella SHA-256 no coincide con el contenido exacto del JSON privado.");
  }

  let profile: unknown;
  try {
    profile = JSON.parse(profileJson) as unknown;
  } catch {
    return fail("invalid-profile-json", "El artefacto privado no contiene JSON válido.");
  }
  let canonicalJson: string;
  try {
    canonicalJson = JSON.stringify(profile, null, 2) + "\n";
  } catch {
    return fail("invalid-profile-json", "El perfil no se puede validar como JSON canónico.");
  }
  if (canonicalJson !== profileJson) {
    return fail("profile-json-not-canonical", "El JSON debe conservar el formato canónico emitido por el entrenador.");
  }

  return scoreCharacterNgramProfileEvidence({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    blockId: input.blockId,
    startUtf16: input.startUtf16,
    text: input.text,
    profile,
    profileSha256: input.profileSha256,
    ...(input.limits === undefined ? {} : { limits: input.limits })
  });
}


function createCharacterNgramProfileSession(
  validated: ValidatedProfile,
  limits: NonNullable<ReturnType<typeof parseLimits>>
): CharacterNgramProfileScorerSession {
  const profileSummary = Object.freeze({
    schemaVersion: MODEL_SCHEMA,
    modelSha256: validated.modelSha256,
    manifestSha256: validated.manifestSha256,
    languageCount: validated.languageCount,
    totalTrainingRecords: validated.totalRecords
  });
  return Object.freeze({
    status: "ready" as const,
    profile: profileSummary,
    scoreBlock: (blockInput: unknown): CharacterNgramProfileEvidenceOutcome => {
      try {
        return scoreValidatedProfileBlock(blockInput, validated, limits);
      } catch {
        return fail("invalid-input", "El bloque no pudo inspeccionarse de forma segura.");
      }
    }
  });
}

function createCharacterNgramProfileScorerUnchecked(input: unknown): CharacterNgramProfileScorerCreation {
  if (!isRecord(input) || !onlyKeys(input, ["profile", "profileSha256", "limits"])) {
    return fail("invalid-input", "La entrada de creación del scorer contiene campos no admitidos.");
  }
  const limits = parseLimits(input.limits);
  if (!limits) return fail("invalid-limits", "Los presupuestos exceden los máximos admitidos.");
  const validated = validateProfile(input.profile, input.profileSha256, limits.maxProfileJsonBytes);
  if ("status" in validated) return validated;
  return createCharacterNgramProfileSession(validated, limits);
}

/**
 * Validates a private profile once and returns an in-memory scoring session.
 * Reuse scoreBlock for incremental editor fragments; the original caller-owned
 * profile object is never consulted again after this function returns.
 */
export function createCharacterNgramProfileScorer(
  input: unknown
): CharacterNgramProfileScorerCreation {
  try {
    return createCharacterNgramProfileScorerUnchecked(input);
  } catch {
    return fail("invalid-input", "El perfil privado no pudo inspeccionarse de forma segura.");
  }
}

/**
 * Creates a reusable scorer directly from the exact private JSON artifact.
 * The raw UTF-8 digest and canonical serialization are checked before a
 * validated in-memory snapshot is created.
 */
function createCharacterNgramProfileJsonScorerUnchecked(
  input: unknown
): CharacterNgramProfileScorerCreation {
  if (!isRecord(input) || !onlyKeys(input, ["profileJson", "profileSha256", "limits"])) {
    return fail("invalid-input", "La entrada JSON de creación del scorer contiene campos no admitidos.");
  }
  const profileJson = input.profileJson;
  if (typeof profileJson !== "string" || !hasWellFormedUtf16(profileJson)) {
    return fail("invalid-profile-json", "El artefacto debe ser una cadena JSON UTF-16 válida.");
  }
  const limits = parseLimits(input.limits);
  if (!limits) return fail("invalid-limits", "Los presupuestos exceden los máximos admitidos.");
  const byteLength = new TextEncoder().encode(profileJson).byteLength;
  if (byteLength > limits.maxProfileJsonBytes) {
    return fail("profile-size-exceeded", "El artefacto JSON supera el presupuesto privado de bytes.");
  }
  const profileSha256 = input.profileSha256;
  if (!validHash(profileSha256) || sha256Utf8(profileJson) !== profileSha256) {
    return fail("profile-digest-mismatch", "La huella SHA-256 no coincide con el JSON privado exacto.");
  }
  let profile: unknown;
  try {
    profile = JSON.parse(profileJson) as unknown;
  } catch {
    return fail("invalid-profile-json", "El artefacto privado no contiene JSON válido.");
  }
  let canonicalJson: string;
  try {
    canonicalJson = JSON.stringify(profile, null, 2) + "\n";
  } catch {
    return fail("invalid-profile-json", "El perfil JSON no se puede validar como artefacto canónico.");
  }
  if (canonicalJson !== profileJson) {
    return fail("profile-json-not-canonical", "El perfil JSON debe conservar el formato canónico del entrenador.");
  }
  // The raw digest and canonical byte representation were already verified
  // above. Reuse that proof while still validating every schema/privacy/count
  // invariant; do not stringify and hash the same large model a second time.
  const validated = validateProfile(
    profile,
    profileSha256,
    limits.maxProfileJsonBytes,
    { byteLength, sha256: profileSha256 }
  );
  if ("status" in validated) return validated;
  return createCharacterNgramProfileSession(validated, limits);
}

/** Creates a reusable session from a private canonical JSON artifact. */
export function createCharacterNgramProfileJsonScorer(
  input: unknown
): CharacterNgramProfileScorerCreation {
  try {
    return createCharacterNgramProfileJsonScorerUnchecked(input);
  } catch {
    return fail("invalid-input", "El JSON privado no pudo inspeccionarse de forma segura.");
  }
}

/** Public object-profile scorer: keep hostile accessors inside the result union. */
export function scoreCharacterNgramProfileEvidence(
  input: unknown
): CharacterNgramProfileEvidenceOutcome {
  try {
    return scoreCharacterNgramProfileEvidenceUnchecked(input);
  } catch {
    return fail(
      "invalid-input",
      "La entrada de evidencia estadística no pudo inspeccionarse de forma segura."
    );
  }
}

/** Public JSON-profile scorer: private artifact access must also remain contained. */
export function scoreCharacterNgramProfileJsonEvidence(
  input: unknown
): CharacterNgramProfileEvidenceOutcome {
  try {
    return scoreCharacterNgramProfileJsonEvidenceUnchecked(input);
  } catch {
    return fail(
      "invalid-input",
      "La entrada JSON de evidencia estadística no pudo inspeccionarse de forma segura."
    );
  }
}
