import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  createCreatorKeyEnrollmentRequest,
  parseCreatorKeyEnrollmentArguments,
  verifyCreatorKeyEnrollmentRequest,
  verifyCreatorKeyEnrollmentRequestFile,
  CREATOR_KEY_ENROLLMENT_TTL_MS
} from "../scripts/create-creator-key-enrollment-request.mjs";

const creatorReference = "internal-creator:enrollment-test";
const keyId = "creator-enrollment-test-2026";

function createEd25519Pair() {
  const pair = generateKeyPairSync("ed25519");
  return {
    privatePem: pair.privateKey.export({ type: "pkcs8", format: "pem" }),
    publicPem: pair.publicKey.export({ type: "spki", format: "pem" })
  };
}

async function fixture(t, pair = createEd25519Pair()) {
  const root = await mkdtemp(join(tmpdir(), "data30-creator-enrollment-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const publicKeyPath = join(root, "creator-public.pem");
  const privateKeyPath = join(root, "creator-private.pem");
  const outputPath = join(root, "creator-key-enrollment-request.json");
  await writeFile(publicKeyPath, pair.publicPem, { mode: 0o600 });
  await writeFile(privateKeyPath, pair.privatePem, { mode: 0o600 });
  return { root, publicKeyPath, privateKeyPath, outputPath, ...pair };
}

test("crea una solicitud Ed25519 verificable y permanece pendiente de aprobación del responsable", async t => {
  const f = await fixture(t);
  const now = new Date("2026-12-05T00:00:00.000Z");
  const report = await createCreatorKeyEnrollmentRequest({
    creatorReference,
    keyId,
    publicKeyPath: f.publicKeyPath,
    privateKeyPath: f.privateKeyPath,
    outputPath: f.outputPath,
    now
  });

  assert.equal(report.status, "proof-of-possession-verified-pending-owner-review");
  assert.equal(report.algorithm, "Ed25519");
  assert.equal(report.creatorReference, creatorReference);
  assert.equal(report.keyId, keyId);
  assert.equal(report.trustStoreUpdated, false);
  assert.equal(report.trustStoreEnrollmentPerformed, false);
  assert.equal(report.creatorIdentityVerified, false);
  assert.equal(report.humanAuthorshipAuthenticated, false);
  assert.equal(report.productIntakeEligible, false);
  assert.equal(report.privateKeyPersisted, false);
  assert.equal(Date.parse(report.expiresAt) - Date.parse(report.createdAt), CREATOR_KEY_ENROLLMENT_TTL_MS);

  const requestText = await readFile(f.outputPath, "utf8");
  const request = JSON.parse(requestText);
  assert.equal(request.creatorReference, creatorReference);
  assert.equal(request.keyId, keyId);
  assert.equal(request.algorithm, "Ed25519");
  assert.equal(request.proof.algorithm, "Ed25519");
  assert.equal(request.publicKeyPem, f.publicPem);
  assert.equal(requestText.includes(f.privatePem), false);
  assert.equal(requestText.includes(f.privateKeyPath), false);
  assert.equal(requestText.includes("privateKeyPath"), false);

  const verified = await verifyCreatorKeyEnrollmentRequestFile({
    requestPath: f.outputPath,
    now
  });
  assert.equal(verified.status, report.status);
  assert.equal(verified.requestId, report.requestId);
  assert.equal(verified.trustStoreUpdated, false);
  assert.equal(verified.creatorIdentityVerified, false);
});

test("rechaza una clave pública que no corresponde a la clave privada", async t => {
  const f = await fixture(t);
  const other = createEd25519Pair();
  const wrongPublicPath = join(f.root, "other-public.pem");
  await writeFile(wrongPublicPath, other.publicPem, { mode: 0o600 });

  await assert.rejects(
    createCreatorKeyEnrollmentRequest({
      creatorReference,
      keyId,
      publicKeyPath: wrongPublicPath,
      privateKeyPath: f.privateKeyPath,
      outputPath: f.outputPath
    }),
    /no corresponde a la clave privada/u
  );
  await assert.rejects(readFile(f.outputPath));
});

test("la firma de posesión detecta cambios en la referencia y el challenge", async t => {
  const f = await fixture(t);
  const report = await createCreatorKeyEnrollmentRequest({
    creatorReference,
    keyId,
    publicKeyPath: f.publicKeyPath,
    privateKeyPath: f.privateKeyPath,
    outputPath: f.outputPath
  });
  const request = JSON.parse(await readFile(f.outputPath, "utf8"));

  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest({
      ...request,
      creatorReference: "internal-creator:someone-else"
    }),
    /prueba de posesión.*no es válida/u
  );
  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest({
      ...request,
      challengeBase64Url: Buffer.alloc(32, 7).toString("base64url")
    }),
    /prueba de posesión.*no es válida/u
  );
  assert.equal(report.trustStoreEnrollmentPerformed, false);
});

test("rechaza una solicitud expirada y una huella de clave alterada", async t => {
  const f = await fixture(t);
  const createdAt = new Date("2026-12-01T12:00:00.000Z");
  await createCreatorKeyEnrollmentRequest({
    creatorReference,
    keyId,
    publicKeyPath: f.publicKeyPath,
    privateKeyPath: f.privateKeyPath,
    outputPath: f.outputPath,
    now: createdAt
  });
  const request = JSON.parse(await readFile(f.outputPath, "utf8"));

  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest(request, new Date("2026-12-10T00:00:00.000Z")),
    /expirada/u
  );
  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest({
      ...request,
      publicKeyFingerprintSha256: "0".repeat(64)
    }, createdAt),
    /huella SHA-256.*no coincide/u
  );
});

test("rechaza solicitudes con campos extra, clave RSA o firma alterada", async t => {
  const f = await fixture(t);
  const now = new Date("2026-12-05T00:00:00.000Z");
  await createCreatorKeyEnrollmentRequest({
    creatorReference,
    keyId,
    publicKeyPath: f.publicKeyPath,
    privateKeyPath: f.privateKeyPath,
    outputPath: f.outputPath,
    now
  });
  const request = JSON.parse(await readFile(f.outputPath, "utf8"));
  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest({ ...request, ownerApproved: true }, now),
    /campos no admitidos o ausentes/u
  );
  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest({
      ...request,
      proof: { ...request.proof, valueBase64: Buffer.alloc(64, 1).toString("base64") }
    }, now),
    /prueba de posesión.*no es válida/u
  );

  const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const invalid = {
    ...request,
    publicKeyPem: rsa.publicKey.export({ type: "spki", format: "pem" }).toString()
  };
  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest(invalid, now),
    /debe ser Ed25519/u
  );
  assert.throws(
    () => verifyCreatorKeyEnrollmentRequest({
      ...request,
      publicKeyPem: f.privatePem
    }, now),
    /no se admiten claves privadas/u
  );
});

test("no sobrescribe solicitudes existentes y valida argumentos CLI duplicados", async t => {
  const f = await fixture(t);
  await writeFile(f.outputPath, "preserve-me", "utf8");
  await assert.rejects(
    createCreatorKeyEnrollmentRequest({
      creatorReference,
      keyId,
      publicKeyPath: f.publicKeyPath,
      privateKeyPath: f.privateKeyPath,
      outputPath: f.outputPath
    }),
    { code: "EEXIST" }
  );
  assert.equal(await readFile(f.outputPath, "utf8"), "preserve-me");

  assert.throws(() => parseCreatorKeyEnrollmentArguments([
    "--creator-reference", creatorReference,
    "--creator-reference", creatorReference
  ]), /desconocido o repetido/u);
  assert.throws(() => parseCreatorKeyEnrollmentArguments([
    "--creator-reference", "external-civil-name",
    "--key-id", keyId,
    "--public-key", f.publicKeyPath,
    "--private-key", f.privateKeyPath,
    "--output", join(f.root, "request.json")
  ]), /referencia interna válida/u);
  assert.deepEqual(
    parseCreatorKeyEnrollmentArguments(["--verify-request", join(f.root, "request.json")]),
    { help: false, mode: "verify", requestPath: join(f.root, "request.json") }
  );
  assert.throws(
    () => parseCreatorKeyEnrollmentArguments(["--verify-request", "request.json", "--output", "other.json"]),
    /no se combina/u
  );
});
