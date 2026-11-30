import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNarrativeRuntimeAudit,
  getNarrativeModuleById,
  getBuiltInNarrativeHandlerModuleIds,
  MAX_NARRATIVE_RUNTIME_AUDIT_RUNS,
  MAX_NARRATIVE_RUNTIME_AUDIT_STAGES_PER_RUN,
  NARRATIVE_RUNTIME_AUDIT_VERSION,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

function executionRun(stages, extra = {}) {
  return { registryVersion: "0.3.0", stages, ...extra };
}

function stage(moduleId, overrides = {}) {
  return {
    moduleId,
    status: "completed",
    durationMs: 4,
    inputArtifactCount: 2,
    inputPayloadUtf16Units: 100,
    validatedOutputArtifactCount: 1,
    validatedOutputPayloadUtf16Units: 80,
    ...overrides
  };
}

test("builds a deterministic artifact consumer map from the real module registry", () => {
  const audit = buildNarrativeRuntimeAudit();
  assert.equal(audit.auditVersion, NARRATIVE_RUNTIME_AUDIT_VERSION);
  assert.equal(audit.registryVersion, "0.3.0");
  assert.equal(audit.registeredModuleCount, 13);
  assert.equal(audit.firstPartyHandlerCount, getBuiltInNarrativeHandlerModuleIds().length);
  assert.equal(audit.callerInjectedHandlerCount, 1);
  assert.equal(audit.sourceRunCount, 0);

  const snapshots = audit.artifactFlows.find(item => item.artifactId === "narrative.document-snapshot-set");
  assert.ok(snapshots);
  assert.deepEqual(snapshots.producerModuleIds, [
    "canonical-book-adapter", "canonical-document-adapter", "canonical-epub-import-adapter"
  ]);
  assert.ok(snapshots.consumerModuleIds.includes("entity-mentions"));
  assert.equal(snapshots.providerMode, "select-one-registered-producer");

  const entities = audit.modules.find(item => item.moduleId === "entity-mentions");
  assert.ok(entities);
  assert.equal(entities.handlerMode, "first-party-built-in");
  assert.deepEqual(entities.artifactProducersByInput["narrative.entity-catalog"], []);
  assert.equal(entities.metrics.observationCount, 0);
  assert.ok(Object.isFrozen(audit.modules));
  assert.ok(Object.isFrozen(entities.artifactConsumersByOutput));
});

test("distinguishes built-in handlers from host-injected modules", () => {
  const audit = buildNarrativeRuntimeAudit();
  const builtInIds = new Set(getBuiltInNarrativeHandlerModuleIds());
  for (const module of audit.modules) {
    assert.equal(module.handlerMode === "first-party-built-in", builtInIds.has(module.moduleId));
  }
  const domainAudit = audit.modules.find(item => item.moduleId === "domain-extraction-audit");
  assert.ok(domainAudit);
  assert.equal(domainAudit.handlerMode, "caller-injected");
  assert.deepEqual(domainAudit.externalDependencies, ["narrative-domain-extraction-audit.host-function"]);
});

test("aggregates observed stage durations, statuses and payload costs by module", () => {
  const audit = buildNarrativeRuntimeAudit({
    runs: [
      executionRun([stage("entity-mentions", { durationMs: 2, inputPayloadUtf16Units: 40 })]),
      executionRun([
        stage("entity-mentions", {
          status: "failed",
          durationMs: 5.5,
          inputArtifactCount: 3,
          inputPayloadUtf16Units: 60,
          validatedOutputArtifactCount: 0,
          validatedOutputPayloadUtf16Units: 0
        }),
        stage("assertion-recurrence", { durationMs: 1, inputArtifactCount: 1 })
      ])
    ]
  });
  const entity = audit.modules.find(item => item.moduleId === "entity-mentions");
  assert.ok(entity);
  assert.equal(entity.metrics.observationCount, 2);
  assert.deepEqual(entity.metrics.statusCounts, {
    completed: 1, partial: 0, blocked: 0, unavailable: 0, failed: 1, cancelled: 0
  });
  assert.equal(entity.metrics.totalDurationMs, 7.5);
  assert.equal(entity.metrics.meanDurationMs, 3.75);
  assert.equal(entity.metrics.maxDurationMs, 5.5);
  assert.equal(entity.metrics.totalInputArtifactCount, 5);
  assert.equal(entity.metrics.totalInputPayloadUtf16Units, 100);
  assert.equal(entity.metrics.totalValidatedOutputArtifactCount, 1);
  assert.equal(entity.metrics.totalValidatedOutputPayloadUtf16Units, 80);
  const assertions = audit.modules.find(item => item.moduleId === "assertion-recurrence");
  assert.ok(assertions);
  assert.equal(assertions.metrics.observationCount, 1);
  assert.equal(audit.sourceRunCount, 2);
});

test("does not copy project, document, execution or manuscript content into the report", () => {
  const audit = buildNarrativeRuntimeAudit({
    runs: [executionRun(
      [stage("entity-mentions", { error: "private manuscript excerpt" })],
      { executionId: "private-execution-id", projectId: "private-project-id" }
    )]
  });
  const serialized = JSON.stringify(audit);
  for (const secret of ["private-execution-id", "private-project-id", "private manuscript excerpt"]) {
    assert.equal(serialized.includes(secret), false);
  }
});

test("returns the same result for the same registry and measurements", () => {
  const runs = [executionRun([stage("entity-mentions")])];
  assert.deepEqual(buildNarrativeRuntimeAudit({ runs }), buildNarrativeRuntimeAudit({ runs }));
});

test("rejects unknown module IDs and unknown runtime statuses", () => {
  assert.throws(
    () => buildNarrativeRuntimeAudit({ runs: [executionRun([stage("not-registered")])] }),
    /moduleId desconocido/u
  );
  assert.throws(
    () => buildNarrativeRuntimeAudit({ runs: [executionRun([stage("entity-mentions", { status: "success" })])] }),
    /status no es válido/u
  );
});

test("rejects malformed counters, durations and duplicate module stages", () => {
  for (const malformed of [
    stage("entity-mentions", { durationMs: -1 }),
    stage("entity-mentions", { inputPayloadUtf16Units: Number.MAX_SAFE_INTEGER + 1 }),
    stage("entity-mentions", { validatedOutputArtifactCount: 1.25 })
  ]) {
    assert.throws(() => buildNarrativeRuntimeAudit({ runs: [executionRun([malformed])] }));
  }
  assert.throws(
    () => buildNarrativeRuntimeAudit({
      runs: [executionRun([stage("entity-mentions"), stage("entity-mentions")])]
    }),
    /duplica un módulo/u
  );
});

test("rejects sparse arrays, accessors and over-budget audit input", () => {
  const sparse = new Array(1);
  assert.throws(() => buildNarrativeRuntimeAudit({ runs: [executionRun(sparse)] }), /denso/u);

  let calls = 0;
  const hostile = { registryVersion: "0.3.0" };
  Object.defineProperty(hostile, "stages", {
    enumerable: true,
    get() { calls += 1; return []; }
  });
  assert.throws(() => buildNarrativeRuntimeAudit({ runs: [hostile] }), /propiedad de datos/u);
  assert.equal(calls, 0);

  assert.throws(
    () => buildNarrativeRuntimeAudit({ runs: new Array(MAX_NARRATIVE_RUNTIME_AUDIT_RUNS + 1).fill(executionRun([])) }),
    /límite/u
  );
  assert.equal(MAX_NARRATIVE_RUNTIME_AUDIT_STAGES_PER_RUN, 50);
});

test("retains producer/consumer links and exposes unconsumed outputs explicitly", () => {
  const audit = buildNarrativeRuntimeAudit();
  for (const module of audit.modules) {
    const descriptor = getNarrativeModuleById(module.moduleId);
    assert.ok(descriptor);
    for (const artifactId of module.producedArtifacts) {
      const flow = audit.artifactFlows.find(item => item.artifactId === artifactId);
      assert.ok(flow);
      assert.ok(flow.producerModuleIds.includes(module.moduleId));
    }
  }
  assert.ok(Array.isArray(audit.artifactsWithoutRegisteredConsumers));
});


test("rejects an accessor at the audit input boundary without invoking it", () => {
  let calls = 0;
  const input = {};
  Object.defineProperty(input, "runs", {
    enumerable: true,
    get() { calls += 1; return []; }
  });
  assert.throws(() => buildNarrativeRuntimeAudit(input), /propiedad de datos/u);
  assert.equal(calls, 0);
});


test("advertises the runtime registry and measured-cost audit capability", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.equal(adapter.version, "0.12.16");
  assert.ok(adapter.getCapabilities().includes("narrative-runtime-audit.registry-consumer-map"));
  assert.ok(adapter.getCapabilities().includes("narrative-runtime-audit.measured-module-costs"));
});


test("rejects observations emitted by another registry version", () => {
  assert.throws(
    () => buildNarrativeRuntimeAudit({
      runs: [{ registryVersion: "0.2.0", stages: [stage("entity-mentions")] }]
    }),
    /otra versión del registro/u
  );
});
