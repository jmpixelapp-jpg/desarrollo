/**
 * LNG-001B — validación de BCP 47 contra un snapshot local del registro IANA.
 * No accede a la red ni modifica la etiqueta recibida.
 */
import { parseLanguageTag } from "./language-catalog.js";
import type { ParsedLanguageTag } from "./language-catalog.js";
import { Sha256 } from "./sha256.js";

export const IANA_LANGUAGE_SUBTAG_REGISTRY_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_IANA_REGISTRY_TEXT_UNITS = 16 * 1024 * 1024;
export const MAX_IANA_REGISTRY_RECORDS = 100_000;
export const MAX_IANA_REGISTRY_FIELDS_PER_RECORD = 128;
export const MAX_IANA_REGISTRY_FIELD_VALUE_UNITS = 8_192;
export const MAX_IANA_REGISTRY_LINE_UNITS = 16_384;

export type IanaRegistryRecordType =
  | "language" | "extlang" | "script" | "region"
  | "variant" | "grandfathered" | "redundant";

export interface IanaRegistryRecord {
  readonly type: IanaRegistryRecordType;
  readonly key: string;
  readonly prefixes: readonly string[];
  readonly preferredValue?: string;
  readonly deprecated?: string;
  readonly suppressScript?: string;
  readonly descriptions: readonly string[];
  readonly fields: Readonly<Record<string, readonly string[]>>;
}

export interface IanaLanguageSubtagRegistry {
  readonly schemaVersion: typeof IANA_LANGUAGE_SUBTAG_REGISTRY_SCHEMA_VERSION;
  readonly fileDate: string;
  readonly sha256: string;
  readonly recordCount: number;
  readonly counts: Readonly<Record<IanaRegistryRecordType, number>>;
  readonly records: readonly IanaRegistryRecord[];
}

export type IanaRegistryParseErrorCode =
  | "invalid-input-type" | "registry-too-large" | "non-ascii-registry"
  | "invalid-file-date" | "missing-file-date" | "duplicate-file-date"
  | "unexpected-header-field" | "malformed-line" | "orphan-continuation"
  | "line-too-long" | "too-many-records" | "too-many-fields"
  | "field-value-too-long" | "duplicate-field" | "unknown-record-type"
  | "missing-record-key" | "invalid-record-key" | "missing-description"
  | "missing-prefix" | "invalid-prefix" | "invalid-record-date"
  | "duplicate-record";

export type IanaRegistryParseResult =
  | { readonly status: "parsed"; readonly registry: IanaLanguageSubtagRegistry }
  | { readonly status: "rejected"; readonly error: { readonly code: IanaRegistryParseErrorCode; readonly message: string; readonly line?: number } };

export type LanguageTagRegistryIssueCode =
  | "invalid-language-tag" | "invalid-registry-instance"
  | "unregistered-language" | "unregistered-extlang" | "extlang-prefix-mismatch"
  | "unregistered-script" | "unregistered-region"
  | "unregistered-variant" | "variant-prefix-mismatch"
  | "unregistered-grandfathered-tag" | "deprecated-subtag"
  | "extension-semantics-not-checked" | "private-use-not-registered";

export interface LanguageTagRegistryIssue {
  readonly code: LanguageTagRegistryIssueCode;
  readonly severity: "error" | "warning" | "info";
  readonly component?: string;
  readonly recordType?: IanaRegistryRecordType;
  readonly message: string;
}

export interface LanguageTagPreferredValue {
  readonly recordType: IanaRegistryRecordType;
  readonly subtag: string;
  readonly preferredValue: string;
}

export interface LanguageTagRegistryValidation {
  readonly status: "valid" | "partial" | "deprecated" | "invalid";
  readonly input: string | null;
  /** RFC-style casing only; this is not IANA canonicalization. */
  readonly parsedTag?: ParsedLanguageTag;
  readonly registryFileDate: string;
  readonly registrySha256: string;
  readonly preferredValues: readonly LanguageTagPreferredValue[];
  readonly checkedRecordTypes: readonly IanaRegistryRecordType[];
  readonly issues: readonly LanguageTagRegistryIssue[];
}

interface MutableRecordFields {
  readonly values: Map<string, string[]>;
  lastField: string | null;
}
type RegistryIndex = Map<IanaRegistryRecordType, Map<string, IanaRegistryRecord>>;
const REGISTRY_INDEXES = new WeakMap<object, RegistryIndex>();
const RECORD_TYPES = new Set<string>([
  "language", "extlang", "script", "region", "variant", "grandfathered", "redundant"
]);
const REPEATABLE_FIELDS = new Set(["Description", "Prefix", "Comments"]);

function rejected(code: IanaRegistryParseErrorCode, message: string, line?: number): IanaRegistryParseResult {
  return { status: "rejected", error: { code, message, ...(line === undefined ? {} : { line }) } };
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parts = value.split("-").map(Number);
  const year = parts[0] ?? 0;
  const month = parts[1] ?? 0;
  const day = parts[2] ?? 0;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function fieldValues(fields: Map<string, string[]>, name: string): readonly string[] {
  return fields.get(name) ?? [];
}

/** RFC 5646 §2.2.1: private-use primary language codes qaa through qtz. */
function isPrivateUseLanguageSubtag(value: string): boolean {
  return /^q[a-t][a-z]$/i.test(value);
}

/** RFC 5646 §2.2.3: private-use script codes Qaaa through Qabx. */
function isPrivateUseScriptSubtag(value: string): boolean {
  return /^qaa[a-z]$/i.test(value) || /^qab[a-x]$/i.test(value);
}

/** RFC 5646 §2.2.4: private-use region codes AA, QM-QZ, XA-XZ and ZZ. */
function isPrivateUseRegionSubtag(value: string): boolean {
  return /^(?:aa|q[m-z]|x[a-z]|zz)$/i.test(value);
}

function validRecordKey(type: IanaRegistryRecordType, key: string): boolean {
  switch (type) {
    case "language":
      // RFC 5645 defines one registry range record, not an ordinary tag subtag.
      // It must be retained so a complete IANA registry snapshot can be parsed.
      return key.toLowerCase() === "qaa..qtz" ||
        /^(?:[A-Za-z]{2,3}|[A-Za-z]{4}|[A-Za-z]{5,8})$/.test(key);
    case "extlang":
      return /^[A-Za-z]{3}$/.test(key);
    case "script":
      // The IANA registry encodes the script private-use range as one record.
      return key.toLowerCase() === "qaaa..qabx" || /^[A-Za-z]{4}$/.test(key);
    case "region":
      // The IANA registry encodes these two private-use region ranges as records.
      return /^(?:[A-Za-z]{2}|[0-9]{3})$/.test(key) ||
        /^(?:qm\.\.qz|xa\.\.xz)$/i.test(key);
    case "variant":
      return /^(?:[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/.test(key);
    case "grandfathered":
    case "redundant": {
      const parsed = parseLanguageTag(key);
      return parsed.status === "parsed" &&
        (type === "grandfathered" ? parsed.parsed.kind === "grandfathered" : parsed.parsed.kind === "language");
    }
  }
}

function deepFreezeRecord(record: IanaRegistryRecord): IanaRegistryRecord {
  const frozenFields: Record<string, readonly string[]> = {};
  for (const [name, values] of Object.entries(record.fields)) {
    frozenFields[name] = Object.freeze([...values]);
  }
  return Object.freeze({
    ...record,
    prefixes: Object.freeze([...record.prefixes]),
    descriptions: Object.freeze([...record.descriptions]),
    fields: Object.freeze(frozenFields)
  });
}

type RecordBuildError = { readonly recordError: IanaRegistryParseResult };

function buildRecord(fields: Map<string, string[]>, line: number): IanaRegistryRecord | RecordBuildError {
  const typeValue = fieldValues(fields, "Type")[0];
  if (!typeValue || !RECORD_TYPES.has(typeValue)) {
    return { recordError: rejected("unknown-record-type", "El registro no declara un Type IANA reconocido.", line) };
  }
  const type = typeValue as IanaRegistryRecordType;
  const keyField = type === "grandfathered" || type === "redundant" ? "Tag" : "Subtag";
  const key = fieldValues(fields, keyField)[0];
  if (!key) return { recordError: rejected("missing-record-key", "El registro " + type + " carece de " + keyField + ".", line) };
  if (!validRecordKey(type, key)) {
    return { recordError: rejected("invalid-record-key", "La clave " + key + " no cumple la forma del registro " + type + ".", line) };
  }
  const descriptions = fieldValues(fields, "Description");
  if (descriptions.length === 0 || descriptions.some((value) => value.length === 0)) {
    return { recordError: rejected("missing-description", "El registro " + type + " " + key + " necesita al menos una Description.", line) };
  }
  const prefixes = fieldValues(fields, "Prefix");
  if (type === "extlang" && prefixes.length === 0) {
    return { recordError: rejected("missing-prefix", "El registro extlang " + key + " necesita exactamente un Prefix.", line) };
  }
  if (type === "extlang" && prefixes.length !== 1) {
    return { recordError: rejected("invalid-prefix", "El registro extlang " + key + " debe declarar exactamente un Prefix.", line) };
  }
  if (prefixes.length > 0 && type !== "extlang" && type !== "variant") {
    return { recordError: rejected("invalid-prefix", "Prefix no es un campo admitido para el registro " + type + ".", line) };
  }
  for (const prefix of prefixes) {
    const parsedPrefix = parseLanguageTag(prefix);
    if (parsedPrefix.status !== "parsed" || parsedPrefix.parsed.kind !== "language") {
      return { recordError: rejected("invalid-prefix", "El Prefix " + prefix + " de " + key + " no es una etiqueta de idioma válida.", line) };
    }
  }
  for (const dateField of ["Added", "Changed", "Deprecated"]) {
    for (const value of fieldValues(fields, dateField)) {
      if (!isCalendarDate(value)) {
        return { recordError: rejected("invalid-record-date", dateField + " inválida en el registro " + key + ".", line) };
      }
    }
  }
  const preferredValue = fieldValues(fields, "Preferred-Value")[0];
  if (preferredValue && parseLanguageTag(preferredValue).status !== "parsed") {
    return { recordError: rejected("invalid-record-key", "Preferred-Value inválido en el registro " + key + ".", line) };
  }
  const suppressScript = fieldValues(fields, "Suppress-Script")[0];
  if (suppressScript && ((type !== "language" && type !== "extlang") || !/^[A-Za-z]{4}$/.test(suppressScript))) {
    return { recordError: rejected("invalid-record-key", "Suppress-Script inválido en el registro " + key + ".", line) };
  }

  const frozenFields: Record<string, readonly string[]> = {};
  for (const [name, values] of fields) frozenFields[name] = Object.freeze([...values]);
  return deepFreezeRecord({
    type, key, prefixes,
    ...(preferredValue ? { preferredValue } : {}),
    ...(fieldValues(fields, "Deprecated")[0] ? { deprecated: fieldValues(fields, "Deprecated")[0]! } : {}),
    ...(suppressScript ? { suppressScript } : {}),
    descriptions,
    fields: Object.freeze(frozenFields)
  });
}

/** Parses a caller-supplied IANA registry snapshot using bounded local processing. */
export function parseIanaLanguageSubtagRegistry(input: unknown): IanaRegistryParseResult {
  if (typeof input !== "string") return rejected("invalid-input-type", "El registro IANA debe suministrarse como texto.");
  if (input.length > MAX_IANA_REGISTRY_TEXT_UNITS) {
    return rejected("registry-too-large", "El registro supera el límite de 16 Mi unidades UTF-16.");
  }
  for (let index = 0; index < input.length; index++) {
    if (input.charCodeAt(index) > 0x7f) {
      return rejected("non-ascii-registry", "El registro IANA debe contener únicamente caracteres ASCII.");
    }
  }

  const lines = input.split(/\r?\n/);
  let fileDate: string | null = null;
  let inRecords = false;
  let current: MutableRecordFields | null = null;
  let currentStartLine = 0;
  const records: IanaRegistryRecord[] = [];
  const indexes: RegistryIndex = new Map();
  const counts: Record<IanaRegistryRecordType, number> = {
    language: 0, extlang: 0, script: 0, region: 0,
    variant: 0, grandfathered: 0, redundant: 0
  };

  const finishRecord = (): IanaRegistryParseResult | null => {
    if (current === null || current.values.size === 0) return null;
    const record = buildRecord(current.values, currentStartLine);
    if ("recordError" in record) return record.recordError;
    const map = indexes.get(record.type) ?? new Map<string, IanaRegistryRecord>();
    const normalizedKey = record.key.toLowerCase();
    if (map.has(normalizedKey)) {
      return rejected("duplicate-record", "Registro duplicado " + record.type + ":" + record.key + ".", currentStartLine);
    }
    map.set(normalizedKey, record);
    indexes.set(record.type, map);
    records.push(record);
    counts[record.type]++;
    if (records.length > MAX_IANA_REGISTRY_RECORDS) {
      return rejected("too-many-records", "El registro supera el máximo de 100.000 entradas.", currentStartLine);
    }
    return null;
  };

  for (let index = 0; index < lines.length; index++) {
    const lineNumber = index + 1;
    const line = lines[index] ?? "";
    if (line.length > MAX_IANA_REGISTRY_LINE_UNITS) {
      return rejected("line-too-long", "Una línea supera el límite de 16.384 unidades.", lineNumber);
    }
    if (line === "%%") {
      if (inRecords) {
        const error = finishRecord();
        if (error) return error;
      }
      inRecords = true;
      current = { values: new Map(), lastField: null };
      currentStartLine = lineNumber + 1;
      continue;
    }
    if (line.length === 0) continue;

    if (!inRecords) {
      const separator = line.indexOf(":");
      if (separator <= 0) return rejected("malformed-line", "Línea de encabezado inválida.", lineNumber);
      const name = line.slice(0, separator);
      const value = line.slice(separator + 1).trim();
      if (name !== "File-Date") {
        return rejected("unexpected-header-field", "Campo de encabezado no reconocido: " + name + ".", lineNumber);
      }
      if (fileDate !== null) return rejected("duplicate-file-date", "File-Date aparece más de una vez.", lineNumber);
      if (!isCalendarDate(value)) return rejected("invalid-file-date", "File-Date no es una fecha ISO real.", lineNumber);
      fileDate = value;
      continue;
    }

    if (line.startsWith(" ") || line.startsWith("\t")) {
      if (line.startsWith("\t") || current === null || current.lastField === null) {
        return rejected("orphan-continuation", "Línea de continuación sin campo precedente o con tabulación.", lineNumber);
      }
      const values = current.values.get(current.lastField);
      if (!values || values.length === 0) {
        return rejected("orphan-continuation", "Continuación sin valor precedente.", lineNumber);
      }
      const previous = values[values.length - 1] ?? "";
      const continuation = line.slice(1).trim();
      values[values.length - 1] = previous.length === 0 ? continuation : previous + "\n" + continuation;
      if (values[values.length - 1]!.length > MAX_IANA_REGISTRY_FIELD_VALUE_UNITS) {
        return rejected("field-value-too-long", "Un campo acumulado supera el límite de 8.192 unidades.", lineNumber);
      }
      continue;
    }

    const separator = line.indexOf(":");
    if (separator <= 0) return rejected("malformed-line", "Línea de registro inválida.", lineNumber);
    const name = line.slice(0, separator);
    if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(name)) {
      return rejected("malformed-line", "Nombre de campo inválido.", lineNumber);
    }
    const value = line.slice(separator + 1).trim();
    if (value.length > MAX_IANA_REGISTRY_FIELD_VALUE_UNITS) {
      return rejected("field-value-too-long", "Un campo supera el límite de 8.192 unidades.", lineNumber);
    }
    if (current === null) return rejected("malformed-line", "El registro no se inicializó después del separador %%.", lineNumber);
    const values = current.values.get(name);
    if (values) {
      if (!REPEATABLE_FIELDS.has(name)) {
        return rejected("duplicate-field", "El campo " + name + " no admite duplicados.", lineNumber);
      }
      values.push(value);
    } else {
      if (current.values.size >= MAX_IANA_REGISTRY_FIELDS_PER_RECORD) {
        return rejected("too-many-fields", "El registro supera los 128 campos distintos.", lineNumber);
      }
      current.values.set(name, [value]);
    }
    current.lastField = name;
  }

  if (inRecords) {
    const error = finishRecord();
    if (error) return error;
  }
  if (fileDate === null) return rejected("missing-file-date", "El snapshot no declara File-Date.");
  if (!inRecords || records.length === 0) return rejected("missing-record-key", "El snapshot no contiene registros.");

  const bytes = new TextEncoder().encode(input);
  const sha256 = new Sha256().update(bytes).digestHex();
  const registry: IanaLanguageSubtagRegistry = Object.freeze({
    schemaVersion: IANA_LANGUAGE_SUBTAG_REGISTRY_SCHEMA_VERSION,
    fileDate, sha256, recordCount: records.length,
    counts: Object.freeze({ ...counts }),
    records: Object.freeze([...records])
  });
  REGISTRY_INDEXES.set(registry, indexes);
  return { status: "parsed", registry };
}

/**
 * RFC 5646 §3.1.8 requires a Prefix to match using RFC 4647 Extended
 * Filtering. Without wildcards in registry Prefix values, this is an
 * ordered-subtag match: the primary language must match first and any
 * intervening subtags in the candidate tag may be skipped.
 */
function matchesRegistryPrefix(prefix: string, precedingSubtags: readonly string[]): boolean {
  const range = prefix.toLowerCase().split("-");
  const candidate = precedingSubtags.map((subtag) => subtag.toLowerCase());
  if (range.length === 0 || candidate.length === 0 || range[0] !== candidate[0]) return false;

  let candidateIndex = 1;
  for (let rangeIndex = 1; rangeIndex < range.length; rangeIndex++) {
    const expected = range[rangeIndex];
    while (candidateIndex < candidate.length && candidate[candidateIndex] !== expected) {
      candidateIndex++;
    }
    if (candidateIndex >= candidate.length) return false;
    candidateIndex++;
  }
  return true;
}

function addIssue(
  issues: LanguageTagRegistryIssue[],
  code: LanguageTagRegistryIssueCode,
  severity: LanguageTagRegistryIssue["severity"],
  message: string,
  component?: string,
  recordType?: IanaRegistryRecordType
): void {
  issues.push(Object.freeze({
    code, severity, message,
    ...(component ? { component } : {}),
    ...(recordType ? { recordType } : {})
  }));
}

function validateParsedTag(
  parsed: ParsedLanguageTag,
  registry: IanaLanguageSubtagRegistry,
  index: RegistryIndex
): LanguageTagRegistryValidation {
  const issues: LanguageTagRegistryIssue[] = [];
  const preferredValues: LanguageTagPreferredValue[] = [];
  const checked = new Set<IanaRegistryRecordType>();
  const checkRecord = (
    type: IanaRegistryRecordType,
    subtag: string,
    component: string
  ): IanaRegistryRecord | null => {
    checked.add(type);
    const record = index.get(type)?.get(subtag.toLowerCase()) ?? null;
    if (!record) {
      const codeByType: Record<IanaRegistryRecordType, LanguageTagRegistryIssueCode> = {
        language: "unregistered-language", extlang: "unregistered-extlang",
        script: "unregistered-script", region: "unregistered-region",
        variant: "unregistered-variant", grandfathered: "unregistered-grandfathered-tag",
        redundant: "unregistered-grandfathered-tag"
      };
      addIssue(issues, codeByType[type], "error",
        "El componente " + subtag + " no aparece en el registro IANA suministrado.",
        component, type);
      return null;
    }
    if (record.deprecated) {
      addIssue(issues, "deprecated-subtag", "warning",
        "El componente " + subtag + " está deprecated desde " + record.deprecated + ". No se reescribe automáticamente.",
        component, type);
      if (record.preferredValue) {
        preferredValues.push(Object.freeze({
          recordType: type, subtag, preferredValue: record.preferredValue
        }));
      }
    }
    return record;
  };

  if (parsed.kind === "private-use-only") {
    addIssue(issues, "private-use-not-registered", "info",
      "La etiqueta solo privada es válida por gramática; su contenido no se busca en el registro IANA.",
      "private-use");
    return Object.freeze({
      status: "valid", input: parsed.canonicalTag, parsedTag: parsed,
      registryFileDate: registry.fileDate, registrySha256: registry.sha256,
      preferredValues: Object.freeze([]), checkedRecordTypes: Object.freeze([]),
      issues: Object.freeze(issues)
    });
  }

  if (parsed.kind === "grandfathered") {
    checkRecord("grandfathered", parsed.canonicalTag, "tag");
  } else {
    if (isPrivateUseLanguageSubtag(parsed.primaryLanguage)) {
      addIssue(issues, "private-use-not-registered", "info",
        "El idioma primario " + parsed.primaryLanguage + " pertenece al rango qaa–qtz reservado para uso privado; no requiere registro IANA.",
        "language");
    } else {
      checkRecord("language", parsed.primaryLanguage, "language");
    }
    const prefixParts: string[] = [parsed.primaryLanguage];
    for (let position = 0; position < parsed.extlangs.length; position++) {
      const extlang = parsed.extlangs[position]!;
      const record = checkRecord("extlang", extlang, "extlang[" + position + "]");
      if (record && !record.prefixes.some((prefix) => matchesRegistryPrefix(prefix, prefixParts))) {
        addIssue(issues, "extlang-prefix-mismatch", "warning",
          "El extlang " + extlang + " no admite el prefijo " + prefixParts.join("-") + ".",
          "extlang[" + position + "]", "extlang");
      }
      prefixParts.push(extlang);
    }
    if (parsed.script) {
      if (isPrivateUseScriptSubtag(parsed.script)) {
        addIssue(issues, "private-use-not-registered", "info",
          "La escritura " + parsed.script + " pertenece al rango Qaaa–Qabx reservado para uso privado; no requiere registro IANA.",
          "script");
      } else {
        checkRecord("script", parsed.script, "script");
      }
      prefixParts.push(parsed.script);
    }
    if (parsed.region) {
      if (isPrivateUseRegionSubtag(parsed.region)) {
        addIssue(issues, "private-use-not-registered", "info",
          "La región " + parsed.region + " pertenece a un rango reservado para uso privado por RFC 5646; no requiere registro IANA.",
          "region");
      } else {
        checkRecord("region", parsed.region, "region");
      }
      prefixParts.push(parsed.region);
    }
    for (let position = 0; position < parsed.variants.length; position++) {
      const variant = parsed.variants[position]!;
      const record = checkRecord("variant", variant, "variant[" + position + "]");
      if (record && record.prefixes.length > 0 && !record.prefixes.some((prefix) => matchesRegistryPrefix(prefix, prefixParts))) {
        addIssue(issues, "variant-prefix-mismatch", "warning",
          "La variante " + variant + " no admite el prefijo " + prefixParts.join("-") + ".",
          "variant[" + position + "]", "variant");
      }
      prefixParts.push(variant);
    }
    const exactRedundant = index.get("redundant")?.get(parsed.canonicalTag.toLowerCase());
    if (exactRedundant) {
      checked.add("redundant");
      if (exactRedundant.deprecated) {
        addIssue(issues, "deprecated-subtag", "warning",
          "La etiqueta completa " + parsed.canonicalTag + " está deprecated desde " + exactRedundant.deprecated + ".",
          "tag", "redundant");
        if (exactRedundant.preferredValue) {
          preferredValues.push(Object.freeze({
            recordType: "redundant", subtag: parsed.canonicalTag,
            preferredValue: exactRedundant.preferredValue
          }));
        }
      }
    }
    if (parsed.extensions.length > 0) {
      addIssue(issues, "extension-semantics-not-checked", "warning",
        "La gramática de las extensiones se analizó, pero sus subtags requieren el registro/procedimiento de cada extensión; el Language Subtag Registry no basta.",
        "extensions");
    }
    if (parsed.privateUse.length > 0) {
      addIssue(issues, "private-use-not-registered", "info",
        "La cola private-use es opaca y no se busca en el registro IANA.", "private-use");
    }
  }

  const hasErrors = issues.some((issue) => issue.severity === "error");
  const hasDeprecated = issues.some((issue) => issue.code === "deprecated-subtag");
  const hasUnverifiedExtensions = issues.some((issue) => issue.code === "extension-semantics-not-checked");
  const status = hasErrors ? "invalid" : hasDeprecated ? "deprecated" : hasUnverifiedExtensions ? "partial" : "valid";
  return Object.freeze({
    status, input: parsed.canonicalTag, parsedTag: parsed,
    registryFileDate: registry.fileDate, registrySha256: registry.sha256,
    preferredValues: Object.freeze(preferredValues),
    checkedRecordTypes: Object.freeze(Array.from(checked)),
    issues: Object.freeze(issues)
  });
}

/** Checks registry membership and Prefix constraints; extension semantics/private-use remain out of scope. */
export function validateLanguageTagAgainstRegistry(
  input: unknown,
  registryInput: unknown
): LanguageTagRegistryValidation {
  const registry = registryInput as IanaLanguageSubtagRegistry | null;
  const index = registry && typeof registry === "object" ? REGISTRY_INDEXES.get(registry) : undefined;
  if (!registry || typeof registry !== "object" || !index) {
    return Object.freeze({
      status: "invalid", input: typeof input === "string" ? input : null,
      registryFileDate: "", registrySha256: "",
      preferredValues: Object.freeze([]), checkedRecordTypes: Object.freeze([]),
      issues: Object.freeze([Object.freeze({
        code: "invalid-registry-instance" as const,
        severity: "error" as const,
        message: "Debe utilizarse el objeto inmutable devuelto directamente por parseIanaLanguageSubtagRegistry."
      })])
    });
  }
  const parsedResult = parseLanguageTag(input);
  if (parsedResult.status === "rejected") {
    return Object.freeze({
      status: "invalid", input: typeof input === "string" ? input : null,
      registryFileDate: registry.fileDate, registrySha256: registry.sha256,
      preferredValues: Object.freeze([]), checkedRecordTypes: Object.freeze([]),
      issues: Object.freeze([Object.freeze({
        code: "invalid-language-tag" as const,
        severity: "error" as const,
        message: parsedResult.error.message
      })])
    });
  }
  return validateParsedTag(parsedResult.parsed, registry, index);
}
