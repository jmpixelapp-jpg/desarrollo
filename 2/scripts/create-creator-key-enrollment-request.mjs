#!/usr/bin/env node
/**
 * DATA-192 — creates a local Ed25519 creator-key enrollment request.
 *
 * This proves possession of the corresponding private key only. It does NOT
 * authenticate a civil identity, approve authorship, or modify the creator
 * trust store. Owner review and independent creator association are separate.
 */
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  randomBytes,
  randomUUID,
  sign,
  verify
} from "node:crypto";
import { constants as fsConstants } from "node:fs";
import { lstat, open } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const CREATOR_KEY_ENROLLMENT_SCHEMA_VERSION = "1.0.0";
export const CREATOR_KEY_ENROLLMENT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_CREATOR_KEY_FILE_BYTES = 16 * 1024;
export const MAX_CREATOR_KEY_ENROLLMENT_BYTES = 32 * 1024;

const INTERNAL_REFERENCE = /^internal-[A-Za-z0-9._:-]{3,200}$/u;
const KEY_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{2,127}$/u;
const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
const REQUEST_FIELDS = Object.freeze([
  "schemaVersion",
  "requestId",
  "creatorReference",
  "keyId",
  "algorithm",
  "publicKeyPem",
  "publicKeyFingerprintSha256",
  "challengeBase64Url",
  "createdAt",
  "expiresAt",
  "proof"
]);

function requirePlainObject(value, label) {
  if (typeof value !== "object" || value === null || Array.isArray(value) ||
      (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) {
    throw new TypeError(label + " debe ser un objeto JSON.");
  }
}

function assertExactKeys(value, expected, label) {
  requirePlainObject(value, label);
  const keys = Object.keys(value);
  if (keys.length !== expected.length || keys.some(key => !expected.includes(key))) {
    throw new Error(label + " contiene campos no admitidos o ausentes.");
  }
}

function canonicalTimestamp(value) {
  if (typeof value !== "string") return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString() === value;
}

function canonicalEnrollmentPayload(request) {
  return {
    schemaVersion: request.schemaVersion,
    requestId: request.requestId,
    creatorReference: request.creatorReference,
    keyId: request.keyId,
    algorithm: request.algorithm,
    publicKeyPem: request.publicKeyPem,
    publicKeyFingerprintSha256: request.publicKeyFingerprintSha256,
    challengeBase64Url: request.challengeBase64Url,
    createdAt: request.createdAt,
    expiresAt: request.expiresAt
  };
}

async function readRegularLocalFile(path, label, maxBytes) {
  const absolute = resolve(path);
  const initial = await lstat(absolute);
  if (initial.isSymbolicLink() || !initial.isFile() ||
      initial.size <= 0 || initial.size > maxBytes) {
    throw new Error(label + " debe ser un archivo regular local, no simbólico, dentro del límite.");
  }
  const noFollow = fsConstants.O_NOFOLLOW ?? 0;
  const handle = await open(absolute, fsConstants.O_RDONLY | noFollow);
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size <= 0 || info.size > maxBytes) {
      throw new Error(label + " cambió o está fuera del límite permitido.");
    }
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}

function loadEd25519PublicKey(bytes) {
  const pem = Buffer.from(bytes).toString("utf8").trim();
  const blocks = pem.match(/-----BEGIN PUBLIC KEY-----[\\s\\S]+?-----END PUBLIC KEY-----/gu) ?? [];
  if (blocks.length !== 1 || blocks[0] !== pem || pem.includes("PRIVATE KEY-----")) {
    throw new Error("La clave pública debe ser un único bloque PEM PUBLIC KEY; no se admiten claves privadas.");
  }
  let key;
  try {
    key = createPublicKey(pem);
  } catch {
    throw new Error("No se pudo leer la clave pública Ed25519.");
  }
  if (key.type !== "public" || key.asymmetricKeyType !== "ed25519") {
    throw new Error("La clave pública debe ser Ed25519.");
  }
  return key;
}

function loadEd25519PrivateKey(bytes) {
  let key;
  try {
    key = createPrivateKey(bytes);
  } catch {
    throw new Error("No se pudo leer la clave privada Ed25519 local.");
  }
  if (key.type !== "private" || key.asymmetricKeyType !== "ed25519") {
    throw new Error("La clave privada debe ser Ed25519.");
  }
  return key;
}

function publicKeyDer(key) {
  return Buffer.from(key.export({ type: "spki", format: "der" }));
}

export function verifyCreatorKeyEnrollmentRequest(request, now = new Date()) {
  assertExactKeys(request, REQUEST_FIELDS, "creatorKeyEnrollmentRequest");
  if (request.schemaVersion !== CREATOR_KEY_ENROLLMENT_SCHEMA_VERSION ||
      !REQUEST_ID.test(request.requestId ?? "") ||
      !INTERNAL_REFERENCE.test(request.creatorReference ?? "") ||
      !KEY_ID.test(request.keyId ?? "") ||
      request.algorithm !== "Ed25519" ||
      typeof request.publicKeyPem !== "string" ||
      request.publicKeyPem.length <= 0 || request.publicKeyPem.length > 8192 ||
      !/^[a-f0-9]{64}$/u.test(request.publicKeyFingerprintSha256 ?? "") ||
      typeof request.challengeBase64Url !== "string") {
    throw new Error("La solicitud de alta de clave contiene metadatos inválidos.");
  }

  const challenge = Buffer.from(request.challengeBase64Url, "base64url");
  if (challenge.byteLength !== 32 || challenge.toString("base64url") !== request.challengeBase64Url) {
    throw new Error("El challenge de la solicitud no tiene una codificación válida.");
  }
  if (!canonicalTimestamp(request.createdAt) || !canonicalTimestamp(request.expiresAt)) {
    throw new Error("La solicitud requiere timestamps UTC ISO-8601 canónicos.");
  }

  const createdAt = Date.parse(request.createdAt);
  const expiresAt = Date.parse(request.expiresAt);
  if (expiresAt <= createdAt || expiresAt - createdAt > CREATOR_KEY_ENROLLMENT_TTL_MS) {
    throw new Error("La vigencia de la solicitud supera el límite o no es válida.");
  }
  const clock = now instanceof Date ? now.getTime() : Number.NaN;
  if (!Number.isFinite(clock) || clock < createdAt) {
    throw new Error("La solicitud todavía no está vigente para su verificación.");
  }
  if (clock > expiresAt) {
    throw new Error("La solicitud de alta de clave está expirada.");
  }

  const publicKey = loadEd25519PublicKey(Buffer.from(request.publicKeyPem, "utf8"));
  const publicDer = publicKeyDer(publicKey);
  const fingerprint = createHash("sha256").update(publicDer).digest("hex");
  if (fingerprint !== request.publicKeyFingerprintSha256) {
    throw new Error("La huella SHA-256 de la clave pública no coincide.");
  }

  assertExactKeys(request.proof, ["algorithm", "valueBase64"], "creatorKeyEnrollmentRequest.proof");
  if (request.proof.algorithm !== "Ed25519" || typeof request.proof.valueBase64 !== "string") {
    throw new Error("La prueba de posesión debe usar una firma Ed25519.");
  }
  const signatureBytes = Buffer.from(request.proof.valueBase64, "base64");
  if (signatureBytes.byteLength !== 64 || signatureBytes.toString("base64") !== request.proof.valueBase64) {
    throw new Error("La firma de prueba de posesión tiene Base64 inválido.");
  }

  const payload = Buffer.from(JSON.stringify(canonicalEnrollmentPayload(request)), "utf8");
  if (!verify(null, payload, publicKey, signatureBytes)) {
    throw new Error("La prueba de posesión de la clave Ed25519 no es válida.");
  }

  return Object.freeze({
    status: "proof-of-possession-verified-pending-owner-review",
    requestId: request.requestId,
    creatorReference: request.creatorReference,
    keyId: request.keyId,
    algorithm: "Ed25519",
    publicKeyFingerprintSha256: fingerprint,
    createdAt: request.createdAt,
    expiresAt: request.expiresAt,
    trustStoreUpdated: false,
    creatorIdentityVerified: false,
    humanAuthorshipAuthenticated: false,
    productIntakeEligible: false
  });
}

export async function verifyCreatorKeyEnrollmentRequestFile({ requestPath, now = new Date() } = {}) {
  if (!requestPath) throw new TypeError("--request es obligatorio.");
  const bytes = await readRegularLocalFile(
    requestPath,
    "La solicitud de alta",
    MAX_CREATOR_KEY_ENROLLMENT_BYTES
  );
  let request;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (text.startsWith("\uFEFF")) throw new Error("BOM no permitido.");
    request = JSON.parse(text);
  } catch {
    throw new Error("La solicitud de alta no contiene JSON UTF-8 válido.");
  }
  return verifyCreatorKeyEnrollmentRequest(request, now);
}


export async function createCreatorKeyEnrollmentRequest({
  creatorReference,
  keyId,
  publicKeyPath,
  privateKeyPath,
  outputPath,
  now = new Date()
} = {}) {
  if (!INTERNAL_REFERENCE.test(creatorReference ?? "") || !KEY_ID.test(keyId ?? "") ||
      !publicKeyPath || !privateKeyPath || !outputPath) {
    throw new TypeError("Se requieren creatorReference, keyId, --public-key, --private-key y --output válidos.");
  }
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new TypeError("now debe ser una fecha válida.");
  }

  const [publicBytes, privateBytes] = await Promise.all([
    readRegularLocalFile(publicKeyPath, "La clave pública Ed25519", MAX_CREATOR_KEY_FILE_BYTES),
    readRegularLocalFile(privateKeyPath, "La clave privada Ed25519", MAX_CREATOR_KEY_FILE_BYTES)
  ]);
  const publicKey = loadEd25519PublicKey(publicBytes);
  const privateKey = loadEd25519PrivateKey(privateBytes);
  const suppliedPublicDer = publicKeyDer(publicKey);
  const derivedPublicDer = publicKeyDer(createPublicKey(privateKey));
  if (!suppliedPublicDer.equals(derivedPublicDer)) {
    throw new Error("La clave pública no corresponde a la clave privada proporcionada.");
  }

  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + CREATOR_KEY_ENROLLMENT_TTL_MS).toISOString();
  const requestId = randomUUID();
  const publicKeyPem = publicKey.export({ type: "spki", format: "pem" });
  const publicKeyFingerprintSha256 = createHash("sha256").update(suppliedPublicDer).digest("hex");
  const unsigned = {
    schemaVersion: CREATOR_KEY_ENROLLMENT_SCHEMA_VERSION,
    requestId,
    creatorReference,
    keyId,
    algorithm: "Ed25519",
    publicKeyPem,
    publicKeyFingerprintSha256,
    challengeBase64Url: randomBytes(32).toString("base64url"),
    createdAt,
    expiresAt
  };
  const payload = Buffer.from(JSON.stringify(canonicalEnrollmentPayload(unsigned)), "utf8");
  const signature = sign(null, payload, privateKey).toString("base64");
  const request = Object.freeze({
    ...unsigned,
    proof: Object.freeze({ algorithm: "Ed25519", valueBase64: signature })
  });

  const verification = verifyCreatorKeyEnrollmentRequest(request, now);
  const serialized = JSON.stringify(request, null, 2) + "\n";
  const handle = await open(resolve(outputPath), "wx", 0o600);
  try {
    await handle.writeFile(serialized, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }

  return Object.freeze({
    ...verification,
    requestPath: resolve(outputPath),
    privateKeyPersisted: false,
    trustStoreEnrollmentPerformed: false
  });
}

export function parseCreatorKeyEnrollmentArguments(argv) {
  if (argv[0] === "--verify-request") {
    if (argv.length !== 2 || !argv[1] || argv[1].startsWith("--")) {
      throw new Error("--verify-request requiere exactamente una ruta local.");
    }
    return Object.freeze({ help: false, mode: "verify", requestPath: argv[1] });
  }
  if (argv.includes("--verify-request")) {
    throw new Error("--verify-request no se combina con opciones de creación.");
  }
  const names = new Set([
    "--creator-reference", "--key-id", "--public-key", "--private-key", "--output"
  ]);
  const values = Object.create(null);
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") return Object.freeze({ help: true });
    if (!names.has(token) || Object.hasOwn(values, token)) {
      throw new Error("Argumento desconocido o repetido: " + token);
    }
    const value = argv[index + 1];
    if (typeof value !== "string" || value.length === 0 || value.startsWith("--")) {
      throw new Error("Falta el valor de " + token + ".");
    }
    values[token] = value;
    index += 1;
  }
  for (const name of names) {
    if (!values[name]) throw new Error("Falta la opción obligatoria " + name + ".");
  }
  if (!INTERNAL_REFERENCE.test(values["--creator-reference"])) {
    throw new Error("--creator-reference debe ser una referencia interna válida, sin datos civiles.");
  }
  if (!KEY_ID.test(values["--key-id"])) {
    throw new Error("--key-id no tiene un formato válido.");
  }
  return Object.freeze({
    help: false,
    mode: "create",
    creatorReference: values["--creator-reference"],
    keyId: values["--key-id"],
    publicKeyPath: values["--public-key"],
    privateKeyPath: values["--private-key"],
    outputPath: values["--output"]
  });
}

export async function main(argv = process.argv.slice(2), io = process) {
  const args = parseCreatorKeyEnrollmentArguments(argv);
  if (args.help) {
    io.stdout.write([
      "DATA-30 — crear solicitud local de alta de clave Ed25519",
      "Uso:",
      "  npm --prefix 2 run create:creator-key-enrollment-request -- --creator-reference internal-creator:ref --key-id CREATOR_KEY_2026 --public-key creator-public.pem --private-key creator-private.pem --output creator-key-request.json",
      "  npm --prefix 2 run create:creator-key-enrollment-request -- --verify-request creator-key-request.json",
      "",
      "La solicitud prueba posesión de la clave privada y expira en siete días.",
      "No inscribe la clave en el trust store, no verifica identidad humana y no habilita recepción de corpus.",
      "La clave privada solo se lee localmente; nunca se copia a la solicitud ni al repositorio."
    ].join("\n") + "\n");
    return 0;
  }
  const report = args.mode === "verify"
    ? await verifyCreatorKeyEnrollmentRequestFile({ requestPath: args.requestPath })
    : await createCreatorKeyEnrollmentRequest(args);
  io.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
