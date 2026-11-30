import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  getBuiltInNarrativeHandlerModuleIds,
  getBuiltInNarrativeHandlers,
  getUnavailableBuiltInNarrativeHandlerModuleIds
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

function now() {
  let value = 0;
  return () => value++;
}

test("publishes a stable list of seven first-party handlers and explicit exclusions", () => {
  const ids = getBuiltInNarrativeHandlerModuleIds();
  assert.deepEqual(ids, [
    "canonical-document-adapter",
    "entity-mentions",
    "descriptive-mentions",
    "relative-clause-candidates",
    "shared-subject-candidates",
    "verbal-ellipsis-candidates",
    "implicit-subject-candidates"
  ]);
  assert.equal(Object.isFrozen(ids), true);
  assert.deepEqual(getUnavailableBuiltInNarrativeHandlerModuleIds(), [
    "reviewed-descriptive-references",
    "pronoun-antecedents",
    "canonical-book-adapter",
    "canonical-epub-import-adapter"
  ]);
});

test("returns only handlers explicitly requested and rejects unsupported modules", () => {
  const handlers = getBuiltInNarrativeHandlers(["entity-mentions"]);
  assert.deepEqual(Object.keys(handlers), ["entity-mentions"]);
  assert.equal(typeof handlers["entity-mentions"], "function");
  assert.equal(Object.isFrozen(handlers), true);
  assert.throws(
    () => getBuiltInNarrativeHandlers(["pronoun-antecedents"]),
    /No existe handler incorporado/u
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
