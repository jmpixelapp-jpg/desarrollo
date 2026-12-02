import { sha256Bytes, sha256Utf8, utf8ByteLength } from "./sha256-utf8.js";

const LANGUAGE_CODES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const TOP_KEYS = new Set([
  "schemaVersion","batchId","entryId","languageCode","languageName","languageTag",
  "variantTag","scriptCodes","direction","family","sampleKind","lemma","observedForm",
  "partOfSpeech","glossEs","exampleText","regionalNoteEs","featureStatus","authorship",
  "sourcePolicy","review","packageIntegration"
]);
const TOP_REQUIRED_KEYS = Object.freeze([...TOP_KEYS].filter(key => key !== "languageName"));
const AUTHORSHIP_KEYS = new Set([
  "status","writtenSpecificallyFor","writtenDirectlyInTargetLanguage","translatedFrom","externalTextCopied"
]);
const REVIEW_KEYS = new Set([
  "nativeSpeakerStatus","regionalUsageStatus","rightsStatus","privacyStatus","goldStatus","empiricalCorpusStatus"
]);
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_LINES = 512;
const MAX_TEXT = 16_384;
const BATCH_ID = "OWN-REGIONAL-LEXICAL-67-2026-12-01";

export interface SourceRegionalLexicalDraftEntry {
  readonly schemaVersion: "0.1.0";
  readonly batchId: typeof BATCH_ID;
  readonly entryId: string;
  readonly languageCode: string;
  readonly canonicalLanguage: string;
  readonly languageName: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly scriptCodes: readonly string[];
  readonly direction: "ltr" | "rtl";
  readonly family: "regional-variation";
  readonly sampleKind: "contextual-regional-lexical-candidate";
  readonly lemma: string;
  readonly observedForm: string;
  readonly partOfSpeech: string;
  readonly glossEs: string;
  readonly exampleText: string;
  readonly regionalNoteEs: string;
  readonly featureStatus: "candidate";
  readonly authorship: {
    readonly status: "assistant-authored-original-draft";
    readonly writtenSpecificallyFor: "Motor Literario";
    readonly writtenDirectlyInTargetLanguage: true;
    readonly translatedFrom: null;
    readonly externalTextCopied: false;
  };
  readonly sourcePolicy: "no-third-party-dataset-used";
  readonly review: {
    readonly nativeSpeakerStatus: "pending";
    readonly regionalUsageStatus: "pending";
    readonly rightsStatus: "pending-human-review";
    readonly privacyStatus: "pending";
    readonly goldStatus: "not-gold";
    readonly empiricalCorpusStatus: "not-empirical-corpus";
  };
  readonly packageIntegration: false;
  readonly reviewStatus: "pending-native-speaker-and-regional-review";
  readonly dataClass: "assistant-authored-original-candidate";
}

export interface SourceRegionalLexicalDraftBlockedEntry {
  readonly entryId: string;
  readonly languageTag: string;
  readonly reasonCodes: readonly string[];
}

export interface SourceRegionalLexicalDraftInput {
  readonly rawBytes: Uint8Array;
  readonly jsonlText: string;
  /** Tags regionales derivadas de targetVariantTags de los 30 manifiestos; excluir los 30 tags base. */
  readonly expectedVariantTags: readonly string[];
}

export interface SourceRegionalLexicalDraftResult {
  readonly ingestion: "narrative-intelligence/source-regional-lexical-draft-ingestion";
  readonly version: "0.1.0";
  readonly status: "verified-unregistered-draft" | "partial-unregistered-draft";
  readonly batchId: typeof BATCH_ID;
  readonly byteLength: number;
  readonly sha256: string;
  readonly expectedLanguageCount: 30;
  readonly representedLanguageCount: number;
  readonly missingLanguages: readonly string[];
  readonly expectedVariantCount: number;
  readonly receivedVariantCount: number;
  readonly missingVariantTags: readonly string[];
  readonly extraVariantTags: readonly string[];
  readonly candidateEntryCount: number;
  readonly blockedEntryCount: number;
  readonly blockedEntries: readonly SourceRegionalLexicalDraftBlockedEntry[];
  readonly perLanguage: readonly {
    readonly language: string;
    readonly expectedVariantCount: number;
    readonly receivedVariantCount: number;
    readonly candidateEntryCount: number;
    readonly blockedEntryCount: number;
  }[];
  readonly reviewStatus: "pending-native-speaker-and-regional-review";
  readonly packageIntegration: false;
  readonly candidateEntries: readonly SourceRegionalLexicalDraftEntry[];
  readonly warnings: readonly string[];
  readonly gateEffect: "none";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function assertExactKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  required: readonly string[],
  label: string
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new TypeError(label + " contiene un campo no admitido.");
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) throw new TypeError(label + " no contiene un campo requerido.");
  }
}

function requiredString(value: unknown, label: string, maximum = 16_384): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum ||
      value.trim() !== value || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  return value;
}

function wellFormed(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const first = value.charCodeAt(index);
    if (first >= 0xd800 && first <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index += 1;
    } else if (first >= 0xdc00 && first <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function canonicalLanguage(code: string): string {
  const base = code.split("-")[0]!.toLowerCase();
  return base === "nb" || base === "nn" ? "no" : base;
}

function validateExpectedTags(value: unknown): readonly string[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 256) {
    throw new TypeError("expectedVariantTags debe contener los tags regionales de los manifiestos.");
  }
  const seen = new Set<string>();
  const tags: string[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const tag = requiredString(value[index], "expectedVariantTags[" + index + "]", 64);
    if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(tag) ||
        !LANGUAGE_CODES.includes(canonicalLanguage(tag))) {
      throw new TypeError("expectedVariantTags contiene un tag fuera del catálogo de 30 idiomas.");
    }
    if (seen.has(tag)) throw new Error("expectedVariantTags contiene tags duplicados.");
    seen.add(tag);
    tags.push(tag);
  }
  return Object.freeze(tags.sort());
}

function validateEntryBase(
  value: unknown,
  index: number
): Omit<SourceRegionalLexicalDraftEntry, "scriptCodes" | "direction"> {
  const label = "regionalRows[" + index + "]";
  if (!isRecord(value)) throw new TypeError(label + " no es un objeto.");
  assertExactKeys(value, TOP_KEYS, TOP_REQUIRED_KEYS, label);
  const entryId = requiredString(value.entryId, label + ".entryId", 160);
  const languageCode = requiredString(value.languageCode, label + ".languageCode", 3);
  const languageName = typeof value.languageName === "string" ? value.languageName : "";
  const languageTag = requiredString(value.languageTag, label + ".languageTag", 64);
  const variantTag = requiredString(value.variantTag, label + ".variantTag", 64);
  const canonical = canonicalLanguage(languageTag);
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(languageTag) ||
      !LANGUAGE_CODES.includes(canonical) || canonicalLanguage(languageCode) !== canonical ||
      variantTag !== languageTag) {
    throw new Error(label + " contiene idioma, languageTag o variantTag incompatibles.");
  }
  if (value.schemaVersion !== "0.1.0" || value.batchId !== BATCH_ID ||
      value.family !== "regional-variation" ||
      value.sampleKind !== "contextual-regional-lexical-candidate" ||
      value.featureStatus !== "candidate" || value.packageIntegration !== false ||
      value.sourcePolicy !== "no-third-party-dataset-used") {
    throw new Error(label + " no conserva el contrato del borrador regional no registrado.");
  }
  if (!/^own-reg-lex-[A-Za-z0-9-]+-\d{3}$/u.test(entryId)) {
    throw new Error(label + " contiene un entryId no canónico.");
  }
  const lemma = requiredString(value.lemma, label + ".lemma", 512);
  const observedForm = requiredString(value.observedForm, label + ".observedForm", 512);
  const partOfSpeech = requiredString(value.partOfSpeech, label + ".partOfSpeech", 64);
  const glossEs = requiredString(value.glossEs, label + ".glossEs", 1024);
  const exampleText = requiredString(value.exampleText, label + ".exampleText", MAX_TEXT);
  const regionalNoteEs = requiredString(value.regionalNoteEs, label + ".regionalNoteEs", 2048);
  if (![lemma, observedForm, glossEs, exampleText, regionalNoteEs].every(wellFormed) ||
      !exampleText.includes(observedForm)) {
    throw new Error(label + " no preserva Unicode válido o el ejemplo no contiene la forma observada.");
  }
  if (!/^[a-z][a-z-]{0,63}$/u.test(partOfSpeech)) {
    throw new Error(label + " contiene partOfSpeech no canónico.");
  }
  if (!isRecord(value.authorship)) throw new TypeError(label + ".authorship no es un objeto.");
  assertExactKeys(value.authorship, AUTHORSHIP_KEYS, [...AUTHORSHIP_KEYS], label + ".authorship");
  if (value.authorship.status !== "assistant-authored-original-draft" ||
      value.authorship.writtenSpecificallyFor !== "Motor Literario" ||
      value.authorship.writtenDirectlyInTargetLanguage !== true ||
      value.authorship.translatedFrom !== null || value.authorship.externalTextCopied !== false) {
    throw new Error(label + " no acredita el etiquetado de borrador original propio.");
  }
  if (!isRecord(value.review)) throw new TypeError(label + ".review no es un objeto.");
  assertExactKeys(value.review, REVIEW_KEYS, [...REVIEW_KEYS], label + ".review");
  if (value.review.nativeSpeakerStatus !== "pending" ||
      value.review.regionalUsageStatus !== "pending" ||
      value.review.rightsStatus !== "pending-human-review" ||
      value.review.privacyStatus !== "pending" ||
      value.review.goldStatus !== "not-gold" ||
      value.review.empiricalCorpusStatus !== "not-empirical-corpus") {
    throw new Error(label + " intenta promover revisión, derechos, gold o corpus empírico.");
  }
  return Object.freeze({
    schemaVersion: "0.1.0",
    batchId: BATCH_ID,
    entryId,
    languageCode,
    canonicalLanguage: canonical,
    languageName,
    languageTag,
    variantTag,
    family: "regional-variation",
    sampleKind: "contextual-regional-lexical-candidate",
    lemma,
    observedForm,
    partOfSpeech,
    glossEs,
    exampleText,
    regionalNoteEs,
    featureStatus: "candidate",
    authorship: Object.freeze({
      status: "assistant-authored-original-draft",
      writtenSpecificallyFor: "Motor Literario",
      writtenDirectlyInTargetLanguage: true,
      translatedFrom: null,
      externalTextCopied: false
    }),
    sourcePolicy: "no-third-party-dataset-used",
    review: Object.freeze({
      nativeSpeakerStatus: "pending",
      regionalUsageStatus: "pending",
      rightsStatus: "pending-human-review",
      privacyStatus: "pending",
      goldStatus: "not-gold",
      empiricalCorpusStatus: "not-empirical-corpus"
    }),
    packageIntegration: false,
    reviewStatus: "pending-native-speaker-and-regional-review",
    dataClass: "assistant-authored-original-candidate"
  });
}

function validateScriptAndDirection(
  row: Record<string, unknown>,
  base: Omit<SourceRegionalLexicalDraftEntry, "scriptCodes" | "direction">,
  index: number
): { readonly scriptCodes: readonly string[]; readonly direction: "ltr" | "rtl"; readonly reason?: string } {
  const rawScripts = row.scriptCodes;
  if (!Array.isArray(rawScripts) || rawScripts.length === 0 || rawScripts.length > 4 ||
      rawScripts.some(item => typeof item !== "string" || !/^[A-Z][a-z]{3}$/u.test(item)) ||
      new Set(rawScripts).size !== rawScripts.length) {
    return { scriptCodes: Object.freeze([]), direction: row.direction === "rtl" ? "rtl" : "ltr", reason: "invalid-script-codes" };
  }
  if (row.direction !== "ltr" && row.direction !== "rtl") {
    return { scriptCodes: Object.freeze(rawScripts as string[]), direction: "ltr", reason: "invalid-direction" };
  }
  const expectsRtl = rawScripts.some(script => script === "Arab" || script === "Hebr");
  if ((expectsRtl && row.direction !== "rtl") || (!expectsRtl && row.direction !== "ltr")) {
    return { scriptCodes: Object.freeze(rawScripts as string[]), direction: row.direction, reason: "script-direction-mismatch" };
  }
  return { scriptCodes: Object.freeze([...(rawScripts as string[])]), direction: row.direction };
}

/**
 * Ingesta un lote regional propio no registrado. Conserva candidatos utilizables
 * para consumidores explícitos, pero nunca los registra en manifest.resources ni
 * los promueve a léxico aprobado, corpus empírico o gold.
 */
export function ingestSourceRegionalLexicalDraftResource(
  input: SourceRegionalLexicalDraftInput
): SourceRegionalLexicalDraftResult {
  if (!isRecord(input)) throw new TypeError("La entrada regional debe ser un objeto.");
  if (!(input.rawBytes instanceof Uint8Array)) throw new TypeError("rawBytes debe ser Uint8Array.");
  if (input.rawBytes.byteLength === 0 || input.rawBytes.byteLength > MAX_BYTES) {
    throw new RangeError("El borrador regional está vacío o supera 8 MiB.");
  }
  if (typeof input.jsonlText !== "string" || input.jsonlText.length === 0 ||
      input.jsonlText.length > MAX_BYTES) {
    throw new TypeError("jsonlText no contiene el borrador regional esperado.");
  }
  if (utf8ByteLength(input.jsonlText) !== input.rawBytes.byteLength ||
      sha256Utf8(input.jsonlText) !== sha256Bytes(input.rawBytes)) {
    throw new Error("El JSONL regional no coincide exactamente con los bytes recibidos.");
  }
  const expectedTags = validateExpectedTags(input.expectedVariantTags);
  if (!input.jsonlText.endsWith("\n") || input.jsonlText.includes("\r")) {
    throw new Error("El JSONL regional debe usar LF final y no contener CR.");
  }
  const lines = input.jsonlText.slice(0, -1).split("\n");
  if (lines.length === 0 || lines.length > MAX_LINES || lines.some(line => line.length === 0)) {
    throw new RangeError("El lote regional contiene una cantidad o una línea JSONL inválida.");
  }
  const expected = new Set(expectedTags);
  const candidates: SourceRegionalLexicalDraftEntry[] = [];
  const blocked: SourceRegionalLexicalDraftBlockedEntry[] = [];
  const seenIds = new Set<string>();
  const seenTags = new Set<string>();
  const seenPayloads = new Set<string>();
  const receivedTags = new Set<string>();
  const representedLanguages = new Set<string>();
  const perLanguage = new Map<string, { expected: number; received: number; candidate: number; blocked: number }>();
  const parsedRows: { base: Omit<SourceRegionalLexicalDraftEntry, "scriptCodes" | "direction">; raw: Record<string, unknown>; line: number }[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    let value: unknown;
    try { value = JSON.parse(lines[index]!) as unknown; }
    catch { throw new Error("El JSONL regional contiene JSON inválido en la fila " + (index + 1) + "."); }
    const base = validateEntryBase(value, index);
    const raw = value as Record<string, unknown>;
    if (seenIds.has(base.entryId)) throw new Error("El lote regional contiene entryId duplicados.");
    if (seenTags.has(base.variantTag)) throw new Error("El lote regional contiene variantTag duplicados.");
    const payloadKey = [base.canonicalLanguage, base.lemma, base.observedForm, base.exampleText].join("\u0000");
    if (seenPayloads.has(payloadKey)) throw new Error("El lote regional reutiliza el mismo payload dentro de un idioma con tags distintos.");
    seenIds.add(base.entryId);
    seenTags.add(base.variantTag);
    seenPayloads.add(payloadKey);
    receivedTags.add(base.variantTag);
    representedLanguages.add(base.canonicalLanguage);
    const language = base.canonicalLanguage;
    const counter = perLanguage.get(language) ?? { expected: 0, received: 0, candidate: 0, blocked: 0 };
    counter.received += 1;
    perLanguage.set(language, counter);
    parsedRows.push({ base, raw, line: index + 1 });
  }

  const missingTags = expectedTags.filter(tag => !receivedTags.has(tag));
  const extraTags = [...receivedTags].filter(tag => !expected.has(tag)).sort();
  const missingLanguages = LANGUAGE_CODES.filter(code => !representedLanguages.has(code));

  for (const item of parsedRows) {
    const { base, raw, line } = item;
    const reasons: string[] = [];
    let languageNameValid = false;
    try {
      requiredString(raw.languageName, "regionalRows.languageName", 96);
      languageNameValid = true;
    } catch {
      languageNameValid = false;
    }
    if (!languageNameValid) reasons.push("missing-or-invalid-language-name");
    if (!expected.has(base.variantTag)) reasons.push("unexpected-variant-tag");
    const script = validateScriptAndDirection(raw, base, line - 1);
    if (script.reason) reasons.push(script.reason);
    const languageCounter = perLanguage.get(base.canonicalLanguage)!;
    if (reasons.length > 0) {
      languageCounter.blocked += 1;
      blocked.push(Object.freeze({
        entryId: base.entryId,
        languageTag: base.languageTag,
        reasonCodes: Object.freeze(reasons)
      }));
    } else {
      languageCounter.candidate += 1;
      candidates.push(Object.freeze({
        ...base,
        scriptCodes: script.scriptCodes,
        direction: script.direction
      }));
    }
  }

  const perLanguageRows = LANGUAGE_CODES.map(language => {
    const counter = perLanguage.get(language) ?? { expected: 0, received: 0, candidate: 0, blocked: 0 };
    counter.expected = expectedTags.filter(tag => canonicalLanguage(tag) === language).length;
    return Object.freeze({
      language,
      expectedVariantCount: counter.expected,
      receivedVariantCount: counter.received,
      candidateEntryCount: counter.candidate,
      blockedEntryCount: counter.blocked
    });
  });
  const partial = blocked.length > 0 || missingTags.length > 0 || extraTags.length > 0 || missingLanguages.length > 0 ||
    receivedTags.size !== expectedTags.length;
  return Object.freeze({
    ingestion: "narrative-intelligence/source-regional-lexical-draft-ingestion",
    version: "0.1.0",
    status: partial ? "partial-unregistered-draft" : "verified-unregistered-draft",
    batchId: BATCH_ID,
    byteLength: input.rawBytes.byteLength,
    sha256: sha256Bytes(input.rawBytes),
    expectedLanguageCount: 30,
    representedLanguageCount: representedLanguages.size,
    missingLanguages: Object.freeze(missingLanguages),
    expectedVariantCount: expectedTags.length,
    receivedVariantCount: receivedTags.size,
    missingVariantTags: Object.freeze(missingTags),
    extraVariantTags: Object.freeze(extraTags),
    candidateEntryCount: candidates.length,
    blockedEntryCount: blocked.length,
    blockedEntries: Object.freeze(blocked),
    perLanguage: Object.freeze(perLanguageRows),
    reviewStatus: "pending-native-speaker-and-regional-review",
    packageIntegration: false,
    candidateEntries: Object.freeze(candidates),
    warnings: Object.freeze([
      "La verificación cubre estructura, integridad y procedencia declarada; no demuestra naturalidad ni distribución regional.",
      "Todos los registros permanecen como borradores propios asistidos por IA con revisión nativa, uso regional, derechos y privacidad pendientes.",
      "El lote no se registra en manifest.resources y no es corpus humano, corpus empírico ni gold.",
      ...(blocked.length > 0 ? ["Hay registros bloqueados por metadatos de escritura/dirección incompletos o inválidos."] : []),
      ...(missingTags.length > 0 || extraTags.length > 0 ? ["La cobertura del lote no coincide con los tags regionales de los manifiestos."] : [])
    ]),
    gateEffect: "none"
  });
}
