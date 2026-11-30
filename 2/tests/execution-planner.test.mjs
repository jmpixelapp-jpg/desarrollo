import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  DEFAULT_NARRATIVE_PLAN_STAGES,
  MAX_NARRATIVE_PLAN_STAGES
} from "../dist/index.js";

const base = (overrides = {}) => ({
  requestId: "plan-001",
  projectId: "novel-a",
  documentIds: ["chapter-1"],
  requestedModuleIds: ["implicit-subject-candidates"],
  availableArtifacts: ["narrative.document-snapshot"],
  ...overrides
});

test("creates a deterministic plan in registry order regardless of request order", () => {
  const first = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["implicit-subject-candidates", "entity-mentions"],
    availableArtifacts: ["narrative.document-snapshot", "narrative.entity-catalog"]
  }));
  const second = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["entity-mentions", "implicit-subject-candidates"],
    availableArtifacts: ["narrative.entity-catalog", "narrative.document-snapshot"]
  }));

  assert.equal(first.status, "schedulable");
  assert.deepEqual(first.includedModuleIds, ["entity-mentions", "implicit-subject-candidates"]);
  assert.deepEqual(first, second);
  assert.equal(first.executionState, "not-executed");
});

test("does not turn implementation imports into separate execution stages", () => {
  const plan = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["descriptive-mentions"],
    availableArtifacts: ["narrative.document-snapshot", "narrative.entity-catalog"]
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
    availableArtifacts: ["narrative.document-snapshot"]
  }));

  assert.equal(plan.status, "blocked");
  assert.equal(plan.stages[0].status, "blocked");
  assert.deepEqual(plan.stages[0].missingArtifacts, ["narrative.entity-catalog"]);
  assert.ok(plan.omissions.some(item => item.includes("narrative.entity-catalog")));
});

test("requires explicit pronoun references and the external provider before scheduling antecedent analysis", () => {
  const missingProvider = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["pronoun-antecedents"],
    availableArtifacts: [
      "narrative.document-snapshot",
      "narrative.entity-catalog",
      "narrative.explicit-pronoun-references"
    ]
  }));
  assert.equal(missingProvider.stages[0].status, "blocked");
  assert.deepEqual(
    missingProvider.stages[0].missingExternalDependencies,
    ["explicit-pronoun-reference-provider"]
  );

  const ready = createNarrativeExecutionPlan(base({
    requestedModuleIds: ["pronoun-antecedents"],
    availableArtifacts: [
      "narrative.document-snapshot",
      "narrative.entity-catalog",
      "narrative.explicit-pronoun-references"
    ],
    availableExternalDependencies: ["explicit-pronoun-reference-provider"]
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
    availableArtifacts: ["canonical.epub-import-result"],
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
    availableArtifacts: ["narrative.document-snapshot", "narrative.entity-catalog"],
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
    availableArtifacts: ["narrative.not-a-known-artifact"]
  })), /Artefacto desconocido/u);
  assert.throws(() => createNarrativeExecutionPlan(base({
    availableExternalDependencies: ["unknown-provider"]
  })), /Dependencia externa desconocida/u);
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
    availableArtifacts: ["narrative.document-snapshot", "narrative.entity-catalog"]
  })), /no fue solicitado/u);
});

test("keeps planning isolated by project and document IDs without mutating input", () => {
  const input = base();
  const before = JSON.stringify(input);
  const first = createNarrativeExecutionPlan(input);
  const second = createNarrativeExecutionPlan(base({ projectId: "novel-b" }));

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
