import test from "node:test";
import assert from "node:assert/strict";
import { fuseNarrativePronounContexts } from "../dist/index.js";

const reference = {
  findingId: "f-1", pronoun: "she", role: "speaker",
  pronounEvidence: { projectId: "p", documentId: "d", revision: 1, start: 20, end: 23, excerpt: "she" },
  candidateStatus: "ambiguous", resolutionStatus: "not-confirmed",
  candidates: [
    { entityId: "ana", entityKind: "character", matchedForm: "Ana",
      mentionEvidence: { projectId: "p", documentId: "d", revision: 1, start: 0, end: 3, excerpt: "Ana" } },
    { entityId: "bea", entityKind: "character", matchedForm: "Bea",
      mentionEvidence: { projectId: "p", documentId: "d", revision: 1, start: 10, end: 13, excerpt: "Bea" } }
  ]
};
const continuity = {
  version: "0.3.0",
  contexts: [{
    findingId: "f-1", pronoun: "she", role: "speaker",
    candidateStatus: "ambiguous", resolutionStatus: "not-confirmed",
    candidates: [
      { entityId: "ana", identityBasis: "upstream-entity-id",
        identityStatus: "upstream-id-unverified", candidateStatus: "ambiguous",
        recursAcrossDocuments: true, recurringDocumentCount: 2,
        continuityOccurrenceVerified: true, observedForms: ["Ana"],
        surfaceVariationStatus: "single-form" },
      { entityId: "bea", identityBasis: "upstream-entity-id",
        identityStatus: "upstream-id-unverified", candidateStatus: "ambiguous",
        recursAcrossDocuments: false, recurringDocumentCount: 0,
        continuityOccurrenceVerified: false, observedForms: [],
        surfaceVariationStatus: "not-recurring" }
    ]
  }]
};
const events = {
  version: "0.2.0",
  items: [{
    findingId: "f-1", contextBasis: "same-sentence-cooccurrence",
    eventIds: ["e-1"], candidateEntityIds: ["ana", "bea"],
    coLocatedCandidateEntityIds: ["ana"], coLocatedAmbiguousCandidateEntityIds: [],
    status: "candidate", resolutionStatus: "not-confirmed", semanticRole: "not-assessed"
  }]
};
const dialogue = {
  version: "0.2.0",
  matches: [{
    findingId: "f-1", matchBasis: "pronoun-contained-in-utterance",
    participantSource: "upstream-dialogue-annotation", utteranceIds: ["u-1"],
    role: "speaker", participantId: "ana", candidateEntityIds: ["ana", "bea"],
    participantCandidateMatch: true, status: "candidate", resolutionStatus: "not-confirmed"
  }]
};

test("converges three contextual signals on one candidate without resolving identity", () => {
  const result = fuseNarrativePronounContexts({ references: [reference], continuity, events, dialogue });
  assert.equal(result.convergentContextCount, 1);
  assert.equal(result.items[0].contextAgreement, "convergent");
  assert.deepEqual(result.items[0].candidates.map(item => item.independentContextCount), [3, 0]);
  assert.equal(result.items[0].resolutionStatus, "not-confirmed");
  assert.equal(result.items[0].pronoun, "she");
  assert.deepEqual(result.items[0].pronounEvidence, reference.pronounEvidence);
  assert.equal(result.items[0].candidates[0].matchedForm, "Ana");
  assert.deepEqual(result.items[0].candidates[0].mentionEvidence, reference.candidates[0].mentionEvidence);
  assert.deepEqual(result.items[0].candidates[0].eventIds, ["e-1"]);
  assert.deepEqual(result.items[0].candidates[0].dialogueUtteranceIds, ["u-1"]);
  assert.equal(result.items[0].candidates[0].continuityDocumentCount, 2);
  assert.deepEqual(result.items[0].candidates[1].eventIds, []);
});

test("does not attribute flattened event IDs when multiple events or candidates make provenance ambiguous", () => {
  const multipleEvents = {
    ...events,
    items: [{ ...events.items[0], eventIds: ["e-1", "e-2"] }]
  };
  const byMultipleEvents = fuseNarrativePronounContexts({
    references: [reference], continuity, events: multipleEvents, dialogue
  });
  assert.equal(byMultipleEvents.items[0].candidates[0].eventCoLocation, true);
  assert.deepEqual(byMultipleEvents.items[0].candidates[0].eventIds, []);

  const multipleCandidates = {
    ...events,
    items: [{
      ...events.items[0],
      coLocatedCandidateEntityIds: ["ana", "bea"]
    }]
  };
  const byMultipleCandidates = fuseNarrativePronounContexts({
    references: [reference], continuity, events: multipleCandidates, dialogue
  });
  assert.deepEqual(byMultipleCandidates.items[0].candidates[0].eventIds, []);
  assert.deepEqual(byMultipleCandidates.items[0].candidates[1].eventIds, []);
});

test("does not label a context ambiguous as resolved when signals converge", () => {
  const ambiguousEvents = {
    ...events, items: [{ ...events.items[0], status: "ambiguous" }]
  };
  const result = fuseNarrativePronounContexts({
    references: [reference], continuity, events: ambiguousEvents, dialogue
  });
  assert.equal(result.items[0].contextAgreement, "ambiguous-source");
  assert.equal(result.items[0].resolutionStatus, "not-confirmed");
});

test("keeps candidates when no context signal agrees", () => {
  const noContinuity = {
    ...continuity,
    contexts: [{ ...continuity.contexts[0], candidates: continuity.contexts[0].candidates.map(item => ({
      ...item, continuityOccurrenceVerified: false
    })) }]
  };
  const noEvents = { ...events, items: [{ ...events.items[0], coLocatedCandidateEntityIds: [] }] };
  const noDialogue = { ...dialogue, matches: [{ ...dialogue.matches[0],
    participantCandidateMatch: false, participantId: "other" }] };
  const result = fuseNarrativePronounContexts({
    references: [reference], continuity: noContinuity, events: noEvents, dialogue: noDialogue
  });
  assert.equal(result.items[0].contextAgreement, "no-agreement");
  assert.deepEqual(result.items[0].candidateEntityIds, ["ana", "bea"]);
});

test("rejects missing or extraneous context finding IDs", () => {
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events: { ...events, items: [] }, dialogue
  }), /exactamente un resultado/u);
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity: {
      ...continuity, contexts: [...continuity.contexts, { ...continuity.contexts[0], findingId: "orphan" }]
    }, events, dialogue
  }), /sin referencia/u);
});

test("rejects duplicate continuity entity IDs instead of silently overwriting provenance", () => {
  const duplicatedContinuity = {
    ...continuity,
    contexts: [{
      ...continuity.contexts[0],
      candidates: [
        ...continuity.contexts[0].candidates,
        { ...continuity.contexts[0].candidates[0], observedForms: ["Ana", "ANA"] }
      ]
    }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity: duplicatedContinuity, events, dialogue
  }), /entityId duplicado/u);
});

test("rejects malformed continuity candidate identifiers", () => {
  const malformedContinuity = {
    ...continuity,
    contexts: [{
      ...continuity.contexts[0],
      candidates: [
        { ...continuity.contexts[0].candidates[0], entityId: " ana " },
        continuity.contexts[0].candidates[1]
      ]
    }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity: malformedContinuity, events, dialogue
  }), /identificador canónico/u);
});


test("rejects event co-location IDs that are not declared candidates", () => {
  const inconsistentEvents = {
    ...events,
    items: [{ ...events.items[0], coLocatedCandidateEntityIds: ["not-a-reference-candidate"] }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events: inconsistentEvents, dialogue
  }), /subconjunto/u);
});

test("rejects a dialogue participant match that is absent from the candidate sets", () => {
  const inconsistentDialogue = {
    ...dialogue,
    matches: [{ ...dialogue.matches[0], participantId: "unknown-character" }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events, dialogue: inconsistentDialogue
  }), /participante de diálogo/u);
});

test("rejects duplicated event or utterance provenance identifiers", () => {
  const duplicatedEvents = {
    ...events,
    items: [{ ...events.items[0], eventIds: ["e-1", "e-1"] }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events: duplicatedEvents, dialogue
  }), /duplicados/u);

  const duplicatedDialogue = {
    ...dialogue,
    matches: [{ ...dialogue.matches[0], utteranceIds: ["u-1", "u-1"] }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events, dialogue: duplicatedDialogue
  }), /duplicados/u);
});

test("rejects dialogue and continuity context candidates absent from the source reference", () => {
  const extraDialogue = {
    ...dialogue,
    matches: [{ ...dialogue.matches[0], candidateEntityIds: ["ana", "bea", "orphan"] }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events, dialogue: extraDialogue
  }), /dialogue.candidateEntityIds debe ser subconjunto/u);

  const extraContinuity = {
    ...continuity,
    contexts: [{ ...continuity.contexts[0], candidates: [
      ...continuity.contexts[0].candidates,
      { ...continuity.contexts[0].candidates[0], entityId: "orphan" }
    ] }]
  };
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity: extraContinuity, events, dialogue
  }), /continuity.candidates debe ser subconjunto/u);
});
