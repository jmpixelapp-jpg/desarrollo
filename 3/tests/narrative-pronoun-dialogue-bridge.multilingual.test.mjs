import test from "node:test";
import assert from "node:assert/strict";
import { bridgeNarrativePronounsToDialogue } from "../dist/index.js";

// Texto y marcadores sintéticos: la prueba mide unión de IDs y evidencia,
// no identifica pronombres reales ni interpreta contenido de ningún idioma.
const samples = [
  ["en", "A"], ["zh", "漢"], ["es", "ñ"], ["fr", "é"], ["de", "ß"],
  ["ru", "Ж"], ["ja", "かな"], ["pt", "ã"], ["it", "ò"], ["ar", "ع"],
  ["ko", "한"], ["nl", "ĳ"], ["hi", "क"], ["bn", "ক"], ["ur", "ٹ"],
  ["tr", "ğ"], ["pl", "Ł"], ["sv", "å"], ["fa", "ش"], ["id", "é"],
  ["vi", "ữ"], ["el", "Ω"], ["he", "א"], ["uk", "Ї"], ["ro", "ț"],
  ["cs", "ř"], ["th", "ก"], ["da", "ø"], ["no", "æ"], ["ta", "அ"]
];

test("preserves explicit speaker and addressee participant links for all 30 language codes", () => {
  assert.equal(samples.length, 30);
  const seen = new Set();
  for (const [index, [language, marker]] of samples.entries()) {
    assert.equal(seen.has(language), false);
    seen.add(language);
    const text = "X" + marker + index + " Y" + marker + index;
    const projectId = "p-" + language;
    const documentId = "d-" + language;
    const snapshot = {
      projectId, documentId, revision: 1, language, sourceFormat: "txt", text
    };
    const evidence = (start, end) => ({
      projectId, documentId, revision: 1, start, end,
      excerpt: text.slice(start, end)
    });
    const speakerPronoun = "X" + marker + index;
    const addresseePronoun = "Y" + marker + index;
    const speakerStart = text.indexOf(speakerPronoun);
    const addresseeStart = text.indexOf(addresseePronoun);
    const dialogueEvents = [{
      utteranceId: "u-" + language,
      speakerId: "speaker-" + language,
      recipientId: "recipient-" + language,
      timelineId: "timeline-" + language,
      chronologyOrder: 1,
      status: "supported",
      eventKind: "unknown",
      evidence: evidence(0, text.length)
    }];
    const references = [
      {
        findingId: "speaker-ref-" + language,
        role: "speaker",
        pronoun: speakerPronoun,
        pronounEvidence: evidence(speakerStart, speakerStart + speakerPronoun.length),
        candidates: [{ entityId: "speaker-" + language, entityKind: "character" }],
        candidateStatus: "single-candidate",
        resolutionStatus: "not-confirmed",
        reviewStatus: "candidate"
      },
      {
        findingId: "addressee-ref-" + language,
        role: "addressee",
        pronoun: addresseePronoun,
        pronounEvidence: evidence(addresseeStart, addresseeStart + addresseePronoun.length),
        candidates: [{ entityId: "recipient-" + language, entityKind: "character" }],
        candidateStatus: "single-candidate",
        resolutionStatus: "not-confirmed",
        reviewStatus: "candidate"
      }
    ];
    const result = bridgeNarrativePronounsToDialogue({ snapshot, references, dialogueEvents });
    assert.equal(result.matches.length, 2, language);
    const speakerMatch=result.matches.find(item=>item.findingId==="speaker-ref-"+language);
    const addresseeMatch=result.matches.find(item=>item.findingId==="addressee-ref-"+language);
    assert.equal(speakerMatch.participantId, "speaker-" + language, language);
    assert.equal(speakerMatch.participantCandidateMatch, true, language);
    assert.equal(addresseeMatch.participantId, "recipient-" + language, language);
    assert.equal(addresseeMatch.participantCandidateMatch, true, language);
    assert.ok(result.matches.every(item => item.status === "candidate" &&
      item.resolutionStatus === "not-confirmed"), language);
  }
  assert.equal(seen.size, 30);
});
