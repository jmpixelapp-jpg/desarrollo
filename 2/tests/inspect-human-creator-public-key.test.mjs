import test from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptPath = fileURLToPath(new URL("../scripts/inspect-human-creator-public-key.mjs", import.meta.url));

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "data30-key-fingerprint-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

function runCli(args) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    encoding: "utf8",
    timeout: 10_000
  });
}

test("inspecciona una clave pública Ed25519 y calcula huella SPKI estable", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const publicPem = pair.publicKey.export({ type: "spki", format: "pem" });
  const publicDer = pair.publicKey.export({ type: "spki", format: "der" });
  const expectedDigest = createHash("sha256").update(publicDer).digest();
  const publicPath = join(root, "creator-public.pem");
  await writeFile(publicPath, publicPem, { flag: "wx" });

  const result = runCli(["--public-key", publicPath]);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report, {
    status: "public-key-inspected-not-trusted",
    algorithm: "Ed25519",
    fingerprint: "SHA256:" + expectedDigest.toString("base64").replace(/=+$/u, ""),
    sha256Hex: expectedDigest.toString("hex"),
    expectedFingerprint: null,
    fingerprintMatches: null,
    trusted: false,
    identityVerified: false,
    trustStoreModified: false
  });
  assert.equal(result.stdout.includes(String(publicPem)), false);
  assert.equal(result.stdout.includes(publicPath), false);
});

test("rechaza claves privadas aunque OpenSSL pueda derivar su clave pública", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const privatePath = join(root, "creator-private.pem");
  await writeFile(privatePath, pair.privateKey.export({ type: "pkcs8", format: "pem" }), { flag: "wx" });

  const result = runCli(["--public-key", privatePath]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /clave privada/u);
  assert.equal(result.stdout, "");
});

test("rechaza claves públicas que no son Ed25519", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const publicPath = join(root, "rsa-public.pem");
  await writeFile(publicPath, pair.publicKey.export({ type: "spki", format: "pem" }), { flag: "wx" });

  const result = runCli(["--public-key", publicPath]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Ed25519/u);
});

test("rechaza archivos vacíos, demasiado grandes y enlaces simbólicos", async t => {
  const root = await fixture(t);
  const emptyPath = join(root, "empty.pem");
  const largePath = join(root, "large.pem");
  const regularPath = join(root, "regular.pem");
  const linkPath = join(root, "linked.pem");
  await writeFile(emptyPath, "");
  await writeFile(largePath, "x".repeat(16 * 1024 + 1));
  const pair = generateKeyPairSync("ed25519");
  await writeFile(regularPath, pair.publicKey.export({ type: "spki", format: "pem" }));
  await symlink(regularPath, linkPath);

  for (const path of [emptyPath, largePath, linkPath]) {
    const result = runCli(["--public-key", path]);
    assert.notEqual(result.status, 0, path);
    assert.equal(result.stdout, "");
  }
});

test("rechaza PEM incompleto, múltiples bloques y argumentos repetidos", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const publicPath = join(root, "malformed.pem");
  const validPem = pair.publicKey.export({ type: "spki", format: "pem" });
  await writeFile(publicPath, validPem + validPem);

  const malformed = runCli(["--public-key", publicPath]);
  assert.notEqual(malformed.status, 0);
  assert.match(malformed.stderr, /PEM/u);

  const repeated = runCli(["--public-key", publicPath, "--public-key", publicPath]);
  assert.notEqual(repeated.status, 0);
  assert.match(repeated.stderr, /repetido/u);

  const unknown = runCli(["--private-key", publicPath]);
  assert.notEqual(unknown.status, 0);
});


test("confirma una huella Base64 esperada por canal independiente sin confiar la clave", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const publicPath = join(root, "creator-public.pem");
  const publicPem = pair.publicKey.export({ type: "spki", format: "pem" });
  const digest = createHash("sha256").update(pair.publicKey.export({ type: "spki", format: "der" })).digest();
  const expected = "SHA256:" + digest.toString("base64").replace(/=+$/u, "");
  await writeFile(publicPath, publicPem, { flag: "wx" });

  const result = runCli(["--public-key", publicPath, "--expected-fingerprint", expected]);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.fingerprintMatches, true);
  assert.equal(report.expectedFingerprint, expected);
  assert.equal(report.trusted, false);
  assert.equal(report.identityVerified, false);
  assert.equal(report.trustStoreModified, false);
});

test("devuelve código 2 cuando la huella externa no coincide", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const publicPath = join(root, "creator-public.pem");
  await writeFile(publicPath, pair.publicKey.export({ type: "spki", format: "pem" }), { flag: "wx" });

  const result = runCli(["--public-key", publicPath, "--expected-fingerprint", "0".repeat(64)]);
  assert.equal(result.status, 2);
  const report = JSON.parse(result.stdout);
  assert.equal(report.fingerprintMatches, false);
  assert.equal(report.trusted, false);
  assert.equal(report.trustStoreModified, false);
});

test("rechaza formatos no canónicos para la huella esperada", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const publicPath = join(root, "creator-public.pem");
  await writeFile(publicPath, pair.publicKey.export({ type: "spki", format: "pem" }), { flag: "wx" });

  const result = runCli(["--public-key", publicPath, "--expected-fingerprint", "SHA256:invalid"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /huella esperada/u);
  assert.equal(result.stdout, "");
});

test("acepta comparación de huella SHA-256 hexadecimal", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const publicPath = join(root, "creator-public.pem");
  const expected = createHash("sha256")
    .update(pair.publicKey.export({ type: "spki", format: "der" }))
    .digest("hex");
  await writeFile(publicPath, pair.publicKey.export({ type: "spki", format: "pem" }), { flag: "wx" });

  const result = runCli(["--public-key", publicPath, "--expected-fingerprint", expected]);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.fingerprintMatches, true);
  assert.equal(report.expectedFingerprint, expected);
  assert.equal(report.sha256Hex, expected);
});

test("rechaza una huella Base64 con bits de relleno no canónicos", async t => {
  const root = await fixture(t);
  const pair = generateKeyPairSync("ed25519");
  const publicPath = join(root, "creator-public.pem");
  await writeFile(publicPath, pair.publicKey.export({ type: "spki", format: "pem" }), { flag: "wx" });

  const nonCanonical = "SHA256:" + "A".repeat(42) + "B";
  const result = runCli(["--public-key", publicPath, "--expected-fingerprint", nonCanonical]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Base64 esperada.*canónica/u);
  assert.equal(result.stdout, "");
});

test("muestra ayuda sin leer ni modificar archivos", () => {
  const result = runCli(["--help"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no verifica identidad/u);
  assert.match(result.stdout, /no modifica el trust store/u);
});
