import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  getNarrativeModuleRegistry,
  NARRATIVE_ARTIFACT_SCOPES,
  DEFAULT_NARRATIVE_PLAN_STAGES,
  MAX_NARRATIVE_PLAN_STAGES
} from "../dist/index.js";

const documentArtifact = (
  artifactId,
  documentIds = ["chapter-1"],
  projectId = "novel-a",
  revision = 9
) => ({
  artifactId,
  projectId,
  documentRevisions: Object.fromEntries(documentIds.map(id => [id, revision]))
});
const projectArtifact = (artifactId, projectId = "novel-a") => ({
  artifactId, projectId, documentRevisions: {}
});

const base = (overrides = {}) => ({
  requestId: "plan-001",
  projectId: "novel-a",
  documentIds: ["chapter-1"],
  documentRevisions: { "chapter-1": 9 },
  requestedModuleIds: ["implicit-subject-candidates"],
  availableArtifacts: [documentArtifact("narrative.document-snapshot-set")],
  ...overrides
});

test("plans graph history only with a caller state and same-run project graph", () => {
  const snapshot = documentArtifact("narrative.document-snapshot-set");
  const entities = projectArtifact("narrative.entity-catalog");
  const objects = projectArtifact("narrative.object-catalog");
  const lexicon = projectArtifact("narrative.object-action-lexicon");
  const markers = projectArtifact("narrative.object-event-context-markers");
  const decisions = documentArtifact("narrative.action-relation-review-decisions");
  const state = projectArtifact("narrative.action-relation-graph-history-state");
  const ready = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["action-relation-graph-history"],
    availableArtifacts: [snapshot, entities, objects, lexicon, markers, decisions, state]
  }));
  assert.equal(ready.status, "schedulable");
  assert.ok(ready.includedModuleIds.includes("action-relation-graph-aggregation"));
  assert.ok(ready.includedModuleIds.includes("action-relation-graph-history"));
  const history = ready.stages.find(stage => stage.moduleId === "action-relation-graph-history");
  assert.ok(history);
  assert.equal(history.artifactProviders["narrative.action-relation-graphs"], "action-relation-graph-aggregation");
  assert.deepEqual(history.missingArtifacts, []);

  const blocked = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["action-relation-graph-history"],
    availableArtifacts: [snapshot, entities, objects, lexicon, markers, decisions]
  }));
  const blockedHistory = blocked.stages.find(stage => stage.moduleId === "action-relation-graph-history");
  assert.ok(blockedHistory);
  assert.equal(blockedHistory.status, "blocked");
  assert.deepEqual(blockedHistory.missingArtifacts, ["narrative.action-relation-graph-history-state"]);
});

test("plans object-action discovery only when all versioned project inputs are available", () => {
  const snapshot = documentArtifact("narrative.document-snapshot-set");
  const objects = projectArtifact("narrative.object-catalog");
  const lexicon = projectArtifact("narrative.object-action-lexicon");
  const markers = projectArtifact("narrative.object-event-context-markers");
  const ready = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["object-event-mentions"],
    availableArtifacts: [snapshot, objects, lexicon, markers]
  }));
  assert.equal(ready.status, "schedulable");
  assert.deepEqual(ready.includedModuleIds, ["object-event-mentions"]);
  assert.deepEqual(ready.stages[0].missingArtifacts, []);
  const objectModule = getNarrativeModuleRegistry().find(module => module.id === "object-event-mentions");
  assert.ok(objectModule);
  assert.deepEqual(objectModule.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.object-catalog",
    "narrative.object-action-lexicon",
    "narrative.object-event-context-markers"
  ]);

  const blocked = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["object-event-mentions"],
    availableArtifacts: [snapshot, objects, markers]
  }));
  assert.equal(blocked.status, "blocked");
  assert.deepEqual(blocked.stages[0].missingArtifacts, ["narrative.object-action-lexicon"]);
  assert.ok(blocked.omissions.some(item => item.includes("narrative.object-action-lexicon")));
});

test("plans object-event review with same-run discovery and caller-supplied versioned decisions", () => {
  const snapshot = documentArtifact("narrative.document-snapshot-set");
  const objects = projectArtifact("narrative.object-catalog");
  const lexicon = projectArtifact("narrative.object-action-lexicon");
  const markers = projectArtifact("narrative.object-event-context-markers");
  const decisions = documentArtifact("narrative.object-event-review-decisions");
  const ready = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["object-event-review"],
    availableArtifacts: [snapshot, objects, lexicon, markers, decisions]
  }));
  assert.equal(ready.status, "schedulable");
  assert.deepEqual(ready.includedModuleIds, ["object-event-mentions", "object-event-review"]);
  const review = ready.stages.find(stage => stage.moduleId === "object-event-review");
  assert.ok(review);
  assert.deepEqual(review.executionPrerequisites, ["object-event-mentions"]);
  assert.equal(
    review.artifactProviders["narrative.object-event-mention-discoveries"],
    "object-event-mentions"
  );
  assert.deepEqual(review.missingArtifacts, []);

  const blocked = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["object-event-review"],
    availableArtifacts: [snapshot, objects, lexicon, markers]
  }));
  const blockedReview = blocked.stages.find(stage => stage.moduleId === "object-event-review");
  assert.ok(blockedReview);
  assert.equal(blockedReview.status, "blocked");
  assert.deepEqual(blockedReview.missingArtifacts, ["narrative.object-event-review-decisions"]);
});

test("plans agent-action-object relations only from both versioned same-run discovery stages", () => {
  const availableArtifacts = [
    documentArtifact("narrative.document-snapshot-set"),
    projectArtifact("narrative.entity-catalog"),
    projectArtifact("narrative.object-catalog"),
    projectArtifact("narrative.object-action-lexicon"),
    projectArtifact("narrative.object-event-context-markers")
  ];
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["action-relation-candidates"],
    availableArtifacts
  }));
  assert.equal(plan.status, "schedulable");
  assert.ok(plan.includedModuleIds.includes("object-event-mentions"));
  assert.ok(plan.includedModuleIds.includes("shared-subject-candidates"));
  assert.ok(plan.includedModuleIds.includes("action-relation-candidates"));
  const relation = plan.stages.find(stage => stage.moduleId === "action-relation-candidates");
  assert.ok(relation);
  assert.deepEqual(relation.executionPrerequisites, [
    "object-event-mentions",
    "shared-subject-candidates"
  ]);
  assert.equal(
    relation.artifactProviders["narrative.object-event-mention-discoveries"],
    "object-event-mentions"
  );
  assert.equal(
    relation.artifactProviders["narrative.shared-subject-discoveries"],
    "shared-subject-candidates"
  );
  assert.deepEqual(relation.missingArtifacts, []);

  const blocked = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["action-relation-candidates"],
    availableArtifacts: availableArtifacts.filter(item => item.artifactId !== "narrative.entity-catalog")
  }));
  const blockedRelation = blocked.stages.find(stage => stage.moduleId === "action-relation-candidates");
  assert.ok(blockedRelation);
  assert.equal(blockedRelation.status, "blocked");
  assert.equal(blocked.stages.find(stage => stage.moduleId === "shared-subject-candidates").status, "blocked");
});

test("plans the reviewed object-event graph through same-run discovery, review, projection and aggregation", () => {
  const snapshot = documentArtifact("narrative.document-snapshot-set");
  const objects = projectArtifact("narrative.object-catalog");
  const lexicon = projectArtifact("narrative.object-action-lexicon");
  const markers = projectArtifact("narrative.object-event-context-markers");
  const decisions = documentArtifact("narrative.object-event-review-decisions");
  const ready = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["object-event-graph-aggregation"],
    availableArtifacts: [snapshot, objects, lexicon, markers, decisions]
  }));

  assert.equal(ready.status, "schedulable");
  assert.deepEqual(ready.includedModuleIds, [
    "object-event-mentions",
    "object-event-review",
    "object-event-graph-projection",
    "object-event-graph-aggregation"
  ]);
  const projection = ready.stages.find(stage => stage.moduleId === "object-event-graph-projection");
  const aggregation = ready.stages.find(stage => stage.moduleId === "object-event-graph-aggregation");
  assert.ok(projection);
  assert.ok(aggregation);
  assert.deepEqual(projection.executionPrerequisites, ["object-event-review"]);
  assert.equal(projection.artifactProviders["narrative.object-event-reviews"], "object-event-review");
  assert.equal(
    aggregation.artifactProviders["narrative.object-event-graph-projections"],
    "object-event-graph-projection"
  );
  assert.deepEqual(projection.missingArtifacts, []);
  assert.deepEqual(aggregation.missingArtifacts, []);

  const blocked = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["object-event-graph-aggregation"],
    availableArtifacts: [snapshot, objects, lexicon, markers]
  }));
  assert.equal(blocked.status, "blocked");
  const review = blocked.stages.find(stage => stage.moduleId === "object-event-review");
  assert.ok(review);
  assert.deepEqual(review.missingArtifacts, ["narrative.object-event-review-decisions"]);
});

test("declares an explicit project/document scope for every registered artifact", () => {
  const registry = getNarrativeModuleRegistry();
  const registeredArtifacts = new Set(registry.flatMap(module => [
    ...module.requiredArtifacts,
    ...module.producedArtifacts
  ]));
  assert.deepEqual(
    [...Object.keys(NARRATIVE_ARTIFACT_SCOPES)].sort(),
    [...registeredArtifacts].sort()
  );
  assert.equal(Object.isFrozen(NARRATIVE_ARTIFACT_SCOPES), true);
  for (const scope of Object.values(NARRATIVE_ARTIFACT_SCOPES)) {
    assert.ok(scope === "project" || scope === "documents");
  }
});

test("creates a deterministic plan in registry order regardless of request order", () => {
  const first = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["implicit-subject-candidates", "entity-mentions"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      projectArtifact("narrative.entity-catalog")
    ]
  }));
  const second = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions", "implicit-subject-candidates"],
    availableArtifacts: [
      projectArtifact("narrative.entity-catalog"),
      documentArtifact("narrative.document-snapshot-set")
    ]
  }));

  assert.equal(first.status, "schedulable");
  assert.deepEqual(first.includedModuleIds, ["entity-mentions", "implicit-subject-candidates"]);
  assert.deepEqual(first, second);
  assert.equal(first.executionState, "not-executed");
  assert.equal(first.registryVersion, "0.6.0");
  assert.equal(first.plannerVersion, "0.2.0");
});

test("does not turn implementation imports into separate execution stages", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["descriptive-mentions"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      projectArtifact("narrative.entity-catalog")
    ]
  }));

  assert.equal(plan.status, "schedulable");
  assert.deepEqual(plan.includedModuleIds, ["descriptive-mentions"]);
  assert.deepEqual(plan.stages[0].implementationDependencies, ["entity-mentions"]);
  assert.deepEqual(plan.stages[0].executionPrerequisites, []);
  assert.deepEqual(plan.stages[0].missingArtifacts, []);
});

test("blocks a stage when a required artifact is absent and explains the omission", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions"],
    availableArtifacts: [documentArtifact("narrative.document-snapshot-set")]
  }));

  assert.equal(plan.status, "blocked");
  assert.equal(plan.stages[0].status, "blocked");
  assert.deepEqual(plan.stages[0].missingArtifacts, ["narrative.entity-catalog"]);
  assert.ok(plan.omissions.some(item => item.includes("narrative.entity-catalog")));
});

test("requires dialogue participant assignments and their producer before scheduling antecedent analysis", () => {
  const missingProvider = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["pronoun-antecedents"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      projectArtifact("narrative.entity-catalog"),
      documentArtifact("narrative.dialogue-participant-assignments")
    ]
  }));
  assert.equal(missingProvider.stages[0].status, "blocked");
  assert.deepEqual(
    missingProvider.stages[0].missingExternalDependencies,
    ["narrative-dialogue-participant-resolution"]
  );

  const ready = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["pronoun-antecedents"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      projectArtifact("narrative.entity-catalog"),
      documentArtifact("narrative.dialogue-participant-assignments")
    ],
    availableExternalDependencies: ["narrative-dialogue-participant-resolution"]
  }));
  assert.equal(ready.status, "schedulable");
  assert.equal(ready.stages[0].status, "schedulable");
});

test("plans an EPUB adapter only when its canonical bundle and producer are available", () => {
  const blocked = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["canonical-epub-import-adapter"]
  }));
  assert.equal(blocked.status, "blocked");
  assert.deepEqual(blocked.stages[0].missingArtifacts, ["canonical.epub-import-result"]);
  assert.deepEqual(blocked.stages[0].missingExternalDependencies, ["Area-1 canonical EPUB import producer"]);

  const ready = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["canonical-epub-import-adapter"],
    availableArtifacts: [documentArtifact("canonical.epub-import-result")],
    availableExternalDependencies: ["Area-1 canonical EPUB import producer"]
  }));
  assert.equal(ready.status, "schedulable");
  assert.deepEqual(ready.includedModuleIds, ["canonical-epub-import-adapter"]);
  assert.ok(ready.stages[0].implementationDependencies.includes("canonical-document-adapter"));
  assert.ok(ready.stages[0].implementationDependencies.includes("canonical-book-adapter"));
  assert.deepEqual(ready.stages[0].executionPrerequisites, []);
});

test("marks an over-budget plan partial and reports modules omitted by maxStages", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions", "implicit-subject-candidates"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      projectArtifact("narrative.entity-catalog")
    ],
    maxStages: 1
  }));

  assert.equal(plan.status, "partial");
  assert.deepEqual(plan.includedModuleIds, ["entity-mentions"]);
  assert.deepEqual(plan.omittedModuleIds, ["implicit-subject-candidates"]);
  assert.equal(plan.stages.length, 1);
  assert.ok(plan.omissions.some(item => item.includes("maxStages")));
});

test("accepts bounded per-module budget reductions and returns immutable effective budgets", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["implicit-subject-candidates"],
    budgetOverrides: {
      "implicit-subject-candidates": {
        candidates: 120,
        sentenceLengthUtf16: 800
      }
    }
  }));

  assert.equal(plan.stages[0].effectiveBudgets.candidates, 120);
  assert.equal(plan.stages[0].effectiveBudgets.sentenceLengthUtf16, 800);
  assert.equal(Object.isFrozen(plan), true);
  assert.equal(Object.isFrozen(plan.stages), true);
  assert.equal(Object.isFrozen(plan.stages[0]), true);
  assert.equal(Object.isFrozen(plan.stages[0].effectiveBudgets), true);
});

test("rejects unknown modules, artifacts, external dependencies and duplicate IDs", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    requestedModuleIds: ["not-a-module"]
  })), /desconocido/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    availableArtifacts: [documentArtifact("narrative.not-a-known-artifact")]
  })), /Artefacto desconocido/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    availableExternalDependencies: ["unknown-provider"]
  })), /Dependencia externa desconocid/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    requestedModuleIds: ["implicit-subject-candidates", "implicit-subject-candidates"]
  })), /duplicados/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    documentIds: ["chapter-1", "chapter-1"]
  })), /duplicados/u);
});

test("rejects invalid project/request identifiers and out-of-range stage budgets", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({ projectId: " " })), /projectId/u);
  assert.throws(() => createNarrativeExecutionPlan(base({ requestId: "" })), /requestId/u);
  assert.throws(() => createNarrativeExecutionPlan(base({ documentIds: [] })), /documentIds/u);
  assert.throws(() => createNarrativeExecutionPlan(base({ maxStages: 0 })), /maxStages/u);
  assert.throws(() => createNarrativeExecutionPlan(base({ maxStages: MAX_NARRATIVE_PLAN_STAGES + 1 })), /maxStages/u);
  assert.equal(DEFAULT_NARRATIVE_PLAN_STAGES, 25);
});

test("rejects unknown modules and budgets in budgetOverrides", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    budgetOverrides: { "not-a-module": { candidates: 1 } }
  })), /módulo desconocido/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    budgetOverrides: { "implicit-subject-candidates": { imaginaryBudget: 1 } }
  })), /Presupuesto desconocido/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    budgetOverrides: { "implicit-subject-candidates": { candidates: 9_999_999 } }
  })), /fuera de límites/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions"],
    budgetOverrides: { "implicit-subject-candidates": { candidates: 1 } },
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      projectArtifact("narrative.entity-catalog")
    ]
  })), /no fue solicitado/u);
});

test("keeps planning isolated by project and document IDs without mutating input", () => {
  const input = base();
  const before = JSON.stringify(input);
  const first = createNarrativeExecutionPlan(input);
  const second = createNarrativeExecutionPlan(base({
    projectId: "novel-b",
    availableArtifacts: [documentArtifact("narrative.document-snapshot-set", ["chapter-1"], "novel-b")]
  }));

  assert.equal(first.projectId, "novel-a");
  assert.deepEqual(first.documentIds, ["chapter-1"]);
  assert.equal(second.projectId, "novel-b");
  assert.equal(JSON.stringify(input), before);
  assert.deepEqual(first, createNarrativeExecutionPlan(input));
});

test("declares that a schedulable plan is not an executed or completed result", () => {
  const plan = createNarrativeExecutionPlan(base());
  assert.equal(plan.status, "schedulable");
  assert.equal(plan.executionState, "not-executed");
  assert.match(plan.warnings.join(" "), /no ejecuta etapas/u);
  assert.match(plan.warnings.join(" "), /no significa que se haya ejecutado/u);
});


test("orders a selected canonical document adapter before extractors consuming its snapshot artifact", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions", "canonical-document-adapter"],
    availableArtifacts: [
      documentArtifact("canonical.text-document-model"),
      projectArtifact("narrative.entity-catalog")
    ],
    availableExternalDependencies: ["Area-1 canonical document producer"]
  }));

  assert.equal(plan.status, "schedulable");
  assert.deepEqual(plan.includedModuleIds, ["canonical-document-adapter", "entity-mentions"]);
  const consumer = plan.stages.find(stage => stage.moduleId === "entity-mentions");
  assert.ok(consumer);
  assert.deepEqual(consumer.artifactPrerequisites, ["canonical-document-adapter"]);
  assert.equal(consumer.artifactProviders["narrative.document-snapshot-set"], "canonical-document-adapter");
  assert.deepEqual(consumer.missingArtifacts, []);
});

test("blocks an artifact consumer when multiple selected providers are ambiguous", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: [
      "entity-mentions",
      "canonical-document-adapter",
      "canonical-book-adapter"
    ],
    availableArtifacts: [
      documentArtifact("canonical.text-document-model"),
      documentArtifact("canonical.book-model"),
      documentArtifact("canonical.text-document-models-by-reference"),
      projectArtifact("narrative.entity-catalog")
    ],
    availableExternalDependencies: [
      "Area-1 canonical document producer",
      "Area-1 canonical book and document producers"
    ]
  }));

  const consumer = plan.stages.find(stage => stage.moduleId === "entity-mentions");
  assert.ok(consumer);
  assert.equal(consumer.status, "blocked");
  assert.deepEqual(
    consumer.ambiguousArtifactProviders["narrative.document-snapshot-set"],
    ["canonical-document-adapter", "canonical-book-adapter"]
  );
  assert.ok(plan.omissions.some(item => item.includes("proveedores ambiguos")));
});

test("uses an explicit artifact binding to select one of several available providers", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: [
      "entity-mentions",
      "canonical-document-adapter",
      "canonical-book-adapter"
    ],
    availableArtifacts: [
      documentArtifact("canonical.text-document-model"),
      documentArtifact("canonical.book-model"),
      documentArtifact("canonical.text-document-models-by-reference"),
      projectArtifact("narrative.entity-catalog")
    ],
    availableExternalDependencies: [
      "Area-1 canonical document producer",
      "Area-1 canonical book and document producers"
    ],
    artifactBindings: {
      "narrative.document-snapshot-set": "canonical-document-adapter"
    }
  }));

  const consumer = plan.stages.find(stage => stage.moduleId === "entity-mentions");
  assert.ok(consumer);
  assert.equal(consumer.status, "schedulable");
  assert.deepEqual(consumer.artifactPrerequisites, ["canonical-document-adapter"]);
  assert.equal(consumer.artifactProviders["narrative.document-snapshot-set"], "canonical-document-adapter");
  assert.ok(plan.includedModuleIds.indexOf("canonical-document-adapter") <
    plan.includedModuleIds.indexOf("entity-mentions"));
  assert.equal(plan.status, "schedulable");
});

test("rejects invalid or unnecessary artifact provider bindings", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions"],
    artifactBindings: {
      "narrative.document-snapshot-set": "canonical-document-adapter"
    }
  })), /no se necesita/u);

  assert.throws(() => createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions", "canonical-book-adapter"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      projectArtifact("narrative.entity-catalog")
    ],
    artifactBindings: {
      "narrative.document-snapshot-set": "canonical-book-adapter"
    }
  })), /no se necesita/u);
});

test("rejects null optional planner fields rather than silently applying defaults", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    availableArtifacts: null
  })), /availableArtifacts/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    maxStages: null
  })), /maxStages/u);
});


test("rejects available artifacts from another project or an incomplete document set", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set", ["chapter-1"], "novel-b")
    ]
  })), /otro proyecto/u);

  assert.throws(() => createNarrativeExecutionPlan(base({
    documentIds: ["chapter-1", "chapter-2"],
    documentRevisions: { "chapter-1": 9, "chapter-2": 9 },
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set", ["chapter-1"])
    ]
  })), /no cubre todos los documentos/u);
});

test("requires project-scoped artifacts to be explicitly declared at project scope", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set"),
      documentArtifact("narrative.entity-catalog")
    ]
  })), /alcance de proyecto/u);
});


test("rejects artifacts from the correct document but an older revision", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    requestedModuleIds: ["implicit-subject-candidates"],
    availableArtifacts: [
      documentArtifact("narrative.document-snapshot-set", ["chapter-1"], "novel-a", 8)
    ]
  })), /otra revisión/u);
});

test("requires an exact revision map for every requested document", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    documentRevisions: {}
  })), /exactamente los documentos/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    documentRevisions: { "chapter-1": -1 }
  })), /revisión inválida/u);
});


test("rejects document artifacts that include revisions outside the requested document set", () => {
  assert.throws(() => createNarrativeExecutionPlan(base({
    availableArtifacts: [
      documentArtifact(
        "narrative.document-snapshot-set",
        ["chapter-1", "chapter-unrequested"]
      )
    ]
  })), /documentos no solicitados/u);
});


test("records caller-supplied artifact inputs without inventing a module provider", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["implicit-subject-candidates"]
  }));
  assert.deepEqual(Object.keys(plan.stages[0].artifactProviders), []);
  assert.deepEqual(plan.stages[0].artifactPrerequisites, []);
});

test("preserves explicit provider selection separately for each required artifact", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions", "canonical-document-adapter"],
    availableArtifacts: [projectArtifact("narrative.entity-catalog")],
    availableExternalDependencies: ["Area-1 canonical document producer"]
  }));
  const stage = plan.stages.find(item => item.moduleId === "entity-mentions");
  assert.ok(stage);
  assert.equal(
    stage.artifactProviders["narrative.document-snapshot-set"],
    "canonical-document-adapter"
  );
  assert.deepEqual(Object.keys(stage.artifactProviders), ["narrative.document-snapshot-set"]);
});

test("plans project graph aggregation only after same-run document graph projections", () => {
  const availableArtifacts = [
    documentArtifact("narrative.document-snapshot-set"),
    projectArtifact("narrative.entity-catalog"),
    projectArtifact("narrative.object-catalog"),
    projectArtifact("narrative.object-action-lexicon"),
    projectArtifact("narrative.object-event-context-markers"),
    documentArtifact("narrative.action-relation-review-decisions")
  ];
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["action-relation-graph-aggregation"],
    availableArtifacts
  }));
  assert.equal(plan.status, "schedulable");
  for (const id of [
    "object-event-mentions",
    "shared-subject-candidates",
    "action-relation-candidates",
    "action-relation-review",
    "action-relation-graph-projection",
    "action-relation-graph-aggregation"
  ]) assert.ok(plan.includedModuleIds.includes(id));
  const aggregate = plan.stages.find(stage => stage.moduleId === "action-relation-graph-aggregation");
  assert.ok(aggregate);
  assert.deepEqual(aggregate.executionPrerequisites, ["action-relation-graph-projection"]);
  assert.equal(
    aggregate.artifactProviders["narrative.action-relation-graph-projections"],
    "action-relation-graph-projection"
  );
  assert.deepEqual(aggregate.producedArtifacts, ["narrative.action-relation-graphs"]);
});

test("plans a document graph projection only after the same-run relation review stage", () => {
  const availableArtifacts = [
    documentArtifact("narrative.document-snapshot-set"),
    projectArtifact("narrative.entity-catalog"),
    projectArtifact("narrative.object-catalog"),
    projectArtifact("narrative.object-action-lexicon"),
    projectArtifact("narrative.object-event-context-markers"),
    documentArtifact("narrative.action-relation-review-decisions")
  ];
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["action-relation-graph-projection"],
    availableArtifacts
  }));
  assert.equal(plan.status, "schedulable");
  for (const id of [
    "object-event-mentions",
    "shared-subject-candidates",
    "action-relation-candidates",
    "action-relation-review",
    "action-relation-graph-projection"
  ]) assert.ok(plan.includedModuleIds.includes(id));
  const graph = plan.stages.find(stage => stage.moduleId === "action-relation-graph-projection");
  assert.ok(graph);
  assert.deepEqual(graph.executionPrerequisites, ["action-relation-review"]);
  assert.equal(graph.artifactProviders["narrative.action-relation-reviews"], "action-relation-review");
  assert.deepEqual(graph.producedArtifacts, ["narrative.action-relation-graph-projections"]);
});
