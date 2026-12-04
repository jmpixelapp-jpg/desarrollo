import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SHA256 = /^[a-f0-9]{64}$/u;
const UTC = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/u;
const GENESIS = "0".repeat(64);
const EVENTS = new Set(["admission-authorized", "consent-revoked", "admission-revoked"]);
function hasExactKeys(value, expected) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = Object.keys(value).sort();
  const allowed = [...expected].sort();
  return actual.length === allowed.length && actual.every((key, index) => key === allowed[index]);
}
const EVENT_FIELDS = [
  "eventId", "sequence", "previousEventHash", "eventType",
  "responseId", "occurredAt", "payload", "eventHash"
];
const PAYLOAD_FIELDS = Object.freeze({
  "admission-authorized": [
    "authorizationId", "authorizedByReference", "authorReference",
    "reviewerReferences", "rationaleReference", "policyVersion",
    "prerequisitesSatisfied", "decision", "authorizedAt"
  ],
  "consent-revoked": ["reasonReference"],
  "admission-revoked": ["reasonReference"]
});


function canonicalize(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalize).join(",") + "]";
  const keys = Object.keys(value).sort();
  return "{" + keys.map(key => JSON.stringify(key) + ":" + canonicalize(value[key])).join(",") + "}";
}
export function computeAdmissionLedgerEventHash(event) {
  const { eventHash, ...unsigned } = event;
  return createHash("sha256").update(canonicalize(unsigned), "utf8").digest("hex");
}
function validRef(value) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,199}$/u.test(value);
}
function validUtc(value) {
  if (typeof value !== "string") return false;
  const match = UTC.exec(value);
  if (!match) return false;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return false;
  const [, date, hour, minute, second, fraction = ""] = match;
  const canonical = date + "T" + hour + ":" + minute + ":" + second + "." + fraction.padEnd(3, "0") + "Z";
  return new Date(timestamp).toISOString() === canonical;
}

/**
 * Audits a public-metadata-only append-only JSONL ledger. Hash-chain validity
 * detects edits/reordering after anchoring; it does not prove event truth,
 * authority identity, or external timestamp authenticity.
 */
export async function auditMultilingualCorpusAdmissionLedger(ledgerPath, anchorPath) {
  if (typeof ledgerPath !== "string" || !ledgerPath.trim()) throw new TypeError("Se requiere la ruta del ledger.");
  const bytes = await readFile(path.resolve(ledgerPath));
  let source;
  try { source = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new TypeError("El ledger debe ser UTF-8 válido."); }
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const ids = new Set();
  const states = new Map();
  const findings = [];
  let previous = GENESIS;
  let validEvents = 0;
  for (let index = 0; index < lines.length; index += 1) {
    let event;
    try { event = JSON.parse(lines[index]); }
    catch { findings.push({ line: index + 1, code: "invalid-json" }); continue; }
    if (!event || typeof event !== "object" || Array.isArray(event)) {
      findings.push({ line: index + 1, code: "event-object-required" }); continue;
    }
    const rowFindings = [];
    if (!hasExactKeys(event, EVENT_FIELDS)) rowFindings.push("event-fields-not-allowlisted");
    if (!validRef(event.eventId)) rowFindings.push("valid-event-id-required");
    if (ids.has(event.eventId)) rowFindings.push("duplicate-event-id");
    if (validRef(event.eventId)) ids.add(event.eventId);
    if (event.sequence !== index + 1) rowFindings.push("non-contiguous-sequence");
    if (event.previousEventHash !== previous) rowFindings.push("previous-hash-mismatch");
    if (!validRef(event.responseId)) rowFindings.push("valid-response-id-required");
    if (!validUtc(event.occurredAt)) rowFindings.push("valid-utc-timestamp-required");
    if (!EVENTS.has(event.eventType)) rowFindings.push("unsupported-event-type");
    else if (!hasExactKeys(event.payload, PAYLOAD_FIELDS[event.eventType])) {
      rowFindings.push("payload-fields-not-allowlisted");
    }
    if (!event.payload || typeof event.payload !== "object" || Array.isArray(event.payload)) rowFindings.push("payload-object-required");
    if (!SHA256.test(event.eventHash ?? "")) rowFindings.push("valid-event-hash-required");
    else if (computeAdmissionLedgerEventHash(event) !== event.eventHash) rowFindings.push("event-hash-mismatch");
    const state = states.get(event.responseId) ?? { authorized: false, revoked: false, decision: null, authorization: null };
    if (event.eventType === "admission-authorized") {
      const p = event.payload ?? {};
      if (state.authorized) rowFindings.push("duplicate-admission-authorization");
      if (p.decision !== "admit" && p.decision !== "deny") rowFindings.push("invalid-admission-decision");
      if (!validRef(p.authorizationId) || !validRef(p.authorizedByReference) ||
          !validRef(p.authorReference) || !validRef(p.rationaleReference) || !validRef(p.policyVersion)) {
        rowFindings.push("admission-evidence-references-required");
      }
      if (p.authorizedAt !== event.occurredAt) rowFindings.push("authorization-timestamp-mismatch");
      const reviewers = p.reviewerReferences;
      if (!Array.isArray(reviewers) || reviewers.length < 2 ||
          reviewers.some(reference => !validRef(reference)) ||
          new Set(reviewers).size !== reviewers.length ||
          reviewers.includes(p.authorReference)) {
        rowFindings.push("reviewer-references-must-be-two-distinct-valid-identities");
      }
      if (p.authorizedByReference === p.authorReference ||
          !Array.isArray(reviewers) || reviewers.includes(p.authorizedByReference)) {
        rowFindings.push("authorizer-must-be-distinct-from-author-and-reviewers");
      }
      if (p.prerequisitesSatisfied !== true) rowFindings.push("admission-prerequisites-not-confirmed");
      if (!rowFindings.length) {
        state.authorized = true;
        state.decision = p.decision;
        state.authorization = {
          authorizationId: p.authorizationId,
          authorizedByReference: p.authorizedByReference,
          authorizedAt: p.authorizedAt,
          rationaleReference: p.rationaleReference,
          policyVersion: p.policyVersion,
          authorReference: p.authorReference,
          reviewerReferences: [...p.reviewerReferences],
          decision: p.decision
        };
      }
    } else if (event.eventType === "consent-revoked" || event.eventType === "admission-revoked") {
      if (!state.authorized || state.decision !== "admit" || state.revoked) rowFindings.push("revocation-without-active-admission");
      if (!validRef(event.payload?.reasonReference)) rowFindings.push("revocation-reason-reference-required");
      if (!rowFindings.length) state.revoked = true;
    }
    if (rowFindings.length) findings.push(...rowFindings.map(code => ({ line: index + 1, code })));
    else {
      validEvents += 1;
      states.set(event.responseId, state);
    }
    if (SHA256.test(event.eventHash ?? "")) previous = event.eventHash;
  }
  const responseStates = [...states.entries()].map(([responseId, state]) => ({
    responseId,
    status: !state.authorized ? "not-authorized" :
      state.decision === "deny" ? "denied" :
      state.revoked ? "revoked" : "active-admission-authorization",
    authorization: state.authorization
  })).sort((a, b) => a.responseId.localeCompare(b.responseId));
  let anchorStatus = "not-supplied";
  let anchorFindings = [];
  if (anchorPath) {
    try {
      const anchorBytes = await readFile(path.resolve(anchorPath));
      const anchor = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(anchorBytes));
      const expectedHash = lines.length > 0 && findings.length === 0 ? previous : GENESIS;
      if (anchor.schemaVersion !== "multilingual-corpus-admission-anchor-0.1.0" ||
          anchor.eventCount !== lines.length || anchor.finalEventHash !== expectedHash ||
          !validUtc(anchor.anchoredAt) || !validRef(anchor.anchorReference)) {
        anchorStatus = "anchor-mismatch";
        anchorFindings.push("external-anchor-does-not-match-ledger");
      } else anchorStatus = "anchor-matches-ledger";
    } catch {
      anchorStatus = "anchor-unavailable-or-invalid";
      anchorFindings.push("external-anchor-unavailable-or-invalid");
    }
  }
  const effectiveFindings = [...findings, ...anchorFindings];
  const ledgerValid = effectiveFindings.length === 0 && validEvents === lines.length;
  const activeAdmissions = responseStates.filter(s => s.status === "active-admission-authorization").length;
  const deniedAdmissions = responseStates.filter(s => s.status === "denied").length;
  const revokedAdmissions = responseStates.filter(s => s.status === "revoked").length;
  return Object.freeze({
    schemaVersion: "multilingual-corpus-admission-ledger-0.1.0",
    status: ledgerValid ? "ledger-chain-valid" : "ledger-invalid",
    anchorStatus,
    eventCount: lines.length,
    validEventCount: validEvents,
    activeAdmissionCount: ledgerValid ? activeAdmissions : 0,
    deniedAdmissionCount: ledgerValid ? deniedAdmissions : 0,
    revokedAdmissionCount: ledgerValid ? revokedAdmissions : 0,
    responseStates: ledgerValid ? Object.freeze(responseStates) : Object.freeze([]),
    finalEventHash: lines.length > 0 && ledgerValid ? previous : null,
    findings: Object.freeze(effectiveFindings),
    countsAsHumanCorpus: false,
    limitations: Object.freeze([
      "La cadena SHA-256 detecta alteraciones respecto del hash previo, pero no autentica a los firmantes ni demuestra la veracidad de las declaraciones.",
      "El primer hash debe anclarse fuera del mismo almacenamiento para detectar sustitución completa del ledger.",
      "El tiempo UTC es declarado por el emisor; requiere sellado temporal externo para autenticidad.",
      "Este auditor no modifica el corpus y nunca convierte el contador en corpus humano admitido."
    ])
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  const ledgerPath = process.argv[2];
  const anchorPath = process.argv[3];
  if (!ledgerPath) {
    process.stderr.write("Uso: node scripts/multilingual-corpus-admission-ledger.mjs <ledger.jsonl> [external-anchor.json]\n");
    process.exitCode = 2;
  } else {
    try {
      const report = await auditMultilingualCorpusAdmissionLedger(ledgerPath, anchorPath);
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      if (report.status !== "ledger-chain-valid") process.exitCode = 1;
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 2;
    }
  }
}
