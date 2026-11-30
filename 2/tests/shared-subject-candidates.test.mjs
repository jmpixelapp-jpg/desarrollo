import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverSharedSubjectCandidates,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

function snapshot(text, language = "es", overrides = {}) {
  return {
    projectId: "novel-a",
    documentId: "chapter-1",
    revision: 7,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

function entity(id, canonicalName, kind = "character", projectId = "novel-a", aliases = []) {
  return { projectId, id, kind, canonicalName, aliases };
}

function run(text, options = {}, language = "es", entities = [entity("ana", "Ana")]) {
  return discoverSharedSubjectCandidates({
    snapshot: snapshot(text, language),
    entities,
    ...options
  });
}

test("detects a Spanish shared-subject candidate across two coordinated predicates", () => {
  const result = run("Ana llegó y sonrió.");
  const finding = result.findings[0];

  assert.equal(result.status, "complete");
  assert.equal(result.findings.length, 1);
  assert.equal(finding.status, "candidate");
  assert.equal(finding.kind, "shared-subject");
  assert.equal(finding.value.subjectSurface, "Ana");
  assert.deepEqual(finding.value.subjectEntityIds, ["ana"]);
  assert.deepEqual(finding.value.predicateEvidence.map(item => item.excerpt), ["llegó", "sonrió"]);
  assert.deepEqual(finding.value.coordinationEvidence.map(item => item.excerpt), ["y"]);
  assert.equal(finding.value.subjectOfFirstPredicate, "explicit-anchor");
  assert.equal(finding.value.subjectOfFollowingPredicates, "omitted-at-predicate-onset");
  assert.equal(finding.value.reviewStatus, "candidate");
});

test("recognizes Portuguese coordinated predicates", () => {
  const result = run("Ana chegou e sorriu.", {}, "pt");
  assert.equal(result.findings.length, 1);
  assert.deepEqual(result.findings[0].value.predicateEvidence.map(item => item.excerpt), ["chegou", "sorriu"]);
  assert.equal(result.findings[0].value.coordinationEvidence[0].excerpt, "e");
});

test("recognizes English coordinated predicates", () => {
  const result = run("Ana arrived and smiled.", {}, "en");
  assert.equal(result.findings.length, 1);
  assert.deepEqual(result.findings[0].value.predicateEvidence.map(item => item.excerpt), ["arrived", "smiled"]);
  assert.equal(result.findings[0].value.coordinationEvidence[0].excerpt, "and");
});

test("allows an object before the coordinator but requires the second predicate immediately after it", () => {
  const result = run("Ana abrió la puerta y cerró la ventana.");
  assert.equal(result.findings.length, 1);
  assert.deepEqual(result.findings[0].value.predicateEvidence.map(item => item.excerpt), ["abrió", "cerró"]);
});

test("recognizes a chain with more than two directly coordinated predicates", () => {
  const result = run("Ana llegó y habló y salió.");
  assert.equal(result.findings.length, 1);
  assert.deepEqual(result.findings[0].value.predicateEvidence.map(item => item.excerpt), ["llegó", "habló", "salió"]);
  assert.deepEqual(result.findings[0].value.coordinationEvidence.map(item => item.excerpt), ["y", "y"]);
});

test("uses an alias as an anchor without replacing the canonical identity", () => {
  const result = run(
    "Anita llegó y sonrió.",
    {},
    "es",
    [entity("ana", "Ana", "character", "novel-a", ["Anita"])]
  );
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.subjectSurface, "Anita");
  assert.equal(result.findings[0].value.subjectCandidates[0].matchType, "alias");
});

test("keeps homonymous subject anchors ambiguous", () => {
  const result = run(
    "Ana llegó y sonrió.",
    {},
    "es",
    [entity("ana-a", "Ana"), entity("ana-b", "Ana")]
  );
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].status, "ambiguous");
  assert.deepEqual(result.findings[0].value.subjectEntityIds, ["ana-a", "ana-b"]);
});

test("does not treat a non-person entity as a shared subject candidate", () => {
  const result = run(
    "La ciudad abrió y cerró sus puertas.",
    {},
    "es",
    [entity("city", "ciudad", "place")]
  );
  assert.deepEqual(result.findings, []);
});

test("rejects a second explicit person subject after the coordinator", () => {
  const result = run(
    "Ana llegó y Bruno sonrió.",
    {},
    "es",
    [entity("ana", "Ana"), entity("bruno", "Bruno")]
  );
  assert.deepEqual(result.findings, []);
});

test("rejects an overt pronoun or noun phrase after the coordinator", () => {
  assert.deepEqual(run("Ana llegó y ella sonrió.").findings, []);
  assert.deepEqual(run("Ana llegó y la niña sonrió.").findings, []);
});

test("requires the person anchor to be the first lexical element of the sentence", () => {
  assert.deepEqual(run("Después Ana llegó y sonrió.").findings, []);
});

test("does not cross sentence or line boundaries", () => {
  assert.deepEqual(run("Ana llegó. Y sonrió.").findings, []);
  assert.deepEqual(run("Ana llegó\ny sonrió.").findings, []);
});

test("does not propose sharing when there is no recognised coordinator", () => {
  assert.deepEqual(run("Ana llegó, después sonrió.").findings, []);
  assert.deepEqual(run("Ana llegó porque sonrió.").findings, []);
});

test("abstains for an unknown language and reports the skipped operation", () => {
  const result = run("Ana llegó y sonrió.", {}, "und");
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "partial");
  assert.equal(result.warnings.length, 1);
  assert.equal(result.omissions.length, 1);
});

test("preserves UTF-16 evidence offsets after a supplementary character", () => {
  const source = snapshot("📚. Ana llegó y sonrió.");
  const result = discoverSharedSubjectCandidates({
    snapshot: source,
    entities: [entity("ana", "Ana")]
  });
  const finding = result.findings[0];

  assert.equal(finding.value.subjectEvidence.start, source.text.indexOf("Ana"));
  assert.deepEqual(finding.evidence.map(item => item.excerpt), ["Ana", "llegó", "y", "sonrió"]);
  for (const evidence of finding.evidence) {
    assert.equal(source.text.slice(evidence.start, evidence.end), evidence.excerpt);
  }
});

test("declares partial results when a sentence exceeds the configured size", () => {
  const text = "Ana llegó y sonrió " + "x".repeat(100);
  const result = run(text, { maxSentenceLength: 80 });
  assert.equal(result.findings.length, 0);
  assert.equal(result.status, "partial");
  assert.equal(result.warnings.length, 1);
  assert.equal(result.omissions.length, 1);
});

test("declares partial results when candidate budget is reached", () => {
  const text = "Ana llegó y sonrió. Ana llegó y habló.";
  const result = run(text, { maxCandidates: 1 });
  assert.equal(result.findings.length, 1);
  assert.equal(result.status, "partial");
  assert.equal(result.warnings.length, 1);
  assert.equal(result.omissions.length, 1);
});

test("rejects invalid processing budgets", () => {
  assert.throws(() => run("Ana llegó y sonrió.", { maxCandidates: 0 }), /maxCandidates/u);
  assert.throws(() => run("Ana llegó y sonrió.", { maxAnchorMentions: 0 }), /maxAnchorMentions/u);
  assert.throws(() => run("Ana llegó y sonrió.", { maxSentenceLength: 79 }), /maxSentenceLength/u);
});

test("does not mutate the snapshot or the entity catalog and remains deterministic", () => {
  const source = Object.freeze(snapshot("Ana llegó y sonrió."));
  const catalog = Object.freeze([Object.freeze(entity("ana", "Ana"))]);
  const before = JSON.stringify({ source, catalog });

  const first = discoverSharedSubjectCandidates({ snapshot: source, entities: catalog });
  const second = discoverSharedSubjectCandidates({ snapshot: source, entities: catalog });

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify({ source, catalog }), before);
});

test("rejects entities from another project", () => {
  assert.throws(() => run(
    "Ana llegó y sonrió.",
    {},
    "es",
    [entity("ana", "Ana", "character", "other-project")]
  ), /otro proyecto/u);
});

test("adapter advertises and validates the shared-subject operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("shared-subject-candidates.coordinated-predicates"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "shared-subject-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "shared-subject-candidates"
  }));
});


test("propagates a partial result when catalogued-anchor discovery is truncated", () => {
  const result = run("Ana llegó y sonrió. Ana llegó y habló.", { maxAnchorMentions: 1 });
  assert.equal(result.findings.length, 1);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length >= 1);
  assert.ok(result.omissions.length >= 1);
});
