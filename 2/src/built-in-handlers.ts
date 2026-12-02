import type {
  DocumentSnapshot,
  EngineFinding,
  EngineLanguage
} from "./contracts.js";
import { validateDocumentSnapshot } from "./evidence.js";
import {
  adaptCanonicalTextDocument,
  type CanonicalDocumentAdapterResult
} from "./canonical-document-adapter.js";
import {
  adaptCanonicalBook,
  type CanonicalBookAdapterResult
} from "./canonical-book-adapter.js";
import { adaptCanonicalEpubImport } from "./canonical-epub-import-adapter.js";
import { createSourceSurfaceAcquisitionHandler } from "./source-surface-acquisition-handler.js";
import {
  discoverNarrativeObjectEventMentions,
  reviewNarrativeObjectEventMentions,
  MAX_OBJECT_EVENT_REVIEW_DECISIONS,
  MAX_OBJECT_EVENT_REVIEW_METADATA_UNITS,
  NARRATIVE_OBJECT_EVENT_REVIEW_DECISIONS_CONTRACT_VERSION,
  NARRATIVE_OBJECT_EVENT_REVIEW_RESULTS_CONTRACT_VERSION,
  type NarrativeObjectEventMentionDiscovery,
  type NarrativeObjectEventReviewDecision,
  type NarrativeObjectEventReviewDecisionsArtifactPayload,
  type NarrativeObjectEventReviewDocumentOutput,
  type NarrativeObjectEventReviewResultsArtifactPayload,
  MAX_OBJECT_CATALOG_ITEMS,
  MAX_OBJECT_NAME_UNITS,
  MAX_OBJECT_ACTION_LEXICON_ITEMS,
  MAX_OBJECT_ACTION_PHRASE_UNITS,
  MAX_OBJECT_EVENT_CONTEXT_MARKERS,
  MAX_OBJECT_EVENT_MENTION_CANDIDATES,
  NARRATIVE_OBJECT_CATALOG_ARTIFACT_CONTRACT_VERSION,
  NARRATIVE_OBJECT_ACTION_LEXICON_ARTIFACT_CONTRACT_VERSION,
  NARRATIVE_OBJECT_CONTEXT_MARKERS_ARTIFACT_CONTRACT_VERSION,
  NARRATIVE_OBJECT_EVENT_MENTION_DISCOVERIES_CONTRACT_VERSION,
  type NarrativeObjectCatalogEntry,
  type NarrativeObjectActionLexiconEntry,
  type NarrativeObjectContextMarkerEntry,
  type NarrativeObjectEventMentionDiscoveryDocument
} from "./narrative-object-event-mentions.js";
import {
  discoverEntityMentions,
  discoverVerbatimAssertionRecurrence,
  MAX_ENTITY_ALIASES_PER_ENTITY,
  MAX_ENTITY_CATALOG_ITEMS,
  type EntityMentionValue,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";
import {
  discoverDescriptiveMentionCandidates,
  type DescriptiveMentionCandidateValue
} from "./descriptive-mentions.js";
import {
  discoverReviewedDescriptiveReferences,
  type ReviewedDescriptiveProfile,
  type DescriptiveReferenceValue
} from "./reviewed-descriptive-references.js";
import {
  discoverPronounAntecedentCandidates,
  MAX_PRONOUN_REFERENCES,
  type ExplicitPronounReference,
  type PronounAntecedentValue
} from "./pronoun-antecedents.js";
import {
  discoverRelativeClauseCandidates,
  type RelativeClauseCandidate
} from "./relative-clause-candidates.js";
import {
  discoverSharedSubjectCandidates,
  NARRATIVE_SHARED_SUBJECT_DISCOVERIES_CONTRACT_VERSION,
  type SharedSubjectCandidate,
  type SharedSubjectDiscoveryResult,
  type NarrativeSharedSubjectDiscoveryDocument,
  type NarrativeSharedSubjectDiscoveriesArtifactPayload
} from "./shared-subject-candidates.js";
import {
  discoverNarrativeActionRelationCandidates,
  MAX_NARRATIVE_ACTION_RELATION_CANDIDATES,
  NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION,
  type NarrativeActionRelationDiscoveryDocument,
  type NarrativeActionRelationDiscoveryResult,
  type NarrativeActionRelationDiscoveriesArtifactPayload
} from "./narrative-action-relation-candidates.js";
import {
  reviewNarrativeActionRelationCandidates,
  MAX_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS,
  MAX_NARRATIVE_ACTION_RELATION_REVIEW_METADATA_UNITS,
  NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION,
  NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION,
  type NarrativeActionRelationReviewDecision,
  type NarrativeActionRelationReviewDecisionsArtifactPayload,
  type NarrativeActionRelationReviewDocumentResult,
  type NarrativeActionRelationReviewResultsArtifactPayload
} from "./narrative-action-relation-review.js";
import {
  projectReviewedNarrativeActionRelationsToGraph,
  aggregateNarrativeActionRelationGraphProjections,
  NarrativeActionRelationGraphBudgetError,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_EDGES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_NODES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
  NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION,
  type NarrativeActionRelationGraphProjectionArtifactPayload,
  type NarrativeActionRelationGraph
} from "./narrative-action-relation-graph.js";
import {
  appendNarrativeActionRelationGraphHistory,
  NarrativeActionRelationGraphHistoryBudgetError,
  NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION,
  type NarrativeActionRelationGraphHistoryState
} from "./narrative-action-relation-graph-history.js";
import {
  projectReviewedNarrativeObjectEventsToGraph,
  aggregateNarrativeObjectEventGraphProjections,
  NarrativeObjectEventGraphBudgetError,
  NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
  DEFAULT_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES,
  type NarrativeObjectEventGraphProjectionArtifactPayload,
  type NarrativeObjectEventGraph
} from "./narrative-object-event-graph.js";

import {
  discoverVerbalEllipsisCandidates,
  type VerbalEllipsisCandidate
} from "./verbal-ellipsis-candidates.js";
import {
  discoverImplicitSubjectCandidates,
  type ImplicitClauseRelationCandidate,
  type ImplicitGrammaticalSubjectCandidate
} from "./implicit-subject-candidates.js";
import {
  NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION,
  MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS_PER_DOCUMENT,
  type NarrativeDialogueParticipantAssignmentsPayload
} from "./dialogue-participant-assignments-adapter.js";
import type {
  NarrativeExecutionArtifactInput,
  NarrativeExecutionHandler,
  NarrativeExecutionHandlerContext
} from "./execution-runner.js";
import {
  getNarrativeModuleById,
  getNarrativeModuleRegistry
} from "./extractor-registry.js";

export const NARRATIVE_BUILT_IN_HANDLER_SET_VERSION = "0.12.0";
export const MAX_NARRATIVE_HANDLER_DOCUMENTS = 1_000;

export interface CanonicalDocumentModelEntry {
  readonly documentId: string;
  readonly model: unknown;
  readonly language?: EngineLanguage;
  readonly title?: string;
}

export interface CanonicalDocumentModelSetPayload {
  readonly documents: readonly CanonicalDocumentModelEntry[];
}

export interface NarrativeDocumentSnapshotSetPayload {
  readonly documents: readonly DocumentSnapshot[];
}

export interface NarrativeEntityCatalogPayload {
  readonly entities: readonly NarrativeEntityCatalogEntry[];
}

export interface NarrativeFindingsByDocument<T> {
  readonly documents: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<T>[];
  }[];
}

export interface NarrativeImplicitSubjectCandidatesPayload {
  readonly documents: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<ImplicitGrammaticalSubjectCandidate>[];
  }[];
}

export interface NarrativeImplicitClauseRelationsPayload {
  readonly documents: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<ImplicitClauseRelationCandidate>[];
  }[];
}

export interface CanonicalBookModelSetPayload {
  readonly model: unknown;
  readonly documents: readonly {
    readonly model: unknown;
    readonly language?: EngineLanguage;
  }[];
}

export interface CanonicalEpubBuildResultPayload {
  readonly status: "complete" | "partial" | "rejected";
  readonly result?: unknown;
  readonly error?: {
    readonly code: string;
    readonly message: string;
  };
}

const BUILT_IN_MODULE_IDS: readonly string[] = Object.freeze([
  "canonical-document-adapter",
  "canonical-book-adapter",
  "canonical-epub-import-adapter",
  "entity-mentions",
  "descriptive-mentions",
  "reviewed-descriptive-references",
  "pronoun-antecedents",
  "relative-clause-candidates",
  "shared-subject-candidates",
  "verbal-ellipsis-candidates",
  "implicit-subject-candidates",
  "assertion-recurrence",
  "object-event-mentions",
  "object-event-review",
  "object-event-graph-projection",
  "object-event-graph-aggregation",
  "action-relation-candidates",
  "action-relation-review",
  "action-relation-graph-projection",
  "action-relation-graph-aggregation",
  "action-relation-graph-history",
  "source-surface-acquisition"
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isPlainRecord(value)) throw new Error(label + " debe ser un objeto plano.");
  const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new Error(label + " no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    result[key] = descriptor.value as unknown;
  }
  return result;
}

function assertKeys(
  record: Readonly<Record<string, unknown>>,
  required: readonly string[],
  optional: readonly string[],
  label: string
): void {
  const allowed = new Set([...required, ...optional]);
  const missing = required.filter(key => !Object.prototype.hasOwnProperty.call(record, key));
  const extra = Object.keys(record).filter(key => !allowed.has(key));
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(
      label + " tiene propiedades ausentes (" + missing.join(", ") +
      ") o no admitidas (" + extra.join(", ") + ")."
    );
  }
}

function requireString(value: unknown, label: string, maximum = 256): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maximum) {
    throw new Error(label + " debe ser una cadena no vacía dentro del límite.");
  }
  return value;
}

function readArray(
  value: unknown,
  label: string,
  maximum: number,
  allowEmpty = true
): readonly unknown[] {
  if (!Array.isArray(value) || value.length > maximum || (!allowEmpty && value.length === 0)) {
    throw new Error(label + " debe ser una lista dentro de los límites permitidos.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) ||
        Number(key) >= value.length) {
      throw new Error(label + " no admite propiedades adicionales.");
    }
  }
  const result: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error(label + " no admite huecos ni propiedades accesoras.");
    }
    result.push(descriptor.value as unknown);
  }
  return Object.freeze(result);
}

function requireBudget(context: NarrativeExecutionHandlerContext, key: string): number {
  const value = context.stage.effectiveBudgets[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw new Error("El presupuesto de etapa " + key + " no es válido.");
  }
  return value;
}

function requireInputArtifact(
  context: NarrativeExecutionHandlerContext,
  artifactId: string
): unknown {
  const artifact = context.inputArtifacts[artifactId];
  if (!artifact) throw new Error("Falta el artefacto de entrada " + artifactId + ".");
  if (artifact.projectId !== context.projectId || artifact.artifactId !== artifactId) {
    throw new Error("La identidad del artefacto de entrada no coincide con el contexto.");
  }
  return artifact.payload;
}

function readDocumentSnapshots(
  context: NarrativeExecutionHandlerContext
): readonly DocumentSnapshot[] {
  const record = readRecord(
    requireInputArtifact(context, "narrative.document-snapshot-set"),
    "narrative.document-snapshot-set payload"
  );
  assertKeys(record, ["documents"], [], "narrative.document-snapshot-set payload");
  const rawDocuments = readArray(
    record.documents,
    "snapshot documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== context.documentIds.length) {
    throw new Error("El snapshot set no contiene exactamente los documentos del contexto.");
  }

  const documents: DocumentSnapshot[] = [];
  const seen = new Set<string>();
  for (const rawDocument of rawDocuments) {
    validateDocumentSnapshot(rawDocument);
    const snapshot = rawDocument as DocumentSnapshot;
    if (snapshot.projectId !== context.projectId) {
      throw new Error("Un snapshot pertenece a otro proyecto.");
    }
    if (seen.has(snapshot.documentId)) throw new Error("El snapshot set contiene documentos duplicados.");
    seen.add(snapshot.documentId);
    if (!context.documentIds.includes(snapshot.documentId) ||
        context.documentRevisions[snapshot.documentId] !== snapshot.revision) {
      throw new Error("El snapshot no coincide con los documentos/revisiones solicitados.");
    }
    documents.push(snapshot);
  }

  const ordered = [...documents].sort((left, right) =>
    context.documentIds.indexOf(left.documentId) - context.documentIds.indexOf(right.documentId)
  );
  if (ordered.some((snapshot, index) => snapshot.documentId !== context.documentIds[index])) {
    throw new Error("El snapshot set no cubre todos los documentos solicitados.");
  }
  return Object.freeze(ordered);
}

function readEntityCatalog(
  context: NarrativeExecutionHandlerContext
): readonly NarrativeEntityCatalogEntry[] {
  const record = readRecord(
    requireInputArtifact(context, "narrative.entity-catalog"),
    "narrative.entity-catalog payload"
  );
  assertKeys(record, ["entities"], [], "narrative.entity-catalog payload");
  const rawEntities = readArray(record.entities, "entity catalog", MAX_ENTITY_CATALOG_ITEMS);
  const entities: NarrativeEntityCatalogEntry[] = [];
  const seen = new Set<string>();
  for (const rawEntity of rawEntities) {
    const entity = readRecord(rawEntity, "entity catalog entry");
    assertKeys(entity, ["projectId", "id", "kind", "canonicalName"], ["aliases"], "entity catalog entry");
    const projectId = requireString(entity.projectId, "entity.projectId");
    const id = requireString(entity.id, "entity.id");
    const kind = requireString(entity.kind, "entity.kind", 80);
    const canonicalName = requireString(entity.canonicalName, "entity.canonicalName", 160);
    if (projectId !== context.projectId) throw new Error("El catálogo contiene una entidad de otro proyecto.");
    if (seen.has(id)) throw new Error("El catálogo contiene IDs de entidad duplicados: " + id + ".");
    seen.add(id);

    let aliases: readonly string[] | undefined;
    if (entity.aliases !== undefined) {
      const rawAliases = readArray(entity.aliases, "entity.aliases", MAX_ENTITY_ALIASES_PER_ENTITY);
      const values = rawAliases.map((alias, index) =>
        requireString(alias, "entity.aliases[" + index + "]", 160)
      );
      if (new Set(values).size !== values.length) {
        throw new Error("La entidad " + id + " contiene alias duplicados.");
      }
      aliases = Object.freeze(values);
    }
    entities.push(Object.freeze({
      projectId,
      id,
      kind,
      canonicalName,
      ...(aliases === undefined ? {} : { aliases })
    }));
  }
  return Object.freeze(entities);
}

function readObjectCatalogArtifact(
  context: NarrativeExecutionHandlerContext
): readonly NarrativeObjectCatalogEntry[] {
  const payload = readRecord(
    requireInputArtifact(context, "narrative.object-catalog"),
    "narrative.object-catalog payload"
  );
  assertKeys(payload, ["contractVersion", "objects"], [], "narrative.object-catalog payload");
  if (payload.contractVersion !== NARRATIVE_OBJECT_CATALOG_ARTIFACT_CONTRACT_VERSION) {
    throw new Error("La versión del contrato del catálogo de objetos no está admitida.");
  }
  const rawObjects = readArray(payload.objects, "object catalog", MAX_OBJECT_CATALOG_ITEMS);
  const objects: NarrativeObjectCatalogEntry[] = [];
  const seen = new Set<string>();
  for (const raw of rawObjects) {
    const object = readRecord(raw, "object catalog entry");
    assertKeys(object, ["projectId", "id", "canonicalName"], ["aliases"], "object catalog entry");
    const objectProjectId = requireString(object.projectId, "object.projectId");
    const id = requireString(object.id, "object.id");
    const canonicalName = requireString(object.canonicalName, "object.canonicalName", MAX_OBJECT_NAME_UNITS);
    if (objectProjectId !== context.projectId) {
      throw new Error("El catálogo de objetos contiene una entrada de otro proyecto.");
    }
    if (seen.has(id)) throw new Error("El catálogo de objetos contiene IDs duplicados.");
    seen.add(id);
    let aliases: readonly string[] | undefined;
    if (object.aliases !== undefined) {
      const rawAliases = readArray(object.aliases, "object.aliases", 100);
      const values = rawAliases.map((alias, index) =>
        requireString(alias, "object.aliases[" + index + "]", MAX_OBJECT_NAME_UNITS)
      );
      if (new Set(values).size !== values.length) {
        throw new Error("El objeto " + id + " contiene alias duplicados.");
      }
      aliases = Object.freeze(values);
    }
    objects.push(Object.freeze({
      projectId: objectProjectId,
      id,
      canonicalName,
      ...(aliases === undefined ? {} : { aliases })
    }));
  }
  return Object.freeze(objects);
}

function readObjectActionLexiconArtifact(
  context: NarrativeExecutionHandlerContext
): readonly NarrativeObjectActionLexiconEntry[] {
  const payload = readRecord(
    requireInputArtifact(context, "narrative.object-action-lexicon"),
    "narrative.object-action-lexicon payload"
  );
  assertKeys(payload, ["contractVersion", "entries"], [], "narrative.object-action-lexicon payload");
  if (payload.contractVersion !== NARRATIVE_OBJECT_ACTION_LEXICON_ARTIFACT_CONTRACT_VERSION) {
    throw new Error("La versión del contrato del léxico de acciones no está admitida.");
  }
  const rawEntries = readArray(payload.entries, "object action lexicon", MAX_OBJECT_ACTION_LEXICON_ITEMS);
  return Object.freeze(rawEntries.map((raw, index) => {
    const entry = readRecord(raw, "object action lexicon entry");
    assertKeys(entry, ["phrase", "eventKind"], [], "object action lexicon entry");
    return Object.freeze({
      phrase: requireString(entry.phrase, "object action phrase", MAX_OBJECT_ACTION_PHRASE_UNITS),
      eventKind: requireString(entry.eventKind, "object action eventKind", 32) as NarrativeObjectActionLexiconEntry["eventKind"]
    });
  }));
}

function readObjectContextMarkersArtifact(
  context: NarrativeExecutionHandlerContext
): readonly NarrativeObjectContextMarkerEntry[] {
  const payload = readRecord(
    requireInputArtifact(context, "narrative.object-event-context-markers"),
    "narrative.object-event-context-markers payload"
  );
  assertKeys(payload, ["contractVersion", "markers"], [], "narrative.object-event-context-markers payload");
  if (payload.contractVersion !== NARRATIVE_OBJECT_CONTEXT_MARKERS_ARTIFACT_CONTRACT_VERSION) {
    throw new Error("La versión del contrato de marcadores contextuales no está admitida.");
  }
  const rawMarkers = readArray(payload.markers, "object event context markers", MAX_OBJECT_EVENT_CONTEXT_MARKERS);
  return Object.freeze(rawMarkers.map((raw, index) => {
    const marker = readRecord(raw, "object event context marker");
    assertKeys(marker, ["phrase", "kind"], [], "object event context marker");
    return Object.freeze({
      phrase: requireString(marker.phrase, "object event context marker phrase", MAX_OBJECT_ACTION_PHRASE_UNITS),
      kind: requireString(marker.kind, "object event context marker kind", 32) as NarrativeObjectContextMarkerEntry["kind"]
    });
  }));
}

interface DialogueParticipantPronounReferencesByDocument {
  readonly references: readonly ExplicitPronounReference[];
  readonly status: "complete" | "limit-reached";
  readonly processedInterventions: number;
}

function readDialogueParticipantPronounReferences(
  context: NarrativeExecutionHandlerContext,
  snapshots: readonly DocumentSnapshot[]
): ReadonlyMap<string, DialogueParticipantPronounReferencesByDocument> {
  const record = readRecord(
    requireInputArtifact(context, "narrative.dialogue-participant-assignments"),
    "narrative.dialogue-participant-assignments payload"
  );
  assertKeys(
    record,
    ["producer", "contractVersion", "documents"],
    [],
    "narrative.dialogue-participant-assignments payload"
  );
  if (record.producer !== "narrative-dialogue-participant-resolution" ||
      record.contractVersion !== NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION) {
    throw new Error("El productor o la versión del contrato de asignaciones de participantes no está admitido.");
  }

  const rawDocuments = readArray(
    record.documents,
    "dialogue participant assignment documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== snapshots.length) {
    throw new Error("Las asignaciones de participantes no cubren exactamente los documentos del contexto.");
  }

  const snapshotById = new Map(snapshots.map(snapshot => [snapshot.documentId, snapshot] as const));
  const byDocument = new Map<string, DialogueParticipantPronounReferencesByDocument>();
  const seenAssignmentIds = new Set<string>();
  const seenReferenceSpans = new Set<string>();

  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "dialogue participant assignment document");
    assertKeys(
      entry,
      ["documentId", "revision", "status", "processedInterventions", "assignments"],
      [],
      "dialogue participant assignment document"
    );
    const documentId = requireString(entry.documentId, "participant assignments documentId");
    const snapshot = snapshotById.get(documentId);
    if (!snapshot || byDocument.has(documentId)) {
      throw new Error("El proveedor de participantes contiene un documento no solicitado o duplicado.");
    }
    if (entry.revision !== snapshot.revision) {
      throw new Error("La revisión de las asignaciones de participantes no coincide con el snapshot.");
    }
    if (entry.status !== "complete" && entry.status !== "limit-reached") {
      throw new Error("El estado de las asignaciones de participantes no está admitido.");
    }
    if (typeof entry.processedInterventions !== "number" ||
        !Number.isSafeInteger(entry.processedInterventions) ||
        entry.processedInterventions < 0) {
      throw new Error("processedInterventions debe ser un entero no negativo.");
    }

    const rawAssignments = readArray(
      entry.assignments,
      "dialogue participant assignments",
      MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS_PER_DOCUMENT
    );
    if (entry.processedInterventions !== rawAssignments.length) {
      throw new Error("processedInterventions no coincide con las asignaciones realmente entregadas.");
    }

    const references: ExplicitPronounReference[] = [];
    for (const [assignmentIndex, rawAssignment] of rawAssignments.entries()) {
      const assignment = readRecord(rawAssignment, "dialogue participant assignment");
      assertKeys(
        assignment,
        [
          "id",
          "projectId",
          "documentId",
          "revision",
          "participantSource",
          "reviewStatus",
          "unresolvedPronounReferences"
        ],
        [],
        "dialogue participant assignment"
      );
      const assignmentId = requireString(assignment.id, "participant assignment id");
      if (seenAssignmentIds.has(assignmentId)) {
        throw new Error("El proveedor de participantes repite un ID de asignación.");
      }
      seenAssignmentIds.add(assignmentId);
      if (assignment.projectId !== context.projectId ||
          assignment.documentId !== documentId ||
          assignment.revision !== snapshot.revision) {
        throw new Error("Una asignación de participantes pertenece a otro proyecto, documento o revisión.");
      }
      if (assignment.reviewStatus !== "candidate" ||
          (assignment.participantSource !== "direct-dialogue" &&
           assignment.participantSource !== "narrator-reported" &&
           assignment.participantSource !== "unresolved")) {
        throw new Error("La procedencia o el estado de revisión de la asignación no está admitido.");
      }

      const rawReferences = readArray(
        assignment.unresolvedPronounReferences,
        "unresolved pronoun references",
        MAX_PRONOUN_REFERENCES
      );
      if (references.length + rawReferences.length > MAX_PRONOUN_REFERENCES) {
        throw new Error(
          "El total de referencias pronominales del documento supera MAX_PRONOUN_REFERENCES."
        );
      }
      if (rawReferences.length > 0 && assignment.participantSource !== "narrator-reported") {
        throw new Error("Solo las asignaciones de discurso referido pueden aportar roles pronominales no resueltos.");
      }

      for (const [referenceIndex, rawReference] of rawReferences.entries()) {
        const reference = readRecord(rawReference, "unresolved pronoun reference");
        assertKeys(
          reference,
          ["role", "pronoun", "evidence", "resolutionStatus"],
          [],
          "unresolved pronoun reference"
        );
        if (reference.role !== "speaker" && reference.role !== "addressee") {
          throw new Error("El rol de la referencia pronominal no es speaker ni addressee.");
        }
        if (reference.resolutionStatus !== "unresolved") {
          throw new Error("El proveedor debe entregar referencias pronominales sin resolver.");
        }
        const pronoun = requireString(
          reference.pronoun,
          "assignment[" + assignmentIndex + "].references[" + referenceIndex + "].pronoun",
          64
        );
        const evidence = readRecord(
          reference.evidence,
          "unresolved pronoun reference evidence"
        );
        assertKeys(
          evidence,
          ["documentId", "revision", "start", "end", "excerpt"],
          [],
          "unresolved pronoun reference evidence"
        );
        const evidenceDocumentId = requireString(evidence.documentId, "pronoun evidence documentId");
        const evidenceRevision = evidence.revision;
        const start = evidence.start;
        const end = evidence.end;
        const excerpt = requireString(evidence.excerpt, "pronoun evidence excerpt", 10_000);
        if (evidenceDocumentId !== documentId ||
            evidenceRevision !== snapshot.revision ||
            typeof evidenceRevision !== "number" ||
            !Number.isSafeInteger(evidenceRevision) ||
            typeof start !== "number" ||
            !Number.isSafeInteger(start) ||
            start < 0 ||
            typeof end !== "number" ||
            !Number.isSafeInteger(end) ||
            end <= start ||
            end > snapshot.text.length ||
            snapshot.text.slice(start, end) !== excerpt) {
          throw new Error("La evidencia pronominal no coincide con el documento, revisión u offsets UTF-16.");
        }
        const spanKey = documentId + ":" + start + ":" + end;
        if (seenReferenceSpans.has(spanKey)) {
          throw new Error("El proveedor de participantes repite un span pronominal en varias asignaciones.");
        }
        seenReferenceSpans.add(spanKey);
        references.push(Object.freeze({
          role: reference.role,
          pronoun,
          evidence: Object.freeze({
            documentId: evidenceDocumentId,
            revision: evidenceRevision,
            start,
            end,
            excerpt
          }),
          resolutionStatus: "unresolved"
        }));
      }
    }

    byDocument.set(documentId, Object.freeze({
      references: Object.freeze(references),
      status: entry.status,
      processedInterventions: entry.processedInterventions
    }));
  }

  if (snapshots.some(snapshot => !byDocument.has(snapshot.documentId))) {
    throw new Error("El proveedor de participantes omitió uno o más documentos solicitados.");
  }
  return byDocument;
}

function makeArtifact(
  context: NarrativeExecutionHandlerContext,
  artifactId: string,
  payload: unknown,
  projectScoped = false
): NarrativeExecutionArtifactInput {
  return Object.freeze({
    artifactId,
    projectId: context.projectId,
    documentRevisions: projectScoped ? Object.freeze({}) : context.documentRevisions,
    payload
  });
}

interface DiagnosticResult {
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

function aggregateDiagnostics(results: readonly DiagnosticResult[]): DiagnosticResult {
  const warnings = results.flatMap(result => result.warnings);
  const omissions = results.flatMap(result => result.omissions);
  const partial = results.some(result => result.status === "partial");
  return {
    status: partial ? "partial" : "complete",
    warnings: partial && warnings.length === 0
      ? Object.freeze(["Al menos un documento devolvió un resultado parcial."])
      : Object.freeze(warnings),
    omissions: partial && omissions.length === 0
      ? Object.freeze(["No se propagó ningún artefacto porque el lote documental quedó incompleto."])
      : Object.freeze(omissions)
  };
}

function findingsPayload<T>(
  results: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<T>[];
  }[]
): NarrativeFindingsByDocument<T> {
  return Object.freeze({
    documents: Object.freeze(results.map(result => Object.freeze({
      documentId: result.documentId,
      findings: Object.freeze([...result.findings])
    })))
  });
}

function createCanonicalDocumentHandler(): NarrativeExecutionHandler {
  return context => {
    const payload = readRecord(
      requireInputArtifact(context, "canonical.text-document-model"),
      "canonical.text-document-model payload"
    );
    assertKeys(payload, ["documents"], [], "canonical.text-document-model payload");
    const rawEntries = readArray(
      payload.documents,
      "canonical document model entries",
      MAX_NARRATIVE_HANDLER_DOCUMENTS,
      false
    );
    if (rawEntries.length !== context.documentIds.length) {
      throw new Error("El artefacto canónico no contiene exactamente los documentos solicitados.");
    }

    const byDocument = new Map<string, CanonicalDocumentModelEntry>();
    for (const rawEntry of rawEntries) {
      const entry = readRecord(rawEntry, "canonical document model entry");
      assertKeys(entry, ["documentId", "model"], ["language", "title"], "canonical document model entry");
      const documentId = requireString(entry.documentId, "canonical model documentId");
      if (!context.documentIds.includes(documentId) || byDocument.has(documentId)) {
        throw new Error("El artefacto canónico contiene un documentId no solicitado o duplicado.");
      }
      if (entry.language !== undefined &&
          entry.language !== "es" && entry.language !== "pt" &&
          entry.language !== "en" && entry.language !== "und") {
        throw new Error("El idioma declarado para " + documentId + " no está soportado.");
      }
      if (entry.title !== undefined &&
          (typeof entry.title !== "string" || !entry.title.trim() || entry.title.length > 500)) {
        throw new Error("El título declarado para " + documentId + " no es válido.");
      }

      const model = readRecord(entry.model, "canonical document model");
      const identity = readRecord(model.identity, "canonical document identity");
      if (identity.projectId !== context.projectId ||
          identity.documentId !== documentId ||
          identity.revision !== context.documentRevisions[documentId]) {
        throw new Error("La identidad/revisión del modelo canónico no coincide con el plan: " + documentId + ".");
      }
      byDocument.set(documentId, Object.freeze({
        documentId,
        model: entry.model,
        ...(entry.language === undefined ? {} : { language: entry.language as EngineLanguage }),
        ...(entry.title === undefined ? {} : { title: entry.title as string })
      }));
    }

    const adapted: CanonicalDocumentAdapterResult[] = [];
    const warnings: string[] = [];
    const omissions: string[] = [];
    for (const documentId of context.documentIds) {
      const entry = byDocument.get(documentId);
      if (!entry) {
        omissions.push("No se recibió modelo canónico para " + documentId + ".");
        continue;
      }
      const result = adaptCanonicalTextDocument({
        model: entry.model,
        ...(entry.language === undefined ? {} : { language: entry.language }),
        ...(entry.title === undefined ? {} : { title: entry.title }),
        maxNodes: requireBudget(context, "nodes")
      });
      if (result.status === "rejected") {
        warnings.push(documentId + ": el adaptador canónico rechazó el documento (" + result.error.code + ").");
        omissions.push(documentId + ": " + result.error.message);
        continue;
      }
      if (result.snapshot.projectId !== context.projectId ||
          result.snapshot.documentId !== documentId ||
          result.snapshot.revision !== context.documentRevisions[documentId]) {
        warnings.push(documentId + ": el resultado adaptado no coincide con la identidad/revisión solicitada.");
        omissions.push("Se descartó el resultado de adaptación de " + documentId + ".");
        continue;
      }
      warnings.push(...result.warnings.map(warning => documentId + ": " + warning));
      omissions.push(...result.omissions.map(omission => documentId + ": " + omission));
      if (result.status === "partial") {
        warnings.push(documentId + ": el adaptador canónico informó resultado parcial.");
        continue;
      }
      adapted.push(result);
    }

    if (adapted.length !== context.documentIds.length || warnings.length > 0 || omissions.length > 0) {
      return {
        status: "partial",
        artifacts: [],
        warnings: warnings.length > 0 ? warnings : ["No todos los documentos canónicos se adaptaron completamente."],
        omissions: omissions.length > 0 ? omissions : ["No se propagó el lote documental incompleto."]
      };
    }

    const snapshotPayload: NarrativeDocumentSnapshotSetPayload = Object.freeze({
      documents: Object.freeze(adapted.map(result => result.snapshot))
    });
    const structurePayload = Object.freeze({
      documents: Object.freeze(adapted.map(result => Object.freeze({
        documentId: result.snapshot.documentId,
        revision: result.snapshot.revision,
        rootId: result.structure.rootId,
        nodes: result.structure.nodes,
        readingOrder: result.structure.readingOrder,
        source: result.source,
        integrity: result.integrity,
        issues: result.issues,
        omittedIssues: result.omittedIssues,
        provenance: result.provenance
      })))
    });
    return {
      status: "complete",
      artifacts: [
        makeArtifact(context, "narrative.document-snapshot-set", snapshotPayload),
        makeArtifact(context, "narrative.canonical-document-structure", structurePayload)
      ],
      warnings: [],
      omissions: []
    };
  };
}

function validateAdaptedBookDocuments(
  context: NarrativeExecutionHandlerContext,
  result: CanonicalBookAdapterResult,
  label: string
): readonly DocumentSnapshot[] {
  if (result.identity.projectId !== context.projectId) {
    throw new Error(label + ": el libro adaptado pertenece a otro proyecto.");
  }
  if (result.documents.length !== context.documentIds.length) {
    throw new Error(label + ": la cantidad de documentos no coincide con el plan.");
  }
  const snapshots: DocumentSnapshot[] = [];
  for (let index = 0; index < result.documents.length; index += 1) {
    const entry = result.documents[index]!;
    const snapshot = entry.adapted.snapshot;
    validateDocumentSnapshot(snapshot);
    if (snapshot.projectId !== context.projectId ||
        snapshot.documentId !== context.documentIds[index] ||
        snapshot.revision !== context.documentRevisions[snapshot.documentId]) {
      throw new Error(label + ": el orden, proyecto, documento o revisión no coincide con el plan.");
    }
    snapshots.push(snapshot);
  }
  return Object.freeze(snapshots);
}

function createCanonicalBookHandler(): NarrativeExecutionHandler {
  return context => {
    const model = requireInputArtifact(context, "canonical.book-model");
    const payload = readRecord(
      requireInputArtifact(context, "canonical.text-document-models-by-reference"),
      "canonical.text-document-models-by-reference payload"
    );
    assertKeys(payload, ["documents"], [], "canonical.text-document-models-by-reference payload");
    const rawDocuments = readArray(
      payload.documents,
      "canonical book document models",
      requireBudget(context, "documents"),
      false
    );
    const documents = rawDocuments.map((rawDocument, index) => {
      const entry = readRecord(rawDocument, "canonical book document model entry");
      assertKeys(entry, ["model"], ["language"], "canonical book document model entry");
      if (entry.language !== undefined &&
          entry.language !== "es" && entry.language !== "pt" &&
          entry.language !== "en" && entry.language !== "und") {
        throw new Error("Idioma no admitido para el modelo documental en índice " + index + ".");
      }
      return Object.freeze({
        model: entry.model,
        ...(entry.language === undefined ? {} : { language: entry.language as EngineLanguage })
      });
    });

    const outcome = adaptCanonicalBook({
      model,
      documents,
      maxDocuments: requireBudget(context, "documents"),
      maxContainers: requireBudget(context, "containers"),
      maxNodes: requireBudget(context, "nodes"),
      maxTotalTextUnits: requireBudget(context, "textUnits")
    });
    if (outcome.status === "rejected") {
      throw new Error("Adaptación canónica de libro rechazada (" +
        outcome.error.code + "): " + outcome.error.message);
    }
    const snapshots = validateAdaptedBookDocuments(context, outcome, "canonical-book-adapter");
    if (outcome.status === "partial") {
      return {
        status: "partial",
        artifacts: [],
        warnings: outcome.warnings.length > 0
          ? outcome.warnings
          : ["El adaptador canónico de libro informó resultado parcial."],
        omissions: outcome.omissions.length > 0
          ? outcome.omissions
          : ["No se propagó el conjunto porque el libro quedó parcial."]
      };
    }

    const orderedDocuments = outcome.documents.map(entry => Object.freeze({
      documentId: entry.adapted.snapshot.documentId,
      bookNodeId: entry.bookNodeId,
      parentId: entry.parentId,
      order: entry.order,
      ...(entry.title === undefined ? {} : { title: entry.title }),
      snapshot: entry.adapted.snapshot
    }));
    const bookStructure = Object.freeze({
      status: outcome.status,
      adapterVersion: outcome.adapterVersion,
      canonicalBookSchemaVersion: outcome.canonicalBookSchemaVersion,
      contractVersion: outcome.contractVersion,
      canonicalBookEngineVersion: outcome.canonicalBookEngineVersion,
      identity: outcome.identity,
      ...(outcome.title === undefined ? {} : { title: outcome.title }),
      structure: outcome.structure,
      integrity: outcome.integrity,
      warnings: outcome.warnings,
      omissions: outcome.omissions
    });
    return {
      status: "complete",
      artifacts: [
        makeArtifact(context, "narrative.document-snapshot-set", {
          documents: snapshots
        }),
        makeArtifact(context, "narrative.ordered-document-snapshots", {
          documents: orderedDocuments
        }),
        makeArtifact(context, "narrative.canonical-book-structure", bookStructure)
      ],
      warnings: outcome.warnings,
      omissions: outcome.omissions
    };
  };
}

function createCanonicalEpubImportHandler(): NarrativeExecutionHandler {
  return context => {
    const envelope = readRecord(
      requireInputArtifact(context, "canonical.epub-import-result"),
      "canonical.epub-import-result payload"
    );
    assertKeys(envelope, ["status", "result"], [], "canonical EPUB build result payload");
    if (envelope.status !== "complete" && envelope.status !== "partial") {
      throw new Error("Área 1 devolvió un resultado EPUB rechazado o un estado no admitido.");
    }
    const importResult = readRecord(envelope.result, "CanonicalEpubImportResult");
    if (importResult.status !== envelope.status) {
      throw new Error("El estado del sobre de Área 1 no coincide con CanonicalEpubImportResult.status.");
    }

    const outcome = adaptCanonicalEpubImport({
      importResult,
      maxDocuments: requireBudget(context, "documents"),
      maxSourceReferences: requireBudget(context, "sourceReferences"),
      maxPageBreaks: requireBudget(context, "pageBreaks"),
      maxSeparators: requireBudget(context, "separators"),
      maxTotalTextUnits: requireBudget(context, "textUnits")
    });
    if (outcome.status === "rejected") {
      throw new Error("Adaptación canónica EPUB rechazada (" +
        outcome.error.code + "): " + outcome.error.message);
    }
    if (outcome.book.identity.projectId !== context.projectId) {
      throw new Error("El EPUB adaptado pertenece a otro proyecto.");
    }
    if (outcome.spineDocuments.length !== context.documentIds.length ||
        outcome.book.documents.length !== context.documentIds.length) {
      throw new Error("El spine EPUB no contiene exactamente los documentos del plan.");
    }
    const snapshots: DocumentSnapshot[] = [];
    for (let index = 0; index < outcome.spineDocuments.length; index += 1) {
      const spine = outcome.spineDocuments[index]!;
      const bookDocument = outcome.book.documents[index];
      if (!bookDocument || bookDocument.adapted.snapshot.documentId !== spine.documentId ||
          spine.documentId !== context.documentIds[index]) {
        throw new Error("Los documentos del libro y del spine no coinciden exactamente con los documentos del plan o su orden.");
      }
      const snapshot = spine.adapted.snapshot;
      validateDocumentSnapshot(snapshot);
      if (snapshot.projectId !== context.projectId ||
          snapshot.revision !== context.documentRevisions[snapshot.documentId]) {
        throw new Error("Un snapshot del spine no coincide con el proyecto o la revisión del plan.");
      }
      snapshots.push(snapshot);
    }

    if (outcome.status === "partial") {
      return {
        status: "partial",
        artifacts: [],
        warnings: outcome.warnings.length > 0
          ? outcome.warnings
          : ["El importador/adaptador EPUB informó un resultado parcial."],
        omissions: outcome.omissions.length > 0
          ? outcome.omissions
          : ["No se propagó el conjunto EPUB porque el resultado quedó parcial."]
      };
    }

    return {
      status: "complete",
      artifacts: [
        makeArtifact(context, "narrative.document-snapshot-set", {
          documents: Object.freeze(snapshots)
        }),
        makeArtifact(context, "narrative.epub-spine-document-snapshots", {
          source: outcome.source,
          documents: outcome.spineDocuments,
          interChapterSeparators: outcome.interChapterSeparators
        }),
        makeArtifact(context, "narrative.epub-source-references", {
          references: outcome.sourceReferences
        }),
        makeArtifact(context, "narrative.epub-page-breaks", {
          pageBreaks: outcome.pageBreaks
        })
      ],
      warnings: outcome.warnings,
      omissions: outcome.omissions
    };
  };
}

function createAssertionRecurrenceHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const output = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      if (context.shouldStop()) {
        return {
          status: "partial",
          artifacts: [],
          warnings: ["La ejecución se detuvo antes de completar los documentos."],
          omissions: ["No se publicó un artefacto incompleto."]
        };
      }
      const result = discoverVerbatimAssertionRecurrence({
        snapshot,
        maxReferences: requireBudget(context, "references")
      });
      output.push({
        documentId: snapshot.documentId,
        assertionDiscovery: {
          status: result.status,
          references: result.references,
          warnings: result.warnings,
          omissions: result.omissions
        }
      });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.assertion-recurrence-candidates", { documents: output })],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createEntityMentionsHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<EntityMentionValue>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverEntityMentions({
        snapshot,
        entities,
        maxMentions: requireBudget(context, "mentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.entity-mention-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function readReviewedProfiles(
  context: NarrativeExecutionHandlerContext
): readonly ReviewedDescriptiveProfile[] {
  const payload = readRecord(
    requireInputArtifact(context, "review.reviewed-descriptive-profiles"),
    "review.reviewed-descriptive-profiles payload"
  );
  assertKeys(payload, ["profiles"], [], "review.reviewed-descriptive-profiles payload");
  const profiles = readArray(
    payload.profiles,
    "reviewed descriptive profiles",
    requireBudget(context, "profiles")
  );
  let totalLabels = 0;
  const patternPrefix = "(?<![\\p{L}\\p{M}\\p{N}_])(?:";
  const patternSuffix = ")(?![\\p{L}\\p{M}\\p{N}_])";
  let patternUnits = patternPrefix.length + patternSuffix.length;
  let patternForms = 0;

  const addPatternForm = (value: string): void => {
    const escaped = value.replace(/[.*+?^$\\{}()|[\]\\]/gu, "\\$&");
    patternUnits += escaped.length + (patternForms > 0 ? 1 : 0);
    patternForms += 1;
    if (patternUnits > requireBudget(context, "patternUnits")) {
      throw new Error("Los perfiles exceden el presupuesto del patrón de búsqueda.");
    }
  };

  for (const [profileIndex, rawProfile] of profiles.entries()) {
    const profile = readRecord(rawProfile, "reviewed descriptive profile");
    assertKeys(profile, ["entityId", "labels"], [], "reviewed descriptive profile");
    const labels = readArray(
      profile.labels,
      "reviewed profile labels",
      requireBudget(context, "labelsPerProfile"),
      false
    );
    totalLabels += labels.length;
    if (totalLabels > requireBudget(context, "totalLabels")) {
      throw new Error("Los perfiles exceden el presupuesto total de etiquetas aprobado.");
    }

    for (const [labelIndex, rawLabel] of labels.entries()) {
      const label = readRecord(rawLabel, "approved descriptive label");
      assertKeys(
        label,
        ["text", "sourceEvidence", "review"],
        ["variants"],
        "approved descriptive label"
      );
      const labelText = requireString(
        label.text,
        "profile[" + profileIndex + "].labels[" + labelIndex + "].text",
        requireBudget(context, "labelUnits")
      );
      addPatternForm(labelText);

      if (label.variants !== undefined) {
        const variants = readArray(
          label.variants,
          "approved descriptive variants",
          requireBudget(context, "variantsPerLabel")
        );
        for (const [variantIndex, rawVariant] of variants.entries()) {
          const variant = readRecord(rawVariant, "approved descriptive variant");
          assertKeys(
            variant,
            ["text", "sourceEvidence", "review", "dimensions"],
            [],
            "approved descriptive variant"
          );
          const variantText = requireString(
            variant.text,
            "profile[" + profileIndex + "].labels[" + labelIndex +
              "].variants[" + variantIndex + "].text",
            requireBudget(context, "labelUnits")
          );
          addPatternForm(variantText);
        }
      }
    }
  }
  return profiles as readonly ReviewedDescriptiveProfile[];
}

function readHistoricalSourceSnapshots(
  context: NarrativeExecutionHandlerContext,
  targets: readonly DocumentSnapshot[]
): readonly DocumentSnapshot[] {
  const payload = readRecord(
    requireInputArtifact(context, "narrative.source-snapshots"),
    "narrative.source-snapshots payload"
  );
  assertKeys(payload, ["documents"], [], "narrative.source-snapshots payload");
  const snapshots = readArray(
    payload.documents,
    "historical source snapshots",
    requireBudget(context, "sourceSnapshots")
  );
  const seen = new Set<string>();
  const targetKeys = new Set(targets.map(snapshot =>
    JSON.stringify([snapshot.documentId, snapshot.revision])
  ));
  let totalTextUnits = 0;
  for (const rawSnapshot of snapshots) {
    validateDocumentSnapshot(rawSnapshot);
    const snapshot = rawSnapshot as DocumentSnapshot;
    if (snapshot.projectId !== context.projectId) {
      throw new Error("Una instantánea histórica pertenece a otro proyecto.");
    }
    const key = JSON.stringify([snapshot.documentId, snapshot.revision]);
    if (seen.has(key) || targetKeys.has(key)) {
      throw new Error("El conjunto histórico contiene una revisión duplicada o repite el snapshot objetivo.");
    }
    seen.add(key);
    totalTextUnits += snapshot.text.length;
    if (totalTextUnits > requireBudget(context, "sourceTextUnits")) {
      throw new Error("Las instantáneas históricas exceden el presupuesto agregado de texto.");
    }
  }
  return snapshots as readonly DocumentSnapshot[];
}

function createReviewedDescriptiveReferencesHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const profiles = readReviewedProfiles(context);
    const sourceSnapshots = readHistoricalSourceSnapshots(context, documents);
    const output: Array<{
      documentId: string;
      findings: readonly EngineFinding<DescriptiveReferenceValue>[];
    }> = [];
    const diagnostics: DiagnosticResult[] = [];

    for (const snapshot of documents) {
      const result = discoverReviewedDescriptiveReferences({
        snapshot,
        entities,
        profiles,
        sourceSnapshots,
        maxMatches: requireBudget(context, "matches")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }

    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return {
        status: "partial",
        artifacts: [],
        warnings: summary.warnings,
        omissions: summary.omissions
      };
    }
    return {
      status: "complete",
      artifacts: [
        makeArtifact(
          context,
          "narrative.reviewed-descriptive-reference-candidates",
          findingsPayload(output)
        )
      ],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createPronounAntecedentsHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const referencesByDocument = readDialogueParticipantPronounReferences(context, documents);
    const maxReferences = requireBudget(context, "references");
    const maxLookback = requireBudget(context, "lookbackUtf16");
    const maxAssessments = requireBudget(context, "assessments");
    const output: Array<{
      documentId: string;
      findings: readonly EngineFinding<PronounAntecedentValue>[];
    }> = [];
    const diagnostics: DiagnosticResult[] = [];

    for (const snapshot of documents) {
      const provider = referencesByDocument.get(snapshot.documentId);
      if (!provider) throw new Error("Faltan asignaciones de participantes para " + snapshot.documentId + ".");
      if (provider.status === "limit-reached") {
        output.push({ documentId: snapshot.documentId, findings: [] });
        diagnostics.push({
          status: "partial",
          warnings: ["El proveedor de participantes alcanzó su límite en " + snapshot.documentId + "."],
          omissions: [
            provider.processedInterventions +
            " intervenciones procesadas con estado limit-reached; no se evaluó el documento para evitar resultados incompletos."
          ]
        });
        continue;
      }
      if (provider.references.length > maxReferences) {
        output.push({ documentId: snapshot.documentId, findings: [] });
        diagnostics.push({
          status: "partial",
          warnings: ["Se superó el presupuesto de referencias pronominales para " + snapshot.documentId + "."],
          omissions: [
            provider.references.length + " referencias entregadas; presupuesto efectivo " + maxReferences +
            ". No se evaluó el documento para evitar truncamiento silencioso."
          ]
        });
        continue;
      }

      const result = discoverPronounAntecedentCandidates({
        snapshot,
        entities,
        references: provider.references,
        maxLookback,
        maxAssessments
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }

    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return {
        status: "partial",
        artifacts: [],
        warnings: summary.warnings,
        omissions: summary.omissions
      };
    }
    return {
      status: "complete",
      artifacts: [
        makeArtifact(
          context,
          "narrative.pronoun-antecedent-candidates",
          findingsPayload(output)
        )
      ],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createDescriptiveMentionsHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<DescriptiveMentionCandidateValue>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverDescriptiveMentionCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.descriptive-mention-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createRelativeClauseHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<RelativeClauseCandidate>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverRelativeClauseCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates"),
        maxClauseLength: requireBudget(context, "clauseLengthUtf16"),
        maxAnchorMentions: requireBudget(context, "anchorMentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.relative-clause-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createSharedSubjectHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<SharedSubjectCandidate>[] }> = [];
    const discoveries: NarrativeSharedSubjectDiscoveryDocument[] = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverSharedSubjectCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates"),
        maxSentenceLength: requireBudget(context, "sentenceLengthUtf16"),
        maxAnchorMentions: requireBudget(context, "anchorMentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      discoveries.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        discovery: Object.freeze({
          findings: Object.freeze([...result.findings]),
          status: result.status,
          warnings: Object.freeze([...result.warnings]),
          omissions: Object.freeze([...result.omissions]),
          processedAnchors: result.processedAnchors
        })
      }));
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [
        makeArtifact(context, "narrative.shared-subject-candidates", findingsPayload(output)),
        makeArtifact(context, "narrative.shared-subject-discoveries", Object.freeze({
          contractVersion: NARRATIVE_SHARED_SUBJECT_DISCOVERIES_CONTRACT_VERSION,
          documents: Object.freeze(discoveries)
        }))
      ],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createVerbalEllipsisHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<VerbalEllipsisCandidate>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverVerbalEllipsisCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates"),
        maxSentenceLength: requireBudget(context, "sentenceLengthUtf16"),
        maxAnchorMentions: requireBudget(context, "anchorMentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.verbal-ellipsis-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createObjectEventMentionsHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const objects = readObjectCatalogArtifact(context);
    const actionLexicon = readObjectActionLexiconArtifact(context);
    const contextMarkers = readObjectContextMarkersArtifact(context);
    const candidateBudget = requireBudget(context, "candidates");
    const discoveries: NarrativeObjectEventMentionDiscoveryDocument[] = [];
    let candidatesUsed = 0;

    for (let index = 0; index < documents.length; index += 1) {
      const snapshot = documents[index]!;
      const remaining = candidateBudget - candidatesUsed;
      if (remaining < 1) {
        return {
          status: "partial",
          artifacts: [],
          warnings: ["Se alcanzó el presupuesto acumulado de candidatos de eventos de objetos."],
          omissions: documents.slice(index).map(item =>
            item.documentId + ": no se ejecutó el descubrimiento por agotamiento del presupuesto global."
          )
        };
      }
      const discovery = discoverNarrativeObjectEventMentions({
        snapshot,
        objects,
        actionLexicon,
        contextMarkers,
        maxCandidates: Math.min(remaining, MAX_OBJECT_EVENT_MENTION_CANDIDATES)
      });
      discoveries.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        discovery
      }));
      candidatesUsed += discovery.candidates.length;

      if (discovery.status === "partial") {
        return {
          status: "partial",
          artifacts: [],
          warnings: discovery.warnings.map(warning => snapshot.documentId + ": " + warning),
          omissions: [
            ...discovery.omissions.map(omission => snapshot.documentId + ": " + omission),
            ...documents.slice(index + 1).map(item =>
              item.documentId + ": no se ejecutó el descubrimiento porque un documento anterior quedó parcial."
            )
          ]
        };
      }
      if (candidatesUsed >= candidateBudget && index < documents.length - 1) {
        return {
          status: "partial",
          artifacts: [],
          warnings: ["Se alcanzó el presupuesto acumulado de candidatos de eventos de objetos."],
          omissions: documents.slice(index + 1).map(item =>
            item.documentId + ": no se ejecutó el descubrimiento por agotamiento del presupuesto global."
          )
        };
      }
    }

    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.object-event-mention-discoveries", Object.freeze({
        contractVersion: NARRATIVE_OBJECT_EVENT_MENTION_DISCOVERIES_CONTRACT_VERSION,
        documents: Object.freeze(discoveries)
      }))],
      warnings: [],
      omissions: []
    };
  };
}

function readObjectEventReviewDecisionsArtifact(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): NarrativeObjectEventReviewDecisionsArtifactPayload {
  const artifact = context.inputArtifacts["narrative.object-event-review-decisions"];
  if (!artifact || artifact.artifactId !== "narrative.object-event-review-decisions" ||
      artifact.projectId !== context.projectId) {
    throw new Error("Falta el artefacto de decisiones de revisión de eventos de objetos.");
  }
  if (artifact.producedBy !== "caller") {
    throw new Error("Las decisiones de revisión deben proceder del caller; no se admite un productor no autenticado.");
  }

  const payload = readRecord(artifact.payload, "narrative.object-event-review-decisions payload");
  assertKeys(payload, ["contractVersion", "reviewId", "reviewerId", "reviewedAt", "documents"], [],
    "narrative.object-event-review-decisions payload");
  if (payload.contractVersion !== NARRATIVE_OBJECT_EVENT_REVIEW_DECISIONS_CONTRACT_VERSION) {
    throw new Error("La versión del contrato de decisiones de revisión no está admitida.");
  }

  const reviewId = requireString(payload.reviewId, "reviewId", MAX_OBJECT_EVENT_REVIEW_METADATA_UNITS);
  const reviewerId = requireString(payload.reviewerId, "reviewerId", MAX_OBJECT_EVENT_REVIEW_METADATA_UNITS);
  const reviewedAt = requireString(payload.reviewedAt, "reviewedAt", 64);
  const isoTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u;
  if (reviewId !== reviewId.trim() || reviewerId !== reviewerId.trim() ||
      !isoTimestamp.test(reviewedAt) || !Number.isFinite(Date.parse(reviewedAt))) {
    throw new Error("La identidad de revisión, el revisor o la fecha de revisión no son válidos.");
  }

  const rawDocuments = readArray(
    payload.documents,
    "review decision documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== documents.length) {
    throw new Error("El artefacto de decisiones no cubre exactamente los documentos del plan.");
  }
  const expectedDocuments = new Map(documents.map(document => [document.documentId, document]));
  const byDocument = new Map<string, NarrativeObjectEventReviewDecision[]>();
  let totalDecisions = 0;

  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "review decision document");
    assertKeys(entry, ["documentId", "revision", "decisions"], [], "review decision document");
    const documentId = requireString(entry.documentId, "review decision documentId");
    const snapshot = expectedDocuments.get(documentId);
    if (!snapshot || byDocument.has(documentId)) {
      throw new Error("El artefacto de decisiones contiene un documento desconocido o duplicado.");
    }
    if (!Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision) {
      throw new Error("El artefacto de decisiones pertenece a otra revisión de " + documentId + ".");
    }

    const rawDecisions = readArray(
      entry.decisions,
      "review decisions for " + documentId,
      MAX_OBJECT_EVENT_REVIEW_DECISIONS - totalDecisions
    );
    const decisions = rawDecisions.map((rawDecision, index) => {
      const decision = readRecord(rawDecision, "review decision");
      assertKeys(
        decision,
        ["candidateId", "outcome"],
        [
          "timelineId", "chronologyOrder", "holderCharacterId", "locationId",
          "fromHolderCharacterId", "toHolderCharacterId", "fromLocationId", "toLocationId"
        ],
        "review decision"
      );
      const candidateId = requireString(decision.candidateId, "review decision candidateId", 2_048);
      if (decision.outcome !== "confirmed" && decision.outcome !== "rejected") {
        throw new Error("review decisions[" + index + "].outcome no es válido.");
      }
      const optionalIds: Record<string, string> = Object.create(null) as Record<string, string>;
      for (const key of [
        "timelineId", "holderCharacterId", "locationId",
        "fromHolderCharacterId", "toHolderCharacterId", "fromLocationId", "toLocationId"
      ]) {
        if (decision[key] !== undefined) {
          optionalIds[key] = requireString(decision[key], "review decision " + key);
        }
      }
      if (decision.chronologyOrder !== undefined &&
          (!Number.isSafeInteger(decision.chronologyOrder) || (decision.chronologyOrder as number) < 0)) {
        throw new Error("review decision chronologyOrder debe ser un entero seguro no negativo.");
      }
      return Object.freeze({
        candidateId,
        outcome: decision.outcome,
        ...optionalIds,
        ...(decision.chronologyOrder === undefined
          ? {}
          : { chronologyOrder: decision.chronologyOrder as number })
      }) as NarrativeObjectEventReviewDecision;
    });
    totalDecisions += decisions.length;
    byDocument.set(documentId, decisions);
  }

  if (byDocument.size !== documents.length || documents.some(document => !byDocument.has(document.documentId))) {
    throw new Error("El artefacto de decisiones omite documentos del plan.");
  }
  const orderedDocuments = documents.map(document => Object.freeze({
    documentId: document.documentId,
    revision: document.revision,
    decisions: Object.freeze(byDocument.get(document.documentId)!)
  }));
  return Object.freeze({
    contractVersion: NARRATIVE_OBJECT_EVENT_REVIEW_DECISIONS_CONTRACT_VERSION,
    reviewId,
    reviewerId,
    reviewedAt,
    documents: Object.freeze(orderedDocuments)
  });
}

function createObjectEventReviewHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const discoveryArtifact = context.inputArtifacts["narrative.object-event-mention-discoveries"];
    if (!discoveryArtifact ||
        discoveryArtifact.artifactId !== "narrative.object-event-mention-discoveries" ||
        discoveryArtifact.projectId !== context.projectId) {
      throw new Error("Falta el artefacto de descubrimientos objeto–acción.");
    }
    if (discoveryArtifact.producedBy !== "object-event-mentions") {
      throw new Error("El descubrimiento debe producirse en la misma ejecución por object-event-mentions; no se aceptan candidatos suministrados por el caller.");
    }

    const discoveryPayload = readRecord(
      discoveryArtifact.payload,
      "narrative.object-event-mention-discoveries payload"
    );
    assertKeys(
      discoveryPayload,
      ["contractVersion", "documents"],
      [],
      "narrative.object-event-mention-discoveries payload"
    );
    if (discoveryPayload.contractVersion !== NARRATIVE_OBJECT_EVENT_MENTION_DISCOVERIES_CONTRACT_VERSION) {
      throw new Error("La versión del contrato de descubrimientos objeto–acción no está admitida.");
    }
    const rawDiscoveryDocuments = readArray(
      discoveryPayload.documents,
      "object event discovery documents",
      MAX_NARRATIVE_HANDLER_DOCUMENTS,
      false
    );
    if (rawDiscoveryDocuments.length !== documents.length) {
      throw new Error("El descubrimiento no cubre exactamente los documentos del plan.");
    }
    const discoveries = new Map<string, NarrativeObjectEventMentionDiscovery>();
    for (const rawDocument of rawDiscoveryDocuments) {
      const entry = readRecord(rawDocument, "object event discovery document");
      assertKeys(entry, ["documentId", "revision", "discovery"], [], "object event discovery document");
      const documentId = requireString(entry.documentId, "object event discovery documentId");
      const snapshot = documents.find(item => item.documentId === documentId);
      if (!snapshot || discoveries.has(documentId) ||
          !Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision) {
        throw new Error("El descubrimiento contiene documentos desconocidos, duplicados o de otra revisión.");
      }
      discoveries.set(documentId, entry.discovery as NarrativeObjectEventMentionDiscovery);
    }
    if (documents.some(document => !discoveries.has(document.documentId))) {
      throw new Error("El descubrimiento omite documentos del plan.");
    }

    const decisions = readObjectEventReviewDecisionsArtifact(context, documents);
    const decisionBudget = requireBudget(context, "decisions");
    const decisionCount = decisions.documents.reduce((total, entry) => total + entry.decisions.length, 0);
    if (decisionCount > decisionBudget) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["El total de decisiones explícitas supera el presupuesto de la etapa."],
        omissions: [
          decisionCount + " decisiones entregadas; presupuesto efectivo " + decisionBudget +
          ". No se revisó ningún documento para evitar una salida parcial presentada como completa."
        ]
      };
    }

    const reviewedDocuments: NarrativeObjectEventReviewDocumentOutput[] = [];
    for (const snapshot of documents) {
      const discovery = discoveries.get(snapshot.documentId)!;
      if (discovery.status === "partial") {
        return {
          status: "partial",
          artifacts: [],
          warnings: discovery.warnings.map(warning => snapshot.documentId + ": " + warning),
          omissions: [
            ...discovery.omissions.map(omission => snapshot.documentId + ": " + omission),
            ...documents.filter(item => item.documentId !== snapshot.documentId).map(item =>
              item.documentId + ": no se revisó porque el descubrimiento del lote no es completo."
            )
          ]
        };
      }
      const documentDecisions = decisions.documents.find(item =>
        item.documentId === snapshot.documentId
      )!;
      const review = reviewNarrativeObjectEventMentions({
        snapshot,
        discovery,
        decisions: documentDecisions.decisions
      });
      reviewedDocuments.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        decisions: documentDecisions.decisions,
        review
      }));
    }

    const output: NarrativeObjectEventReviewResultsArtifactPayload = Object.freeze({
      contractVersion: NARRATIVE_OBJECT_EVENT_REVIEW_RESULTS_CONTRACT_VERSION,
      reviewId: decisions.reviewId,
      reviewerId: decisions.reviewerId,
      reviewedAt: decisions.reviewedAt,
      documents: Object.freeze(reviewedDocuments)
    });
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.object-event-reviews", output)],
      warnings: [],
      omissions: []
    };
  };
}

function readActionRelationObjectDiscoveries(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): ReadonlyMap<string, NarrativeObjectEventMentionDiscovery> {
  const artifact = context.inputArtifacts["narrative.object-event-mention-discoveries"];
  if (!artifact || artifact.projectId !== context.projectId ||
      artifact.artifactId !== "narrative.object-event-mention-discoveries" ||
      artifact.producedBy !== "object-event-mentions") {
    throw new Error("Las relaciones requieren descubrimientos producidos por object-event-mentions en la misma ejecución.");
  }
  for (const document of documents) {
    if (artifact.documentRevisions[document.documentId] !== document.revision) {
      throw new Error("El artefacto de descubrimientos objeto–acción no coincide con la revisión del snapshot.");
    }
  }
  const payload = readRecord(
    artifact.payload,
    "narrative.object-event-mention-discoveries payload"
  );
  assertKeys(payload, ["contractVersion", "documents"], [],
    "narrative.object-event-mention-discoveries payload");
  if (payload.contractVersion !== NARRATIVE_OBJECT_EVENT_MENTION_DISCOVERIES_CONTRACT_VERSION) {
    throw new Error("La versión del contrato de descubrimientos objeto–acción no está admitida.");
  }
  const rawDocuments = readArray(
    payload.documents,
    "object event discovery documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== documents.length) {
    throw new Error("El descubrimiento de objetos no cubre exactamente los documentos del plan.");
  }
  const expected = new Map(documents.map(document => [document.documentId, document]));
  const discoveries = new Map<string, NarrativeObjectEventMentionDiscovery>();
  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "object event discovery document");
    assertKeys(entry, ["documentId", "revision", "discovery"], [], "object event discovery document");
    const documentId = requireString(entry.documentId, "object event discovery documentId");
    const snapshot = expected.get(documentId);
    if (!snapshot || discoveries.has(documentId) ||
        !Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision) {
      throw new Error("El descubrimiento de objetos contiene documentos desconocidos, duplicados o de otra revisión.");
    }
    discoveries.set(documentId, entry.discovery as NarrativeObjectEventMentionDiscovery);
  }
  if (documents.some(document => !discoveries.has(document.documentId))) {
    throw new Error("El descubrimiento de objetos omite documentos del plan.");
  }
  return discoveries;
}

function readActionRelationSharedSubjectDiscoveries(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): ReadonlyMap<string, SharedSubjectDiscoveryResult> {
  const artifact = context.inputArtifacts["narrative.shared-subject-discoveries"];
  if (!artifact || artifact.projectId !== context.projectId ||
      artifact.artifactId !== "narrative.shared-subject-discoveries" ||
      artifact.producedBy !== "shared-subject-candidates") {
    throw new Error("Las relaciones requieren descubrimientos de sujetos compartidos producidos en la misma ejecución.");
  }
  for (const document of documents) {
    if (artifact.documentRevisions[document.documentId] !== document.revision) {
      throw new Error("El artefacto de sujetos compartidos no coincide con la revisión del snapshot.");
    }
  }
  const payload = readRecord(
    artifact.payload,
    "narrative.shared-subject-discoveries payload"
  );
  assertKeys(payload, ["contractVersion", "documents"], [],
    "narrative.shared-subject-discoveries payload");
  if (payload.contractVersion !== NARRATIVE_SHARED_SUBJECT_DISCOVERIES_CONTRACT_VERSION) {
    throw new Error("La versión del contrato de descubrimientos de sujetos compartidos no está admitida.");
  }
  const rawDocuments = readArray(
    payload.documents,
    "shared subject discovery documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== documents.length) {
    throw new Error("El descubrimiento de sujetos no cubre exactamente los documentos del plan.");
  }
  const expected = new Map(documents.map(document => [document.documentId, document]));
  const discoveries = new Map<string, SharedSubjectDiscoveryResult>();
  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "shared subject discovery document");
    assertKeys(entry, ["documentId", "revision", "discovery"], [], "shared subject discovery document");
    const documentId = requireString(entry.documentId, "shared subject discovery documentId");
    const snapshot = expected.get(documentId);
    if (!snapshot || discoveries.has(documentId) ||
        !Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision) {
      throw new Error("El descubrimiento de sujetos contiene documentos desconocidos, duplicados o de otra revisión.");
    }
    const discovery = readRecord(entry.discovery, "shared subject discovery");
    assertKeys(
      discovery,
      ["findings", "status", "warnings", "omissions", "processedAnchors"],
      [],
      "shared subject discovery"
    );
    if ((discovery.status !== "complete" && discovery.status !== "partial") ||
        !Array.isArray(discovery.findings) ||
        !Array.isArray(discovery.warnings) ||
        !Array.isArray(discovery.omissions) ||
        !Number.isSafeInteger(discovery.processedAnchors) ||
        (discovery.processedAnchors as number) < 0) {
      throw new Error("El descubrimiento de sujetos compartidos no es válido.");
    }
    discoveries.set(documentId, discovery as unknown as SharedSubjectDiscoveryResult);
  }
  if (documents.some(document => !discoveries.has(document.documentId))) {
    throw new Error("El descubrimiento de sujetos compartidos omite documentos del plan.");
  }
  return discoveries;
}

function createActionRelationCandidatesHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const objectDiscoveries = readActionRelationObjectDiscoveries(context, documents);
    const sharedDiscoveries = readActionRelationSharedSubjectDiscoveries(context, documents);
    const candidateBudget = requireBudget(context, "candidates");
    const discoveries: NarrativeActionRelationDiscoveryDocument[] = [];
    const warnings: string[] = [];
    const omissions: string[] = [];
    let candidatesUsed = 0;

    for (let index = 0; index < documents.length; index += 1) {
      const snapshot = documents[index]!;
      const objectDiscovery = objectDiscoveries.get(snapshot.documentId)!;
      const sharedDiscovery = sharedDiscoveries.get(snapshot.documentId)!;
      if (objectDiscovery.status === "partial" || sharedDiscovery.status === "partial") {
        return {
          status: "partial",
          artifacts: [],
          warnings: [
            ...objectDiscovery.warnings.map(item => snapshot.documentId + ": " + item),
            ...sharedDiscovery.warnings.map(item => snapshot.documentId + ": " + item),
            "No se calculó ninguna relación del lote a partir de un descubrimiento parcial."
          ],
          omissions: [
            ...objectDiscovery.omissions.map(item => snapshot.documentId + ": " + item),
            ...sharedDiscovery.omissions.map(item => snapshot.documentId + ": " + item),
            ...documents.slice(index + 1).map(item =>
              item.documentId + ": no se procesó porque un documento previo tenía un descubrimiento parcial."
            )
          ]
        };
      }
      const remaining = candidateBudget - candidatesUsed;
      if (remaining < 1) {
        return {
          status: "partial",
          artifacts: [],
          warnings: ["Se alcanzó el presupuesto acumulado de relaciones agente–acción–objeto."],
          omissions: documents.slice(index).map(item =>
            item.documentId + ": no se procesaron relaciones por agotamiento del presupuesto global."
          )
        };
      }

      const discovery = discoverNarrativeActionRelationCandidates({
        snapshot,
        objectDiscovery,
        sharedSubjectDiscovery: sharedDiscovery,
        maxCandidates: Math.min(remaining, MAX_NARRATIVE_ACTION_RELATION_CANDIDATES)
      });
      discoveries.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        discovery
      }));
      candidatesUsed += discovery.candidates.length;
      warnings.push(...discovery.warnings.map(item => snapshot.documentId + ": " + item));
      omissions.push(...discovery.omissions.map(item => snapshot.documentId + ": " + item));

      if (discovery.status === "partial") {
        return {
          status: "partial",
          artifacts: [],
          warnings,
          omissions: [
            ...omissions,
            ...documents.slice(index + 1).map(item =>
              item.documentId + ": no se procesaron relaciones porque el documento anterior alcanzó el límite."
            )
          ]
        };
      }
      if (candidatesUsed >= candidateBudget && index < documents.length - 1) {
        return {
          status: "partial",
          artifacts: [],
          warnings: [
            ...warnings,
            "Se alcanzó el presupuesto acumulado de relaciones agente–acción–objeto."
          ],
          omissions: [
            ...omissions,
            ...documents.slice(index + 1).map(item =>
              item.documentId + ": no se procesaron relaciones por agotamiento del presupuesto global."
            )
          ]
        };
      }
    }

    const payload: NarrativeActionRelationDiscoveriesArtifactPayload = Object.freeze({
      contractVersion: NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION,
      documents: Object.freeze(discoveries)
    });
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.action-relation-candidates", payload)],
      warnings,
      omissions
    };
  };
}


function readActionRelationReviewDecisionsArtifact(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): NarrativeActionRelationReviewDecisionsArtifactPayload {
  const artifact = context.inputArtifacts["narrative.action-relation-review-decisions"];
  if (!artifact || artifact.artifactId !== "narrative.action-relation-review-decisions" ||
      artifact.projectId !== context.projectId) {
    throw new Error("Falta el artefacto de decisiones de revisión de relaciones.");
  }
  if (artifact.producedBy !== "caller") {
    throw new Error("Las decisiones de revisión de relaciones deben proceder del caller.");
  }
  const payload = readRecord(artifact.payload, "narrative.action-relation-review-decisions payload");
  assertKeys(payload, ["contractVersion", "reviewId", "reviewerId", "reviewedAt", "documents"], [],
    "narrative.action-relation-review-decisions payload");
  if (payload.contractVersion !== NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION) {
    throw new Error("La versión del contrato de decisiones de relaciones no está admitida.");
  }
  const reviewId = requireString(payload.reviewId, "reviewId", MAX_NARRATIVE_ACTION_RELATION_REVIEW_METADATA_UNITS);
  const reviewerId = requireString(payload.reviewerId, "reviewerId", MAX_NARRATIVE_ACTION_RELATION_REVIEW_METADATA_UNITS);
  const reviewedAt = requireString(payload.reviewedAt, "reviewedAt", 64);
  const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u;
  if (reviewId !== reviewId.trim() || reviewerId !== reviewerId.trim() ||
      !timestampPattern.test(reviewedAt) || !Number.isFinite(Date.parse(reviewedAt))) {
    throw new Error("La identidad de revisión, el revisor o la fecha de revisión no son válidos.");
  }
  const rawDocuments = readArray(
    payload.documents,
    "action relation review decision documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== documents.length) {
    throw new Error("Las decisiones de revisión no cubren exactamente los documentos del plan.");
  }
  const expected = new Map(documents.map(document => [document.documentId, document]));
  const byDocument = new Map<string, readonly NarrativeActionRelationReviewDecision[]>();
  let totalDecisions = 0;
  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "action relation review decision document");
    assertKeys(entry, ["documentId", "revision", "decisions"], [],
      "action relation review decision document");
    const documentId = requireString(entry.documentId, "decision documentId");
    const snapshot = expected.get(documentId);
    if (!snapshot || byDocument.has(documentId) ||
        !Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision ||
        artifact.documentRevisions[documentId] !== snapshot.revision) {
      throw new Error("Las decisiones contienen documentos desconocidos, duplicados o de otra revisión.");
    }
    const decisions = readArray(
      entry.decisions,
      "action relation review decisions for " + documentId,
      MAX_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS - totalDecisions
    ).map(rawDecision => {
      const decision = readRecord(rawDecision, "action relation review decision");
      assertKeys(decision, ["candidateId", "outcome"], [], "action relation review decision");
      const candidateId = requireString(decision.candidateId, "decision candidateId", 16_384);
      if (candidateId !== candidateId.trim()) {
        throw new Error("candidateId no puede contener espacios exteriores.");
      }
      if (decision.outcome !== "accept" && decision.outcome !== "reject") {
        throw new Error("decision outcome debe ser accept o reject.");
      }
      return Object.freeze({ candidateId, outcome: decision.outcome }) as NarrativeActionRelationReviewDecision;
    });
    totalDecisions += decisions.length;
    byDocument.set(documentId, Object.freeze(decisions));
  }
  if (byDocument.size !== documents.length ||
      documents.some(document => !byDocument.has(document.documentId))) {
    throw new Error("Las decisiones de revisión omiten documentos del plan.");
  }
  return Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION,
    reviewId, reviewerId, reviewedAt,
    documents: Object.freeze(documents.map(document => Object.freeze({
      documentId: document.documentId,
      revision: document.revision,
      decisions: byDocument.get(document.documentId)!
    })))
  });
}

function readActionRelationCandidateDiscoveries(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): ReadonlyMap<string, NarrativeActionRelationDiscoveryResult> {
  const artifact = context.inputArtifacts["narrative.action-relation-candidates"];
  if (!artifact || artifact.artifactId !== "narrative.action-relation-candidates" ||
      artifact.projectId !== context.projectId ||
      artifact.producedBy !== "action-relation-candidates") {
    throw new Error("La revisión requiere candidatos producidos por action-relation-candidates en la misma ejecución.");
  }
  for (const document of documents) {
    if (artifact.documentRevisions[document.documentId] !== document.revision) {
      throw new Error("El descubrimiento de relaciones no coincide con la revisión del snapshot.");
    }
  }
  const payload = readRecord(artifact.payload, "narrative.action-relation-candidates payload");
  assertKeys(payload, ["contractVersion", "documents"], [],
    "narrative.action-relation-candidates payload");
  if (payload.contractVersion !== NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION) {
    throw new Error("La versión del contrato de descubrimientos de relaciones no está admitida.");
  }
  const rawDocuments = readArray(
    payload.documents,
    "action relation discovery documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== documents.length) {
    throw new Error("El descubrimiento de relaciones no cubre exactamente los documentos del plan.");
  }
  const expected = new Map(documents.map(document => [document.documentId, document]));
  const discoveries = new Map<string, NarrativeActionRelationDiscoveryResult>();
  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "action relation discovery document");
    assertKeys(entry, ["documentId", "revision", "discovery"], [],
      "action relation discovery document");
    const documentId = requireString(entry.documentId, "action relation documentId");
    const snapshot = expected.get(documentId);
    if (!snapshot || discoveries.has(documentId) ||
        !Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision) {
      throw new Error("El descubrimiento de relaciones contiene documentos desconocidos, duplicados o de otra revisión.");
    }
    const discovery = readRecord(entry.discovery, "action relation discovery");
    if (discovery.extractorVersion !== "0.2.0" ||
        (discovery.status !== "complete" && discovery.status !== "partial") ||
        !Array.isArray(discovery.candidates) ||
        !Array.isArray(discovery.warnings) ||
        !Array.isArray(discovery.omissions)) {
      throw new Error("El descubrimiento de relaciones contiene un resultado inválido.");
    }
    discoveries.set(documentId, discovery as unknown as NarrativeActionRelationDiscoveryResult);
  }
  if (documents.some(document => !discoveries.has(document.documentId))) {
    throw new Error("El descubrimiento de relaciones omite documentos del plan.");
  }
  return discoveries;
}

function createActionRelationReviewHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const discoveries = readActionRelationCandidateDiscoveries(context, documents);
    const decisions = readActionRelationReviewDecisionsArtifact(context, documents);
    const decisionBudget = requireBudget(context, "decisions");
    const decisionCount = decisions.documents.reduce((total, entry) => total + entry.decisions.length, 0);
    if (decisionCount > decisionBudget) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["El total de decisiones explícitas supera el presupuesto de la etapa."],
        omissions: [
          decisionCount + " decisiones recibidas; presupuesto efectivo " + decisionBudget +
          ". No se publicó ningún resultado parcial de revisión."
        ]
      };
    }
    const reviewedDocuments = [];
    for (const snapshot of documents) {
      const discovery = discoveries.get(snapshot.documentId)!;
      if (discovery.status === "partial") {
        return {
          status: "partial",
          artifacts: [],
          warnings: discovery.warnings.map(item => snapshot.documentId + ": " + item),
          omissions: [
            ...discovery.omissions.map(item => snapshot.documentId + ": " + item),
            ...documents.filter(item => item.documentId !== snapshot.documentId).map(item =>
              item.documentId + ": no se revisó porque el descubrimiento de relaciones fue parcial."
            )
          ]
        };
      }
      const documentDecisions = decisions.documents.find(item =>
        item.documentId === snapshot.documentId
      )!;
      const review = reviewNarrativeActionRelationCandidates({
        snapshot, discovery, decisions: documentDecisions.decisions
      });
      reviewedDocuments.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        decisions: documentDecisions.decisions,
        review
      }));
    }
    const output: NarrativeActionRelationReviewResultsArtifactPayload = Object.freeze({
      contractVersion: NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION,
      reviewId: decisions.reviewId,
      reviewerId: decisions.reviewerId,
      reviewedAt: decisions.reviewedAt,
      documents: Object.freeze(reviewedDocuments)
    });
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.action-relation-reviews", output)],
      warnings: [],
      omissions: []
    };
  };
}


function readActionRelationReviewsArtifact(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): NarrativeActionRelationReviewResultsArtifactPayload {
  const artifact = context.inputArtifacts["narrative.action-relation-reviews"];
  if (!artifact || artifact.artifactId !== "narrative.action-relation-reviews" ||
      artifact.projectId !== context.projectId ||
      artifact.producedBy !== "action-relation-review") {
    throw new Error("La proyección de grafo requiere revisiones producidas por action-relation-review en la misma ejecución.");
  }
  for (const document of documents) {
    if (artifact.documentRevisions[document.documentId] !== document.revision) {
      throw new Error("La revisión de relaciones no coincide con la revisión del snapshot.");
    }
  }
  const payload = readRecord(artifact.payload, "narrative.action-relation-reviews payload");
  assertKeys(payload, ["contractVersion", "reviewId", "reviewerId", "reviewedAt", "documents"], [],
    "narrative.action-relation-reviews payload");
  if (payload.contractVersion !== NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION) {
    throw new Error("La versión del contrato de revisión de relaciones no está admitida.");
  }
  const reviewId = requireString(payload.reviewId, "reviewId", MAX_NARRATIVE_ACTION_RELATION_REVIEW_METADATA_UNITS);
  const reviewerId = requireString(payload.reviewerId, "reviewerId", MAX_NARRATIVE_ACTION_RELATION_REVIEW_METADATA_UNITS);
  const reviewedAt = requireString(payload.reviewedAt, "reviewedAt", 64);
  const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u;
  if (reviewId !== reviewId.trim() || reviewerId !== reviewerId.trim() ||
      !timestampPattern.test(reviewedAt) || !Number.isFinite(Date.parse(reviewedAt))) {
    throw new Error("Los metadatos del revisor no son válidos.");
  }
  const rawDocuments = readArray(
    payload.documents,
    "action relation review result documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== documents.length) {
    throw new Error("La revisión de relaciones no cubre exactamente los documentos del plan.");
  }
  const expected = new Map(documents.map(document => [document.documentId, document]));
  const byDocument = new Map<string, {
    readonly decisions: readonly NarrativeActionRelationReviewDecision[];
    readonly review: NarrativeActionRelationReviewDocumentResult;
  }>();
  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "action relation review result document");
    assertKeys(entry, ["documentId", "revision", "decisions", "review"], [],
      "action relation review result document");
    const documentId = requireString(entry.documentId, "action relation review documentId");
    const snapshot = expected.get(documentId);
    if (!snapshot || byDocument.has(documentId) ||
        !Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision ||
        artifact.documentRevisions[documentId] !== snapshot.revision) {
      throw new Error("La revisión contiene documentos desconocidos, duplicados o de otra revisión.");
    }
    const decisions = readArray(
      entry.decisions,
      "action relation review decisions for " + documentId,
      MAX_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS
    ).map(rawDecision => {
      const decision = readRecord(rawDecision, "action relation review decision");
      assertKeys(decision, ["candidateId", "outcome"], [], "action relation review decision");
      const candidateId = requireString(decision.candidateId, "decision candidateId", 16_384);
      if (candidateId !== candidateId.trim() ||
          (decision.outcome !== "accept" && decision.outcome !== "reject")) {
        throw new Error("La decisión de revisión contiene un ID o resultado inválido.");
      }
      return Object.freeze({
        candidateId,
        outcome: decision.outcome
      }) as NarrativeActionRelationReviewDecision;
    });
    const decisionIds = new Set(decisions.map(decision => decision.candidateId));
    if (decisionIds.size !== decisions.length) {
      throw new Error("La revisión de relaciones contiene decisiones duplicadas.");
    }
    const review = readRecord(entry.review, "action relation review result");
    if (review.documentId !== documentId || review.revision !== snapshot.revision) {
      throw new Error("El resultado de revisión no coincide con su documento y revisión.");
    }
    byDocument.set(documentId, Object.freeze({
      decisions: Object.freeze(decisions),
      review: review as unknown as NarrativeActionRelationReviewDocumentResult
    }));
  }
  if (documents.some(document => !byDocument.has(document.documentId))) {
    throw new Error("La revisión de relaciones omite documentos del plan.");
  }
  return Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION,
    reviewId,
    reviewerId,
    reviewedAt,
    documents: Object.freeze(documents.map(document => {
      const result = byDocument.get(document.documentId)!;
      return Object.freeze({
        documentId: document.documentId,
        revision: document.revision,
        decisions: result.decisions,
        review: result.review
      });
    }))
  });
}


function readObjectEventReviewsForGraph(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): {
  readonly contractVersion: "1.0.0";
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly documents: readonly {
    readonly documentId: string;
    readonly revision: number;
    readonly review: import("./narrative-object-event-mentions.js").NarrativeObjectEventReviewResult;
  }[];
} {
  const artifact = context.inputArtifacts["narrative.object-event-reviews"];
  if (!artifact || artifact.artifactId !== "narrative.object-event-reviews" ||
      artifact.projectId !== context.projectId || artifact.producedBy !== "object-event-review") {
    throw new Error("El grafo de eventos requiere revisiones producidas por object-event-review en la misma ejecución.");
  }
  const revisionKeys = Object.keys(artifact.documentRevisions);
  if (revisionKeys.length !== documents.length ||
      documents.some(document => artifact.documentRevisions[document.documentId] !== document.revision) ||
      revisionKeys.some(documentId => !documents.some(document => document.documentId === documentId))) {
    throw new Error("Las revisiones de eventos no cubren exactamente las revisiones documentales del plan.");
  }
  const payload = readRecord(artifact.payload, "narrative.object-event-reviews payload");
  assertKeys(payload, ["contractVersion", "reviewId", "reviewerId", "reviewedAt", "documents"], [],
    "narrative.object-event-reviews payload");
  if (payload.contractVersion !== "1.0.0") {
    throw new Error("La versión del contrato de revisiones de eventos no está admitida.");
  }
  const reviewId = requireString(payload.reviewId, "object event graph reviewId", 256);
  const reviewerId = requireString(payload.reviewerId, "object event graph reviewerId", 256);
  const reviewedAt = requireString(payload.reviewedAt, "object event graph reviewedAt", 64);
  const rawDocuments = readArray(
    payload.documents,
    "object event graph review documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== documents.length) {
    throw new Error("Las revisiones de eventos no cubren exactamente los documentos del plan.");
  }
  const byDocument = new Map<string, {
    readonly documentId: string;
    readonly revision: number;
    readonly review: import("./narrative-object-event-mentions.js").NarrativeObjectEventReviewResult;
  }>();
  for (const rawDocument of rawDocuments) {
    const entry = readRecord(rawDocument, "object event graph review document");
    assertKeys(entry, ["documentId", "revision", "decisions", "review"], [],
      "object event graph review document");
    const documentId = requireString(entry.documentId, "object event graph documentId");
    const snapshot = documents.find(document => document.documentId === documentId);
    if (!snapshot || byDocument.has(documentId) ||
        !Number.isSafeInteger(entry.revision) || entry.revision !== snapshot.revision) {
      throw new Error("La revisión de eventos contiene documentos desconocidos, duplicados o de otra revisión.");
    }
    byDocument.set(documentId, {
      documentId,
      revision: snapshot.revision,
      review: entry.review as import("./narrative-object-event-mentions.js").NarrativeObjectEventReviewResult
    });
  }
  if (documents.some(document => !byDocument.has(document.documentId))) {
    throw new Error("Las revisiones de eventos omiten documentos del plan.");
  }
  return Object.freeze({
    contractVersion: "1.0.0",
    reviewId,
    reviewerId,
    reviewedAt,
    documents: Object.freeze(documents.map(document => byDocument.get(document.documentId)!).map(item =>
      Object.freeze(item)
    ))
  });
}

function createObjectEventGraphProjectionHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const reviews = readObjectEventReviewsForGraph(context, documents);
    const eventBudget = requireBudget(context, "events");
    const acceptedCount = reviews.documents.reduce((total, item) => {
      const value = item.review.confirmedCount;
      if (!Number.isSafeInteger(value) || value < 0) {
        throw new TypeError("La revisión contiene confirmedCount inválido.");
      }
      return total + value;
    }, 0);
    if (acceptedCount > eventBudget || eventBudget > MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["Los eventos confirmados superan el presupuesto de proyección del grafo."],
        omissions: [
          acceptedCount + " eventos confirmados; presupuesto efectivo " + eventBudget +
          ". No se publicó una proyección parcial como completa."
        ]
      };
    }
    const projectedDocuments = [];
    for (const snapshot of documents) {
      const entry = reviews.documents.find(item => item.documentId === snapshot.documentId)!;
      const projection = projectReviewedNarrativeObjectEventsToGraph({
        snapshot,
        reviewId: reviews.reviewId,
        reviewerId: reviews.reviewerId,
        reviewedAt: reviews.reviewedAt,
        review: entry.review,
        maxEvents: eventBudget
      });
      projectedDocuments.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        projection
      }));
    }
    const output: NarrativeObjectEventGraphProjectionArtifactPayload = Object.freeze({
      contractVersion: NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
      reviewId: reviews.reviewId,
      reviewerId: reviews.reviewerId,
      reviewedAt: reviews.reviewedAt,
      documents: Object.freeze(projectedDocuments)
    });
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.object-event-graph-projections", output)],
      warnings: [],
      omissions: []
    };
  };
}

function readObjectEventGraphProjections(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): NarrativeObjectEventGraphProjectionArtifactPayload {
  const artifact = context.inputArtifacts["narrative.object-event-graph-projections"];
  if (!artifact || artifact.artifactId !== "narrative.object-event-graph-projections" ||
      artifact.projectId !== context.projectId || artifact.producedBy !== "object-event-graph-projection") {
    throw new Error("La agregación requiere proyecciones de eventos producidas en la misma ejecución.");
  }
  const revisionKeys = Object.keys(artifact.documentRevisions);
  if (revisionKeys.length !== documents.length ||
      documents.some(document => artifact.documentRevisions[document.documentId] !== document.revision) ||
      revisionKeys.some(documentId => !documents.some(document => document.documentId === documentId))) {
    throw new Error("Las proyecciones de eventos no cubren exactamente las revisiones del plan.");
  }
  const payload = readRecord(artifact.payload, "narrative.object-event-graph-projections payload");
  assertKeys(payload, ["contractVersion", "reviewId", "reviewerId", "reviewedAt", "documents"], [],
    "narrative.object-event-graph-projections payload");
  if (payload.contractVersion !== NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION) {
    throw new Error("La versión de proyecciones del grafo de eventos no está admitida.");
  }
  return payload as unknown as NarrativeObjectEventGraphProjectionArtifactPayload;
}

function createObjectEventGraphAggregationHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const documentBudget = requireBudget(context, "documents");
    const eventBudget = requireBudget(context, "events");
    const nodeBudget = requireBudget(context, "nodes");
    const edgeBudget = requireBudget(context, "edges");
    if (documents.length > documentBudget) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["Los documentos seleccionados superan el presupuesto del grafo de eventos."],
        omissions: [documents.length + " documentos; presupuesto " + documentBudget + "."]
      };
    }
    const projections = readObjectEventGraphProjections(context, documents);
    try {
      const graph = aggregateNarrativeObjectEventGraphProjections({
        projectId: context.projectId,
        documentIds: context.documentIds,
        documentRevisions: context.documentRevisions,
        snapshots: documents,
        projections,
        maxDocuments: documentBudget,
        maxEvents: eventBudget,
        maxNodes: nodeBudget,
        maxEdges: edgeBudget
      });
      return {
        status: "complete",
        artifacts: [makeArtifact(context, "narrative.object-event-graphs", graph)],
        warnings: [],
        omissions: graph.omissions
      };
    } catch (error) {
      if (!(error instanceof NarrativeObjectEventGraphBudgetError)) throw error;
      return {
        status: "partial",
        artifacts: [],
        warnings: ["El grafo de eventos superó el presupuesto de " + error.resource + "."],
        omissions: [
          error.actual + " elementos; presupuesto " + error.maximum +
          ". No se publicó un grafo parcial como completo."
        ]
      };
    }
  };
}

function createActionRelationGraphProjectionHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const reviews = readActionRelationReviewsArtifact(context, documents);
    const edgeBudget = requireBudget(context, "edges");
    const totalAccepted = reviews.documents.reduce((total, entry) => {
      const accepted = entry.review.acceptedCount;
      if (!Number.isSafeInteger(accepted) || accepted < 0) {
        throw new TypeError("La revisión contiene un acceptedCount inválido para el presupuesto del grafo.");
      }
      return total + accepted;
    }, 0);
    if (totalAccepted > edgeBudget) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["Las relaciones aceptadas superan el presupuesto de aristas para la proyección del grafo."],
        omissions: [
          totalAccepted + " relaciones aceptadas; presupuesto efectivo " + edgeBudget +
          ". No se publicó un grafo parcial como si estuviera completo."
        ]
      };
    }
    const projectedDocuments = [];
    for (const snapshot of documents) {
      const entry = reviews.documents.find(item => item.documentId === snapshot.documentId)!;
      const projection = projectReviewedNarrativeActionRelationsToGraph({
        snapshot,
        reviewId: reviews.reviewId,
        reviewerId: reviews.reviewerId,
        reviewedAt: reviews.reviewedAt,
        review: entry.review,
        maxEdges: edgeBudget
      });
      projectedDocuments.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        projection
      }));
    }
    const output: NarrativeActionRelationGraphProjectionArtifactPayload = Object.freeze({
      contractVersion: NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION,
      reviewId: reviews.reviewId,
      reviewerId: reviews.reviewerId,
      reviewedAt: reviews.reviewedAt,
      documents: Object.freeze(projectedDocuments)
    });
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.action-relation-graph-projections", output)],
      warnings: [],
      omissions: projectedDocuments.flatMap(item => item.projection.omissions)
    };
  };
}

function readActionRelationGraphProjectionsArtifact(
  context: NarrativeExecutionHandlerContext,
  documents: readonly DocumentSnapshot[]
): NarrativeActionRelationGraphProjectionArtifactPayload {
  const artifact = context.inputArtifacts["narrative.action-relation-graph-projections"];
  if (!artifact || artifact.artifactId !== "narrative.action-relation-graph-projections" ||
      artifact.projectId !== context.projectId ||
      artifact.producedBy !== "action-relation-graph-projection") {
    throw new Error("La agregación requiere proyecciones producidas por action-relation-graph-projection en la misma ejecución.");
  }
  const revisionKeys = Object.keys(artifact.documentRevisions);
  if (revisionKeys.length !== documents.length ||
      documents.some(document => artifact.documentRevisions[document.documentId] !== document.revision) ||
      revisionKeys.some(documentId => !documents.some(document => document.documentId === documentId))) {
    throw new Error("Las proyecciones de grafo no cubren exactamente las revisiones del plan.");
  }
  const payload = readRecord(
    artifact.payload,
    "narrative.action-relation-graph-projections payload"
  );
  assertKeys(payload, ["contractVersion", "reviewId", "reviewerId", "reviewedAt", "documents"], [],
    "narrative.action-relation-graph-projections payload");
  if (payload.contractVersion !== NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION) {
    throw new Error("La versión de proyecciones de grafo no está admitida.");
  }
  return payload as unknown as NarrativeActionRelationGraphProjectionArtifactPayload;
}

function createActionRelationGraphAggregationHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const documentBudget = requireBudget(context, "documents");
    const edgeBudget = requireBudget(context, "edges");
    const nodeBudget = requireBudget(context, "nodes");
    if (documents.length > documentBudget) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["Los documentos seleccionados superan el presupuesto de agregación del grafo."],
        omissions: [
          documents.length + " documentos; presupuesto efectivo " + documentBudget +
          ". No se publicó un grafo incompleto."
        ]
      };
    }
    const projections = readActionRelationGraphProjectionsArtifact(context, documents);
    try {
      const graph = aggregateNarrativeActionRelationGraphProjections({
        projectId: context.projectId,
        documentIds: context.documentIds,
        documentRevisions: context.documentRevisions,
        snapshots: documents,
        projections,
        maxEdges: edgeBudget,
        maxNodes: nodeBudget
      });
      return {
        status: "complete",
        artifacts: [makeArtifact(context, "narrative.action-relation-graphs", graph)],
        warnings: [],
        omissions: graph.omissions
      };
    } catch (error) {
      if (!(error instanceof NarrativeActionRelationGraphBudgetError)) throw error;
      return {
        status: "partial",
        artifacts: [],
        warnings: ["La agregación del grafo superó el presupuesto de " + error.resource + "."],
        omissions: [
          error.actual + " elementos de " + error.resource + "; presupuesto efectivo " +
          error.maximum + ". No se publicó un grafo incompleto."
        ]
      };
    }
  };
}

function readActionRelationGraphForHistory(
  context: NarrativeExecutionHandlerContext
): NarrativeActionRelationGraph {
  const artifact = context.inputArtifacts["narrative.action-relation-graphs"];
  if (!artifact || artifact.artifactId !== "narrative.action-relation-graphs" ||
      artifact.projectId !== context.projectId ||
      artifact.producedBy !== "action-relation-graph-aggregation") {
    throw new Error("El historial requiere un grafo producido por action-relation-graph-aggregation en la misma ejecución.");
  }
  const expectedKeys = Object.keys(context.documentRevisions);
  const actualKeys = Object.keys(artifact.documentRevisions);
  if (actualKeys.length !== expectedKeys.length ||
      expectedKeys.some(documentId => artifact.documentRevisions[documentId] !== context.documentRevisions[documentId]) ||
      actualKeys.some(documentId => !Object.prototype.hasOwnProperty.call(context.documentRevisions, documentId))) {
    throw new Error("El grafo recibido no cubre exactamente las revisiones documentales del plan.");
  }
  const payload = readRecord(artifact.payload, "narrative.action-relation-graphs payload");
  if (payload.contractVersion !== "1.0.0" || payload.projectId !== context.projectId) {
    throw new Error("El grafo recibido tiene proyecto o contrato incompatible.");
  }
  return payload as unknown as NarrativeActionRelationGraph;
}

function readCallerGraphHistoryState(
  context: NarrativeExecutionHandlerContext
): NarrativeActionRelationGraphHistoryState {
  const artifact = context.inputArtifacts["narrative.action-relation-graph-history-state"];
  if (!artifact || artifact.artifactId !== "narrative.action-relation-graph-history-state" ||
      artifact.projectId !== context.projectId || artifact.producedBy !== "caller" ||
      Object.keys(artifact.documentRevisions).length !== 0) {
    throw new Error("El historial previo debe ser un artefacto de proyecto suministrado explícitamente por el caller.");
  }
  const payload = readRecord(artifact.payload, "narrative.action-relation-graph-history-state payload");
  if (payload.contractVersion !== NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION ||
      payload.projectId !== context.projectId) {
    throw new Error("El estado de historial recibido usa otro proyecto o contrato.");
  }
  return payload as unknown as NarrativeActionRelationGraphHistoryState;
}

function createActionRelationGraphHistoryHandler(): NarrativeExecutionHandler {
  return context => {
    const history = readCallerGraphHistoryState(context);
    const graph = readActionRelationGraphForHistory(context);
    try {
      const appended = appendNarrativeActionRelationGraphHistory({
        history,
        graph,
        maxSnapshots: requireBudget(context, "snapshots"),
        maxTotalEdges: requireBudget(context, "edges"),
        maxTotalNodes: requireBudget(context, "nodes"),
        maxTotalDocuments: requireBudget(context, "documents")
      });
      return {
        status: "complete",
        artifacts: [
          makeArtifact(context, "narrative.action-relation-graph-history", appended.history, true)
        ],
        warnings: appended.appended
          ? []
          : ["La misma vista de grafo ya existe en el historial; no se añadió una secuencia duplicada."],
        omissions: []
      };
    } catch (error) {
      if (!(error instanceof NarrativeActionRelationGraphHistoryBudgetError)) throw error;
      return {
        status: "partial",
        artifacts: [],
        warnings: ["El historial del grafo superó el presupuesto acumulado de " + error.resource + "."],
        omissions: [
          error.actual + " elementos de " + error.resource + "; presupuesto efectivo " +
          error.maximum + ". No se publicó un estado de historial parcial."
        ]
      };
    }
  };
}

function createImplicitSubjectHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const subjects: Array<{
      documentId: string;
      findings: readonly EngineFinding<ImplicitGrammaticalSubjectCandidate>[];
    }> = [];
    const relations: Array<{
      documentId: string;
      findings: readonly EngineFinding<ImplicitClauseRelationCandidate>[];
    }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverImplicitSubjectCandidates({
        snapshot,
        maxCandidates: requireBudget(context, "candidates"),
        maxSentenceLength: requireBudget(context, "sentenceLengthUtf16")
      });
      subjects.push({ documentId: snapshot.documentId, findings: result.findings });
      relations.push({ documentId: snapshot.documentId, findings: result.clauseRelations });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [
        makeArtifact(context, "narrative.implicit-subject-candidates", findingsPayload(subjects)),
        makeArtifact(context, "narrative.implicit-subject-clause-relations", findingsPayload(relations))
      ],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

const BUILT_IN_HANDLERS: Readonly<Record<string, NarrativeExecutionHandler>> = Object.freeze({
  "canonical-document-adapter": createCanonicalDocumentHandler(),
  "canonical-book-adapter": createCanonicalBookHandler(),
  "canonical-epub-import-adapter": createCanonicalEpubImportHandler(),
  "entity-mentions": createEntityMentionsHandler(),
  "descriptive-mentions": createDescriptiveMentionsHandler(),
  "reviewed-descriptive-references": createReviewedDescriptiveReferencesHandler(),
  "pronoun-antecedents": createPronounAntecedentsHandler(),
  "relative-clause-candidates": createRelativeClauseHandler(),
  "shared-subject-candidates": createSharedSubjectHandler(),
  "verbal-ellipsis-candidates": createVerbalEllipsisHandler(),
  "implicit-subject-candidates": createImplicitSubjectHandler(),
  "assertion-recurrence": createAssertionRecurrenceHandler(),
  "object-event-mentions": createObjectEventMentionsHandler(),
  "object-event-review": createObjectEventReviewHandler(),
  "object-event-graph-projection": createObjectEventGraphProjectionHandler(),
  "object-event-graph-aggregation": createObjectEventGraphAggregationHandler(),
  "action-relation-candidates": createActionRelationCandidatesHandler(),
  "action-relation-review": createActionRelationReviewHandler(),
  "action-relation-graph-projection": createActionRelationGraphProjectionHandler(),
  "action-relation-graph-aggregation": createActionRelationGraphAggregationHandler(),
  "action-relation-graph-history": createActionRelationGraphHistoryHandler(),
  "source-surface-acquisition": createSourceSurfaceAcquisitionHandler()
});

for (const moduleId of BUILT_IN_MODULE_IDS) {
  if (!getNarrativeModuleById(moduleId) || typeof BUILT_IN_HANDLERS[moduleId] !== "function") {
    throw new Error("Falta un handler incorporado para el módulo registrado " + moduleId + ".");
  }
}

export function getBuiltInNarrativeHandlerModuleIds(): readonly string[] {
  return BUILT_IN_MODULE_IDS;
}

export function getBuiltInNarrativeHandlers(
  requestedModuleIds?: readonly string[]
): Readonly<Record<string, NarrativeExecutionHandler>> {
  const requested = requestedModuleIds === undefined
    ? BUILT_IN_MODULE_IDS
    : readArray(requestedModuleIds, "requestedModuleIds", 50).map((value, index) =>
        requireString(value, "requestedModuleIds[" + index + "]")
      );
  const seen = new Set<string>();
  const handlers: Record<string, NarrativeExecutionHandler> = Object.create(null) as Record<
    string,
    NarrativeExecutionHandler
  >;
  for (const moduleId of requested) {
    if (seen.has(moduleId)) throw new Error("requestedModuleIds contiene módulos duplicados.");
    seen.add(moduleId);
    if (!getNarrativeModuleById(moduleId)) throw new Error("Módulo no registrado: " + moduleId + ".");
    const handler = BUILT_IN_HANDLERS[moduleId];
    if (!handler) throw new Error("No existe handler incorporado para " + moduleId + ".");
    handlers[moduleId] = handler;
  }
  return Object.freeze(handlers);
}

export function getUnavailableBuiltInNarrativeHandlerModuleIds(): readonly string[] {
  return Object.freeze(
    getNarrativeModuleRegistry()
      .map(module => module.id)
      .filter(moduleId => typeof BUILT_IN_HANDLERS[moduleId] !== "function")
  );
}

