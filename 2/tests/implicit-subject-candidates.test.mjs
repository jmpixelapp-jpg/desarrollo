import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverImplicitSubjectCandidates,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

function snapshot(text, language = "es", overrides = {}) {
  return {
    projectId: "novel-a",
    documentId: "chapter-1",
    revision: 9,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

function run(text, options = {}, language = "es") {
  return discoverImplicitSubjectCandidates({
    snapshot: snapshot(text, language),
    ...options
  });
}

test("detects an enumerated Spanish first-person singular form", () => {
  const result = run("Llegué a casa al anochecer.");
  const finding = result.findings[0];

  assert.equal(result.status, "complete");
  assert.equal(result.findings.length, 1);
  assert.equal(finding.status, "candidate");
  assert.equal(finding.kind, "implicit-grammatical-subject");
  assert.equal(finding.value.grammaticalPerson, "first");
  assert.equal(finding.value.grammaticalNumber, "singular");
  assert.equal(finding.value.participantRole, "speaker");
  assert.deepEqual(finding.value.referentEntityIds, []);
  assert.equal(finding.value.referentResolution, "unresolved");
  assert.equal(finding.value.predicateEvidence.excerpt, "Llegué");
});

test("detects an enumerated Spanish first-person plural form", () => {
  const result = run("Llegamos antes del amanecer.");
  const finding = result.findings[0];

  assert.equal(result.findings.length, 1);
  assert.equal(finding.value.grammaticalNumber, "plural");
  assert.equal(finding.value.participantRole, "speaker-group");
});

test("detects an enumerated Portuguese first-person singular form", () => {
  const result = run("Cheguei cedo em casa.", {}, "pt");
  const finding = result.findings[0];

  assert.equal(result.findings.length, 1);
  assert.equal(finding.value.profile, "pt-first-person-onset-v1");
  assert.equal(finding.value.grammaticalNumber, "singular");
  assert.equal(finding.value.predicateEvidence.excerpt, "Cheguei");
});

test("detects an enumerated Portuguese first-person plural form", () => {
  const result = run("Chegamos antes do amanhecer.", {}, "pt");
  const finding = result.findings[0];

  assert.equal(result.findings.length, 1);
  assert.equal(finding.value.grammaticalNumber, "plural");
  assert.equal(finding.value.participantRole, "speaker-group");
});

test("normalizes precomposed accented verb forms for lookup", () => {
  const result = run("LLEGUÉ tarde.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.predicateEvidence.excerpt, "LLEGUÉ");
});

test("normalizes decomposed accents without changing the evidence excerpt or offsets", () => {
  const text = "Llegue\u0301 tarde.";
  const result = run(text);
  const evidence = result.findings[0].evidence[0];

  assert.equal(result.findings.length, 1);
  assert.equal(evidence.excerpt, "Llegue\u0301");
  assert.equal(evidence.end - evidence.start, "Llegue\u0301".length);
  assert.equal(text.slice(evidence.start, evidence.end), "Llegue\u0301");
});

test("accepts opening quotation marks and keeps the exact token offset", () => {
  const text = "«Llegué a casa», recordé.";
  const result = run(text);
  const evidence = result.findings[0].evidence[0];

  assert.equal(result.findings.length, 1);
  assert.equal(evidence.start, text.indexOf("Llegué"));
  assert.equal(evidence.excerpt, "Llegué");
});

test("preserves UTF-16 offsets after supplementary characters", () => {
  const text = "📚. Llegué a casa.";
  const result = run(text);
  const evidence = result.findings[0].evidence[0];

  assert.equal(result.findings.length, 1);
  assert.equal(evidence.start, text.indexOf("Llegué"));
  assert.equal(text.slice(evidence.start, evidence.end), evidence.excerpt);
});

test("does not treat an explicit first-person pronoun as an omitted subject", () => {
  assert.deepEqual(run("Yo llegué a casa.").findings, []);
});

test("does not treat a named explicit subject as an omitted subject", () => {
  assert.deepEqual(run("Ana llegó a casa.").findings, []);
});

test("does not scan a verb preceded by an adverb at sentence onset", () => {
  assert.deepEqual(run("Ayer llegué a casa.").findings, []);
});

test("only detects the first lexical word and ignores later first-person verbs", () => {
  const result = run("Hablé y después llegué a casa.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.predicateEvidence.excerpt, "Hablé");
});

test("detects first-person forms at the start of later sentences", () => {
  const result = run("Ana salió. Llegué después.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.predicateEvidence.excerpt, "Llegué");
});

test("does not match a listed verb form as a substring of a longer first word", () => {
  assert.deepEqual(run("LleguéXYZ a casa.").findings, []);
});

test("does not classify the Spanish imperative homograph di as first person", () => {
  assert.deepEqual(run("Di la verdad.").findings, []);
});

test("does not classify the Portuguese imperative homograph ri as first person", () => {
  assert.deepEqual(run("Ri agora!", {}, "pt").findings, []);
});

test("does not classify Roman numeral VI as a Spanish verb", () => {
  assert.deepEqual(run("VI. El capítulo siguiente.").findings, []);
});

test("does not classify Roman numeral VI as a Portuguese verb", () => {
  assert.deepEqual(run("VI. O capítulo seguinte.", {}, "pt").findings, []);
});

test("does not infer an entity or narrator identity from first-person morphology", () => {
  const result = run("Fui hasta el río.");
  const value = result.findings[0].value;

  assert.deepEqual(value.referentEntityIds, []);
  assert.equal(value.referentResolution, "unresolved");
  assert.equal(result.findings[0].status, "candidate");
});

test("abstains for English and reports the unsupported profile", () => {
  const result = run("I arrived home.", {}, "en");
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "partial");
  assert.equal(result.warnings.length, 1);
  assert.equal(result.omissions.length, 1);
});

test("abstains for an unknown language", () => {
  const result = run("Llegué a casa.", {}, "und");
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length > 0);
  assert.ok(result.omissions.length > 0);
});

test("marks a result partial when a sentence exceeds the configured length", () => {
  const result = run("Llegué " + "x".repeat(100), { maxSentenceLength: 80 });
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length > 0);
  assert.ok(result.omissions.length > 0);
});

test("marks a result partial when the candidate budget is reached", () => {
  const result = run("Llegué. Volví. Llegamos.", { maxCandidates: 1 });
  assert.equal(result.findings.length, 1);
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.length > 0);
  assert.ok(result.omissions.length > 0);
});

test("implicit subject extractor rejects invalid processing budgets", () => {
  assert.throws(() => run("Llegué.", { maxCandidates: 0 }), /maxCandidates/u);
  assert.throws(() => run("Llegué.", { maxSentenceLength: 79 }), /maxSentenceLength/u);
});

test("remains deterministic and does not mutate the snapshot", () => {
  const source = Object.freeze(snapshot("Llegué a casa."));
  const before = JSON.stringify(source);

  const first = discoverImplicitSubjectCandidates({ snapshot: source });
  const second = discoverImplicitSubjectCandidates({ snapshot: source });

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(source), before);
});

test("adapter announces and accepts the implicit-subject operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.equal(adapter.version, "0.12.28");
  assert.ok(adapter.getCapabilities().includes("narrative-extractor-registry.versioned-metadata"));
  assert.ok(adapter.getInputContracts().includes("canonical-epub-import.v1.0.0"));
  assert.ok(adapter.getCapabilities().includes("implicit-subject-candidates.first-person-onset"));
  assert.ok(adapter.getCapabilities().includes("implicit-subject-candidates.coordinated-first-person"));
  assert.ok(adapter.getCapabilities().includes("implicit-subject-candidates.subordinate-first-person"));
  assert.ok(adapter.getCapabilities().includes("implicit-subject-candidates.principal-subordinate-feature-relations"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "implicit-subject-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "implicit-subject-candidates"
  }));
});


test("detects Spanish first-person plural imperfect forms without resolving the group", () => {
  const result = run("Cantábamos al anochecer.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.grammaticalNumber, "plural");
  assert.equal(result.findings[0].value.participantRole, "speaker-group");
  assert.equal(result.findings[0].value.referentResolution, "unresolved");
  assert.equal(result.findings[0].value.predicateEvidence.excerpt, "Cantábamos");
});

test("detects Portuguese first-person plural imperfect forms without resolving the group", () => {
  const result = run("Cantávamos ao anoitecer.", {}, "pt");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.grammaticalNumber, "plural");
  assert.equal(result.findings[0].value.participantRole, "speaker-group");
  assert.equal(result.findings[0].value.referentResolution, "unresolved");
  assert.equal(result.findings[0].value.predicateEvidence.excerpt, "Cantávamos");
});

test("abstains on Spanish imperfect singular homographs shared with third person", () => {
  assert.deepEqual(run("Cantaba al anochecer.").findings, []);
  assert.deepEqual(run("Tenía miedo.").findings, []);
});

test("abstains on Portuguese imperfect singular homographs shared with third person", () => {
  assert.deepEqual(run("Cantava ao anoitecer.", {}, "pt").findings, []);
  assert.deepEqual(run("Tinha medo.", {}, "pt").findings, []);
});


test("detects a first-person verb immediately after a Spanish coordinator", () => {
  const result = run("Llegué a casa y volví al amanecer.");
  const coordinated = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-coordinator"
  );
  assert.ok(coordinated);
  assert.equal(coordinated.value.predicateEvidence.excerpt, "volví");
  assert.equal(coordinated.value.profile, "es-first-person-coordination-v1");
  assert.equal(coordinated.value.referentResolution, "unresolved");
});

test("detects a coordinated Portuguese first-person plural predicate", () => {
  const result = run("Cheguei cedo e voltamos juntos.", {}, "pt");
  const coordinated = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-coordinator"
  );
  assert.ok(coordinated);
  assert.equal(coordinated.value.predicateEvidence.excerpt, "voltamos");
  assert.equal(coordinated.value.grammaticalNumber, "plural");
  assert.equal(coordinated.value.profile, "pt-first-person-coordination-v1");
});

test("does not infer an omitted subject when an explicit pronoun follows the coordinator", () => {
  const result = run("Cheguei cedo e eu voltei tarde.", {}, "pt");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.subjectPosition, "unexpressed-at-sentence-onset");
});

test("does not classify the Portuguese imperfect singular homograph estava", () => {
  assert.deepEqual(run("Estava cansado.", {}, "pt").findings, []);
});

test("can detect a coordinated predicate even when the sentence begins with an adverb", () => {
  const result = run("Ayer llegué a casa y volví temprano.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.predicateEvidence.excerpt, "volví");
  assert.equal(result.findings[0].value.subjectPosition, "unexpressed-after-coordinator");
});


test("does not treat a sentence-initial coordinator as evidence of a prior omitted subject", () => {
  assert.deepEqual(run("Y volví al amanecer.").findings, []);
});


test("detects an omitted first-person subject in a sentence-initial Spanish subordinate clause", () => {
  const text = "Cuando llegué a casa, Ana ya dormía.";
  const result = run(text);
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.predicateEvidence.excerpt, "llegué");
  assert.equal(finding.value.clauseMarkerSurface, "Cuando");
  assert.equal(text.slice(finding.value.clauseMarkerEvidence.start, finding.value.clauseMarkerEvidence.end), "Cuando");
  assert.equal(finding.value.profile, "es-first-person-subordination-v1");
  assert.equal(finding.value.referentResolution, "unresolved");
});

test("detects a first-person subordinate predicate after a Spanish complementizer", () => {
  const result = run("Ana dijo que volví tarde.");
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.clauseMarkerSurface, "que");
  assert.equal(finding.value.predicateEvidence.excerpt, "volví");
  assert.equal(finding.value.subordinateBoundaryMethod, "sentence-end-fallback");
  assert.equal(finding.value.subordinateClauseEvidence.excerpt, "que volví tarde");
});

test("detects an omitted first-person subject in a Portuguese subordinate clause", () => {
  const text = "Quando cheguei, Ana já dormia.";
  const result = run(text, {}, "pt");
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.predicateEvidence.excerpt, "cheguei");
  assert.equal(finding.value.clauseMarkerSurface, "Quando");
  assert.equal(finding.value.profile, "pt-first-person-subordination-v1");
});

test("does not classify a subordinate verb preceded by an explicit pronoun", () => {
  const result = run("Quando eu cheguei, Ana já dormia.", {}, "pt");
  assert.deepEqual(result.findings, []);
});

test("does not classify a verb separated from the subordinator by an adverb", () => {
  const result = run("Cuando finalmente llegué, Ana dormía.");
  assert.deepEqual(result.findings, []);
});

test("preserves exact UTF-16 offsets for subordinate marker and predicate evidence", () => {
  const text = "📚. Cuando llegué, descansé.";
  const result = run(text);
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(text.slice(finding.value.clauseMarkerEvidence.start, finding.value.clauseMarkerEvidence.end), "Cuando");
  assert.equal(text.slice(finding.value.predicateEvidence.start, finding.value.predicateEvidence.end), "llegué");
});


test("matches a multiword Spanish subordinate marker as one evidence span", () => {
  const text = "Esperé hasta que llegué al refugio.";
  const result = run(text);
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.clauseMarkerSurface, "hasta que");
  assert.equal(text.slice(finding.value.clauseMarkerEvidence.start, finding.value.clauseMarkerEvidence.end), "hasta que");
  assert.equal(finding.value.predicateEvidence.excerpt, "llegué");
});

test("matches a multiword Portuguese subordinate marker as one evidence span", () => {
  const text = "Esperei depois que voltei para casa.";
  const result = run(text, {}, "pt");
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.clauseMarkerSurface, "depois que");
  assert.equal(text.slice(finding.value.clauseMarkerEvidence.start, finding.value.clauseMarkerEvidence.end), "depois que");
  assert.equal(finding.value.predicateEvidence.excerpt, "voltei");
});


test("classifies a temporal subordinate clause and exposes comma-bounded clause evidence", () => {
  const text = "Cuando llegué a casa, volví temprano.";
  const result = run(text);
  const subordinate = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(subordinate);
  assert.equal(subordinate.value.subordinateClauseFunction, "temporal");
  assert.equal(subordinate.value.subordinateClausePosition, "sentence-initial");
  assert.equal(subordinate.value.subordinateClauseEvidence.excerpt, "Cuando llegué a casa");
  assert.equal(subordinate.value.subordinateClauseBoundaryEvidence.excerpt, ",");
  assert.equal(subordinate.value.subordinateBoundaryMethod, "first-comma-heuristic");
  assert.equal(subordinate.value.principalClauseSegmentEvidence.excerpt, "volví temprano");
});

test("relates first-person principal and subordinate predicates only by grammatical number", () => {
  const result = run("Volví porque llegué.");
  assert.equal(result.clauseRelations.length, 1);
  const relation = result.clauseRelations[0];
  assert.equal(relation.kind, "implicit-subject-clause-relation");
  assert.equal(relation.value.grammaticalFeatureRelation, "compatible-first-person-number");
  assert.equal(relation.value.principalPredicateEvidence.excerpt, "Volví");
  assert.equal(relation.value.subordinatePredicateEvidence.excerpt, "llegué");
  assert.equal(relation.value.referentResolution, "unresolved");
  assert.equal(relation.status, "candidate");
});

test("reports a grammatical-number mismatch without claiming a change of character", () => {
  const result = run("Volví cuando llegamos.");
  assert.equal(result.clauseRelations.length, 1);
  assert.equal(result.clauseRelations[0].value.grammaticalFeatureRelation, "number-differs");
  assert.equal(result.clauseRelations[0].value.referentResolution, "unresolved");
  assert.match(result.clauseRelations[0].explanation, /no basta/u);
});

test("compares first-person predicates when the subordinate clause is sentence-initial", () => {
  const result = run("Cuando llegué, volví a casa.");
  assert.equal(result.clauseRelations.length, 1);
  assert.equal(result.clauseRelations[0].value.principalPredicateEvidence.excerpt, "volví");
  assert.equal(result.clauseRelations[0].value.subordinatePredicateEvidence.excerpt, "llegué");
});

test("does not create a first-person relation when the principal clause begins with a named subject", () => {
  const result = run("Cuando llegué, Ana ya dormía.");
  assert.deepEqual(result.clauseRelations, []);
});

test("classifies a causal subordinate marker without promoting it to a syntactic fact", () => {
  const result = run("Volví porque llegué.");
  const subordinate = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(subordinate);
  assert.equal(subordinate.value.subordinateClauseFunction, "causal");
  assert.equal(subordinate.status, "candidate");
});

test("preserves offsets for subordinate, boundary, and principal clause evidence", () => {
  const text = "📚. Cuando llegué a casa, volví temprano.";
  const result = run(text);
  const subordinate = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(subordinate);
  for (const evidence of subordinate.evidence) {
    assert.equal(text.slice(evidence.start, evidence.end), evidence.excerpt);
  }
  assert.equal(text.slice(
    subordinate.value.principalClauseSegmentEvidence.start,
    subordinate.value.principalClauseSegmentEvidence.end
  ), "volví temprano");
});

test("returns no clause relations for an unsupported language", () => {
  const result = run("I went home.", {}, "en");
  assert.deepEqual(result.clauseRelations, []);
});


test("classifies Portuguese quando as temporal and compares both first-person clauses", () => {
  const result = run("Quando cheguei, voltei cedo.", {}, "pt");
  const subordinate = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(subordinate);
  assert.equal(subordinate.value.subordinateClauseFunction, "temporal");
  assert.equal(result.clauseRelations.length, 1);
  assert.equal(result.clauseRelations[0].value.grammaticalFeatureRelation, "compatible-first-person-number");
});

test("keeps the function of the ambiguous complementizer que unresolved", () => {
  const result = run("Dije que volví tarde.");
  const subordinate = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(subordinate);
  assert.equal(subordinate.value.subordinateClauseFunction, "ambiguous");
});

test("does not infer a relation when the principal predicate was not safely detected", () => {
  const result = run("Ayer volví porque llegué.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.subjectPosition, "unexpressed-after-subordinator");
  assert.deepEqual(result.clauseRelations, []);
});

test("does not treat an explicit first-person pronoun inside the subordinate clause as omitted", () => {
  const result = run("Volví porque yo llegué.");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.subjectPosition, "unexpressed-at-sentence-onset");
  assert.deepEqual(result.clauseRelations, []);
});


test("keeps the marker offset distinct when the following verb begins with the same letters", () => {
  const text = "Dije que quedé en casa.";
  const result = run(text);
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.clauseMarkerEvidence.excerpt, "que");
  assert.equal(finding.value.clauseMarkerEvidence.start, text.indexOf("que"));
  assert.equal(finding.value.predicateEvidence.excerpt, "quedé");
  assert.equal(finding.value.predicateEvidence.start, text.indexOf("quedé"));
  assert.equal(text.slice(finding.value.clauseMarkerEvidence.start, finding.value.clauseMarkerEvidence.end), "que");
  assert.equal(text.slice(finding.value.predicateEvidence.start, finding.value.predicateEvidence.end), "quedé");
});

test("detects newly enumerated Spanish first-person forms quedé and quedamos", () => {
  const singular = run("Quedé en casa.");
  assert.equal(singular.findings.length, 1);
  assert.equal(singular.findings[0].value.predicateEvidence.excerpt, "Quedé");
  assert.equal(singular.findings[0].value.grammaticalNumber, "singular");

  const plural = run("Quedamos en casa.");
  assert.equal(plural.findings.length, 1);
  assert.equal(plural.findings[0].value.predicateEvidence.excerpt, "Quedamos");
  assert.equal(plural.findings[0].value.grammaticalNumber, "plural");
});


test("keeps clause relations deterministic and does not mutate the source snapshot", () => {
  const source = Object.freeze(snapshot("Volví porque llegué."));
  const before = JSON.stringify(source);
  const first = discoverImplicitSubjectCandidates({ snapshot: source });
  const second = discoverImplicitSubjectCandidates({ snapshot: source });

  assert.equal(first.clauseRelations.length, 1);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(source), before);
});


test("keeps si and se markers ambiguous because they can introduce indirect questions", () => {
  const spanish = run("No sé si llegué tarde.");
  const spanishSubordinate = spanish.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(spanishSubordinate);
  assert.equal(spanishSubordinate.value.subordinateClauseFunction, "ambiguous");

  const portuguese = run("Não sei se voltei tarde.", {}, "pt");
  const portugueseSubordinate = portuguese.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(portugueseSubordinate);
  assert.equal(portugueseSubordinate.value.subordinateClauseFunction, "ambiguous");
});


test("orders multiple principal-subordinate relations within one coordinated sentence", () => {
  const result = run("Volví porque llegué y regresé cuando pude.");
  assert.equal(result.clauseRelations.length, 2);
  assert.deepEqual(
    result.clauseRelations.map(item => item.value.principalPredicateEvidence.excerpt),
    ["Volví", "regresé"]
  );
  assert.deepEqual(
    result.clauseRelations.map(item => item.value.subordinatePredicateEvidence.excerpt),
    ["llegué", "pude"]
  );
});


test("does not carry a principal predicate candidate across sentence boundaries", () => {
  const result = run("Volví. Cuando llegué a casa, Ana dormía.");
  assert.equal(result.findings.length, 2);
  assert.deepEqual(result.clauseRelations, []);
});


test("recognizes NFD subordinate markers and preserves their original UTF-16 offsets", () => {
  const marker = "Después de que".normalize("NFD");
  const text = marker + " llegué, volví a casa.";
  const result = run(text);
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.clauseMarkerEvidence.excerpt, marker);
  assert.equal(finding.value.clauseMarkerEvidence.start, text.indexOf(marker));
  assert.equal(finding.value.predicateEvidence.excerpt, "llegué");
  assert.equal(finding.value.predicateEvidence.start, text.indexOf("llegué"));
  assert.equal(finding.value.subordinateClauseFunction, "temporal");
  assert.equal(text.slice(finding.value.clauseMarkerEvidence.start, finding.value.clauseMarkerEvidence.end), marker);
});


test("matches decomposed subordinate markers and verbs through the project Unicode view while preserving original offsets", () => {
  const marker = "Después de que".split("").map((character, index) =>
    character === "é" ? "e\u0301" : character
  ).join("");
  const predicate = "llegué".replace("é", "e\u0301");
  const principal = "volví".replace("í", "i\u0301");
  const text = marker + " " + predicate + ", " + principal + " a casa.";
  const result = run(text);
  const finding = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-subordinator"
  );
  assert.ok(finding);
  assert.equal(finding.value.clauseMarkerEvidence.excerpt, marker);
  assert.equal(finding.value.predicateEvidence.excerpt, predicate);
  assert.equal(
    text.slice(finding.value.clauseMarkerEvidence.start, finding.value.clauseMarkerEvidence.end),
    marker
  );
  assert.equal(
    text.slice(finding.value.predicateEvidence.start, finding.value.predicateEvidence.end),
    predicate
  );
  assert.equal(finding.value.subordinateClauseFunction, "temporal");
  assert.equal(result.clauseRelations.length, 1);
  assert.equal(result.clauseRelations[0].value.principalPredicateEvidence.excerpt, principal);
});

test("matches a decomposed coordinated verb and preserves its literal source span", () => {
  const token = "volví".replace("í", "i\u0301");
  const text = "Llegué a casa y " + token + " al amanecer.";
  const result = run(text);
  const coordinated = result.findings.find(item =>
    item.value.subjectPosition === "unexpressed-after-coordinator"
  );
  assert.ok(coordinated);
  assert.equal(coordinated.value.predicateEvidence.excerpt, token);
  assert.equal(text.slice(
    coordinated.value.predicateEvidence.start,
    coordinated.value.predicateEvidence.end
  ), token);
});

test("implicit subject extraction does not call runtime Unicode normalization or case conversion", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(
    new URL("../src/implicit-subject-candidates.ts", import.meta.url),
    "utf8"
  );
  assert.equal(source.includes(".normalize("), false);
  assert.equal(source.includes(".toLowerCase("), false);
  assert.equal(source.includes(".toLocaleLowerCase("), false);
  assert.ok(source.includes('from "./project-unicode-view.js"'));
});
