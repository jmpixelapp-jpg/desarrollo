import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativePronounAntecedents } from "../dist/index.js";

// Marcadores inventados para probar preservación de spans en las 30 escrituras.
// No son frases, pronombres reales, anotaciones lingüísticas ni gold semántico.
const samples = [
  ["en", "A"], ["zh", "漢"], ["es", "ñ"], ["fr", "é"], ["de", "ß"],
  ["ru", "Ж"], ["ja", "かな"], ["pt", "ã"], ["it", "ò"], ["ar", "ع"],
  ["ko", "한"], ["nl", "ĳ"], ["hi", "क"], ["bn", "ক"], ["ur", "ٹ"],
  ["tr", "ğ"], ["pl", "Ł"], ["sv", "å"], ["fa", "ش"], ["id", "é"],
  ["vi", "ữ"], ["el", "Ω"], ["he", "א"], ["uk", "Ї"], ["ro", "ț"],
  ["cs", "ř"], ["th", "ก"], ["da", "ø"], ["no", "æ"], ["ta", "அ"]
];

function makeInput(language, marker, index) {
  const mention = "M" + marker + String(index);
  const pronoun = "P" + marker + String(index);
  const text = mention + " / " + pronoun;
  const projectId = "synthetic-project-" + language;
  const documentId = "synthetic-document-" + language;
  const revision = 1;
  const evidence = (surface, start) => ({
    projectId, documentId, revision, start, end: start + surface.length, excerpt: surface
  });
  const mentionStart = 0;
  const pronounStart = text.indexOf(pronoun);
  const mentionEvidence = evidence(mention, mentionStart);
  const pronounEvidence = evidence(pronoun, pronounStart);
  const candidate = {
    entityId: "entity-" + language,
    entityKind: "character",
    mention: {
      entityId: "entity-" + language,
      entityKind: "character",
      matchedForm: mention,
      matchType: "canonical-name"
    },
    mentionEvidence,
    pronounEvidence,
    distanceInUtf16: pronounStart - mentionEvidence.end,
    grammaticalCompatibility: "not-assessed"
  };
  const finding = {
    id: "finding-" + language,
    kind: "pronoun-antecedent",
    status: "candidate",
    value: {
      projectId, role: "speaker", pronoun, pronounEvidence,
      candidates: [candidate],
      candidateStatus: "single-candidate",
      resolutionStatus: "not-confirmed",
      reviewStatus: "candidate"
    },
    evidence: [mentionEvidence, pronounEvidence],
    explanation: "Synthetic structural fixture.",
    limitations: ["No semantic interpretation is asserted."],
    extractor: { name: "narrative-intelligence/pronoun-antecedents", version: "synthetic-1" }
  };
  return {
    snapshot: {
      projectId, documentId, revision, language, sourceFormat: "txt", text
    },
    discovery: {
      status: "complete", findings: [finding], warnings: [], omissions: [],
      processedReferences: 1
    },
    mention, pronoun, text
  };
}

test("preserves exact UTF-16 evidence for candidate references in all 30 language codes", () => {
  assert.equal(samples.length, 30);
  assert.equal(new Set(samples.map(([language]) => language)).size, 30);

  for (const [index, [language, marker]] of samples.entries()) {
    const sample = makeInput(language, marker, index);
    const result = adaptNarrativePronounAntecedents({
      snapshot: sample.snapshot,
      discovery: sample.discovery
    });
    assert.equal(result.references.length, 1, language);
    const reference = result.references[0];
    assert.equal(reference.candidateStatus, "single-candidate", language);
    assert.equal(reference.resolutionStatus, "not-confirmed", language);
    assert.equal(reference.pronounEvidence.excerpt, sample.pronoun, language);
    assert.equal(reference.candidates[0].mentionEvidence.excerpt, sample.mention, language);
    assert.equal(reference.candidates[0].distanceInUtf16,
      sample.text.indexOf(sample.pronoun) -
      (sample.text.indexOf(sample.mention) + sample.mention.length), language);
  }
});
