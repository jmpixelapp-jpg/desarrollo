import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { assessMultilingualCorpusAdmission } from "../dist/multilingual-corpus-admission.js";
import { auditMultilingualHumanResponseManifest } from "./multilingual-human-response-audit.mjs";
import { auditMultilingualCorpusAdmissionLedger } from "./multilingual-corpus-admission-ledger.mjs";
import { assessMultilingualLinguisticReviews } from "../dist/multilingual-linguistic-review.js";

async function readJsonl(filename, key) {
  const source = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(filename));
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const rows = [];
  const ids = new Set();
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].trim()) throw new Error(filename + ": línea " + (i + 1) + " vacía.");
    let row;
    try { row = JSON.parse(lines[i]); } catch { throw new Error(filename + ": JSON inválido en línea " + (i + 1) + "."); }
    const id = key === "receipt" ? row?.receipt?.responseId : row?.[key];
    if (typeof id !== "string" || !id || ids.has(id)) throw new Error(filename + ": " + key + " ausente o duplicado en línea " + (i + 1) + ".");
    ids.add(id);
    rows.push(row);
  }
  return rows;
}

export async function buildControlledAdmissionSnapshot({
  responseManifestPath, reviewManifestPath, admissionLedgerPath, externalAnchorPath
}) {
  if (!externalAnchorPath) throw new Error("La importación exige un anclaje externo del ledger.");
  const [responseRows, reviewRows, byteAudit, ledgerAudit] = await Promise.all([
    readJsonl(responseManifestPath, "receipt"),
    readJsonl(reviewManifestPath, "responseId"),
    auditMultilingualHumanResponseManifest(responseManifestPath),
    auditMultilingualCorpusAdmissionLedger(admissionLedgerPath, externalAnchorPath)
  ]);
  if (ledgerAudit.status !== "ledger-chain-valid" ||
      ledgerAudit.anchorStatus !== "anchor-matches-ledger") {
    throw new Error("Ledger o anclaje externo inválido; no se genera snapshot.");
  }
  if (byteAudit.status !== "bytes-verified-awaiting-independent-review") {
    throw new Error("Hay respuestas sin bytes verificados; no se genera snapshot.");
  }
  const receipts = new Map(responseRows.map(row => [row.receipt.responseId, row.receipt]));
  const byteById = new Map(byteAudit.records.map(row => [row.responseId, row]));
  const reviewsById = new Map(reviewRows.map(row => [row.responseId, row.reviews]));
  const active = ledgerAudit.responseStates.filter(row => row.status === "active-admission-authorization");
  const records = [];
  for (const state of active) {
    const receipt = receipts.get(state.responseId);
    const authorization = state.authorization;
    if (!receipt || !authorization) throw new Error("Autorización sin recibo correlacionado: " + state.responseId + ".");
    if (byteById.get(state.responseId)?.status !== "bytes-verified-awaiting-independent-review") {
      throw new Error("Bytes no verificados para autorización activa: " + state.responseId + ".");
    }
    const reviews = reviewsById.get(state.responseId);
    const reviewAssessment = assessMultilingualLinguisticReviews(reviews, receipt.authorReference, receipt.responseSha256);
    if (reviewAssessment.decision !== "accept" ||
        !["two-reviewer-agreement-awaiting-admission", "adjudicated-awaiting-admission"].includes(reviewAssessment.status)) {
      throw new Error("Revisión positiva completa ausente: " + state.responseId + " (" + reviewAssessment.status + "; " + reviewAssessment.reasons.join(",") + "; decision=" + reviewAssessment.decision + ").");
    }
    const reviewerReferences = reviews.map(row => row.reviewerReference).sort();
    const ledgerReviewerReferences = [...authorization.reviewerReferences].sort();
    if (authorization.authorReference !== receipt.authorReference ||
        JSON.stringify(reviewerReferences) !== JSON.stringify(ledgerReviewerReferences)) {
      throw new Error("Autor/revisores no coinciden con autorización: " + state.responseId + ".");
    }
    const assessment = assessMultilingualCorpusAdmission({
      responseId: receipt.responseId,
      responseSha256: receipt.responseSha256,
      language: receipt.language,
      variantTag: receipt.variantTag,
      bytesVerified: true,
      consentStatus: receipt.consentStatus,
      sourceIsThirdPartyMaterial: receipt.sourceIsThirdPartyMaterial,
      translatedFromSharedSeed: receipt.translatedFromSharedSeed,
      privatePayloadIncluded: receipt.privatePayloadIncluded,
      authorReference: receipt.authorReference,
      reviews,
      responseSha256: receipt.responseSha256
    }, {
      authorizationId: authorization.authorizationId,
      responseId: state.responseId,
      authorizedByReference: authorization.authorizedByReference,
      authorizedAt: authorization.authorizedAt,
      decision: authorization.decision,
      rationaleReference: authorization.rationaleReference,
      policyVersion: authorization.policyVersion
    });
    if (assessment.status !== "eligible-for-admission" || assessment.decision !== "admit" || assessment.reasons.length) {
      throw new Error("Evaluación de admisión bloqueada para " + state.responseId + ": " + assessment.reasons.join(","));
    }
    records.push({
      responseId: receipt.responseId,
      language: receipt.language,
      variantTag: receipt.variantTag,
      responseArtifactReference: receipt.responseArtifactReference,
      privateCustodyReference: receipt.privateCustodyReference,
      responseSha256: receipt.responseSha256,
      responseByteLength: receipt.responseByteLength,
      authorReference: receipt.authorReference,
      consentRecordReference: receipt.consentRecordReference,
      originalityAttestationReference: receipt.originalityAttestationReference,
      reviewIds: reviews.map(row => row.reviewId),
      reviewerReferences,
      authorizationId: authorization.authorizationId,
      authorizedByReference: authorization.authorizedByReference,
      authorizedAt: authorization.authorizedAt,
      rationaleReference: authorization.rationaleReference,
      policyVersion: authorization.policyVersion,
      admissionStatus: "admitted-reference-only"
    });
  }
  return Object.freeze({
    schemaVersion: "multilingual-controlled-admission-snapshot-0.1.0",
    generatedAt: new Date().toISOString(),
    sourceEvidence: {
      responseManifestRecords: responseRows.length,
      byteVerifiedRecords: byteAudit.byteVerifiedAwaitingReviewCount,
      admissionLedgerEvents: ledgerAudit.eventCount,
      admissionLedgerFinalHash: ledgerAudit.finalEventHash,
      externalAnchorStatus: ledgerAudit.anchorStatus
    },
    admittedResponseReferences: records.length,
    records,
    payloadPolicy: "No se copia ni incluye texto de respuesta ni identidad personal; los contenidos permanecen en custodia privada y se resuelven por referencias.",
    countsAsHumanCorpus: false,
    limitations: [
      "Este snapshot es un registro de referencias admitidas, no una copia material del corpus textual.",
      "Las verificaciones de identidad, autoridad, consentimiento legal, originalidad y calidad lingüística dependen de evidencias externas.",
      "El anclaje debe estar firmado o custodiado en un sistema independiente; la coincidencia de un JSON no firmado no autentica su emisor."
    ]
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  const [responseManifestPath, reviewManifestPath, admissionLedgerPath, externalAnchorPath, outputPath] = process.argv.slice(2);
  if (!responseManifestPath || !reviewManifestPath || !admissionLedgerPath || !externalAnchorPath || !outputPath) {
    process.stderr.write("Uso: node scripts/multilingual-corpus-admission-import.mjs <responses.jsonl> <reviews.jsonl> <ledger.jsonl> <external-anchor.json> <snapshot.json>\n");
    process.exitCode = 2;
  } else {
    try {
      const snapshot = await buildControlledAdmissionSnapshot({
        responseManifestPath, reviewManifestPath, admissionLedgerPath, externalAnchorPath
      });
      await writeFile(path.resolve(outputPath), JSON.stringify(snapshot, null, 2) + "\n", { encoding: "utf8", flag: "wx" });
      process.stdout.write(JSON.stringify({
        status: "snapshot-created",
        outputPath: path.resolve(outputPath),
        admittedResponseReferences: snapshot.admittedResponseReferences,
        countsAsHumanCorpus: false
      }) + "\n");
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 1;
    }
  }
}
