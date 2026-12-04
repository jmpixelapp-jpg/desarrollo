import type { TextEvidence } from "./contracts.js";
import type { NarrativeEventCandidate, NarrativeSignalReport } from "./narrative-signal-analysis.js";

export const NARRATIVE_EVENT_ENTITY_LINKING_VERSION = "0.3.0" as const;
export const MAX_EVENT_ENTITY_MENTIONS = 10_000;

export interface NarrativeEventEntityMention {
  readonly entityId: string;
  readonly entityKind: string;
  readonly status: "supported" | "ambiguous";
  readonly annotationOrigin: "human-authored" | "synthetic-test";
  readonly evidence: TextEvidence;
}
export interface NarrativeEventEntityLink {
  readonly eventId: string;
  readonly eventEvidence: TextEvidence;
  readonly entityId: string;
  readonly entityKind: string;
  readonly mentionEvidence: TextEvidence;
  readonly annotationOrigin: "human-authored" | "synthetic-test";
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
  // Validate sentence records before sorting: malformed entries must fail closed
  // with a domain error rather than throwing while the comparator dereferences them.
  let orderedSentences: NarrativeSignalReport["sentences"][number][] = [];
  const sentenceIndexForMention = (start: number, end: number): number | undefined => {
    let low = 0, high = orderedSentences.length - 1, found: number | undefined;
    while (low <= high) {
      const middle = (low + high) >>> 1;
      const sentence = orderedSentences[middle]!;
      if (sentence.evidence.start <= start) { found = middle; low = middle + 1; }
      else high = middle - 1;
    }
    if (found === undefined) return undefined;
    const sentence = orderedSentences[found]!;
    return end <= sentence.evidence.end ? sentence.index : undefined;
  };
  const mentionsBySentence = new Map<number, NarrativeEventEntityMention[]>();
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
  orderedSentences = [...sentenceByIndex.values()].sort((a, b) =>
    a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end || a.index - b.index
  );
  for (let index = 1; index < orderedSentences.length; index += 1) {
    const previous = orderedSentences[index - 1]!;
    const current = orderedSentences[index]!;
    if (current.evidence.start < previous.evidence.end) {
      throw new RangeError("Las evidencias de oración se solapan en el mismo snapshot.");
    }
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
  for (const mention of entityMentions) {
    if (!mention || typeof mention.entityId !== "string" || !mention.entityId.trim() ||
        typeof mention.entityKind !== "string" || !mention.entityKind.trim() ||
        (mention.status !== "supported" && mention.status !== "ambiguous") ||
        (mention.annotationOrigin !== "human-authored" && mention.annotationOrigin !== "synthetic-test") ||
        !mention.evidence || !validEvidence(mention.evidence)) {
      throw new TypeError("Una mención de entidad está mal formada o contiene límites Unicode inválidos.");
    }
    requireCanonicalId(mention.entityId, "mention.entityId");
    requireCanonicalId(mention.entityKind, "mention.entityKind");
    const e = mention.evidence;
    const containingSentenceIndex = sentenceIndexForMention(e.start, e.end);
    if (containingSentenceIndex === undefined) {
      throw new RangeError("La mención no pertenece a una oración del snapshot analizado.");
    }
    const containingSentence = sentenceByIndex.get(containingSentenceIndex)!;
    const bucket = mentionsBySentence.get(containingSentenceIndex) ?? [];
    bucket.push(mention);
    mentionsBySentence.set(containingSentenceIndex, bucket);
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
  const mentionRecords: Array<{ key: string; mention: NarrativeEventEntityMention }> = [];
  const conflictingMentionKeys = new Set<string>();
  for (const mention of entityMentions) {
    const e = mention.evidence;
    const key = JSON.stringify([e.projectId, e.documentId, e.revision, e.start, e.end]);
    const exactKey = JSON.stringify([key, mention.entityId]);
    if (mentionKeys.has(exactKey)) {
      throw new RangeError("El informe repite una mención de entidad idéntica.");
    }
    mentionKeys.add(exactKey);
    mentionRecords.push({ key: exactKey, mention });
    const kinds = entityKinds.get(mention.entityId) ?? new Set<string>();
    kinds.add(mention.entityKind);
    entityKinds.set(mention.entityId, kinds);
    const ids = mentionClaims.get(key) ?? new Set<string>();
    ids.add(mention.entityId);
    mentionClaims.set(key, ids);
  }
  for (let i = 0; i < mentionRecords.length; i += 1) {
    const left = mentionRecords[i]!;
    const a = left.mention.evidence;
    for (let j = i + 1; j < mentionRecords.length; j += 1) {
      const right = mentionRecords[j]!;
      const b = right.mention.evidence;
      if (a.projectId === b.projectId && a.documentId === b.documentId &&
          a.revision === b.revision && a.start < b.end && b.start < a.end &&
          left.mention.entityId !== right.mention.entityId) {
        conflictingMentionKeys.add(left.key);
        conflictingMentionKeys.add(right.key);
      }
    }
  }
  const links: NarrativeEventEntityLink[] = [];
  const linkedEvents = new Set<string>();
  for (const event of events) {
    const sentenceIndex = event.sentenceIndex;
    const sentenceMentions = sentenceIndex === undefined ? [] : (mentionsBySentence.get(sentenceIndex) ?? []);
    for (const mention of sentenceMentions) {
      const e = mention.evidence;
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
