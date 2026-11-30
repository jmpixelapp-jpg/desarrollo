import test from "node:test";
import assert from "node:assert/strict";
import {
  getNarrativeModuleRegistry,
  getBuiltInNarrativeHandlerModuleIds,
  getNarrativeRuntimeConsumerMap,
  summarizeNarrativeExecutionCosts,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

const registry = getNarrativeModuleRegistry();

test("maps registry modules, handlers and artifact providers/consumers separately", () => {
  const map = getNarrativeRuntimeConsumerMap();
  assert.equal(map.registryVersion, "0.5.0");
  assert.equal(map.modules.length, registry.length);
  assert.deepEqual(map.modules.map(item => item.moduleId), registry.map(item => item.id));
  assert.deepEqual(map.builtInHandlerModuleIds, getBuiltInNarrativeHandlerModuleIds());
  assert.deepEqual(map.hostInjectedModuleIds, ["domain-extraction-audit"]);
  assert.deepEqual(map.unwiredModuleIds, []);
  assert.deepEqual(map.unavailableBuiltInHandlerModuleIds, ["domain-extraction-audit"]);

  const audit = map.modules.find(item => item.moduleId === "domain-extraction-audit");
  assert.ok(audit);
  assert.equal(audit.runtimeRoute, "host-injected");
  assert.equal(audit.hasBuiltInHandler, false);

  const entity = map.modules.find(item => item.moduleId === "entity-mentions");
  const descriptive = map.modules.find(item => item.moduleId === "descriptive-mentions");
  const documentAdapter = map.modules.find(item => item.moduleId === "canonical-document-adapter");
  assert.ok(entity && descriptive && documentAdapter);
  assert.deepEqual(entity.consumedByModuleIds, []);
  assert.ok(descriptive.implementationDependencies.includes("entity-mentions"));
  assert.deepEqual(descriptive.executionPrerequisites, []);
  assert.ok(documentAdapter.consumedByModuleIds.includes("entity-mentions"));
  assert.ok(entity.providersOfRequiredArtifacts.includes("canonical-document-adapter"));
  assert.ok(entity.requiredArtifactsNotProducedByRegistry.includes("narrative.entity-catalog"));
});

test("separates provider operations from registered DAG modules", () => {
  const routes = getNarrativeRuntimeConsumerMap().providerOperations;
  const entity = routes.find(item => item.operation === "narrative-entity-recurrence");
  const assertion = routes.find(item => item.operation === "narrative-assertion-recurrence");
  const objects = routes.find(item => item.operation === "narrative-object-event-mentions");
  const relations = routes.find(item => item.operation === "narrative-action-relations");
  const review = routes.find(item => item.operation === "narrative-object-event-review");
  assert.equal(entity?.registryModuleId, "entity-mentions");
  assert.equal(entity?.registeredInDag, true);
  assert.equal(assertion?.registryModuleId, "assertion-recurrence");
  assert.equal(assertion?.runnerAlsoAvailable, true);
  assert.equal(objects?.registryModuleId, "object-event-mentions");
  assert.equal(objects?.registeredInDag, true);
  assert.equal(objects?.runnerAlsoAvailable, true);
  assert.equal(review?.registryModuleId, "object-event-review");
  assert.equal(review?.registeredInDag, true);
  assert.equal(review?.runnerAlsoAvailable, true);
  assert.equal(review?.producerFunction, "reviewNarrativeObjectEventMentions");
  assert.equal(relations?.registryModuleId, "action-relation-candidates");
  assert.equal(relations?.registeredInDag, true);
  assert.equal(relations?.runnerAlsoAvailable, true);
});

test("identifies public APIs outside the registry and DAG", () => {
  const apis = getNarrativeRuntimeConsumerMap().standalonePublicApisOutsideDag;
  const relation = apis.find(item => item.apiId === "narrative-action-relation-candidates");
  const objectMentions = apis.find(item => item.apiId === "narrative-object-event-mentions");
  const objectReview = apis.find(item => item.apiId === "narrative-object-event-review");
  const validator = apis.find(item => item.apiId === "narrative-object-events");
  assert.equal(relation, undefined);
  assert.equal(objectMentions, undefined);
  assert.equal(objectReview, undefined);
  assert.equal(validator?.kind, "contract-validator");
});

test("identifies the host dialogue adapter and registered downstream consumer", () => {
  const item = getNarrativeRuntimeConsumerMap().hostAdaptersOutsideDag.find(
    adapter => adapter.adapterId === "dialogue-participant-resolution"
  );
  assert.ok(item);
  assert.equal(item.registeredInDag, false);
  assert.equal(item.producedArtifactId, "narrative.dialogue-participant-assignments");
  assert.deepEqual(item.consumedByModuleIds, ["pronoun-antecedents"]);
});

test("returns a deeply frozen runtime map", () => {
  const map = getNarrativeRuntimeConsumerMap();
  assert.equal(Object.isFrozen(map), true);
  assert.equal(Object.isFrozen(map.modules), true);
  assert.equal(Object.isFrozen(map.providerOperations), true);
  assert.equal(Object.isFrozen(map.standalonePublicApisOutsideDag), true);
  assert.equal(Object.isFrozen(map.hostAdaptersOutsideDag), true);
  for (const module of map.modules) {
    assert.equal(Object.isFrozen(module), true, module.moduleId);
    assert.equal(Object.isFrozen(module.providerOperations), true, module.moduleId);
    assert.equal(Object.isFrozen(module.implementationDependencies), true, module.moduleId);
    assert.equal(Object.isFrozen(module.executionPrerequisites), true, module.moduleId);
    assert.equal(Object.isFrozen(module.requiredArtifacts), true, module.moduleId);
    assert.equal(Object.isFrozen(module.providersOfRequiredArtifacts), true, module.moduleId);
    assert.equal(Object.isFrozen(module.requiredArtifactsNotProducedByRegistry), true, module.moduleId);
    assert.equal(Object.isFrozen(module.producedArtifacts), true, module.moduleId);
    assert.equal(Object.isFrozen(module.consumedByModuleIds), true, module.moduleId);
  }
});

test("aggregates runner stage measurements deterministically per module", () => {
  const runs = [
    { stages: [
      {
        moduleId: "entity-mentions", status: "completed", durationMs: 10,
        inputArtifactCount: 2, inputPayloadUtf16Units: 100,
        validatedOutputArtifactCount: 1, validatedOutputPayloadUtf16Units: 40
      },
      {
        moduleId: "assertion-recurrence", status: "partial", durationMs: 30,
        inputArtifactCount: 1, inputPayloadUtf16Units: 200,
        validatedOutputArtifactCount: 1, validatedOutputPayloadUtf16Units: 80
      }
    ] },
    { stages: [
      {
        moduleId: "entity-mentions", status: "failed", durationMs: 20,
        inputArtifactCount: 1, inputPayloadUtf16Units: 50,
        validatedOutputArtifactCount: 0, validatedOutputPayloadUtf16Units: 0
      }
    ] }
  ];
  const rows = summarizeNarrativeExecutionCosts(runs);
  assert.deepEqual(rows.map(row => row.moduleId), ["assertion-recurrence", "entity-mentions"]);
  const entity = rows[1];
  assert.equal(entity.invocationCount, 2);
  assert.equal(entity.totalDurationMs, 30);
  assert.equal(entity.meanDurationMs, 15);
  assert.equal(entity.maxDurationMs, 20);
  assert.equal(entity.totalInputArtifactCount, 3);
  assert.equal(entity.totalInputPayloadUtf16Units, 150);
  assert.equal(entity.totalValidatedOutputArtifactCount, 1);
  assert.equal(entity.totalValidatedOutputPayloadUtf16Units, 40);
  assert.deepEqual(entity.statusCounts, {
    completed: 1, partial: 0, blocked: 0, unavailable: 0, failed: 1, cancelled: 0
  });
  assert.equal(rows[0].meanDurationMs, 30);
  assert.equal(Object.isFrozen(rows), true);
  assert.equal(Object.isFrozen(entity.statusCounts), true);
});

test("does not fabricate zero-cost rows for modules absent from supplied runs", () => {
  assert.deepEqual(summarizeNarrativeExecutionCosts([]), []);
});

test("accepts all direct provider operation aliases in the public adapter", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  for (const operation of [
    "narrative-entity-recurrence",
    "narrative-assertion-recurrence",
    "narrative-object-event-mentions",
    "narrative-object-event-review",
    "narrative-action-relations"
  ]) {
    assert.doesNotThrow(() => adapter.validateRequest({
      requestId: "provider-route-" + operation,
      projectId: "novel-a",
      documentIds: ["chapter-1"],
      operation
    }));
  }
});

test("rejects malformed measured costs", () => {
  assert.throws(() => summarizeNarrativeExecutionCosts(null), /lista de ejecuciones/u);
  assert.throws(() => summarizeNarrativeExecutionCosts([{
    stages: [{ moduleId: "entity-mentions", status: "completed", durationMs: -1 }]
  }]), /durationMs/u);
  assert.throws(() => summarizeNarrativeExecutionCosts([{
    stages: [{ moduleId: "entity-mentions", status: "unknown", durationMs: 1 }]
  }]), /estado de ejecución/u);
  assert.throws(() => summarizeNarrativeExecutionCosts([{
    stages: [{
      moduleId: "entity-mentions", status: "completed", durationMs: 1,
      inputArtifactCount: -1, inputPayloadUtf16Units: 1,
      validatedOutputArtifactCount: 1, validatedOutputPayloadUtf16Units: 1
    }]
  }]), /inputArtifactCount/u);
});

test("maps the human relation-review stage as runner-only and keeps its same-run dependency", () => {
  const map = getNarrativeRuntimeConsumerMap();
  const review = map.modules.find(item => item.moduleId === "action-relation-review");
  assert.ok(review);
  assert.equal(review.operation, "narrative-action-relation-review");
  assert.equal(review.runtimeRoute, "runner-only");
  assert.equal(review.hasBuiltInHandler, true);
  assert.deepEqual(review.executionPrerequisites, ["action-relation-candidates"]);
  assert.ok(review.requiredArtifacts.includes("narrative.action-relation-review-decisions"));
  assert.deepEqual(review.producedArtifacts, ["narrative.action-relation-reviews"]);
  assert.ok(review.providersOfRequiredArtifacts.includes("action-relation-candidates"));
});

test("maps project graph aggregation as runner-only and traces its same-run projection provider", () => {
  const map = getNarrativeRuntimeConsumerMap();
  const aggregate = map.modules.find(item => item.moduleId === "action-relation-graph-aggregation");
  assert.ok(aggregate);
  assert.equal(aggregate.operation, "narrative-action-relation-graph-aggregation");
  assert.equal(aggregate.runtimeRoute, "runner-only");
  assert.equal(aggregate.hasBuiltInHandler, true);
  assert.deepEqual(aggregate.executionPrerequisites, ["action-relation-graph-projection"]);
  assert.ok(aggregate.requiredArtifacts.includes("narrative.action-relation-graph-projections"));
  assert.deepEqual(aggregate.producedArtifacts, ["narrative.action-relation-graphs"]);
  assert.ok(aggregate.providersOfRequiredArtifacts.includes("action-relation-graph-projection"));
});

test("maps versioned graph history as runner-only and traces its aggregate provider", () => {
  const history = getNarrativeRuntimeConsumerMap().modules.find(
    item => item.moduleId === "action-relation-graph-history"
  );
  assert.ok(history);
  assert.equal(history.operation, "narrative-action-relation-graph-history");
  assert.equal(history.runtimeRoute, "runner-only");
  assert.equal(history.hasBuiltInHandler, true);
  assert.deepEqual(history.executionPrerequisites, ["action-relation-graph-aggregation"]);
  assert.ok(history.requiredArtifacts.includes("narrative.action-relation-graph-history-state"));
  assert.deepEqual(history.producedArtifacts, ["narrative.action-relation-graph-history"]);
  assert.ok(history.providersOfRequiredArtifacts.includes("action-relation-graph-aggregation"));
});

test("maps the graph projection as runner-only and traces its human-review provider", () => {
  const map = getNarrativeRuntimeConsumerMap();
  const graph = map.modules.find(item => item.moduleId === "action-relation-graph-projection");
  assert.ok(graph);
  assert.equal(graph.operation, "narrative-action-relation-graph-projection");
  assert.equal(graph.runtimeRoute, "runner-only");
  assert.equal(graph.hasBuiltInHandler, true);
  assert.deepEqual(graph.executionPrerequisites, ["action-relation-review"]);
  assert.ok(graph.requiredArtifacts.includes("narrative.action-relation-reviews"));
  assert.deepEqual(graph.producedArtifacts, ["narrative.action-relation-graph-projections"]);
  assert.ok(graph.providersOfRequiredArtifacts.includes("action-relation-review"));
});
