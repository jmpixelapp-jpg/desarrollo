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
  | "invalid-input-type" | "registry-too-large"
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
  if (preferredValue && !isIanaPreferredValueShapeValid(type, preferredValue)) {
    return { recordError: rejected(
      "invalid-record-key",
      "Preferred-Value no respeta la forma del tipo " + type + " en el registro " + key + ".",
      line
    ) };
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


/**
 * LNG-001C — second-phase validation of IANA record metadata and references.
 * Unknown future fields are preserved and ignored as directed by RFC 5646.
 */
export type IanaRegistryScope =
  | "individual" | "macrolanguage" | "collection" | "special" | "private-use";

export type IanaRegistryMetadataIssueCode =
  | "invalid-registry-instance" | "missing-added" | "invalid-added-date"
  | "invalid-changed-date" | "invalid-deprecated-date" | "date-after-file-date"
  | "invalid-key-field" | "invalid-subtag-casing" | "invalid-field-for-record-type"
  | "invalid-scope" | "invalid-macrolanguage" | "unregistered-macrolanguage"
  | "invalid-suppress-script" | "unregistered-suppress-script"
  | "invalid-preferred-value" | "preferred-value-requires-deprecated"
  | "missing-extlang-preferred-value" | "extlang-preferred-value-mismatch"
  | "unregistered-preferred-value" | "missing-extlang-primary-language"
  | "invalid-prefix-count" | "invalid-prefix-tag" | "unregistered-prefix-component"
  | "duplicate-description-in-record" | "duplicate-description-across-records"
  | "duplicate-description-preferred-value-mismatch"
  | "deprecated-description-without-replacement"
  | "private-use-region-description-reuse";

export interface IanaRegistryMetadataIssue {
  readonly code: IanaRegistryMetadataIssueCode;
  readonly severity: "error" | "warning";
  readonly recordType?: IanaRegistryRecordType;
  readonly recordKey?: string;
  readonly field?: string;
  readonly message: string;
}

export interface IanaRegistryMetadataScopeCounts {
  readonly individual: number;
  readonly macrolanguage: number;
  readonly collection: number;
  readonly special: number;
  readonly "private-use": number;
}

export interface IanaRegistryMetadataValidation {
  readonly status: "valid" | "valid-with-warnings" | "invalid";
  readonly registryFileDate: string;
  readonly registrySha256: string;
  readonly recordsChecked: number;
  readonly issueCount: number;
  readonly errorCount: number;
  readonly warningCount: number;
  /** Counts language/extlang records; absent Scope is individual. */
  readonly scopeCounts: IanaRegistryMetadataScopeCounts;
  readonly issues: readonly IanaRegistryMetadataIssue[];
}

const IANA_METADATA_SCOPES = new Set<string>([
  "macrolanguage", "collection", "special", "private-use"
]);
const IANA_METADATA_COMMON_FIELDS = new Set<string>([
  "Type", "Subtag", "Tag", "Description", "Added", "Changed",
  "Deprecated", "Preferred-Value", "Comments"
]);

function isIanaPrimaryLanguageValue(value: string): boolean {
  return /^(?:[A-Za-z]{2,3}|[A-Za-z]{4}|[A-Za-z]{5,8})$/.test(value);
}
function isIanaScriptValue(value: string): boolean {
  return /^[A-Za-z]{4}$/.test(value);
}
function isIanaRegionValue(value: string): boolean {
  return /^(?:[A-Za-z]{2}|[0-9]{3})$/.test(value);
}
function isIanaVariantValue(value: string): boolean {
  return /^(?:[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/.test(value);
}
/** RFC 4647 extended-language-range grammar. */
function isIanaExtendedLanguageRange(value: string): boolean {
  // RFC 4647 §2.2 permits 1–8 alphanumeric characters after each hyphen.
  // This includes singleton extension/private-use introducers in full tags.
  return /^(?:[A-Za-z]{1,8}|\*)(?:-(?:[A-Za-z0-9]{1,8}|\*))*$/.test(value);
}
function isIanaSubtagCasingValid(type: IanaRegistryRecordType, key: string): boolean {
  switch (type) {
    case "language":
      return key === "qaa..qtz" || key === key.toLowerCase();
    case "extlang":
    case "variant":
      return key === key.toLowerCase();
    case "script":
      return key === "Qaaa..Qabx" || (key.length === 4 &&
        key[0] === key[0]?.toUpperCase() && key.slice(1) === key.slice(1).toLowerCase());
    case "region":
      return key === "QM..QZ" || key === "XA..XZ" ||
        /^[0-9]{3}$/.test(key) || key === key.toUpperCase();
    case "grandfathered":
    case "redundant": {
      const parsed = parseLanguageTag(key);
      return parsed.status === "parsed" && parsed.parsed.canonicalTag === key;
    }
  }
}
function isIanaPreferredValueShapeValid(type: IanaRegistryRecordType, value: string): boolean {
  switch (type) {
    case "language":
      return isIanaPrimaryLanguageValue(value) && value === value.toLowerCase();
    case "extlang":
    case "grandfathered":
    case "redundant":
      return isIanaExtendedLanguageRange(value);
    case "script":
      return isIanaScriptValue(value) &&
        value[0] === value[0]?.toUpperCase() && value.slice(1) === value.slice(1).toLowerCase();
    case "region":
      return isIanaRegionValue(value) &&
        (/^[0-9]{3}$/.test(value) || value === value.toUpperCase());
    case "variant":
      return isIanaVariantValue(value) && value === value.toLowerCase();
  }
}

/**
 * Runs after the complete snapshot has been parsed and indexed. References
 * may point to later records; no network access or record mutation occurs.
 */
export function validateIanaLanguageSubtagRegistryMetadata(
  registryInput: unknown
): IanaRegistryMetadataValidation {
  const registry = registryInput as IanaLanguageSubtagRegistry | null;
  const index = registry && typeof registry === "object"
    ? REGISTRY_INDEXES.get(registry)
    : undefined;
  const emptyCounts: IanaRegistryMetadataScopeCounts = Object.freeze({
    individual: 0, macrolanguage: 0, collection: 0, special: 0, "private-use": 0
  });
  if (!registry || typeof registry !== "object" || !index) {
    const issue: IanaRegistryMetadataIssue = Object.freeze({
      code: "invalid-registry-instance", severity: "error",
      message: "Debe utilizarse la instancia inmutable devuelta por parseIanaLanguageSubtagRegistry."
    });
    return Object.freeze({
      status: "invalid", registryFileDate: "", registrySha256: "",
      recordsChecked: 0, issueCount: 1, errorCount: 1, warningCount: 0,
      scopeCounts: emptyCounts, issues: Object.freeze([issue])
    });
  }

  const issues: IanaRegistryMetadataIssue[] = [];
  const scopeCounts: Record<IanaRegistryScope, number> = {
    individual: 0, macrolanguage: 0, collection: 0, special: 0, "private-use": 0
  };
  const descriptionsByType = new Map<string, IanaRegistryRecord[]>();
  const has = (record: IanaRegistryRecord, name: string): boolean =>
    Object.prototype.hasOwnProperty.call(record.fields, name);
  const value = (record: IanaRegistryRecord, name: string): string | undefined =>
    record.fields[name]?.[0];
  const exists = (type: IanaRegistryRecordType, key: string): boolean =>
    index.get(type)?.has(key.toLowerCase()) ?? false;
  const add = (
    record: IanaRegistryRecord | null,
    code: IanaRegistryMetadataIssueCode,
    field: string | undefined,
    message: string,
    severity: IanaRegistryMetadataIssue["severity"] = "error"
  ): void => {
    issues.push(Object.freeze({
      code, severity,
      ...(record ? { recordType: record.type, recordKey: record.key } : {}),
      ...(field ? { field } : {}), message
    }));
  };
  const allowedFields = (type: IanaRegistryRecordType): Set<string> => {
    const result = new Set(IANA_METADATA_COMMON_FIELDS);
    if (type === "language" || type === "extlang") {
      result.add("Scope");
      result.add("Macrolanguage");
      result.add("Suppress-Script");
    }
    if (type === "extlang" || type === "variant") result.add("Prefix");
    return result;
  };

  for (const record of registry.records) {
    const keyField = record.type === "grandfathered" || record.type === "redundant" ? "Tag" : "Subtag";
    const otherKeyField = keyField === "Tag" ? "Subtag" : "Tag";
    if (!has(record, keyField) || has(record, otherKeyField)) {
      add(record, "invalid-key-field", keyField,
        "El tipo " + record.type + " debe declarar únicamente " + keyField + ".");
    }
    if (!isIanaSubtagCasingValid(record.type, record.key)) {
      add(record, "invalid-subtag-casing", keyField,
        "La clave " + record.key + " no respeta el casing del tipo " + record.type + ".");
    }

    const allowed = allowedFields(record.type);
    for (const name of Object.keys(record.fields)) {
      if (!allowed.has(name) &&
          ["Prefix", "Scope", "Macrolanguage", "Suppress-Script"].includes(name)) {
        add(record, "invalid-field-for-record-type", name,
          name + " no está permitido en registros de tipo " + record.type + ".");
      }
    }

    const added = value(record, "Added");
    if (!has(record, "Added")) {
      add(record, "missing-added", "Added", "Todo registro IANA debe declarar Added.");
    } else if (!added || !isCalendarDate(added)) {
      add(record, "invalid-added-date", "Added", "Added debe ser una fecha calendario ISO válida.");
    } else if (added > registry.fileDate) {
      add(record, "date-after-file-date", "Added", "Added no puede ser posterior a File-Date.");
    }
    for (const name of ["Changed", "Deprecated"] as const) {
      if (!has(record, name)) continue;
      const date = value(record, name);
      if (!date || !isCalendarDate(date)) {
        add(record, name === "Changed" ? "invalid-changed-date" : "invalid-deprecated-date",
          name, name + " debe ser una fecha calendario ISO válida.");
      } else if (date > registry.fileDate) {
        add(record, "date-after-file-date", name, name + " no puede ser posterior a File-Date.");
      }
    }

    const descriptions = record.fields.Description ?? [];
    const local = new Set<string>();
    for (const description of descriptions) {
      if (local.has(description)) {
        add(record, "duplicate-description-in-record", "Description",
          "Description debe ser única dentro del mismo registro: " + description + ".");
      }
      local.add(description);
      const groupKey = record.type + "\u0000" + description;
      const group = descriptionsByType.get(groupKey) ?? [];
      group.push(record);
      descriptionsByType.set(groupKey, group);
    }

    if (record.type === "language" || record.type === "extlang") {
      const scope = value(record, "Scope");
      if (scope !== undefined && !IANA_METADATA_SCOPES.has(scope)) {
        add(record, "invalid-scope", "Scope",
          "Scope solo admite macrolanguage, collection, special o private-use; individual es la ausencia del campo.");
      }
      const normalized: IanaRegistryScope = scope === undefined
        ? "individual" : IANA_METADATA_SCOPES.has(scope) ? scope as IanaRegistryScope : "individual";
      scopeCounts[normalized]++;
    }

    if (has(record, "Macrolanguage")) {
      const macro = value(record, "Macrolanguage");
      if (!macro || !isIanaPrimaryLanguageValue(macro) || macro !== macro.toLowerCase()) {
        add(record, "invalid-macrolanguage", "Macrolanguage",
          "Macrolanguage debe ser un subtag de idioma primario en minúsculas.");
      } else if (!exists("language", macro)) {
        add(record, "unregistered-macrolanguage", "Macrolanguage",
          "Macrolanguage " + macro + " no tiene un registro language en el snapshot.");
      }
    }

    if (has(record, "Suppress-Script")) {
      const script = value(record, "Suppress-Script");
      if (!script || !isIanaScriptValue(script) ||
          script[0] !== script[0]?.toUpperCase() ||
          script.slice(1) !== script.slice(1).toLowerCase()) {
        add(record, "invalid-suppress-script", "Suppress-Script",
          "Suppress-Script debe ser un subtag script de cuatro letras en title case.");
      } else if (!exists("script", script)) {
        add(record, "unregistered-suppress-script", "Suppress-Script",
          "Suppress-Script " + script + " no tiene un registro script en el snapshot.");
      }
    }

    const prefixes = record.fields.Prefix ?? [];
    if (record.type === "extlang" && prefixes.length !== 1) {
      add(record, "invalid-prefix-count", "Prefix",
        "Todo registro extlang debe declarar exactamente un Prefix.");
    }
    for (const prefix of prefixes) {
      const parsed = parseLanguageTag(prefix);
      if (parsed.status !== "parsed" || parsed.parsed.kind !== "language") {
        add(record, "invalid-prefix-tag", "Prefix", "Prefix " + prefix + " no es una etiqueta BCP 47 válida.");
      } else {
        const report = validateLanguageTagAgainstRegistry(prefix, registry);
        if (report.issues.some(issue => issue.severity === "error")) {
          add(record, "unregistered-prefix-component", "Prefix",
            "Prefix " + prefix + " contiene componentes que no existen en el snapshot IANA.");
        }
      }
    }

    const preferred = value(record, "Preferred-Value");
    const deprecated = value(record, "Deprecated");
    if (record.type === "extlang") {
      if (!preferred) {
        add(record, "missing-extlang-preferred-value", "Preferred-Value",
          "Todo registro extlang debe declarar Preferred-Value.");
      } else if (preferred.toLowerCase() !== record.key.toLowerCase()) {
        add(record, "extlang-preferred-value-mismatch", "Preferred-Value",
          "Preferred-Value de extlang debe ser idéntico a Subtag.");
      }
      if (!exists("language", record.key)) {
        add(record, "missing-extlang-primary-language", "Subtag",
          "Todo extlang debe tener el mismo código registrado como primary language.");
      }
    }
    if (preferred !== undefined) {
      if (record.type !== "extlang" && !deprecated) {
        add(record, "preferred-value-requires-deprecated", "Preferred-Value",
          "Preferred-Value en registros no-extlang requiere Deprecated.");
      }
      if (!isIanaPreferredValueShapeValid(record.type, preferred)) {
        add(record, "invalid-preferred-value", "Preferred-Value",
          "Preferred-Value no respeta la forma permitida para el tipo " + record.type + ".");
      } else {
        const targetByType: Record<IanaRegistryRecordType, IanaRegistryRecordType | null> = {
          language: "language", extlang: null, script: "script",
          region: "region", variant: "variant", grandfathered: null, redundant: null
        };
        const target = targetByType[record.type];
        if (target && !exists(target, preferred)) {
          add(record, "unregistered-preferred-value", "Preferred-Value",
            "Preferred-Value " + preferred + " no existe como registro " + target + " en el snapshot.");
        }
      }
    }
  }

  // RFC 5646 §3.1.5: same-type Description collisions are normally errors.
  // The official registry also contains two auditable historical exceptions:
  // (1) deprecated language records without Preferred-Value have no replacement
  //     mapping (§3.1.6), so their collision is a warning, not a guessed mapping;
  // (2) RFC 5646 §2.2.4 explicitly reserves AA, QM–QZ, XA–XZ and ZZ for private
  //     use, whose shared "Private use" description is intentional.
  const privateUseRegionKeys = new Set(["aa", "zz", "qm..qz", "xa..xz"]);
  for (const group of descriptionsByType.values()) {
    const records = Array.from(new Set(group));
    if (records.length < 2) continue;
    const active = records.filter(record => !value(record, "Deprecated"));
    const deprecated = records.filter(record => !!value(record, "Deprecated"));

    const privateUseRegionCollision = records.every(record =>
      record.type === "region" && privateUseRegionKeys.has(record.key.toLowerCase())
    );
    if (privateUseRegionCollision) {
      for (const record of records) {
        add(record, "private-use-region-description-reuse", "Description",
          "Colisión de descripción intencional entre designaciones de región reservadas para uso privado.",
          "warning");
      }
      continue;
    }

    if (active.length > 1) {
      for (const record of records) {
        add(record, "duplicate-description-across-records", "Description",
          "Una Description compartida solo puede tener un registro no-deprecated dentro del tipo.");
      }
      continue;
    }

    const mapped = deprecated.map(record => value(record, "Preferred-Value"));
    const targets = new Set(mapped.filter((item): item is string => item !== undefined)
      .map(item => item.toLowerCase()));

    // Deprecated without Preferred-Value explicitly has no replacement mapping.
    // Preserve that fact as a warning so downstream code cannot silently invent
    // a canonical target. Mixed mapped/unmapped aliases remain a hard error.
    if (deprecated.length > 0 && mapped.every(item => item === undefined)) {
      for (const record of deprecated) {
        add(record, "deprecated-description-without-replacement", "Preferred-Value",
          "El registro deprecated comparte Description, pero no declara Preferred-Value: IANA no define una sustitución.",
          "warning");
      }
      continue;
    }

    if (mapped.some(item => item === undefined) || targets.size !== 1) {
      for (const record of deprecated) {
        add(record, "duplicate-description-preferred-value-mismatch", "Preferred-Value",
          "Los registros deprecated que comparten una Description deben apuntar al mismo Preferred-Value.");
      }
      continue;
    }
    const target = Array.from(targets)[0];
    if (active.length === 1 && active[0]!.key.toLowerCase() !== target) {
      add(active[0]!, "duplicate-description-preferred-value-mismatch", "Description",
        "El registro no-deprecated debe ser el destino Preferred-Value de los registros deprecated.");
    }
  }

  const errorCount = issues.filter(issue => issue.severity === "error").length;
  const warningCount = issues.length - errorCount;
  const frozenScopeCounts: IanaRegistryMetadataScopeCounts = Object.freeze({
    individual: scopeCounts.individual,
    macrolanguage: scopeCounts.macrolanguage,
    collection: scopeCounts.collection,
    special: scopeCounts.special,
    "private-use": scopeCounts["private-use"]
  });
  return Object.freeze({
    status: errorCount > 0 ? "invalid" : warningCount > 0 ? "valid-with-warnings" : "valid",
    registryFileDate: registry.fileDate,
    registrySha256: registry.sha256,
    recordsChecked: registry.records.length,
    issueCount: issues.length,
    errorCount,
    warningCount,
    scopeCounts: frozenScopeCounts,
    issues: Object.freeze(issues)
  });
}


/**
 * LNG-001D — verifies a caller-supplied snapshot against an externally
 * trusted, pinned expectation. This module never fetches the source URL.
 *
 * A matching digest proves byte equality with the trusted anchor supplied by
 * the host application; it does not prove how the caller acquired the bytes.
 */
export const IANA_LANGUAGE_SUBTAG_REGISTRY_CANONICAL_URL =
  "https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry" as const;

export interface IanaRegistrySnapshotTrustAnchor {
  readonly sourceUrl: string;
  readonly fileDate: string;
  readonly sha256: string;
  readonly recordCount: number;
}

export type IanaRegistrySnapshotVerificationIssueCode =
  | "invalid-trust-anchor"
  | "unsupported-source-url"
  | "invalid-anchor-file-date"
  | "invalid-anchor-sha256"
  | "invalid-anchor-record-count"
  | "registry-parse-rejected"
  | "file-date-mismatch"
  | "sha256-mismatch"
  | "record-count-mismatch"
  | "metadata-validation-failed";

export interface IanaRegistrySnapshotVerificationIssue {
  readonly code: IanaRegistrySnapshotVerificationIssueCode;
  readonly field?: string;
  readonly message: string;
}

export interface IanaRegistrySnapshotVerification {
  readonly status: "matched" | "mismatch" | "rejected";
  readonly sourceUrl: string | null;
  readonly expected: IanaRegistrySnapshotTrustAnchor | null;
  readonly actual: {
    readonly fileDate: string;
    readonly sha256: string;
    readonly recordCount: number;
  } | null;
  readonly metadataValidation?: IanaRegistryMetadataValidation;
  readonly registry?: IanaLanguageSubtagRegistry;
  readonly issues: readonly IanaRegistrySnapshotVerificationIssue[];
}

function makeSnapshotIssue(
  code: IanaRegistrySnapshotVerificationIssueCode,
  message: string,
  field?: string
): IanaRegistrySnapshotVerificationIssue {
  return Object.freeze({
    code, message, ...(field ? { field } : {})
  });
}

/**
 * Parses a caller-provided snapshot and compares its exact UTF-8 digest,
 * File-Date and record count to an externally trusted pin.
 *
 * The trust anchor must come from trusted application configuration or a
 * separately authenticated manifest. Passing a digest calculated from the
 * same untrusted input would provide consistency, not authenticity.
 */
export function verifyIanaLanguageSubtagRegistrySnapshot(
  registryText: unknown,
  trustAnchorInput: unknown
): IanaRegistrySnapshotVerification {
  const issues: IanaRegistrySnapshotVerificationIssue[] = [];
  if (!trustAnchorInput || typeof trustAnchorInput !== "object" ||
      Array.isArray(trustAnchorInput)) {
    return Object.freeze({
      status: "rejected", sourceUrl: null, expected: null, actual: null,
      issues: Object.freeze([makeSnapshotIssue(
        "invalid-trust-anchor",
        "Debe proporcionarse un objeto de confianza externo con sourceUrl, fileDate, sha256 y recordCount."
      )])
    });
  }

  const anchorCandidate = trustAnchorInput as Partial<IanaRegistrySnapshotTrustAnchor>;
  if (anchorCandidate.sourceUrl !== IANA_LANGUAGE_SUBTAG_REGISTRY_CANONICAL_URL) {
    issues.push(makeSnapshotIssue(
      "unsupported-source-url",
      "El origen declarado no coincide exactamente con la URL canónica oficial de IANA.",
      "sourceUrl"
    ));
  }
  if (typeof anchorCandidate.fileDate !== "string" || !isCalendarDate(anchorCandidate.fileDate)) {
    issues.push(makeSnapshotIssue(
      "invalid-anchor-file-date",
      "fileDate del ancla debe ser una fecha calendario ISO real.",
      "fileDate"
    ));
  }
  if (typeof anchorCandidate.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(anchorCandidate.sha256)) {
    issues.push(makeSnapshotIssue(
      "invalid-anchor-sha256",
      "sha256 del ancla debe contener exactamente 64 dígitos hexadecimales en minúsculas.",
      "sha256"
    ));
  }
  if (!Number.isSafeInteger(anchorCandidate.recordCount) ||
      (anchorCandidate.recordCount ?? 0) < 1 ||
      (anchorCandidate.recordCount ?? 0) > MAX_IANA_REGISTRY_RECORDS) {
    issues.push(makeSnapshotIssue(
      "invalid-anchor-record-count",
      "recordCount del ancla debe ser un entero positivo dentro del límite del parser.",
      "recordCount"
    ));
  }
  if (issues.length > 0) {
    return Object.freeze({
      status: "rejected",
      sourceUrl: typeof anchorCandidate.sourceUrl === "string" ? anchorCandidate.sourceUrl : null,
      expected: null,
      actual: null,
      issues: Object.freeze(issues)
    });
  }

  const anchor: IanaRegistrySnapshotTrustAnchor = Object.freeze({
    sourceUrl: anchorCandidate.sourceUrl!,
    fileDate: anchorCandidate.fileDate!,
    sha256: anchorCandidate.sha256!,
    recordCount: anchorCandidate.recordCount!
  });

  const parsed = parseIanaLanguageSubtagRegistry(registryText);
  if (parsed.status !== "parsed") {
    return Object.freeze({
      status: "rejected",
      sourceUrl: anchor.sourceUrl,
      expected: anchor,
      actual: null,
      issues: Object.freeze([makeSnapshotIssue(
        "registry-parse-rejected",
        "El snapshot no supera el parser estructural: " + parsed.error.code + " — " + parsed.error.message
      )])
    });
  }

  const registry = parsed.registry;
  const actual = Object.freeze({
    fileDate: registry.fileDate,
    sha256: registry.sha256,
    recordCount: registry.recordCount
  });

  if (actual.fileDate !== anchor.fileDate) {
    issues.push(makeSnapshotIssue(
      "file-date-mismatch",
      "File-Date del snapshot no coincide con el valor fijado en el ancla.",
      "fileDate"
    ));
  }
  if (actual.sha256 !== anchor.sha256) {
    issues.push(makeSnapshotIssue(
      "sha256-mismatch",
      "El SHA-256 UTF-8 del snapshot no coincide con el valor fijado en el ancla.",
      "sha256"
    ));
  }
  if (actual.recordCount !== anchor.recordCount) {
    issues.push(makeSnapshotIssue(
      "record-count-mismatch",
      "La cantidad de registros no coincide con el valor fijado en el ancla.",
      "recordCount"
    ));
  }

  const metadataValidation = validateIanaLanguageSubtagRegistryMetadata(registry);
  if (metadataValidation.status === "invalid") {
    issues.push(makeSnapshotIssue(
      "metadata-validation-failed",
      "La segunda fase de metadatos encontró " + metadataValidation.issueCount + " incidencia(s)."
    ));
  }

  const hasMismatch = issues.some(issue =>
    issue.code === "file-date-mismatch" ||
    issue.code === "sha256-mismatch" ||
    issue.code === "record-count-mismatch"
  );
  const status = metadataValidation.status === "invalid"
    ? "rejected"
    : hasMismatch ? "mismatch" : "matched";

  return Object.freeze({
    status,
    sourceUrl: anchor.sourceUrl,
    expected: anchor,
    actual,
    metadataValidation,
    ...(status === "matched" ? { registry } : {}),
    issues: Object.freeze(issues)
  });
}
