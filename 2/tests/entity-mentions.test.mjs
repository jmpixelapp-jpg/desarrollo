import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverEntityMentions,
  validateTextEvidence,
  createTextEvidence,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

function snapshot(text, overrides = {}) {
  return {
    projectId: "novel-a",
    documentId: "chapter-1",
    revision: 4,
    language: "es",
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

function entity(id, canonicalName, aliases = [], overrides = {}) {
  return {
    projectId: "novel-a",
    id,
    kind: "character",
    canonicalName,
    aliases,
    ...overrides
  };
}

test("encuentra nombres con mayúsculas y acentos descompuestos sin perder offsets UTF-16", () => {
  const text = "😀 MARi\u0301A volvió.";
  const result = discoverEntityMentions({
    snapshot: snapshot(text),
    entities: [entity("maria", "María")]
  });

  assert.equal(result.status, "complete");
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].evidence[0].start, 3);
  assert.equal(result.findings[0].evidence[0].end, 9);
  assert.equal(result.findings[0].evidence[0].excerpt, "MARi\u0301A");
  assert.equal(result.findings[0].status, "supported");
});

test("preserva homónimos como ambigüedad y nunca elige una identidad", () => {
  const result = discoverEntityMentions({
    snapshot: snapshot("Maria llegó."),
    entities: [
      entity("person-a", "María", ["Maria"]),
      entity("person-b", "Maria")
    ]
  });

  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].status, "ambiguous");
  assert.deepEqual(result.findings[0].value.entityIds, ["person-a", "person-b"]);
});

test("usa límites de palabra Unicode y no encuentra subcadenas dentro de otro nombre", () => {
  const result = discoverEntityMentions({
    snapshot: snapshot("Ana, Anabel y pana."),
    entities: [entity("ana", "Ana")]
  });

  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].value.surface, "Ana");
});

test("prefiere la forma más larga y mantiene una aparición posterior independiente", () => {
  const result = discoverEntityMentions({
    snapshot: snapshot("Nueva York cambió; York también."),
    entities: [
      entity("new-york", "Nueva York", ["NYC"]),
      entity("york", "York")
    ]
  });

  assert.deepEqual(result.findings.map(item => item.value.surface), ["Nueva York", "York"]);
  assert.deepEqual(result.findings.map(item => item.evidence[0].start), [0, 19]);
});

test("rechaza entidades de otro proyecto y catálogos con IDs repetidos", () => {
  assert.throws(() => discoverEntityMentions({
    snapshot: snapshot("Mara llegó."),
    entities: [entity("mara", "Mara", [], { projectId: "other-project" })]
  }), /otro proyecto/u);

  assert.throws(() => discoverEntityMentions({
    snapshot: snapshot("Mara llegó."),
    entities: [entity("mara", "Mara"), entity("mara", "Mara")]
  }), /duplicadas/u);
});

test("declara truncamiento y omisión cuando se alcanza el presupuesto de hallazgos", () => {
  const result = discoverEntityMentions({
    snapshot: snapshot("Ana llegó. Ana volvió."),
    entities: [entity("ana", "Ana")],
    maxMentions: 1
  });

  assert.equal(result.status, "partial");
  assert.equal(result.findings.length, 1);
  assert.equal(result.omissions.length, 1);
  assert.equal(result.warnings.length, 1);
});

test("evidencia creada y validada conserva el fragmento exacto y rechaza texto alterado", () => {
  const source = snapshot("😀Ana");
  const evidence = createTextEvidence(source, 2, 5);
  assert.equal(evidence.excerpt, "Ana");
  assert.doesNotThrow(() => validateTextEvidence(source, evidence));
  assert.throws(() => validateTextEvidence(source, { ...evidence, excerpt: "Otr" }), /no coincide/u);
});

test("rechaza evidencia obsoleta o de una revisión diferente", () => {
  const source = snapshot("Ana");
  const evidence = createTextEvidence(source, 0, 3);
  assert.throws(() => validateTextEvidence(source, { ...evidence, status: "stale" }), /obsoleta/u);
  assert.throws(() => validateTextEvidence(source, { ...evidence, revision: 3 }), /otra revisión/u);
});

test("el adaptador anuncia solo la capacidad implementada y valida operaciones", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.equal(adapter.areaId, "narrative-intelligence");
  assert.deepEqual(adapter.getCapabilities(), [
    "assertion-recurrence.verbatim-sentence",
    "entity-mention-linking.exact-catalog",
    "descriptive-mention-candidates.apposition",
    "descriptive-reference-linking.approved-profiles",
    "pronoun-antecedent-candidates.explicit-references",
    "pronoun-antecedent-candidates.dialogue-participant-assignments",
    "narrative-dialogue-participant-resolution.versioned-envelope-adapter",
    "narrative-dialogue-participant-resolution.host-invocation",
    "narrative-dialogue-participant-resolution.absolute-utf16-span-input",
    "narrative-domain-extraction-audit.host-invocation",
    "narrative-domain-extraction-audit.evidence-coverage-not-semantic-completeness",
    "relative-clause-candidates.explicit-incises",
    "relative-clause-candidates.parenthetical-and-restrictive",
    "shared-subject-candidates.coordinated-predicates",
    "verbal-ellipsis-candidates.prepositional-gapping",
    "implicit-subject-candidates.first-person-onset",
    "implicit-subject-candidates.coordinated-first-person",
    "implicit-subject-candidates.subordinate-first-person",
    "implicit-subject-candidates.principal-subordinate-feature-relations",
    "narrative-extractor-registry.versioned-metadata",
    "narrative-execution-planner.dag-plan-only",
    "narrative-execution-runner.explicit-handler-dispatch",
    "narrative-execution-runner.first-party-handlers",
    "narrative-execution-runner.stage-resource-accounting",
    "narrative-runtime-consumer-audit.versioned-map",
    "narrative-execution-cost-summary.measured-stage-metrics",
    "narrative-object-event-review.explicit-decision-gated",
    "narrative-object-event-review.versioned-dag-decisions",
    "narrative-object-event-mentions.object-action-cooccurrence",
    "narrative-action-relations.explicit-shared-predicate-alignment",
    "narrative-action-relations.candidate-only",
    "narrative-action-relations.explicit-human-review",
    "narrative-action-relations.reviewed-accept-reject-pending",
    "narrative-graph.reviewed-action-object-associations",
    "narrative-graph.evidence-preserving-document-projection",
    "narrative-graph.project-scoped-multi-document-aggregation",
    "narrative-graph.reference-deduplication-by-project-and-kind",
    "narrative-graph.append-only-versioned-history",
    "narrative-graph.document-revision-deltas",
    "narrative-graph.idempotent-history-append",
    "narrative-graph.transactional-host-storage-port",
    "narrative-graph.reviewed-object-events",
    "narrative-graph.object-event-evidence-and-provenance",
    "narrative-graph.multi-document-object-event-aggregation",
    "narrative-graph.project-scoped-reference-deduplication",
    "narrative-graph.versioned-cross-family-envelope.programmatic"
  ]);
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "req-1",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "entity-mention-linking"
  }));
  assert.throws(() => adapter.validateRequest({
    requestId: "req-2",
    projectId: "novel-a",
    documentIds: ["chapter-1"],
    operation: "rewrite-manuscript"
  }), /no disponible/u);
});


test("expande ß a ss sin perder el rango UTF-16 de la mención",()=>{
  const text="😀 STRASSE llegó.";
  const result=discoverEntityMentions({
    snapshot:snapshot(text),
    entities:[entity("strasse","Straße")]
  });
  assert.equal(result.findings.length,1);
  assert.equal(result.findings[0].evidence[0].start,3);
  assert.equal(result.findings[0].evidence[0].end,10);
  assert.equal(result.findings[0].evidence[0].excerpt,"STRASSE");
});

test("el extractor de menciones no depende de normalizadores de texto del runtime",async()=>{
  const {readFile}=await import("node:fs/promises");
  const source=await readFile(new URL("../src/entity-mentions.ts",import.meta.url),"utf8");
  for(const forbidden of ["Intl.Segmenter",".normalize(",".toLowerCase(",".toLocaleLowerCase("]){
    assert.equal(source.includes(forbidden),false,forbidden);
  }
});


test("acepta una fuente turca declarada y aplica case-fold turco sin perder offsets UTF-16", () => {
  const text = "😀 İPEK llegó.";
  const result = discoverEntityMentions({
    snapshot: snapshot(text, { language: "tr" }),
    entities: [entity("ipek", "İpek")]
  });
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].evidence[0].start, 3);
  assert.equal(result.findings[0].evidence[0].end, 7);
  assert.equal(result.findings[0].evidence[0].excerpt, "İPEK");
});
