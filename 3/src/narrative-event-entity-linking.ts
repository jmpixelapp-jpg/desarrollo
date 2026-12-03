import type { TextEvidence } from "./contracts.js";
import type { NarrativeEventCandidate, NarrativeSignalReport } from "./narrative-signal-analysis.js";

export const NARRATIVE_EVENT_ENTITY_LINKING_VERSION = "0.3.0" as const;
export const MAX_EVENT_ENTITY_MENTIONS = 10_000;

export interface NarrativeEventEntityMention {
  readonly entityId: string;
  readonly entityKind: string;
  readonly status: "supported" | "ambiguous";
  readonly annotationOrigin: "human-authored" | "synthetic-test" | "unspecified";
  readonly evidence: TextEvidence;
}
export interface NarrativeEventEntityLink {
  readonly eventId: string;
  readonly eventEvidence: TextEvidence;
  readonly entityId: string;
  readonly entityKind: string;
  readonly mentionEvidence: TextEvidence;
  readonly annotationOrigin: "human-authored" | "synthetic-test" | "unspecified";
  readonly status: "candidate" | "ambiguous";
  readonly relation: "co-occurs-in-sentence";
  readonly linkBasis: "same-sentence-cooccurrence";
  readonly semanticRole: "not-assessed";
}
export interface NarrativeEventEntityLinkReport {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly version: typeof NARRATIVE_EVENT_ENTITY_LINKING_VERSION;
  readonly links: readonly NarrativeEventEntityLink[];
  readonly linkedEventCount: number;
  readonly unlinkedEventCount: number;
  readonly ambiguousLinkCount: number;
  readonly identityKindConflictEntityIds: readonly string[];
  readonly overlappingIdentityConflictCount: number;
  readonly limitations: readonly string[];
}

function requireCanonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico sin espacios exteriores y de hasta 256 unidades.");
  }
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}
function validEvidence(e: TextEvidence): boolean {
  return typeof e.projectId === "string" && e.projectId.length > 0 &&
    e.projectId === e.projectId.trim() && e.projectId.length <= 256 &&
    typeof e.documentId === "string" && e.documentId.length > 0 &&
    e.documentId === e.documentId.trim() && e.documentId.length <= 256 &&
    Number.isSafeInteger(e.revision) && e.revision >= 0 &&
    Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) &&
    e.start >= 0 && e.end > e.start &&
    typeof e.excerpt === "string" && e.excerpt.length === e.end - e.start;
}
/**
 * Enlaza menciones ya identificadas con eventos candidatos por coocurrencia en la misma oración.
 * No descubre entidades ni deduce quién actúa, habla, recibe o experimenta el acontecimiento.
 */
export function linkNarrativeEventEntities(input: {
  readonly report: NarrativeSignalReport;
  readonly entityMentions: readonly NarrativeEventEntityMention[];
}): NarrativeEventEntityLinkReport {
  if (!input || typeof input !== "object" || !input.report ||
      !Array.isArray(input.entityMentions) || input.entityMentions.length > MAX_EVENT_ENTITY_MENTIONS) {
    throw new TypeError("Se requiere informe narrativo y una lista acotada de menciones.");
  }
  const { report, entityMentions } = input;
  const events = report.eventCandidates;
  if (!Array.isArray(events)) throw new TypeError("El informe no contiene candidatos de acontecimientos.");
  if (!Array.isArray(report.sentences)) {
    throw new TypeError("El informe no contiene segmentos de oración verificables.");
  }
  const sentenceByIndex = new Map<number, NarrativeSignalReport["sentences"][number]>();
  let reportSnapshot: Pick<TextEvidence, "projectId" | "documentId" | "revision"> | undefined;
  for (const sentence of report.sentences) {
    if (!sentence || !Number.isSafeInteger(sentence.index) || sentence.index < 0 ||
        !sentence.evidence || !validEvidence(sentence.evidence) ||
        sentenceByIndex.has(sentence.index)) {
      throw new TypeError("El informe contiene una oración mal formada o un índice duplicado.");
    }
    const currentSnapshot = sentence.evidence;
    if (reportSnapshot && (currentSnapshot.projectId !== reportSnapshot.projectId ||
        currentSnapshot.documentId !== reportSnapshot.documentId ||
        currentSnapshot.revision !== reportSnapshot.revision)) {
      throw new RangeError("El informe mezcla oraciones de snapshots documentales diferentes.");
    }
    reportSnapshot ??= { projectId: currentSnapshot.projectId,
      documentId: currentSnapshot.documentId, revision: currentSnapshot.revision };
    sentenceByIndex.set(sentence.index, sentence);
  }
  const eventIds = new Set<string>();
  for (const event of events) {
    if (!event || typeof event.id !== "string" || !event.id.trim() ||
        eventIds.has(event.id) || !Number.isSafeInteger(event.sentenceIndex) ||
        !event.evidence || !validEvidence(event.evidence)) {
      throw new TypeError("El informe contiene un acontecimiento mal formado o un identificador duplicado.");
    }
    requireCanonicalId(event.id, "event.id");
    eventIds.add(event.id);
    const sourceSentence = sentenceByIndex.get(event.sentenceIndex);
    if (!sourceSentence ||
        event.evidence.projectId !== sourceSentence.evidence.projectId ||
        event.evidence.documentId !== sourceSentence.evidence.documentId ||
        event.evidence.revision !== sourceSentence.evidence.revision ||
        event.evidence.start !== sourceSentence.evidence.start ||
        event.evidence.end !== sourceSentence.evidence.end ||
        event.evidence.excerpt !== sourceSentence.evidence.excerpt) {
      throw new RangeError("La evidencia del acontecimiento no coincide con su oración de origen.");
    }
  }
  const mentionSentenceIndexes = new Map<NarrativeEventEntityMention, number>();
  for (const mention of entityMentions) {
    if (!mention || typeof mention.entityId !== "string" || !mention.entityId.trim() ||
        typeof mention.entityKind !== "string" || !mention.entityKind.trim() ||
        (mention.status !== "supported" && mention.status !== "ambiguous") ||
        (mention.annotationOrigin !== "human-authored" && mention.annotationOrigin !== "synthetic-test" && mention.annotationOrigin !== "unspecified") ||
        !mention.evidence || !validEvidence(mention.evidence)) {
      throw new TypeError("Una mención de entidad está mal formada o contiene límites Unicode inválidos.");
    }
    requireCanonicalId(mention.entityId, "mention.entityId");
    requireCanonicalId(mention.entityKind, "mention.entityKind");
    const e = mention.evidence;
    const containingSentence = report.sentences.find(sentence =>
      e.start >= sentence.evidence.start && e.end <= sentence.evidence.end
    );
    if (!containingSentence) {
      throw new RangeError("La mención no pertenece a una oración del snapshot analizado.");
    }
    mentionSentenceIndexes.set(mention, containingSentence.index);
    const sentenceEvidence = containingSentence.evidence;
    if (e.projectId !== sentenceEvidence.projectId ||
        e.documentId !== sentenceEvidence.documentId ||
        e.revision !== sentenceEvidence.revision) {
      throw new RangeError("La mención pertenece a otro snapshot documental.");
    }
    const localStart = e.start - sentenceEvidence.start;
    const localEnd = e.end - sentenceEvidence.start;
    if (splitsSurrogatePair(sentenceEvidence.excerpt, localStart) ||
        splitsSurrogatePair(sentenceEvidence.excerpt, localEnd)) {
      throw new RangeError("Los límites Unicode de la mención dividen un par sustituto.");
    }
    if (sentenceEvidence.excerpt.slice(localStart, localEnd) !== e.excerpt) {
      throw new RangeError("El fragmento de mención no coincide con la oración de evidencia.");
    }
  }
  const mentionClaims = new Map<string, Set<string>>();
  const mentionKeys = new Set<string>();
  const entityKinds = new Map<string, Set<string>>();
  const mentionRecords: Array<{ key: string; mention: NarrativeEventEntityMention; sentenceIndex: number }> = [];
  const conflictingMentionKeys = new Set<string>();
  for (const mention of entityMentions) {
    const e = mention.evidence;
    const key = JSON.stringify([e.projectId, e.documentId, e.revision, e.start, e.end]);
    const exactKey = JSON.stringify([key, mention.entityId]);
    if (mentionKeys.has(exactKey)) {
      throw new RangeError("El informe repite una mención de entidad idéntica.");
    }
    mentionKeys.add(exactKey);
    const sentenceIndex = mentionSentenceIndexes.get(mention);
    if (sentenceIndex === undefined) throw new RangeError("La mención no tiene una oración de origen indexada.");
    mentionRecords.push({ key: exactKey, mention, sentenceIndex });
    const kinds = entityKinds.get(mention.entityId) ?? new Set<string>();
    kinds.add(mention.entityKind);
    entityKinds.set(mention.entityId, kinds);
    const ids = mentionClaims.get(key) ?? new Set<string>();
    ids.add(mention.entityId);
    mentionClaims.set(key, ids);
  }
  // Barrido de intervalos: solo se comparan menciones activas. Cuando aparece
  // un solapamiento entre identidades distintas, se marcan y retiran del conjunto
  // activo todas las menciones implicadas; cada registro se retira como máximo una vez.
  // Así evitamos comparar todos los pares (O(n²)) en documentos densos.
  const byStart = [...mentionRecords].sort((a, b) =>
    a.mention.evidence.start - b.mention.evidence.start ||
    a.mention.evidence.end - b.mention.evidence.end ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
  );
  const byEnd = [...mentionRecords].sort((a, b) =>
    a.mention.evidence.end - b.mention.evidence.end ||
    a.mention.evidence.start - b.mention.evidence.start ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
  );
  type MentionRecord = (typeof mentionRecords)[number];
  const activeByEntity = new Map<string, Set<MentionRecord>>();
  // Only not-yet-conflicted active records are stored here. Each is marked at
  // most once, keeping the sweep bounded even when many intervals overlap.
  const unmarkedActiveByEntity = new Map<string, Set<MentionRecord>>();
  let expiredIndex = 0;
  for (const current of byStart) {
    const currentStart = current.mention.evidence.start;
    while (expiredIndex < byEnd.length &&
        byEnd[expiredIndex]!.mention.evidence.end <= currentStart) {
      const expired = byEnd[expiredIndex++]!;
      const bucket = activeByEntity.get(expired.mention.entityId);
      bucket?.delete(expired);
      if (bucket?.size === 0) activeByEntity.delete(expired.mention.entityId);
      const unmarkedBucket = unmarkedActiveByEntity.get(expired.mention.entityId);
      unmarkedBucket?.delete(expired);
      if (unmarkedBucket?.size === 0) unmarkedActiveByEntity.delete(expired.mention.entityId);
    }

    const hasDifferentActiveEntity =
      activeByEntity.size > (activeByEntity.has(current.mention.entityId) ? 1 : 0);
    if (hasDifferentActiveEntity) {
      conflictingMentionKeys.add(current.key);
      // All active intervals contain currentStart, so every active identity
      // overlaps at least one different identity. Keep them active for chained
      // overlaps, but mark each still-unmarked record only once.
      for (const [entityId, bucket] of unmarkedActiveByEntity) {
        for (const conflicting of bucket) conflictingMentionKeys.add(conflicting.key);
        unmarkedActiveByEntity.delete(entityId);
      }
    }

    const activeBucket = activeByEntity.get(current.mention.entityId) ?? new Set<MentionRecord>();
    activeBucket.add(current);
    activeByEntity.set(current.mention.entityId, activeBucket);
    if (!hasDifferentActiveEntity) {
      const unmarkedBucket = unmarkedActiveByEntity.get(current.mention.entityId) ?? new Set<MentionRecord>();
      unmarkedBucket.add(current);
      unmarkedActiveByEntity.set(current.mention.entityId, unmarkedBucket);
    }
  }
  const mentionsBySentence = new Map<number, typeof mentionRecords>();
  for (const record of mentionRecords) {
    const group = mentionsBySentence.get(record.sentenceIndex) ?? [];
    group.push(record);
    mentionsBySentence.set(record.sentenceIndex, group);
  }
  const links: NarrativeEventEntityLink[] = [];
  const linkedEvents = new Set<string>();
  for (const event of events) {
    for (const record of mentionsBySentence.get(event.sentenceIndex) ?? []) {
      const mention = record.mention;
      const e = mention.evidence;
      if (e.start >= event.evidence.start && e.end <= event.evidence.end) {
        const localStart = e.start - event.evidence.start;
        const localEnd = e.end - event.evidence.start;
        if (event.evidence.excerpt.slice(localStart, localEnd) !== e.excerpt) {
          throw new RangeError("El fragmento de mención no coincide con la evidencia de la oración.");
        }
        if (e.projectId !== event.evidence.projectId || e.documentId !== event.evidence.documentId ||
            e.revision !== event.evidence.revision) {
          throw new RangeError("La mención pertenece a otro snapshot documental.");
        }
        linkedEvents.add(event.id);
        links.push(Object.freeze({
          eventId: event.id,
          eventEvidence: event.evidence,
          entityId: mention.entityId,
          entityKind: mention.entityKind,
          mentionEvidence: e,
          annotationOrigin: mention.annotationOrigin,
          status: mention.status === "supported" && event.status === "candidate" &&
            (mentionClaims.get(JSON.stringify([e.projectId, e.documentId, e.revision, e.start, e.end]))?.size ?? 0) === 1 &&
            !conflictingMentionKeys.has(JSON.stringify([JSON.stringify([e.projectId, e.documentId, e.revision, e.start, e.end]), mention.entityId])) &&
            (entityKinds.get(mention.entityId)?.size ?? 0) === 1
            ? "candidate" : "ambiguous",
          relation: "co-occurs-in-sentence",
          linkBasis: "same-sentence-cooccurrence",
          semanticRole: "not-assessed"
        }));
      }
    }
  }
  if (!reportSnapshot) throw new TypeError("El informe narrativo no contiene identidad de snapshot verificable.");
  return Object.freeze({
    projectId: reportSnapshot.projectId, documentId: reportSnapshot.documentId, revision: reportSnapshot.revision,
    version: NARRATIVE_EVENT_ENTITY_LINKING_VERSION,
    links: Object.freeze(links),
    linkedEventCount: linkedEvents.size,
    unlinkedEventCount: events.length - linkedEvents.size,
    ambiguousLinkCount: links.filter(link => link.status === "ambiguous").length,
    identityKindConflictEntityIds: Object.freeze([...entityKinds.entries()]
      .filter(([, kinds]) => kinds.size > 1)
      .map(([entityId]) => entityId)
      .sort()),
    overlappingIdentityConflictCount: conflictingMentionKeys.size,
    limitations: Object.freeze([
      "linkBasis identifica la única base del enlace: coocurrencia en la misma oración; no equivale a relación causal, correferencia ni participación semántica.",
      "La coocurrencia en una oración no demuestra que una entidad sea agente, paciente, hablante, destinatario ni participante causal.",
      "Cada mención debe quedar contenida en una oración del mismo snapshot y reconstruir su fragmento literal antes de intentar el enlace.",
      "Las menciones ambiguas o las identidades distintas que reclaman el mismo rango textual se conservan como enlaces ambiguos.",
      "Las menciones ambiguas se conservan como ambiguas y nunca se convierten en identidades confirmadas.",
      "Si un mismo entityId aparece con más de un entityKind, se registra el ID en identityKindConflictEntityIds y todos sus enlaces quedan ambiguos; el módulo no decide cuál clase es correcta.",
      "Cuando dos entityId distintos reclaman rangos textuales que se solapan en el mismo snapshot, los enlaces de ambas menciones quedan ambiguos; el módulo no decide si se trata de entidades anidadas o de atribuciones incompatibles.",
      "Las entidades y sus evidencias deben proceder de una extracción externa validada; este módulo no vuelve a descubrirlas.",
      "El enlace depende de la segmentación de oraciones del informe narrativo; menciones que cruzan límites no se enlazan.",
      "La identidad, la correferencia y el rol semántico permanecen sin resolver."
    ])
  });
}
