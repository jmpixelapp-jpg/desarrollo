import test from "node:test";
import assert from "node:assert/strict";
import { fuseNarrativePronounContexts } from "../dist/index.js";

const reference = {
  findingId: "f-1", pronoun: "she", role: "speaker",
  candidateStatus: "ambiguous", resolutionStatus: "not-confirmed",
  candidates: [
    { entityId: "ana", entityKind: "character" },
    { entityId: "bea", entityKind: "character" }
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

test("rejects context signals that inject candidates absent from the pronoun reference", () => {
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity,
    events: { ...events, items: [{ ...events.items[0], candidateEntityIds: ["ana", "bea", "intruder"] }] },
    dialogue
  }), /ajeno a la referencia/u);
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity,
    events: { ...events, items: [{ ...events.items[0], coLocatedCandidateEntityIds: ["intruder"] }] },
    dialogue
  }), /ajeno a la referencia/u);
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events,
    dialogue: { ...dialogue, matches: [{ ...dialogue.matches[0], candidateEntityIds: ["ana", "bea", "intruder"] }] }
  }), /ajeno a la referencia/u);
});

test("rejects context reports that silently omit a pronoun candidate", () => {
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference],
    continuity: { ...continuity, contexts: [{ ...continuity.contexts[0], candidates: [continuity.contexts[0].candidates[0]] }] },
    events, dialogue
  }), /deben conservar todos los candidatos/u);
});

test("rejects a dialogue participant marked as a candidate when absent from its candidate list", () => {
  assert.throws(() => fuseNarrativePronounContexts({
    references: [reference], continuity, events,
    dialogue: { ...dialogue, matches: [{ ...dialogue.matches[0], participantId: "intruder" }] }
  }), /participante de diálogo/u);
});


test("canonicalizes candidate order independently of upstream array ordering", () => {
  const reversedReference = { ...reference, candidates: [...reference.candidates].reverse() };
  const reversedContinuity = { ...continuity, contexts: [{
    ...continuity.contexts[0], candidates: [...continuity.contexts[0].candidates].reverse()
  }] };
  const first = fuseNarrativePronounContexts({ references: [reference], continuity, events, dialogue });
  const second = fuseNarrativePronounContexts({
    references: [reversedReference], continuity: reversedContinuity, events, dialogue
  });
  assert.deepEqual(first.items[0].candidateEntityIds, ["ana", "bea"]);
  assert.deepEqual(second.items[0].candidateEntityIds, first.items[0].candidateEntityIds);
  assert.deepEqual(second.items[0].candidates, first.items[0].candidates);
});

test("canonicalizes finding order independently of upstream reference ordering", () => {
  const secondReference = { ...reference, findingId: "f-2" };
  const secondContinuity = { ...continuity.contexts[0], findingId: "f-2" };
  const secondEvent = { ...events.items[0], findingId: "f-2" };
  const secondDialogue = { ...dialogue.matches[0], findingId: "f-2" };
  const first = fuseNarrativePronounContexts({
    references: [reference, secondReference],
    continuity: { ...continuity, contexts: [continuity.contexts[0], secondContinuity] },
    events: { ...events, items: [events.items[0], secondEvent] },
    dialogue: { ...dialogue, matches: [dialogue.matches[0], secondDialogue] }
  });
  const second = fuseNarrativePronounContexts({
    references: [secondReference, reference],
    continuity: { ...continuity, contexts: [secondContinuity, continuity.contexts[0]] },
    events: { ...events, items: [secondEvent, events.items[0]] },
    dialogue: { ...dialogue, matches: [secondDialogue, dialogue.matches[0]] }
  });
  assert.deepEqual(first, second);
  assert.deepEqual(first.items.map(item => item.findingId), ["f-1", "f-2"]);
});
