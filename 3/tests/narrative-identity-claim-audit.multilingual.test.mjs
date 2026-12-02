import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeIdentityClaims } from "../dist/index.js";

// Textos marcadores originales: verifican preservación Unicode/evidencia,
// no son ejemplos lingüísticos ni anotaciones de comprensión.
const samples = [
  ["en", "A"], ["zh", "漢"], ["es", "ñ"], ["fr", "é"], ["de", "ü"],
  ["ru", "Ж"], ["ja", "漢かな"], ["pt", "ã"], ["it", "è"], ["ar", "ع"],
  ["ko", "한"], ["nl", "ĳ"], ["hi", "क"], ["bn", "ক"], ["ur", "ع"],
  ["tr", "ğ"], ["pl", "ł"], ["sv", "å"], ["fa", "ف"], ["id", "é"],
  ["vi", "ế"], ["el", "Ω"], ["he", "א"], ["uk", "Ї"], ["ro", "ș"],
  ["cs", "č"], ["th", "ก"], ["da", "ø"], ["no", "å"], ["ta", "அ"]
];

function makeSnapshot(language, documentId, marker) {
  const text = "inicio " + marker + " fin";
  const start = "inicio ".length;
  return {
    snapshot: {
      projectId: "multilingual-project",
      documentId,
      revision: 1,
      language,
      sourceFormat: "txt",
      text
    },
    evidence: {
      projectId: "multilingual-project",
      documentId,
      revision: 1,
      start,
      end: start + marker.length,
      excerpt: marker
    }
  };
}

test("preserves exact evidence for all 30 target language codes without claiming semantic validation", () => {
  assert.equal(samples.length, 30);
  const verifiedLanguages = [];
  for (const [language, marker] of samples) {
    const left = makeSnapshot(language, language + "-a", marker);
    const right = makeSnapshot(language, language + "-b", marker);
    const report = auditNarrativeIdentityClaims({
      projectId: "multilingual-project",
      snapshots: [left.snapshot, right.snapshot],
      claims: [
        {
          claimId: language + "-claim-a",
          entityId: "synthetic-person",
          attributeId: "synthetic-attribute",
          assertedValue: "synthetic-value-a",
          status: "supported",
          evidence: left.evidence
        },
        {
          claimId: language + "-claim-b",
          entityId: "synthetic-person",
          attributeId: "synthetic-attribute",
          assertedValue: "synthetic-value-b",
          status: "supported",
          evidence: right.evidence
        }
      ]
    });
    assert.equal(report.conflictCandidates.length, 1, language);
    assert.equal(report.conflictCandidates[0].left.evidence.excerpt, marker, language);
    assert.equal(report.conflictCandidates[0].right.evidence.excerpt, marker, language);
    verifiedLanguages.push(language);
  }
  assert.equal(new Set(verifiedLanguages).size, 30);
});
