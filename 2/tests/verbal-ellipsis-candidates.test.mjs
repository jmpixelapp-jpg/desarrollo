import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverVerbalEllipsisCandidates,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

function snapshot(text, language = "es", overrides = {}) {
  return {
    projectId: "novel-a",
    documentId: "chapter-1",
    revision: 8,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

function entity(id, canonicalName, kind = "character", projectId = "novel-a", aliases = []) {
  return { projectId, id, kind, canonicalName, aliases };
}

function run(
  text,
  options = {},
  language = "es",
  entities = [entity("ana", "Ana"), entity("bruno", "Bruno")]
) {
  return discoverVerbalEllipsisCandidates({
    snapshot: snapshot(text, language),
    entities,
    ...options
  });
}

test("detects Spanish prepositional gapping without reconstructing the omitted verb", () => {
  const result = run("Ana fue al mercado y Bruno a la tienda.");
  const finding = result.findings[0];

  assert.equal(result.status, "complete");
  assert.equal(result.findings.length, 1);
  assert.equal(finding.status, "candidate");
  assert.equal(finding.kind, "verbal-ellipsis");
  assert.equal(finding.value.ellipsisType, "gapping");
  assert.equal(finding.value.pattern, "parallel-prepositional-complements");
  assert.equal(finding.value.sourceSubjectSurface, "Ana");
  assert.equal(finding.value.ellipticalSubjectSurface, "Bruno");
  assert.equal(finding.value.antecedentPredicateEvidence.excerpt, "fue");
  assert.equal(finding.value.sourcePrepositionEvidence.excerpt, "al");
  assert.equal(finding.value.parallelPrepositionEvidence.excerpt, "a");
  assert.equal(finding.value.coordinationEvidence.excerpt, "y");
  assert.equal(finding.value.sourceComplementEvidence.excerpt, "al mercado ");
  assert.equal(finding.value.ellipticalComplementEvidence.excerpt, "a la tienda");
  assert.equal(finding.value.possiblePredicateAntecedent, "fue");
  assert.equal(finding.value.omittedPredicateEvidence, null);
  assert.equal(finding.value.reconstructionStatus, "not-reconstructed");
  assert.equal(finding.value.reviewStatus, "candidate");
});

test("normalizes Portuguese prepositional contractions without changing evidence", () => {
  const result = run(
    "Ana foi ao mercado e Bruno à loja.",
    {},
    "pt"
  );
  const finding = result.findings[0];

  assert.equal(result.findings.length, 1);
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.sourcePrepositionEvidence.excerpt, "ao");
  assert.equal(finding.value.parallelPrepositionEvidence.excerpt, "à");
  assert.equal(finding.value.sourceComplementEvidence.excerpt, "ao mercado ");
  assert.equal(finding.value.ellipticalComplementEvidence.excerpt, "à loja");
});

test("normalizes Spanish del/de contractions and preserves their literal forms", () => {
  const result = run("Ana salió del cine y Bruno de la casa.");
  const finding = result.findings[0];

  assert.equal(result.findings.length, 1);
  assert.equal(finding.value.sourcePrepositionEvidence.excerpt, "del");
  assert.equal(finding.value.parallelPrepositionEvidence.excerpt, "de");
});

test("detects English gapping with matching prepositional markers", () => {
  const result = run(
    "Ana went to the market and Bruno to the store.",
    {},
    "en"
  );
  const finding = result.findings[0];

  assert.equal(result.findings.length, 1);
  assert.equal(finding.value.antecedentPredicateEvidence.excerpt, "went");
  assert.equal(finding.value.sourcePrepositionEvidence.excerpt, "to");
  assert.equal(finding.value.parallelPrepositionEvidence.excerpt, "to");
  assert.equal(finding.value.coordinationEvidence.excerpt, "and");
});

test("accepts aliases as subject anchors while preserving the matched surface", () => {
  const result = run(
    "Anita fue al mercado y Bruno a la tienda.",
    {},
    "es",
    [
      entity("ana", "Ana", "character", "novel-a", ["Anita"]),
      entity("bruno", "Bruno")
    ]
  );
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.sourceSubjectSurface, "Anita");
  assert.equal(result.findings[0].value.sourceSubjectCandidates[0].matchType, "alias");
});

test("keeps ambiguous homonymous source subjects ambiguous", () => {
  const result = run(
    "Ana fue al mercado y Bruno a la tienda.",
    {},
    "es",
    [
      entity("ana-a", "Ana"),
      entity("ana-b", "Ana"),
      entity("bruno", "Bruno")
    ]
  );
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].status, "ambiguous");
  assert.deepEqual(result.findings[0].value.sourceSubjectEntityIds, ["ana-a", "ana-b"]);
});

test("keeps ambiguous homonymous elliptical subjects ambiguous", () => {
  const result = run(
    "Ana fue al mercado y Bruno a la tienda.",
    {},
    "es",
    [
      entity("ana", "Ana"),
      entity("bruno-a", "Bruno"),
      entity("bruno-b", "Bruno")
    ]
  );
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].status, "ambiguous");
  assert.deepEqual(result.findings[0].value.ellipticalSubjectEntityIds, ["bruno-a", "bruno-b"]);
});

test("does not use a place entity as a personal subject", () => {
  const result = run(
    "Ana fue al mercado y Bruno a la tienda.",
    {},
    "es",
    [entity("ana", "Ana"), entity("market", "mercado", "place"), entity("bruno", "Bruno")]
  );
  assert.equal(result.findings.length, 1);
  assert.deepEqual(result.findings[0].value.sourceSubjectEntityIds, ["ana"]);
  assert.deepEqual(result.findings[0].value.ellipticalSubjectEntityIds, ["bruno"]);
});

test("does not detect when the first subject is not at the sentence opening", () => {
  assert.deepEqual(run("Ayer Ana fue al mercado y Bruno a la tienda.").findings, []);
});

test("does not detect when the second member has a different explicit verb", () => {
  assert.deepEqual(run("Ana fue al mercado y Bruno llegó a la tienda.").findings, []);
});

test("does not detect when the prepositions do not match", () => {
  assert.deepEqual(run("Ana fue a la tienda y Bruno desde la estación.").findings, []);
});

test("abstains when multiple source prepositions could support the same target marker", () => {
  assert.deepEqual(
    run("Ana fue a la ciudad a la estación y Bruno a la tienda.").findings,
    []
  );
});

test("does not detect when the second member has no prepositional complement", () => {
  assert.deepEqual(run("Ana fue al mercado y Bruno la tienda.").findings, []);
});

test("does not detect when the source complement has no lexical content", () => {
  assert.deepEqual(run("Ana fue a y Bruno a la tienda.").findings, []);
});

test("does not detect when the elliptical complement has no lexical content", () => {
  assert.deepEqual(run("Ana fue al mercado y Bruno a.").findings, []);
});

test("does not detect an unrecognised finite predicate", () => {
  assert.deepEqual(run("Ana zarpó al mercado y Bruno a la tienda.").findings, []);
});

test("abstains when a catalogued person appears inside the first complement", () => {
  const result = run(
    "Ana fue a casa de Bruno y Carla a la tienda.",
    {},
    "es",
    [entity("ana", "Ana"), entity("bruno", "Bruno"), entity("carla", "Carla")]
  );
  assert.deepEqual(result.findings, []);
});

test("abstains when a third catalogued person follows the elliptical member", () => {
  const result = run(
    "Ana fue al mercado y Bruno a la tienda y Carla al cine.",
    {},
    "es",
    [entity("ana", "Ana"), entity("bruno", "Bruno"), entity("carla", "Carla")]
  );
  assert.deepEqual(result.findings, []);
});

test("abstains when a second finite verb appears in the first member", () => {
  assert.deepEqual(
    run("Ana llegó y salió al mercado y Bruno a la tienda.").findings,
    []
  );
});

test("does not treat a second finite predicate after the complement as pure gapping", () => {
  assert.deepEqual(run("Ana fue al mercado y Bruno a la tienda llegó.").findings, []);
});

test("gapping candidates do not cross sentence or line boundaries", () => {
  assert.deepEqual(run("Ana fue al mercado. Bruno a la tienda.").findings, []);
  assert.deepEqual(run("Ana fue al mercado\ny Bruno a la tienda.").findings, []);
});

test("abstains for unknown language and reports the skipped analysis", () => {
  const result = run("Ana fue al mercado y Bruno a la tienda.", {}, "und");
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length > 0);
  assert.ok(result.omissions.length > 0);
});

test("gapping candidates preserve UTF-16 evidence offsets after a supplementary character", () => {
  const source = snapshot("📚. Ana fue al mercado y Bruno a la tienda.");
  const result = discoverVerbalEllipsisCandidates({
    snapshot: source,
    entities: [entity("ana", "Ana"), entity("bruno", "Bruno")]
  });
  const finding = result.findings[0];

  assert.equal(result.findings.length, 1);
  for (const evidence of finding.evidence) {
    assert.equal(source.text.slice(evidence.start, evidence.end), evidence.excerpt);
  }
  assert.equal(
    finding.value.coordinationEvidence.start,
    source.text.indexOf("y Bruno") 
  );
});

test("marks the result partial when a sentence exceeds its configured length", () => {
  const text = "Ana fue al mercado y Bruno a la tienda " + "x".repeat(100);
  const result = run(text, { maxSentenceLength: 80 });
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length > 0);
  assert.ok(result.omissions.length > 0);
});

test("marks the result partial when candidate budget is reached", () => {
  const text = "Ana fue al mercado y Bruno a la tienda. Ana fue al mercado y Bruno a la tienda.";
  const result = run(text, { maxCandidates: 1 });
  assert.equal(result.findings.length, 1);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length > 0);
  assert.ok(result.omissions.length > 0);
});

test("propagates partial status when catalogued mention discovery is truncated", () => {
  const result = run(
    "Ana fue al mercado y Bruno a la tienda.",
    { maxAnchorMentions: 1 }
  );
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length > 0);
  assert.ok(result.omissions.length > 0);
});

test("rejects invalid budgets", () => {
  assert.throws(() => run("Ana fue al mercado y Bruno a la tienda.", { maxCandidates: 0 }), /maxCandidates/u);
  assert.throws(() => run("Ana fue al mercado y Bruno a la tienda.", { maxAnchorMentions: 0 }), /maxAnchorMentions/u);
  assert.throws(() => run("Ana fue al mercado y Bruno a la tienda.", { maxSentenceLength: 79 }), /maxSentenceLength/u);
});

test("remains deterministic and does not mutate the snapshot or entity catalog", () => {
  const source = Object.freeze(snapshot("Ana fue al mercado y Bruno a la tienda."));
  const catalog = Object.freeze([
    Object.freeze(entity("ana", "Ana")),
    Object.freeze(entity("bruno", "Bruno"))
  ]);
  const before = JSON.stringify({ source, catalog });
  const first = discoverVerbalEllipsisCandidates({ snapshot: source, entities: catalog });
  const second = discoverVerbalEllipsisCandidates({ snapshot: source, entities: catalog });

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify({ source, catalog }), before);
});

test("rejects entities that belong to a different project", () => {
  assert.throws(() => run(
    "Ana fue al mercado y Bruno a la tienda.",
    {},
    "es",
    [
      entity("ana", "Ana", "character", "other-project"),
      entity("bruno", "Bruno")
    ]
  ), /otro proyecto/u);
});

test("adapter advertises and accepts the gapping operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("verbal-ellipsis-candidates.prepositional-gapping"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "verbal-ellipsis-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "verbal-ellipsis-candidates"
  }));
});


test("matches uppercase preposition forms using the project Unicode key view", () => {
  const result = run("Ana fue AL mercado y Bruno A la tienda.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.sourcePrepositionEvidence.excerpt, "AL");
  assert.equal(result.findings[0].value.parallelPrepositionEvidence.excerpt, "A");
});

test("preposition key matching uses the project Unicode view rather than runtime lowercase", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(
    new URL("../src/verbal-ellipsis-candidates.ts", import.meta.url),
    "utf8"
  );
  const start = source.indexOf("function collectPrepositions(");
  const end = source.indexOf("function findTrailingCoordinator(", start);
  assert.ok(start >= 0 && end > start);
  const section = source.slice(start, end);
  assert.equal(section.includes(".toLowerCase("), false);
  assert.ok(section.includes("normalizeProjectLookupKey"));
  assert.ok(source.includes('from "./project-unicode-view.js"'));
});
