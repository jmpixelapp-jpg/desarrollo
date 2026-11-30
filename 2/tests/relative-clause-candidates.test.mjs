import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverRelativeClauseCandidates,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

function snapshot(text, language = "es", overrides = {}) {
  return {
    projectId: "book-1",
    documentId: "chapter-1",
    revision: 4,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

function entity(id, canonicalName, kind = "character", projectId = "book-1", aliases = []) {
  return { projectId, id, kind, canonicalName, aliases };
}

function run(source, entities = [entity("ana", "Ana")], options = {}) {
  return discoverRelativeClauseCandidates({
    snapshot: source,
    entities,
    ...options
  });
}

test("detects a Spanish comma-delimited relative clause as candidate evidence", () => {
  const source = snapshot("Ana, que conocía la ciudad, abrió la puerta.");
  const result = run(source);
  const finding = result.findings[0];

  assert.equal(result.status, "complete");
  assert.equal(finding.status, "candidate");
  assert.equal(finding.kind, "relative-clause");
  assert.equal(finding.value.clauseText, "que conocía la ciudad");
  assert.equal(finding.value.connector, "que");
  assert.equal(finding.value.anchorSurface, "Ana");
  assert.equal(finding.value.anchorEntityIds[0], "ana");
  assert.deepEqual(finding.evidence.map(item => item.excerpt), [
    "Ana", "que", "que conocía la ciudad"
  ]);
  assert.equal(finding.value.reviewStatus, "candidate");
  assert.equal(finding.value.anchorEvidence.excerpt, "Ana");
  assert.equal(finding.value.clauseEvidence.excerpt, "que conocía la ciudad");
});

test("accepts Spanish quien, cuyo and donde connectors when a finite verb is present", () => {
  const cases = [
    ["Ana, quien conocía la ciudad, volvió.", "quien"],
    ["Ana, cuyo hermano vivía allí, volvió.", "cuyo"],
    ["Ana, donde vivía el rey, volvió.", "donde"]
  ];
  for (const [text, connector] of cases) {
    const result = run(snapshot(text));
    assert.equal(result.findings.length, 1, text);
    assert.equal(result.findings[0].value.connector, connector);
  }
});

test("supports Portuguese relative connectors", () => {
  const source = snapshot("Ana, que conhecia a cidade, voltou.", "pt");
  const result = run(source);

  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.connector, "que");
  assert.equal(result.findings[0].value.clauseText, "que conhecia a cidade");
});

test("supports English relative connectors", () => {
  const source = snapshot("Ana, who knew the city, returned.", "en");
  const result = run(source);

  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.connector, "who");
  assert.equal(result.findings[0].value.clauseText, "who knew the city");
});

test("accepts em dash, en dash and parenthetical delimiters", () => {
  const cases = [
    "Ana —que conocía la ciudad— abrió la puerta.",
    "Ana –que conocía la ciudad– abrió la puerta.",
    "Ana (que conocía la ciudad) abrió la puerta."
  ];
  for (const text of cases) {
    const result = run(snapshot(text));
    assert.equal(result.findings.length, 1, text);
    assert.equal(result.findings[0].value.clauseText, "que conocía la ciudad");
  }
});

test("does not accept a relative connector without a finite verb", () => {
  const result = run(snapshot("Ana, que la heredera del reino, abrió la puerta."));
  assert.deepEqual(result.findings, []);
});

test("does not treat arbitrary apposition text as a relative clause", () => {
  const result = run(snapshot("Ana, la heredera del reino, abrió la puerta."));
  assert.deepEqual(result.findings, []);
});

test("requires a closing delimiter before sentence punctuation", () => {
  const noClosingComma = run(snapshot("Ana, que conocía la ciudad abrió la puerta."));
  const sentenceBoundary = run(snapshot("Ana, que conocía la ciudad. Después volvió."));
  assert.deepEqual(noClosingComma.findings, []);
  assert.deepEqual(sentenceBoundary.findings, []);
});

test("does not cross paragraph or line boundaries", () => {
  const newline = run(snapshot("Ana, que conocía la ciudad\n, abrió la puerta."));
  const paragraph = run(snapshot("Ana, que conocía la ciudad.\n\nDespués, Ana volvió."));
  assert.deepEqual(newline.findings, []);
  assert.deepEqual(paragraph.findings, []);
});

test("preserves absolute UTF-16 offsets after a supplementary character", () => {
  const prefix = "📚 ";
  const text = "Ana, que llegó desde el norte, sonrió.";
  const source = snapshot(prefix + text);
  const finding = run(source).findings[0];
  const offset = source.text.indexOf("Ana");

  assert.equal(finding.value.clauseEvidence.start, source.text.indexOf("que"));
  assert.equal(finding.value.anchorCandidates[0].entityId, "ana");
  assert.equal(finding.evidence[0].start, offset);
  for (const item of finding.evidence) {
    assert.equal(source.text.slice(item.start, item.end), item.excerpt);
  }
});

test("retains all homonymous anchor entities as ambiguity", () => {
  const source = snapshot("Ana, que conocía la ciudad, volvió.");
  const entities = [
    entity("ana-1", "Ana"),
    entity("ana-2", "Ana")
  ];
  const finding = run(source, entities).findings[0];

  assert.equal(finding.status, "ambiguous");
  assert.deepEqual(finding.value.anchorEntityIds, ["ana-1", "ana-2"]);
  assert.deepEqual(
    new Set(finding.value.anchorCandidates.map(candidate => candidate.entityId)),
    new Set(["ana-1", "ana-2"])
  );
});

test("recognizes canonical names and aliases without merging entities", () => {
  const source = snapshot("Anita, que conocía la ciudad, volvió.");
  const result = run(source, [entity("ana", "Ana", "character", "book-1", ["Anita"])]);

  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.anchorSurface, "Anita");
  assert.equal(result.findings[0].value.anchorCandidates[0].matchType, "alias");
});

test("ignores relative clauses whose anchor is not in the entity catalog", () => {
  const source = snapshot("Clara, que conocía la ciudad, volvió.");
  assert.deepEqual(run(source, [entity("ana", "Ana")]).findings, []);
});

test("respects the maximum clause length", () => {
  const source = snapshot("Ana, que llevaba una espada muy antigua y pesada, volvió.");
  assert.deepEqual(run(source, undefined, { maxClauseLength: 20 }).findings, []);
  assert.equal(run(source).findings.length, 1);
});

test("declares partial results when candidate budget truncates later clauses", () => {
  const source = snapshot(
    "Ana, que conocía la ciudad, volvió. Ana, que vivía allí, salió."
  );
  const result = run(source, undefined, { maxCandidates: 1 });

  assert.equal(result.status, "partial");
  assert.equal(result.findings.length, 1);
  assert.equal(result.warnings.length, 1);
  assert.equal(result.omissions.length, 1);
});

test("declares partial results when anchor mention discovery reaches its budget", () => {
  const source = snapshot(
    "Ana, que conocía la ciudad, volvió. Ana, que vivía allí, salió."
  );
  const result = run(source, undefined, { maxAnchorMentions: 1 });

  assert.equal(result.status, "partial");
  assert.equal(result.findings.length, 1);
  assert.ok(result.warnings.length >= 1);
  assert.ok(result.omissions.length >= 1);
});

test("rejects invalid candidate, anchor and clause budgets", () => {
  const source = snapshot("Ana, que conocía la ciudad, volvió.");
  assert.throws(() => run(source, undefined, { maxCandidates: 0 }), /maxCandidates/u);
  assert.throws(() => run(source, undefined, { maxClauseLength: 19 }), /maxClauseLength/u);
  assert.throws(() => run(source, undefined, { maxAnchorMentions: 0 }), /maxAnchorMentions/u);
  assert.throws(() => run(source, undefined, { maxClauseLength: 601 }), /maxClauseLength/u);
});

test("returns deterministic findings without modifying the snapshot or entity catalog", () => {
  const source = Object.freeze(snapshot("Ana, que conocía la ciudad, volvió."));
  const entities = Object.freeze([Object.freeze(entity("ana", "Ana"))]);
  const before = JSON.stringify({ source, entities });

  const first = run(source, entities);
  const second = run(source, entities);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify({ source, entities }), before);
});

test("rejects malformed project-scoped entity catalogs", () => {
  const source = snapshot("Ana, que conocía la ciudad, volvió.");
  assert.throws(() => run(source, [
    entity("ana", "Ana", "character", "other-book")
  ]), /otro proyecto/u);
  assert.throws(() => run(source, [
    entity("ana", "Ana"),
    entity("ana", "Anita")
  ]), /duplicadas|inválidas/u);
});

test("adapter advertises and validates the relative clause operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("relative-clause-candidates.explicit-incises"));
  assert.ok(adapter.getCapabilities().includes("relative-clause-candidates.parenthetical-and-restrictive"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "relative-1",
    projectId: "book-1",
    documentIds: ["chapter-1"],
    operation: "relative-clause-candidates"
  }));
});


test("recognizes multi-word Spanish prepositional relative connectors", () => {
  const result = run(snapshot("Ana, de la que todos hablaban, volvió."));
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.connector, "de la que");
  assert.equal(result.findings[0].value.clauseText, "de la que todos hablaban");
});

test("recognizes multi-word Portuguese relative connectors", () => {
  const result = run(snapshot("Ana, com quem viajei, voltou.", "pt"));
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.connector, "com quem");
});

test("recognizes multi-word English relative connectors", () => {
  const result = run(snapshot("Ana, to whom I spoke, smiled.", "en"));
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.connector, "to whom");
});

test("detects a conservative Spanish restrictive relative clause", () => {
  const result = run(snapshot("El hombre que vivía en Madrid volvió."), [entity("hombre", "hombre")]);
  const finding = result.findings[0];
  assert.equal(finding.value.clauseType, "restrictive");
  assert.equal(finding.value.openingDelimiter, null);
  assert.equal(finding.value.clauseText, "que vivía en Madrid");
  assert.equal(finding.status, "candidate");
});

test("detects a conservative Portuguese restrictive relative clause", () => {
  const result = run(snapshot("A mulher que conhecia a cidade voltou.", "pt"), [entity("mulher", "mulher")]);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.clauseType, "restrictive");
  assert.equal(result.findings[0].value.clauseText, "que conhecia a cidade");
});

test("detects a conservative English restrictive relative clause", () => {
  const result = run(snapshot("The man who lived in Paris returned.", "en"), [entity("man", "man")]);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.clauseType, "restrictive");
  assert.equal(result.findings[0].value.clauseText, "who lived in Paris");
});

test("does not split an English auxiliary and participle as separate predicates", () => {
  const result = run(snapshot("The man who has lived in Paris returned.", "en"), [entity("man", "man")]);
  assert.equal(result.findings[0].value.clauseText, "who has lived in Paris");
});

test("rejects restrictive candidates when coordination occurs before the main predicate", () => {
  const result = run(snapshot("The man who knew and loved Ana returned.", "en"), [entity("man", "man")]);
  assert.deepEqual(result.findings, []);
});

test("rejects restrictive candidates with a nested clause marker between predicates", () => {
  const result = run(snapshot("The man who knew that Ana was ill returned.", "en"), [entity("man", "man")]);
  assert.deepEqual(result.findings, []);
});

test("abstains for unknown language instead of combining unrelated language rules", () => {
  const result = run(snapshot("Ana, que conocía la ciudad, volvió.", "und"));
  assert.equal(result.status, "partial");
  assert.deepEqual(result.findings, []);
  assert.equal(result.processedAnchors, 0);
  assert.equal(result.warnings.length, 1);
  assert.equal(result.omissions.length, 1);
});

test("does not match a restrictive connector across a line boundary", () => {
  const result = run(snapshot("Ana\nwho knew the city returned.", "en"));
  assert.deepEqual(result.findings, []);
});
