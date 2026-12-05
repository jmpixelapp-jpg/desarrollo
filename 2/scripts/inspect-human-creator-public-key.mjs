#!/usr/bin/env node
import { createHash, createPublicKey } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_PUBLIC_KEY_BYTES = 16 * 1024;

function decodePublicKeyPem(bytes) {
  let source;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("La clave pública no contiene PEM UTF-8 válido.");
  }

  if (source.startsWith("\uFEFF")) {
    throw new Error("La clave pública PEM no admite BOM UTF-8.");
  }
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/u.test(source)) {
    throw new Error("Se recibió un bloque de clave privada; esta utilidad solo acepta claves públicas.");
  }

  const normalized = source.trim();
  const match = /^-----BEGIN PUBLIC KEY-----\r?\n([A-Za-z0-9+/=\r\n]+)-----END PUBLIC KEY-----$/u.exec(normalized);
  if (!match) {
    throw new Error("Se requiere exactamente un bloque PEM PUBLIC KEY (SPKI).");
  }

  const base64 = match[1].replace(/[\r\n]/gu, "");
  const der = Buffer.from(base64, "base64");
  if (!base64 || der.byteLength === 0 || der.toString("base64") !== base64) {
    throw new Error("La codificación Base64 de la clave pública es inválida.");
  }

  let publicKey;
  try {
    publicKey = createPublicKey({ key: der, format: "der", type: "spki" });
  } catch {
    throw new Error("No se pudo decodificar la clave pública SPKI.");
  }
  if (publicKey.type !== "public" || publicKey.asymmetricKeyType !== "ed25519") {
    throw new Error("La clave pública debe ser Ed25519.");
  }
  return publicKey;
}

function validateExpectedFingerprint(value) {
  if (typeof value !== "string") {
    throw new Error("La huella esperada debe ser SHA256:<Base64-SHA256-sin-padding> o 64 caracteres hexadecimales minúsculos.");
  }
  if (/^[a-f0-9]{64}$/u.test(value)) return value;
  if (!/^SHA256:[A-Za-z0-9+/]{43}$/u.test(value)) {
    throw new Error("La huella esperada debe ser SHA256:<Base64-SHA256-sin-padding> o 64 caracteres hexadecimales minúsculos.");
  }
  const encodedDigest = value.slice("SHA256:".length);
  const decodedDigest = Buffer.from(encodedDigest, "base64");
  if (decodedDigest.byteLength !== 32 ||
      decodedDigest.toString("base64").replace(/=+$/u, "") !== encodedDigest) {
    throw new Error("La huella Base64 esperada no es una codificación SHA-256 canónica.");
  }
  return value;
}

export async function inspectHumanCreatorPublicKey(publicKeyPath, expectedFingerprint = null) {
  if (typeof publicKeyPath !== "string" || publicKeyPath.length === 0) {
    throw new TypeError("Se requiere la ruta local --public-key.");
  }

  const absolutePath = resolve(publicKeyPath);
  const info = await lstat(absolutePath);
  if (info.isSymbolicLink() || !info.isFile() ||
      info.size <= 0 || info.size > MAX_PUBLIC_KEY_BYTES) {
    throw new Error("La clave pública debe ser un archivo regular local de hasta 16 KiB.");
  }

  const bytes = await readFile(absolutePath);
  const publicKey = decodePublicKeyPem(bytes);
  const der = publicKey.export({ type: "spki", format: "der" });
  const digest = createHash("sha256").update(der).digest();

  const fingerprint = "SHA256:" + digest.toString("base64").replace(/=+$/u, "");
  const sha256Hex = digest.toString("hex");
  const expected = expectedFingerprint === null
    ? null
    : validateExpectedFingerprint(expectedFingerprint);
  const fingerprintMatches = expected === null
    ? null
    : expected === fingerprint || expected === sha256Hex;

  return Object.freeze({
    status: "public-key-inspected-not-trusted",
    algorithm: "Ed25519",
    fingerprint,
    sha256Hex,
    expectedFingerprint: expected,
    fingerprintMatches,
    trusted: false,
    identityVerified: false,
    trustStoreModified: false
  });
}

function parseArguments(argv) {
  const values = Object.create(null);
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") return { help: true };
    if (!["--public-key", "--expected-fingerprint"].includes(token) || Object.hasOwn(values, token)) {
      throw new Error("Argumento no reconocido o repetido: " + token);
    }
    const value = argv[index + 1];
    if (typeof value !== "string" || !value || value.startsWith("--")) {
      throw new Error("Falta el valor de " + token + ".");
    }
    values[token] = value;
    index += 1;
  }
  if (!values["--public-key"]) {
    throw new Error("Falta --public-key.");
  }
  if (values["--expected-fingerprint"]) validateExpectedFingerprint(values["--expected-fingerprint"]);
  return {
    help: false,
    publicKeyPath: values["--public-key"],
    expectedFingerprint: values["--expected-fingerprint"] ?? null
  };
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write([
      "Inspecciona una clave pública Ed25519 para comparación de huella.",
      "Uso: npm --prefix 2 run inspect:creator-public-key -- --public-key ./creator-ed25519-public.pem [--expected-fingerprint SHA256:<valor>]",
      "La huella esperada también admite 64 caracteres hexadecimales minúsculos. Una discrepancia devuelve código 2.",
      "No verifica identidad, no confía la clave y no modifica el trust store.",
      "Comparar la huella por un canal independiente antes de cualquier alta manual."
    ].join("\n") + "\n");
    return 0;
  }

  const report = await inspectHumanCreatorPublicKey(args.publicKeyPath, args.expectedFingerprint);
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return report.fingerprintMatches === false ? 2 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => {
    process.exitCode = code;
  }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
