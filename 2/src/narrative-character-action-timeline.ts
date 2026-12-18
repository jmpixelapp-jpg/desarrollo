import {
  aggregateNarrativeActionRelationGraphProjections,
  type NarrativeActionRelationGraph,
  type NarrativeActionRelationGraphEdge
} from "./narrative-action-relation-graph.js";

export const NARRATIVE_CHARACTER_ACTION_TIMELINE_CONTRACT_VERSION = "0.1.0";
export const MAX_NARRATIVE_CHARACTER_ACTION_TIMELINE_ASSIGNMENTS = 5_000;

export interface NarrativeCharacterActionTimelineAssignment {
  readonly edgeId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
}

export interface NarrativeCharacterActionTimelineEntry {
  readonly edgeId: string;
  readonly characterReferenceId: string;
  readonly objectReferenceId: string;
  readonly actionPhrase: string;
  readonly eventKind: NarrativeActionRelationGraphEdge["eventKind"];
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly chronologyStatus: "ordered" | "ambiguous-order";
  readonly documentId: string;
  readonly revision: number;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly evidence: NarrativeActionRelationGraphEdge["evidence"];
  readonly limitations: readonly string[];
}

export interface NarrativeCharacterActionTimeline {
  readonly characterReferenceId: string;
  readonly timelineId: string;
  readonly entries: readonly NarrativeCharacterActionTimelineEntry[];
}

export interface NarrativeCharacterActionTimelinesResult {
  readonly contractVersion: typeof NARRATIVE_CHARACTER_ACTION_TIMELINE_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentCount: number;
  readonly acceptedActionCount: number;
  readonly characterCount: number;
  readonly ambiguousOrderCount: number;
  readonly timelines: readonly NarrativeCharacterActionTimeline[];
  readonly limitation: "reviewed-person-object-associations-only-explicit-global-chronology-no-relationship-or-causal-inference";
}

type GraphInput = Parameters<typeof aggregateNarrativeActionRelationGraphProjections>[0];

function boundedId(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
  return value;
}

function indexGraphReferences(graph: NarrativeActionRelationGraph) {
  const nodes = new Map(graph.nodes.map(node => [node.id, node]));
  const edgeActors = new Map<string, { characterReferenceId: string; objectReferenceId: string }>();
  for (const edge of graph.edges) {
    const person = nodes.get(edge.personReferenceNodeId);
    const object = nodes.get(edge.objectReferenceNodeId);
    if (!person || person.kind !== "person-reference" ||
        !object || object.kind !== "object-reference" ||
        person.projectId !== graph.projectId || object.projectId !== graph.projectId) {
      throw new Error("La arista aceptada no conserva referencias de personaje y objeto válidas.");
    }
    edgeActors.set(edge.id, {
      characterReferenceId: person.referenceId,
      objectReferenceId: object.referenceId
    });
  }
  return edgeActors;
}

/**
 * Builds cross-document character action histories from the validated,
 * human-reviewed action/object graph. Chronology is never inferred from file
 * names, revisions, or graph order: callers provide a global order per edge.
 */
export function buildNarrativeCharacterActionTimelines(input: {
  readonly graph: GraphInput;
  readonly assignments: readonly NarrativeCharacterActionTimelineAssignment[];
}): NarrativeCharacterActionTimelinesResult {
  if (!input || typeof input !== "object" || !input.graph) {
    throw new TypeError("graph y asignaciones de cronología son obligatorios.");
  }
  const graph = aggregateNarrativeActionRelationGraphProjections(input.graph);
  if (!Array.isArray(input.assignments) ||
      input.assignments.length > MAX_NARRATIVE_CHARACTER_ACTION_TIMELINE_ASSIGNMENTS) {
    throw new RangeError("assignments supera el límite de 5000 relaciones.");
  }
  if (input.assignments.length !== graph.edges.length) {
    throw new Error("Debe existir exactamente una asignación cronológica por cada relación aceptada.");
  }

  const edgeById = new Map(graph.edges.map(edge => [edge.id, edge]));
  const actorByEdge = indexGraphReferences(graph);
  const assignmentByEdge = new Map<string, NarrativeCharacterActionTimelineAssignment>();
  for (const assignment of input.assignments) {
    if (!assignment || typeof assignment !== "object") {
      throw new TypeError("La asignación cronológica no es válida.");
    }
    const edgeId = boundedId(assignment.edgeId, "edgeId");
    const timelineId = boundedId(assignment.timelineId, "timelineId");
    if (!edgeById.has(edgeId)) throw new Error("La asignación refiere una arista no aceptada o inexistente.");
    if (assignmentByEdge.has(edgeId)) throw new Error("Una arista no puede recibir dos asignaciones cronológicas.");
    if (!Number.isSafeInteger(assignment.chronologyOrder) || assignment.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    assignmentByEdge.set(edgeId, Object.freeze({ edgeId, timelineId, chronologyOrder: assignment.chronologyOrder }));
  }

  const grouped = new Map<string, NarrativeCharacterActionTimelineEntry[]>();
  for (const edge of graph.edges) {
    const assignment = assignmentByEdge.get(edge.id);
    const actor = actorByEdge.get(edge.id);
    if (!assignment || !actor) throw new Error("Falta la asignación o la referencia de personaje de una arista.");
    const key = JSON.stringify([actor.characterReferenceId, assignment.timelineId]);
    const group = grouped.get(key);
    const entry: NarrativeCharacterActionTimelineEntry = {
      edgeId: edge.id,
      characterReferenceId: actor.characterReferenceId,
      objectReferenceId: actor.objectReferenceId,
      actionPhrase: edge.actionPhrase,
      eventKind: edge.eventKind,
      timelineId: assignment.timelineId,
      chronologyOrder: assignment.chronologyOrder,
      chronologyStatus: "ordered",
      documentId: edge.documentId,
      revision: edge.revision,
      reviewId: edge.reviewId,
      reviewerId: edge.reviewerId,
      reviewedAt: edge.reviewedAt,
      evidence: edge.evidence,
      limitations: edge.limitations
    };
    if (group) group.push(entry);
    else grouped.set(key, [entry]);
  }

  const timelines: NarrativeCharacterActionTimeline[] = [];
  let ambiguousOrderCount = 0;
  for (const [key, entries] of grouped) {
    const [characterReferenceId, timelineId] = JSON.parse(key) as [string, string];
    const orderCounts = new Map<number, number>();
    for (const entry of entries) {
      orderCounts.set(entry.chronologyOrder, (orderCounts.get(entry.chronologyOrder) ?? 0) + 1);
    }
    const ordered = entries.map(entry => {
      const tied = (orderCounts.get(entry.chronologyOrder) ?? 0) > 1;
      if (tied) ambiguousOrderCount += 1;
      return Object.freeze({
        ...entry,
        chronologyStatus: tied ? "ambiguous-order" as const : "ordered" as const
      });
    }).sort((left, right) =>
      left.chronologyOrder - right.chronologyOrder ||
      left.documentId.localeCompare(right.documentId) ||
      left.edgeId.localeCompare(right.edgeId));
    timelines.push(Object.freeze({
      characterReferenceId,
      timelineId,
      entries: Object.freeze(ordered)
    }));
  }

  timelines.sort((left, right) =>
    left.characterReferenceId.localeCompare(right.characterReferenceId) ||
    left.timelineId.localeCompare(right.timelineId));

  return Object.freeze({
    contractVersion: NARRATIVE_CHARACTER_ACTION_TIMELINE_CONTRACT_VERSION,
    projectId: graph.projectId,
    documentCount: graph.documents.length,
    acceptedActionCount: graph.edges.length,
    characterCount: new Set(timelines.map(item => item.characterReferenceId)).size,
    ambiguousOrderCount,
    timelines: Object.freeze(timelines),
    limitation: "reviewed-person-object-associations-only-explicit-global-chronology-no-relationship-or-causal-inference"
  });
}

export interface NarrativeCharacterActionQuery {
  readonly characterReferenceId: string;
  readonly timelineId?: string;
  readonly objectReferenceId?: string;
  readonly eventKinds?: readonly NarrativeActionRelationGraphEdge["eventKind"][];
  readonly includeAmbiguousOrder?: boolean;
  readonly limit?: number;
}

export interface NarrativeCharacterActionQueryResult {
  readonly projectId: string;
  readonly matchedCount: number;
  readonly returnedCount: number;
  readonly omittedByLimit: number;
  readonly excludedAmbiguousOrderCount: number;
  readonly entries: readonly NarrativeCharacterActionTimelineEntry[];
  readonly limitation: "reviewed-explicit-action-object-associations-only-no-identity-resolution-no-causal-inference";
}

/**
 * Retrieves only reviewed action/object associations for one stable character
 * reference. Ambiguous chronology is excluded by default and counted separately.
 */
export function queryNarrativeCharacterActions(
  result: NarrativeCharacterActionTimelinesResult,
  query: NarrativeCharacterActionQuery
): NarrativeCharacterActionQueryResult {
  if (!result || typeof result !== "object" ||
      result.contractVersion !== NARRATIVE_CHARACTER_ACTION_TIMELINE_CONTRACT_VERSION ||
      !Array.isArray(result.timelines) ||
      result.timelines.length > MAX_NARRATIVE_CHARACTER_ACTION_TIMELINE_ASSIGNMENTS) {
    throw new TypeError("Se requiere un resultado válido de memoria de acciones.");
  }
  boundedId(result.projectId, "result.projectId");
  if (!query || typeof query !== "object") throw new TypeError("query es obligatorio.");
  const characterReferenceId = boundedId(query.characterReferenceId, "characterReferenceId");
  const timelineId = query.timelineId === undefined ? undefined : boundedId(query.timelineId, "timelineId");
  const objectReferenceId = query.objectReferenceId === undefined
    ? undefined
    : boundedId(query.objectReferenceId, "objectReferenceId");
  const limit = query.limit ?? 100;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_NARRATIVE_CHARACTER_ACTION_TIMELINE_ASSIGNMENTS) {
    throw new RangeError("limit debe estar entre 1 y 5000.");
  }
  if (query.includeAmbiguousOrder !== undefined && typeof query.includeAmbiguousOrder !== "boolean") {
    throw new TypeError("includeAmbiguousOrder debe ser booleano.");
  }
  const eventKinds = query.eventKinds ?? [];
  if (!Array.isArray(eventKinds) || eventKinds.length > 20 ||
      eventKinds.some(kind => typeof kind !== "string" ||
        !(["introduced", "used", "moved", "transferred", "lost", "found", "damaged", "repaired", "destroyed", "unknown"] as readonly string[]).includes(kind)) ||
      new Set(eventKinds).size !== eventKinds.length) {
    throw new TypeError("eventKinds contiene tipos duplicados o no admitidos.");
  }

  const matches: NarrativeCharacterActionTimelineEntry[] = [];
  let excludedAmbiguousOrderCount = 0;
  let inspectedEntries = 0;
  for (const timeline of result.timelines) {
    if (!timeline || typeof timeline !== "object") throw new TypeError("La memoria contiene una timeline inválida.");
    const currentCharacterId = boundedId(timeline.characterReferenceId, "timeline.characterReferenceId");
    const currentTimelineId = boundedId(timeline.timelineId, "timeline.timelineId");
    if (!Array.isArray(timeline.entries)) throw new TypeError("timeline.entries debe ser un array.");
    inspectedEntries += timeline.entries.length;
    if (inspectedEntries > MAX_NARRATIVE_CHARACTER_ACTION_TIMELINE_ASSIGNMENTS) {
      throw new RangeError("La consulta supera el límite de 5000 entradas.");
    }
    for (const entry of timeline.entries) {
      if (!entry || typeof entry !== "object" ||
          entry.characterReferenceId !== currentCharacterId ||
          entry.timelineId !== currentTimelineId ||
          !Number.isSafeInteger(entry.chronologyOrder) || entry.chronologyOrder < 0 ||
          (entry.chronologyStatus !== "ordered" && entry.chronologyStatus !== "ambiguous-order") ||
          !(["introduced", "used", "moved", "transferred", "lost", "found", "damaged", "repaired", "destroyed", "unknown"] as readonly string[]).includes(entry.eventKind)) {
        throw new TypeError("La memoria contiene una entrada de acción inconsistente.");
      }
      boundedId(entry.edgeId, "entry.edgeId");
      boundedId(entry.objectReferenceId, "entry.objectReferenceId");
      boundedId(entry.documentId, "entry.documentId");
      if (!Number.isSafeInteger(entry.revision) || entry.revision < 0) {
        throw new TypeError("La memoria contiene una revisión inválida.");
      }
      if (currentCharacterId !== characterReferenceId ||
          (timelineId !== undefined && currentTimelineId !== timelineId)) continue;
      if (objectReferenceId !== undefined && entry.objectReferenceId !== objectReferenceId) continue;
      if (eventKinds.length > 0 && !eventKinds.includes(entry.eventKind)) continue;
      if (entry.chronologyStatus === "ambiguous-order" && query.includeAmbiguousOrder !== true) {
        excludedAmbiguousOrderCount += 1;
        continue;
      }
      matches.push(entry);
    }
  }
  matches.sort((left, right) =>
    left.timelineId.localeCompare(right.timelineId) ||
    left.chronologyOrder - right.chronologyOrder ||
    left.documentId.localeCompare(right.documentId) ||
    left.edgeId.localeCompare(right.edgeId));
  const entries = Object.freeze(matches.slice(0, limit));
  return Object.freeze({
    projectId: result.projectId,
    matchedCount: matches.length,
    returnedCount: entries.length,
    omittedByLimit: Math.max(0, matches.length - entries.length),
    excludedAmbiguousOrderCount,
    entries,
    limitation: "reviewed-explicit-action-object-associations-only-no-identity-resolution-no-causal-inference"
  });
}
