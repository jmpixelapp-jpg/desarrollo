import { sha256Bytes, sha256Utf8, utf8ByteLength } from "./sha256-utf8.js";

export type SourcePunctuationSampleType =
  | "statement" | "question" | "quotation" | "dialogue" | "number-date" | "ellipsis";

export interface SourcePunctuationTypographyResource {
  readonly resourceId: string;
  readonly family: "punctuation-typography";
  readonly relativePath: string;
  readonly format: "jsonl";
  readonly byteLength: number;
  readonly sha256: string;
  readonly languageTag: string;
  readonly variantTags: readonly string[];
  readonly observedScripts: readonly string[];
  readonly direction: "ltr" | "rtl";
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

export interface SourcePunctuationTypographyInput {
  readonly baseLanguage: string;
  readonly targetVariantTags: readonly string[];
  readonly resource: SourcePunctuationTypographyResource;
  readonly rawBytes: Uint8Array;
  readonly jsonlText: string;
}

const LANGUAGES = new Set([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const SAMPLE_TYPES: readonly SourcePunctuationSampleType[] = Object.freeze([
  "statement","question","quotation","dialogue","number-date","ellipsis"
]);
const ENTRY_KEYS = [
  "schemaVersion","sampleId","languageTag","variantTag","observedScripts","direction",
  "sampleType","text","noteEs","codePointCount","codePoints","authorship","sourcePolicy",
  "reviewStatus","rightsReviewStatus"
] as const;
const SAMPLE_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function string(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum ||
      value.trim() !== value) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  for (let index = 0; index < value.length; index += 1) {
    const unit = value.charCodeAt(index);
    if (unit <= 0x1f || unit === 0x7f) throw new TypeError(label + " contiene caracteres de control.");
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) throw new TypeError(label + " contiene UTF-16 malformado.");
      index += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      throw new TypeError(label + " contiene UTF-16 malformado.");
    }
  }
  return value;
}

function codePointLabels(value: string): string[] {
  return [...value].map(scalar =>
    "U+" + scalar.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")
  );
}

function assertTag(value: unknown, label: string, baseLanguage: string): string {
  const tag = string(value, label, 64);
  const base = tag.split("-")[0]!.toLowerCase();
  const mappedBase = base === "nb" || base === "nn" ? "no" : base;
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag) ||
      !LANGUAGES.has(mappedBase) || mappedBase !== baseLanguage) {
    throw new TypeError(label + " no corresponde al idioma del paquete.");
  }
  return tag;
}

/**
 * Ingesta local de muestras propias de puntuación/tipografía. Devuelve solo
 * metadatos agregados: nunca publica los ejemplos ni los convierte en reglas.
 * Revisión lingüística y de derechos permanecen pendientes.
 */
export function ingestSourcePunctuationTypographyJsonlResource(input: SourcePunctuationTypographyInput) {
  if (!record(input) || !record(input.resource)) throw new TypeError("Entrada punctuation-typography no válida.");
  const resource = input.resource;
  if (resource.family !== "punctuation-typography" || resource.format !== "jsonl") {
    throw new TypeError("El recurso debe pertenecer a punctuation-typography y usar JSONL.");
  }
  if (resource.origin !== "project-authored" || resource.rightsHolderReference !== "project") {
    throw new Error("Solo se admite contenido original creado y titularizado por el proyecto.");
  }
  if (resource.privacyStatus !== "non-personal" && resource.privacyStatus !== "deidentified") {
    throw new Error("El recurso punctuation-typography no acredita privacidad admisible.");
  }
  if (resource.review?.status !== "pending" ||
      !Array.isArray(resource.review.reviewerReferences) ||
      resource.review.reviewerReferences.length !== 0) {
    throw new Error("Las muestras deben conservar revisión pending hasta su revisión humana.");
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
    throw new Error("La variante base del recurso no está declarada en el manifiesto.");
  }
  if (!Array.isArray(resource.variantTags) || resource.variantTags.length !== 1 ||
      resource.variantTags[0] !== languageTag) {
    throw new Error("El lote actual debe declarar una sola variante exacta, sin inferir cobertura regional.");
  }
  if (!Array.isArray(resource.observedScripts) || resource.observedScripts.length === 0 ||
      !resource.observedScripts.every(value => typeof value === "string" && /^[A-Z][a-z]{3}$/u.test(value)) ||
      new Set(resource.observedScripts).size !== resource.observedScripts.length) {
    throw new TypeError("observedScripts debe contener códigos ISO 15924 únicos.");
  }
  if (resource.direction !== "ltr" && resource.direction !== "rtl") {
    throw new TypeError("direction debe ser ltr o rtl.");
  }
  if (!Number.isSafeInteger(resource.byteLength) || resource.byteLength <= 0 ||
      resource.byteLength > 32 * 1024 * 1024 || !/^[a-f0-9]{64}$/iu.test(resource.sha256)) {
    throw new TypeError("byteLength o SHA-256 del manifiesto no son válidos.");
  }
  string(resource.resourceId, "resourceId", 256);
  if (!(input.rawBytes instanceof Uint8Array)) throw new TypeError("rawBytes debe ser Uint8Array.");
  if (typeof input.jsonlText !== "string" || input.jsonlText.length === 0 ||
      input.jsonlText.length > 16 * 1024 * 1024) {
    throw new TypeError("jsonlText vacío o fuera del límite permitido.");
  }
  const digest = resource.sha256.toLowerCase();
  if (input.rawBytes.byteLength !== resource.byteLength || sha256Bytes(input.rawBytes) !== digest) {
    throw new Error("El byteLength/SHA-256 del archivo no coincide con el manifiesto.");
  }
  if (utf8ByteLength(input.jsonlText) !== resource.byteLength || sha256Utf8(input.jsonlText) !== digest) {
    throw new Error("El texto JSONL no representa exactamente los bytes declarados.");
  }
  if (input.jsonlText.charCodeAt(0) === 0xfeff || !input.jsonlText.endsWith("\n")) {
    throw new Error("El JSONL debe estar en UTF-8 sin BOM y terminar con salto de línea.");
  }

  const lines = input.jsonlText.slice(0, -1).split("\n");
  if (lines.length !== SAMPLE_TYPES.length) {
    throw new RangeError("El lote base debe contener exactamente seis muestras tipográficas.");
  }
  const sampleIds = new Set<string>();
  const sampleTypes = new Set<string>();
  const sampleTypeCounts: Record<string, number> = Object.create(null);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (!line.trim()) throw new Error("El JSONL contiene una línea vacía.");
    let parsed: unknown;
    try { parsed = JSON.parse(line) as unknown; }
    catch { throw new Error("La línea " + (index + 1) + " no contiene JSON válido."); }
    if (!record(parsed)) throw new TypeError("La muestra " + (index + 1) + " no es un objeto JSON.");
    const keys = Object.keys(parsed);
    if (keys.length !== ENTRY_KEYS.length ||
        keys.some(key => !(ENTRY_KEYS as readonly string[]).includes(key)) ||
        ENTRY_KEYS.some(key => !Object.hasOwn(parsed, key))) {
      throw new TypeError("La muestra " + (index + 1) + " contiene campos ausentes o no admitidos.");
    }
    const sampleId = string(parsed.sampleId, "sampleId", 128);
    if (!SAMPLE_ID.test(sampleId) || !sampleId.startsWith(baseLanguage + "-punct-") ||
        sampleIds.has(sampleId)) throw new Error("sampleId inválido, de otro idioma o duplicado.");
    const sampleLanguage = assertTag(parsed.languageTag, "sample.languageTag", baseLanguage);
    const variantTag = assertTag(parsed.variantTag, "sample.variantTag", baseLanguage);
    if (sampleLanguage !== languageTag || variantTag !== languageTag) {
      throw new Error("La muestra no corresponde a la variante exacta del recurso.");
    }
    if (!Array.isArray(parsed.observedScripts) ||
        JSON.stringify(parsed.observedScripts) !== JSON.stringify(resource.observedScripts)) {
      throw new Error("observedScripts de la muestra no coincide con el manifiesto.");
    }
    if (parsed.direction !== resource.direction) throw new Error("direction de la muestra no coincide con el manifiesto.");
    const sampleType = string(parsed.sampleType, "sampleType", 64) as SourcePunctuationSampleType;
    if (!(SAMPLE_TYPES as readonly string[]).includes(sampleType) || sampleTypes.has(sampleType)) {
      throw new Error("sampleType no reconocido o duplicado.");
    }
    const text = string(parsed.text, "text", 4096);
    string(parsed.noteEs, "noteEs", 4096);
    const derived = codePointLabels(text);
    if (!Array.isArray(parsed.codePoints) ||
        parsed.codePoints.length !== derived.length ||
        parsed.codePoints.some((value, pointIndex) => value !== derived[pointIndex]) ||
        parsed.codePointCount !== derived.length) {
      throw new Error("codePoints/codePointCount no corresponden exactamente con el texto.");
    }
    if (parsed.schemaVersion !== "1.0.0" ||
        parsed.authorship !== "assistant-generated-original-sample" ||
        parsed.sourcePolicy !== "no-third-party-dataset-used" ||
        parsed.reviewStatus !== "pending-native-speaker-review" ||
        parsed.rightsReviewStatus !== "pending-formal-human-confirmation") {
      throw new Error("La muestra no conserva autoría original, procedencia propia y revisión pendiente.");
    }
    sampleIds.add(sampleId);
    sampleTypes.add(sampleType);
    sampleTypeCounts[sampleType] = 1;
  }
  for (const type of SAMPLE_TYPES) {
    if (!sampleTypes.has(type)) throw new Error("El lote carece del tipo de muestra " + type + ".");
  }

  return Object.freeze({
    status: "pending-review" as const,
    resourceReviewStatus: "pending" as const,
    sampleReviewStatus: "pending-native-speaker-review" as const,
    rightsReviewStatus: "pending-formal-human-confirmation" as const,
    baseLanguage,
    languageTag,
    variantTags: Object.freeze([languageTag]),
    direction: resource.direction,
    observedScripts: Object.freeze([...resource.observedScripts]),
    sampleCount: lines.length,
    sampleTypeCounts: Object.freeze(sampleTypeCounts),
    byteLength: resource.byteLength,
    sha256: digest,
    gateEffect: "none" as const,
    runtimeEffect: "none-until-human-review" as const,
    sourceTextReturned: false as const
  });
}
