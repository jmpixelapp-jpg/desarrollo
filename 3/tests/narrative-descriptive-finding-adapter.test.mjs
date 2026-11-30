import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativeDescriptiveReferencesToEditorialFindings } from "../dist/index.js";

const currentText = "The brave woman entered.";
const current = {
  projectId: "p", documentId: "chapter", revision: 3,
  language: "en", sourceFormat: "txt", text: currentText
};
const maraText = "Mara is brave.";
const leoText = "Leo is brave.";
const maraSnapshot = {
  projectId: "p", documentId: "profile-mara", revision: 1,
  language: "en", sourceFormat: "txt", text: maraText
};
const leoSnapshot = {
  projectId: "p", documentId: "profile-leo", revision: 2,
  language: "en", sourceFormat: "txt", text: leoText
};
const ev = (snapshot, excerpt) => {
  const start = snapshot.text.indexOf(excerpt);
  return {
    projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end: start + excerpt.length, excerpt
  };
};
const candidate = (entityId, profileSnapshot, reviewId) => ({
  entityId, entityKind: "character", approvedLabel: "brave",
  formKind: "base", reviewId, reviewedAt: 1_764_000_000_000,
  profileEvidence: ev(profileSnapshot, "brave")
});
const reference = (status = "ambiguous", findingId = "desc-1") => {
  const candidates = status === "candidate"
    ? [candidate("mara", maraSnapshot, "review-mara")]
    : [
        candidate("mara", maraSnapshot, "review-mara"),
        candidate("leo", leoSnapshot, "review-leo")
      ];
  return {
    findingId, surface: "brave", normalizedLabel: "brave",
    entityIds: candidates.map(item => item.entityId).sort(),
    candidates, status, reviewStatus: "candidate",
    evidence: ev(current, "brave")
  };
};
const report = (references, overrides = {}) => ({
  status: "complete", adapterVersion: "0.1.0", references,
  source: {
    extractor: "narrative-intelligence/reviewed-descriptive-references",
    extractorVersion: "0.1.0",
    processedProfileLabels: 2,
    processedReferences: references.length,
    ambiguousReferences: references.filter(item => item.status === "ambiguous").length,
    warnings: [], omissions: []
  },
  limitations: [],
  ...overrides
});
const adapt = (references, overrides = {}, sourceSnapshots = [maraSnapshot, leoSnapshot]) =>
  adaptNarrativeDescriptiveReferencesToEditorialFindings({
    auditId: "descriptive-audit", snapshot: current,
    sourceSnapshots, report: report(references, overrides)
  });

test("converts ambiguous descriptive references and preserves historical profile evidence", () => {
  const result = adapt([reference()]);
  assert.equal(result.convertedAmbiguousCount, 1);
  const finding = result.findings[0];
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.domain, "continuity");
  assert.equal(finding.value.category, "ambiguity");
  assert.equal(finding.value.reviewState, "unreviewed");
  assert.equal(finding.evidence[0].documentId, "chapter");
  assert.equal(finding.value.relatedEvidence.length, 2);
  assert.deepEqual(finding.value.relatedEvidence.map(item => item.documentId), [
    "profile-mara", "profile-leo"
  ]);
  assert.ok(finding.value.relatedEvidence.every(item =>
    item.relationKind === "approved-profile-source" &&
    item.sourceTimestamp === 1_764_000_000_000
  ));
});
test("does not report a single approved profile as a defect", () => {
  const result = adapt([reference("candidate")]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSingleCandidateCount, 1);
});
test("rejects historical profile evidence without its exact source snapshot", () => {
  assert.throws(() => adapt([reference()], {}, [maraSnapshot]), /instantánea exacta/u);
});
test("rejects historical evidence from another project", () => {
  const item = reference();
  item.candidates[0].profileEvidence.projectId = "other";
  assert.throws(() => adapt([item]), /identidad, offsets o extracto inválidos/u);
});
test("rejects entity identity lists that do not match candidates", () => {
  const item = reference();
  item.entityIds = ["mara", "other"];
  assert.throws(() => adapt([item]), /entityIds/u);
});
test("rejects a candidate status with multiple approved profiles", () => {
  const item = reference();
  item.status = "candidate";
  assert.throws(() => adapt([item]), /exactamente un perfil/u);
});
test("preserves partial upstream warnings and omissions", () => {
  const item = reference();
  const base = report([item]);
  const result = adapt([item], {
    status: "partial",
    source: {
      ...base.source,
      warnings: ["Cobertura parcial"],
      omissions: ["Perfiles fuera del límite"]
    }
  });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.warnings, ["Cobertura parcial"]);
  assert.deepEqual(result.omissions, ["Perfiles fuera del límite"]);
});
test("rejects duplicate finding identities and incorrect source counters", () => {
  const item = reference();
  assert.throws(() => adapt([item, item]), /findingId descriptivo duplicado/u);
  const bad = report([item]);
  bad.source = { ...bad.source, ambiguousReferences: 0 };
  assert.throws(() => adaptNarrativeDescriptiveReferencesToEditorialFindings({
    auditId: "a", snapshot: current, sourceSnapshots: [maraSnapshot, leoSnapshot], report: bad
  }), /contadores/u);
});
test("validates extractor provenance and review metadata", () => {
  const badSource = report([]);
  badSource.source = { ...badSource.source, extractor: "other" };
  assert.throws(() => adaptNarrativeDescriptiveReferencesToEditorialFindings({
    auditId: "a", snapshot: current, sourceSnapshots: [], report: badSource
  }), /contrato de referencias descriptivas/u);
  const item = reference();
  item.candidates[0].reviewId = "";
  assert.throws(() => adapt([item]), /candidates/u);
});
test("returns deterministic immutable findings and never promotes identity", () => {
  const rows = [reference()];
  const before = structuredClone(rows);
  const first = adapt(rows), second = adapt(rows);
  assert.deepEqual(first, second);
  assert.deepEqual(rows, before);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.equal(first.findings[0].status, "candidate");
  assert.equal(first.findings[0].value.reviewState, "unreviewed");
});
