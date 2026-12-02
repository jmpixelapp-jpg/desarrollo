import {
  NARRATIVE_MODULE_REGISTRY,
  NARRATIVE_MODULE_REGISTRY_VERSION,
  type NarrativeModuleDescriptor
} from "./extractor-registry.js";

export const NARRATIVE_EXECUTION_PLANNER_VERSION = "0.2.0";

const EMPTY_AMBIGUOUS_PROVIDERS: Readonly<Record<string, readonly string[]>> = Object.freeze({});
export const DEFAULT_NARRATIVE_PLAN_STAGES = 25;
export const MAX_NARRATIVE_PLAN_STAGES = 50;
export const MAX_NARRATIVE_PLAN_MODULE_IDS = 50;
export const MAX_NARRATIVE_PLAN_ARTIFACTS = 500;
export const MAX_NARRATIVE_PLAN_DOCUMENTS = 1_000;
export const MAX_NARRATIVE_PLAN_BUDGET_KEYS_PER_MODULE = 64;

export type NarrativeExecutionPlanStatus = "schedulable" | "partial" | "blocked";
export type NarrativeStageStatus = "schedulable" | "blocked";

export interface NarrativeAvailableArtifact {
  readonly artifactId: string;
  readonly projectId: string;
  /** Empty for project-wide artifacts; otherwise maps every included document to its exact revision. */
  readonly documentRevisions: Readonly<Record<string, number>>;
}

export interface NarrativeExecutionPlanInput {
  readonly requestId: string;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly requestedModuleIds: readonly string[];
  readonly availableArtifacts?: readonly NarrativeAvailableArtifact[];
  readonly availableExternalDependencies?: readonly string[];
  /** Explicit provider when several selected modules can produce the same artifact. */
  readonly artifactBindings?: Readonly<Record<string, string>>;
  readonly maxStages?: number;
  readonly budgetOverrides?: Readonly<Record<string, Readonly<Record<string, number>>>>;
}

export interface NarrativeExecutionPlanStage {
  readonly stageId: string;
  readonly moduleId: string;
  readonly modulePath: string;
  readonly operation: string | null;
  readonly moduleVersion: string;
  readonly status: NarrativeStageStatus;
  readonly implementationDependencies: readonly string[];
  readonly executionPrerequisites: readonly string[];
  readonly artifactPrerequisites: readonly string[];
  /** Artifact ID -> selected producer module ID; absent entries are caller-supplied inputs. */
  readonly artifactProviders: Readonly<Record<string, string>>;
  readonly blockedByPrerequisites: readonly string[];
  readonly requiredArtifacts: readonly string[];
  readonly ambiguousArtifactProviders: Readonly<Record<string, readonly string[]>>;
  readonly missingArtifacts: readonly string[];
  readonly producedArtifacts: readonly string[];
  readonly requiredExternalDependencies: readonly string[];
  readonly missingExternalDependencies: readonly string[];
  readonly effectiveBudgets: Readonly<Record<string, number>>;
}

export interface NarrativeExecutionPlan {
  readonly planId: string;
  readonly plannerVersion: string;
  readonly registryVersion: string;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly requestedModuleIds: readonly string[];
  readonly includedModuleIds: readonly string[];
  readonly omittedModuleIds: readonly string[];
  readonly stages: readonly NarrativeExecutionPlanStage[];
  readonly status: NarrativeExecutionPlanStatus;
  readonly executionState: "not-executed";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

const MODULES_BY_ID: ReadonlyMap<string, NarrativeModuleDescriptor> = new Map(
  NARRATIVE_MODULE_REGISTRY.map(module => [module.id, module] as const)
);

const MODULE_ORDER: ReadonlyMap<string, number> = new Map(
  NARRATIVE_MODULE_REGISTRY.map((module, index) => [module.id, index] as const)
);

const KNOWN_ARTIFACTS: ReadonlySet<string> = new Set(
  NARRATIVE_MODULE_REGISTRY.flatMap(module => [
    ...module.requiredArtifacts,
    ...module.producedArtifacts
  ])
);

const KNOWN_EXTERNAL_DEPENDENCIES: ReadonlySet<string> = new Set(
  NARRATIVE_MODULE_REGISTRY.flatMap(module => module.externalDependencies)
);

export const NARRATIVE_ARTIFACT_SCOPES: Readonly<Record<string, "project" | "documents">> = Object.freeze({
  "narrative.document-snapshot-set": "documents",
  "narrative.source-document-snapshot-set": "documents",
  "narrative.source-surface-observations": "documents",
  "narrative.entity-catalog": "project",
  "review.reviewed-descriptive-profiles": "project",
  "narrative.source-snapshots": "project",
  "narrative.dialogue-participant-assignments": "documents",
  "narrative.domain-extraction-audit-evidence": "documents",
  "narrative.domain-extraction-audit": "documents",
  "canonical.text-document-model": "documents",
  "canonical.book-model": "documents",
  "canonical.text-document-models-by-reference": "documents",
  "canonical.epub-import-result": "documents",
  "narrative.entity-mention-candidates": "documents",
  "narrative.descriptive-mention-candidates": "documents",
  "narrative.reviewed-descriptive-reference-candidates": "documents",
  "narrative.pronoun-antecedent-candidates": "documents",
  "narrative.relative-clause-candidates": "documents",
  "narrative.shared-subject-candidates": "documents",
  "narrative.shared-subject-discoveries": "documents",
  "narrative.action-relation-candidates": "documents",
  "narrative.action-relation-review-decisions": "documents",
  "narrative.action-relation-reviews": "documents",
  "narrative.action-relation-graph-projections": "documents",
  "narrative.action-relation-graphs": "documents",
  "narrative.action-relation-graph-history-state": "project",
  "narrative.action-relation-graph-history": "project",
  "narrative.verbal-ellipsis-candidates": "documents",
  "narrative.implicit-subject-candidates": "documents",
  "narrative.implicit-subject-clause-relations": "documents",
  "narrative.assertion-recurrence-candidates": "documents",
  "narrative.object-catalog": "project",
  "narrative.object-action-lexicon": "project",
  "narrative.object-event-context-markers": "project",
  "narrative.object-event-mention-discoveries": "documents",
  "narrative.object-event-review-decisions": "documents",
  "narrative.object-event-reviews": "documents",
  "narrative.object-event-graph-projections": "documents",
  "narrative.object-event-graphs": "documents",
  "narrative.canonical-document-structure": "documents",
  "narrative.ordered-document-snapshots": "documents",
  "narrative.canonical-book-structure": "documents",
  "narrative.epub-spine-document-snapshots": "documents",
  "narrative.epub-source-references": "documents",
  "narrative.epub-page-breaks": "documents"
});

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 256) {
    throw new Error(label + " debe ser una cadena no vacía de hasta 256 unidades.");
  }
}

function readUniqueStringList(
  value: unknown,
  label: string,
  maximum: number,
  required: boolean
): readonly string[] {
  if (!Array.isArray(value) || (required && value.length === 0) || value.length > maximum) {
    throw new Error(label + " debe ser una lista dentro de los límites permitidos.");
  }
  const values: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    requireIdentifier(item, label + " item");
    if (seen.has(item)) throw new Error(label + " contiene valores duplicados.");
    seen.add(item);
    values.push(item);
  }
  return Object.freeze(values);
}

function validateKnownValues(
  values: readonly string[],
  known: ReadonlySet<string>,
  label: string,
  unknownSuffix = "desconocido"
): void {
  for (const value of values) {
    if (!known.has(value)) throw new Error(label + " " + unknownSuffix + ": " + value + ".");
  }
}

function readDocumentRevisions(
  value: unknown,
  label: string,
  expectedDocumentIds?: readonly string[]
): Readonly<Record<string, number>> {
  if (!isPlainRecord(value)) throw new Error(label + " debe ser un objeto plano.");
  const entries = Object.entries(value);
  if (entries.length > MAX_NARRATIVE_PLAN_DOCUMENTS) {
    throw new Error(label + " contiene demasiadas revisiones.");
  }

  const revisions: Record<string, number> = Object.create(null) as Record<string, number>;
  for (const [documentId, revision] of entries) {
    requireIdentifier(documentId, label + " documentId");
    if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
      throw new Error(label + " contiene una revisión inválida para " + documentId + ".");
    }
    revisions[documentId] = revision;
  }

  if (expectedDocumentIds) {
    const expected = new Set(expectedDocumentIds);
    const missing = expectedDocumentIds.filter(id => revisions[id] === undefined);
    const unexpected = Object.keys(revisions).filter(id => !expected.has(id));
    if (missing.length > 0 || unexpected.length > 0) {
      throw new Error(
        label + " debe identificar exactamente los documentos solicitados; faltan: " +
        missing.join(", ") + "; sobran: " + unexpected.join(", ") + "."
      );
    }
  }

  return Object.freeze(revisions);
}

function readAvailableArtifacts(
  value: unknown,
  projectId: string,
  requestedDocumentIds: readonly string[],
  requestedDocumentRevisions: Readonly<Record<string, number>>
): readonly string[] {
  if (!Array.isArray(value) || value.length > MAX_NARRATIVE_PLAN_ARTIFACTS) {
    throw new Error("availableArtifacts debe ser una lista de artefactos dentro del límite.");
  }
  const seen = new Set<string>();
  const available: string[] = [];

  for (const item of value) {
    if (!isPlainRecord(item)) {
      throw new Error("Cada artefacto disponible debe ser un objeto plano con alcance.");
    }
    const artifactId = item.artifactId;
    const artifactProjectId = item.projectId;
    requireIdentifier(artifactId, "availableArtifacts.artifactId");
    requireIdentifier(artifactProjectId, "availableArtifacts.projectId");
    if (!KNOWN_ARTIFACTS.has(artifactId)) {
      throw new Error("Artefacto desconocido: " + artifactId + ".");
    }
    if (artifactProjectId !== projectId) {
      throw new Error("El artefacto " + artifactId + " pertenece a otro proyecto.");
    }
    if (seen.has(artifactId)) {
      throw new Error("availableArtifacts contiene un artifactId duplicado: " + artifactId + ".");
    }
    const artifactRevisions = readDocumentRevisions(
      item.documentRevisions,
      "availableArtifacts.documentRevisions"
    );
    const scope = NARRATIVE_ARTIFACT_SCOPES[artifactId];
    if (!scope) throw new Error("El artefacto no declara un alcance verificable: " + artifactId + ".");
    if (scope === "project" && Object.keys(artifactRevisions).length > 0) {
      throw new Error("El artefacto " + artifactId + " tiene alcance de proyecto y no debe limitar documentos.");
    }
    if (scope === "documents") {
      if (Object.keys(artifactRevisions).length === 0) {
        throw new Error("El artefacto " + artifactId + " requiere revisiones documentales explícitas.");
      }
      const missingDocumentIds = requestedDocumentIds.filter(id =>
        artifactRevisions[id] === undefined
      );
      const requestedDocumentSet = new Set(requestedDocumentIds);
      const unexpectedDocumentIds = Object.keys(artifactRevisions).filter(id =>
        !requestedDocumentSet.has(id)
      );
      if (unexpectedDocumentIds.length > 0) {
        throw new Error(
          "El artefacto " + artifactId + " declara documentos no solicitados: " +
          unexpectedDocumentIds.join(", ") + "."
        );
      }
      if (missingDocumentIds.length > 0) {
        throw new Error(
          "El artefacto " + artifactId + " no cubre todos los documentos solicitados: " +
          missingDocumentIds.join(", ") + "."
        );
      }
      for (const documentId of requestedDocumentIds) {
        if (artifactRevisions[documentId] !== requestedDocumentRevisions[documentId]) {
          throw new Error(
            "El artefacto " + artifactId + " pertenece a otra revisión de " + documentId + "."
          );
        }
      }
    }
    seen.add(artifactId);
    available.push(artifactId);
  }

  return Object.freeze(available);
}

function compareModuleIds(left: string, right: string): number {
  return (MODULE_ORDER.get(left) ?? Number.MAX_SAFE_INTEGER) -
    (MODULE_ORDER.get(right) ?? Number.MAX_SAFE_INTEGER);
}

interface ResolvedModuleGraph {
  readonly orderedModules: readonly NarrativeModuleDescriptor[];
  readonly artifactPrerequisites: ReadonlyMap<string, readonly string[]>;
  readonly ambiguousArtifactProviders: ReadonlyMap<
    string,
    Readonly<Record<string, readonly string[]>>
  >;
  readonly artifactProviders: ReadonlyMap<string, Readonly<Record<string, string>>>;
}

function readArtifactBindings(value: unknown): Readonly<Record<string, string>> {
  if (value === undefined) return Object.freeze({});
  if (!isPlainRecord(value)) throw new Error("artifactBindings debe ser un objeto plano.");

  const entries = Object.entries(value);
  if (entries.length > MAX_NARRATIVE_PLAN_ARTIFACTS) {
    throw new Error("artifactBindings contiene demasiadas entradas.");
  }

  const result: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [artifact, moduleId] of entries) {
    if (!KNOWN_ARTIFACTS.has(artifact)) {
      throw new Error("Artefacto desconocido en artifactBindings: " + artifact + ".");
    }
    requireIdentifier(moduleId, "artifactBindings moduleId");
    if (!MODULES_BY_ID.has(moduleId)) {
      throw new Error("Proveedor desconocido para " + artifact + ": " + moduleId + ".");
    }
    result[artifact] = moduleId;
  }
  return Object.freeze(result);
}

function resolveRequestedGraph(
  requested: readonly string[],
  availableArtifacts: ReadonlySet<string>,
  bindings: Readonly<Record<string, string>>
): ResolvedModuleGraph {
  const selected = new Map<string, NarrativeModuleDescriptor>();
  const visitingPrerequisites = new Set<string>();

  const include = (moduleId: string): void => {
    const module = MODULES_BY_ID.get(moduleId);
    if (!module) throw new Error("Módulo narrativo desconocido: " + moduleId + ".");
    if (visitingPrerequisites.has(moduleId)) {
      throw new Error("Se detectó un ciclo en las dependencias de ejecución: " + moduleId + ".");
    }
    if (selected.has(moduleId)) return;

    visitingPrerequisites.add(moduleId);
    for (const prerequisite of [...module.executionPrerequisites].sort(compareModuleIds)) {
      include(prerequisite);
    }
    visitingPrerequisites.delete(moduleId);
    selected.set(moduleId, module);
  };

  for (const moduleId of [...requested].sort(compareModuleIds)) include(moduleId);

  const selectedIds = new Set(selected.keys());
  const requestedArtifacts = new Set(
    [...selected.values()].flatMap(module => module.requiredArtifacts)
  );
  for (const [artifact, providerId] of Object.entries(bindings)) {
    if (!requestedArtifacts.has(artifact) || availableArtifacts.has(artifact)) {
      throw new Error("artifactBindings contiene una asignación que no se necesita: " + artifact + ".");
    }
    if (!selectedIds.has(providerId)) {
      throw new Error(
        "El proveedor " + providerId + " de " + artifact +
        " debe incluirse explícitamente en requestedModuleIds."
      );
    }
    const provider = selected.get(providerId);
    if (!provider?.producedArtifacts.includes(artifact)) {
      throw new Error(providerId + " no produce el artefacto " + artifact + ".");
    }
  }

  const artifactPrerequisites = new Map<string, readonly string[]>();
  const artifactProviders = new Map<string, Readonly<Record<string, string>>>();
  const ambiguousArtifactProviders = new Map<
    string,
    Readonly<Record<string, readonly string[]>>
  >();

  for (const module of selected.values()) {
    const providers: string[] = [];
    const providerByArtifact: Record<string, string> = Object.create(null) as Record<string, string>;
    const ambiguous: Record<string, readonly string[]> = Object.create(null) as Record<
      string,
      readonly string[]
    >;

    for (const artifact of module.requiredArtifacts) {
      if (availableArtifacts.has(artifact)) continue;
      const candidates = [...selected.values()]
        .filter(candidate => candidate.producedArtifacts.includes(artifact))
        .map(candidate => candidate.id)
        .sort(compareModuleIds);
      const explicitProvider = bindings[artifact];

      if (explicitProvider) {
        providers.push(explicitProvider);
        providerByArtifact[artifact] = explicitProvider;
      } else if (candidates.length === 1) {
        const providerId = candidates[0] as string;
        providers.push(providerId);
        providerByArtifact[artifact] = providerId;
      } else if (candidates.length > 1) {
        ambiguous[artifact] = Object.freeze(candidates);
      }
    }

    artifactPrerequisites.set(module.id, Object.freeze([...new Set(providers)].sort(compareModuleIds)));
    artifactProviders.set(module.id, Object.freeze(providerByArtifact));
    if (Object.keys(ambiguous).length > 0) {
      ambiguousArtifactProviders.set(module.id, Object.freeze(ambiguous));
    }
  }

  const ordered: NarrativeModuleDescriptor[] = [];
  const visited = new Set<string>();
  const visiting = new Set<string>();

  const visit = (moduleId: string): void => {
    if (visiting.has(moduleId)) {
      throw new Error("Se detectó un ciclo en el DAG narrativo en el módulo " + moduleId + ".");
    }
    if (visited.has(moduleId)) return;
    const module = selected.get(moduleId);
    if (!module) throw new Error("Dependencia de ejecución no seleccionada: " + moduleId + ".");

    visiting.add(moduleId);
    const dependencies = [
      ...module.executionPrerequisites,
      ...(artifactPrerequisites.get(moduleId) ?? [])
    ];
    for (const dependency of [...new Set(dependencies)].sort(compareModuleIds)) {
      visit(dependency);
    }
    visiting.delete(moduleId);
    visited.add(moduleId);
    ordered.push(module);
  };

  for (const moduleId of [...selected.keys()].sort(compareModuleIds)) visit(moduleId);

  return Object.freeze({
    orderedModules: Object.freeze(ordered),
    artifactPrerequisites,
    artifactProviders,
    ambiguousArtifactProviders
  });
}

function buildEffectiveBudgets(
  module: NarrativeModuleDescriptor,
  overrides: Readonly<Record<string, number>> | undefined
): Readonly<Record<string, number>> {
  const effective: Record<string, number> = { ...module.defaultBudgets };
  if (overrides) {
    for (const [key, value] of Object.entries(overrides)) {
      const maximum = module.maximumBudgets[key];
      if (maximum === undefined) {
        throw new Error("Presupuesto desconocido para " + module.id + ": " + key + ".");
      }
      if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
        throw new Error(
          "Presupuesto fuera de límites para " + module.id + "." + key +
          "; máximo permitido: " + maximum + "."
        );
      }
      effective[key] = value;
    }
  }
  return Object.freeze(effective);
}

function readBudgetOverrides(
  value: unknown
): Readonly<Record<string, Readonly<Record<string, number>>>> {
  if (value === undefined) return Object.freeze({});
  if (!isPlainRecord(value)) throw new Error("budgetOverrides debe ser un objeto plano.");

  const entries = Object.entries(value);
  if (entries.length > MAX_NARRATIVE_PLAN_MODULE_IDS) {
    throw new Error("budgetOverrides contiene demasiados módulos.");
  }

  const result: Record<string, Readonly<Record<string, number>>> = Object.create(null) as Record<
    string,
    Readonly<Record<string, number>>
  >;
  for (const [moduleId, rawBudgets] of entries) {
    if (!MODULES_BY_ID.has(moduleId)) {
      throw new Error("Presupuestos declarados para un módulo desconocido: " + moduleId + ".");
    }
    if (!isPlainRecord(rawBudgets)) {
      throw new Error("Los presupuestos de " + moduleId + " deben ser un objeto plano.");
    }
    const budgetEntries = Object.entries(rawBudgets);
    if (budgetEntries.length > MAX_NARRATIVE_PLAN_BUDGET_KEYS_PER_MODULE) {
      throw new Error("Demasiados presupuestos para " + moduleId + ".");
    }
    const budgets: Record<string, number> = Object.create(null) as Record<string, number>;
    for (const [key, amount] of budgetEntries) {
      if (typeof amount !== "number" || !Number.isSafeInteger(amount)) {
        throw new Error("El presupuesto " + moduleId + "." + key + " debe ser un entero seguro.");
      }
      budgets[key] = amount;
    }
    result[moduleId] = Object.freeze(budgets);
  }
  return Object.freeze(result);
}

/**
 * Produces a deterministic, plan-only DAG description for explicitly requested
 * modules. It does not run extractors, persist outputs or mutate the snapshot.
 *
 * Imports/code reuse are implementationDependencies, not execution edges.
 * Only declared execution prerequisites expand the module closure; artifact
 * producers must also be explicitly selected by the caller.
 */
export function createNarrativeExecutionPlan(
  input: NarrativeExecutionPlanInput
): NarrativeExecutionPlan {
  if (!isPlainRecord(input)) {
    throw new Error("La entrada del plan narrativo debe ser un objeto plano.");
  }
  requireIdentifier(input.requestId, "requestId");
  requireIdentifier(input.projectId, "projectId");

  const documentIds = readUniqueStringList(
    input.documentIds,
    "documentIds",
    MAX_NARRATIVE_PLAN_DOCUMENTS,
    true
  );
  const documentRevisions = readDocumentRevisions(
    input.documentRevisions,
    "documentRevisions",
    documentIds
  );
  const requestedModuleIds = readUniqueStringList(
    input.requestedModuleIds,
    "requestedModuleIds",
    MAX_NARRATIVE_PLAN_MODULE_IDS,
    true
  );
  validateKnownValues(requestedModuleIds, new Set(MODULES_BY_ID.keys()), "Módulo solicitado");

  const availableArtifacts = readAvailableArtifacts(
    input.availableArtifacts === undefined ? [] : input.availableArtifacts,
    input.projectId,
    documentIds,
    documentRevisions
  );
  const availableExternalDependencies = readUniqueStringList(
    input.availableExternalDependencies === undefined ? [] : input.availableExternalDependencies,
    "availableExternalDependencies",
    MAX_NARRATIVE_PLAN_ARTIFACTS,
    false
  );
  validateKnownValues(
    availableExternalDependencies,
    KNOWN_EXTERNAL_DEPENDENCIES,
    "Dependencia externa"
  );

  const maxStages = input.maxStages === undefined
    ? DEFAULT_NARRATIVE_PLAN_STAGES
    : input.maxStages;
  if (!Number.isSafeInteger(maxStages) ||
      maxStages < 1 ||
      maxStages > MAX_NARRATIVE_PLAN_STAGES) {
    throw new Error(
      "maxStages debe estar entre 1 y " + MAX_NARRATIVE_PLAN_STAGES + "."
    );
  }

  const budgetOverrides = readBudgetOverrides(input.budgetOverrides);
  const artifactBindings = readArtifactBindings(input.artifactBindings);
  for (const moduleId of Object.keys(budgetOverrides)) {
    if (!requestedModuleIds.includes(moduleId)) {
      throw new Error("Hay presupuestos para un módulo que no fue solicitado: " + moduleId + ".");
    }
  }

  const availableArtifactSet = new Set(availableArtifacts);
  const graph = resolveRequestedGraph(
    requestedModuleIds,
    availableArtifactSet,
    artifactBindings
  );
  const orderedClosure = graph.orderedModules;
  const included = orderedClosure.slice(0, maxStages);
  const omitted = orderedClosure.slice(maxStages).map(module => module.id);
  const includedIds = new Set(included.map(module => module.id));
  const availableExternalSet = new Set(availableExternalDependencies);
  const stageStatuses = new Map<string, NarrativeStageStatus>();
  const stages: NarrativeExecutionPlanStage[] = [];

  for (const module of included) {
    const executionPrerequisites = module.executionPrerequisites.filter(id =>
      includedIds.has(id)
    );
    const artifactPrerequisites = (graph.artifactPrerequisites.get(module.id) ?? [])
      .filter(id => includedIds.has(id));
    const allPrerequisites = [...new Set([
      ...executionPrerequisites,
      ...artifactPrerequisites
    ])];
    const blockedByPrerequisites = allPrerequisites.filter(id =>
      stageStatuses.get(id) !== "schedulable"
    );

    const usableArtifacts = new Set(availableArtifactSet);
    for (const prerequisiteId of allPrerequisites) {
      if (stageStatuses.get(prerequisiteId) !== "schedulable") continue;
      const prerequisite = MODULES_BY_ID.get(prerequisiteId);
      if (!prerequisite) continue;
      for (const artifact of prerequisite.producedArtifacts) usableArtifacts.add(artifact);
    }

    const missingArtifacts = module.requiredArtifacts.filter(artifact =>
      !usableArtifacts.has(artifact)
    );
    const ambiguousArtifactProviders =
      graph.ambiguousArtifactProviders.get(module.id) ?? EMPTY_AMBIGUOUS_PROVIDERS;
    const missingExternalDependencies = module.externalDependencies.filter(dependency =>
      !availableExternalSet.has(dependency)
    );
    const status: NarrativeStageStatus =
      blockedByPrerequisites.length === 0 &&
      missingArtifacts.length === 0 &&
      Object.keys(ambiguousArtifactProviders).length === 0 &&
      missingExternalDependencies.length === 0
        ? "schedulable"
        : "blocked";
    stageStatuses.set(module.id, status);

    const stage: NarrativeExecutionPlanStage = Object.freeze({
      stageId: "narrative-stage:" + module.id,
      moduleId: module.id,
      modulePath: module.modulePath,
      operation: module.operation ?? null,
      moduleVersion: module.version,
      status,
      implementationDependencies: Object.freeze([...module.implementationDependencies]),
      executionPrerequisites: Object.freeze([...executionPrerequisites]),
      artifactPrerequisites: Object.freeze([...artifactPrerequisites]),
      artifactProviders: graph.artifactProviders.get(module.id) ?? Object.freeze({}),
      blockedByPrerequisites: Object.freeze([...blockedByPrerequisites]),
      requiredArtifacts: Object.freeze([...module.requiredArtifacts]),
      missingArtifacts: Object.freeze([...missingArtifacts]),
      ambiguousArtifactProviders,
      producedArtifacts: Object.freeze([...module.producedArtifacts]),
      requiredExternalDependencies: Object.freeze([...module.externalDependencies]),
      missingExternalDependencies: Object.freeze([...missingExternalDependencies]),
      effectiveBudgets: buildEffectiveBudgets(module, budgetOverrides[module.id])
    });
    stages.push(stage);
  }

  const schedulableCount = stages.filter(stage => stage.status === "schedulable").length;
  const blockedCount = stages.length - schedulableCount;
  const status: NarrativeExecutionPlanStatus =
    blockedCount === 0 && omitted.length === 0
      ? "schedulable"
      : schedulableCount === 0
        ? "blocked"
        : "partial";

  const omissions = [
    ...omitted.map(moduleId => "Se omitió " + moduleId + " por alcanzar maxStages."),
    ...stages.flatMap(stage => [
      ...stage.missingArtifacts.map(artifact =>
        stage.moduleId + " requiere el artefacto no disponible " + artifact + "."
      ),
      ...stage.missingExternalDependencies.map(dependency =>
        stage.moduleId + " requiere la dependencia externa no disponible " + dependency + "."
      ),
      ...Object.entries(stage.ambiguousArtifactProviders).map(([artifact, providers]) =>
        stage.moduleId + " tiene proveedores ambiguos para " + artifact + ": " + providers.join(", ") + "."
      ),
      ...stage.blockedByPrerequisites.map(prerequisite =>
        stage.moduleId + " está bloqueado por la etapa " + prerequisite + "."
      )
    ])
  ];

  const warnings = Object.freeze([
    "El plan es descriptivo y no ejecuta etapas, no persiste resultados ni confirma hechos narrativos.",
    "Una etapa schedulable solo tiene entradas/dependencias declaradas disponibles; no significa que se haya ejecutado.",
    "Los artefactos se comprueban por projectId y revisiones/documentos declarados; el plan no inspecciona el payload ni certifica su procedencia real."
  ]);

  return Object.freeze({
    planId: "narrative-plan:" + input.requestId,
    plannerVersion: NARRATIVE_EXECUTION_PLANNER_VERSION,
    registryVersion: NARRATIVE_MODULE_REGISTRY_VERSION,
    projectId: input.projectId,
    documentIds,
    documentRevisions,
    requestedModuleIds: Object.freeze([...requestedModuleIds].sort(compareModuleIds)),
    includedModuleIds: Object.freeze(included.map(module => module.id)),
    omittedModuleIds: Object.freeze(omitted),
    stages: Object.freeze(stages),
    status,
    executionState: "not-executed",
    warnings,
    omissions: Object.freeze(omissions)
  });
}
