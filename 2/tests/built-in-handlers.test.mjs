import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeDialogueParticipantResolution,
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  getBuiltInNarrativeHandlerModuleIds,
  NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ADAPTER_VERSION,
  NARRATIVE_BUILT_IN_HANDLER_SET_VERSION,
  getBuiltInNarrativeHandlers,
  getNarrativeModuleRegistry,
  getUnavailableBuiltInNarrativeHandlerModuleIds,
  discoverVerbatimAssertionRecurrence,
  discoverNarrativeObjectEventMentions
} from "../dist/index.js";

const projectId = "novel-a";
const documentId = "chapter-1";
const revision = 7;
const text = "Ana llegó.";
const snapshot = {
  projectId,
  documentId,
  revision,
  language: "es",
  text,
  sourceFormat: "md"
};
const documentRevisions = { [documentId]: revision };

function canonicalModel() {
  const byteLength = Buffer.byteLength(text, "utf8");
  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status: "complete",
    identity: { projectId, documentId, revision },
    source: {
      fileName: "chapter-1.md",
      sourceFormat: "md",
      encoding: "utf-8",
      bom: "none",
      byteLength,
      textLengthUtf16: text.length,
      lineCount: 1,
      offsetMap: {
        version: 1,
        encoding: "utf-8",
        bomLength: 0,
        byteLength,
        textLengthUtf16: text.length,
        checkpointIntervalBytes: 4096,
        checkpoints: [
          { byteOffset: 0, utf16Offset: 0 },
          { byteOffset: byteLength, utf16Offset: text.length }
        ]
      }
    },
    text,
    structure: {
      rootId: "root-1",
      nodes: [
        {
          id: "root-1",
          kind: "document",
          order: 0,
          childIds: ["paragraph-1"],
          sourceRange: { startUtf16: 0, endUtf16: text.length },
          lineRange: { start: 1, end: 1 }
        },
        {
          id: "paragraph-1",
          kind: "paragraph",
          order: 1,
          parentId: "root-1",
          childIds: [],
          sourceRange: { startUtf16: 0, endUtf16: text.length, excerpt: text },
          lineRange: { start: 1, end: 1 }
        }
      ],
      readingOrder: ["paragraph-1"]
    },
    integrity: {
      reconstructionExact: true,
      coveredUnitsUtf16: text.length,
      uncoveredUnitsUtf16: 0,
      nodeCount: 2,
      blockCount: 1,
      separatorCount: 0,
      listItemCount: 0
    },
    issues: [],
    omittedIssues: 0,
    provenance: {
      reader: "readTextDocument",
      segmenter: "segmentTextDocument",
      segmenterVersion: "0.1.0"
    }
  };
}

const projectArtifact = (artifactId, payload) => ({
  artifactId,
  projectId,
  documentRevisions: {},
  payload
});
const documentArtifact = (artifactId, payload) => ({
  artifactId,
  projectId,
  documentRevisions,
  payload
});
const entityCatalog = projectArtifact("narrative.entity-catalog", {
  entities: [{
    projectId,
    id: "ana",
    kind: "character",
    canonicalName: "Ana",
    aliases: ["Anita"]
  }]
});
const snapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
  documents: [snapshot]
});
const objectCatalogArtifact = projectArtifact("narrative.object-catalog", {
  contractVersion: "1.0.0",
  objects: [{
    projectId,
    id: "key-1",
    canonicalName: "la llave antigua",
    aliases: ["la llave"]
  }]
});
const objectActionLexiconArtifact = projectArtifact("narrative.object-action-lexicon", {
  contractVersion: "1.0.0",
  entries: [{ phrase: "perdió", eventKind: "lost" }]
});
const objectContextMarkersArtifact = projectArtifact("narrative.object-event-context-markers", {
  contractVersion: "1.0.0",
  markers: [{ phrase: "no", kind: "negation" }]
});
function objectEventReviewDecisionsArtifact(decisions, options = {}) {
  return documentArtifact("narrative.object-event-review-decisions", {
    contractVersion: options.contractVersion ?? "1.0.0",
    reviewId: options.reviewId ?? "review-session-1",
    reviewerId: options.reviewerId ?? "reviewer-1",
    reviewedAt: options.reviewedAt ?? "2026-11-30T14:00:00.000Z",
    documents: options.documents ?? [{
      documentId: options.documentId ?? documentId,
      revision: options.revision ?? revision,
      decisions
    }]
  });
}

function dialogueParticipantAssignmentsArtifact(references, options = {}) {
  const assignments = options.assignments ?? [{
    id: "dialogue-participants:" + documentId + ":" + revision,
    projectId,
    documentId,
    revision,
    participantSource: options.participantSource ?? "narrator-reported",
    reviewStatus: "candidate",
    unresolvedPronounReferences: references
  }];
  return documentArtifact("narrative.dialogue-participant-assignments", {
    producer: "narrative-dialogue-participant-resolution",
    contractVersion: "1.0.0",
    documents: [{
      documentId,
      revision: options.documentRevision ?? revision,
      status: options.status ?? "complete",
      processedInterventions: options.processedInterventions ?? assignments.length,
      assignments
    }]
  });
}
function projectedDialogueParticipantAssignmentsArtifact(references, options = {}) {
  const sourceSnapshot = options.snapshot ?? snapshot;
  const sourceAssignment = {
    id: options.assignmentId ?? "dialogue-participants:" + sourceSnapshot.documentId + ":" + sourceSnapshot.revision,
    interventionCandidateId: options.interventionCandidateId ?? "intervention:" + sourceSnapshot.documentId,
    interventionKind: options.interventionKind ?? "response",
    projectId: sourceSnapshot.projectId,
    documentId: sourceSnapshot.documentId,
    revision: sourceSnapshot.revision,
    dialogueSegmentIds: [],
    speakerCandidates: [],
    addresseeCandidates: [],
    unresolvedPronounReferences: references,
    speakerStatus: "unresolved",
    addresseeStatus: "unresolved",
    participantSource: "narrator-reported",
    reviewStatus: "candidate"
  };
  const payload = adaptNarrativeDialogueParticipantResolution({
    documents: [{
      snapshot: sourceSnapshot,
      result: {
        assignments: [sourceAssignment],
        status: options.status ?? "complete",
        processedInterventions: 1
      }
    }]
  });
  return documentArtifact("narrative.dialogue-participant-assignments", payload);
}

function makePlan(requestedModuleIds, availableArtifacts, availableExternalDependencies = []) {
  return createNarrativeExecutionPlan({
    requestId: "built-in-handler-plan",
    projectId,
    documentIds: [documentId],
    documentRevisions,
    requestedModuleIds,
    availableArtifacts,
    availableExternalDependencies
  });
}


const makeBookModel = (
  documentModel,
  documentRefId = documentModel.identity.documentId,
  bookId = "book-native",
  bookRevision = 2,
  status = "complete"
) => {
  const documentNodeId =
    "document/" + projectId.length + ":" + projectId + "/" +
    bookId.length + ":" + bookId + "/r" + bookRevision + "/" +
    documentRefId.length + ":" + documentRefId + "/r" + documentModel.identity.revision;
  const rootId =
    "book/" + projectId.length + ":" + projectId + "/" +
    bookId.length + ":" + bookId + "/r" + bookRevision;
  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status,
    identity: { projectId, bookId, revision: bookRevision },
    title: "Native Book",
    structure: {
      rootId,
      nodes: [
        { id: rootId, kind: "book", order: 0, childIds: [documentNodeId] },
        {
          id: documentNodeId,
          kind: "document",
          order: 0,
          parentId: rootId,
          childIds: [],
          title: "Chapter",
          documentRef: {
            documentId: documentRefId,
            revision: documentModel.identity.revision,
            rootId: documentModel.structure.rootId,
            schemaVersion: "1.0.0",
            status: documentModel.status,
            sourceFormat: documentModel.source.sourceFormat,
            byteLength: documentModel.source.byteLength,
            textLengthUtf16: documentModel.source.textLengthUtf16
          }
        }
      ],
      readingOrder: [documentNodeId]
    },
    integrity: {
      documentCount: 1,
      containerCount: 0,
      nodeCount: 2,
      completeDocuments: documentModel.status === "complete" ? 1 : 0,
      partialDocuments: documentModel.status === "partial" ? 1 : 0
    }
  };
};

function canonicalBookInputs() {
  const model = canonicalModel();
  return {
    book: makeBookModel(model),
    documents: [{ model, language: "es" }]
  };
}

function canonicalEpubBuildResult(options = {}) {
  const epubDocumentId = "source-epub:spine:0";
  const model = canonicalModel();
  model.identity.documentId = epubDocumentId;
  const bookId = "epub-book";
  const bookRevision = 3;
  const book = makeBookModel(
    model,
    epubDocumentId,
    bookId,
    bookRevision,
    options.status === "partial" ? "partial" : "complete"
  );
  book.title = "EPUB Novel";
  const archivePath = "OPS/Text/chapter.xhtml";
  const spineTitle = text;
  book.structure.nodes[1].title = spineTitle;
  const importResult = {
    schemaVersion: "1.0.0",
    status: options.status ?? "complete",
    book,
    documents: [model],
    spineDocuments: [{
      documentId: epubDocumentId,
      spineIndex: 0,
      idref: "chapter-ref",
      manifestId: "chapter-manifest",
      href: "Text/chapter.xhtml",
      archivePath,
      mediaType: "application/xhtml+xml",
      title: spineTitle,
      titleStatus: "matched-in-text",
      titleEvidence: { startUtf16: 0, endUtf16: text.length, excerpt: spineTitle },
      startUtf16: 0,
      endUtf16: text.length,
      paragraphCount: 1,
      textDocumentRootId: model.structure.rootId,
      textLengthUtf16: text.length,
      derivedUtf8ByteLength: Buffer.byteLength(text, "utf8")
    }],
    source: {
      fileName: "novel.epub",
      mediaType: "application/epub+zip",
      byteLength: 18_432,
      sourceFormat: "epub",
      title: "EPUB Novel",
      language: "es",
      identifier: "urn:example:novel"
    },
    sourceReferences: [{
      documentId: epubDocumentId,
      startUtf16: 0,
      endUtf16: text.length,
      archivePath,
      spineIndex: 0,
      elementId: "paragraph-1",
      blockKind: "p",
      excerpt: text,
      markupStartUtf16: 12,
      markupEndUtf16: 40,
      markupOffsetUnit: "utf16"
    }],
    pageBreaks: [{
      documentId: epubDocumentId,
      textOffsetUtf16: 0,
      archivePath,
      spineIndex: 0,
      pageLabel: "1",
      elementId: "page-1",
      markupOffsetUtf16: 8,
      markupOffsetUnit: "utf16"
    }],
    interChapterSeparators: [],
    omittedNonlinearSpineItems: options.status === "partial" ? 1 : 0,
    warnings: options.status === "partial"
      ? ["Un elemento no lineal fue omitido."]
      : []
  };
  return {
    documentId: epubDocumentId,
    revisions: { [epubDocumentId]: revision },
    payload: {
      status: importResult.status,
      result: importResult
    }
  };
}

function makeCustomPlan(
  requestedModuleIds,
  documentIds,
  revisions,
  availableArtifacts,
  availableExternalDependencies = []
) {
  return createNarrativeExecutionPlan({
    requestId: "built-in-adapter-plan",
    projectId,
    documentIds,
    documentRevisions: revisions,
    requestedModuleIds,
    availableArtifacts,
    availableExternalDependencies
  });
}


function historicalSnapshot(documentId, text, revision = 1) {
  return {
    projectId,
    documentId,
    revision,
    language: "es",
    text,
    sourceFormat: "txt"
  };
}

function approvedProfileArtifact(entityId, source, label, reviewId = "review:" + entityId) {
  const start = source.text.indexOf(label);
  assert.notEqual(start, -1);
  return projectArtifact("review.reviewed-descriptive-profiles", {
    profiles: [{
      entityId,
      labels: [{
        text: label,
        sourceEvidence: {
          documentId: source.documentId,
          revision: source.revision,
          start,
          end: start + label.length,
          excerpt: label
        },
        review: {
          status: "approved",
          reviewId,
          reviewedAt: 1_800_000_000_000
        }
      }]
    }]
  });
}

function reviewedProfilePlan(target, sourceSnapshots, profilesArtifact, entities = entityCatalog) {
  return makePlan(
    ["reviewed-descriptive-references"],
    [
      documentArtifact("narrative.document-snapshot-set", { documents: [target] }),
      entities,
      profilesArtifact,
      projectArtifact("narrative.source-snapshots", { documents: sourceSnapshots })
    ],
    ["human-review-records-and-source-snapshots"]
  );
}

function now() {
  let value = 0;
  return () => value++;
}

test("discovers exact repeated sentences and emits revision-bound evidence", () => {
  const repeatedText = "Ana encontró la llave antigua. Ana encontró la llave antigua.";
  const result = discoverVerbatimAssertionRecurrence({
    snapshot: { ...snapshot, text: repeatedText }
  });
  assert.equal(result.status, "complete");
  assert.equal(result.references.length, 2);
  assert.equal(result.references[0].relation, "initial");
  assert.equal(result.references[1].relation, "repetition");
  for (const reference of result.references) {
    const evidence = reference.evidence;
    assert.equal(repeatedText.slice(evidence.start, evidence.end), evidence.excerpt);
    assert.equal(evidence.projectId, projectId);
    assert.equal(evidence.documentId, documentId);
    assert.equal(evidence.revision, revision);
  }
});

test("does not equate paraphrases with verbatim assertion recurrence", () => {
  const result = discoverVerbatimAssertionRecurrence({
    snapshot: {
      ...snapshot,
      text: "Ana encontró la llave antigua. Ana descubrió una llave vieja."
    }
  });
  assert.equal(result.references.length, 0);
  assert.equal(result.status, "complete");
});

test("runs assertion recurrence as a first-party artifact-producing handler", async () => {
  const repeatedSnapshot = {
    ...snapshot,
    text: "Ana encontró la llave antigua. Ana encontró la llave antigua."
  };
  const input = documentArtifact("narrative.document-snapshot-set", {
    documents: [repeatedSnapshot]
  });
  const result = await executeNarrativeExecutionPlan({
    executionId: "assertion-recurrence-execution",
    plan: makePlan(["assertion-recurrence"], [input]),
    initialArtifacts: [input],
    handlers: getBuiltInNarrativeHandlers(["assertion-recurrence"]),
    now: now()
  });
  assert.equal(result.status, "complete");
  const artifact = result.artifacts.find(item =>
    item.artifactId === "narrative.assertion-recurrence-candidates"
  );
  assert.ok(artifact);
  const discovery = artifact.payload.documents[0].assertionDiscovery;
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.references.length, 2);
});

test("executes object-action discovery through its registered first-party DAG handler", async () => {
  const source = { ...snapshot, text: "Ana perdió la llave antigua." };
  const inputSnapshot = documentArtifact("narrative.document-snapshot-set", { documents: [source] });
  const plan = makePlan(["object-event-mentions"], [
    inputSnapshot, objectCatalogArtifact, objectActionLexiconArtifact, objectContextMarkersArtifact
  ]);
  assert.equal(plan.status, "schedulable");
  assert.deepEqual(plan.includedModuleIds, ["object-event-mentions"]);
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-mentions-dag",
    plan,
    initialArtifacts: [inputSnapshot, objectCatalogArtifact, objectActionLexiconArtifact, objectContextMarkersArtifact],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete");
  const artifact = run.artifacts.find(item => item.artifactId === "narrative.object-event-mention-discoveries");
  assert.ok(artifact);
  assert.equal(artifact.producedBy, "object-event-mentions");
  assert.equal(artifact.payload.contractVersion, "1.0.0");
  assert.equal(artifact.payload.documents.length, 1);
  const entry = artifact.payload.documents[0];
  assert.equal(entry.documentId, documentId);
  assert.equal(entry.revision, revision);
  assert.equal(entry.discovery.status, "complete");
  assert.equal(entry.discovery.candidates.length, 1);
  const candidate = entry.discovery.candidates[0];
  assert.equal(candidate.objectId, "key-1");
  assert.equal(candidate.eventKind, "lost");
  assert.equal(candidate.status, "review-required");
  assert.equal(source.text.slice(candidate.evidence.start, candidate.evidence.end), candidate.evidence.excerpt);
});

test("does not publish a complete object-discovery artifact when its candidate budget truncates", async () => {
  const source = { ...snapshot, text: "Ana perdió la llave antigua. Ana perdió la llave antigua." };
  const inputSnapshot = documentArtifact("narrative.document-snapshot-set", { documents: [source] });
  const plan = createNarrativeExecutionPlan({
    requestId: "object-event-budget-plan",
    projectId,
    documentIds: [documentId],
    documentRevisions,
    requestedModuleIds: ["object-event-mentions"],
    availableArtifacts: [inputSnapshot, objectCatalogArtifact, objectActionLexiconArtifact, objectContextMarkersArtifact],
    budgetOverrides: { "object-event-mentions": { candidates: 1 } }
  });
  assert.equal(plan.status, "schedulable");
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-budget-run",
    plan,
    initialArtifacts: [inputSnapshot, objectCatalogArtifact, objectActionLexiconArtifact, objectContextMarkersArtifact],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.ok(run.stages[0].warnings.length > 0);
  assert.ok(run.stages[0].omissions.length > 0);
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.object-event-mention-discoveries"
  ), false);
});

test("rejects object catalogs whose entries cross project boundaries", async () => {
  const foreignCatalog = projectArtifact("narrative.object-catalog", {
    contractVersion: "1.0.0",
    objects: [{ projectId: "other-project", id: "key-foreign", canonicalName: "la llave" }]
  });
  const plan = makePlan(["object-event-mentions"], [
    snapshotArtifact, foreignCatalog, objectActionLexiconArtifact, objectContextMarkersArtifact
  ]);
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-foreign-catalog",
    plan,
    initialArtifacts: [snapshotArtifact, foreignCatalog, objectActionLexiconArtifact, objectContextMarkersArtifact],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /otro proyecto/u);
});

test("rejects object discovery input artifacts with an unsupported contract version", async () => {
  const malformedLexicon = projectArtifact("narrative.object-action-lexicon", {
    contractVersion: "2.0.0",
    entries: [{ phrase: "perdió", eventKind: "lost" }]
  });
  const plan = makePlan(["object-event-mentions"], [
    snapshotArtifact, objectCatalogArtifact, malformedLexicon, objectContextMarkersArtifact
  ]);
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-wrong-contract",
    plan,
    initialArtifacts: [snapshotArtifact, objectCatalogArtifact, malformedLexicon, objectContextMarkersArtifact],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /versión del contrato del léxico/u);
});

test("applies the candidate budget across documents and names documents not processed after exhaustion", async () => {
  const firstDocument = { ...snapshot, text: "Ana perdió la llave antigua." };
  const secondDocument = {
    ...snapshot,
    documentId: "chapter-2",
    revision: revision + 1,
    text: "Ana perdió la llave antigua."
  };
  const documentRevisionsForRun = {
    [firstDocument.documentId]: firstDocument.revision,
    [secondDocument.documentId]: secondDocument.revision
  };
  const multiDocumentSnapshotArtifact = {
    artifactId: "narrative.document-snapshot-set",
    projectId,
    documentRevisions: documentRevisionsForRun,
    payload: { documents: [firstDocument, secondDocument] }
  };
  const plan = createNarrativeExecutionPlan({
    requestId: "object-event-multi-document-budget-plan",
    projectId,
    documentIds: [firstDocument.documentId, secondDocument.documentId],
    documentRevisions: documentRevisionsForRun,
    requestedModuleIds: ["object-event-mentions"],
    availableArtifacts: [
      multiDocumentSnapshotArtifact,
      objectCatalogArtifact,
      objectActionLexiconArtifact,
      objectContextMarkersArtifact
    ],
    budgetOverrides: { "object-event-mentions": { candidates: 1 } }
  });
  assert.equal(plan.status, "schedulable");
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-multi-document-budget-run",
    plan,
    initialArtifacts: [
      multiDocumentSnapshotArtifact,
      objectCatalogArtifact,
      objectActionLexiconArtifact,
      objectContextMarkersArtifact
    ],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.ok(run.stages[0].warnings.length > 0);
  assert.ok(run.stages[0].omissions.some(item => item.includes(secondDocument.documentId)));
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.object-event-mention-discoveries"
  ), false);
});

test("runs explicit object-event review from a same-run discovery and versioned caller decisions", async () => {
  const source = { ...snapshot, text: "Ana perdió la llave antigua." };
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects: objectCatalogArtifact.payload.objects,
    actionLexicon: objectActionLexiconArtifact.payload.entries,
    contextMarkers: objectContextMarkersArtifact.payload.markers
  });
  const candidate = discovery.candidates[0];
  assert.ok(candidate);
  const sourceArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [source]
  });
  const decisionsArtifact = objectEventReviewDecisionsArtifact([{
    candidateId: candidate.candidateId,
    outcome: "confirmed",
    timelineId: "main",
    chronologyOrder: 12
  }]);
  const availableArtifacts = [
    sourceArtifact,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact,
    decisionsArtifact
  ];
  const plan = makePlan(["object-event-review"], availableArtifacts);
  assert.equal(plan.status, "schedulable");
  assert.deepEqual(plan.includedModuleIds, ["object-event-mentions", "object-event-review"]);
  const reviewStage = plan.stages.find(item => item.moduleId === "object-event-review");
  assert.ok(reviewStage);
  assert.deepEqual(reviewStage.executionPrerequisites, ["object-event-mentions"]);
  assert.equal(
    reviewStage.artifactProviders["narrative.object-event-mention-discoveries"],
    "object-event-mentions"
  );

  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-review-dag",
    plan,
    initialArtifacts: availableArtifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete");
  const discoveries = run.artifacts.find(item =>
    item.artifactId === "narrative.object-event-mention-discoveries"
  );
  assert.equal(discoveries?.producedBy, "object-event-mentions");
  const reviewed = run.artifacts.find(item => item.artifactId === "narrative.object-event-reviews");
  assert.ok(reviewed);
  assert.equal(reviewed.producedBy, "object-event-review");
  assert.equal(reviewed.payload.contractVersion, "1.0.0");
  assert.equal(reviewed.payload.reviewId, "review-session-1");
  assert.equal(reviewed.payload.reviewerId, "reviewer-1");
  assert.equal(reviewed.payload.reviewedAt, "2026-11-30T14:00:00.000Z");
  const entry = reviewed.payload.documents[0];
  assert.equal(entry.documentId, documentId);
  assert.equal(entry.revision, revision);
  assert.deepEqual(entry.decisions.map(decision => ({ ...decision })), [{
    candidateId: candidate.candidateId,
    outcome: "confirmed",
    timelineId: "main",
    chronologyOrder: 12
  }]);
  assert.equal(entry.review.confirmedCount, 1);
  assert.equal(entry.review.batch.supportedCount, 1);
  assert.equal(entry.review.batch.events[0].status, "supported");
  assert.equal(source.text.slice(
    entry.review.batch.events[0].evidence.start,
    entry.review.batch.events[0].evidence.end
  ), entry.review.batch.events[0].evidence.excerpt);
});

test("keeps empty decisions pending and rejected decisions outside the confirmed event batch", async () => {
  const source = { ...snapshot, text: "Ana perdió la llave antigua." };
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects: objectCatalogArtifact.payload.objects,
    actionLexicon: objectActionLexiconArtifact.payload.entries,
    contextMarkers: []
  });
  const candidateId = discovery.candidates[0].candidateId;
  const sourceArtifact = documentArtifact("narrative.document-snapshot-set", { documents: [source] });
  const execute = async (decisions, executionId) => {
    const artifacts = [
      sourceArtifact,
      objectCatalogArtifact,
      objectActionLexiconArtifact,
      objectContextMarkersArtifact,
      objectEventReviewDecisionsArtifact(decisions)
    ];
    const plan = makePlan(["object-event-review"], artifacts);
    return executeNarrativeExecutionPlan({
      executionId,
      plan,
      initialArtifacts: artifacts,
      handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
      now: now()
    });
  };
  const pending = await execute([], "object-event-empty-review");
  assert.equal(pending.status, "complete");
  const pendingReview = pending.artifacts.find(item =>
    item.artifactId === "narrative.object-event-reviews"
  ).payload.documents[0].review;
  assert.equal(pendingReview.pendingCount, 1);
  assert.equal(pendingReview.batch.events.length, 0);

  const rejected = await execute([{
    candidateId,
    outcome: "rejected"
  }], "object-event-rejected-review");
  assert.equal(rejected.status, "complete");
  const rejectedReview = rejected.artifacts.find(item =>
    item.artifactId === "narrative.object-event-reviews"
  ).payload.documents[0].review;
  assert.equal(rejectedReview.rejectedCount, 1);
  assert.equal(rejectedReview.batch.supportedCount, 0);
  assert.deepEqual(rejectedReview.rejectedCandidateIds, [candidateId]);
});

test("rejects stale or unknown review candidate IDs instead of confirming an event", async () => {
  const source = { ...snapshot, text: "Ana perdió la llave antigua." };
  const sourceArtifact = documentArtifact("narrative.document-snapshot-set", { documents: [source] });
  const artifacts = [
    sourceArtifact,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact,
    objectEventReviewDecisionsArtifact([{
      candidateId: "candidate-from-an-older-revision",
      outcome: "confirmed",
      timelineId: "main",
      chronologyOrder: 1
    }])
  ];
  const plan = makePlan(["object-event-review"], artifacts);
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-stale-review",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages.find(item => item.moduleId === "object-event-review").status, "failed");
  assert.match(run.stages.find(item => item.moduleId === "object-event-review").error, /desconocido o decisiones duplicadas/u);
  assert.equal(run.artifacts.some(item => item.artifactId === "narrative.object-event-reviews"), false);
});

test("does not promote an ambiguous candidate through the DAG review handler", async () => {
  const source = { ...snapshot, text: "Ana no perdió la llave antigua." };
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects: objectCatalogArtifact.payload.objects,
    actionLexicon: objectActionLexiconArtifact.payload.entries,
    contextMarkers: objectContextMarkersArtifact.payload.markers
  });
  assert.equal(discovery.candidates[0].status, "ambiguous");
  const artifacts = [
    documentArtifact("narrative.document-snapshot-set", { documents: [source] }),
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact,
    objectEventReviewDecisionsArtifact([{
      candidateId: discovery.candidates[0].candidateId,
      outcome: "confirmed",
      timelineId: "main",
      chronologyOrder: 1
    }])
  ];
  const plan = makePlan(["object-event-review"], artifacts);
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-ambiguous-review",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages.find(item => item.moduleId === "object-event-review").status, "failed");
  assert.match(run.stages.find(item => item.moduleId === "object-event-review").error, /candidato ambiguo/u);
  assert.equal(run.artifacts.some(item => item.artifactId === "narrative.object-event-reviews"), false);
});

test("rejects caller-supplied discovery artifacts instead of using them as review evidence", async () => {
  const source = { ...snapshot, text: "Ana perdió la llave antigua." };
  const genuineDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects: objectCatalogArtifact.payload.objects,
    actionLexicon: objectActionLexiconArtifact.payload.entries,
    contextMarkers: []
  });
  const callerDiscoveryArtifact = documentArtifact("narrative.object-event-mention-discoveries", {
    contractVersion: "1.0.0",
    documents: [{ documentId, revision, discovery: genuineDiscovery }]
  });
  const artifacts = [
    documentArtifact("narrative.document-snapshot-set", { documents: [source] }),
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact,
    callerDiscoveryArtifact,
    objectEventReviewDecisionsArtifact([])
  ];
  const plan = makePlan(["object-event-review"], artifacts);
  assert.equal(plan.status, "schedulable");
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-caller-discovery",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages.find(item => item.moduleId === "object-event-review").status, "failed");
  assert.match(run.stages.find(item => item.moduleId === "object-event-review").error, /misma ejecución/u);
  assert.equal(run.artifacts.some(item => item.artifactId === "narrative.object-event-reviews"), false);
});

test("rejects review decision artifacts with stale revisions and invalid reviewer timestamps", async () => {
  const sourceArtifact = snapshotArtifact;
  const stale = objectEventReviewDecisionsArtifact([], { revision: revision - 1 });
  const artifacts = [
    sourceArtifact,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact,
    stale
  ];
  const plan = makePlan(["object-event-review"], artifacts);
  const staleRun = await executeNarrativeExecutionPlan({
    executionId: "object-event-stale-review-revision",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(staleRun.status, "partial");
  assert.equal(staleRun.stages.find(item => item.moduleId === "object-event-review").status, "failed");
  assert.match(staleRun.stages.find(item => item.moduleId === "object-event-review").error, /otra revisión/u);

  const invalidTimestamp = objectEventReviewDecisionsArtifact([], {
    reviewedAt: "not-a-timestamp"
  });
  const timestampArtifacts = [
    sourceArtifact,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact,
    invalidTimestamp
  ];
  const timestampPlan = makePlan(["object-event-review"], timestampArtifacts);
  const timestampRun = await executeNarrativeExecutionPlan({
    executionId: "object-event-invalid-review-time",
    plan: timestampPlan,
    initialArtifacts: timestampArtifacts,
    handlers: getBuiltInNarrativeHandlers(timestampPlan.includedModuleIds),
    now: now()
  });
  assert.equal(timestampRun.status, "partial");
  assert.equal(timestampRun.stages.find(item => item.moduleId === "object-event-review").status, "failed");
  assert.match(timestampRun.stages.find(item => item.moduleId === "object-event-review").error, /fecha de revisión/u);
});

test("returns partial without a review artifact when the aggregate decision budget is exceeded", async () => {
  const source = {
    ...snapshot,
    text: "Ana perdió la llave antigua. Ana perdió la llave antigua."
  };
  const discovery = discoverNarrativeObjectEventMentions({
    snapshot: source,
    objects: objectCatalogArtifact.payload.objects,
    actionLexicon: objectActionLexiconArtifact.payload.entries,
    contextMarkers: []
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 2);
  const decisions = discovery.candidates.map((candidate, index) => ({
    candidateId: candidate.candidateId,
    outcome: "confirmed",
    timelineId: "main",
    chronologyOrder: index + 1
  }));
  const artifacts = [
    documentArtifact("narrative.document-snapshot-set", { documents: [source] }),
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact,
    objectEventReviewDecisionsArtifact(decisions)
  ];
  const plan = createNarrativeExecutionPlan({
    requestId: "object-event-review-decision-budget",
    projectId,
    documentIds: [documentId],
    documentRevisions,
    requestedModuleIds: ["object-event-review"],
    availableArtifacts: artifacts,
    budgetOverrides: { "object-event-review": { decisions: 1 } }
  });
  assert.equal(plan.status, "schedulable");
  const run = await executeNarrativeExecutionPlan({
    executionId: "object-event-review-decision-budget-run",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  const reviewStage = run.stages.find(item => item.moduleId === "object-event-review");
  assert.equal(reviewStage.status, "partial");
  assert.ok(reviewStage.warnings.length > 0);
  assert.ok(reviewStage.omissions.length > 0);
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.object-event-reviews"
  ), false);
});

test("executes agent-action-object relations with exact same-run evidence and source candidate IDs", async () => {
  const source = { ...snapshot, text: "Ana perdió la llave antigua y sonrió." };
  const sourceArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [source]
  });
  const artifacts = [
    sourceArtifact,
    entityCatalog,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact
  ];
  const plan = makePlan(["action-relation-candidates"], artifacts);
  assert.equal(plan.status, "schedulable");
  assert.ok(plan.includedModuleIds.includes("object-event-mentions"));
  assert.ok(plan.includedModuleIds.includes("shared-subject-candidates"));
  assert.ok(plan.includedModuleIds.includes("action-relation-candidates"));
  const relationStage = plan.stages.find(item => item.moduleId === "action-relation-candidates");
  assert.ok(relationStage);
  assert.equal(
    relationStage.artifactProviders["narrative.object-event-mention-discoveries"],
    "object-event-mentions"
  );
  assert.equal(
    relationStage.artifactProviders["narrative.shared-subject-discoveries"],
    "shared-subject-candidates"
  );

  const run = await executeNarrativeExecutionPlan({
    executionId: "action-relations-same-run",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete", JSON.stringify(run));
  const objectDiscoveries = run.artifacts.find(item =>
    item.artifactId === "narrative.object-event-mention-discoveries"
  );
  const sharedDiscoveries = run.artifacts.find(item =>
    item.artifactId === "narrative.shared-subject-discoveries"
  );
  const relationArtifact = run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-candidates"
  );
  assert.equal(objectDiscoveries?.producedBy, "object-event-mentions");
  assert.equal(sharedDiscoveries?.producedBy, "shared-subject-candidates");
  assert.equal(sharedDiscoveries?.payload.contractVersion, "1.0.0");
  assert.equal(relationArtifact?.producedBy, "action-relation-candidates");
  assert.equal(relationArtifact?.payload.contractVersion, "1.0.0");

  const objectCandidate = objectDiscoveries.payload.documents[0].discovery.candidates[0];
  const sharedFinding = sharedDiscoveries.payload.documents[0].discovery.findings[0];
  const discovery = relationArtifact.payload.documents[0].discovery;
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 1);
  const relation = discovery.candidates[0];
  assert.equal(relation.kind, "narrative-action-relation");
  assert.equal(relation.status, "candidate");
  assert.equal(relation.value.status, "review-required");
  assert.deepEqual(relation.value.agentEntityIds, ["ana"]);
  assert.equal(relation.value.objectId, "key-1");
  assert.equal(relation.value.objectEventCandidateId, objectCandidate.candidateId);
  assert.equal(relation.value.sharedSubjectFindingId, sharedFinding.id);
  for (const evidence of relation.evidence) {
    assert.equal(source.text.slice(evidence.start, evidence.end), evidence.excerpt);
  }
  assert.notEqual(relation.value.status, "supported");
});

test("does not attribute an object action to a character mentioned only in another sentence", async () => {
  const source = {
    ...snapshot,
    text: "Ana miró el jardín. Bruno perdió la llave antigua."
  };
  const artifacts = [
    documentArtifact("narrative.document-snapshot-set", { documents: [source] }),
    entityCatalog,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact
  ];
  const plan = makePlan(["action-relation-candidates"], artifacts);
  const run = await executeNarrativeExecutionPlan({
    executionId: "action-relations-no-proximity-agent",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete", JSON.stringify(run));
  const relation = run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-candidates"
  ).payload.documents[0].discovery;
  assert.equal(relation.candidates.length, 0);
  assert.equal(relation.unmatchedObjectActionCandidates, 1);
  assert.ok(relation.warnings.some(item => /no se atribuyó agente/u.test(item)));
});

test("preserves ambiguity from repeated object-action mentions in the relation stage", async () => {
  const source = {
    ...snapshot,
    text: "Ana perdió la llave antigua y perdió la llave antigua y sonrió."
  };
  const multipleActionLexicon = projectArtifact("narrative.object-action-lexicon", {
    contractVersion: "1.0.0",
    entries: [{ phrase: "perdió", eventKind: "lost" }]
  });
  const artifacts = [
    documentArtifact("narrative.document-snapshot-set", { documents: [source] }),
    entityCatalog,
    objectCatalogArtifact,
    multipleActionLexicon,
    objectContextMarkersArtifact
  ];
  const plan = makePlan(["action-relation-candidates"], artifacts);
  const run = await executeNarrativeExecutionPlan({
    executionId: "action-relations-upstream-ambiguity",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete", JSON.stringify(run));
  const objectDiscovery = run.artifacts.find(item =>
    item.artifactId === "narrative.object-event-mention-discoveries"
  ).payload.documents[0].discovery;
  assert.equal(objectDiscovery.candidates.length >= 2, true);
  assert.ok(objectDiscovery.candidates.every(item => item.status === "ambiguous"));
  const discovery = run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-candidates"
  ).payload.documents[0].discovery;
  assert.ok(discovery.candidates.length >= 1);
  assert.ok(discovery.candidates.every(item => item.status === "ambiguous"));
  assert.ok(discovery.candidates.every(item => item.value.status === "ambiguous"));
});

test("suppresses relation artifacts when the per-document candidate budget truncates matches", async () => {
  const source = {
    ...snapshot,
    text: "Ana perdió la llave antigua y sonrió. Ana perdió la llave antigua y sonrió."
  };
  const artifacts = [
    documentArtifact("narrative.document-snapshot-set", { documents: [source] }),
    entityCatalog,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact
  ];
  const plan = createNarrativeExecutionPlan({
    requestId: "action-relation-budget",
    projectId,
    documentIds: [documentId],
    documentRevisions,
    requestedModuleIds: ["action-relation-candidates"],
    availableArtifacts: artifacts,
    budgetOverrides: { "action-relation-candidates": { candidates: 1 } }
  });
  assert.equal(plan.status, "schedulable");
  const run = await executeNarrativeExecutionPlan({
    executionId: "action-relation-budget-run",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  const stage = run.stages.find(item => item.moduleId === "action-relation-candidates");
  assert.equal(stage.status, "partial");
  assert.ok(stage.warnings.length > 0);
  assert.ok(stage.omissions.length > 0);
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-candidates"
  ), false);
});

test("applies the relation candidate budget cumulatively across documents", async () => {
  const firstDocument = {
    ...snapshot,
    text: "Ana perdió la llave antigua y sonrió."
  };
  const secondDocument = {
    ...snapshot,
    documentId: "chapter-2",
    revision: revision + 1,
    text: "Ana perdió la llave antigua y sonrió."
  };
  const revisions = {
    [firstDocument.documentId]: firstDocument.revision,
    [secondDocument.documentId]: secondDocument.revision
  };
  const multiSnapshot = {
    artifactId: "narrative.document-snapshot-set",
    projectId,
    documentRevisions: revisions,
    payload: { documents: [firstDocument, secondDocument] }
  };
  const artifacts = [
    multiSnapshot,
    entityCatalog,
    objectCatalogArtifact,
    objectActionLexiconArtifact,
    objectContextMarkersArtifact
  ];
  const plan = createNarrativeExecutionPlan({
    requestId: "action-relation-multi-document-budget",
    projectId,
    documentIds: [firstDocument.documentId, secondDocument.documentId],
    documentRevisions: revisions,
    requestedModuleIds: ["action-relation-candidates"],
    availableArtifacts: artifacts,
    budgetOverrides: { "action-relation-candidates": { candidates: 1 } }
  });
  assert.equal(plan.status, "schedulable");
  const run = await executeNarrativeExecutionPlan({
    executionId: "action-relation-multi-document-budget-run",
    plan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  const stage = run.stages.find(item => item.moduleId === "action-relation-candidates");
  assert.equal(stage.status, "partial");
  assert.ok(stage.omissions.some(item => item.includes(secondDocument.documentId)));
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-candidates"
  ), false);
});

test("publishes twenty-two first-party handlers and identifies the separate host-injected audit handler", () => {
  const ids = getBuiltInNarrativeHandlerModuleIds();
  assert.deepEqual(ids, [
    "canonical-document-adapter",
    "canonical-book-adapter",
    "canonical-epub-import-adapter",
    "entity-mentions",
    "descriptive-mentions",
    "reviewed-descriptive-references",
    "pronoun-antecedents",
    "relative-clause-candidates",
    "shared-subject-candidates",
    "verbal-ellipsis-candidates",
    "implicit-subject-candidates",
    "assertion-recurrence",
    "object-event-mentions",
    "object-event-review",
    "object-event-graph-projection",
    "object-event-graph-aggregation",
    "action-relation-candidates",
    "action-relation-review",
    "action-relation-graph-projection",
    "action-relation-graph-aggregation",
    "action-relation-graph-history",
    "source-surface-acquisition"
  ]);
  assert.equal(Object.isFrozen(ids), true);
  assert.equal(NARRATIVE_BUILT_IN_HANDLER_SET_VERSION, "0.12.0");
  assert.deepEqual(
    [...ids].sort(),
    getNarrativeModuleRegistry().map(module => module.id).filter(id => id !== "domain-extraction-audit").sort()
  );
  assert.deepEqual(getUnavailableBuiltInNarrativeHandlerModuleIds(), ["domain-extraction-audit"]);
});

test("returns only handlers explicitly requested and rejects unsupported modules", () => {
  const handlers = getBuiltInNarrativeHandlers(["entity-mentions", "pronoun-antecedents"]);
  assert.deepEqual(Object.keys(handlers), ["entity-mentions", "pronoun-antecedents"]);
  assert.equal(typeof handlers["entity-mentions"], "function");
  assert.equal(typeof handlers["pronoun-antecedents"], "function");
  assert.equal(Object.isFrozen(handlers), true);
  assert.equal(
    typeof getBuiltInNarrativeHandlers(["reviewed-descriptive-references"])["reviewed-descriptive-references"],
    "function"
  );
  assert.throws(
    () => getBuiltInNarrativeHandlers(["entity-mentions", "entity-mentions"]),
    /duplicados/u
  );
  assert.throws(
    () => getBuiltInNarrativeHandlers(["not-registered"]),
    /no registrado/u
  );
});



test("runs pronoun antecedent candidates from narrator-reported participant assignments", async () => {
  const pronounText = "Ana llegó. Ella dijo que Bruno volvería.";
  const pronounSnapshot = { ...snapshot, text: pronounText };
  const start = pronounText.indexOf("Ella");
  const references = [{
    role: "speaker",
    pronoun: "Ella",
    evidence: {
      documentId,
      revision,
      start,
      end: start + "Ella".length,
      excerpt: "Ella"
    },
    resolutionStatus: "unresolved"
  }];
  const assignmentsArtifact = projectedDialogueParticipantAssignmentsArtifact(references, {
    snapshot: pronounSnapshot
  });
  assert.equal(NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ADAPTER_VERSION, "0.2.2");
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [pronounSnapshot]
  });
  const plan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  assert.equal(plan.status, "schedulable");

  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-pronoun-antecedents",
    plan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });

  assert.equal(run.status, "complete");
  const output = run.artifacts.find(item =>
    item.artifactId === "narrative.pronoun-antecedent-candidates"
  );
  assert.ok(output);
  assert.equal(output.producedBy, "pronoun-antecedents");
  const finding = output.payload.documents[0].findings[0];
  assert.equal(finding.value.role, "speaker");
  assert.equal(finding.value.pronoun, "Ella");
  assert.equal(finding.value.candidateStatus, "single-candidate");
  assert.equal(finding.value.resolutionStatus, "not-confirmed");
  assert.equal(finding.value.candidates[0].entityId, "ana");
  assert.equal(finding.value.candidates[0].grammaticalCompatibility, "not-assessed");
  assert.equal(pronounText.slice(finding.value.pronounEvidence.start, finding.value.pronounEvidence.end), "Ella");
});

test("blocks pronoun antecedent planning without dialogue participant resolution", () => {
  const pronounText = "Ana llegó. Ella dijo que Bruno volvería.";
  const pronounSnapshot = { ...snapshot, text: pronounText };
  const start = pronounText.indexOf("Ella");
  const assignmentsArtifact = dialogueParticipantAssignmentsArtifact([{
    role: "speaker",
    pronoun: "Ella",
    evidence: { documentId, revision, start, end: start + 4, excerpt: "Ella" },
    resolutionStatus: "unresolved"
  }]);
  const plan = makePlan(
    ["pronoun-antecedents"],
    [
      documentArtifact("narrative.document-snapshot-set", { documents: [pronounSnapshot] }),
      entityCatalog,
      assignmentsArtifact
    ]
  );
  assert.equal(plan.status, "blocked");
  assert.deepEqual(plan.stages[0].missingExternalDependencies, [
    "narrative-dialogue-participant-resolution"
  ]);
});

test("rejects pronoun evidence from a stale document revision", async () => {
  const pronounText = "Ana llegó. Ella dijo que Bruno volvería.";
  const pronounSnapshot = { ...snapshot, text: pronounText };
  const start = pronounText.indexOf("Ella");
  const assignmentsArtifact = dialogueParticipantAssignmentsArtifact([{
    role: "speaker",
    pronoun: "Ella",
    evidence: {
      documentId,
      revision: revision - 1,
      start,
      end: start + 4,
      excerpt: "Ella"
    },
    resolutionStatus: "unresolved"
  }]);
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [pronounSnapshot]
  });
  const plan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "stale-pronoun-evidence",
    plan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /evidencia pronominal no coincide/u);
});

test("does not publish pronoun antecedents when the assessment budget truncates a document", async () => {
  const pronounText = "Ana llegó. Ella dijo que volvería. Ella respondió.";
  const pronounSnapshot = { ...snapshot, text: pronounText };
  const references = ["Ella", "Ella"].map((pronoun, index) => {
    const start = index === 0 ? pronounText.indexOf(pronoun) : pronounText.lastIndexOf(pronoun);
    return {
      role: "speaker",
      pronoun,
      evidence: {
        documentId,
        revision,
        start,
        end: start + pronoun.length,
        excerpt: pronoun
      },
      resolutionStatus: "unresolved"
    };
  });
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [pronounSnapshot]
  });
  const assignmentsArtifact = dialogueParticipantAssignmentsArtifact(references);
  const plan = createNarrativeExecutionPlan({
    requestId: "pronoun-budget-plan",
    projectId,
    documentIds: [documentId],
    documentRevisions,
    requestedModuleIds: ["pronoun-antecedents"],
    availableArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    budgetOverrides: { "pronoun-antecedents": { assessments: 1 } }
  });
  assert.equal(plan.status, "schedulable");

  const run = await executeNarrativeExecutionPlan({
    executionId: "pronoun-budget-partial",
    plan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.pronoun-antecedent-candidates"
  ), false);
});

test("rejects pronoun spans from assignments that are not narrator-reported", async () => {
  const pronounText = "Ana llegó. Ella dijo que Bruno volvería.";
  const start = pronounText.indexOf("Ella");
  const snapshotForRun = { ...snapshot, text: pronounText };
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [snapshotForRun]
  });
  const assignmentsArtifact = dialogueParticipantAssignmentsArtifact([{
    role: "speaker",
    pronoun: "Ella",
    evidence: { documentId, revision, start, end: start + 4, excerpt: "Ella" },
    resolutionStatus: "unresolved"
  }], { participantSource: "direct-dialogue" });
  const plan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "wrong-pronoun-assignment-source",
    plan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /Solo las asignaciones de discurso referido/u);
});

test("does not publish participant assignments when the upstream producer reaches its limit", async () => {
  const pronounText = "Ana llegó. Ella dijo que Bruno volvería.";
  const start = pronounText.indexOf("Ella");
  const snapshotForRun = { ...snapshot, text: pronounText };
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [snapshotForRun]
  });
  const assignmentsArtifact = projectedDialogueParticipantAssignmentsArtifact([{
    role: "speaker",
    pronoun: "Ella",
    evidence: { documentId, revision, start, end: start + 4, excerpt: "Ella" },
    resolutionStatus: "unresolved"
  }], { snapshot: snapshotForRun, status: "limit-reached" });
  const plan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "upstream-participant-limit",
    plan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.pronoun-antecedent-candidates"
  ), false);
});

test("rejects duplicate pronoun spans across upstream participant assignments", async () => {
  const pronounText = "Ana llegó. Ella dijo que Bruno volvería.";
  const start = pronounText.indexOf("Ella");
  const snapshotForRun = { ...snapshot, text: pronounText };
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [snapshotForRun]
  });
  const reference = {
    role: "speaker",
    pronoun: "Ella",
    evidence: { documentId, revision, start, end: start + 4, excerpt: "Ella" },
    resolutionStatus: "unresolved"
  };
  const assignmentsArtifact = dialogueParticipantAssignmentsArtifact([], {
    assignments: [
      {
        id: "participant-assignment-a",
        projectId,
        documentId,
        revision,
        participantSource: "narrator-reported",
        reviewStatus: "candidate",
        unresolvedPronounReferences: [reference]
      },
      {
        id: "participant-assignment-b",
        projectId,
        documentId,
        revision,
        participantSource: "narrator-reported",
        reviewStatus: "candidate",
        unresolvedPronounReferences: [reference]
      }
    ]
  });
  const plan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "duplicate-pronoun-span",
    plan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /repite un span pronominal/u);
});

test("rejects participant assignment envelopes with unknown versions or stale document identity", async () => {
  const pronounText = "Ana llegó. Ella dijo que Bruno volvería.";
  const start = pronounText.indexOf("Ella");
  const pronounSnapshot = { ...snapshot, text: pronounText };
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [pronounSnapshot]
  });
  const validAssignments = dialogueParticipantAssignmentsArtifact([{
    role: "speaker",
    pronoun: "Ella",
    evidence: { documentId, revision, start, end: start + 4, excerpt: "Ella" },
    resolutionStatus: "unresolved"
  }]);

  const wrongVersionArtifact = documentArtifact("narrative.dialogue-participant-assignments", {
    ...validAssignments.payload,
    contractVersion: "9.9.9"
  });
  const versionPlan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, wrongVersionArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  const wrongVersionRun = await executeNarrativeExecutionPlan({
    executionId: "wrong-participant-contract-version",
    plan: versionPlan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, wrongVersionArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(versionPlan.includedModuleIds),
    now: now()
  });
  assert.equal(wrongVersionRun.status, "failed");
  assert.match(wrongVersionRun.stages[0].error, /productor o la versión del contrato/u);

  const stalePayload = JSON.parse(JSON.stringify(validAssignments.payload));
  stalePayload.documents[0].revision = revision - 1;
  const staleDocumentArtifact = documentArtifact(
    "narrative.dialogue-participant-assignments",
    stalePayload
  );
  const stalePlan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, staleDocumentArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  const staleRun = await executeNarrativeExecutionPlan({
    executionId: "stale-participant-assignment-document",
    plan: stalePlan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, staleDocumentArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(stalePlan.includedModuleIds),
    now: now()
  });
  assert.equal(staleRun.status, "failed");
  assert.match(staleRun.stages[0].error, /revisión de las asignaciones/u);
});

test("enforces the aggregate pronoun-reference budget across participant assignments", async () => {
  const repeatedPronoun = "Ella ";
  const totalReferences = 5_001;
  const pronounText = repeatedPronoun.repeat(totalReferences);
  const pronounSnapshot = { ...snapshot, text: pronounText };
  const references = Array.from({ length: totalReferences }, (_, index) => {
    const start = index * repeatedPronoun.length;
    return {
      role: "speaker",
      pronoun: "Ella",
      evidence: {
        documentId,
        revision,
        start,
        end: start + 4,
        excerpt: "Ella"
      },
      resolutionStatus: "unresolved"
    };
  });
  const assignmentsArtifact = dialogueParticipantAssignmentsArtifact([], {
    assignments: [
      {
        id: "participant-assignment-batch-a",
        projectId,
        documentId,
        revision,
        participantSource: "narrator-reported",
        reviewStatus: "candidate",
        unresolvedPronounReferences: references.slice(0, 5_000)
      },
      {
        id: "participant-assignment-batch-b",
        projectId,
        documentId,
        revision,
        participantSource: "narrator-reported",
        reviewStatus: "candidate",
        unresolvedPronounReferences: references.slice(5_000)
      }
    ]
  });
  const currentSnapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
    documents: [pronounSnapshot]
  });
  const plan = makePlan(
    ["pronoun-antecedents"],
    [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    ["narrative-dialogue-participant-resolution"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "aggregate-pronoun-reference-budget",
    plan,
    initialArtifacts: [currentSnapshotArtifact, entityCatalog, assignmentsArtifact],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /MAX_PRONOUN_REFERENCES/u);
});

test("adapts canonical book models into spine/reading-order snapshots", async () => {
  const inputs = canonicalBookInputs();
  const revisions = { [documentId]: revision };
  const bookArtifact = {
    artifactId: "canonical.book-model",
    projectId,
    documentRevisions: revisions,
    payload: inputs.book
  };
  const documentsArtifact = {
    artifactId: "canonical.text-document-models-by-reference",
    projectId,
    documentRevisions: revisions,
    payload: { documents: inputs.documents }
  };
  const plan = makeCustomPlan(
    ["canonical-book-adapter"],
    [documentId],
    revisions,
    [bookArtifact, documentsArtifact],
    ["Area-1 canonical book and document producers"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-book-adapter",
    plan,
    initialArtifacts: [bookArtifact, documentsArtifact],
    availableExternalDependencies: ["Area-1 canonical book and document producers"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete");
  const ordered = run.artifacts.find(item =>
    item.artifactId === "narrative.ordered-document-snapshots"
  );
  const structure = run.artifacts.find(item =>
    item.artifactId === "narrative.canonical-book-structure"
  );
  assert.ok(ordered);
  assert.ok(structure);
  assert.equal(ordered.payload.documents[0].documentId, documentId);
  assert.equal(ordered.payload.documents[0].order, 0);
  assert.equal(structure.payload.identity.bookId, "book-native");
});

test("adapts the exact Area 1 EPUB build-result envelope and preserves spine evidence", async () => {
  const epub = canonicalEpubBuildResult();
  const artifact = {
    artifactId: "canonical.epub-import-result",
    projectId,
    documentRevisions: epub.revisions,
    payload: epub.payload
  };
  const plan = makeCustomPlan(
    ["canonical-epub-import-adapter"],
    [epub.documentId],
    epub.revisions,
    [artifact],
    ["Area-1 canonical EPUB import producer"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-epub-adapter",
    plan,
    initialArtifacts: [artifact],
    availableExternalDependencies: ["Area-1 canonical EPUB import producer"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete", JSON.stringify(run));
  const snapshots = run.artifacts.find(item =>
    item.artifactId === "narrative.document-snapshot-set"
  );
  const spine = run.artifacts.find(item =>
    item.artifactId === "narrative.epub-spine-document-snapshots"
  );
  const references = run.artifacts.find(item =>
    item.artifactId === "narrative.epub-source-references"
  );
  const pageBreaks = run.artifacts.find(item =>
    item.artifactId === "narrative.epub-page-breaks"
  );
  assert.equal(snapshots.payload.documents[0].documentId, epub.documentId);
  assert.equal(snapshots.payload.documents[0].revision, revision);
  assert.equal(spine.payload.documents[0].archivePath, "OPS/Text/chapter.xhtml");
  assert.equal(spine.payload.source.title, "EPUB Novel");
  assert.equal(references.payload.references[0].excerpt, text);
  assert.equal(pageBreaks.payload.pageBreaks[0].pageLabel, "1");
});

test("does not propagate a partial Area 1 EPUB import as a complete snapshot set", async () => {
  const epub = canonicalEpubBuildResult({ status: "partial" });
  const artifact = {
    artifactId: "canonical.epub-import-result",
    projectId,
    documentRevisions: epub.revisions,
    payload: epub.payload
  };
  const plan = makeCustomPlan(
    ["canonical-epub-import-adapter"],
    [epub.documentId],
    epub.revisions,
    [artifact],
    ["Area-1 canonical EPUB import producer"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-epub-partial",
    plan,
    initialArtifacts: [artifact],
    availableExternalDependencies: ["Area-1 canonical EPUB import producer"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.deepEqual(run.stages[0].producedArtifactIds, []);
  assert.ok(run.stages[0].omissions.length > 0);
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.epub-source-references" &&
    item.producedBy === "canonical-epub-import-adapter"
  ), false);
});

test("rejects EPUB build envelopes whose declared and internal statuses diverge", async () => {
  const epub = canonicalEpubBuildResult();
  const badPayload = { ...epub.payload, status: "partial" };
  const artifact = {
    artifactId: "canonical.epub-import-result",
    projectId,
    documentRevisions: epub.revisions,
    payload: badPayload
  };
  const plan = makeCustomPlan(
    ["canonical-epub-import-adapter"],
    [epub.documentId],
    epub.revisions,
    [artifact],
    ["Area-1 canonical EPUB import producer"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-epub-status-mismatch",
    plan,
    initialArtifacts: [artifact],
    availableExternalDependencies: ["Area-1 canonical EPUB import producer"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /estado del sobre/u);
});

test("rejects canonical EPUB payloads whose spine documents differ from the plan", async () => {
  const epub = canonicalEpubBuildResult();
  const artifact = {
    artifactId: "canonical.epub-import-result",
    projectId,
    documentRevisions: epub.revisions,
    payload: epub.payload
  };
  const otherDocumentId = "other-document:spine:0";
  const plan = makeCustomPlan(
    ["canonical-epub-import-adapter"],
    [otherDocumentId],
    { [otherDocumentId]: revision },
    [{
      ...artifact,
      documentRevisions: { [otherDocumentId]: revision }
    }],
    ["Area-1 canonical EPUB import producer"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-epub-plan-mismatch",
    plan,
    initialArtifacts: [{
      ...artifact,
      documentRevisions: { [otherDocumentId]: revision }
    }],
    availableExternalDependencies: ["Area-1 canonical EPUB import producer"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /documentos del plan/u);
});



test("uses only explicitly approved descriptive profiles with exact historical source evidence", async () => {
  const target = { ...snapshot, text: "La heredera volvió." };
  const source = historicalSnapshot("chapter-profile", "Ana, la heredera, llegó.", 2);
  const profiles = approvedProfileArtifact("ana", source, "la heredera", "review:ana:heir");
  const plan = reviewedProfilePlan(target, [source], profiles);
  assert.equal(plan.status, "schedulable");

  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-reviewed-profile",
    plan,
    initialArtifacts: [
      documentArtifact("narrative.document-snapshot-set", { documents: [target] }),
      entityCatalog,
      profiles,
      projectArtifact("narrative.source-snapshots", { documents: [source] })
    ],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete", JSON.stringify(run));
  const output = run.artifacts.find(item =>
    item.artifactId === "narrative.reviewed-descriptive-reference-candidates"
  );
  assert.ok(output);
  const finding = output.payload.documents[0].findings[0];
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.surface, "La heredera");
  assert.equal(finding.value.candidates[0].reviewId, "review:ana:heir");
  assert.equal(finding.value.candidates[0].profileEvidence.documentId, "chapter-profile");
  assert.equal(finding.value.reviewStatus, "candidate");
});

test("preserves ambiguity when two approved historical profiles share one descriptive label", async () => {
  const target = { ...snapshot, text: "La viajera cruzó el puente." };
  const sourceA = historicalSnapshot("chapter-profile-ana", "Ana, la viajera, llegó.", 1);
  const sourceB = historicalSnapshot("chapter-profile-bruno", "Bruno, la viajera, volvió.", 2);
  const entities = projectArtifact("narrative.entity-catalog", {
    entities: [
      { projectId, id: "ana", kind: "character", canonicalName: "Ana" },
      { projectId, id: "bruno", kind: "character", canonicalName: "Bruno" }
    ]
  });
  const profilesA = approvedProfileArtifact("ana", sourceA, "la viajera", "review:ana:traveler");
  const profilesB = approvedProfileArtifact("bruno", sourceB, "la viajera", "review:bruno:traveler");
  const profiles = projectArtifact("review.reviewed-descriptive-profiles", {
    profiles: [
      ...profilesA.payload.profiles,
      ...profilesB.payload.profiles
    ]
  });
  const sources = projectArtifact("narrative.source-snapshots", {
    documents: [sourceA, sourceB]
  });
  const plan = reviewedProfilePlan(target, [sourceA, sourceB], profiles, entities);
  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-reviewed-profile-ambiguity",
    plan,
    initialArtifacts: [
      documentArtifact("narrative.document-snapshot-set", { documents: [target] }),
      entities,
      profiles,
      sources
    ],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete", JSON.stringify(run));
  const finding = run.artifacts.find(item =>
    item.artifactId === "narrative.reviewed-descriptive-reference-candidates"
  ).payload.documents[0].findings[0];
  assert.equal(finding.status, "ambiguous");
  assert.deepEqual(finding.value.entityIds, ["ana", "bruno"]);
  assert.equal(finding.value.reviewStatus, "candidate");
});

test("blocks reviewed descriptive linking without the human review/source provider", () => {
  const target = { ...snapshot, text: "La heredera volvió." };
  const source = historicalSnapshot("chapter-profile", "Ana, la heredera, llegó.", 2);
  const profiles = approvedProfileArtifact("ana", source, "la heredera");
  const plan = makePlan(
    ["reviewed-descriptive-references"],
    [
      documentArtifact("narrative.document-snapshot-set", { documents: [target] }),
      entityCatalog,
      profiles,
      projectArtifact("narrative.source-snapshots", { documents: [source] })
    ]
  );
  assert.equal(plan.status, "blocked");
  assert.deepEqual(plan.stages[0].missingExternalDependencies, [
    "human-review-records-and-source-snapshots"
  ]);
});

test("rejects profiles whose approval is missing or whose historical snapshot is not supplied", async () => {
  const target = { ...snapshot, text: "La heredera volvió." };
  const source = historicalSnapshot("chapter-profile", "Ana, la heredera, llegó.", 2);
  const validProfile = approvedProfileArtifact("ana", source, "la heredera");
  const pendingProfile = projectArtifact("review.reviewed-descriptive-profiles", {
    profiles: validProfile.payload.profiles.map(profile => ({
      ...profile,
      labels: profile.labels.map(label => ({
        ...label,
        review: { ...label.review, status: "pending" }
      }))
    }))
  });
  const sources = projectArtifact("narrative.source-snapshots", { documents: [source] });
  const plan = reviewedProfilePlan(target, [source], validProfile);

  const pending = await executeNarrativeExecutionPlan({
    executionId: "built-in-reviewed-profile-pending",
    plan,
    initialArtifacts: [
      documentArtifact("narrative.document-snapshot-set", { documents: [target] }),
      entityCatalog,
      pendingProfile,
      sources
    ],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(pending.status, "failed");
  assert.match(pending.stages[0].error, /revisión explícitamente aprobada/u);

  const missingSource = await executeNarrativeExecutionPlan({
    executionId: "built-in-reviewed-profile-source-missing",
    plan,
    initialArtifacts: [
      documentArtifact("narrative.document-snapshot-set", { documents: [target] }),
      entityCatalog,
      validProfile,
      projectArtifact("narrative.source-snapshots", { documents: [] })
    ],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(missingSource.status, "failed");
  assert.match(missingSource.stages[0].error, /Falta la instantánea de origen/u);
});


test("enforces the escaped descriptive-profile pattern budget before matching", async () => {
  const target = { ...snapshot, text: "La heredera volvió." };
  const source = historicalSnapshot("chapter-profile-budget", "Ana, la heredera, llegó.", 2);
  const profiles = approvedProfileArtifact("ana", source, "la heredera");
  const snapshots = projectArtifact("narrative.source-snapshots", { documents: [source] });
  const targetArtifact = documentArtifact("narrative.document-snapshot-set", { documents: [target] });
  const plan = createNarrativeExecutionPlan({
    requestId: "reviewed-profile-pattern-budget",
    projectId,
    documentIds: [documentId],
    documentRevisions,
    requestedModuleIds: ["reviewed-descriptive-references"],
    availableArtifacts: [
      targetArtifact,
      entityCatalog,
      profiles,
      snapshots
    ],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    budgetOverrides: {
      "reviewed-descriptive-references": { patternUnits: 1 }
    }
  });
  assert.equal(plan.status, "schedulable");
  const run = await executeNarrativeExecutionPlan({
    executionId: "reviewed-profile-pattern-budget-run",
    plan,
    initialArtifacts: [targetArtifact, entityCatalog, profiles, snapshots],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /presupuesto del patrón/u);
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.reviewed-descriptive-reference-candidates"
  ), false);
});

test("rejects historical profile snapshots from another project or duplicate source revisions", async () => {
  const target = { ...snapshot, text: "La heredera volvió." };
  const source = historicalSnapshot("chapter-profile-scope", "Ana, la heredera, llegó.", 2);
  const profiles = approvedProfileArtifact("ana", source, "la heredera");
  const targetArtifact = documentArtifact("narrative.document-snapshot-set", { documents: [target] });
  const plan = reviewedProfilePlan(target, [source], profiles);

  const foreignSource = { ...source, projectId: "other-project" };
  const foreign = await executeNarrativeExecutionPlan({
    executionId: "reviewed-profile-foreign-source",
    plan,
    initialArtifacts: [
      targetArtifact,
      entityCatalog,
      profiles,
      projectArtifact("narrative.source-snapshots", { documents: [foreignSource] })
    ],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(foreign.status, "failed");
  assert.match(foreign.stages[0].error, /pertenece a otro proyecto/u);

  const duplicate = await executeNarrativeExecutionPlan({
    executionId: "reviewed-profile-duplicate-source",
    plan,
    initialArtifacts: [
      targetArtifact,
      entityCatalog,
      profiles,
      projectArtifact("narrative.source-snapshots", {
        documents: [source, { ...source }]
      })
    ],
    availableExternalDependencies: ["human-review-records-and-source-snapshots"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(duplicate.status, "failed");
  assert.match(duplicate.stages[0].error, /revisión duplicada/u);
});

test("adapts the real canonical document model and produces a revision-bound snapshot", async () => {
  const plan = makePlan(
    ["canonical-document-adapter"],
    [documentArtifact("canonical.text-document-model", {
      documents: [{ documentId, model: canonicalModel(), language: "es" }]
    })],
    ["Area-1 canonical document producer"]
  );
  assert.equal(plan.status, "schedulable");

  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-canonical-adapter",
    plan,
    initialArtifacts: [documentArtifact("canonical.text-document-model", {
      documents: [{ documentId, model: canonicalModel(), language: "es" }]
    })],
    availableExternalDependencies: ["Area-1 canonical document producer"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });

  assert.equal(run.status, "complete");
  assert.equal(run.stages[0].status, "completed");
  const output = run.artifacts.find(item => item.artifactId === "narrative.document-snapshot-set");
  assert.ok(output);
  assert.equal(output.producedBy, "canonical-document-adapter");
  assert.equal(output.documentRevisions[documentId], revision);
  assert.equal(output.payload.documents[0].text, text);
});

test("connects the canonical adapter output directly to entity-mention discovery", async () => {
  const initialCanonical = documentArtifact("canonical.text-document-model", {
    documents: [{ documentId, model: canonicalModel(), language: "es" }]
  });
  const plan = makePlan(
    ["entity-mentions", "canonical-document-adapter"],
    [initialCanonical, entityCatalog],
    ["Area-1 canonical document producer"]
  );
  assert.deepEqual(plan.includedModuleIds, ["canonical-document-adapter", "entity-mentions"]);

  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-end-to-end",
    plan,
    initialArtifacts: [initialCanonical, entityCatalog],
    availableExternalDependencies: ["Area-1 canonical document producer"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });

  assert.equal(run.status, "complete");
  assert.deepEqual(run.stages.map(stage => stage.status), ["completed", "completed"]);
  const mentions = run.artifacts.find(item =>
    item.artifactId === "narrative.entity-mention-candidates"
  );
  assert.ok(mentions);
  assert.equal(mentions.producedBy, "entity-mentions");
  assert.equal(mentions.payload.documents[0].findings.length, 1);
  assert.equal(mentions.payload.documents[0].findings[0].value.surface, "Ana");
});

test("executes all six extractor handlers over the exact same document snapshot", async () => {
  const moduleIds = [
    "entity-mentions",
    "descriptive-mentions",
    "relative-clause-candidates",
    "shared-subject-candidates",
    "verbal-ellipsis-candidates",
    "implicit-subject-candidates"
  ];
  const plan = makePlan(
    moduleIds,
    [
      documentArtifact("narrative.document-snapshot-set", { documents: [snapshot] }),
      entityCatalog
    ]
  );
  assert.equal(
    plan.status,
    "schedulable",
    JSON.stringify({
      includedModuleIds: plan.includedModuleIds,
      stages: plan.stages.map(stage => ({
        moduleId: stage.moduleId,
        status: stage.status,
        missingArtifacts: stage.missingArtifacts,
        missingExternalDependencies: stage.missingExternalDependencies,
        blockedByPrerequisites: stage.blockedByPrerequisites,
        ambiguousArtifactProviders: stage.ambiguousArtifactProviders
      })),
      omissions: plan.omissions
    })
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "built-in-six-extractors",
    plan,
    initialArtifacts: [snapshotArtifact, entityCatalog],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete");
  assert.equal(run.stages.length, 6);
  assert.ok(run.stages.every(stage => stage.status === "completed"));
  const producedBy = new Set(run.artifacts.map(item => item.producedBy));
  for (const moduleId of moduleIds) assert.ok(producedBy.has(moduleId), moduleId);
});

test("does not accept a catalog with a foreign project or duplicate entity IDs", async () => {
  const plan = makePlan(
    ["entity-mentions"],
    [
      documentArtifact("narrative.document-snapshot-set", { documents: [snapshot] }),
      entityCatalog
    ]
  );
  const foreignCatalog = projectArtifact("narrative.entity-catalog", {
    entities: [{ projectId: "other-project", id: "ana", kind: "character", canonicalName: "Ana" }]
  });
  const foreign = await executeNarrativeExecutionPlan({
    executionId: "foreign-catalog",
    plan,
    initialArtifacts: [snapshotArtifact, foreignCatalog],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(foreign.status, "failed");
  assert.match(foreign.stages[0].error, /otro proyecto/u);

  const duplicateCatalog = projectArtifact("narrative.entity-catalog", {
    entities: [
      { projectId, id: "ana", kind: "character", canonicalName: "Ana" },
      { projectId, id: "ana", kind: "character", canonicalName: "Anita" }
    ]
  });
  const duplicate = await executeNarrativeExecutionPlan({
    executionId: "duplicate-catalog",
    plan,
    initialArtifacts: [snapshotArtifact, duplicateCatalog],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(duplicate.status, "failed");
  assert.match(duplicate.stages[0].error, /duplicados/u);
});

test("rejects a snapshot payload with a stale or missing document revision", async () => {
  const plan = makePlan(
    ["implicit-subject-candidates"],
    [documentArtifact("narrative.document-snapshot-set", { documents: [snapshot] })]
  );
  const staleSnapshot = { ...snapshot, revision: revision - 1 };
  const run = await executeNarrativeExecutionPlan({
    executionId: "stale-snapshot",
    plan,
    initialArtifacts: [documentArtifact("narrative.document-snapshot-set", {
      documents: [staleSnapshot]
    })],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /documentos\/revisiones/u);
});

test("does not emit partial findings as complete artifacts for unsupported-language documents", async () => {
  const englishSnapshot = { ...snapshot, language: "en" };
  const plan = makePlan(
    ["implicit-subject-candidates"],
    [documentArtifact("narrative.document-snapshot-set", { documents: [englishSnapshot] })]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "unsupported-language",
    plan,
    initialArtifacts: [documentArtifact("narrative.document-snapshot-set", {
      documents: [englishSnapshot]
    })],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.equal(run.artifacts.some(item =>
    item.artifactId === "narrative.implicit-subject-candidates" &&
    item.producedBy === "implicit-subject-candidates"
  ), false);
});

test("keeps each finding's original UTF-16 evidence tied to the source snapshot", async () => {
  const unicodeSnapshot = { ...snapshot, text: "😀 Ana llegó." };
  const plan = makePlan(
    ["entity-mentions"],
    [
      documentArtifact("narrative.document-snapshot-set", { documents: [unicodeSnapshot] }),
      entityCatalog
    ]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "unicode-evidence",
    plan,
    initialArtifacts: [
      documentArtifact("narrative.document-snapshot-set", { documents: [unicodeSnapshot] }),
      entityCatalog
    ],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "complete");
  const finding = run.artifacts.find(item =>
    item.artifactId === "narrative.entity-mention-candidates"
  ).payload.documents[0].findings[0];
  const evidence = finding.evidence[0];
  assert.equal(evidence.excerpt, "Ana");
  assert.equal(unicodeSnapshot.text.slice(evidence.start, evidence.end), "Ana");
});

test("does not mutate the caller's snapshots or entity catalog", async () => {
  const originalSnapshot = JSON.parse(JSON.stringify(snapshotArtifact));
  const originalCatalog = JSON.parse(JSON.stringify(entityCatalog));
  const plan = makePlan(
    ["entity-mentions"],
    [snapshotArtifact, entityCatalog]
  );
  await executeNarrativeExecutionPlan({
    executionId: "input-immutability",
    plan,
    initialArtifacts: [snapshotArtifact, entityCatalog],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.deepEqual(snapshotArtifact, originalSnapshot);
  assert.deepEqual(entityCatalog, originalCatalog);
});

test("validates exact model/document identity before canonical adaptation", async () => {
  const invalidModel = canonicalModel();
  invalidModel.identity.documentId = "another-chapter";
  const artifact = documentArtifact("canonical.text-document-model", {
    documents: [{ documentId, model: invalidModel }]
  });
  const plan = makePlan(
    ["canonical-document-adapter"],
    [artifact],
    ["Area-1 canonical document producer"]
  );
  const run = await executeNarrativeExecutionPlan({
    executionId: "mismatched-canonical-identity",
    plan,
    initialArtifacts: [artifact],
    availableExternalDependencies: ["Area-1 canonical document producer"],
    handlers: getBuiltInNarrativeHandlers(plan.includedModuleIds),
    now: now()
  });
  assert.equal(run.status, "failed");
  assert.match(run.stages[0].error, /identidad\/revisión/u);
});
