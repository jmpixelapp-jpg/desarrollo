#!/usr/bin/env node
/**
 * Importación local de documentos de corpus originales en JSONL.
 * La API valida procedencia, derechos, privacidad, manifiesto y extracción;
 * el informe resultante no incluye texto literal ni persiste el corpus.
 */
import { constants as fsConstants } from "node:fs";
import { lstat, open, readFile, realpath, unlink } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ingestSourceCorpusJsonlResource,
  sha256Bytes
} from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { auditOriginalSourceIntake } from "./audit-original-source-intake.mjs";
import { assessSourceLanguageVariant } from "../dist/index.js";

export const SOURCE_CORPUS_JSONL_CLI_VERSION = "0.1.0";
export const MAX_SOURCE_CORPUS_JSONL_BYTES = 64 * 1024 * 1024;
export const MAX_SOURCE_CORPUS_MANIFEST_BYTES = 1024 * 1024;
export const DEFAULT_PRIVATE_SOURCE_INTAKE_WORKSPACE =
  resolve(dirname(fileURLToPath(import.meta.url)), "../.private-source-intake-v2");

const RESOURCE_TEMPLATE_KEYS = Object.freeze([
  "resourceId", "family", "relativePath", "languageTag", "variantTags",
  "observedScripts", "direction", "origin", "rightsHolderReference",
  "rightsGrantReference", "creatorReference", "sourceReference", "createdAt",
  "privacyStatus", "review"
]);
const REVIEW_KEYS = Object.freeze([
  "status", "reviewerReferences", "evidenceReference", "reviewedAt",
  "adjudicationReference"
]);
function validateHumanAuthorshipDeclaration(declaration, creatorReference) {
  const internalReference=value=>typeof value==="string"&&
    /^internal-[A-Za-z0-9._:-]{3,200}$/u.test(value);
  const timestamp=declaration?.declaredAt;
  const parsedTimestamp=typeof timestamp==="string"?new Date(timestamp):null;
  const validTimestamp=parsedTimestamp!==null&&Number.isFinite(parsedTimestamp.getTime())&&
    parsedTimestamp.toISOString()===timestamp;
  if(!declaration||declaration.schemaVersion!=="1.0.0"||
     declaration.classification!=="human-original"||
     declaration.humanAuthored!==true||
     declaration.aiAssistance!=="none"||
     !internalReference(creatorReference)||
     declaration.creatorReference!==creatorReference||
     !internalReference(declaration.declarationReference)||
     !validTimestamp){
    throw new Error("El almacenamiento privado exige authorshipDeclaration válida: human-original, humanAuthored=true, aiAssistance=none, creador coincidente, referencia interna y fecha ISO-8601.");
  }
  return Object.freeze({
    schemaVersion:"1.0.0",
    classification:"human-original",
    humanAuthored:true,
    aiAssistance:"none",
    creatorReference,
    declarationReference:declaration.declarationReference,
    declaredAt:timestamp
  });
}

const ALLOWED_DIRECTIONS = new Set([
  "ltr", "rtl", "mixed", "neutral", "partially-determined", "unclassified"
]);
const ALLOWED_SCRIPTS = new Set([
  "Latn", "Cyrl", "Grek", "Arab", "Hebr", "Hani", "Hira", "Kana",
  "Hang", "Deva", "Beng", "Thai", "Taml"
]);

const HELP = [
  "Importación local de corpus original JSONL — Área 2",
  "",
  "Uso:",
  "  npm run ingest:source-corpus-jsonl -- --manifest ./es-manifest.json --input ./es-corpus.jsonl --pretty",
  "  npm run ingest:source-corpus-jsonl -- --manifest ./ja-manifest.json --input ./ja-corpus.jsonl --output ./reports/ja-ingestion.json",
  "  npm run ingest:source-corpus-jsonl -- --manifest ./es-MX-manifest.json --input ./es-MX.jsonl --store-private-intake",
  "",
  "Obligatorios:",
  "  --manifest PATH   Metadatos de recurso y alcance del idioma, en JSON.",
  "  --input PATH|-    JSONL original UTF-8 local o stdin (-).",
  "",
  "Opcionales:",
  "  --output PATH     Guarda el informe JSON sin sobrescribir archivos existentes.",
  "  --store-private-intake  Guarda originales humanos declarados en el slot privado 2/.private-source-intake-v2.",
  "  --workspace PATH  Workspace privado personalizado (solo con --store-private-intake).",
  "  --pretty          Indenta el informe.",
  "  --help            Muestra esta ayuda.",
  "",
  "El manifiesto declara idioma base, los tags objetivo completos y los metadatos",
  "del recurso. El CLI calcula SHA-256 y longitud de los bytes JSONL exactos.",
  "No crea autoría, permisos, revisión ni aprobación. Los recursos pending siguen pending.",
  "Sin --store-private-intake solo analiza. Con esa opción guarda el JSONL original en un slot vacío",
  "del workspace privado y ejecuta su preflight; el informe nunca contiene los textos."
].join("\n");

const VALUE_OPTIONS = new Set(["--manifest", "--input", "--output", "--workspace"]);
const BOOLEAN_OPTIONS = new Set(["--pretty", "--help", "--store-private-intake"]);

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function assertExactKeys(value, expected, label) {
  if (!isPlainRecord(value)) throw new TypeError(label + " debe ser un objeto JSON.");
  const keys = Object.keys(value);
  const unexpected = keys.filter(key => !expected.includes(key));
  const missing = expected.filter(key => !Object.hasOwn(value, key));
  if (unexpected.length || missing.length) {
    throw new TypeError(
      label + " tiene campos no admitidos o ausentes" +
      (unexpected.length ? " (extra: " + unexpected.join(", ") + ")" : "") +
      (missing.length ? " (faltan: " + missing.join(", ") + ")" : "") + "."
    );
  }
}

function requireString(value, label, max = 512) {
  if (typeof value !== "string" || value.length === 0 || value.length > max ||
      value.trim() !== value || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " debe ser una cadena no vacía válida.");
  }
  return value;
}

function requireUniqueStrings(value, label, maxCount = 64, maxItemLength = 128) {
  if (!Array.isArray(value) || value.length === 0 || value.length > maxCount) {
    throw new TypeError(label + " debe ser una lista no vacía dentro del límite.");
  }
  const items = value.map((item, index) => requireString(item, label + "[" + index + "]", maxItemLength));
  if (new Set(items).size !== items.length) throw new Error(label + " contiene duplicados.");
  return Object.freeze(items);
}

function validateRelativeResourcePath(value) {
  const path = requireString(value, "resource.relativePath", 512);
  if (path.startsWith("/") || path.includes("\\") || path.includes(":") ||
      path.split("/").some(part => part === "" || part === "." || part === "..")) {
    throw new Error("resource.relativePath debe ser una ruta relativa segura.");
  }
  return path;
}

function validateReview(value) {
  if (!isPlainRecord(value)) throw new TypeError("resource.review debe ser un objeto.");
  const keys = Object.keys(value);
  if (keys.some(key => !REVIEW_KEYS.includes(key)) ||
      !["status", "reviewerReferences", "evidenceReference"].every(key => Object.hasOwn(value, key))) {
    throw new TypeError("resource.review contiene campos no admitidos o ausentes.");
  }
  if (value.status !== "pending" && value.status !== "approved") {
    throw new Error("resource.review.status debe ser pending o approved; un recurso rejected no se procesa.");
  }
  if (!Array.isArray(value.reviewerReferences) ||
      !value.reviewerReferences.every(item => typeof item === "string") ||
      new Set(value.reviewerReferences).size !== value.reviewerReferences.length) {
    throw new TypeError("resource.review.reviewerReferences no es una lista válida.");
  }
  const reviewerReferences = value.reviewerReferences.map((item, index) =>
    requireString(item, "resource.review.reviewerReferences[" + index + "]", 256)
  );
  if (value.status === "approved" && reviewerReferences.length < 2) {
    throw new Error("Una revisión declarada approved requiere al menos dos referencias de revisores.");
  }
  if (value.status === "pending" && reviewerReferences.length !== 0) {
    throw new Error("Un recurso pending no puede declarar revisores como si ya hubieran aprobado.");
  }
  const review = {
    status: value.status,
    reviewerReferences: Object.freeze(reviewerReferences),
    evidenceReference: requireString(value.evidenceReference, "resource.review.evidenceReference", 256)
  };
  if (Object.hasOwn(value, "reviewedAt")) {
    const reviewedAt = requireString(value.reviewedAt, "resource.review.reviewedAt", 40);
    const timestamp = Date.parse(reviewedAt);
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== reviewedAt) {
      throw new TypeError("resource.review.reviewedAt debe ser una fecha UTC ISO 8601 canónica.");
    }
    review.reviewedAt = reviewedAt;
  }
  if (Object.hasOwn(value, "adjudicationReference")) {
    review.adjudicationReference = requireString(
      value.adjudicationReference, "resource.review.adjudicationReference", 256
    );
  }
  if (value.status === "approved" &&
      (!Object.hasOwn(review, "reviewedAt") || !Object.hasOwn(review, "adjudicationReference"))) {
    throw new Error("Una revisión approved requiere reviewedAt y adjudicationReference.");
  }
  return Object.freeze(review);
}

export function parseSourceCorpusJsonlCliArguments(argv) {
  const values = Object.create(null);
  const flags = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (BOOLEAN_OPTIONS.has(token)) {
      if (flags.has(token)) throw new Error("Opción repetida: " + token);
      flags.add(token);
      continue;
    }
    if (!VALUE_OPTIONS.has(token)) throw new Error("Opción desconocida: " + token);
    if (Object.hasOwn(values, token)) throw new Error("Opción repetida: " + token);
    const value = argv[index + 1];
    if (typeof value !== "string" || (value.startsWith("--") && value !== "-")) {
      throw new Error("Falta el valor para " + token + ".");
    }
    values[token] = value;
    index += 1;
  }
  if (flags.has("--help")) return Object.freeze({ help: true });
  for (const required of ["--manifest", "--input"]) {
    if (!Object.hasOwn(values, required)) throw new Error("Falta la opción obligatoria " + required + ".");
  }
  if (values["--manifest"] === "-") throw new Error("--manifest debe ser un archivo local, no stdin.");
  const storePrivateIntake = flags.has("--store-private-intake");
  if (Object.hasOwn(values, "--workspace") && !storePrivateIntake) {
    throw new Error("--workspace solo se permite con --store-private-intake.");
  }
  return Object.freeze({
    help: false,
    manifestPath: values["--manifest"],
    inputPath: values["--input"],
    outputPath: values["--output"] ?? null,
    storePrivateIntake,
    workspacePath: values["--workspace"] ?? DEFAULT_PRIVATE_SOURCE_INTAKE_WORKSPACE,
    pretty: flags.has("--pretty")
  });
}

export async function validateSourceCorpusJsonlManifest(value, rawBytes, catalog = null) {
  assertExactKeys(
    value,
    ["schemaVersion", "projectId", "baseLanguage", "targetVariantTags", "resource"],
    "manifest"
  );
  if (value.schemaVersion !== "1.0.0") throw new Error("manifest.schemaVersion no soportada.");
  const projectId = requireString(value.projectId, "manifest.projectId", 256);
  const baseLanguage = requireString(value.baseLanguage, "manifest.baseLanguage", 8);
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  if (!targetCatalog.packages.has(baseLanguage)) {
    throw new Error("manifest.baseLanguage no pertenece a los 30 idiomas.");
  }
  const expectedTags = targetCatalog.packages.get(baseLanguage).targetVariantTags;
  const targetVariantTags = requireUniqueStrings(
    value.targetVariantTags, "manifest.targetVariantTags", 64, 128
  );
  if (targetVariantTags.length !== expectedTags.length ||
      expectedTags.some(tag => !targetVariantTags.includes(tag))) {
    throw new Error("manifest.targetVariantTags debe incluir exactamente los tags del catálogo para el idioma base.");
  }

  const resourceDeclaration = { ...value.resource };
  const authorshipDeclaration = resourceDeclaration.authorshipDeclaration;
  delete resourceDeclaration.authorshipDeclaration;
  assertExactKeys(resourceDeclaration, RESOURCE_TEMPLATE_KEYS, "manifest.resource");
  if (authorshipDeclaration !== undefined) validateHumanAuthorshipDeclaration(authorshipDeclaration, resourceDeclaration.creatorReference);
  const resource = resourceDeclaration;
  const resourceId = requireString(resource.resourceId, "resource.resourceId", 128);
  if (resource.family !== "literary-corpus" && resource.family !== "dialogue-corpus") {
    throw new Error("resource.family debe ser literary-corpus o dialogue-corpus; gold usa su flujo revisado.");
  }
  const relativePath = validateRelativeResourcePath(resource.relativePath);
  const languageTag = requireString(resource.languageTag, "resource.languageTag", 128);
  const variantTags = requireUniqueStrings(resource.variantTags, "resource.variantTags", 64, 128);
  if (!targetVariantTags.includes(languageTag) || !variantTags.includes(languageTag) ||
      variantTags.some(tag => !targetVariantTags.includes(tag))) {
    throw new Error("resource.languageTag/resource.variantTags deben pertenecer al alcance completo del idioma.");
  }
  const observedScripts = requireUniqueStrings(resource.observedScripts, "resource.observedScripts", 13, 8);
  if (observedScripts.some(script => !ALLOWED_SCRIPTS.has(script))) {
    throw new Error("resource.observedScripts contiene una escritura no admitida.");
  }
  if (!ALLOWED_DIRECTIONS.has(resource.direction)) {
    throw new Error("resource.direction no es válida.");
  }
  if (resource.origin !== "project-authored" || resource.rightsHolderReference !== "project") {
    throw new Error("Solo se admiten originales del proyecto; no se admiten materiales ni derechos de terceros.");
  }
  if (resource.privacyStatus !== "non-personal" && resource.privacyStatus !== "deidentified") {
    throw new Error("resource.privacyStatus debe ser non-personal o deidentified.");
  }
  const createdAt = requireString(resource.createdAt, "resource.createdAt", 40);
  const timestamp = Date.parse(createdAt);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== createdAt) {
    throw new TypeError("resource.createdAt debe ser una fecha UTC ISO 8601 canónica.");
  }
  const review = validateReview(resource.review);
  if (!(rawBytes instanceof Uint8Array) || rawBytes.byteLength === 0 ||
      rawBytes.byteLength > MAX_SOURCE_CORPUS_JSONL_BYTES) {
    throw new RangeError("El recurso JSONL está vacío o excede el límite de 64 MiB.");
  }
  return Object.freeze({
    projectId,
    baseLanguage,
    targetVariantTags,
    resource: Object.freeze({
      resourceId,
      family: resource.family,
      relativePath,
      format: "jsonl",
      byteLength: rawBytes.byteLength,
      sha256: sha256Bytes(rawBytes),
      languageTag,
      variantTags,
      observedScripts,
      direction: resource.direction,
      origin: "project-authored",
      rightsHolderReference: "project",
      rightsGrantReference: requireString(resource.rightsGrantReference, "resource.rightsGrantReference", 256),
      creatorReference: requireString(resource.creatorReference, "resource.creatorReference", 128),
      sourceReference: requireString(resource.sourceReference, "resource.sourceReference", 256),
      createdAt,
      privacyStatus: resource.privacyStatus,
      review
    }),
    authorshipDeclaration: authorshipDeclaration === undefined
      ? null
      : validateHumanAuthorshipDeclaration(authorshipDeclaration, resource.creatorReference),
    rawBytes
  });
}

export function decodeStrictUtf8(bytes, label = "JSONL") {
  if (!(bytes instanceof Uint8Array)) throw new TypeError(label + " debe recibirse como bytes.");
  let decoded;
  try {
    decoded = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new TypeError(label + " no contiene UTF-8 válido; no se reemplazarán bytes.");
  }
  if (decoded.startsWith("\uFEFF")) throw new TypeError(label + " no admite BOM UTF-8.");
  return decoded;
}

async function readInputBytes(inputPath) {
  if (inputPath === "-") {
    const chunks = [];
    let total = 0;
    for await (const chunk of process.stdin) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += bytes.byteLength;
      if (total > MAX_SOURCE_CORPUS_JSONL_BYTES) {
        throw new RangeError("JSONL stdin supera el límite de 64 MiB.");
      }
      chunks.push(bytes);
    }
    return Buffer.concat(chunks, total);
  }
  const path = resolve(inputPath);
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 ||
      info.size > MAX_SOURCE_CORPUS_JSONL_BYTES) {
    throw new Error("--input debe ser un archivo regular, no simbólico, no vacío y de hasta 64 MiB.");
  }
  const canonical = await realpath(path);
  return await readFile(canonical);
}

async function readManifestBytes(manifestPath) {
  const path = resolve(manifestPath);
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 ||
      info.size > MAX_SOURCE_CORPUS_MANIFEST_BYTES) {
    throw new Error("--manifest debe ser un archivo regular, no simbólico, no vacío y de hasta 1 MiB.");
  }
  return await readFile(await realpath(path));
}

function parseManifestJson(text) {
  try { return JSON.parse(text); }
  catch { throw new Error("El manifiesto no contiene JSON válido."); }
}

async function writeReport(outputPath, serialized, io) {
  if (outputPath === null) {
    io.stdout.write(serialized + "\n");
    return;
  }
  const handle = await open(resolve(outputPath), "wx", 0o600);
  try { await handle.writeFile(serialized + "\n", "utf8"); }
  finally { await handle.close(); }
}

function isWithinWorkspace(root, candidate) {
  const relativePath = relative(root, candidate);
  return relativePath === "" ||
    (relativePath !== ".." && !relativePath.startsWith(".." + sep) && !isAbsolute(relativePath));
}

async function inspectWorkspacePath(root, relativePath, label, { allowMissing = false } = {}) {
  const safe = validateRelativeResourcePath(relativePath);
  const absolute = resolve(root, safe);
  if (!isWithinWorkspace(root, absolute)) throw new Error(label + " sale del workspace privado.");
  const segments = safe.split("/");
  let cursor = root;
  for (let index = 0; index < segments.length; index += 1) {
    cursor = resolve(cursor, segments[index]);
    let info;
    try { info = await lstat(cursor); }
    catch (error) {
      if (allowMissing && index === segments.length - 1 && error?.code === "ENOENT") {
        return Object.freeze({ path: absolute, exists: false });
      }
      throw error;
    }
    if (info.isSymbolicLink()) throw new Error(label + " no admite enlaces simbólicos.");
    if (index < segments.length - 1 && !info.isDirectory()) {
      throw new Error("Un componente de " + label + " no es un directorio.");
    }
    if (index === segments.length - 1 && !info.isFile()) {
      throw new Error(label + " debe ser un archivo regular.");
    }
    const real = await realpath(cursor);
    if (!isWithinWorkspace(root, real)) throw new Error(label + " resuelve fuera del workspace.");
  }
  return Object.freeze({ path: absolute, exists: true, info: await lstat(absolute) });
}

export async function persistOriginalSourceCorpusToIntake(validated, workspacePath = DEFAULT_PRIVATE_SOURCE_INTAKE_WORKSPACE) {
  if (!validated || !validated.resource || !(validated.rawBytes instanceof Uint8Array)) {
    throw new TypeError("La entrada validada y sus bytes originales son obligatorios.");
  }
  const { baseLanguage, projectId, resource, authorshipDeclaration } = validated;
  if (!authorshipDeclaration) {
    throw new Error("La recepción privada exige una declaración explícita de autoría humana sin asistencia de IA.");
  }
  const languageTag = resource.languageTag;
  const family = resource.family;
  if (resource.variantTags.length !== 1 || resource.variantTags[0] !== languageTag) {
    throw new Error("Un slot privado recibe exactamente una variante por recurso; separa el JSONL por tag.");
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const targetPackage = catalog.packages.get(baseLanguage);
  if (!targetPackage || !targetPackage.targetVariantTags.includes(languageTag)) {
    throw new Error("El tag del recurso no corresponde al idioma base en el catálogo local.");
  }
  const expectedRelativePath = "corpora/" + languageTag + "/" + family + ".jsonl";
  if (resource.relativePath !== expectedRelativePath) {
    throw new Error("resource.relativePath debe ser " + expectedRelativePath + " para guardar en el slot privado.");
  }

  const unresolvedWorkspace = resolve(workspacePath);
  const workspaceInfo = await lstat(unresolvedWorkspace);
  if (workspaceInfo.isSymbolicLink() || !workspaceInfo.isDirectory()) {
    throw new Error("El workspace privado debe ser un directorio real, no simbólico.");
  }
  const root = await realpath(unresolvedWorkspace);
  const planFile = await inspectWorkspacePath(root, "intake-plan.json", "intake-plan.json");
  if (planFile.info.size <= 0 || planFile.info.size > 4 * 1024 * 1024) {
    throw new RangeError("intake-plan.json está vacío o supera el límite permitido.");
  }
  const planText = decodeStrictUtf8(await readFile(planFile.path), "intake-plan.json");
  const plan = parseManifestJson(planText);
  if (plan.workspaceId !== "motor-literario/original-source-intake-workspace" ||
      plan.schemaVersion !== "0.2.0" || plan.status !== "template-only-not-data" ||
      plan.baseLanguageCount !== 30 || plan.targetVariantCount !== 97 ||
      plan.familyCount !== 2 || plan.slotCount !== 194 || !Array.isArray(plan.targets) ||
      plan.targets.length !== 97) {
    throw new Error("intake-plan.json no corresponde al workspace privado 30/97 esperado.");
  }
  const target = plan.targets.find(item =>
    item.baseLanguage === baseLanguage && item.languageTag === languageTag
  );
  if (!target || !Array.isArray(target.families)) {
    throw new Error("El workspace privado no tiene el tag " + languageTag + " del idioma " + baseLanguage + ".");
  }
  const slot = target.families.find(item => item.family === family);
  const prefix = "targets/" + languageTag + "/" + family;
  if (!slot || slot.documentsPath !== prefix + "/documents.jsonl" ||
      slot.resourcePath !== prefix + "/resource.json" ||
      slot.resourceTemplatePath !== prefix + "/resource.template.json") {
    throw new Error("El plan no contiene las rutas canónicas del slot solicitado.");
  }

  const documentsFile = await inspectWorkspacePath(root, slot.documentsPath, "documents.jsonl");
  if (documentsFile.info.size !== 0) {
    throw new Error("El slot ya contiene datos; no se sobrescriben documentos recibidos.");
  }
  const templateFile = await inspectWorkspacePath(root, slot.resourceTemplatePath, "resource.template.json");
  if (templateFile.info.size <= 0 || templateFile.info.size > MAX_SOURCE_CORPUS_MANIFEST_BYTES) {
    throw new RangeError("resource.template.json está vacío o supera el límite.");
  }
  const template = parseManifestJson(
    decodeStrictUtf8(await readFile(templateFile.path), "resource.template.json")
  );
  if (template.family !== family || template.languageTag !== languageTag ||
      template.relativePath !== expectedRelativePath ||
      !Array.isArray(template.variantTags) || template.variantTags.length !== 1 ||
      template.variantTags[0] !== languageTag) {
    throw new Error("La plantilla del slot no coincide con familia, variante o ruta canónica.");
  }
  const resourceFile = await inspectWorkspacePath(root, slot.resourcePath, "resource.json", {
    allowMissing: true
  });
  if (resourceFile.exists) throw new Error("resource.json ya existe; el slot no se sobrescribe.");

  const resourceMetadata = JSON.stringify({ ...resource, authorshipDeclaration }, null, 2) + "\n";
  let documentHandle = null;
  let resourceHandle = null;
  let resourceCreated = false;
  try {
    const noFollow = fsConstants.O_NOFOLLOW ?? 0;
    documentHandle = await open(
      documentsFile.path,
      fsConstants.O_RDWR | noFollow
    );
    const documentStat = await documentHandle.stat();
    if (!documentStat.isFile() || documentStat.size !== 0) {
      throw new Error("documents.jsonl dejó de estar vacío antes de la recepción; se canceló la escritura.");
    }
    resourceHandle = await open(resourceFile.path, "wx", 0o600);
    resourceCreated = true;
    if (!(await resourceHandle.stat()).isFile()) throw new Error("resource.json no se creó como archivo regular.");
    await resourceHandle.writeFile(resourceMetadata, "utf8");
    await resourceHandle.sync();
    await documentHandle.writeFile(validated.rawBytes);
    await documentHandle.sync();
  } catch (error) {
    if (resourceHandle) {
      try { await resourceHandle.close(); }
      catch { /* Se conserva el error original de recepción. */ }
      resourceHandle = null;
    }
    if (documentHandle) {
      try {
        await documentHandle.truncate(0);
        await documentHandle.sync();
      } catch { /* La auditoría posterior señalará el slot si el rollback no es posible. */ }
    }
    if (resourceCreated) {
      try { await unlink(resourceFile.path); }
      catch { /* No eliminar archivos ajenos si el rollback falla. */ }
    }
    throw error;
  } finally {
    if (resourceHandle) await resourceHandle.close();
    if (documentHandle) await documentHandle.close();
  }

  const audit = await auditOriginalSourceIntake({ projectId, workspace: root });
  const slotResult = audit.slots.find(item =>
    item.languageTag === languageTag && item.family === family
  );
  if (!slotResult) throw new Error("La recepción se almacenó, pero la auditoría no devolvió su slot.");
  return Object.freeze({
    stored: true,
    status: slotResult.status,
    languageTag,
    family,
    documentCount: slotResult.documentCount,
    meetsStructuralMinimum: slotResult.meetsStructuralMinimum,
    missingRequirements: slotResult.missingRequirements,
    workspaceAuditStatus: audit.status,
    receivedSlotCount: audit.receivedSlotCount,
    pendingHumanReviewSlotCount: audit.pendingHumanReviewSlotCount,
    structurallyCompleteSlotCount: audit.structurallyCompleteSlotCount,
    gateEffect: audit.gateEffect,
    interpretation: audit.interpretation,
    humanAuthorshipAuthenticated: audit.humanAuthorshipAuthenticated,
    rightsReviewAuthenticated: audit.rightsReviewAuthenticated,
    signatureVerificationPerformed: audit.signatureVerificationPerformed
  });
}

export async function runSourceCorpusJsonlCli(argv = process.argv.slice(2), io = process) {
  const args = parseSourceCorpusJsonlCliArguments(argv);
  if (args.help) {
    io.stdout.write(HELP + "\n");
    return 0;
  }
  const manifestBytes = await readManifestBytes(args.manifestPath);
  const manifestText = decodeStrictUtf8(manifestBytes, "manifest");
  const manifest = parseManifestJson(manifestText);
  const rawBytes = await readInputBytes(args.inputPath);
  const jsonlText = decodeStrictUtf8(rawBytes, "JSONL");
  const validated = await validateSourceCorpusJsonlManifest(manifest, rawBytes);
  const input = {
    ...validated,
    jsonlText
  };
  const ingestion = ingestSourceCorpusJsonlResource(input);
  const variantAssessments = jsonlText.split(/\r?\n/u).filter(line => line.length > 0).map(line => {
    const document = JSON.parse(line);
    return Object.freeze({
      documentId: document.documentId,
      languageTag: document.variantTag,
      assessment: assessSourceLanguageVariant(validated.baseLanguage, document.variantTag, document.text)
    });
  });
  const privateIntake = args.storePrivateIntake
    ? await persistOriginalSourceCorpusToIntake(validated, args.workspacePath)
    : null;
  const report = {
    schemaVersion: "1.0.0",
    tool: "area2-source-corpus-jsonl-ingestion",
    toolVersion: SOURCE_CORPUS_JSONL_CLI_VERSION,
    sourceTextIncluded: false,
    sourceCorpusPersisted: privateIntake !== null,
    sourceFingerprintSha256: validated.resource.sha256,
    ...ingestion,
    variantAssessments: Object.freeze(variantAssessments),
    ...(privateIntake ? { privateIntake } : {})
  };
  await writeReport(args.outputPath, JSON.stringify(report, null, args.pretty ? 2 : 0), io);
  return 0;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
const modulePath = fileURLToPath(import.meta.url);
if (invokedPath !== "" && invokedPath === modulePath) {
  runSourceCorpusJsonlCli().then(code => {
    process.exitCode = code;
  }).catch(error => {
    const message = error instanceof Error ? error.message : "Error desconocido de importación JSONL.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
