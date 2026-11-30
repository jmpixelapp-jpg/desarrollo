import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  createNarrativeRuntimeConsumerAudit,
  NARRATIVE_RUNTIME_CONSUMER_AUDIT_VERSION,
  NARRATIVE_MODULE_REGISTRY_VERSION,
  NARRATIVE_EXECUTION_RUNNER_VERSION
} from "../dist/index.js";

const projectId = "novel-a";
const documentIds = ["chapter-1"];
const documentRevisions = { "chapter-1": 9 };

const documentArtifact = (artifactId, payload = { source: "test" }) => ({
  artifactId,
  projectId,
  documentRevisions,
  payload
});
const projectArtifact = (artifactId, payload = { entries: [] }) => ({
  artifactId,
  projectId,
  documentRevisions: {},
  payload
});

const makePlan = (overrides = {}) => createNarrativeExecutionPlan({
  requestId: "runtime-audit-plan",
  projectId,
  documentIds,
  documentRevisions,
  requestedModuleIds: ["entity-mentions"],
  availableArtifacts: [
    { artifactId: "narrative.document-snapshot-set", projectId, documentRevisions },
    { artifactId: "narrative.entity-catalog", projectId, documentRevisions: {} }
  ],
  ...overrides
});

const makeRun = async (plan = makePlan(), overrides = {}) => executeNarrativeExecutionPlan({
  executionId: "runtime-audit-run",
  plan,
  initialArtifacts: [
    documentArtifact("narrative.document-snapshot-set", {
      documents: [{
        projectId,
        documentId: "chapter-1",
        revision: 9,
        language: "es",
        sourceFormat: "txt",
        text: "Ana llegó."
      }]
    }),
    projectArtifact("narrative.entity-catalog", {
      entities: [{ projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: [] }]
    })
  ],
  handlers: {
    "entity-mentions": async () => ({
      status: "complete",
      artifacts: [documentArtifact("narrative.entity-mention-candidates", { findings: [] })]
    })
  },
  now: (() => { let value = 0; return () => value++; })(),
  ...overrides
});

test("publishes a deterministic complete registry-to-handler and artifact-consumer map", () => {
  const report = createNarrativeRuntimeConsumerAudit();
  assert.equal(report.auditVersion, NARRATIVE_RUNTIME_CONSUMER_AUDIT_VERSION);
  assert.equal(report.registryVersion, NARRATIVE_MODULE_REGISTRY_VERSION);
  assert.equal(report.modules.length, 13);
  assert.equal(report.summary.registeredModuleCount, 13);
  assert.equal(report.summary.firstPartyHandlerModuleCount, 12);
  assert.equal(report.summary.hostInjectedHandlerModuleCount, 1);
  assert.equal(report.summary.callerSuppliedHandlerModuleCount, 0);
  assert.deepEqual(report, createNarrativeRuntimeConsumerAudit());
  assert.equal(Object.isFrozen(report), true);
  assert.equal(Object.isFrozen(report.modules), true);
  assert.equal(Object.isFrozen(report.artifacts), true);
  assert.equal(Object.isFrozen(report.summary), true);
});

test("distinguishes first-party handlers from the host-injected domain audit", () => {
  const report = createNarrativeRuntimeConsumerAudit();
  const entity = report.modules.find(module => module.moduleId === "entity-mentions");
  const domainAudit = report.modules.find(module => module.moduleId === "domain-extraction-audit");
  assert.equal(entity.handlerProvision, "first-party");
  assert.equal(domainAudit.handlerProvision, "host-injected");
  assert.ok(domainAudit.externalDependencies.includes("narrative-domain-extraction-audit.host-function"));
});

test("maps multiple registered producers and every declared consumer for shared artifacts", () => {
  const report = createNarrativeRuntimeConsumerAudit();
  const flow = report.artifacts.find(artifact => artifact.artifactId === "narrative.document-snapshot-set");
  assert.deepEqual(flow.producerModuleIds, [
    "canonical-document-adapter",
    "canonical-book-adapter",
    "canonical-epub-import-adapter"
  ]);
  assert.equal(flow.producerResolution, "multiple-registered-producers");
  assert.ok(flow.consumerModuleIds.includes("entity-mentions"));
  assert.equal(flow.scope, "documents");
});

test("reports the real plan binding to a caller-provided artifact and its scope", () => {
  const plan = makePlan();
  const report = createNarrativeRuntimeConsumerAudit({ plan });
  assert.equal(report.planId, plan.planId);
  assert.equal(report.projectId, projectId);
  const entity = report.modules.find(module => module.moduleId === "entity-mentions");
  assert.equal(entity.planStatus, "schedulable");
  assert.deepEqual(entity.consumedArtifacts.map(binding => binding.status), ["caller-input", "caller-input"]);
  assert.equal(report.summary.requestedModuleCount, 1);
  assert.equal(report.summary.plannedModuleCount, 1);
});

test("marks an unavailable host-bound stage as blocked without claiming execution", () => {
  const plan = createNarrativeExecutionPlan({
    requestId: "runtime-audit-blocked",
    projectId,
    documentIds,
    documentRevisions,
    requestedModuleIds: ["domain-extraction-audit"]
  });
  const report = createNarrativeRuntimeConsumerAudit({ plan });
  const module = report.modules.find(item => item.moduleId === "domain-extraction-audit");
  assert.equal(module.handlerProvision, "host-injected");
  assert.equal(module.planStatus, "blocked");
  assert.equal(module.runtime, undefined);
  assert.equal(report.summary.blockedPlanModuleCount, 1);
});

test("attaches only runner-measured costs and actual handler invocation status", async () => {
  const plan = makePlan();
  const run = await makeRun(plan);
  const report = createNarrativeRuntimeConsumerAudit({ plan, run });
  const entity = report.modules.find(module => module.moduleId === "entity-mentions");
  assert.equal(report.runnerVersion, NARRATIVE_EXECUTION_RUNNER_VERSION);
  assert.equal(report.executionId, run.executionId);
  assert.equal(entity.executionStatus, "completed");
  assert.equal(entity.runtime.handlerInvoked, true);
  assert.equal(entity.runtime.inputArtifactCount, 2);
  assert.equal(entity.runtime.validatedOutputArtifactCount, 1);
  assert.ok(entity.runtime.durationMs >= 0);
  assert.ok(entity.runtime.inputPayloadUtf16Units > 0);
  assert.ok(entity.runtime.validatedOutputPayloadUtf16Units > 0);
  assert.equal(report.summary.handlerInvokedModuleCount, 1);
  assert.equal(report.summary.totalInputPayloadUtf16Units, entity.runtime.inputPayloadUtf16Units);
  assert.equal(report.summary.totalValidatedOutputPayloadUtf16Units, entity.runtime.validatedOutputPayloadUtf16Units);
});

test("does not confuse a missing handler with a handler invocation", async () => {
  const plan = makePlan();
  const run = await makeRun(plan, { handlers: {} });
  const report = createNarrativeRuntimeConsumerAudit({ plan, run });
  const entity = report.modules.find(module => module.moduleId === "entity-mentions");
  assert.equal(entity.executionStatus, "unavailable");
  assert.equal(entity.runtime.handlerInvoked, false);
  assert.equal(report.summary.handlerInvokedModuleCount, 0);
  assert.equal(report.summary.unavailableModuleCount, 1);
});

test("rejects a run without its plan and rejects stale plan/run identities", async () => {
  const plan = makePlan();
  const run = await makeRun(plan);
  assert.throws(() => createNarrativeRuntimeConsumerAudit({ run }), /plan/u);
  assert.throws(() => createNarrativeRuntimeConsumerAudit({
    plan,
    run: { ...run, planId: "different-plan" }
  }), /no corresponde/u);
  assert.throws(() => createNarrativeRuntimeConsumerAudit({
    plan: { ...plan, registryVersion: "0.0.0" }
  }), /versiones/u);
});

test("rejects stage telemetry with inconsistent invocation and cost flags", async () => {
  const plan = makePlan();
  const run = await makeRun(plan);
  const stages = run.stages.map(stage => ({
    ...stage,
    handlerInvoked: false,
    durationMs: 4
  }));
  assert.throws(() => createNarrativeRuntimeConsumerAudit({
    plan,
    run: { ...run, stages }
  }), /sin invocación/u);
});
