import { sha256Bytes, sha256Utf8, utf8ByteLength } from "./sha256-utf8.js";

export type OrthographySampleType =
  | "base-script"
  | "distinctive-letter-sequence"
  | "combining-or-composition-sample"
  | "punctuation-sample"
  | "digit-sample"
  | "mixed-script-sample";

export interface SourceOrthographyUnicodeResource {
  readonly resourceId: string;
  readonly family: "orthography-unicode";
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

export interface SourceOrthographyUnicodeInput {
  readonly baseLanguage: string;
  readonly targetVariantTags: readonly string[];
  readonly resource: SourceOrthographyUnicodeResource;
  readonly rawBytes: Uint8Array;
  readonly jsonlText: string;
}

const LANGUAGES = new Set([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);

const SAMPLE_TYPES: readonly OrthographySampleType[] = Object.freeze([
  "base-script",
  "distinctive-letter-sequence",
  "combining-or-composition-sample",
  "punctuation-sample",
  "digit-sample",
  "mixed-script-sample"
]);

const ENTRY_KEYS = [
  "schemaVersion","sampleId","languageTag","variantTag","sampleType",
  "text","codePoints","codePointCount","noteEs","authorship",
  "sourcePolicy","reviewStatus"
] as const;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function requiredString(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum ||
      value.trim() !== value) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) {
      throw new TypeError(label + " contiene caracteres de control.");
    }
  }
  return value;
}

function languageBase(tag: string): string {
  const base = tag.split("-")[0]!.toLowerCase();
  return base === "nb" || base === "nn" ? "no" : base;
}

function assertLanguageTag(value: unknown, label: string, baseLanguage: string): string {
  const tag = requiredString(value, label, 64);
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag) ||
      !LANGUAGES.has(languageBase(tag)) || languageBase(tag) !== baseLanguage) {
    throw new TypeError(label + " no corresponde al idioma del paquete.");
  }
  return tag;
}

function codePointLabels(value: string): string[] {
  const labels: string[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const first = value.charCodeAt(index);
    let codePoint = first;
    if (first >= 0xd800 && first <= 0xdbff) {
      if (index + 1 >= value.length) {
        throw new TypeError("La muestra contiene un sustituto alto sin pareja.");
      }
      const second = value.charCodeAt(index + 1);
      if (second < 0xdc00 || second > 0xdfff) {
        throw new TypeError("La muestra contiene una pareja de sustitutos inválida.");
      }
      codePoint = 0x10000 + ((first - 0xd800) * 0x400) + (second - 0xdc00);
      index += 1;
    } else if (first >= 0xdc00 && first <= 0xdfff) {
      throw new TypeError("La muestra contiene un sustituto bajo sin pareja.");
    }
    labels.push("U+" + codePoint.toString(16).toUpperCase().padStart(4, "0"));
  }
  return labels;
}

function validateResource(input: SourceOrthographyUnicodeInput): SourceOrthographyUnicodeResource {
  const resource = input.resource;
  if (!record(resource) || resource.family !== "orthography-unicode" || resource.format !== "jsonl") {
    throw new TypeError("El recurso debe pertenecer a orthography-unicode y usar JSONL.");
  }
  if (resource.origin !== "project-authored" || resource.rightsHolderReference !== "project") {
    throw new Error("Solo se admite contenido original creado y titularizado por el proyecto.");
  }
  if (resource.privacyStatus !== "non-personal" && resource.privacyStatus !== "deidentified") {
    throw new Error("El recurso no acredita privacidad admisible.");
  }
  if (resource.review?.status !== "pending" ||
      !Array.isArray(resource.review.reviewerReferences) ||
      resource.review.reviewerReferences.length !== 0) {
    throw new Error("Las muestras deben conservar revisión pending hasta su revisión humana.");
  }
  requiredString(resource.review.evidenceReference, "review.evidenceReference", 1024);
  const rights = requiredString(resource.rightsGrantReference, "rightsGrantReference", 1024);
  const creator = requiredString(resource.creatorReference, "creatorReference", 512);
  const source = requiredString(resource.sourceReference, "sourceReference", 512);
  const createdAt = requiredString(resource.createdAt, "createdAt", 64);
  if (!rights.startsWith("owner-instruction:") ||
      !creator.startsWith("assistant-authored:") ||
      !source.startsWith("project-original:") ||
      !Number.isFinite(Date.parse(createdAt))) {
    throw new Error("El recurso no acredita referencias internas de creación, origen y titularidad.");
  }

  const baseLanguage = requiredString(input.baseLanguage, "baseLanguage", 3);
  if (!LANGUAGES.has(baseLanguage)) throw new TypeError("baseLanguage no pertenece al catálogo de 30 idiomas.");
  const languageTag = assertLanguageTag(resource.languageTag, "resource.languageTag", baseLanguage);
  if (!Array.isArray(input.targetVariantTags) || !input.targetVariantTags.includes(languageTag)) {
    throw new Error("La variante base del recurso no está declarada en el manifiesto.");
  }
  if (!Array.isArray(resource.variantTags) || resource.variantTags.length !== 1 ||
      resource.variantTags[0] !== languageTag) {
    throw new Error("La semilla debe declarar únicamente la variante base; no se infiere cobertura regional.");
  }
  if (!Array.isArray(resource.observedScripts) || resource.observedScripts.length === 0 ||
      resource.observedScripts.length > 8 ||
      !resource.observedScripts.every(item => typeof item === "string" && /^[A-Z][a-z]{3}$/u.test(item)) ||
      new Set(resource.observedScripts).size !== resource.observedScripts.length) {
    throw new TypeError("observedScripts debe contener códigos de escritura con forma ISO 15924.");
  }
  if (resource.direction !== "ltr" && resource.direction !== "rtl") {
    throw new TypeError("direction debe ser ltr o rtl.");
  }
  if (!Number.isSafeInteger(resource.byteLength) || resource.byteLength <= 0 ||
      resource.byteLength > 32 * 1024 * 1024 || !/^[a-f0-9]{64}$/iu.test(resource.sha256)) {
    throw new TypeError("byteLength o SHA-256 del manifiesto no son válidos.");
  }
  requiredString(resource.resourceId, "resourceId", 256);
  requiredString(resource.relativePath, "relativePath", 1024);
  if (!(input.rawBytes instanceof Uint8Array)) throw new TypeError("rawBytes debe ser Uint8Array.");
  if (typeof input.jsonlText !== "string" || input.jsonlText.length === 0) {
    throw new TypeError("jsonlText debe contener datos.");
  }
  const digest = resource.sha256.toLowerCase();
  if (input.rawBytes.byteLength !== resource.byteLength || sha256Bytes(input.rawBytes) !== digest) {
    throw new Error("El byteLength/SHA-256 del archivo ortográfico no coincide con el manifiesto.");
  }
  if (utf8ByteLength(input.jsonlText) !== resource.byteLength || sha256Utf8(input.jsonlText) !== digest) {
    throw new Error("El texto JSONL no representa exactamente los bytes declarados.");
  }
  return resource;
}

export function ingestSourceOrthographyUnicodeJsonlResource(input: SourceOrthographyUnicodeInput) {
  if (!record(input)) throw new TypeError("input debe ser un objeto plano.");
  const resource = validateResource(input);
  const lines = input.jsonlText.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  if (lines.length !== SAMPLE_TYPES.length) {
    throw new RangeError("El recurso debe contener exactamente seis muestras ortográficas.");
  }

  const sampleIds = new Set<string>();
  const sampleCounts = new Map<OrthographySampleType, number>();
  const authorshipLabels = new Set<string>();
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (line.length === 0) throw new Error("El JSONL ortográfico contiene una línea vacía.");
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

    const sampleId = requiredString(parsed.sampleId, "sampleId", 160);
    const languageTag = assertLanguageTag(parsed.languageTag, "sample.languageTag", input.baseLanguage);
    const variantTag = assertLanguageTag(parsed.variantTag, "sample.variantTag", input.baseLanguage);
    const sampleType = requiredString(parsed.sampleType, "sampleType", 64) as OrthographySampleType;
    const text = requiredString(parsed.text, "text", 8192);
    const note = requiredString(parsed.noteEs, "noteEs", 1024);
    const authorship = requiredString(parsed.authorship, "authorship", 80);
    if (parsed.schemaVersion !== "1.0.0" ||
        !/^[a-z]{2,3}-orthography-[0-9]{2}$/u.test(sampleId) ||
        !SAMPLE_TYPES.includes(sampleType) ||
        languageTag !== resource.languageTag ||
        variantTag !== resource.languageTag ||
        authorship !== "assistant-generated-original-sample" ||
        parsed.sourcePolicy !== "no-third-party-dataset-used" ||
        parsed.reviewStatus !== "pending-native-speaker-review") {
      throw new Error("La muestra " + (index + 1) + " no conserva esquema, tag, autoría original o revisión pending.");
    }
    if (sampleIds.has(sampleId)) throw new Error("El recurso contiene sampleId duplicados.");
    const rawCodePoints = parsed.codePoints;
    if (!Array.isArray(rawCodePoints) || rawCodePoints.length === 0 ||
        !rawCodePoints.every(value => typeof value === "string" && /^U\+[0-9A-F]{4,6}$/u.test(value))) {
      throw new TypeError("codePoints debe ser una lista de puntos de código U+XXXX.");
    }
    const codePoints = rawCodePoints as string[];
    const rawCodePointCount = parsed.codePointCount;
    if (typeof rawCodePointCount !== "number" || !Number.isSafeInteger(rawCodePointCount) ||
        rawCodePointCount <= 0 || rawCodePointCount !== codePoints.length) {
      throw new Error("codePointCount no coincide con la lista codePoints.");
    }
    const actualCodePoints = codePointLabels(text);
    if (actualCodePoints.length !== rawCodePointCount ||
        actualCodePoints.some((value, position) => value !== codePoints[position])) {
      throw new Error("codePoints no corresponde exactamente al texto literal de la muestra.");
    }
    if (sampleCounts.has(sampleType)) throw new Error("El recurso repite un sampleType.");
    sampleIds.add(sampleId);
    sampleCounts.set(sampleType, 1);
    authorshipLabels.add(authorship);
    void note;
  }

  if (sampleCounts.size !== SAMPLE_TYPES.length) {
    throw new Error("El recurso no contiene los seis tipos de muestra requeridos.");
  }
  if (authorshipLabels.size !== 1) throw new Error("El recurso mezcla etiquetas de autoría.");

  const sampleTypeCounts = Object.freeze(Object.fromEntries(
    SAMPLE_TYPES.map(type => [type, sampleCounts.get(type) ?? 0])
  ) as Record<OrthographySampleType, number>);

  return Object.freeze({
    ingestion: "narrative-intelligence/source-orthography-unicode-jsonl" as const,
    version: "0.1.0" as const,
    baseLanguage: input.baseLanguage,
    languageTag: resource.languageTag,
    resourceId: resource.resourceId,
    resourceSha256: resource.sha256.toLowerCase(),
    resourceByteLength: resource.byteLength,
    resourceReviewStatus: "pending" as const,
    sampleReviewStatus: "pending-native-speaker-review" as const,
    status: "pending-review" as const,
    sampleCount: sampleIds.size,
    sampleTypeCounts,
    observedScripts: Object.freeze([...resource.observedScripts]),
    direction: resource.direction,
    authorship: [...authorshipLabels][0]!,
    gateEffect: "none" as const,
    warnings: Object.freeze([
      "Las muestras son originales y asistidas por IA; no son corpus de escritura humana.",
      "Las muestras no demuestran cobertura completa del idioma ni de sus variantes.",
      "Se requiere revisión lingüística competente; la recepción no abre G-DATA-30 ni G-EXTRACT-30."
    ])
  });
}
