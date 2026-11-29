import test from "node:test";
import assert from "node:assert/strict";
import { discoverNarrativePronounAntecedents } from "../dist/motor-literario.js";

const ana = { projectId: "p1", id: "ana", kind: "character", canonicalName: "Ana", normalizedName: "ana", aliases: [], evidence: [], firstSeenAt: 0, lastSeenAt: 0, extractionVersion: 1 };
const bruno = { ...ana, id: "bruno", canonicalName: "Bruno", normalizedName: "bruno" };
const context = { projectId: "p1", documentId: "book1", revision: 3 };

function run(text, pronoun, entities = [ana, bruno], role = "speaker", baseOffset = 0) {
  const start = text.indexOf(pronoun);
  return discoverNarrativePronounAntecedents({
    ...context, text, entities, baseOffset,
    references: [{
      role, pronoun,
      resolutionStatus: "unresolved",
      evidence: {
        documentId: context.documentId, revision: context.revision,
        start: baseOffset + start, end: baseOffset + start + pronoun.length, excerpt: pronoun
      }
    }]
  });
}

test("propone una única mención antecedente sin confirmar la correferencia", () => {
  const text = "Ana abrió la puerta. Él entró en silencio.";
  const result = run(text, "Él", [ana]);
  const assessment = result.assessments[0];
  assert.equal(assessment.candidateStatus, "single-candidate");
  assert.equal(assessment.candidates[0].entityId, "ana");
  assert.equal(assessment.resolutionStatus, "not-confirmed");
  assert.equal(assessment.candidates[0].grammaticalCompatibility, "not-assessed");
  assert.equal(assessment.candidates[0].mentionEvidence.excerpt, "Ana");
});

test("mantiene varios personajes como antecedentes ambiguos", () => {
  const text = "Ana habló con Bruno. Él salió después.";
  const result = run(text, "Él");
  const assessment = result.assessments[0];
  assert.equal(assessment.candidateStatus, "ambiguous");
  assert.deepEqual(new Set(assessment.candidates.map(item => item.entityId)), new Set(["ana", "bruno"]));
});

test("no busca antecedentes fuera del párrafo ni inventa candidatos", () => {
  const text = "Ana llegó a casa.\n\nÉl se sentó.";
  const result = run(text, "Él", [ana]);
  assert.equal(result.assessments[0].candidateStatus, "unresolved");
  assert.deepEqual(result.assessments[0].candidates, []);
});

test("ignora entidades que no sean personajes", () => {
  const place = { ...ana, id: "casa", kind: "place", canonicalName: "Casa" };
  const text = "Casa estaba vacía. Ella volvió.";
  const result = run(text, "Ella", [place]);
  assert.equal(result.assessments[0].candidateStatus, "unresolved");
});

test("conserva evidencia absoluta UTF-16 con baseOffset y emoji", () => {
  const prefix = "📚";
  const text = "Ana esperó. Ella regresó.";
  const result = run(text, "Ella", [ana], "speaker", prefix.length);
  const candidate = result.assessments[0].candidates[0];
  assert.equal(candidate.mentionEvidence.start, prefix.length + text.indexOf("Ana"));
  assert.equal(candidate.pronounEvidence.start, prefix.length + text.indexOf("Ella"));
  assert.equal(candidate.distanceInUtf16, text.indexOf("Ella") - "Ana".length);
});

test("rechaza evidencia de pronombre que no coincide con la revisión textual", () => {
  const text = "Ana habló. Él respondió.";
  assert.throws(() => discoverNarrativePronounAntecedents({
    ...context, text, entities: [ana],
    references: [{
      role: "speaker", pronoun: "Ella", resolutionStatus: "unresolved",
      evidence: { documentId: "book1", revision: 3, start: 11, end: 13, excerpt: "Él" }
    }]
  }));
});

test("respeta el límite de evaluaciones y declara truncamiento", () => {
  const text = "Ana habló. Él respondió. Ella preguntó.";
  const references = ["Él", "Ella"].map(pronoun => {
    const start = text.indexOf(pronoun);
    return { role: "speaker", pronoun, resolutionStatus: "unresolved",
      evidence: { documentId: "book1", revision: 3, start, end: start + pronoun.length, excerpt: pronoun } };
  });
  const result = discoverNarrativePronounAntecedents({
    ...context, text, entities: [ana], references, maxAssessments: 1
  });
  assert.equal(result.assessments.length, 1);
  assert.equal(result.status, "limit-reached");
  assert.equal(result.processedReferences, 1);
});

test("no muta texto, entidades ni referencias", () => {
  const text = "Ana habló. Él respondió.";
  const entities = [ana];
  const pronoun = "Él";
  const reference = { role: "speaker", pronoun, resolutionStatus: "unresolved",
    evidence: { documentId: "book1", revision: 3, start: 11, end: 13, excerpt: pronoun } };
  const snapshot = JSON.stringify({ text, entities, reference });
  discoverNarrativePronounAntecedents({ ...context, text, entities, references: [reference] });
  assert.equal(JSON.stringify({ text, entities, reference }), snapshot);
});
