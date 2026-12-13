import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TARGET_CORPUS_LANGUAGES } from "../dist/multilingual-corpus-readiness.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";
import { assessMultilingualLinguisticReviews } from "../dist/multilingual-linguistic-review.js";
import { auditMultilingualHumanResponseManifest } from "./multilingual-human-response-audit.mjs";
import { auditMultilingualCorpusAdmissionLedger } from "./multilingual-corpus-admission-ledger.mjs";

async function countManifestRows(manifestPath) {
  const bytes = await readFile(manifestPath);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  let parseable = 0;
  let malformed = 0;
  const rows = [];
  const ids = new Set();
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index].trim()) { malformed += 1; continue; }
    try {
      const row = JSON.parse(lines[index]);
      if (!row || typeof row !== "object" || Array.isArray(row) ||
          !row.receipt || typeof row.receipt !== "object") {
        malformed += 1;
        continue;
      }
      const id = row.receipt.responseId;
      if (typeof id === "string" && ids.has(id)) { malformed += 1; continue; }
      if (typeof id === "string") ids.add(id);
      parseable += 1;
      rows.push({ line: index + 1, receipt: row.receipt });
    } catch { malformed += 1; }
  }
  return { rows, parseable, malformed };
}

async function readReviewManifest(reviewManifestPath) {
  if (!reviewManifestPath) return { byResponse: new Map(), malformed: 0 };
  const source = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(reviewManifestPath));
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const byResponse = new Map();
  const seenResponseIds = new Set();
  const blockedResponseIds = new Set();
  const reviewIdOccurrences = new Map();
  let malformed = 0;
  for (const line of lines) {
    try {
      const row = JSON.parse(line);
      if (!row || typeof row !== "object" || Array.isArray(row) ||
          typeof row.responseId !== "string") {
        malformed += 1;
        continue;
      }
      if (seenResponseIds.has(row.responseId)) {
        blockedResponseIds.add(row.responseId);
        malformed += 1;
        continue;
      }
      seenResponseIds.add(row.responseId);
      if (!Array.isArray(row.reviews)) {
        blockedResponseIds.add(row.responseId);
        malformed += 1;
        continue;
      }
      byResponse.set(row.responseId, row.reviews);
      for (const review of row.reviews) {
        if (!review || typeof review !== "object" || Array.isArray(review) ||
            typeof review.reviewId !== "string") continue;
        const occurrences = reviewIdOccurrences.get(review.reviewId) ?? [];
        occurrences.push(row.responseId);
        reviewIdOccurrences.set(review.reviewId, occurrences);
      }
    } catch { malformed += 1; }
  }
  // Review IDs identify immutable review acts, not reusable reviewer identities.
  // If an ID is replayed across responses, block every response in that collision.
  const collidedResponses = new Set(blockedResponseIds);
  for (const occurrences of reviewIdOccurrences.values()) {
    if (occurrences.length > 1) occurrences.forEach(responseId => collidedResponses.add(responseId));
  }
  for (const responseId of collidedResponses) {
    if (byResponse.delete(responseId)) malformed += 1;
  }
  return { byResponse, malformed };
}

/**
 * Joins private-byte audit outcomes and optional independent review records
 * to the closed 30-language/97-variant scope. No result is automatic admission.
 */
export async function buildMultilingualHumanResponseCoverageReport(manifestPath, reviewManifestPath, admissionLedgerPath, admissionLedgerAnchorPath) {
  const [parsed, audit, reviewManifest, ledgerAudit] = await Promise.all([
    countManifestRows(manifestPath),
    auditMultilingualHumanResponseManifest(manifestPath),
    readReviewManifest(reviewManifestPath),
    admissionLedgerPath ? auditMultilingualCorpusAdmissionLedger(admissionLedgerPath, admissionLedgerAnchorPath) : null
  ]);
  const ledgerStates = new Map(
    ledgerAudit?.status === "ledger-chain-valid"
      ? ledgerAudit.responseStates.map(row => [row.responseId, row])
      : []
  );
  const auditByLine = new Map(audit.records.map(record => [record.line, record]));
  const variants = TARGET_CORPUS_LANGUAGES.flatMap(language =>
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language].map(variantTag => {
      const rows = parsed.rows.filter(({ receipt }) =>
        receipt.language === language && receipt.variantTag === variantTag
      );
      const verifiedRows = rows.filter(({ line }) =>
        auditByLine.get(line)?.status === "bytes-verified-awaiting-independent-review"
      );
      const assessments = verifiedRows.map(({ receipt }) => ({
        receipt,
        assessment: assessMultilingualLinguisticReviews(
          reviewManifest.byResponse.get(receipt.responseId), receipt.authorReference, receipt.responseSha256
        )
      }));
      const completedReviews = assessments.filter(({ assessment }) =>
        assessment.status === "two-reviewer-agreement-awaiting-admission" ||
        assessment.status === "rejected-by-review-consensus" ||
        assessment.status === "adjudicated-awaiting-admission"
      );
      const acceptedReviews = completedReviews.filter(({ assessment }) => assessment.decision === "accept").length;
      // A responseId match alone is insufficient: bind the ledger authorization
      // to the author and exact reviewer panel that actually reviewed these bytes.
      const ledgerAuthorizations = assessments.map(({ receipt, assessment }) => {
        const state = ledgerStates.get(receipt.responseId);
        const authorization = state?.status === "active-admission-authorization"
          ? state.authorization
          : null;
        const reviewRows = reviewManifest.byResponse.get(receipt.responseId) ?? [];
        const expectedReviewers = reviewRows.map(row => row.reviewerReference).sort();
        const authorizedReviewers = Array.isArray(authorization?.reviewerReferences)
          ? [...authorization.reviewerReferences].sort()
          : [];
        const reviewersMatch = expectedReviewers.length === authorizedReviewers.length &&
          expectedReviewers.every((reference, index) => reference === authorizedReviewers[index]);
        const provenanceMatches = assessment.decision === "accept" &&
          authorization?.authorReference === receipt.authorReference &&
          reviewersMatch;
        return {
          active: state?.status === "active-admission-authorization",
          matches: provenanceMatches
        };
      });
      const ledgerActiveAdmissionAuthorizations = ledgerAuthorizations.filter(row => row.active && row.matches).length;
      const ledgerAuthorizationProvenanceMismatches = ledgerAuthorizations.filter(row => row.active && !row.matches).length;
      return {
        language,
        variantTag,
        receivedResponses: rows.length,
        byteVerifiedAwaitingIndependentReview: verifiedRows.length,
        blockedResponses: rows.length - verifiedRows.length,
        independentlyReviewedResponses: completedReviews.length,
        reviewAcceptedAwaitingAdmission: acceptedReviews,
        ledgerActiveAdmissionAuthorizations,
        ledgerAuthorizationProvenanceMismatches,
        admittedHumanResponses: 0,
        status: completedReviews.length > 0 ? "reviewed-awaiting-admission" :
          verifiedRows.length > 0 ? "awaiting-independent-review" :
          rows.length > 0 ? "blocked" : "no-human-responses-received",
        countsAsHumanCorpus: false
      };
    })
  );
  const assignedRows = parsed.rows.filter(({ receipt }) =>
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[receipt.language]?.includes(receipt.variantTag)
  );
  const unassignedRows = parsed.rows.filter(({ receipt }) => !(
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[receipt.language]?.includes(receipt.variantTag)
  )).map(({ line, receipt }) => ({
    line,
    language: receipt.language ?? null,
    variantTag: receipt.variantTag ?? null,
    reason: "language-or-variant-outside-target-scope"
  }));
  const verifiedCount = variants.reduce((sum, row) => sum + row.byteVerifiedAwaitingIndependentReview, 0);
  const reviewedCount = variants.reduce((sum, row) => sum + row.independentlyReviewedResponses, 0);
  const acceptedReviewCount = variants.reduce((sum, row) => sum + row.reviewAcceptedAwaitingAdmission, 0);
  const blockedCount = variants.reduce((sum, row) => sum + row.blockedResponses, 0);
  return Object.freeze({
    schemaVersion: "multilingual-human-response-coverage-0.3.0",
    status: parsed.malformed === 0 && blockedCount === 0 && unassignedRows.length === 0 &&
      reviewManifest.malformed === 0 && (!ledgerAudit || ledgerAudit.status === "ledger-chain-valid")
        ? "no-blocked-in-scope-responses" : "review-required",
    summary: {
      targetLanguages: TARGET_CORPUS_LANGUAGES.length,
      targetVariants: variants.length,
      manifestRows: parsed.parseable + parsed.malformed,
      parseableResponses: parsed.parseable,
      malformedRows: parsed.malformed,
      unassignedResponses: unassignedRows.length,
      byteVerifiedAwaitingIndependentReview: verifiedCount,
      blockedResponses: blockedCount,
      independentlyReviewedResponses: reviewedCount,
      reviewAcceptedAwaitingAdmission: acceptedReviewCount,
      reviewManifestMalformedRows: reviewManifest.malformed,
      admissionLedgerStatus: ledgerAudit?.status ?? "not-supplied",
      admissionLedgerAnchorStatus: ledgerAudit?.anchorStatus ?? "not-supplied",
      admissionLedgerEventCount: ledgerAudit?.eventCount ?? 0,
      ledgerActiveAdmissionAuthorizations: variants.reduce((sum, row) => sum + row.ledgerActiveAdmissionAuthorizations, 0),
      ledgerAuthorizationProvenanceMismatches: variants.reduce((sum, row) => sum + row.ledgerAuthorizationProvenanceMismatches, 0),
      ledgerDeniedAdmissionAuthorizations: ledgerAudit?.deniedAdmissionCount ?? 0,
      ledgerRevokedAdmissionAuthorizations: ledgerAudit?.revokedAdmissionCount ?? 0,
      admittedHumanResponses: 0,
      variantsWithReceivedResponses: variants.filter(row => row.receivedResponses > 0).length,
      variantsWithByteVerifiedResponses: variants.filter(row => row.byteVerifiedAwaitingIndependentReview > 0).length,
      variantsWithCompletedReviews: variants.filter(row => row.independentlyReviewedResponses > 0).length
    },
    languages: TARGET_CORPUS_LANGUAGES.map(language => {
      const rows = variants.filter(row => row.language === language);
      return {
        language,
        targetVariants: rows.length,
        receivedResponses: rows.reduce((sum, row) => sum + row.receivedResponses, 0),
        byteVerifiedAwaitingIndependentReview: rows.reduce((sum, row) => sum + row.byteVerifiedAwaitingIndependentReview, 0),
        blockedResponses: rows.reduce((sum, row) => sum + row.blockedResponses, 0),
        independentlyReviewedResponses: rows.reduce((sum, row) => sum + row.independentlyReviewedResponses, 0),
        reviewAcceptedAwaitingAdmission: rows.reduce((sum, row) => sum + row.reviewAcceptedAwaitingAdmission, 0),
        ledgerActiveAdmissionAuthorizations: rows.reduce((sum, row) => sum + row.ledgerActiveAdmissionAuthorizations, 0),
        variantsWithResponses: rows.filter(row => row.receivedResponses > 0).length
      };
    }),
    variants,
    unassignedRows,
    malformedRows: parsed.malformed,
    admissionLedgerFindings: ledgerAudit?.findings ?? [],
    countsAsHumanCorpus: false,
    interpretation: "La verificación de bytes no equivale a revisión independiente ni a admisión. Las autorizaciones activas del ledger solo cuentan cuando también coinciden respuesta, bytes verificados y revisión aceptada; son autorizaciones registradas, no certificación de admisión material. Este informe conserva admittedHumanResponses=0 y no certifica identidad, consentimiento legal, originalidad, calidad lingüística ni representatividad."
  });
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invokedPath && import.meta.url === invokedPath) {
  const manifestPath = process.argv[2];
  const reviewManifestPath = process.argv[3];
  const admissionLedgerPath = process.argv[4];
  const admissionLedgerAnchorPath = process.argv[5];
  if (!manifestPath) {
    process.stderr.write("Uso: node scripts/multilingual-human-response-coverage.mjs <manifest.jsonl> [reviews.jsonl] [admission-ledger.jsonl] [external-anchor.json]\n");
    process.exitCode = 2;
  } else {
    try {
      const report = await buildMultilingualHumanResponseCoverageReport(manifestPath, reviewManifestPath, admissionLedgerPath, admissionLedgerAnchorPath);
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      if (report.summary.malformedRows > 0 || report.summary.unassignedResponses > 0 ||
          report.summary.blockedResponses > 0 || report.summary.reviewManifestMalformedRows > 0 || report.summary.admissionLedgerStatus === "ledger-invalid") process.exitCode = 1;
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 2;
    }
  }
}
