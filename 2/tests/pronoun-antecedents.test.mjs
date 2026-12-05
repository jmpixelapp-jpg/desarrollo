import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverPronounAntecedentCandidates,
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

function entity(id, canonicalName, kind = "character", projectId = "book-1") {
  return { projectId, id, kind, canonicalName, aliases: [] };
}

function reference(source, pronoun, role = "speaker", overrides = {}) {
  const start = source.text.lastIndexOf(pronoun);
  assert.notEqual(start, -1, "pronoun must occur in the fixture text");
  return {
    role,
    pronoun,
    resolutionStatus: "unresolved",
    evidence: {
      documentId: source.documentId,
      revision: source.revision,
      start,
      end: start + pronoun.length,
      excerpt: pronoun,
      ...overrides
    }
  };
}

function run(source, entities, pronouns, options = {}) {
  return discoverPronounAntecedentCandidates({
    snapshot: source,
    entities,
    references: pronouns,
    ...options
  });
}

test("returns a single explicit preceding character as candidate, never confirmed", () => {
  const source = snapshot("Ana abrió la puerta. Él entró en silencio.");
  const result = run(source, [entity("ana", "Ana")], [reference(source, "Él")]);
  const finding = result.findings[0];

  assert.equal(result.status, "complete");
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.candidateStatus, "single-candidate");
  assert.equal(finding.value.candidates[0].entityId, "ana");
  assert.equal(finding.value.resolutionStatus, "not-confirmed");
  assert.equal(finding.value.candidates[0].grammaticalCompatibility, "not-assessed");
  assert.deepEqual(finding.evidence.map(item => item.excerpt), ["Ana", "Él"]);
});

test("retains several preceding characters as ambiguity", () => {
  const source = snapshot("Ana habló con Bruno. Él salió después.");
  const result = run(source, [
    entity("ana", "Ana"),
    entity("bruno", "Bruno")
  ], [reference(source, "Él")]);
  const finding = result.findings[0];

  assert.equal(finding.status, "ambiguous");
  assert.equal(finding.value.candidateStatus, "ambiguous");
  assert.deepEqual(finding.value.candidates.map(item => item.entityId), ["bruno", "ana"]);
  assert.equal(finding.value.resolutionStatus, "not-confirmed");
});

test("does not search beyond a blank-line paragraph boundary", () => {
  const source = snapshot("Ana llegó a casa.\n\nÉl se sentó.");
  const result = run(source, [entity("ana", "Ana")], [reference(source, "Él")]);

  assert.equal(result.findings[0].status, "insufficient-evidence");
  assert.equal(result.findings[0].value.candidateStatus, "unresolved");
  assert.deepEqual(result.findings[0].value.candidates, []);
});

test("handles CRLF paragraph separators", () => {
  const source = snapshot("Ana llegó.\r\n \r\nÉl se sentó.");
  const result = run(source, [entity("ana", "Ana")], [reference(source, "Él")]);

  assert.equal(result.findings[0].value.candidateStatus, "unresolved");
});

test("ignores places, objects and other non-character entities", () => {
  const source = snapshot("Castillo estaba vacío. Ella volvió.");
  const result = run(source, [
    entity("castle", "Castillo", "place"),
    entity("door", "Puerta", "object")
  ], [reference(source, "Ella")]);

  assert.equal(result.findings[0].status, "insufficient-evidence");
});

test("preserves absolute UTF-16 evidence after a supplementary character", () => {
  const source = snapshot("😀 Ana esperó. Ella regresó.");
  const result = run(source, [entity("ana", "Ana")], [reference(source, "Ella")]);
  const finding = result.findings[0];
  const mention = finding.value.candidates[0].mentionEvidence;
  const pronoun = finding.value.pronounEvidence;

  assert.equal(mention.start, source.text.indexOf("Ana"));
  assert.equal(pronoun.start, source.text.indexOf("Ella"));
  assert.equal(source.text.slice(mention.start, mention.end), "Ana");
  assert.equal(source.text.slice(pronoun.start, pronoun.end), "Ella");
  assert.equal(finding.value.candidates[0].distanceInUtf16, pronoun.start - mention.end);
});

test("rejects a pronoun whose evidence excerpt does not match", () => {
  const source = snapshot("Ana habló. Él respondió.");
  const item = reference(source, "Él");
  assert.throws(() => run(source, [entity("ana", "Ana")], [{
    ...item,
    evidence: { ...item.evidence, excerpt: "Ah" }
  }]), /no coincide literalmente|no coincide/u);
});

test("rejects evidence from another document, revision or stale snapshot", () => {
  const source = snapshot("Ana habló. Él respondió.");
  const item = reference(source, "Él");

  assert.throws(() => run(source, [entity("ana", "Ana")], [{
    ...item, evidence: { ...item.evidence, documentId: "other-chapter" }
  }]), /otra revisión|otra revisión|pertenece/u);

  assert.throws(() => run(source, [entity("ana", "Ana")], [{
    ...item, evidence: { ...item.evidence, revision: 3 }
  }]), /otra revisión/u);

  assert.throws(() => run(source, [entity("ana", "Ana")], [{
    ...item, evidence: { ...item.evidence, status: "stale" }
  }]), /obsoleta/u);
});

test("rejects pronouns that do not belong to the snapshot language", () => {
  const source = snapshot("Ana habló. She respondió.", "es");
  assert.throws(() => run(source, [entity("ana", "Ana")], [
    reference(source, "She")
  ]), /idioma|pronombre/u);
});

test("accepts supported Portuguese and English pronouns in their language", () => {
  const pt = snapshot("Ana chegou. Ela respondeu.", "pt");
  const en = snapshot("Ana arrived. She answered.", "en");

  assert.equal(run(pt, [entity("ana", "Ana")], [reference(pt, "Ela")]).findings[0].value.pronoun, "Ela");
  assert.equal(run(en, [entity("ana", "Ana")], [reference(en, "She")]).findings[0].value.pronoun, "She");
});

test("allows the union of supported pronouns for undetermined language", () => {
  const source = snapshot("Ana spoke. She answered.", "und");
  const result = run(source, [entity("ana", "Ana")], [reference(source, "She")]);

  assert.equal(result.findings[0].value.candidateStatus, "single-candidate");
});

test("rejects duplicate references at the same text location", () => {
  const source = snapshot("Ana habló. Él respondió.");
  const item = reference(source, "Él");
  assert.throws(() => run(source, [entity("ana", "Ana")], [item, item]), /duplicada/u);
});

test("respects the maximum lookback without using older names", () => {
  const source = snapshot("Ana estuvo esperando durante un largo tiempo. Él respondió.");
  const result = run(source, [entity("ana", "Ana")], [reference(source, "Él")], {
    maxLookback: 5
  });

  assert.equal(result.findings[0].value.candidateStatus, "unresolved");
});

test("keeps only the closest preceding mention for each entity", () => {
  const source = snapshot("Ana llegó. Ana abrió la puerta. Ella entró.");
  const result = run(source, [entity("ana", "Ana")], [reference(source, "Ella")]);
  const candidate = result.findings[0].value.candidates[0];

  assert.equal(result.findings[0].value.candidates.length, 1);
  assert.equal(candidate.mentionEvidence.start, source.text.lastIndexOf("Ana"));
  assert.equal(candidate.distanceInUtf16, source.text.indexOf("Ella") - source.text.lastIndexOf("Ana") - 3);
});

test("keeps repeated pronouns as independent assessments", () => {
  const source = snapshot("Ana habló. Él respondió. Él volvió a hablar.");
  const firstStart = source.text.indexOf("Él");
  const first = {
    documentId: source.documentId,
    revision: source.revision,
    start: firstStart,
    end: firstStart + 2,
    excerpt: "Él"
  };
  const secondStart = source.text.lastIndexOf("Él");
  const second = {
    role: "addressee",
    pronoun: "Él",
    resolutionStatus: "unresolved",
    evidence: {
      documentId: source.documentId,
      revision: source.revision,
      start: secondStart,
      end: secondStart + 2,
      excerpt: "Él"
    }
  };
  const result = run(source, [entity("ana", "Ana")], [
    { role: "speaker", pronoun: "Él", resolutionStatus: "unresolved", evidence: first },
    second
  ]);

  assert.equal(result.findings.length, 2);
  assert.notEqual(result.findings[0].id, result.findings[1].id);
});

test("reports an exact omission count when maxAssessments is reached", () => {
  const source = snapshot("Ana habló. Él respondió. Ella preguntó.");
  const refs = ["Él", "Ella"].map(pronoun => reference(source, pronoun));
  const result = run(source, [entity("ana", "Ana")], refs, { maxAssessments: 1 });

  assert.equal(result.status, "partial");
  assert.equal(result.findings.length, 1);
  assert.equal(result.processedReferences, 1);
  assert.deepEqual(result.omissions, ["1 referencias pronominales omitidas por maxAssessments."]);
});

test("rejects lookback and assessment budgets outside bounds", () => {
  const source = snapshot("Ana habló. Él respondió.");
  const refs = [reference(source, "Él")];

  assert.throws(() => run(source, [entity("ana", "Ana")], refs, { maxLookback: 0 }), /maxLookback/u);
  assert.throws(() => run(source, [entity("ana", "Ana")], refs, { maxAssessments: 0 }), /maxAssessments/u);
});

test("produces deterministic output without mutating input data", () => {
  const source = Object.freeze(snapshot("Ana habló. Él respondió."));
  const entities = Object.freeze([Object.freeze(entity("ana", "Ana"))]);
  const refs = Object.freeze([Object.freeze(reference(source, "Él"))]);
  const input = { snapshot: source, entities, references: refs };
  const before = JSON.stringify(input);

  const first = discoverPronounAntecedentCandidates(input);
  const second = discoverPronounAntecedentCandidates(input);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), before);
});

test("returns no assessments when no upstream pronoun references were supplied", () => {
  const source = snapshot("Ana habló. Él respondió.");
  const result = run(source, [entity("ana", "Ana")], []);

  assert.equal(result.status, "complete");
  assert.deepEqual(result.findings, []);
  assert.equal(result.processedReferences, 0);
});

test("validates entity catalog size and input object", () => {
  const source = snapshot("Ana habló. Él respondió.");
  assert.throws(() => discoverPronounAntecedentCandidates(null), /Entrada inválida/u);
  assert.throws(() => run(source, [entity("ana", "Ana")], [{
    role: "unknown",
    pronoun: "Él",
    resolutionStatus: "unresolved",
    evidence: reference(source, "Él").evidence
  }]), /rol|pronombre/u);
});

test("the adapter announces and validates the pronoun antecedent operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("pronoun-antecedent-candidates.explicit-references"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "pronoun-1",
    projectId: "book-1",
    documentIds: ["chapter-1"],
    operation: "pronoun-antecedent-candidates"
  }));
});


test("uses the project-owned Unicode view for composed and decomposed Spanish pronoun forms", () => {
  const composed = snapshot("Ana llegó. Él salió.");
  const decomposed = snapshot("Ana llegó. E\u0301l salió.");
  const composedResult = run(composed, [entity("ana", "Ana")], [reference(composed, "Él")]);
  const decomposedResult = run(decomposed, [entity("ana", "Ana")], [reference(decomposed, "E\u0301l")]);

  assert.equal(composedResult.findings[0].value.candidateStatus, "single-candidate");
  assert.equal(decomposedResult.findings[0].value.candidateStatus, "single-candidate");
  assert.equal(decomposedResult.findings[0].value.candidates[0].entityId, "ana");
  const evidence = decomposedResult.findings[0].value.pronounEvidence;
  assert.equal(decomposed.text.slice(evidence.start, evidence.end), "E\u0301l");
  assert.ok(decomposedResult.findings[0].limitations.some(message =>
    message.includes("subconjunto canónico explícito")
  ));
});

test("pronoun matching does not call runtime normalization or case conversion", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../src/pronoun-antecedents.ts", import.meta.url), "utf8");
  const executableSource = source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/gu, "");
  assert.equal(executableSource.includes(".normalize("), false);
  assert.equal(executableSource.includes(".toLowerCase("), false);
  assert.equal(executableSource.includes(".toLocaleLowerCase("), false);
  assert.ok(executableSource.includes('from "./project-unicode-view.js"'));
});


test("preserves both omission causes when antecedent mentions and references hit separate budgets", () => {
  const text = "Ana ".repeat(10_001) + "Él respondió. Él volvió.";
  const source = snapshot(text);
  const firstStart = text.indexOf("Él");
  const secondStart = text.lastIndexOf("Él");
  const refs = [firstStart, secondStart].map(start => ({
    role: "speaker",
    pronoun: "Él",
    resolutionStatus: "unresolved",
    evidence: {
      documentId: source.documentId,
      revision: source.revision,
      start,
      end: start + 2,
      excerpt: "Él"
    }
  }));
  const result = run(source, [entity("ana", "Ana")], refs, { maxAssessments: 1 });

  assert.equal(result.status, "partial");
  assert.equal(result.findings.length, 1);
  assert.equal(result.warnings.length, 2);
  assert.ok(result.warnings.some(item => item.includes("maxAssessments")));
  assert.ok(result.warnings.some(item => item.includes("límite")));
  assert.equal(result.omissions.length, 2);
  assert.ok(result.omissions.some(item => item.includes("referencias pronominales")));
  assert.ok(result.omissions.some(item => item.includes("menciones nominales")));
});


test("rejects object clitics as dialogue participant pronoun references", () => {
  const source = snapshot("Ana habló. Bruno lo vio.", "es");
  assert.throws(() => run(source, [entity("ana", "Ana")], [reference(source, "lo")]), /idioma|pronombre/u);
  const portuguese = snapshot("Ana falou. Bruno lhe respondeu.", "pt");
  assert.throws(() => run(portuguese, [entity("ana", "Ana")], [reference(portuguese, "lhe")]), /idioma|pronombre/u);
  const english = snapshot("Ana spoke. Bruno saw her.", "en");
  assert.throws(() => run(english, [entity("ana", "Ana")], [reference(english, "her")]), /idioma|pronombre/u);
});


test("treats Unicode line and paragraph separators as blank-line boundaries",()=>{
 for (const separator of ["\u2028\u2028","\u2029\u2029","\n\u00a0\u2028"]) {
  const source=snapshot("Ana llegó."+separator+"Él se sentó.");
  const result=run(source,[entity("ana","Ana")],[reference(source,"Él")]);
  assert.equal(result.findings[0].status,"insufficient-evidence",JSON.stringify(separator));
  assert.equal(result.findings[0].value.candidateStatus,"unresolved");
 }
});

test("reconoce espacios Unicode en líneas vacías entre párrafos",()=>{
 const source=snapshot("Ana llegó.\u2028\u2003\u2028Él se sentó.");
 const result=run(source,[entity("ana","Ana")],[reference(source,"Él")]);
 assert.equal(result.findings[0].status,"insufficient-evidence");
 assert.equal(result.findings[0].value.candidateStatus,"unresolved");
 assert.deepEqual(result.findings[0].value.candidates,[]);
});

test("finds the closest antecedent in a high-density paragraph with a bounded lookback",()=>{
  const source=snapshot("Ana. ".repeat(1500)+"Ella respondió.");
  const result=run(source,[entity("ana","Ana")],[reference(source,"Ella")],{maxLookback:64});
  const candidate=result.findings[0].value.candidates[0];
  assert.equal(result.findings[0].value.candidateStatus,"single-candidate");
  assert.equal(candidate.mentionEvidence.start,source.text.lastIndexOf("Ana"));
  assert.equal(candidate.distanceInUtf16,source.text.indexOf("Ella")-source.text.lastIndexOf("Ana")-3);
});
