import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeDialogueParticipantResolution,
  MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_ASSIGNMENTS,
  MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_REFERENCES,
  NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ADAPTER_VERSION,
  NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION
} from "../dist/index.js";

const projectId = "project-a";
const documentId = "chapter-a";
const revision = 7;
const text = "Ana dijo que ella le habló a Bruno.";

function snapshot(overrides = {}) {
  return {
    projectId,
    documentId,
    revision,
    language: "es",
    text,
    sourceFormat: "md",
    ...overrides
  };
}

function evidence(surface, start, overrides = {}) {
  return {
    documentId,
    revision,
    start,
    end: start + surface.length,
    excerpt: surface,
    ...overrides
  };
}

function reference(role, pronoun, start, overrides = {}) {
  return {
    role,
    pronoun,
    evidence: evidence(pronoun, start, overrides.evidence),
    resolutionStatus: "unresolved",
    ...(overrides.reference ?? {})
  };
}

function assignment(id, overrides = {}) {
  return {
    id,
    interventionCandidateId: "intervention:" + id,
    interventionKind: "response",
    projectId,
    documentId,
    revision,
    dialogueSegmentIds: [],
    speakerCandidates: [],
    addresseeCandidates: [],
    unresolvedPronounReferences: [],
    speakerStatus: "unresolved",
    addresseeStatus: "unresolved",
    participantSource: "narrator-reported",
    reviewStatus: "candidate",
    ...overrides
  };
}

function producerResult(assignments, overrides = {}) {
  return {
    assignments,
    status: "complete",
    processedInterventions: assignments.length,
    ...overrides
  };
}

function adapt(result, currentSnapshot = snapshot()) {
  return adaptNarrativeDialogueParticipantResolution({
    documents: [{ snapshot: currentSnapshot, result }]
  });
}

test("projects the producer result into the exact wire envelope for the Area 2 DAG", () => {
  const pronounSpeakerStart = text.indexOf("ella");
  const pronounAddresseeStart = text.indexOf("le", pronounSpeakerStart + 4);
  const sourceAssignment = assignment("assignment-1", {
    unresolvedPronounReferences: [
      reference("speaker", "ella", pronounSpeakerStart),
      reference("addressee", "le", pronounAddresseeStart)
    ]
  });
  const secondAssignment = assignment("assignment-2", {
    participantSource: "direct-dialogue",
    unresolvedPronounReferences: [],
    speakerCandidates: [{
      entityId: "ana",
      entityKind: "character",
      role: "speaker",
      nameEvidence: evidence("Ana", text.indexOf("Ana"))
    }],
    speakerStatus: "explicit-single"
  });

  const result = adapt(producerResult([sourceAssignment, secondAssignment]));

  assert.equal(NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ADAPTER_VERSION, "0.1.0");
  assert.equal(result.producer, "narrative-dialogue-participant-resolution");
  assert.equal(result.contractVersion, NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION);
  assert.equal(result.documents.length, 1);
  assert.equal(result.documents[0].documentId, documentId);
  assert.equal(result.documents[0].revision, revision);
  assert.equal(result.documents[0].status, "complete");
  assert.equal(result.documents[0].processedInterventions, 2);
  assert.equal(result.documents[0].assignments.length, 2);
  assert.equal(result.documents[0].assignments[0].participantSource, "narrator-reported");
  assert.equal(result.documents[0].assignments[0].unresolvedPronounReferences.length, 2);
  assert.deepEqual(
    result.documents[0].assignments[0].unresolvedPronounReferences.map(item => item.role),
    ["speaker", "addressee"]
  );
  assert.equal(result.documents[0].assignments[1].participantSource, "direct-dialogue");
  assert.deepEqual(result.documents[0].assignments[1].unresolvedPronounReferences, []);
  assert.equal("interventionCandidateId" in result.documents[0].assignments[0], false);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.documents), true);
  assert.equal(Object.isFrozen(result.documents[0].assignments), true);
});

test("preserves a producer limit-reached status and processed assignment count", () => {
  const assignments = [assignment("assignment-limit")];
  const result = adapt(producerResult(assignments, { status: "limit-reached" }));
  assert.equal(result.documents[0].status, "limit-reached");
  assert.equal(result.documents[0].processedInterventions, 1);
});

test("rejects mixed projects in one multi-document envelope", () => {
  const first = snapshot();
  const second = snapshot({
    projectId: "project-b",
    documentId: "chapter-b",
    text: "Bruno llegó."
  });
  assert.throws(() => adaptNarrativeDialogueParticipantResolution({
    documents: [
      { snapshot: first, result: producerResult([]) },
      { snapshot: second, result: producerResult([]) }
    ]
  }), /mismo proyecto/u);
});

test("rejects another project, document, or revision in an assignment", () => {
  const mismatchProject = assignment("wrong-project", { projectId: "project-b" });
  assert.throws(() => adapt(producerResult([mismatchProject])), /otro proyecto, documento o revisión/u);

  const mismatchDocument = assignment("wrong-document", { documentId: "chapter-b" });
  assert.throws(() => adapt(producerResult([mismatchDocument])), /otro proyecto, documento o revisión/u);

  const mismatchRevision = assignment("wrong-revision", { revision: revision - 1 });
  assert.throws(() => adapt(producerResult([mismatchRevision])), /otro proyecto, documento o revisión/u);
});

test("rejects unresolved pronoun spans not sourced from narrator-reported assignments", () => {
  const start = text.indexOf("ella");
  const directDialogue = assignment("direct-dialogue-pronoun", {
    participantSource: "direct-dialogue",
    unresolvedPronounReferences: [reference("speaker", "ella", start)]
  });
  assert.throws(() => adapt(producerResult([directDialogue])), /Solo las asignaciones narrator-reported/u);

  const unresolved = assignment("unresolved-source-pronoun", {
    participantSource: "unresolved",
    unresolvedPronounReferences: [reference("speaker", "ella", start)]
  });
  assert.throws(() => adapt(producerResult([unresolved])), /Solo las asignaciones narrator-reported/u);
});

test("rejects stale, altered, empty, and out-of-range evidence", () => {
  const start = text.indexOf("ella");
  const stale = assignment("stale-evidence", {
    unresolvedPronounReferences: [reference("speaker", "ella", start, {
      evidence: { status: "stale" }
    })]
  });
  assert.throws(() => adapt(producerResult([stale])), /snapshot vigente/u);

  const altered = assignment("altered-evidence", {
    unresolvedPronounReferences: [reference("speaker", "ella", start, {
      evidence: { excerpt: "ellaX" }
    })]
  });
  assert.throws(() => adapt(producerResult([altered])), /snapshot vigente/u);

  const empty = assignment("empty-evidence", {
    unresolvedPronounReferences: [reference("speaker", "", start)]
  });
  assert.throws(() => adapt(producerResult([empty])), /no vacía/u);

  const outside = assignment("outside-evidence", {
    unresolvedPronounReferences: [reference("speaker", "ella", text.length + 1)]
  });
  assert.throws(() => adapt(producerResult([outside])), /snapshot vigente/u);
});

test("rejects duplicate assignment ids, intervention ids, and pronoun spans", () => {
  const repeatedId = assignment("same-id");
  assert.throws(() => adapt(producerResult([repeatedId, repeatedId])), /repite un ID de asignación/u);

  const first = assignment("assignment-a", { interventionCandidateId: "same-intervention" });
  const second = assignment("assignment-b", { interventionCandidateId: "same-intervention" });
  assert.throws(() => adapt(producerResult([first, second])), /repite una intervención/u);

  const start = text.indexOf("ella");
  const duplicateSpan = reference("speaker", "ella", start);
  const a = assignment("assignment-span-a", { unresolvedPronounReferences: [duplicateSpan] });
  const b = assignment("assignment-span-b", { unresolvedPronounReferences: [duplicateSpan] });
  assert.throws(() => adapt(producerResult([a, b])), /repite un span pronominal/u);
});

test("rejects invalid statuses, participant roles, and unknown assignment fields", () => {
  assert.throws(() => adapt(producerResult([], { status: "failed" })), /complete o limit-reached/u);

  const invalidRole = assignment("invalid-role", {
    unresolvedPronounReferences: [{
      role: "object",
      pronoun: "ella",
      evidence: evidence("ella", text.indexOf("ella")),
      resolutionStatus: "unresolved"
    }]
  });
  assert.throws(() => adapt(producerResult([invalidRole])), /speaker o addressee/u);

  const unknownField = { ...assignment("extra-field"), internalShortcut: true };
  assert.throws(() => adapt(producerResult([unknownField])), /campos ausentes.*no admitidos/u);
});

test("requires processedInterventions to match the assignments actually returned", () => {
  assert.throws(() => adapt(producerResult([assignment("assignment-count")], {
    processedInterventions: 2
  })), /processedInterventions debe coincidir/u);
});

test("rejects aggregate pronoun limits across assignments before producing the wire payload", () => {
  const total = 5_001;
  const repeatedText = "Ella ";
  const largeText = repeatedText.repeat(total);
  const largeSnapshot = snapshot({ text: largeText });
  const refs = Array.from({ length: total }, (_, index) => {
    const start = index * repeatedText.length;
    return reference("speaker", "Ella", start);
  });
  const result = producerResult([
    assignment("large-assignment-a", { unresolvedPronounReferences: refs.slice(0, 2_500) }),
    assignment("large-assignment-b", { unresolvedPronounReferences: refs.slice(2_500) })
  ]);
  assert.throws(() => adapt(result, largeSnapshot), /MAX_PRONOUN_REFERENCES/u);
});

test("enforces the total assignment batch budget across snapshots", () => {
  assert.ok(MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_ASSIGNMENTS > 0);
  assert.ok(MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_REFERENCES > 0);
  const assignmentsPerDocument = 5_000;
  const documentCount = Math.floor(
    MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_ASSIGNMENTS / assignmentsPerDocument
  ) + 1;
  const documents = Array.from({ length: documentCount }, (_, documentIndex) => {
    const documentIdForBatch = "chapter-" + documentIndex;
    const currentSnapshot = snapshot({
      documentId: documentIdForBatch,
      text: "Ana llegó."
    });
    const assignments = Array.from({ length: assignmentsPerDocument }, (_, assignmentIndex) =>
      assignment("assignment-" + documentIndex + "-" + assignmentIndex, {
        interventionCandidateId: "intervention-" + documentIndex + "-" + assignmentIndex,
        documentId: documentIdForBatch
      })
    );
    return {
      snapshot: currentSnapshot,
      result: producerResult(assignments)
    };
  });
  assert.throws(() => adaptNarrativeDialogueParticipantResolution({ documents }), /MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_ASSIGNMENTS/u);
});

test("rejects accessors and sparse input arrays", () => {
  const getterInput = Object.defineProperty({}, "documents", {
    enumerable: true,
    get() {
      throw new Error("getter must not execute");
    }
  });
  assert.throws(() => adaptNarrativeDialogueParticipantResolution(getterInput), /getters/u);

  const sparse = new Array(1);
  assert.throws(() => adaptNarrativeDialogueParticipantResolution({ documents: sparse }), /huecos/u);
});

test("does not mutate producer results or document snapshots", () => {
  const start = text.indexOf("ella");
  const result = producerResult([
    assignment("immutable", {
      unresolvedPronounReferences: [reference("speaker", "ella", start)]
    })
  ]);
  const currentSnapshot = snapshot();
  const beforeResult = structuredClone(result);
  const beforeSnapshot = structuredClone(currentSnapshot);

  adaptNarrativeDialogueParticipantResolution({
    documents: [{ snapshot: currentSnapshot, result }]
  });

  assert.deepEqual(result, beforeResult);
  assert.deepEqual(currentSnapshot, beforeSnapshot);
});
