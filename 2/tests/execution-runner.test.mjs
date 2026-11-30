import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  NARRATIVE_EXECUTION_RUNNER_VERSION,
  MAX_NARRATIVE_EXECUTION_DURATION_MS,
  MAX_NARRATIVE_EXECUTION_PAYLOAD_UTF16_UNITS
} from "../dist/index.js";

const projectId = "novel-a";
const documentIds = ["chapter-1"];
const documentRevisions = { "chapter-1": 9 };

const documentArtifact = (artifactId, payload = { source: "test" }, revision = 9, owner = projectId) => ({
  artifactId,
  projectId: owner,
  documentRevisions: { "chapter-1": revision },
  payload
});
const projectArtifact = (artifactId, payload = { entries: [] }) => ({
  artifactId,
  projectId,
  documentRevisions: {},
  payload
});

const makePlan = (overrides = {}) => createNarrativeExecutionPlan({
  requestId: "execution-plan-1",
  projectId,
  documentIds,
  documentRevisions,
  requestedModuleIds: ["implicit-subject-candidates"],
  availableArtifacts: [
    { artifactId: "narrative.document-snapshot-set", projectId, documentRevisions }
  ],
  ...overrides
});

const makeChainPlan = () => createNarrativeExecutionPlan({
  requestId: "execution-plan-chain",
  projectId,
  documentIds,
  documentRevisions,
  requestedModuleIds: ["entity-mentions", "canonical-document-adapter"],
  availableArtifacts: [
    documentArtifact("canonical.text-document-model"),
    projectArtifact("narrative.entity-catalog")
  ],
  availableExternalDependencies: ["Area-1 canonical document producer"]
});

const initialSnapshot = () => documentArtifact(
  "narrative.document-snapshot-set",
  { documents: [{ documentId: "chapter-1", revision: 9, text: "La mujer llegó." }] }
);
const initialCanonicalInputs = () => [
  documentArtifact("canonical.text-document-model", { schemaVersion: "1.0.0", nodes: [] }),
  projectArtifact("narrative.entity-catalog", { entities: [] })
];
const implicitOutputs = () => [
  documentArtifact("narrative.implicit-subject-candidates", { candidates: [] }),
  documentArtifact("narrative.implicit-subject-clause-relations", { relations: [] })
];
const completeImplicitHandler = async context => {
  assert.equal(context.projectId, projectId);
  assert.deepEqual(context.documentIds, documentIds);
  assert.equal(context.documentRevisions["chapter-1"], 9);
  assert.equal(Object.isFrozen(context.stage), true);
  assert.equal(Object.isFrozen(context.inputArtifacts), true);
  assert.equal(context.inputArtifacts["narrative.document-snapshot-set"].producedBy, "caller");
  return { status: "complete", artifacts: implicitOutputs() };
};
const runInput = (overrides = {}) => ({
  executionId: "execution-001",
  plan: makePlan(),
  initialArtifacts: [initialSnapshot()],
  handlers: { "implicit-subject-candidates": completeImplicitHandler },
  now: (() => { let value = 0; return () => value++; })(),
  ...overrides
});
const canonicalDocumentHandler = async () => ({
  status: "complete",
  artifacts: [
    documentArtifact("narrative.document-snapshot-set", { documents: ["adapted"] }),
    documentArtifact("narrative.canonical-document-structure", { nodes: [] })
  ]
});
const entityMentionHandler = async context => {
  assert.equal(
    context.inputArtifacts["narrative.document-snapshot-set"].producedBy,
    "canonical-document-adapter"
  );
  assert.equal(
    context.inputArtifacts["narrative.entity-catalog"].producedBy,
    "caller"
  );
  return {
    status: "complete",
    artifacts: [documentArtifact("narrative.entity-mention-candidates", { mentions: [] })]
  };
};
const chainRunInput = (overrides = {}) => ({
  executionId: "execution-chain",
  plan: makeChainPlan(),
  initialArtifacts: initialCanonicalInputs(),
  availableExternalDependencies: ["Area-1 canonical document producer"],
  handlers: {
    "canonical-document-adapter": canonicalDocumentHandler,
    "entity-mentions": entityMentionHandler
  },
  now: (() => { let value = 0; return () => value++; })(),
  ...overrides
});

test("executes a schedulable plan through explicit sequential handlers", async () => {
  const run = await executeNarrativeExecutionPlan(runInput());
  assert.equal(run.status, "complete");
  assert.equal(run.executionState, "finished");
  assert.equal(run.runnerVersion, NARRATIVE_EXECUTION_RUNNER_VERSION);
  assert.equal(run.runnerVersion, "0.3.0");
  assert.equal(run.registryVersion, "0.3.0");
  assert.equal(run.stages[0].status, "completed");
  assert.equal(run.stages[0].inputArtifactCount, 1);
  assert.ok(run.stages[0].inputPayloadUtf16Units > 0);
  assert.equal(run.stages[0].validatedOutputArtifactCount, 2);
  assert.ok(run.stages[0].validatedOutputPayloadUtf16Units > 0);
  assert.deepEqual(run.stages[0].producedArtifactIds, [
    "narrative.implicit-subject-candidates",
    "narrative.implicit-subject-clause-relations"
  ]);
  assert.deepEqual(run.stages[0].discardedArtifactIds, []);
  assert.equal(run.artifacts.length, 3);
  assert.equal(run.artifacts[1].producedBy, "implicit-subject-candidates");
  assert.ok(run.payloadUtf16Units > 0);
});

test("snapshots the validated plan before invoking a mutable caller handler", async () => {
  const mutablePlan = JSON.parse(JSON.stringify(makePlan()));
  const run = await executeNarrativeExecutionPlan(runInput({
    plan: mutablePlan,
    handlers: {
      "implicit-subject-candidates": async context => {
        mutablePlan.stages[0].producedArtifacts.length = 0;
        assert.ok(Object.isFrozen(context.stage.producedArtifacts));
        return { status: "complete", artifacts: implicitOutputs() };
      }
    }
  }));
  assert.equal(run.status, "complete");
});

test("rejects tampered stage metadata before invoking a handler", async () => {
  const forged = {
    ...makePlan(),
    stages: makePlan().stages.map(stage => ({ ...stage, moduleVersion: "999.0.0" }))
  };
  let invoked = false;
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    plan: forged,
    handlers: { "implicit-subject-candidates": async () => {
      invoked = true;
      return { status: "complete", artifacts: implicitOutputs() };
    } }
  })), /metadatos de etapa/u);
  assert.equal(invoked, false);
});

test("rejects plans from an unsupported planner or registry schema", async () => {
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    plan: { ...makePlan(), registryVersion: "0.1.0" }
  })), /versiones admitidos/u);
});

test("requires explicit opt-in before executing a blocked plan", async () => {
  const plan = makePlan({
    requestedModuleIds: ["entity-mentions"],
    availableArtifacts: [
      { artifactId: "narrative.document-snapshot-set", projectId, documentRevisions }
    ]
  });
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    plan,
    handlers: {},
    allowPartialPlan: false
  })), /allowPartialPlan/u);
});

test("reports blocked stages when a blocked plan is explicitly allowed", async () => {
  const plan = makePlan({
    requestedModuleIds: ["entity-mentions"],
    availableArtifacts: [
      { artifactId: "narrative.document-snapshot-set", projectId, documentRevisions }
    ]
  });
  const run = await executeNarrativeExecutionPlan(runInput({
    plan,
    handlers: {},
    allowPartialPlan: true
  }));
  assert.equal(run.status, "blocked");
  assert.equal(run.stages[0].status, "blocked");
  assert.deepEqual(run.stages[0].reasonCodes, ["plan-stage-blocked"]);
  assert.deepEqual(run.reasonCodes, ["plan-stage-blocked"]);
});

test("reports missing handlers as unavailable without importing modules implicitly", async () => {
  const run = await executeNarrativeExecutionPlan(runInput({ handlers: {} }));
  assert.equal(run.status, "unavailable");
  assert.equal(run.stages[0].status, "unavailable");
  assert.match(run.stages[0].error, /handler explícito/u);
  assert.deepEqual(run.stages[0].reasonCodes, ["handler-unavailable"]);
  assert.deepEqual(run.reasonCodes, ["handler-unavailable"]);
});

test("routes each artifact from the producer selected in the DAG", async () => {
  const run = await executeNarrativeExecutionPlan(chainRunInput());
  assert.equal(run.status, "complete");
  assert.deepEqual(run.stages.map(stage => stage.moduleId), [
    "canonical-document-adapter",
    "entity-mentions"
  ]);
  assert.ok(run.artifacts.some(artifact =>
    artifact.artifactId === "narrative.document-snapshot-set" &&
    artifact.producedBy === "canonical-document-adapter"
  ));
});

test("does not propagate artifacts from a partial producer to downstream stages", async () => {
  const run = await executeNarrativeExecutionPlan(chainRunInput({
    handlers: {
      "canonical-document-adapter": async () => ({
        status: "partial",
        artifacts: [documentArtifact("narrative.document-snapshot-set", { documents: [] })],
        omissions: ["La estructura quedó incompleta."]
      }),
      "entity-mentions": entityMentionHandler
    }
  }));
  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.equal(run.stages[0].validatedOutputArtifactCount, 1);
  assert.ok(run.stages[0].validatedOutputPayloadUtf16Units > 0);
  assert.deepEqual(run.stages[0].producedArtifactIds, []);
  assert.deepEqual(run.stages[0].discardedArtifactIds, ["narrative.document-snapshot-set"]);
  assert.equal(run.stages[1].status, "blocked");
  assert.deepEqual(run.stages[1].blockedByStages, ["canonical-document-adapter"]);
  assert.equal(run.artifacts.some(artifact =>
    artifact.producedBy === "canonical-document-adapter"
  ), false);
});

test("rejects unexplained partial handler output and discards it", async () => {
  const run = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "partial",
        artifacts: implicitOutputs()
      })
    }
  }));
  assert.equal(run.status, "failed");
  assert.equal(run.stages[0].status, "failed");
  assert.match(run.stages[0].error, /debe explicar/u);
  assert.equal(run.stages[0].discardedArtifactIds.length, 2);
});

test("contains handler exceptions and blocks downstream consumers", async () => {
  const run = await executeNarrativeExecutionPlan(chainRunInput({
    handlers: {
      "canonical-document-adapter": async () => {
        throw new Error("canonical adapter failure");
      },
      "entity-mentions": entityMentionHandler
    }
  }));
  assert.equal(run.status, "failed");
  assert.equal(run.stages[0].status, "failed");
  assert.match(run.stages[0].error, /canonical adapter failure/u);
  assert.deepEqual(run.stages[0].reasonCodes, ["handler-threw"]);
  assert.deepEqual(run.stages[1].reasonCodes, ["prerequisite-stage-incomplete"]);
  assert.deepEqual(run.reasonCodes, ["handler-threw", "prerequisite-stage-incomplete"]);
  assert.equal(run.stages[1].status, "blocked");
});

test("rejects undeclared and duplicate handler outputs", async () => {
  const undeclared = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "complete",
        artifacts: [documentArtifact("narrative.entity-mention-candidates")]
      })
    }
  }));
  assert.equal(undeclared.stages[0].status, "failed");
  assert.match(undeclared.stages[0].error, /no declarado/u);
  assert.deepEqual(undeclared.artifacts.map(item => item.artifactId), [
    "narrative.document-snapshot-set"
  ]);

  const duplicate = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "complete",
        artifacts: [
          documentArtifact("narrative.implicit-subject-candidates"),
          documentArtifact("narrative.implicit-subject-candidates")
        ]
      })
    }
  }));
  assert.equal(duplicate.stages[0].status, "failed");
  assert.match(duplicate.stages[0].error, /duplicado/u);
});

test("requires complete handlers to return every declared artifact", async () => {
  const run = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "complete",
        artifacts: [documentArtifact("narrative.implicit-subject-candidates")]
      })
    }
  }));
  assert.equal(run.stages[0].status, "failed");
  assert.match(run.stages[0].error, /todos los artefactos declarados/u);
});

test("rejects output artifacts with a different project or stale revision", async () => {
  const wrongProject = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "complete",
        artifacts: implicitOutputs().map(item => ({ ...item, projectId: "another-project" }))
      })
    }
  }));
  assert.equal(wrongProject.stages[0].status, "failed");
  assert.match(wrongProject.stages[0].error, /otro proyecto/u);

  const stale = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "complete",
        artifacts: implicitOutputs().map(item => ({
          ...item,
          documentRevisions: { "chapter-1": 8 }
        }))
      })
    }
  }));
  assert.equal(stale.stages[0].status, "failed");
  assert.match(stale.stages[0].error, /otra revisión/u);
});

test("validates caller artifacts before invoking handlers", async () => {
  let invoked = false;
  const invalid = await executeNarrativeExecutionPlan(runInput({
    initialArtifacts: [{
      ...initialSnapshot(),
      projectId: "another-project"
    }],
    handlers: { "implicit-subject-candidates": async () => {
      invoked = true;
      return { status: "complete", artifacts: implicitOutputs() };
    } }
  })).catch(error => error);
  assert.match(invalid.message, /otro proyecto/u);
  assert.equal(invoked, false);
});

test("rejects duplicate and unused caller artifacts", async () => {
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    initialArtifacts: [initialSnapshot(), initialSnapshot()]
  })), /duplicado/u);
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    initialArtifacts: [projectArtifact("narrative.entity-catalog")]
  })), /no utiliza/u);
});

test("rejects circular, non-finite and non-JSON payload values", async () => {
  const circular = {};
  circular.self = circular;
  for (const payload of [circular, { value: Number.NaN }, { value: () => "not-json" }]) {
    await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
      initialArtifacts: [documentArtifact("narrative.document-snapshot-set", payload)]
    })), /payload/u);
  }
});

test("rejects getters without invoking them and rejects sparse payload arrays", async () => {
  let getterInvoked = false;
  const payload = {};
  Object.defineProperty(payload, "secret", {
    enumerable: true,
    get() {
      getterInvoked = true;
      return "unexpected";
    }
  });
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    initialArtifacts: [documentArtifact("narrative.document-snapshot-set", payload)]
  })), /getters/u);
  assert.equal(getterInvoked, false);

  const sparse = [];
  sparse.length = 1;
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    initialArtifacts: [documentArtifact("narrative.document-snapshot-set", sparse)]
  })), /huecos/u);
});

test("rejects accessor-backed plan arrays without invoking getters", async () => {
  let getterInvoked = false;
  const forged = JSON.parse(JSON.stringify(makePlan()));
  Object.defineProperty(forged.stages, "0", {
    enumerable: true,
    get() {
      getterInvoked = true;
      return {};
    }
  });
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({ plan: forged })), /getters/u);
  assert.equal(getterInvoked, false);
});

test("freezes sanitized input payloads before exposing them to handlers", async () => {
  const run = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async context => {
        const payload = context.inputArtifacts["narrative.document-snapshot-set"].payload;
        assert.equal(Object.isFrozen(payload), true);
        assert.equal(Object.isFrozen(payload.documents), true);
        assert.throws(() => { payload.documents[0].text = "changed"; }, TypeError);
        return { status: "complete", artifacts: implicitOutputs() };
      }
    }
  }));
  assert.equal(run.status, "complete");
});

test("enforces a cumulative JSON payload budget before invoking a handler", async () => {
  let invoked = false;
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    maxPayloadUtf16Units: 3,
    initialArtifacts: [documentArtifact("narrative.document-snapshot-set", { text: "four" })],
    handlers: { "implicit-subject-candidates": async () => {
      invoked = true;
      return { status: "complete", artifacts: implicitOutputs() };
    } }
  })), /El payload supera el presupuesto agregado de claves o unidades UTF-16/u);
  assert.equal(invoked, false);
  assert.ok(MAX_NARRATIVE_EXECUTION_PAYLOAD_UTF16_UNITS >= 3);
});

test("contains a handler that returns after the global duration budget", async () => {
  const times = [0, 1, 10];
  let reads = 0;
  const run = await executeNarrativeExecutionPlan(runInput({
    maxDurationMs: 5,
    now: () => times[reads++] ?? 10
  }));
  assert.equal(run.status, "failed");
  assert.equal(run.stages[0].status, "failed");
  assert.match(run.stages[0].error, /excedió maxDurationMs/u);
  assert.deepEqual(run.stages[0].reasonCodes, ["handler-exceeded-duration-budget"]);
  assert.deepEqual(run.reasonCodes, ["handler-exceeded-duration-budget"]);
  assert.equal(MAX_NARRATIVE_EXECUTION_DURATION_MS, 120_000);
});

test("marks later stages cancelled after the global deadline is exceeded", async () => {
  const times = [0, 1, 10];
  let reads = 0;
  const run = await executeNarrativeExecutionPlan(chainRunInput({
    maxDurationMs: 5,
    now: () => times[reads++] ?? 10
  }));
  assert.equal(run.status, "cancelled");
  assert.equal(run.stages[0].status, "failed");
  assert.equal(run.stages[1].status, "cancelled");
});

test("cooperatively cancels before handler invocation", async () => {
  let invoked = false;
  const run = await executeNarrativeExecutionPlan(runInput({
    isCancellationRequested: () => true,
    handlers: { "implicit-subject-candidates": async () => {
      invoked = true;
      return { status: "complete", artifacts: implicitOutputs() };
    } }
  }));
  assert.equal(invoked, false);
  assert.equal(run.status, "cancelled");
  assert.equal(run.stages[0].status, "cancelled");
  assert.deepEqual(run.stages[0].reasonCodes, ["caller-cancellation-requested"]);
  assert.deepEqual(run.reasonCodes, ["caller-cancellation-requested"]);
});

test("discards handler artifacts when cancellation is requested after the handler", async () => {
  let cancelled = false;
  const run = await executeNarrativeExecutionPlan(runInput({
    isCancellationRequested: () => cancelled,
    handlers: {
      "implicit-subject-candidates": async () => {
        cancelled = true;
        return { status: "complete", artifacts: implicitOutputs() };
      }
    }
  }));
  assert.equal(run.status, "cancelled");
  assert.equal(run.stages[0].status, "cancelled");
  assert.equal(run.artifacts.length, 1);
});

test("keeps cooperative cancellation latched if the caller signal resets before handler return", async () => {
  let checks = 0;
  const run = await executeNarrativeExecutionPlan(runInput({
    isCancellationRequested: () => {
      checks += 1;
      return checks === 2;
    },
    handlers: {
      "implicit-subject-candidates": async context => {
        assert.equal(context.shouldStop(), true);
        return { status: "complete", artifacts: implicitOutputs() };
      }
    }
  }));
  assert.equal(run.status, "cancelled");
  assert.equal(run.stages[0].status, "cancelled");
  assert.equal(run.artifacts.length, 1);
});

test("latches cancellation across the remaining stages", async () => {
  let checks = 0;
  let invoked = 0;
  const run = await executeNarrativeExecutionPlan(chainRunInput({
    handlers: {
      "canonical-document-adapter": async () => {
        invoked += 1;
        return { status: "complete", artifacts: [
          documentArtifact("narrative.document-snapshot-set"),
          documentArtifact("narrative.canonical-document-structure")
        ] };
      },
      "entity-mentions": entityMentionHandler
    },
    isCancellationRequested: () => {
      checks += 1;
      return checks === 2;
    }
  }));
  assert.equal(invoked, 1);
  assert.equal(run.stages[0].status, "cancelled");
  assert.equal(run.stages[1].status, "cancelled");
});

test("contains cancellation callback exceptions as execution failures", async () => {
  const run = await executeNarrativeExecutionPlan(runInput({
    isCancellationRequested: () => {
      throw new Error("cancel probe failure");
    }
  }));
  assert.equal(run.status, "failed");
  assert.equal(run.stages[0].status, "failed");
  assert.match(run.stages[0].error, /callback de cancelación/u);
  assert.deepEqual(run.stages[0].reasonCodes, ["cancellation-probe-failed"]);
  assert.deepEqual(run.reasonCodes, ["cancellation-probe-failed"]);
});

test("lets long-running handlers cooperatively poll the global deadline", async () => {
  const times = [0, 1, 6, 6];
  let reads = 0;
  let shouldStop = false;
  const run = await executeNarrativeExecutionPlan(runInput({
    maxDurationMs: 5,
    now: () => times[reads++] ?? 6,
    handlers: {
      "implicit-subject-candidates": async context => {
        shouldStop = context.shouldStop();
        return { status: "complete", artifacts: implicitOutputs() };
      }
    }
  }));
  assert.equal(shouldStop, true);
  assert.equal(run.status, "cancelled");
  assert.equal(run.stages[0].status, "cancelled");
  assert.equal(run.artifacts.length, 1);
});

test("rejects non-monotonic clocks without storing stage outputs", async () => {
  const times = [0, 1, 0];
  let reads = 0;
  const run = await executeNarrativeExecutionPlan(runInput({
    now: () => times[reads++] ?? 0
  }));
  assert.equal(run.status, "failed");
  assert.equal(run.stages[0].status, "failed");
  assert.equal(run.artifacts.length, 1);
});

test("rejects unknown handlers and malformed handler diagnostics", async () => {
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    handlers: { "unknown-handler": async () => ({ status: "complete", artifacts: [] }) }
  })), /no está en el plan/u);

  const badWarnings = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "complete",
        artifacts: implicitOutputs(),
        warnings: "not-an-array"
      })
    }
  }));
  assert.equal(badWarnings.stages[0].status, "failed");
  assert.match(badWarnings.stages[0].error, /handler warnings/u);
  assert.deepEqual(badWarnings.stages[0].reasonCodes, ["handler-diagnostics-invalid"]);
});

test("requires explicit partial-plan opt-in and preserves module omissions in the final status", async () => {
  const plan = makePlan({
    requestedModuleIds: ["entity-mentions", "implicit-subject-candidates"],
    availableArtifacts: [
      { artifactId: "narrative.document-snapshot-set", projectId, documentRevisions },
      projectArtifact("narrative.entity-catalog")
    ],
    maxStages: 1
  });
  const run = await executeNarrativeExecutionPlan({
    executionId: "execution-partial-plan",
    plan,
    initialArtifacts: [
      initialSnapshot(),
      projectArtifact("narrative.entity-catalog")
    ],
    handlers: {
      "entity-mentions": async () => ({
        status: "complete",
        artifacts: [documentArtifact("narrative.entity-mention-candidates", { mentions: [] })]
      })
    },
    allowPartialPlan: true,
    now: (() => { let value = 0; return () => value++; })()
  });
  assert.equal(run.status, "partial");
  assert.ok(run.omissions.some(value => value.includes("implicit-subject-candidates")));
  assert.deepEqual(run.reasonCodes, ["plan-modules-omitted"]);
});

test("enforces caller-provided duration, payload and input shape limits", async () => {
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    isCancellationRequested: "true"
  })), /debe ser una función/u);
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    maxDurationMs: MAX_NARRATIVE_EXECUTION_DURATION_MS + 1
  })), /maxDurationMs/u);
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    maxPayloadUtf16Units: MAX_NARRATIVE_EXECUTION_PAYLOAD_UTF16_UNITS + 1
  })), /maxPayloadUtf16Units/u);
  await assert.rejects(() => executeNarrativeExecutionPlan(runInput({
    extraProperty: true
  })), /propiedades no admitidas/u);
});

test("requires handler results to contain only the declared response fields", async () => {
  const run = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "complete",
        artifacts: implicitOutputs(),
        debug: "not allowed"
      })
    }
  }));
  assert.equal(run.stages[0].status, "failed");
  assert.match(run.stages[0].error, /propiedades no admitidas/u);
});


test("requires external dependency reconfirmation at dispatch time", async () => {
  let invoked = false;
  await assert.rejects(() => executeNarrativeExecutionPlan(chainRunInput({
    availableExternalDependencies: [],
    handlers: {
      "canonical-document-adapter": async () => {
        invoked = true;
        return canonicalDocumentHandler();
      },
      "entity-mentions": entityMentionHandler
    }
  })), /Falta reconfirmar en ejecución/u);
  assert.equal(invoked, false);

  await assert.rejects(() => executeNarrativeExecutionPlan(chainRunInput({
    availableExternalDependencies: ["unknown-provider"]
  })), /Dependencia externa desconocida/u);
});


test("reports payload costs independently for each stage in a multi-stage DAG", async () => {
  const run = await executeNarrativeExecutionPlan(chainRunInput());
  assert.equal(run.status, "complete");
  assert.equal(run.stages.length, 2);
  assert.equal(run.stages[0].inputArtifactCount, 1);
  assert.equal(run.stages[0].validatedOutputArtifactCount, 2);
  assert.ok(run.stages[0].inputPayloadUtf16Units > 0);
  assert.ok(run.stages[0].validatedOutputPayloadUtf16Units > 0);
  assert.equal(run.stages[1].inputArtifactCount, 2);
  assert.equal(run.stages[1].validatedOutputArtifactCount, 1);
  assert.ok(run.stages[1].inputPayloadUtf16Units > 0);
  assert.ok(run.stages[1].validatedOutputPayloadUtf16Units > 0);
});


test("emits stable reason codes for partial handler results without parsing human diagnostics", async () => {
  const run = await executeNarrativeExecutionPlan(runInput({
    handlers: {
      "implicit-subject-candidates": async () => ({
        status: "partial",
        artifacts: [],
        warnings: ["El proveedor agotó su presupuesto."],
        omissions: ["Se omitieron referencias posteriores al límite."]
      })
    }
  }));

  assert.equal(run.status, "partial");
  assert.equal(run.stages[0].status, "partial");
  assert.deepEqual(run.stages[0].reasonCodes, ["handler-reported-partial"]);
  assert.deepEqual(run.reasonCodes, ["handler-reported-partial"]);
  assert.deepEqual(run.stages[0].warnings, ["El proveedor agotó su presupuesto."]);
  assert.deepEqual(run.stages[0].omissions, ["Se omitieron referencias posteriores al límite."]);
  assert.equal(run.artifacts.length, 1);
});

test("keeps reason codes ordered, unique and project-local across a failed execution", async () => {
  const run = await executeNarrativeExecutionPlan(chainRunInput({
    handlers: {
      "canonical-document-adapter": async () => {
        throw new Error("failure");
      },
      "entity-mentions": entityMentionHandler
    }
  }));
  assert.deepEqual(run.reasonCodes, [
    "handler-threw",
    "prerequisite-stage-incomplete"
  ]);
  assert.equal(new Set(run.reasonCodes).size, run.reasonCodes.length);
  assert.equal(run.projectId, projectId);
  assert.equal(Object.isFrozen(run.reasonCodes), true);
  assert.equal(Object.isFrozen(run.stages[0].reasonCodes), true);
});
