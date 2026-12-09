/**
 * COMPRENSIÓN-30 — validación estructural de grafos narrativos completos.
 *
 * Comprueba consistencia entre personajes, eventos, memoria, diálogos,
 * referencias, cronología, causalidad y afirmaciones de coherencia.
 * No extrae hechos del texto ni sustituye anotación humana: valida un grafo
 * explícito y exige evidencia textual para cada afirmación.
 */
export interface StoryEvidence {
  readonly segmentId: string;
  readonly start: number;
  readonly end: number;
  readonly quote: string;
}
export interface StorySegment {
  readonly id: string;
  readonly text: string;
  readonly sequenceIndex: number;
}
export interface StoryCharacter {
  readonly id: string;
  readonly canonicalName: string;
  readonly aliases: readonly string[];
}
export interface StoryEvent {
  readonly id: string;
  readonly segmentId: string;
  readonly description: string;
  readonly participantIds: readonly string[];
  readonly evidence: readonly StoryEvidence[];
  /** In-world chronology; independent of narration/flashback order. */
  readonly storyTimeOrder?: number;
}
export interface StoryReference {
  readonly id: string;
  readonly segmentId: string;
  readonly surface: string;
  readonly targetKind: "character" | "event";
  readonly targetId: string;
  readonly evidence: StoryEvidence;
}
export interface StoryDialogueTurn {
  readonly id: string;
  readonly segmentId: string;
  readonly speakerId: string | null;
  readonly quote: string;
  readonly evidence: StoryEvidence;
}
export interface StoryMemoryClaim {
  readonly id: string;
  readonly characterId: string;
  readonly rememberedEventId: string;
  readonly recallEventId: string;
  readonly evidence: StoryEvidence;
}
export interface StoryRelation {
  readonly id: string;
  readonly fromEventId: string;
  readonly toEventId: string;
  readonly evidence: StoryEvidence;
}
export interface StoryCoherenceClaim {
  readonly id: string;
  readonly segmentId: string;
  readonly relatedEventIds: readonly string[];
  readonly statement: string;
  readonly evidence: StoryEvidence;
}
export interface NarrativeStoryGraph {
  readonly workId: string;
  readonly storyId: string;
  readonly segments: readonly StorySegment[];
  readonly characters: readonly StoryCharacter[];
  readonly events: readonly StoryEvent[];
  readonly references: readonly StoryReference[];
  readonly dialogueTurns: readonly StoryDialogueTurn[];
  readonly memories: readonly StoryMemoryClaim[];
  readonly temporalBefore: readonly StoryRelation[];
  readonly causal: readonly StoryRelation[];
  readonly coherenceClaims: readonly StoryCoherenceClaim[];
}
export interface StoryGraphIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}
export interface StoryGraphValidationReport {
  readonly valid: boolean;
  readonly issues: readonly StoryGraphIssue[];
  readonly counts: Readonly<Record<"segments" | "characters" | "events" | "references" | "dialogueTurns" | "memories" | "temporalRelations" | "causalRelations" | "coherenceClaims", number>>;
}

const nonempty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value === value.trim();

function addUniqueIds<T extends { readonly id: string }>(
  items: readonly T[], path: string, issues: StoryGraphIssue[]
): Set<string> {
  const ids = new Set<string>();
  items.forEach((item, index) => {
    if (!item || !nonempty(item.id)) {
      issues.push({ code: "ID_INVALID", path: path + "[" + index + "].id", message: "Identificador vacío o no canónico." });
    } else if (ids.has(item.id)) {
      issues.push({ code: "ID_DUPLICATE", path: path + "[" + index + "].id", message: "Identificador duplicado." });
    } else ids.add(item.id);
  });
  return ids;
}

function evidenceValid(
  evidence: StoryEvidence, segments: ReadonlyMap<string, StorySegment>,
  path: string, issues: StoryGraphIssue[]
): boolean {
  const segment = evidence && segments.get(evidence.segmentId);
  const valid = !!segment && Number.isInteger(evidence.start) && Number.isInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start && evidence.end <= segment.text.length &&
    nonempty(evidence.quote) && segment.text.slice(evidence.start, evidence.end) === evidence.quote;
  if (!valid) issues.push({
    code: "EVIDENCE_INVALID", path,
    message: "La evidencia debe coincidir exactamente con los offsets UTF-16 del segmento citado."
  });
  return valid;
}

function evidenceBelongsTo(
  evidence: StoryEvidence, allowedSegmentIds: ReadonlySet<string>,
  path: string, issues: StoryGraphIssue[]
): void {
  if (!evidence || !allowedSegmentIds.has(evidence.segmentId)) {
    issues.push({ code: "EVIDENCE_CONTEXT_MISMATCH", path,
      message: "La evidencia debe pertenecer al segmento del elemento o a uno de los segmentos de sus extremos." });
  }
}

function hasCycle(nodes: Iterable<string>, edges: readonly StoryRelation[]): boolean {
  // Iterative Kahn traversal avoids call-stack overflow on long novels or
  // machine-generated graphs with tens of thousands of linked events.
  const indegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) {
    indegree.set(node, 0);
    adjacency.set(node, []);
  }
  for (const edge of edges) {
    const outgoing = adjacency.get(edge.fromEventId);
    if (!outgoing || !indegree.has(edge.toEventId)) continue;
    outgoing.push(edge.toEventId);
    indegree.set(edge.toEventId, indegree.get(edge.toEventId)! + 1);
  }
  const ready: string[] = [];
  for (const [node, degree] of indegree) if (degree === 0) ready.push(node);
  let cursor = 0;
  let visited = 0;
  while (cursor < ready.length) {
    const node = ready[cursor++]!;
    visited += 1;
    for (const next of adjacency.get(node) ?? []) {
      const degree = indegree.get(next)! - 1;
      indegree.set(next, degree);
      if (degree === 0) ready.push(next);
    }
  }
  return visited !== indegree.size;
}

/** Valida integridad referencial y coherencia temporal/causal del grafo completo. */
export function validateNarrativeStoryGraph(graph: NarrativeStoryGraph): StoryGraphValidationReport {
  const issues: StoryGraphIssue[] = [];
  const arrays = ["segments", "characters", "events", "references", "dialogueTurns", "memories",
    "temporalBefore", "causal", "coherenceClaims"] as const;
  for (const key of arrays) {
    if (!Array.isArray(graph?.[key])) {
      issues.push({ code: "COLLECTION_INVALID", path: key, message: "La colección narrativa debe ser un array." });
    }
  }
  if (!nonempty(graph?.workId) || !nonempty(graph?.storyId)) {
    issues.push({ code: "STORY_IDENTITY_INVALID", path: "identity", message: "La obra y la historia necesitan identificadores estables." });
  }
  const segments = Array.isArray(graph?.segments) ? graph.segments : [];
  const characters = Array.isArray(graph?.characters) ? graph.characters : [];
  const events = Array.isArray(graph?.events) ? graph.events : [];
  const references = Array.isArray(graph?.references) ? graph.references : [];
  const dialogue = Array.isArray(graph?.dialogueTurns) ? graph.dialogueTurns : [];
  const memories = Array.isArray(graph?.memories) ? graph.memories : [];
  const temporal = Array.isArray(graph?.temporalBefore) ? graph.temporalBefore : [];
  const causal = Array.isArray(graph?.causal) ? graph.causal : [];
  const coherence = Array.isArray(graph?.coherenceClaims) ? graph.coherenceClaims : [];

  const segmentIds = addUniqueIds(segments, "segments", issues);
  const characterIds = addUniqueIds(characters, "characters", issues);
  const eventIds = addUniqueIds(events, "events", issues);
  addUniqueIds(references, "references", issues);
  addUniqueIds(dialogue, "dialogueTurns", issues);
  addUniqueIds(memories, "memories", issues);
  addUniqueIds(temporal, "temporalBefore", issues);
  addUniqueIds(causal, "causal", issues);
  addUniqueIds(coherence, "coherenceClaims", issues);
  const segmentMap = new Map<string, StorySegment>(segments.filter(s => !!s && typeof s === "object" && segmentIds.has(s.id)).map(s => [s.id, s] as const));
  const characterMap = new Map<string, StoryCharacter>(characters.filter(c => !!c && typeof c === "object" && characterIds.has(c.id)).map(c => [c.id, c] as const));
  const eventMap = new Map<string, StoryEvent>(events.filter(e => !!e && typeof e === "object" && eventIds.has(e.id)).map(e => [e.id, e] as const));

  segments.forEach((s, i) => {
    if (!s || typeof s !== "object") return;
    if (!nonempty(s.text) || !Number.isSafeInteger(s.sequenceIndex) || s.sequenceIndex < 0) {
      issues.push({ code: "SEGMENT_INVALID", path: "segments[" + i + "]", message: "Texto o índice narrativo inválido." });
    }
  });
  characters.forEach((c, i) => {
    if (!c || typeof c !== "object") return;
    if (!nonempty(c.canonicalName) || !Array.isArray(c.aliases) ||
        c.aliases.some((alias: string) => !nonempty(alias))) {
      issues.push({ code: "CHARACTER_INVALID", path: "characters[" + i + "]", message: "Personaje o alias inválido." });
    }
  });
  events.forEach((event, i) => {
    if (!event || typeof event !== "object") return;
    const path = "events[" + i + "]";
    if (!segmentIds.has(event.segmentId) || !nonempty(event.description) ||
        !Array.isArray(event.participantIds) || event.participantIds.some((id: string) => !characterIds.has(id)) ||
        !Array.isArray(event.evidence) || event.evidence.length === 0 ||
        (event.storyTimeOrder !== undefined && !Number.isFinite(event.storyTimeOrder))) {
      issues.push({ code: "EVENT_INVALID", path, message: "Evento sin segmento, descripción, participantes, evidencia o tiempo válido." });
    }
    event.evidence?.forEach((span: StoryEvidence, j: number) => {
      evidenceValid(span, segmentMap, path + ".evidence[" + j + "]", issues);
      evidenceBelongsTo(span, new Set([event.segmentId]), path + ".evidence[" + j + "]", issues);
    });
  });
  references.forEach((reference, i) => {
    if (!reference || typeof reference !== "object") return;
    const targetExists = reference.targetKind === "character"
      ? characterIds.has(reference.targetId)
      : reference.targetKind === "event" && eventIds.has(reference.targetId);
    if (!segmentIds.has(reference.segmentId) || !nonempty(reference.surface) || !targetExists) {
      issues.push({ code: "REFERENCE_UNRESOLVED", path: "references[" + i + "]", message: "Referencia sin antecedente válido." });
    }
    evidenceValid(reference.evidence, segmentMap, "references[" + i + "].evidence", issues);
    evidenceBelongsTo(reference.evidence, new Set([reference.segmentId]), "references[" + i + "].evidence", issues);
  });
  dialogue.forEach((turn, i) => {
    if (!turn || typeof turn !== "object") return;
    if (!segmentIds.has(turn.segmentId) || !nonempty(turn.quote) ||
        (turn.speakerId !== null && !characterIds.has(turn.speakerId))) {
      issues.push({ code: "DIALOGUE_INVALID", path: "dialogueTurns[" + i + "]", message: "Diálogo sin segmento, cita o hablante válido." });
    }
    evidenceValid(turn.evidence, segmentMap, "dialogueTurns[" + i + "].evidence", issues);
    evidenceBelongsTo(turn.evidence, new Set([turn.segmentId]), "dialogueTurns[" + i + "].evidence", issues);
    if (turn.quote !== turn.evidence.quote) {
      issues.push({ code: "DIALOGUE_EVIDENCE_MISMATCH", path: "dialogueTurns[" + i + "]", message: "La cita del diálogo debe coincidir con su evidencia." });
    }
  });
  memories.forEach((memory, i) => {
    if (!memory || typeof memory !== "object") return;
    const remembered = eventMap.get(memory.rememberedEventId);
    const recall = eventMap.get(memory.recallEventId);
    if (!characterIds.has(memory.characterId) || !remembered || !recall ||
        !remembered.participantIds.includes(memory.characterId) ||
        !recall.participantIds.includes(memory.characterId)) {
      issues.push({ code: "MEMORY_LINK_INVALID", path: "memories[" + i + "]", message: "La memoria debe vincular al personaje con un evento recordado y otro de evocación." });
    } else if (remembered.storyTimeOrder !== undefined && recall.storyTimeOrder !== undefined &&
        remembered.storyTimeOrder >= recall.storyTimeOrder) {
      issues.push({ code: "MEMORY_TIME_CONTRADICTION", path: "memories[" + i + "]", message: "El hecho recordado debe preceder al momento de evocación en el tiempo de la historia." });
    }
    evidenceValid(memory.evidence, segmentMap, "memories[" + i + "].evidence", issues);
    if (recall) evidenceBelongsTo(memory.evidence, new Set([recall.segmentId]), "memories[" + i + "].evidence", issues);
  });
  const validateRelations = (relations: readonly StoryRelation[], path: string) => relations.forEach((relation, i) => {
    if (!relation || typeof relation !== "object") return;
    if (!eventIds.has(relation.fromEventId) || !eventIds.has(relation.toEventId) ||
        relation.fromEventId === relation.toEventId) {
      issues.push({ code: "RELATION_ENDPOINT_INVALID", path: path + "[" + i + "]", message: "Relación con extremos inexistentes o idénticos." });
    }
    evidenceValid(relation.evidence, segmentMap, path + "[" + i + "].evidence", issues);
    const fromSegment = eventMap.get(relation.fromEventId)?.segmentId;
    const toSegment = eventMap.get(relation.toEventId)?.segmentId;
    evidenceBelongsTo(relation.evidence, new Set([fromSegment, toSegment].filter((id): id is string => !!id)),
      path + "[" + i + "].evidence", issues);
  });
  validateRelations(temporal, "temporalBefore");
  validateRelations(causal, "causal");
  // When explicit in-world timestamps exist, graph edges must agree with them.
  // Narration order is deliberately NOT used here: flashbacks may reorder segments.
  const validateKnownChronology = (relations: readonly StoryRelation[], path: string, relationName: string) => {
    relations.forEach((relation, i) => {
      if (!relation || typeof relation !== "object") return;
      const from = eventMap.get(relation.fromEventId);
      const to = eventMap.get(relation.toEventId);
      if (from?.storyTimeOrder !== undefined && to?.storyTimeOrder !== undefined &&
          from.storyTimeOrder >= to.storyTimeOrder) {
        issues.push({ code: relationName + "_TIME_CONTRADICTION", path: path + "[" + i + "]",
          message: "La relación contradice el orden temporal explícito de los acontecimientos." });
      }
    });
  };
  validateKnownChronology(temporal, "temporalBefore", "TEMPORAL");
  validateKnownChronology(causal, "causal", "CAUSAL");
  const validTemporal = temporal.filter(relation => !!relation && typeof relation === "object" && typeof relation.fromEventId === "string" && typeof relation.toEventId === "string");
  const validCausal = causal.filter(relation => !!relation && typeof relation === "object" && typeof relation.fromEventId === "string" && typeof relation.toEventId === "string");
  if (hasCycle(eventIds, validTemporal)) {
    issues.push({ code: "TEMPORAL_CYCLE", path: "temporalBefore", message: "Las relaciones antes/después contienen un ciclo imposible." });
  }
  if (hasCycle(eventIds, validCausal)) {
    issues.push({ code: "CAUSAL_CYCLE", path: "causal", message: "Las relaciones causa-efecto contienen un ciclo." });
  }
  coherence.forEach((claim, i) => {
    if (!claim || typeof claim !== "object") return;
    if (!segmentIds.has(claim.segmentId) || !nonempty(claim.statement) ||
        !Array.isArray(claim.relatedEventIds) || claim.relatedEventIds.length === 0 ||
        claim.relatedEventIds.some((id: string) => !eventIds.has(id))) {
      issues.push({ code: "COHERENCE_LINK_INVALID", path: "coherenceClaims[" + i + "]", message: "La afirmación de coherencia debe enlazar eventos existentes." });
    }
    evidenceValid(claim.evidence, segmentMap, "coherenceClaims[" + i + "].evidence", issues);
    evidenceBelongsTo(claim.evidence, new Set([claim.segmentId]), "coherenceClaims[" + i + "].evidence", issues);
  });

  return Object.freeze({
    valid: issues.length === 0,
    issues: Object.freeze(issues),
    counts: Object.freeze({
      segments: segments.length, characters: characters.length, events: events.length,
      references: references.length, dialogueTurns: dialogue.length, memories: memories.length,
      temporalRelations: temporal.length, causalRelations: causal.length, coherenceClaims: coherence.length
    })
  });
}
