import test from "node:test";
import assert from "node:assert/strict";
import { adaptPronounAntecedentReportToEditorialFindings } from "../dist/index.js";

const text = "Mara habló. Leo respondió. Ella se fue.";
const snapshot = {
  projectId: "p", documentId: "d", revision: 4,
  language: "es", sourceFormat: "txt", text
};
const evidence = (excerpt, start) => ({
  projectId: "p", documentId: "d", revision: 4,
  start, end: start + excerpt.length, excerpt
});
const pronounStart = text.indexOf("Ella");
const candidate = (entityId, matchedForm, start) => {
  const mentionEvidence = evidence(matchedForm, start);
  return {
    entityId, entityKind: "character", matchedForm,
    matchType: "canonical-name", mentionEvidence,
    distanceInUtf16: pronounStart - mentionEvidence.end,
    grammaticalCompatibility: "not-assessed"
  };
};
const reference = (candidateStatus = "ambiguous", findingId = "pronoun-1") => {
  const candidates = candidateStatus === "unresolved" ? [] :
    candidateStatus === "single-candidate"
      ? [candidate("mara", "Mara", text.indexOf("Mara"))]
      : [
          candidate("mara", "Mara", text.indexOf("Mara")),
          candidate("leo", "Leo", text.indexOf("Leo"))
        ];
  return {
    findingId, role: "speaker", pronoun: "Ella",
    pronounEvidence: evidence("Ella", pronounStart),
    candidates, candidateStatus,
    resolutionStatus: "not-confirmed", reviewStatus: "candidate"
  };
};
const report = (references, overrides = {}) => ({
  status: "complete", adapterVersion: "0.1.0", references,
  source: {
    extractor: "narrative-intelligence/pronoun-antecedents",
    extractorVersion: "0.1.0",
    processedReferences: references.length,
    singleCandidateCount: references.filter(x => x.candidateStatus === "single-candidate").length,
    ambiguousCount: references.filter(x => x.candidateStatus === "ambiguous").length,
    unresolvedCount: references.filter(x => x.candidateStatus === "unresolved").length,
    warnings: [], omissions: []
  },
  limitations: [],
  ...overrides
});
const adapt = (references, overrides) =>
  adaptPronounAntecedentReportToEditorialFindings({
    auditId: "pronoun-audit", snapshot, report: report(references, overrides)
  });

test("converts ambiguous antecedents into candidate editorial findings with all evidence", () => {
  const result = adapt([reference("ambiguous")]);
  assert.equal(result.convertedAmbiguousCount, 1);
  assert.equal(result.findings.length, 1);
  const finding = result.findings[0];
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.domain, "linguistic");
  assert.equal(finding.value.category, "ambiguity");
  assert.equal(finding.value.severity, "moderate");
  assert.equal(finding.value.reviewState, "unreviewed");
  assert.equal(finding.evidence.length, 3);
  assert.deepEqual(finding.evidence.map(item => item.excerpt), ["Ella", "Mara", "Leo"]);
});
test("converts unresolved pronouns using only their direct evidence", () => {
  const result = adapt([reference("unresolved")]);
  assert.equal(result.convertedUnresolvedCount, 1);
  assert.equal(result.findings[0].value.severity, "minor");
  assert.equal(result.findings[0].evidence.length, 1);
  assert.equal(result.findings[0].evidence[0].excerpt, "Ella");
});
test("does not report a single candidate as an editorial defect", () => {
  const result = adapt([reference("single-candidate")]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSingleCandidateCount, 1);
});
test("preserves partial upstream warnings and omissions", () => {
  const result = adapt([reference("unresolved")], {
    status: "partial",
    source: {
      ...report([reference("unresolved")]).source,
      warnings: ["Cobertura parcial"],
      omissions: ["Referencias posteriores al límite"]
    }
  });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.warnings, ["Cobertura parcial"]);
  assert.deepEqual(result.omissions, ["Referencias posteriores al límite"]);
});
test("rejects evidence from another snapshot revision", () => {
  const item = reference("unresolved");
  item.pronounEvidence = { ...item.pronounEvidence, revision: 3 };
  assert.throws(() => adapt([item]), /snapshot exacto/u);
});
test("rejects a candidate whose distance does not match its evidence", () => {
  const item = reference("ambiguous");
  item.candidates[0].distanceInUtf16 += 1;
  assert.throws(() => adapt([item]), /distancia/u);
});
test("rejects a duplicate upstream finding identity", () => {
  const item = reference("unresolved", "same-id");
  assert.throws(() => adapt([item, item]), /duplicado/u);
});
test("rejects inconsistent upstream counters and confirmed statuses", () => {
  const item = reference("unresolved");
  const badCounters = report([item]);
  badCounters.source = { ...badCounters.source, unresolvedCount: 0 };
  assert.throws(() => adaptPronounAntecedentReportToEditorialFindings({
    auditId: "pronoun-audit", snapshot, report: badCounters
  }), /contadores/u);
  const confirmed = reference("unresolved");
  confirmed.resolutionStatus = "confirmed";
  assert.throws(() => adapt([confirmed]), /contrato de candidato/u);
});
test("validates audit identity and source extractor provenance", () => {
  assert.throws(() => adaptPronounAntecedentReportToEditorialFindings({
    auditId: " ", snapshot, report: report([])
  }), /auditId/u);
  const wrongSource = report([]);
  wrongSource.source = { ...wrongSource.source, extractor: "other" };
  assert.throws(() => adaptPronounAntecedentReportToEditorialFindings({
    auditId: "a", snapshot, report: wrongSource
  }), /extractor/u);
});
test("returns deterministic frozen findings and never promotes them", () => {
  const rows = [reference("ambiguous"), reference("unresolved", "pronoun-2")];
  const before = structuredClone(rows);
  const first = adapt(rows), second = adapt(rows);
  assert.deepEqual(first, second);
  assert.deepEqual(rows, before);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(first.findings.every(item =>
    item.status === "candidate" && item.value.reviewState === "unreviewed"
  ));
});
