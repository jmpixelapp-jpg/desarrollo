import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativeDescriptiveReferences } from "../dist/index.js";

const currentText = "Ana, la médica, llegó al pueblo.";
const sourceText = "Ana era la médica del hospital.";
const snapshot = {
  projectId: "project-a", documentId: "chapter-current", revision: 2,
  language: "es", sourceFormat: "txt", text: currentText
};
const sourceSnapshot = {
  projectId: "project-a", documentId: "chapter-profile", revision: 1,
  language: "es", sourceFormat: "txt", text: sourceText
};
const surface = "la médica";
const surfaceStart = currentText.indexOf(surface);
const profileStart = sourceText.indexOf(surface);
const ev = (documentId, revision, excerpt, start) => ({
  documentId, revision, start, end: start + excerpt.length, excerpt
});
const currentEvidence = ev(snapshot.documentId, snapshot.revision, surface, surfaceStart);
const profileEvidence = ev(sourceSnapshot.documentId, sourceSnapshot.revision, surface, profileStart);

function candidate(entityId = "ana", reviewId = "review-ana", overrides = {}) {
  return {
    entityId, entityKind: "character", approvedLabel: surface, formKind: "base",
    reviewId, reviewedAt: 1_700_000_000_000, profileEvidence,
    ...overrides
  };
}
function finding(candidates = [candidate()], overrides = {}) {
  const entityIds = [...new Set(candidates.map(item => item.entityId))].sort();
  return {
    id: "descriptive-reference:" + JSON.stringify([
      snapshot.projectId, snapshot.documentId, snapshot.revision,
      surfaceStart, surfaceStart + surface.length, entityIds
    ]),
    kind: "descriptive-reference",
    status: entityIds.length > 1 ? "ambiguous" : "candidate",
    value: {
      projectId: snapshot.projectId, surface, normalizedLabel: "la médica",
      entityIds, candidates, reviewStatus: "candidate"
    },
    evidence: [currentEvidence],
    explanation: "Coincidencia con perfil descriptivo aprobado.",
    limitations: ["La asociación requiere revisión."],
    extractor: {
      name: "narrative-intelligence/reviewed-descriptive-references",
      version: "0.2.0"
    },
    ...overrides
  };
}
function discovery(findings, overrides = {}) {
  return {
    findings, status: "complete", warnings: [], omissions: [],
    processedProfileLabels: 1, ...overrides
  };
}
function adapt(result, sources = [sourceSnapshot]) {
  return adaptNarrativeDescriptiveReferences({ snapshot, sourceSnapshots: sources, discovery: result });
}

test("adapts a reviewed descriptive label while leaving the current reference as candidate", () => {
  const result = adapt(discovery([finding()]));
  assert.equal(result.references.length, 1);
  assert.equal(result.references[0].status, "candidate");
  assert.equal(result.references[0].reviewStatus, "candidate");
  assert.equal(result.references[0].entityIds[0], "ana");
  assert.equal(result.references[0].candidates[0].profileEvidence.documentId, "chapter-profile");
});

test("preserves shared descriptive labels as ambiguous without choosing a character", () => {
  const result = adapt(discovery([finding([
    candidate("ana", "review-ana"),
    candidate("maria", "review-maria")
  ])]));
  assert.equal(result.source.ambiguousReferences, 1);
  assert.deepEqual(result.references[0].entityIds, ["ana", "maria"]);
  assert.equal(result.references[0].status, "ambiguous");
});

test("preserves partial producer status, warnings, and omissions", () => {
  const result = adapt(discovery([finding()], {
    status: "partial", warnings: ["Límite alcanzado."], omissions: ["Coincidencias posteriores omitidas."]
  }));
  assert.equal(result.status, "partial");
  assert.deepEqual(result.source.warnings, ["Límite alcanzado."]);
  assert.deepEqual(result.source.omissions, ["Coincidencias posteriores omitidas."]);
});

test("rejects a current reference from another document or revision", () => {
  const wrongDocument = finding();
  wrongDocument.evidence[0] = { ...currentEvidence, documentId: "other" };
  assert.throws(() => adapt(discovery([wrongDocument])), /instantánea de origen exacta/u);
  const wrongRevision = finding();
  wrongRevision.evidence[0] = { ...currentEvidence, revision: 1 };
  assert.throws(() => adapt(discovery([wrongRevision])), /instantánea de origen exacta/u);
});

test("rejects current evidence whose excerpt does not match the exact snapshot", () => {
  const item = finding();
  item.evidence[0] = { ...currentEvidence, excerpt: "la doctora" };
  assert.throws(() => adapt(discovery([item])), /instantánea de origen exacta/u);
});

test("requires the historical snapshot to validate approved profile provenance", () => {
  assert.throws(() => adapt(discovery([finding()]), []), /instantánea de origen exacta/u);
});

test("rejects historical evidence from another project", () => {
  const item = finding();
  item.value.candidates[0].profileEvidence = {
    ...profileEvidence, documentId: "other", revision: 9
  };
  assert.throws(() => adapt(discovery([item])), /instantánea de origen exacta/u);
});

test("rejects approved labels that differ from their historical evidence", () => {
  const item = finding();
  item.value.candidates[0].approvedLabel = "la doctora";
  assert.throws(() => adapt(discovery([item])), /approvedLabel no coincide/u);
});

test("rejects non-character candidates and invalid review metadata", () => {
  const wrongKind = finding();
  wrongKind.value.candidates[0].entityKind = "place";
  assert.throws(() => adapt(discovery([wrongKind])), /personaje aprobada/u);
  const wrongDate = finding();
  wrongDate.value.candidates[0].reviewedAt = -1;
  assert.throws(() => adapt(discovery([wrongDate])), /personaje aprobada/u);
});

test("rejects candidate identity lists that do not match the candidates", () => {
  const item = finding();
  item.value.entityIds = ["bruno"];
  assert.throws(() => adapt(discovery([item])), /entityIds no coincide/u);
});

test("rejects status mismatches between ambiguity and candidate identities", () => {
  const item = finding();
  item.status = "ambiguous";
  assert.throws(() => adapt(discovery([item])), /estado candidate\/ambiguous/u);
});

test("validates inflectional variant provenance and dimensions", () => {
  const item = finding([candidate("ana", "review-variant", {
    formKind: "inflectional-variant",
    variantOfReviewId: "review-base",
    variationDimensions: ["gender"]
  })]);
  const result = adapt(discovery([item]));
  assert.deepEqual(result.references[0].candidates[0].variationDimensions, ["gender"]);
  const invalid = finding([candidate("ana", "review-variant", {
    formKind: "inflectional-variant", variantOfReviewId: "review-base",
    variationDimensions: []
  })]);
  assert.throws(() => adapt(discovery([invalid])), /dimensiones morfológicas/u);
});

test("preserves review IDs scoped independently to different character profiles", () => {
  const item = finding([
    candidate("ana", "profile-local-review"),
    candidate("maria", "profile-local-review")
  ]);
  const result = adapt(discovery([item]));
  assert.deepEqual(result.references[0].entityIds, ["ana", "maria"]);
  assert.equal(result.references[0].candidates[0].reviewId, result.references[0].candidates[1].reviewId);
});

test("rejects inconsistent normalized labels and missing source provenance", () => {
  const normalized = finding();
  normalized.value.normalizedLabel = "la doctora";
  assert.throws(() => adapt(discovery([normalized])), /normalizedLabel/u);
  const provenance = finding();
  provenance.extractor.name = "another-extractor";
  assert.throws(() => adapt(discovery([provenance])), /contrato de referencias descriptivas/u);
});

test("rejects malformed producer counts, unsupported status, and excessive findings", () => {
  assert.throws(() => adapt(discovery([finding()], { processedProfileLabels: -1 })), /processedProfileLabels/u);
  assert.throws(() => adapt(discovery([], { status: "unknown" })), /status/u);
  assert.throws(() => adapt(discovery(new Array(5_001))), /5.000/u);
});

test("preserves deterministic immutable output and does not mutate upstream data", () => {
  const input = discovery([finding()]);
  const before = structuredClone(input);
  assert.deepEqual(adapt(input), adapt(input));
  assert.deepEqual(input, before);
});
