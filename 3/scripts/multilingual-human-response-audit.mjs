import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { assessMultilingualHumanResponseReceipt } from "../dist/multilingual-human-response-receipt.js";

const SHA256 = /^[a-f0-9]{64}$/u;
const MANIFEST_ROW_KEYS = new Set(["receipt", "responseFile"]);
const RECEIPT_KEYS = new Set([
  "responseId", "intakeId", "language", "variantTag", "responseArtifactReference",
  "privateCustodyReference", "responseSha256", "responseByteLength", "authorReference",
  "consentRecordReference", "consentScope", "consentStatus", "consentRecordedAt",
  "originalityAttestationReference", "receivedAt", "digestIndependentlyVerified",
  "sourceIsThirdPartyMaterial", "translatedFromSharedSeed", "privatePayloadIncluded"
]);
function hasOnlyKeys(value, allowed) {
  return Object.keys(value).every(key => allowed.has(key));
}
function inside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative));
}
async function readPrivateArtifact(root, relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0 ||
      path.isAbsolute(relativePath) || relativePath.split(/[\\/]/u).some(part => part === "" || part === "..")) {
    return { bytes: null, finding: "response-path-invalid" };
  }
  const candidate = path.resolve(root, relativePath);
  if (!inside(root, candidate)) return { bytes: null, finding: "response-path-escapes-staging" };
  try {
    const actual = await realpath(candidate);
    if (!inside(root, actual)) return { bytes: null, finding: "response-symlink-escapes-staging", identity: null };
    const flags = constants.O_RDONLY |
      (process.platform !== "win32" ? (constants.O_NOFOLLOW ?? 0) : 0);
    const handle = await open(actual, flags);
    try {
      const metadata = await handle.stat();
      if (!metadata.isFile()) return { bytes: null, finding: "response-not-a-regular-file", identity: null };
      if (metadata.nlink !== 1) return { bytes: null, finding: "response-artifact-hard-linked", identity: null };
      return {
        bytes: await handle.readFile(),
        finding: null,
        identity: `${metadata.dev}:${metadata.ino}`
      };
    } finally {
      await handle.close();
    }
  } catch {
    return { bytes: null, finding: "response-file-unavailable", identity: null };
  }
}

/**
 * Audits private response artifacts against privacy-minimized JSONL receipts.
 * Never decodes, logs, returns, or stores response content. A byte match only
 * proves integrity of the bytes currently in staging; it does not admit data.
 */
export async function auditMultilingualHumanResponseManifest(manifestPath) {
  if (typeof manifestPath !== "string" || !manifestPath.trim()) {
    throw new TypeError("Se requiere la ruta del manifiesto de respuestas.");
  }
  const actualManifest = await realpath(path.resolve(manifestPath));
  const root = path.dirname(actualManifest);
  const manifestBytes = await readFile(actualManifest);
  let manifestText;
  try { manifestText = new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes); }
  catch { throw new TypeError("El manifiesto no contiene UTF-8 válido."); }
  const lines = manifestText.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const ids = new Set();
  const intakeIds = new Set();
  const artifactReferences = new Set();
  const custodyReferences = new Set();
  const artifactIdentities = new Set();
  const results = [];
  for (let index = 0; index < lines.length; index += 1) {
    const findings = [];
    let row;
    try { row = JSON.parse(lines[index]); }
    catch {
      results.push({ line: index + 1, responseId: null, status: "blocked", findings: ["invalid-json"] });
      continue;
    }
    if (!row || typeof row !== "object" || Array.isArray(row) ||
        !row.receipt || typeof row.receipt !== "object" || Array.isArray(row.receipt)) {
      results.push({ line: index + 1, responseId: null, status: "blocked", findings: ["receipt-object-required"] });
      continue;
    }
    const unexpectedFields = [];
    if (!hasOnlyKeys(row, MANIFEST_ROW_KEYS)) unexpectedFields.push("unexpected-manifest-fields");
    if (!hasOnlyKeys(row.receipt, RECEIPT_KEYS)) unexpectedFields.push("unexpected-receipt-fields");
    if (unexpectedFields.length) {
      const responseId = typeof row.receipt.responseId === "string" ? row.receipt.responseId : null;
      results.push({ line: index + 1, responseId, status: "blocked", findings: unexpectedFields });
      continue;
    }
    const receipt = row.receipt;
    const responseId = typeof receipt.responseId === "string" ? receipt.responseId : null;
    if (responseId && ids.has(responseId)) findings.push("duplicate-response-id");
    else if (responseId) ids.add(responseId);
    const intakeId = typeof receipt.intakeId === "string" ? receipt.intakeId : null;
    if (intakeId && intakeIds.has(intakeId)) findings.push("duplicate-intake-id");
    else if (intakeId) intakeIds.add(intakeId);
    const artifactReference = typeof receipt.responseArtifactReference === "string"
      ? receipt.responseArtifactReference : null;
    if (artifactReference && artifactReferences.has(artifactReference)) {
      findings.push("duplicate-response-artifact-reference");
    } else if (artifactReference) artifactReferences.add(artifactReference);
    const custodyReference = typeof receipt.privateCustodyReference === "string"
      ? receipt.privateCustodyReference : null;
    if (custodyReference && custodyReferences.has(custodyReference)) {
      findings.push("duplicate-private-custody-reference");
    } else if (custodyReference) custodyReferences.add(custodyReference);
    const artifact = await readPrivateArtifact(root, row.responseFile);
    if (artifact.finding) findings.push(artifact.finding);
    if (artifact.identity && artifactIdentities.has(artifact.identity)) {
      findings.push("duplicate-response-artifact");
    } else if (artifact.identity) {
      artifactIdentities.add(artifact.identity);
    }
    let digestVerified = false;
    if (artifact.bytes) {
      const actualHash = createHash("sha256").update(artifact.bytes).digest("hex");
      const hashMatches = SHA256.test(receipt.responseSha256 ?? "") && receipt.responseSha256 === actualHash;
      const lengthMatches = Number.isSafeInteger(receipt.responseByteLength) &&
        receipt.responseByteLength === artifact.bytes.byteLength;
      digestVerified = hashMatches && lengthMatches;
      if (!hashMatches) findings.push("response-sha256-mismatch");
      if (!lengthMatches) findings.push("response-byte-length-mismatch");
    }
    // The locally recomputed digest, not the producer's boolean claim, controls this gate.
    const assessment = assessMultilingualHumanResponseReceipt({
      ...receipt,
      digestIndependentlyVerified: digestVerified
    });
    if (assessment.status === "blocked") findings.push(...assessment.reasons);
    results.push({
      line: index + 1,
      responseId,
      status: findings.length === 0 ? "bytes-verified-awaiting-independent-review" : "blocked",
      findings: [...new Set(findings)]
    });
  }
  const verified = results.filter(row => row.status === "bytes-verified-awaiting-independent-review").length;
  return Object.freeze({
    schemaVersion: "multilingual-human-response-audit-0.1.0",
    status: results.length > 0 && verified === results.length ? "bytes-verified-awaiting-independent-review" : "blocked",
    manifestRecordCount: results.length,
    byteVerifiedAwaitingReviewCount: verified,
    blockedCount: results.length - verified,
    countsAsHumanCorpus: false,
    records: Object.freeze(results),
    limitations: Object.freeze([
      "El auditor calcula SHA-256 y tamaño sobre los bytes reales del archivo privado, pero no decodifica ni expone el texto.",
      "La ruta se confina al directorio del manifiesto y se comprueban enlaces simbólicos.",
      "La coincidencia de bytes no autentica autoría, originalidad, consentimiento, privacidad ni calidad lingüística.",
      "Todo resultado sigue pendiente de revisión independiente y no cuenta como corpus humano admitido.",
      "El directorio de staging y los originales no deben versionarse ni subirse a Git."
    ])
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  const manifestPath = process.argv[2];
  if (!manifestPath) {
    process.stderr.write("Uso: node scripts/multilingual-human-response-audit.mjs <manifest.jsonl>\n");
    process.exitCode = 2;
  } else {
    try {
      const report = await auditMultilingualHumanResponseManifest(manifestPath);
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      if (report.status !== "bytes-verified-awaiting-independent-review") process.exitCode = 1;
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 2;
    }
  }
}
