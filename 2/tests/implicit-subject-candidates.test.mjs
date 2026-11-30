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

test("rejects invalid processing budgets", () => {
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
  assert.ok(adapter.getCapabilities().includes("implicit-subject-candidates.first-person-onset"));
  assert.ok(adapter.getCapabilities().includes("implicit-subject-candidates.coordinated-first-person"));
  assert.ok(adapter.getCapabilities().includes("implicit-subject-candidates.subordinate-first-person"));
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
  const result = run("Cheguei cedo e eu voltei tarde.");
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
