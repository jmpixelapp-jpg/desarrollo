import test from "node:test";
import assert from "node:assert/strict";
import {
  getNarrativeModuleById,
  getNarrativeModuleRegistry,
  NARRATIVE_MODULE_REGISTRY_VERSION,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

const registry = getNarrativeModuleRegistry();

test("publishes a non-empty registry with unique stable module IDs", () => {
  assert.ok(registry.length >= 10);
  const ids = registry.map(module => module.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("returns frozen registry metadata and frozen nested collections", () => {
  assert.equal(Object.isFrozen(registry), true);
  for (const module of registry) {
    assert.equal(Object.isFrozen(module), true, module.id);
    assert.equal(Object.isFrozen(module.capabilities), true, module.id);
    assert.equal(Object.isFrozen(module.inputs), true, module.id);
    assert.equal(Object.isFrozen(module.outputs), true, module.id);
    assert.equal(Object.isFrozen(module.implementationDependencies), true, module.id);
    assert.equal(Object.isFrozen(module.executionPrerequisites), true, module.id);
    assert.equal(Object.isFrozen(module.requiredArtifacts), true, module.id);
    assert.equal(Object.isFrozen(module.producedArtifacts), true, module.id);
    assert.equal(Object.isFrozen(module.languageSupport), true, module.id);
    if ("codes" in module.languageSupport) {
      assert.equal(Object.isFrozen(module.languageSupport.codes), true, module.id);
    }
    assert.equal(Object.isFrozen(module.defaultBudgets), true, module.id);
    assert.equal(Object.isFrozen(module.maximumBudgets), true, module.id);
    assert.equal(Object.isFrozen(module.limitations), true, module.id);
  }
});

test("versions the expanded artifact-aware registry schema", () => {
  assert.equal(NARRATIVE_MODULE_REGISTRY_VERSION, "0.7.0");
  for (const module of registry) {
    assert.ok(module.requiredArtifacts.length > 0, module.id);
    assert.ok(module.producedArtifacts.length > 0, module.id);
    assert.equal(new Set(module.requiredArtifacts).size, module.requiredArtifacts.length, module.id);
    assert.equal(new Set(module.producedArtifacts).size, module.producedArtifacts.length, module.id);
    assert.ok(Object.isFrozen(module.requiredArtifacts), module.id);
    assert.ok(Object.isFrozen(module.producedArtifacts), module.id);
  }
});

test("registers the conservative assertion recurrence producer and its artifact contract", () => {
  const module = getNarrativeModuleById("assertion-recurrence");
  assert.ok(module);
  assert.equal(module.operation, "verbatim-assertion-recurrence");
  assert.ok(module.requiredArtifacts.includes("narrative.document-snapshot-set"));
  assert.ok(module.producedArtifacts.includes("narrative.assertion-recurrence-candidates"));
  assert.ok(module.capabilities.includes("assertion-recurrence.verbatim-sentence"));
  assert.ok(module.limitations.some(item => /does not infer paraphrases/u.test(item)));
  assert.equal(module.defaultBudgets.references, 2_000);
  assert.equal(module.maximumBudgets.references, 10_000);
});

test("registers object-event discovery with versioned project inputs and a document-scoped output", () => {
  const module = getNarrativeModuleById("object-event-mentions");
  assert.ok(module);
  assert.equal(module.operation, "narrative-object-event-mentions");
  assert.deepEqual(module.inputContracts, [
    "narrative-object-catalog.v1.0.0",
    "narrative-object-action-lexicon.v1.0.0",
    "narrative-object-context-markers.v1.0.0"
  ]);
  assert.deepEqual(module.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.object-catalog",
    "narrative.object-action-lexicon",
    "narrative.object-event-context-markers"
  ]);
  assert.deepEqual(module.producedArtifacts, ["narrative.object-event-mention-discoveries"]);
  assert.equal(module.languageSupport.mode, "catalog-driven");
  assert.equal(module.defaultBudgets.candidates, 5_000);
  assert.equal(module.maximumBudgets.contextMarkers, 2_000);
  assert.ok(module.limitations.some(item => /never confirms an object event/u.test(item)));
});

test("registers object-event review as an explicit decision consumer with a same-run discovery prerequisite", () => {
  const module = getNarrativeModuleById("object-event-review");
  assert.ok(module);
  assert.equal(module.operation, "narrative-object-event-review");
  assert.deepEqual(module.inputContracts, ["narrative-object-event-review-decisions.v1.0.0"]);
  assert.deepEqual(module.executionPrerequisites, ["object-event-mentions"]);
  assert.deepEqual(module.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.object-event-mention-discoveries",
    "narrative.object-event-review-decisions"
  ]);
  assert.deepEqual(module.producedArtifacts, ["narrative.object-event-reviews"]);
  assert.equal(module.defaultBudgets.decisions, 5_000);
  assert.equal(module.maximumBudgets.decisions, 5_000);
  assert.ok(module.limitations.some(item => /caller-attested and not identity-authenticated/u.test(item)));
});

test("registers agent-action-object relation candidates with two same-run discovery prerequisites", () => {
  const shared = getNarrativeModuleById("shared-subject-candidates");
  const relation = getNarrativeModuleById("action-relation-candidates");
  assert.ok(shared);
  assert.ok(relation);
  assert.ok(shared.producedArtifacts.includes("narrative.shared-subject-discoveries"));
  assert.equal(relation.operation, "narrative-action-relations");
  assert.deepEqual(relation.inputContracts, []);
  assert.deepEqual(relation.inputs, [
    "DocumentSnapshot[]",
    "NarrativeObjectEventMentionDiscoveriesArtifactPayload 1.0.0",
    "NarrativeSharedSubjectDiscoveriesArtifactPayload 1.0.0"
  ]);
  assert.deepEqual(relation.executionPrerequisites, [
    "object-event-mentions",
    "shared-subject-candidates"
  ]);
  assert.deepEqual(relation.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.object-event-mention-discoveries",
    "narrative.shared-subject-discoveries"
  ]);
  assert.deepEqual(relation.producedArtifacts, ["narrative.action-relation-candidates"]);
  assert.deepEqual(relation.languageSupport, {
    mode: "closed-lexical-inventory",
    codes: ["es", "pt", "en"]
  });
  assert.equal(relation.defaultBudgets.candidates, 1_000);
  assert.equal(relation.maximumBudgets.candidates, 5_000);
  assert.ok(relation.limitations.some(item => /never attributes an agent by proximity/u.test(item)));
  assert.ok(relation.limitations.some(item => /never a supported event/u.test(item)));
});

test("registers the separate reviewed object-event graph projection with same-run review provenance", () => {
  const module = getNarrativeModuleById("object-event-graph-projection");
  assert.ok(module);
  assert.equal(module.operation, "narrative-object-event-graph-projection");
  assert.deepEqual(module.executionPrerequisites, ["object-event-review"]);
  assert.deepEqual(module.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.object-event-reviews"
  ]);
  assert.deepEqual(module.producedArtifacts, ["narrative.object-event-graph-projections"]);
  assert.equal(module.defaultBudgets.events, 1_000);
  assert.equal(module.maximumBudgets.events, 5_000);
  assert.ok(module.limitations.some(item => /explicitly confirmed object events/u.test(item)));
});

test("registers multi-document object-event graph aggregation as a separate family", () => {
  const module = getNarrativeModuleById("object-event-graph-aggregation");
  assert.ok(module);
  assert.equal(module.operation, "narrative-object-event-graph-aggregation");
  assert.deepEqual(module.executionPrerequisites, ["object-event-graph-projection"]);
  assert.deepEqual(module.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.object-event-graph-projections"
  ]);
  assert.deepEqual(module.producedArtifacts, ["narrative.object-event-graphs"]);
  assert.equal(module.defaultBudgets.events, 1_000);
  assert.equal(module.maximumBudgets.events, 5_000);
  assert.equal(module.maximumBudgets.nodes, 50_000);
  assert.equal(module.maximumBudgets.edges, 50_000);
  assert.ok(module.limitations.some(item => /does not infer aliases or semantic identity/u.test(item)));
});

test("registers the source surface acquisition handler for all 30 caller-declared languages", () => {
  const module = getNarrativeModuleById("source-surface-acquisition");
  assert.ok(module);
  assert.deepEqual(module.languageSupport, {
    mode: "caller-declared-source-language",
    codes: [
      "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
      "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
    ]
  });
  assert.equal(module.operation, "source-surface-acquisition");
  assert.deepEqual(module.requiredArtifacts, ["narrative.source-document-snapshot-set"]);
  assert.deepEqual(module.producedArtifacts, ["narrative.source-surface-observations"]);
});

test("resolves module IDs and safely returns undefined for unknown IDs", () => {
  const entityMentions = getNarrativeModuleById("entity-mentions");
  assert.ok(entityMentions);
  assert.equal(entityMentions.operation, "entity-mention-linking");
  assert.equal(getNarrativeModuleById("unknown-module"), undefined);
  assert.equal(getNarrativeModuleById(""), undefined);
});

test("matches every implementation and execution dependency to a registered module", () => {
  const ids = new Set(registry.map(module => module.id));
  for (const module of registry) {
    for (const dependency of module.implementationDependencies) {
      assert.ok(ids.has(dependency), module.id + " implementation -> " + dependency);
    }
    for (const prerequisite of module.executionPrerequisites) {
      assert.ok(ids.has(prerequisite), module.id + " execution -> " + prerequisite);
    }
  }

  const reviewed = getNarrativeModuleById("reviewed-descriptive-references");
  assert.ok(reviewed);
  for (const key of [
    "matches",
    "profiles",
    "labelsPerProfile",
    "totalLabels",
    "variantsPerLabel",
    "sourceSnapshots",
    "sourceTextUnits",
    "labelUnits",
    "patternUnits"
  ]) {
    assert.ok(Number.isSafeInteger(reviewed.defaultBudgets[key]), "missing default budget: " + key);
    assert.ok(Number.isSafeInteger(reviewed.maximumBudgets[key]), "missing maximum budget: " + key);
    assert.ok(reviewed.defaultBudgets[key] <= reviewed.maximumBudgets[key], "default exceeds maximum: " + key);
  }
});

test("binds pronoun antecedents to explicit roles from dialogue participant resolution", () => {
  const pronounModule = getNarrativeModuleById("pronoun-antecedents");
  assert.ok(pronounModule);
  assert.ok(pronounModule.externalDependencies.includes("narrative-dialogue-participant-resolution"));
  assert.ok(pronounModule.requiredArtifacts.includes("narrative.dialogue-participant-assignments"));
  assert.ok(pronounModule.inputs.includes("NarrativeDialogueParticipantAssignmentsPayload 1.0.0"));
  assert.ok(pronounModule.capabilities.includes("pronoun-antecedent-candidates.dialogue-participant-assignments"));
  const limitations = pronounModule.limitations.join(" ");
  assert.match(limitations, /does not independently detect pronouns in raw text/u);
  assert.match(limitations, /Only narrator-reported assignments/u);
});

test("keeps module language coverage narrower than the 30-language program target", () => {
  const implicit = getNarrativeModuleById("implicit-subject-candidates");
  const shared = getNarrativeModuleById("shared-subject-candidates");
  assert.ok(implicit);
  assert.ok(shared);
  assert.deepEqual(implicit.languageSupport, {
    mode: "closed-lexical-inventory",
    codes: ["es", "pt"]
  });
  assert.deepEqual(shared.languageSupport, {
    mode: "closed-lexical-inventory",
    codes: ["es", "pt", "en"]
  });
});

test("matches the adapter's extraction capabilities and canonical input contracts", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  const capabilities = [...new Set(registry.flatMap(module => module.capabilities))].sort();
  const advertised = [...adapter.getCapabilities()].filter(item =>
    item !== "narrative-extractor-registry.versioned-metadata" &&
    item !== "narrative-execution-planner.dag-plan-only" &&
    item !== "narrative-execution-runner.explicit-handler-dispatch" &&
    item !== "narrative-execution-runner.first-party-handlers" &&
    item !== "narrative-execution-runner.stage-resource-accounting" &&
    item !== "narrative-runtime-consumer-audit.versioned-map" &&
    item !== "narrative-object-event-review.explicit-decision-gated" &&
    item !== "narrative-execution-cost-summary.measured-stage-metrics" &&
    item !== "narrative-dialogue-participant-resolution.absolute-utf16-span-input" &&
    item !== "narrative-dialogue-participant-resolution.versioned-envelope-adapter" &&
    item !== "narrative-dialogue-participant-resolution.host-invocation" &&
    item !== "narrative-graph.transactional-host-storage-port" &&
    item !== "narrative-graph.versioned-cross-family-envelope.programmatic"
    && item !== "source-surface.scalar-script-and-direction-signals"
    && item !== "source-surface.grapheme-spans-utf16"
    && item !== "source-surface.document-structure"
    && item !== "source-surface.orthographic-unit-candidates"
    && item !== "source-surface.quote-boundaries"
    && item !== "source-surface.numeric-sequences"
    && item !== "source-surface.punctuation-spans"
  ).sort();
  const inputContracts = [...new Set(registry.flatMap(module => module.inputContracts))].sort();

  assert.deepEqual(advertised, capabilities);
  assert.deepEqual([...adapter.getInputContracts()].sort(), inputContracts);
  assert.equal(adapter.version, "0.12.28");
  assert.ok(adapter.getCapabilities().includes("narrative-execution-planner.dag-plan-only"));
  assert.ok(adapter.getCapabilities().includes("narrative-execution-runner.explicit-handler-dispatch"));
  assert.ok(adapter.getCapabilities().includes("narrative-execution-runner.first-party-handlers"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "builtin-handlers-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "narrative-built-in-handlers"
  }));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "plan-operation-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "narrative-execution-plan"
  }));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "history-operation-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "narrative-action-relation-graph-history"
  }));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "runner-operation-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "narrative-execution-run"
  }));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "source-surface-acquisition-operation-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "source-surface-acquisition"
  }));
});

test("exposes versioned budgets and records current validation as not executed", () => {
  for (const module of registry) {
    assert.ok(module.version.length > 0, module.id);
    assert.ok(module.modulePath.startsWith("src/"), module.id);
    assert.ok(module.testFile.startsWith("tests/"), module.id);
    assert.ok(module.definedTestCases > 0, module.id);
    assert.equal(module.validationStatus, "tests-defined-not-executed", module.id);

    for (const [budget, defaultValue] of Object.entries(module.defaultBudgets)) {
      const maximum = module.maximumBudgets[budget];
      assert.ok(Number.isSafeInteger(defaultValue) && defaultValue > 0, module.id + ":" + budget);
      assert.ok(Number.isSafeInteger(maximum) && maximum >= defaultValue, module.id + ":" + budget);
    }
  }
});

test("exposes the three canonical adapters in dependency order", () => {
  const document = getNarrativeModuleById("canonical-document-adapter");
  const book = getNarrativeModuleById("canonical-book-adapter");
  const epub = getNarrativeModuleById("canonical-epub-import-adapter");
  assert.ok(document && book && epub);
  assert.ok(book.implementationDependencies.includes(document.id));
  assert.ok(epub.implementationDependencies.includes(document.id));
  assert.ok(epub.implementationDependencies.includes(book.id));
  assert.deepEqual(book.executionPrerequisites, []);
  assert.deepEqual(epub.executionPrerequisites, []);
  assert.deepEqual(epub.inputContracts, ["canonical-epub-import.v1.0.0"]);
});


test("registers the domain audit as a host-injected DAG adapter with versioned evidence input", () => {
  const audit = getNarrativeModuleById("domain-extraction-audit");
  assert.ok(audit);
  assert.equal(audit.role, "input-adapter");
  assert.equal(audit.operation, "narrative-domain-extraction-audit");
  assert.deepEqual(audit.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.domain-extraction-audit-evidence"
  ]);
  assert.deepEqual(audit.producedArtifacts, ["narrative.domain-extraction-audit"]);
  assert.deepEqual(audit.externalDependencies, ["narrative-domain-extraction-audit.host-function"]);
  assert.deepEqual(audit.inputContracts, ["narrative-domain-extraction-audit-evidence.v1.0.0"]);
  assert.ok(audit.capabilities.includes("narrative-domain-extraction-audit.host-invocation"));
});

test("registers human review of agent-action-object candidates behind the same-run relation stage", () => {
  const candidate = getNarrativeModuleById("action-relation-candidates");
  const review = getNarrativeModuleById("action-relation-review");
  assert.ok(candidate && review);
  assert.equal(review.operation, "narrative-action-relation-review");
  assert.deepEqual(review.executionPrerequisites, ["action-relation-candidates"]);
  assert.deepEqual(review.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.action-relation-candidates",
    "narrative.action-relation-review-decisions"
  ]);
  assert.deepEqual(review.producedArtifacts, ["narrative.action-relation-reviews"]);
  assert.equal(review.defaultBudgets.decisions, 1_000);
  assert.equal(review.maximumBudgets.decisions, 5_000);
  assert.ok(review.limitations.some(item => /does not authenticate the human identity/u.test(item)));
  assert.ok(review.limitations.some(item => /does not assign syntactic agent\/patient roles/u.test(item)));
});

test("registers a project-scoped graph aggregate after exact document projections", () => {
  const projection = getNarrativeModuleById("action-relation-graph-projection");
  const aggregate = getNarrativeModuleById("action-relation-graph-aggregation");
  assert.ok(projection && aggregate);
  assert.equal(aggregate.operation, "narrative-action-relation-graph-aggregation");
  assert.deepEqual(aggregate.executionPrerequisites, ["action-relation-graph-projection"]);
  assert.deepEqual(aggregate.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.action-relation-graph-projections"
  ]);
  assert.deepEqual(aggregate.producedArtifacts, ["narrative.action-relation-graphs"]);
  assert.equal(aggregate.defaultBudgets.documents, 1_000);
  assert.equal(aggregate.defaultBudgets.edges, 1_000);
  assert.equal(aggregate.defaultBudgets.nodes, 2_000);
  assert.equal(aggregate.maximumBudgets.edges, 5_000);
  assert.equal(aggregate.maximumBudgets.nodes, 10_000);
  assert.ok(aggregate.limitations.some(item => /not persistent project history/u.test(item)));
  assert.ok(aggregate.limitations.some(item => /does not infer semantic identity/u.test(item)));
});

test("registers a graph projection downstream of human-reviewed action relations", () => {
  const review = getNarrativeModuleById("action-relation-review");
  const graph = getNarrativeModuleById("action-relation-graph-projection");
  assert.ok(review && graph);
  assert.equal(graph.operation, "narrative-action-relation-graph-projection");
  assert.deepEqual(graph.executionPrerequisites, ["action-relation-review"]);
  assert.deepEqual(graph.requiredArtifacts, [
    "narrative.document-snapshot-set",
    "narrative.action-relation-reviews"
  ]);
  assert.deepEqual(graph.producedArtifacts, ["narrative.action-relation-graph-projections"]);
  assert.equal(graph.defaultBudgets.edges, 1_000);
  assert.equal(graph.maximumBudgets.edges, 5_000);
  assert.ok(graph.limitations.some(item => /not the unified or persistent narrative knowledge graph/u.test(item)));
  assert.ok(graph.limitations.some(item => /does not establish syntactic agent\/patient roles/u.test(item)));
});
