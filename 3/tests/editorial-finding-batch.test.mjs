import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateEditorialFindingBatches,
  createEditorialFinding
} from "../dist/index.js";

const snapshot = {
  projectId: "batch-project",
  documentId: "chapter-1",
  revision: 7,
  language: "es",
  sourceFormat: "txt",
  text: "La viajera llegó. Él habló."
};
const finding = (id, excerpt, category = "ambiguity") => {
  const start = snapshot.text.indexOf(excerpt);
  return createEditorialFinding(snapshot, {
    id,
    status: "candidate",
    domain: "continuity",
    category,
    severity: "moderate",
    scope: "document",
    reviewState: "unreviewed",
    impact: "Requiere revisión editorial.",
    recommendation: "Revisar el contexto.",
    evidence: [{
      projectId: snapshot.projectId,
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      start,
      end: start + excerpt.length,
      excerpt
    }],
    explanation: "Hallazgo candidato para revisión humana.",
    limitations: ["No confirma identidad ni intención."],
    extractor: { name: "test-adapter", version: "1.0.0" }
  });
};
const source = (sourceId, rows, status = "complete", warnings = [], omissions = [], limitations = []) => ({
  sourceId,
  result: { status, findings: rows, warnings, omissions, limitations }
});

test("combines findings from independent adapters preserving source provenance", () => {
  const pronoun = finding("pronoun:1", "Él");
  const descriptive = finding("descriptive:1", "La viajera");
  const result = aggregateEditorialFindingBatches([
    source("pronoun-antecedents", [pronoun]),
    source("descriptive-references", [descriptive])
  ]);
  assert.equal(result.status, "complete");
  assert.deepEqual(result.findings.map(item => item.id), ["pronoun:1", "descriptive:1"]);
  assert.deepEqual(result.sources.map(item => [item.sourceId, item.findingCount]), [
    ["pronoun-antecedents", 1],
    ["descriptive-references", 1]
  ]);
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.findings));
  assert.ok(Object.isFrozen(result.findings[0]));
});

test("propagates partial status and namespaces warnings and omissions by source", () => {
  const result = aggregateEditorialFindingBatches([
    source("pronouns", [finding("pronoun:2", "Él")], "partial",
      ["Se alcanzó el límite pronominal."], ["Referencias posteriores no procesadas."]),
    source("descriptions", [], "complete")
  ]);
  assert.equal(result.status, "partial");
  assert.deepEqual(result.warnings, [{
    sourceId: "pronouns", message: "Se alcanzó el límite pronominal."
  }]);
  assert.deepEqual(result.omissions, [{
    sourceId: "pronouns", message: "Referencias posteriores no procesadas."
  }]);
  assert.equal(result.sources[0].status, "partial");
});

test("accepts serialized adapter results and creates an immutable independent copy", () => {
  const original = finding("serialized:1", "Él");
  const serialized = JSON.parse(JSON.stringify({
    status: "complete", findings: [original], warnings: [], omissions: []
  }));
  const result = aggregateEditorialFindingBatches([{
    sourceId: "serialized-adapter", result: serialized
  }]);
  serialized.findings[0].value.impact = "mutated after aggregation";
  assert.equal(result.findings[0].value.impact, "Requiere revisión editorial.");
  assert.ok(Object.isFrozen(result.findings[0].value));
});

test("rejects duplicate source identifiers", () => {
  assert.throws(() => aggregateEditorialFindingBatches([
    source("same", []), source("same", [])
  ]), /sourceId duplicado/u);
});

test("rejects duplicate finding identifiers across different adapters", () => {
  const shared = finding("collision:1", "Él");
  assert.throws(() => aggregateEditorialFindingBatches([
    source("adapter-a", [shared]), source("adapter-b", [shared])
  ]), /ID de hallazgo duplicado/u);
});

test("rejects malformed source reports and malformed editorial findings", () => {
  assert.throws(() => aggregateEditorialFindingBatches([
    { sourceId: "bad", result: { status: "unknown", findings: [], warnings: [], omissions: [] } }
  ]), /contrato de fuente/u);
  assert.throws(() => aggregateEditorialFindingBatches([
    source("bad-finding", [{ id: "x", status: "candidate" }])
  ]), /contrato editorial/u);
});

test("rejects serialized findings with values outside the controlled editorial taxonomy", () => {
  const valid = finding("taxonomy:1", "Él");
  for (const [field, value] of [
    ["domain", "narrative"],
    ["category", "invented-category"],
    ["severity", "urgent"],
    ["scope", "book"]
  ]) {
    const serialized = JSON.parse(JSON.stringify(valid));
    serialized.value[field] = value;
    assert.throws(() => aggregateEditorialFindingBatches([
      source("untrusted-taxonomy", [serialized])
    ]), /contrato editorial 1.1.0/u, field);
  }
});

test("returns a complete empty batch when no adapter emits findings", () => {
  const result = aggregateEditorialFindingBatches([
    source("pronouns", []), source("descriptions", [])
  ]);
  assert.equal(result.status, "complete");
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.sources.map(item => item.findingCount), [0, 0]);
});


test("rejects an oversized serialized editorial batch", () => {
  const oversized = {
    ...finding("oversized:1", "Él"),
    extensionPayload: "x".repeat(16_777_217)
  };
  assert.throws(() => aggregateEditorialFindingBatches([
    source("oversized", [oversized])
  ]), /16 MiB/u);
});


test("preserves source limitations independently from warnings and omissions", () => {
  const result = aggregateEditorialFindingBatches([
    source("adapter-a", [], "complete", ["Skipped malformed row."],
      ["No se procesó la fila malformada."], ["No se infiere causalidad."])
  ]);
  assert.deepEqual(result.sources[0].warnings, ["Skipped malformed row."]);
  assert.deepEqual(result.sources[0].omissions, ["No se procesó la fila malformada."]);
  assert.deepEqual(result.sources[0].limitations, ["No se infiere causalidad."]);
});

test("rejects malformed source limitations", () => {
  assert.throws(() => aggregateEditorialFindingBatches([{
    sourceId: "bad-limitations",
    result: {
      status: "complete", findings: [], warnings: [], omissions: [],
      limitations: ["", 42]
    }
  }]), /limitations/u);
});


test("preserves the source identifier for every flattened finding", () => {
  const result = aggregateEditorialFindingBatches([
    source("adapter-a", [finding("a:1", "Él"), finding("a:2", "La viajera")]),
    source("adapter-b", [finding("b:1", "Él")])
  ]);
  assert.deepEqual(result.findingSources, [
    { sourceId: "adapter-a", findingId: "a:1" },
    { sourceId: "adapter-a", findingId: "a:2" },
    { sourceId: "adapter-b", findingId: "b:1" }
  ]);
  assert.ok(Object.isFrozen(result.findingSources));
  assert.ok(Object.isFrozen(result.findingSources[0]));
});


test("versions the provenance mapping as editorial batch 1.1.0", () => {
  const result = aggregateEditorialFindingBatches([
    source("versioned", [finding("versioned:1", "Él")])
  ]);
  assert.equal(result.version, "1.1.0");
});
