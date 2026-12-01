import { sha256Bytes, sha256Utf8, utf8ByteLength } from "./sha256-utf8.js";

export interface SourceLexiconResource {
  readonly resourceId: string;
  readonly family: "lexicon";
  readonly format: "jsonl";
  readonly byteLength: number;
  readonly sha256: string;
  readonly languageTag: string;
  readonly variantTags: readonly string[];
  readonly origin: "project-authored";
  readonly rightsHolderReference: "project";
  readonly rightsGrantReference: string;
  readonly creatorReference: string;
  readonly sourceReference: string;
  readonly createdAt: string;
  readonly privacyStatus: "non-personal" | "deidentified";
  readonly review: {
    readonly status: "pending";
    readonly reviewerReferences: readonly string[];
    readonly evidenceReference: string;
  };
}

export interface SourceLexiconInput {
  readonly baseLanguage: string;
  readonly targetVariantTags: readonly string[];
  readonly resource: SourceLexiconResource;
  readonly rawBytes: Uint8Array;
  readonly jsonlText: string;
}

const LANGUAGES = new Set([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const ENTRY_KEYS = [
  "schemaVersion","entryId","conceptId","languageTag","variantTag","lemma",
  "partOfSpeech","glossEs","definitionEs","authorship","sourcePolicy","reviewStatus"
] as const;
const OPTIONAL_ENTRY_KEYS = new Set(["semanticScopeEs"]);
const AI_DRAFT_LABELS = new Set([
  "project-original-ai-assisted-draft",
  "assistant-generated-original-draft"
]);
const PENDING = "pending-native-speaker-review";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function string(value: unknown, label: string, max: number): string {
  if (typeof value !== "string" || value.length === 0 || value.length > max ||
      value.trim() !== value || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  return value;
}

function wellFormed(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= value.length) return false;
      const next = value.charCodeAt(i + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) return false;
  }
  return true;
}

function baseOf(tag: string): string {
  const base = tag.split("-")[0]!.toLowerCase();
  return base === "nb" || base === "nn" ? "no" : base;
}

function assertTag(value: unknown, label: string, baseLanguage: string): string {
  const tag = string(value, label, 64);
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag) ||
      !LANGUAGES.has(baseOf(tag)) || baseOf(tag) !== baseLanguage) {
    throw new TypeError(label + " no corresponde a uno de los 30 idiomas del paquete.");
  }
  return tag;
}

/**
 * Ingesta separada para la familia lexicon. Solo acepta borradores propios
 * asistidos por IA etiquetados explícitamente y en revisión humana pendiente.
 * Devuelve metadatos, nunca lemas, glosas ni definiciones.
 */
export function ingestSourceLexiconJsonlResource(input: SourceLexiconInput) {
  if (!record(input) || !record(input.resource)) throw new TypeError("Entrada léxica no válida.");
  const resource = input.resource;
  if (resource.family !== "lexicon" || resource.format !== "jsonl") {
    throw new TypeError("El recurso debe pertenecer a lexicon y usar JSONL.");
  }
  if (resource.origin !== "project-authored" || resource.rightsHolderReference !== "project") {
    throw new Error("Solo se admite contenido original creado y titularizado por el proyecto.");
  }
  if (resource.privacyStatus !== "non-personal" && resource.privacyStatus !== "deidentified") {
    throw new Error("El recurso léxico no acredita privacidad admisible.");
  }
  if (resource.review?.status !== "pending" ||
      !Array.isArray(resource.review.reviewerReferences) ||
      resource.review.reviewerReferences.length !== 0) {
    throw new Error("La semilla léxica debe conservar revisión pending hasta su revisión humana.");
  }
  string(resource.review.evidenceReference, "review.evidenceReference", 1024);
  const rightsGrantReference = string(resource.rightsGrantReference, "rightsGrantReference", 1024);
  const creatorReference = string(resource.creatorReference, "creatorReference", 512);
  const sourceReference = string(resource.sourceReference, "sourceReference", 512);
  const createdAt = string(resource.createdAt, "createdAt", 64);
  if (!rightsGrantReference.startsWith("owner-instruction:") ||
      !creatorReference.startsWith("assistant-authored:") ||
      !sourceReference.startsWith("project-original:") ||
      !Number.isFinite(Date.parse(createdAt))) {
    throw new Error("El recurso no acredita referencias internas de creación, origen y titularidad.");
  }
  const baseLanguage = string(input.baseLanguage, "baseLanguage", 3);
  if (!LANGUAGES.has(baseLanguage)) throw new TypeError("baseLanguage no pertenece al catálogo de 30 idiomas.");
  const languageTag = assertTag(resource.languageTag, "resource.languageTag", baseLanguage);
  if (!Array.isArray(input.targetVariantTags) || input.targetVariantTags.length === 0 ||
      !input.targetVariantTags.includes(languageTag)) {
    throw new Error("El tag base del léxico debe estar declarado en el manifiesto.");
  }
  if (!Array.isArray(resource.variantTags) || resource.variantTags.length !== 1 ||
      resource.variantTags[0] !== languageTag) {
    throw new Error("La semilla actual debe declarar exclusivamente su variante base, sin cobertura regional inferida.");
  }
  if (!Number.isSafeInteger(resource.byteLength) || resource.byteLength <= 0 ||
      resource.byteLength > 256 * 1024 * 1024 ||
      !/^[a-f0-9]{64}$/iu.test(resource.sha256)) {
    throw new TypeError("byteLength o SHA-256 del manifiesto no son válidos.");
  }
  string(resource.resourceId, "resourceId", 256);
  if (!(input.rawBytes instanceof Uint8Array)) throw new TypeError("rawBytes debe ser Uint8Array.");
  if (typeof input.jsonlText !== "string" || input.jsonlText.length === 0) {
    throw new TypeError("jsonlText debe contener datos.");
  }
  const digest = resource.sha256.toLowerCase();
  if (input.rawBytes.byteLength !== resource.byteLength || sha256Bytes(input.rawBytes) !== digest) {
    throw new Error("El byteLength/SHA-256 del archivo léxico no coincide con el manifiesto.");
  }
  if (utf8ByteLength(input.jsonlText) !== resource.byteLength || sha256Utf8(input.jsonlText) !== digest) {
    throw new Error("El texto JSONL no representa exactamente los bytes declarados.");
  }

  const lines = input.jsonlText.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  if (lines.length === 0 || lines.length > 100_000) {
    throw new RangeError("El recurso debe contener entre 1 y 100000 entradas.");
  }
  const entryIds = new Set<string>();
  const conceptIds = new Set<string>();
  const authorshipLabels = new Set<string>();
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (line.length === 0) throw new Error("El JSONL léxico contiene una línea vacía.");
    let parsed: unknown;
    try { parsed = JSON.parse(line) as unknown; }
    catch { throw new Error("La línea " + (index + 1) + " no contiene JSON válido."); }
    if (!record(parsed)) throw new TypeError("La entrada " + (index + 1) + " no es un objeto.");
    const keys = Object.keys(parsed);
    if (keys.length < ENTRY_KEYS.length ||
        keys.some(key => !(ENTRY_KEYS as readonly string[]).includes(key) && !OPTIONAL_ENTRY_KEYS.has(key)) ||
        ENTRY_KEYS.some(key => !Object.hasOwn(parsed, key))) {
      throw new TypeError("La entrada " + (index + 1) + " contiene campos ausentes o no admitidos.");
    }
    const authorship = string(parsed.authorship, "authorship", 80);
    if (parsed.schemaVersion !== "1.0.0" || !AI_DRAFT_LABELS.has(authorship) ||
        parsed.sourcePolicy !== "no-third-party-dataset-used" || parsed.reviewStatus !== PENDING) {
      throw new Error("La entrada " + (index + 1) + " no conserva una etiqueta admitida de autoría AI-assisted y revisión pendiente.");
    }
    authorshipLabels.add(authorship);
    const entryId = string(parsed.entryId, "entryId", 160);
    const conceptId = string(parsed.conceptId, "conceptId", 96);
    if (Object.hasOwn(parsed, "semanticScopeEs")) {
      const semanticScopeEs = string(parsed.semanticScopeEs, "semanticScopeEs", 4096);
      if (!wellFormed(semanticScopeEs)) throw new TypeError("La entrada " + (index + 1) + " contiene Unicode inválido en semanticScopeEs.");
    }
    const lemma = string(parsed.lemma, "lemma", 512);
    const pos = string(parsed.partOfSpeech, "partOfSpeech", 48);
    const gloss = string(parsed.glossEs, "glossEs", 1024);
    const definition = string(parsed.definitionEs, "definitionEs", 4096);
    if (!/^[a-z0-9][a-z0-9._-]*$/iu.test(entryId) ||
        !/^[A-Z][A-Z0-9_]*$/u.test(conceptId) ||
        !/^[a-z][a-z-]*$/u.test(pos) ||
        !wellFormed(lemma) || !wellFormed(gloss) || !wellFormed(definition)) {
      throw new TypeError("La entrada " + (index + 1) + " contiene identificadores o Unicode inválidos.");
    }
    if (assertTag(parsed.languageTag, "entry.languageTag", baseLanguage) !== languageTag ||
        assertTag(parsed.variantTag, "entry.variantTag", baseLanguage) !== languageTag) {
      throw new Error("La entrada " + (index + 1) + " no coincide con idioma/variante del recurso.");
    }
    if (entryIds.has(entryId)) throw new Error("El recurso contiene entryId duplicados.");
    if (conceptIds.has(conceptId)) throw new Error("El recurso contiene conceptId duplicados.");
    entryIds.add(entryId);
    conceptIds.add(conceptId);
  }

  if (authorshipLabels.size !== 1) {
    throw new Error("El recurso mezcla etiquetas de autoría; cada versión debe conservar su procedencia homogénea.");
  }

  return Object.freeze({
    ingestion: "narrative-intelligence/source-lexicon-jsonl" as const,
    version: "0.1.0" as const,
    baseLanguage,
    languageTag,
    resourceId: resource.resourceId,
    resourceSha256: digest,
    resourceByteLength: resource.byteLength,
    resourceReviewStatus: "pending" as const,
    entryReviewStatus: PENDING,
    status: "pending-review" as const,
    entryCount: entryIds.size,
    distinctConceptCount: conceptIds.size,
    conceptIds: Object.freeze([...conceptIds].sort()),
    authorship: [...authorshipLabels][0]!,
    gateEffect: "none" as const,
    warnings: Object.freeze([
      "Borrador original asistido por IA; no representa escritura humana empírica.",
      "Todas las entradas requieren revisión lingüística competente.",
      "El léxico no se mezcla con corpus literarios/dialogales ni abre las puertas gold."
    ])
  });
}
