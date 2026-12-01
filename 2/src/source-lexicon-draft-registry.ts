import { sha256Bytes, utf8Encode } from "./sha256-utf8.js";

const LANGUAGES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const REGISTRY_KEYS = new Set([
  "schemaVersion","registryId","createdAt","status","candidateFamily","packageIntegration",
  "sourcePolicy","authorship","reviewStatus","reasonForSeparation","languageCount","entriesPerLanguage",
  "totalEntries","totalFiles","hashPolicy","entries"
]);
const ENTRY_KEYS = new Set([
  "languageTag","languageLabel","variantTag","relativePath","entryCount","byteLength",
  "gitBlobSha1","reviewStatus","packageManifestReference"
]);
const JSONL_KEYS = new Set([
  "schemaVersion","entryId","conceptId","languageTag","variantTag","lemma","partOfSpeech",
  "glossEs","definitionEs","authorship","sourcePolicy","reviewStatus"
]);
const OPTIONAL_JSONL_KEYS = new Set(["semanticScopeEs"]);
const MAX_REGISTRY_BYTES = 2 * 1024 * 1024;
const MAX_DRAFT_BYTES = 8 * 1024 * 1024;
const ENTRIES_PER_LANGUAGE = 32;
const REVIEW_PENDING = "pending-native-speaker-review";
const AUTHORSHIP = "assistant-generated-original-draft";

export interface UnregisteredLexiconDraftFile {
  readonly languageTag: string;
  readonly rawBytes: Uint8Array;
}

export interface UnregisteredLexiconDraftRegistryInput {
  readonly registry: unknown;
  readonly files: readonly UnregisteredLexiconDraftFile[];
  readonly activeConceptIdsByLanguage: Readonly<Record<string, readonly string[]>>;
  readonly packageManifestResourcePathsByLanguage: Readonly<Record<string, readonly string[]>>;
}

export interface UnregisteredLexiconDraftLanguageResult {
  readonly languageTag: string;
  readonly fileCount: 1;
  readonly entryCount: number;
  readonly distinctConceptCount: number;
  readonly activeConceptCount: number;
  readonly activeConceptOverlapCount: number;
  readonly resourceRegistered: false;
  readonly reviewStatus: typeof REVIEW_PENDING;
  readonly resourceSha256: string;
  readonly resourceGitBlobSha1: string;
}

export interface UnregisteredLexiconDraftRegistryResult {
  readonly ingestion: "narrative-intelligence/unregistered-lexicon-draft-registry";
  readonly version: "0.1.0";
  readonly status: "verified-unregistered-draft" | "partial-unregistered-draft";
  readonly registryId: "own-lexicon-draft-v0.3.0-30-languages";
  readonly packageIntegration: false;
  readonly languageCount: 30;
  readonly fileCount: 30;
  readonly entryCount: 960;
  readonly entriesPerLanguage: 32;
  readonly reviewStatus: typeof REVIEW_PENDING;
  readonly authorship: typeof AUTHORSHIP;
  readonly activeOverlapCheckStatus: "complete" | "partial";
  readonly activeOverlapCheckedLanguageCount: number;
  readonly activeConceptOverlapCount: number;
  readonly manifestReferenceCheckStatus: "complete" | "partial";
  readonly manifestReferenceCheckedLanguageCount: number;
  readonly activeManifestDraftReferenceCount: 0;
  readonly languages: readonly UnregisteredLexiconDraftLanguageResult[];
  readonly warnings: readonly string[];
  readonly gateEffect: "none";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function exactKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  required: readonly string[],
  label: string
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new TypeError(label + " contiene el campo no admitido " + key + ".");
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) throw new TypeError(label + " no contiene " + key + ".");
  }
}

function string(value: unknown, label: string, max: number): string {
  if (typeof value !== "string" || value.length === 0 || value.length > max ||
      value.trim() !== value || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  return value;
}

function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(label + " debe ser un entero válido.");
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

function decodeUtf8Strict(bytes: Uint8Array, label: string): string {
  const parts: string[] = [];
  const units: number[] = [];
  const flush = (): void => {
    if (units.length > 0) {
      parts.push(String.fromCharCode(...units));
      units.length = 0;
    }
  };
  const continuation = (index: number): number => {
    if (index >= bytes.length) throw new Error(label + " termina dentro de una secuencia UTF-8.");
    const value = bytes[index]!;
    if ((value & 0xc0) !== 0x80) throw new Error(label + " contiene una continuación UTF-8 inválida.");
    return value & 0x3f;
  };

  for (let index = 0; index < bytes.length; index += 1) {
    const first = bytes[index]!;
    let codePoint: number;
    let second: number;
    let third: number;
    let fourth: number;
    if (first <= 0x7f) {
      codePoint = first;
    } else if (first >= 0xc2 && first <= 0xdf) {
      second = continuation(index + 1);
      codePoint = ((first & 0x1f) << 6) | second;
      index += 1;
    } else if (first >= 0xe0 && first <= 0xef) {
      const next = bytes[index + 1];
      if (next === undefined || (next & 0xc0) !== 0x80) {
        throw new Error(label + " contiene una secuencia UTF-8 de tres bytes inválida.");
      }
      if (first === 0xe0 && next < 0xa0) throw new Error(label + " contiene una codificación UTF-8 sobrelarga.");
      if (first === 0xed && next >= 0xa0) throw new Error(label + " codifica un sustituto UTF-16 inválido.");
      second = next & 0x3f;
      third = continuation(index + 2);
      codePoint = ((first & 0x0f) << 12) | (second << 6) | third;
      index += 2;
    } else if (first >= 0xf0 && first <= 0xf4) {
      const next = bytes[index + 1];
      if (next === undefined || (next & 0xc0) !== 0x80) {
        throw new Error(label + " contiene una secuencia UTF-8 de cuatro bytes inválida.");
      }
      if (first === 0xf0 && next < 0x90) throw new Error(label + " contiene una codificación UTF-8 sobrelarga.");
      if (first === 0xf4 && next > 0x8f) throw new Error(label + " contiene un punto de código fuera de Unicode.");
      second = next & 0x3f;
      third = continuation(index + 2);
      fourth = continuation(index + 3);
      codePoint = ((first & 0x07) << 18) | (second << 12) | (third << 6) | fourth;
      index += 3;
    } else {
      throw new Error(label + " contiene un byte inicial UTF-8 inválido.");
    }

    if (codePoint <= 0xffff) {
      units.push(codePoint);
    } else {
      const adjusted = codePoint - 0x10000;
      units.push(0xd800 + (adjusted >>> 10), 0xdc00 + (adjusted & 0x3ff));
    }
    if (units.length >= 4096) flush();
  }
  flush();
  return parts.join("");
}

function rotateLeft(value: number, count: number): number {
  return ((value << count) | (value >>> (32 - count))) >>> 0;
}

/**
 * SHA-1 de objeto Git propio: hash("blob " + byteLength + NUL + bytes).
 * Se usa solo para comprobar la identidad fijada en el registro Git;
 * SHA-256 se calcula también y es el digest de integridad reportado.
 */
export function gitBlobSha1(bytes: Uint8Array): string {
  if (!(bytes instanceof Uint8Array)) throw new TypeError("gitBlobSha1 requiere Uint8Array.");
  if (bytes.byteLength > MAX_DRAFT_BYTES) throw new RangeError("El borrador supera el límite de 8 MiB.");
  const prefix = utf8Encode("blob " + bytes.byteLength + "\u0000");
  const message = new Uint8Array(prefix.byteLength + bytes.byteLength);
  message.set(prefix);
  message.set(bytes, prefix.byteLength);

  const paddedLength = Math.ceil((message.byteLength + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(message);
  padded[message.byteLength] = 0x80;
  const bitLengthLow = (message.byteLength * 8) >>> 0;
  const bitLengthHigh = Math.floor(message.byteLength / 0x20000000) >>> 0;
  const lengthOffset = paddedLength - 8;
  padded[lengthOffset] = (bitLengthHigh >>> 24) & 0xff;
  padded[lengthOffset + 1] = (bitLengthHigh >>> 16) & 0xff;
  padded[lengthOffset + 2] = (bitLengthHigh >>> 8) & 0xff;
  padded[lengthOffset + 3] = bitLengthHigh & 0xff;
  padded[lengthOffset + 4] = (bitLengthLow >>> 24) & 0xff;
  padded[lengthOffset + 5] = (bitLengthLow >>> 16) & 0xff;
  padded[lengthOffset + 6] = (bitLengthLow >>> 8) & 0xff;
  padded[lengthOffset + 7] = bitLengthLow & 0xff;

  const hash = Uint32Array.from([0x67452301,0xefcdab89,0x98badcfe,0x10325476,0xc3d2e1f0]);
  const words = new Uint32Array(80);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      const at = offset + (index * 4);
      words[index] = (
        (padded[at]! << 24) |
        (padded[at + 1]! << 16) |
        (padded[at + 2]! << 8) |
        padded[at + 3]!
      ) >>> 0;
    }
    for (let index = 16; index < 80; index += 1) {
      words[index] = rotateLeft(
        words[index - 3]! ^ words[index - 8]! ^ words[index - 14]! ^ words[index - 16]!,
        1
      );
    }

    let a = hash[0]!;
    let b = hash[1]!;
    let c = hash[2]!;
    let d = hash[3]!;
    let e = hash[4]!;
    for (let index = 0; index < 80; index += 1) {
      let f: number;
      let k: number;
      if (index < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (index < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (index < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (rotateLeft(a, 5) + f + e + k + words[index]!) >>> 0;
      e = d;
      d = c;
      c = rotateLeft(b, 30);
      b = a;
      a = temp;
    }
    hash[0] = (hash[0]! + a) >>> 0;
    hash[1] = (hash[1]! + b) >>> 0;
    hash[2] = (hash[2]! + c) >>> 0;
    hash[3] = (hash[3]! + d) >>> 0;
    hash[4] = (hash[4]! + e) >>> 0;
  }
  return [...hash].map(word => word.toString(16).padStart(8, "0")).join("");
}

function validateRegistry(value: unknown): readonly Record<string, unknown>[] {
  if (!isRecord(value)) throw new TypeError("El registro de borradores debe ser un objeto plano.");
  exactKeys(value, REGISTRY_KEYS, [...REGISTRY_KEYS], "registry");
  if (value.schemaVersion !== "1.0.0" ||
      value.registryId !== "own-lexicon-draft-v0.3.0-30-languages" ||
      value.status !== "unregistered-draft" ||
      value.candidateFamily !== "lexicon" ||
      value.packageIntegration !== false ||
      value.sourcePolicy !== "no-third-party-dataset-used" ||
      value.authorship !== AUTHORSHIP ||
      value.reviewStatus !== REVIEW_PENDING) {
    throw new Error("El registro v0.3.0 no mantiene su identidad de borrador propio no registrado y pendiente.");
  }
  string(value.reasonForSeparation, "registry.reasonForSeparation", 2048);
  const createdAt = string(value.createdAt, "registry.createdAt", 32);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(createdAt) ||
      !Number.isFinite(Date.parse(createdAt + "T00:00:00.000Z"))) {
    throw new TypeError("registry.createdAt debe ser una fecha YYYY-MM-DD.");
  }
  if (integer(value.languageCount, "registry.languageCount", 0, 30) !== 30 ||
      integer(value.entriesPerLanguage, "registry.entriesPerLanguage", 0, 32) !== ENTRIES_PER_LANGUAGE ||
      integer(value.totalEntries, "registry.totalEntries", 0, 960) !== 960 ||
      integer(value.totalFiles, "registry.totalFiles", 0, 30) !== 30) {
    throw new Error("El registro v0.3.0 no declara exactamente 30 archivos y 960 entradas.");
  }
  if (!isRecord(value.hashPolicy)) throw new TypeError("registry.hashPolicy no es válido.");
  exactKeys(value.hashPolicy, new Set(["pinnedIdentity","runtimeDigest","runtimeDigestAuthority"]),
    ["pinnedIdentity","runtimeDigest","runtimeDigestAuthority"], "registry.hashPolicy");
  if (value.hashPolicy.pinnedIdentity !== "git-blob-sha1" ||
      value.hashPolicy.runtimeDigest !== "sha256" ||
      value.hashPolicy.runtimeDigestAuthority !== "node:crypto over exact file bytes") {
    throw new Error("La política de hashes del registro v0.3.0 no es compatible.");
  }
  if (!Array.isArray(value.entries) || value.entries.length !== 30) {
    throw new Error("registry.entries debe contener exactamente 30 idiomas.");
  }
  const byLanguage = new Map<string, Record<string, unknown>>();
  for (let index = 0; index < value.entries.length; index += 1) {
    const item = value.entries[index];
    if (!isRecord(item)) throw new TypeError("registry.entries[" + index + "] no es un objeto.");
    exactKeys(item, ENTRY_KEYS, [...ENTRY_KEYS], "registry.entries[" + index + "]");
    const languageTag = string(item.languageTag, "entry.languageTag", 3);
    if (!LANGUAGES.includes(languageTag) || byLanguage.has(languageTag)) {
      throw new Error("El registro contiene un idioma desconocido o duplicado.");
    }
    const expectedPath = "packages/" + languageTag + "/drafts/own-expanded-lexicon-0.3.0.jsonl";
    if (item.variantTag !== languageTag ||
        item.relativePath !== expectedPath ||
        integer(item.entryCount, "entry.entryCount", 0, ENTRIES_PER_LANGUAGE) !== ENTRIES_PER_LANGUAGE ||
        integer(item.byteLength, "entry.byteLength", 1, MAX_DRAFT_BYTES) <= 0 ||
        typeof item.gitBlobSha1 !== "string" ||
        !/^[a-f0-9]{40}$/u.test(item.gitBlobSha1) ||
        item.reviewStatus !== REVIEW_PENDING ||
        item.packageManifestReference !== false) {
      throw new Error("La ficha de borrador no coincide con el contrato fijo de " + languageTag + ".");
    }
    byLanguage.set(languageTag, item);
  }
  for (const language of LANGUAGES) {
    if (!byLanguage.has(language)) throw new Error("El registro no contiene el idioma " + language + ".");
  }
  return Object.freeze(LANGUAGES.map(language => byLanguage.get(language)!));
}

function validateDraftFile(
  languageTag: string,
  bytesValue: unknown,
  registryEntry: Record<string, unknown>,
  activeConceptIds: ReadonlySet<string>
): UnregisteredLexiconDraftLanguageResult {
  if (!(bytesValue instanceof Uint8Array)) throw new TypeError(languageTag + ": los bytes del borrador deben ser Uint8Array.");
  const bytes = bytesValue;
  if (bytes.byteLength !== registryEntry.byteLength) {
    throw new Error(languageTag + ": byteLength del borrador no coincide con el registro.");
  }
  if (gitBlobSha1(bytes) !== registryEntry.gitBlobSha1) {
    throw new Error(languageTag + ": Git blob SHA-1 del borrador no coincide con el registro.");
  }
  const jsonlText = decodeUtf8Strict(bytes, languageTag + " JSONL");
  if (!jsonlText.endsWith("\n") || jsonlText.includes("\r")) {
    throw new Error(languageTag + ": JSONL debe terminar en LF y no contener CR.");
  }
  const lines = jsonlText.slice(0, -1).split("\n");
  if (lines.length !== ENTRIES_PER_LANGUAGE || lines.some(line => line.length === 0)) {
    throw new Error(languageTag + ": se esperaban exactamente 32 líneas JSONL no vacías.");
  }

  const entryIds = new Set<string>();
  const conceptIds = new Set<string>();
  let entryAuthorship: string | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    let parsed: unknown;
    try { parsed = JSON.parse(lines[index]!) as unknown; }
    catch { throw new Error(languageTag + ": JSON inválido en la fila " + (index + 1) + "."); }
    if (!isRecord(parsed)) throw new TypeError(languageTag + ": la fila " + (index + 1) + " no es un objeto.");
    exactKeys(parsed, new Set([...JSONL_KEYS, ...OPTIONAL_JSONL_KEYS]), [...JSONL_KEYS],
      languageTag + ".rows[" + index + "]");
    if (parsed.schemaVersion !== "1.0.0" ||
        parsed.authorship !== AUTHORSHIP ||
        parsed.sourcePolicy !== "no-third-party-dataset-used" ||
        parsed.reviewStatus !== REVIEW_PENDING) {
      throw new Error(languageTag + ": la fila " + (index + 1) + " no conserva autoría/revisión del borrador.");
    }
    entryAuthorship = string(parsed.authorship, languageTag + ".authorship", 80);
    const entryId = string(parsed.entryId, languageTag + ".entryId", 160);
    const conceptId = string(parsed.conceptId, languageTag + ".conceptId", 96);
    const lemma = string(parsed.lemma, languageTag + ".lemma", 512);
    const partOfSpeech = string(parsed.partOfSpeech, languageTag + ".partOfSpeech", 48);
    const glossEs = string(parsed.glossEs, languageTag + ".glossEs", 1024);
    const definitionEs = string(parsed.definitionEs, languageTag + ".definitionEs", 4096);
    if (Object.hasOwn(parsed, "semanticScopeEs")) {
      const scope = string(parsed.semanticScopeEs, languageTag + ".semanticScopeEs", 4096);
      if (!wellFormed(scope)) throw new TypeError(languageTag + ": semanticScopeEs contiene Unicode inválido.");
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(entryId) ||
        !/^[A-Z][A-Z0-9_]{0,95}$/u.test(conceptId) ||
        entryId !== languageTag + "-" + conceptId.toLowerCase() + "-003" ||
        !/^[a-z][a-z-]*$/u.test(partOfSpeech) ||
        parsed.languageTag !== languageTag || parsed.variantTag !== languageTag ||
        !wellFormed(lemma) || !wellFormed(glossEs) || !wellFormed(definitionEs)) {
      throw new Error(languageTag + ": la fila " + (index + 1) + " contiene campos inválidos o un tag distinto.");
    }
    if (entryIds.has(entryId)) throw new Error(languageTag + ": entryId duplicado.");
    if (conceptIds.has(conceptId)) throw new Error(languageTag + ": conceptId duplicado.");
    entryIds.add(entryId);
    conceptIds.add(conceptId);
  }

  let overlapCount = 0;
  for (const conceptId of conceptIds) {
    if (activeConceptIds.has(conceptId)) overlapCount += 1;
  }
  if (overlapCount > 0) {
    throw new Error(languageTag + ": se detectaron " + overlapCount + " conceptId que se solapan con léxicos activos.");
  }

  return Object.freeze({
    languageTag,
    fileCount: 1,
    entryCount: entryIds.size,
    distinctConceptCount: conceptIds.size,
    activeConceptCount: activeConceptIds.size,
    activeConceptOverlapCount: overlapCount,
    resourceRegistered: false,
    reviewStatus: REVIEW_PENDING,
    resourceSha256: sha256Bytes(bytes),
    resourceGitBlobSha1: String(registryEntry.gitBlobSha1)
  });
}

/**
 * Audita la expansión léxica v0.3.0 mantenida fuera de manifest.resources.
 * No la activa, no la suma al inventario aceptado ni la confunde con corpus.
 * Devuelve únicamente métricas y hashes: nunca lemas, glosas o definiciones.
 */
export function auditUnregisteredSourceLexiconDraftRegistry(
  input: UnregisteredLexiconDraftRegistryInput
): UnregisteredLexiconDraftRegistryResult {
  if (!isRecord(input)) throw new TypeError("La entrada de auditoría de borradores debe ser un objeto.");
  const registryEntries = validateRegistry(input.registry);
  if (!Array.isArray(input.files) || input.files.length !== 30) {
    throw new Error("La auditoría requiere los 30 archivos declarados por el registro.");
  }
  const filesByLanguage = new Map<string, Uint8Array>();
  for (const item of input.files) {
    if (!isRecord(item) || typeof item.languageTag !== "string" ||
        !(item.rawBytes instanceof Uint8Array) || filesByLanguage.has(item.languageTag)) {
      throw new TypeError("La lista de archivos contiene una entrada inválida o duplicada.");
    }
    filesByLanguage.set(item.languageTag, item.rawBytes);
  }
  if (filesByLanguage.size !== 30) throw new Error("La lista no contiene exactamente 30 idiomas únicos.");

  const activeMap = input.activeConceptIdsByLanguage;
  if (!isRecord(activeMap)) throw new TypeError("activeConceptIdsByLanguage debe ser un objeto plano.");
  const manifestMap = input.packageManifestResourcePathsByLanguage;
  if (!isRecord(manifestMap)) throw new TypeError("packageManifestResourcePathsByLanguage debe ser un objeto plano.");
  const results: UnregisteredLexiconDraftLanguageResult[] = [];
  let checkedActiveLanguages = 0;
  let checkedManifestLanguages = 0;
  let totalEntries = 0;
  let totalOverlap = 0;
  for (let index = 0; index < LANGUAGES.length; index += 1) {
    const language = LANGUAGES[index]!;
    const registryEntry = registryEntries[index]!;
    const bytes = filesByLanguage.get(language);
    if (!bytes) throw new Error("Falta el archivo de borrador del idioma " + language + ".");
    const rawManifestPaths = manifestMap[language];
    if (Array.isArray(rawManifestPaths)) {
      const registryPath = string(registryEntry.relativePath, language + ".draftRelativePath", 512);
      const packagePrefix = "packages/" + language + "/";
      if (!registryPath.startsWith(packagePrefix)) {
        throw new Error(language + ": la ruta del borrador no está confinada al paquete esperado.");
      }
      const packageRelativePath = registryPath.slice(packagePrefix.length);
      const manifestPaths = new Set<string>();
      for (let pathIndex = 0; pathIndex < rawManifestPaths.length; pathIndex += 1) {
        const manifestPath = string(rawManifestPaths[pathIndex], language + ".manifestResourcePaths[" + pathIndex + "]", 512);
        if (manifestPath.startsWith("/") || manifestPath.includes(String.fromCharCode(92)) ||
            manifestPath.includes(":") || manifestPath.split("/").some(segment =>
              segment.length === 0 || segment === "." || segment === "..")) {
          throw new Error(language + ": el manifiesto contiene una ruta no canónica o fuera del paquete.");
        }
        if (manifestPaths.has(manifestPath)) {
          throw new Error(language + ": el manifiesto contiene rutas de recurso duplicadas.");
        }
        manifestPaths.add(manifestPath);
      }
      if (manifestPaths.has(packageRelativePath)) {
        throw new Error(language + ": el manifiesto activo referencia el borrador que se declara no registrado.");
      }
      checkedManifestLanguages += 1;
    }
    const activeValues = activeMap[language];
    const activeIds = new Set<string>();
    if (Array.isArray(activeValues)) {
      for (const value of activeValues) {
        if (typeof value !== "string" || !/^[A-Z][A-Z0-9_]{0,95}$/u.test(value)) {
          throw new TypeError(language + ": activeConceptIds contiene un ID inválido.");
        }
        if (activeIds.has(value)) throw new Error(language + ": activeConceptIds contiene duplicados.");
        activeIds.add(value);
      }
      if (activeIds.size === 48) checkedActiveLanguages += 1;
    }
    const result = validateDraftFile(language, bytes, registryEntry, activeIds);
    results.push(result);
    totalEntries += result.entryCount;
    totalOverlap += result.activeConceptOverlapCount;
  }
  if (totalEntries !== 960) throw new Error("El total de entradas del borrador no coincide con 960.");
  if (totalOverlap !== 0) throw new Error("La expansión léxica contiene solapamientos con el léxico activo.");

  const activeOverlapComplete = checkedActiveLanguages === 30;
  const manifestReferenceCheckComplete = checkedManifestLanguages === 30;
  const fullyVerified = activeOverlapComplete && manifestReferenceCheckComplete;

  return Object.freeze({
    ingestion: "narrative-intelligence/unregistered-lexicon-draft-registry",
    version: "0.1.0",
    status: fullyVerified ? "verified-unregistered-draft" : "partial-unregistered-draft",
    registryId: "own-lexicon-draft-v0.3.0-30-languages",
    packageIntegration: false,
    languageCount: 30,
    fileCount: 30,
    entryCount: totalEntries,
    entriesPerLanguage: ENTRIES_PER_LANGUAGE,
    reviewStatus: REVIEW_PENDING,
    authorship: AUTHORSHIP,
    activeOverlapCheckStatus: activeOverlapComplete ? "complete" : "partial",
    activeOverlapCheckedLanguageCount: checkedActiveLanguages,
    activeConceptOverlapCount: totalOverlap,
    manifestReferenceCheckStatus: manifestReferenceCheckComplete ? "complete" : "partial",
    manifestReferenceCheckedLanguageCount: checkedManifestLanguages,
    activeManifestDraftReferenceCount: 0,
    languages: Object.freeze(results),
    warnings: Object.freeze([
      "Los 30 archivos se validaron como borradores propios asistidos por IA, separados de los manifiestos funcionales.",
      "packageIntegration=false: estos archivos no son recursos activos de manifest.resources y no se suman al inventario aceptado.",
      "Todas las entradas mantienen pending-native-speaker-review; no equivalen a vocabulario humano validado ni a corpus literario/dialogal.",
      "El resultado solo expone conteos y hashes; no devuelve lemas, glosas ni definiciones.",
      checkedActiveLanguages === 30
        ? "La comparación de conceptId se ejecutó contra los léxicos activos de los 30 idiomas y no encontró solapamientos."
        : "La comparación de conceptId con los léxicos activos fue parcial; faltan " + (30 - checkedActiveLanguages) + " idiomas en el mapa de conceptos activos.",
      checkedManifestLanguages === 30
        ? "Se comprobaron los 30 manifiestos activos; ninguno referencia la ruta JSONL de su borrador v0.3.0."
        : "La comprobación de referencias a manifiestos fue parcial; faltan " + (30 - checkedManifestLanguages) + " manifiestos.",
      "Esta auditoría no altera G-DATA-30, G-EXTRACT-30 ni habilita interpretación."
    ]),
    gateEffect: "none"
  });
}
