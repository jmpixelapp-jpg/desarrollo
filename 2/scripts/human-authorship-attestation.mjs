import { createPublicKey, verify as verifySignature } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

export const CREATOR_TRUST_STORE_RELATIVE_PATH = "authority/creator-trust-store.json";
export const CREATOR_TRUST_STORE_SCHEMA_VERSION = "1.0.0";
export const EMPTY_CREATOR_TRUST_STORE = Object.freeze({
  schemaVersion: CREATOR_TRUST_STORE_SCHEMA_VERSION,
  storeId: "motor-literario/data30-creator-trust-store",
  keys: Object.freeze([])
});

const INTERNAL_REFERENCE = /^internal-[A-Za-z0-9._:-]{3,200}$/u;
const KEY_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/u;
const SIGNATURE_FIELDS = Object.freeze(["algorithm", "keyId", "valueBase64"]);

function canonicalTimestamp(value) {
  if (typeof value !== "string") return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString() === value;
}

function requirePlainObject(value, label) {
  if (typeof value !== "object" || value === null || Array.isArray(value) ||
      (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) {
    throw new TypeError(label + " debe ser un objeto JSON.");
  }
}

export function buildHumanAuthorshipSigningPayload(declaration, resourceBinding) {
  requirePlainObject(resourceBinding, "resourceBinding");
  if (typeof resourceBinding.resourceId !== "string" || !resourceBinding.resourceId ||
      typeof resourceBinding.family !== "string" ||
      !["literary-corpus","dialogue-corpus"].includes(resourceBinding.family) ||
      typeof resourceBinding.languageTag !== "string" || !resourceBinding.languageTag ||
      typeof resourceBinding.sha256 !== "string" || !/^[a-f0-9]{64}$/u.test(resourceBinding.sha256)) {
    throw new Error("La firma debe quedar vinculada a resourceId, familia, tag e SHA-256 exactos.");
  }
  return Object.freeze({
    schemaVersion: declaration.schemaVersion,
    classification: declaration.classification,
    humanAuthored: declaration.humanAuthored,
    aiAssistance: declaration.aiAssistance,
    creatorReference: declaration.creatorReference,
    declarationReference: declaration.declarationReference,
    declaredAt: declaration.declaredAt,
    resourceBinding: Object.freeze({
      resourceId: resourceBinding.resourceId,
      family: resourceBinding.family,
      languageTag: resourceBinding.languageTag,
      sha256: resourceBinding.sha256
    })
  });
}

export function validateHumanAuthorshipDeclaration(declaration, creatorReference) {
  requirePlainObject(declaration, "authorshipDeclaration");
  if (declaration.schemaVersion !== "1.0.0" ||
      declaration.classification !== "human-original" ||
      declaration.humanAuthored !== true ||
      declaration.aiAssistance !== "none" ||
      !INTERNAL_REFERENCE.test(creatorReference ?? "") ||
      declaration.creatorReference !== creatorReference ||
      !INTERNAL_REFERENCE.test(declaration.declarationReference ?? "") ||
      !canonicalTimestamp(declaration.declaredAt)) {
    throw new Error("authorshipDeclaration requiere original humano, aiAssistance=none, referencias internas coincidentes y fecha ISO-8601 válida.");
  }
  requirePlainObject(declaration.signature, "authorshipDeclaration.signature");
  const signature = declaration.signature;
  const keys = Object.keys(signature);
  if (keys.length !== SIGNATURE_FIELDS.length ||
      keys.some(key => !SIGNATURE_FIELDS.includes(key)) ||
      signature.algorithm !== "Ed25519" ||
      !KEY_ID.test(signature.keyId ?? "") ||
      typeof signature.valueBase64 !== "string") {
    throw new Error("authorshipDeclaration.signature debe contener una firma Ed25519 completa.");
  }
  const bytes = Buffer.from(signature.valueBase64, "base64");
  if (bytes.byteLength !== 64 || bytes.toString("base64") !== signature.valueBase64) {
    throw new Error("La firma Ed25519 tiene una codificación Base64 inválida.");
  }
  return Object.freeze({
    schemaVersion: declaration.schemaVersion,
    classification: declaration.classification,
    humanAuthored: declaration.humanAuthored,
    aiAssistance: declaration.aiAssistance,
    creatorReference: declaration.creatorReference,
    declarationReference: declaration.declarationReference,
    declaredAt: declaration.declaredAt,
    signature: Object.freeze({
      algorithm: "Ed25519",
      keyId: signature.keyId,
      valueBase64: signature.valueBase64
    })
  });
}

function parseCreatorPublicKeyPem(value) {
  if (typeof value !== "string") {
    throw new Error("El registro local requiere una clave pública PEM SPKI; no admite claves privadas.");
  }
  const normalized = value.trim();
  const match = /^-----BEGIN PUBLIC KEY-----\r?\n([A-Za-z0-9+/=\r\n]+)-----END PUBLIC KEY-----$/u.exec(normalized);
  if (!match) {
    throw new Error("El registro local requiere un único bloque PEM PUBLIC KEY SPKI; no admite claves privadas.");
  }
  const base64 = match[1].replace(/[\r\n]/gu, "");
  const der = Buffer.from(base64, "base64");
  if (!base64 || der.byteLength === 0 || der.toString("base64") !== base64) {
    throw new Error("La clave pública del registro local tiene una codificación Base64 inválida.");
  }
  return createPublicKey({ key: der, format: "der", type: "spki" });
}

export function validateCreatorTrustStore(trustStore) {
  requirePlainObject(trustStore, "creator trust store");
  if (trustStore.schemaVersion !== CREATOR_TRUST_STORE_SCHEMA_VERSION ||
      trustStore.storeId !== "motor-literario/data30-creator-trust-store" ||
      !Array.isArray(trustStore.keys) || trustStore.keys.length > 10000) {
    throw new Error("El registro local de claves de creadores no es compatible.");
  }
  const seen = new Set();
  const normalized = [];
  for (const entry of trustStore.keys) {
    requirePlainObject(entry, "creator trust entry");
    if (!KEY_ID.test(entry.keyId ?? "") || seen.has(entry.keyId) ||
        entry.role !== "creator" || entry.algorithm !== "Ed25519" ||
        !INTERNAL_REFERENCE.test(entry.creatorReference ?? "") ||
        entry.status !== "active" ||
        typeof entry.publicKeyPem !== "string" || entry.publicKeyPem.length > 8192 ||
        !canonicalTimestamp(entry.validFrom) || !canonicalTimestamp(entry.validUntil) ||
        Date.parse(entry.validUntil) <= Date.parse(entry.validFrom)) {
      throw new Error("El registro local contiene una clave de creador inválida o duplicada.");
    }
    seen.add(entry.keyId);
    let publicKey;
    try {
      publicKey = parseCreatorPublicKeyPem(entry.publicKeyPem);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("El registro local requiere")) {
        throw error;
      }
      throw new Error("El registro local contiene una clave pública Ed25519 ilegible.");
    }
    if (publicKey.type !== "public" || publicKey.asymmetricKeyType !== "ed25519") {
      throw new Error("El registro local solo acepta claves públicas Ed25519.");
    }
    normalized.push(Object.freeze({
      keyId: entry.keyId,
      role: entry.role,
      algorithm: entry.algorithm,
      creatorReference: entry.creatorReference,
      status: entry.status,
      validFrom: entry.validFrom,
      validUntil: entry.validUntil,
      publicKey
    }));
  }
  return Object.freeze({ keys: Object.freeze(normalized) });
}

export function verifyHumanAuthorshipDeclaration(
  declaration, creatorReference, trustStore, resourceBinding, now = new Date()
) {
  const normalized = validateHumanAuthorshipDeclaration(declaration, creatorReference);
  const trusted = validateCreatorTrustStore(trustStore);
  const key = trusted.keys.find(item =>
    item.keyId === normalized.signature.keyId &&
    item.role === "creator" &&
    item.creatorReference === creatorReference &&
    item.status === "active"
  );
  if (!key) throw new Error("La firma de autoría no corresponde a una clave de creador previamente confiada.");
  const clock = now instanceof Date ? now.getTime() : Number.NaN;
  const declaredAt = Date.parse(normalized.declaredAt);
  const validFrom = Date.parse(key.validFrom);
  const validUntil = Date.parse(key.validUntil);
  if (!Number.isFinite(clock) || clock < validFrom || clock > validUntil ||
      declaredAt < validFrom || declaredAt > validUntil) {
    throw new Error("La clave de creador no está vigente en la fecha de declaración/auditoría.");
  }
  const payload = Buffer.from(JSON.stringify(buildHumanAuthorshipSigningPayload(normalized, resourceBinding)), "utf8");
  const signatureBytes = Buffer.from(normalized.signature.valueBase64, "base64");
  if (!verifySignature(null, payload, key.publicKey, signatureBytes)) {
    throw new Error("La firma Ed25519 de la declaración de autoría no es válida.");
  }
  return Object.freeze({
    status: "signature-verified-by-trusted-key",
    declaration: normalized
  });
}

export async function loadCreatorTrustStore(workspaceRoot) {
  const root = resolve(workspaceRoot);
  const directory = resolve(root, "authority");
  let directoryInfo;
  try {
    directoryInfo = await lstat(directory);
  } catch (error) {
    if (error?.code === "ENOENT") return EMPTY_CREATOR_TRUST_STORE;
    throw error;
  }
  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) {
    throw new Error("El directorio del registro local de claves debe ser un directorio regular.");
  }
  const rootReal = await realpath(root);
  const directoryReal = await realpath(directory);
  const directoryRelative = relative(rootReal, directoryReal);
  if (directoryRelative === ".." || directoryRelative.startsWith(".." + sep) || isAbsolute(directoryRelative)) {
    throw new Error("El directorio del registro local de claves sale del workspace.");
  }
  const path = resolve(directoryReal, "creator-trust-store.json");
  let info;
  try {
    info = await lstat(path);
  } catch (error) {
    if (error?.code === "ENOENT") return EMPTY_CREATOR_TRUST_STORE;
    throw error;
  }
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 1024 * 1024) {
    throw new Error("El registro local de claves debe ser un archivo regular dentro del límite de 1 MiB.");
  }
  const fileReal = await realpath(path);
  const fileRelative = relative(rootReal, fileReal);
  if (fileRelative === ".." || fileRelative.startsWith(".." + sep) || isAbsolute(fileRelative)) {
    throw new Error("El archivo del registro local de claves sale del workspace.");
  }
  const bytes = await readFile(path);
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("El registro local de claves no contiene UTF-8 válido.");
  }
  if (text.startsWith("\uFEFF")) throw new Error("El registro local de claves no admite BOM UTF-8.");
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("El registro local de claves no contiene JSON válido.");
  }
  validateCreatorTrustStore(parsed);
  return parsed;
}
