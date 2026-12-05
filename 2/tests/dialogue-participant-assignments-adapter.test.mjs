import test from "node:test";
import assert from "node:assert/strict";

import {
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  getBuiltInNarrativeHandlers,
  invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact
} from "../dist/index.js";

const source = {
  projectId: "dialogue-assignment-adapter-project",
  documentId: "chapter-01",
  revision: 4,
  language: "es",
  text: "Ana llegó. Ella dijo que Bruno volvería.",
  sourceFormat: "txt"
};

function producerInput(snapshot = source) {
  return {
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    text: snapshot.text,
    interventions: [],
    dialogueSegments: [],
    entities: []
  };
}

function producerResult(snapshot = source, options = {}) {
  const start = snapshot.text.indexOf("Ella");
  const reference = {
    role: options.role ?? "speaker",
    pronoun: "Ella",
    evidence: {
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      start,
      end: start + 4,
      excerpt: "Ella"
    },
    resolutionStatus: "unresolved"
  };
  const assignment = {
    id: options.id ?? "assignment-1",
    interventionCandidateId: options.interventionId ?? "intervention-1",
    interventionKind: "response",
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    dialogueSegmentIds: [],
    speakerCandidates: [],
    addresseeCandidates: [],
    unresolvedPronounReferences: options.references ?? [reference],
    speakerStatus: "unresolved",
    addresseeStatus: "not-dialogue",
    participantSource: options.participantSource ?? "narrator-reported",
    reviewStatus: "candidate"
  };
  const assignments = options.assignments ?? [assignment];
  return {
    assignments,
    status: options.status ?? "complete",
    processedInterventions: options.processedInterventions ?? assignments.length
  };
}

function artifactFor(snapshot = source, result = producerResult(snapshot)) {
  const input = producerInput(snapshot);
  return invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
    documents: [{
      snapshot,
      producerInput: input,
      resolve: actualInput => {
        assert.equal(actualInput, input);
        return result;
      }
    }]
  });
}

function initialArtifacts(snapshot, participantArtifact) {
  const revisions = { [snapshot.documentId]: snapshot.revision };
  return [
    {
      artifactId: "narrative.document-snapshot-set",
      projectId: snapshot.projectId,
      documentRevisions: revisions,
      payload: { documents: [snapshot] }
    },
    {
      artifactId: "narrative.entity-catalog",
      projectId: snapshot.projectId,
      documentRevisions: {},
      payload: {
        entities: [{
          projectId: snapshot.projectId,
          id: "ana",
          kind: "character",
          canonicalName: "Ana",
          aliases: []
        }]
      }
    },
    participantArtifact
  ];
}

async function runPronounHandler(snapshot, participantArtifact) {
  const available = initialArtifacts(snapshot, participantArtifact);
  const plan = createNarrativeExecutionPlan({
    requestId: "dialogue-assignment-adapter",
    projectId: snapshot.projectId,
    documentIds: [snapshot.documentId],
    documentRevisions: { [snapshot.documentId]: snapshot.revision },
    requestedModuleIds: ["pronoun-antecedents"],
    availableArtifacts: available,
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"]
  });
  assert.equal(plan.status, "schedulable");
  return executeNarrativeExecutionPlan({
    executionId: "dialogue-assignment-adapter-run",
    plan,
    initialArtifacts: available,
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: () => 1_000
  });
}

test("invokes the injected producer once and creates a revision-scoped wire artifact", () => {
  let calls = 0;
  const input = producerInput();
  const result = producerResult();
  const artifact = invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
    documents: [{
      snapshot: source,
      producerInput: input,
      resolve: received => {
        calls += 1;
        assert.equal(received, input);
        return result;
      }
    }]
  });

  assert.equal(calls, 1);
  assert.equal(artifact.artifactId, "narrative.dialogue-participant-assignments");
  assert.equal(artifact.projectId, source.projectId);
  assert.deepEqual(artifact.documentRevisions, { [source.documentId]: source.revision });
  assert.equal(artifact.payload.producer, "narrative-dialogue-participant-resolution");
  assert.equal(artifact.payload.contractVersion, "1.0.0");
  assert.equal(artifact.payload.documents[0].assignments[0].unresolvedPronounReferences[0].pronoun, "Ella");
});

test("executes the projected producer artifact through the native Area 2 pronoun handler", async () => {
  const artifact = artifactFor();
  const run = await runPronounHandler(source, artifact);

  assert.equal(run.status, "complete");
  const output = run.artifacts.find(item =>
    item.artifactId === "narrative.pronoun-antecedent-candidates"
  );
  assert.ok(output);
  const finding = output.payload.documents[0].findings[0];
  assert.equal(finding.value.role, "speaker");
  assert.equal(finding.value.pronoun, "Ella");
  assert.equal(finding.value.candidateStatus, "single-candidate");
  assert.equal(finding.value.resolutionStatus, "not-confirmed");
  assert.equal(finding.value.candidates[0].entityId, "ana");
  assert.equal(source.text.slice(
    finding.value.pronounEvidence.start,
    finding.value.pronounEvidence.end
  ), "Ella");
});

test("propagates limit-reached and prevents the handler from publishing truncated results", async () => {
  const artifact = artifactFor(source, producerResult(source, { status: "limit-reached" }));
  const run = await runPronounHandler(source, artifact);

  assert.equal(artifact.payload.documents[0].status, "limit-reached");
  assert.equal(run.status, "partial");
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.pronoun-antecedent-candidates"
  ), false);
});

test("rejects cross-document or stale producer inputs before invoking any producer", () => {
  const input = producerInput();
  const invalidInputs = [
    { ...input, projectId: "foreign-project" },
    { ...input, documentId: "foreign-document" },
    { ...input, revision: source.revision - 1 },
    { ...input, text: source.text + " " }
  ];
  for (const invalid of invalidInputs) {
    let called = false;
    assert.throws(() =>
      invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
        documents: [{
          snapshot: source,
          producerInput: invalid,
          resolve: () => {
            called = true;
            return producerResult();
          }
        }]
      }), /producerInput debe coincidir/u
    );
    assert.equal(called, false);
  }
});

test("preflights all documents and rejects duplicate or cross-project batches before producer calls", () => {
  const other = { ...source, documentId: "chapter-02" };
  let calls = 0;
  const entry = snapshot => ({
    snapshot,
    producerInput: producerInput(snapshot),
    resolve: () => {
      calls += 1;
      return producerResult(snapshot, { references: [] });
    }
  });
  assert.throws(() =>
    invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
      documents: [entry(source), entry(source)]
    }), /repite un documentId/u
  );
  assert.throws(() =>
    invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
      documents: [entry(source), entry({ ...other, projectId: "foreign-project" })]
    }), /mismo proyecto/u
  );
  assert.equal(calls, 0);
});

test("supports multiple documents from one project and preserves revision mapping", () => {
  const second = {
    ...source,
    documentId: "chapter-02",
    revision: 9,
    text: "Bruno llegó."
  };
  const result = invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
    documents: [source, second].map(snapshot => ({
      snapshot,
      producerInput: producerInput(snapshot),
      resolve: input => producerResult(snapshot, { references: [] })
    }))
  });

  assert.deepEqual(result.documentRevisions, {
    [source.documentId]: source.revision,
    [second.documentId]: second.revision
  });
  assert.deepEqual(
    result.payload.documents.map(document => document.documentId),
    [source.documentId, second.documentId]
  );
});

test("rejects pronoun role references from direct dialogue and unresolved assignments", () => {
  for (const participantSource of ["direct-dialogue", "unresolved"]) {
    assert.throws(() => artifactFor(source, producerResult(source, {
      participantSource
    })), /Solo las asignaciones narrator-reported/u);
  }
});

test("rejects stale or altered pronoun evidence before producing the wire artifact", () => {
  const reference = producerResult().assignments[0].unresolvedPronounReferences[0];
  const variants = [
    { ...reference, evidence: { ...reference.evidence, revision: source.revision - 1 } },
    { ...reference, evidence: { ...reference.evidence, excerpt: "falso" } },
    { ...reference, evidence: { ...reference.evidence, start: source.text.length + 1, end: source.text.length + 2 } }
  ];
  for (const invalid of variants) {
    assert.throws(() => artifactFor(source, producerResult(source, {
      references: [invalid]
    })), /no coincide exactamente/u);
  }
});

test("rejects duplicate intervention IDs, assignment IDs and pronoun spans", () => {
  const first = producerResult().assignments[0];
  const duplicateAssignment = { ...first };
  assert.throws(() => artifactFor(source, producerResult(source, {
    assignments: [first, duplicateAssignment]
  })), /repite un ID de asignación/u);

  const duplicateIntervention = {
    ...first,
    id: "assignment-2"
  };
  assert.throws(() => artifactFor(source, producerResult(source, {
    assignments: [first, duplicateIntervention]
  })), /repite una intervención/u);

  const duplicateSpan = {
    ...first,
    id: "assignment-3",
    interventionCandidateId: "intervention-3"
  };
  assert.throws(() => artifactFor(source, producerResult(source, {
    assignments: [first, duplicateSpan]
  })), /repite un span pronominal/u);
});

test("preserves producer truncation diagnostics and rejects count mismatch", () => {
  const input = producerInput();
  assert.throws(() =>
    invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
      documents: [{
        snapshot: source,
        producerInput: input,
        resolve: () => producerResult(source, { processedInterventions: 7 })
      }]
    }), /processedInterventions debe coincidir/u
  );
});


test("preflights the absolute UTF-16 span model and producer budgets before invoking", () => {
  const base = producerInput();
  const oversizedCases = [
    { ...base, baseOffset: 1 },
    { ...base, interventions: Array.from({ length: 5_001 }, () => ({})) },
    { ...base, dialogueSegments: Array.from({ length: 5_001 }, () => ({})) },
    { ...base, entities: Array.from({ length: 10_001 }, () => ({})) },
    { ...base, maxAssignments: 0 },
    { ...base, maxAssignments: 5_001 }
  ];

  for (const invalid of oversizedCases) {
    let calls = 0;
    assert.throws(() =>
      invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
        documents: [{
          snapshot: source,
          producerInput: invalid,
          resolve: () => {
            calls += 1;
            return producerResult();
          }
        }]
      })
    );
    assert.equal(calls, 0);
  }

  const validInput = { ...base, baseOffset: 0, maxAssignments: 5_000 };
  const artifact = invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
    documents: [{
      snapshot: source,
      producerInput: validInput,
      resolve: () => producerResult()
    }]
  });
  assert.equal(artifact.payload.documents[0].status, "complete");
});

test("rejects asynchronous producers instead of treating a Promise as a wire result", () => {
  const input = producerInput();
  assert.throws(() =>
    invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
      documents: [{
        snapshot: source,
        producerInput: input,
        resolve: async () => producerResult()
      }]
    }), /debe ser síncrono/u
  );
});


test("accepts an exact producer text span and preserves absolute UTF-16 evidence", async () => {
  const unicodeSnapshot = {
    ...source,
    text: "😀 Ana llegó. Ella dijo que Bruno volvería."
  };
  const pronounStart = unicodeSnapshot.text.indexOf("Ella");
  const baseOffset = pronounStart - 5;
  const input = {
    ...producerInput(unicodeSnapshot),
    text: unicodeSnapshot.text.slice(baseOffset),
    baseOffset
  };
  let calls = 0;
  const artifact = invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
    documents: [{
      snapshot: unicodeSnapshot,
      producerInput: input,
      resolve: received => {
        calls += 1;
        assert.equal(received, input);
        return producerResult(unicodeSnapshot);
      }
    }]
  });

  assert.equal(calls, 1);
  const reference =
    artifact.payload.documents[0].assignments[0].unresolvedPronounReferences[0];
  assert.equal(reference.evidence.start, pronounStart);
  assert.equal(reference.evidence.end, pronounStart + 4);
  assert.equal(
    unicodeSnapshot.text.slice(reference.evidence.start, reference.evidence.end),
    "Ella"
  );

  const run = await runPronounHandler(unicodeSnapshot, artifact);
  assert.equal(run.status, "complete");
  const output = run.artifacts.find(item =>
    item.artifactId === "narrative.pronoun-antecedent-candidates"
  );
  assert.ok(output);
  assert.equal(output.payload.documents[0].findings[0].value.pronounEvidence.start, pronounStart);
});

test("rejects dishonest, out-of-range or surrogate-splitting producer spans before invocation", () => {
  const unicodeSnapshot = {
    ...source,
    text: "😀 Ana llegó. Ella dijo que Bruno volvería."
  };
  const base = producerInput(unicodeSnapshot);
  const invalidInputs = [
    { ...base, text: unicodeSnapshot.text.slice(2) },
    { ...base, text: unicodeSnapshot.text.slice(3), baseOffset: 2 },
    { ...base, text: unicodeSnapshot.text.slice(1), baseOffset: 1 },
    { ...base, text: unicodeSnapshot.text.slice(0, 1), baseOffset: 0 },
    { ...base, text: "x", baseOffset: Number.MAX_SAFE_INTEGER },
    { ...base, text: "x", baseOffset: 1.5 },
    { ...base, text: "x", baseOffset: -1 },
    { ...base, text: unicodeSnapshot.text.slice(2), baseOffset: unicodeSnapshot.text.length }
  ];

  for (const invalid of invalidInputs) {
    let calls = 0;
    assert.throws(() =>
      invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
        documents: [{
          snapshot: unicodeSnapshot,
          producerInput: invalid,
          resolve: () => {
            calls += 1;
            return producerResult(unicodeSnapshot);
          }
        }]
      })
    );
    assert.equal(calls, 0);
  }
});

test("rejects padded assignment and intervention identifiers instead of accepting aliases", () => {
 const base=producerResult();
 const paddedAssignment={...base.assignments[0],id:" assignment-1 "};
 assert.throws(()=>artifactFor(source,{...base,assignments:[paddedAssignment]}),/id debe ser una cadena/u);
 const paddedIntervention={...base.assignments[0],interventionCandidateId:" intervention-1 "};
 assert.throws(()=>artifactFor(source,{...base,assignments:[paddedIntervention]}),/interventionCandidateId debe ser una cadena/u);
});
