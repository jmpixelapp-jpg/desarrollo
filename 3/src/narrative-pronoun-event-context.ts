import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { NarrativeSignalReport } from "./narrative-signal-analysis.js";
import type { NarrativeEventEntityLinkReport } from "./narrative-event-entity-linking.js";

export const NARRATIVE_PRONOUN_EVENT_CONTEXT_VERSION = "0.2.0" as const;

export interface NarrativePronounEventContextItem {
  readonly findingId: string;
  readonly contextBasis: "same-sentence-cooccurrence";
  readonly eventIds: readonly string[];
  readonly candidateEntityIds: readonly string[];
  readonly coLocatedCandidateEntityIds: readonly string[];
  readonly coLocatedAmbiguousCandidateEntityIds: readonly string[];
  readonly status: "candidate" | "ambiguous" | "unmatched" | "unresolved";
  readonly resolutionStatus: "not-confirmed";
  readonly semanticRole: "not-assessed";
}
export interface NarrativePronounEventContextReport {
  readonly version: typeof NARRATIVE_PRONOUN_EVENT_CONTEXT_VERSION;
  readonly items: readonly NarrativePronounEventContextItem[];
  readonly eventContextCount: number;
  readonly unmatchedCount: number;
  readonly ambiguousCount: number;
  readonly unresolvedCount: number;
  readonly limitations: readonly string[];
}

function requireCanonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico sin espacios exteriores y de hasta 256 unidades.");
  }
}

function sameEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.projectId === b.projectId && a.documentId === b.documentId &&
    a.revision === b.revision && a.start === b.start && a.end === b.end &&
    a.excerpt === b.excerpt;
}
function validEvidence(e: unknown, snapshot: DocumentSnapshot): e is TextEvidence {
  if (!e || typeof e !== "object") return false;
  const v = e as Record<string, unknown>;
  if (v.projectId !== snapshot.projectId || v.documentId !== snapshot.documentId ||
      v.revision !== snapshot.revision || !Number.isSafeInteger(v.start) ||
      !Number.isSafeInteger(v.end) || (v.start as number) < 0 ||
      (v.end as number) <= (v.start as number) ||
      (v.end as number) > snapshot.text.length || typeof v.excerpt !== "string") return false;
  const start = v.start as number, end = v.end as number;
  const splitsPair = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 &&
    snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 &&
    snapshot.text.charCodeAt(offset) <= 0xdfff;
  return !splitsPair(start) && !splitsPair(end) &&
    snapshot.text.slice(start, end) === v.excerpt;
}

/**
 * Añade contexto de co-localización entre candidatos pronominales y menciones
 * enlazadas a acontecimientos. Nunca asigna antecedente ni rol semántico.
 */
export function connectNarrativePronounsToEvents(input: {
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly NarrativePronounReference[];
  readonly signalReport: NarrativeSignalReport;
  readonly entityLinkReport: NarrativeEventEntityLinkReport;
}): NarrativePronounEventContextReport {
  if (!input || typeof input !== "object" || !input.snapshot ||
      typeof input.snapshot.text !== "string" || !Array.isArray(input.references) ||
      input.references.length > 50_000 || !input.signalReport ||
      !Array.isArray(input.signalReport.eventCandidates) ||
      !input.entityLinkReport || !["0.2.0","0.3.0"].includes(input.entityLinkReport.version as string) || !Array.isArray(input.entityLinkReport.links)) {
    throw new TypeError("Se requiere snapshot y los informes narrativo y evento-entidad válidos.");
  }
  const { snapshot, signalReport, entityLinkReport } = input;
  requireCanonicalId(snapshot.projectId, "snapshot.projectId");
  requireCanonicalId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
    throw new TypeError("snapshot.revision debe ser un entero seguro no negativo.");
  }
  if (signalReport.language !== snapshot.language) {
    throw new RangeError("El idioma del informe narrativo no coincide con el idioma del snapshot.");
  }
  if (!Array.isArray(signalReport.sentences)) {
    throw new TypeError("El informe narrativo no contiene oraciones verificables.");
  }
  const sentenceByIndex = new Map<number, NarrativeSignalReport["sentences"][number]>();
  for (const sentence of signalReport.sentences) {
    if (!sentence || !Number.isSafeInteger(sentence.index) || sentence.index < 0 ||
        sentenceByIndex.has(sentence.index) || !validEvidence(sentence.evidence, snapshot)) {
      throw new RangeError("El informe contiene una oración duplicada o ajena al snapshot exacto.");
    }
    sentenceByIndex.set(sentence.index, sentence);
  }
  const eventById = new Map<string, typeof signalReport.eventCandidates[number]>();
  for (const event of signalReport.eventCandidates) {
    if (!event || typeof event.id !== "string" || !event.id.trim() ||
        eventById.has(event.id) || !Number.isSafeInteger(event.sentenceIndex) ||
        !validEvidence(event.evidence, snapshot)) {
      throw new RangeError("Acontecimiento mal formado, duplicado o ajeno al snapshot exacto.");
    }
    requireCanonicalId(event.id, "event.id");
    const sentence = sentenceByIndex.get(event.sentenceIndex);
    if (!sentence || !sameEvidence(sentence.evidence, event.evidence)) {
      throw new RangeError("La evidencia del acontecimiento no coincide con su oración fuente.");
    }
    eventById.set(event.id, event);
  }
  // Interval index: pronoun lookups visit only events whose source span can
  // contain the pronoun, instead of filtering every event for every reference.
  const indexedEvents = signalReport.eventCandidates
    .map((event, ordinal) => ({ event, ordinal }))
    .sort((a, b) => a.event.evidence.start - b.event.evidence.start ||
      b.event.evidence.end - a.event.evidence.end || a.ordinal - b.ordinal);
  let maximumEnd = -1;
  const eventIntervals = indexedEvents.map(item => {
    maximumEnd = Math.max(maximumEnd, item.event.evidence.end);
    return Object.freeze({ ...item, prefixMaximumEnd: maximumEnd });
  });
  const findContainingEvents = (start: number, end: number) => {
    let low = 0, high = eventIntervals.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (eventIntervals[middle]!.event.evidence.start <= start) low = middle + 1;
      else high = middle;
    }
    const found: typeof indexedEvents = [];
    for (let index = low - 1; index >= 0; index -= 1) {
      const item = eventIntervals[index]!;
      if (item.prefixMaximumEnd < end) break;
      if (item.event.evidence.end >= end) found.push({ event: item.event, ordinal: item.ordinal });
    }
    found.sort((a, b) => a.ordinal - b.ordinal);
    return found.map(item => item.event);
  };
  const linksByEvent = new Map<string, { entityIds: Set<string>; ambiguousEntityIds: Set<string> }>();
  const linkKeys = new Set<string>();
  for (const link of entityLinkReport.links) {
    if (!link || link.linkBasis !== "same-sentence-cooccurrence" || typeof link.eventId !== "string" || typeof link.entityId !== "string" ||
        !link.entityId.trim() || link.entityKind !== "character") {
      throw new TypeError("El enlace evento-entidad está mal formado; se requiere una entidad personaje.");
    }
    requireCanonicalId(link.eventId, "link.eventId");
    requireCanonicalId(link.entityId, "link.entityId");
    const linkKey = JSON.stringify([link.eventId, link.entityId,
      link.mentionEvidence?.projectId, link.mentionEvidence?.documentId,
      link.mentionEvidence?.revision, link.mentionEvidence?.start,
      link.mentionEvidence?.end]);
    if (linkKeys.has(linkKey)) {
      throw new RangeError("El informe repite un enlace evento-entidad idéntico.");
    }
    linkKeys.add(linkKey);
    const event = eventById.get(link.eventId);
    if (!event || !sameEvidence(link.eventEvidence, event.evidence) ||
        !validEvidence(link.mentionEvidence, snapshot) ||
        !["candidate", "ambiguous"].includes(link.status) ||
        link.semanticRole !== "not-assessed" ||
        link.relation !== "co-occurs-in-sentence" ||
        link.mentionEvidence.start < event.evidence.start ||
        link.mentionEvidence.end > event.evidence.end ||
        snapshot.text.slice(link.mentionEvidence.start, link.mentionEvidence.end) !== link.mentionEvidence.excerpt) {
      throw new RangeError("Un enlace evento-entidad no coincide con su acontecimiento o snapshot.");
    }
    const bucket = linksByEvent.get(link.eventId) ?? {
      entityIds: new Set<string>(), ambiguousEntityIds: new Set<string>()
    };
    bucket.entityIds.add(link.entityId);
    if (link.status === "ambiguous") bucket.ambiguousEntityIds.add(link.entityId);
    linksByEvent.set(link.eventId, bucket);
  }
  const findingIds = new Set<string>();
  let eventContextCount = 0, unmatchedCount = 0, ambiguousCount = 0, unresolvedCount = 0;
  const items = input.references.map((reference: NarrativePronounReference) => {
    if (!reference || typeof reference.findingId !== "string" || !reference.findingId.trim() ||
        findingIds.has(reference.findingId) || reference.resolutionStatus !== "not-confirmed" ||
        !Array.isArray(reference.candidates) ||
        !validEvidence(reference.pronounEvidence, snapshot) ||
        typeof reference.pronoun !== "string" || !reference.pronoun.trim() ||
        (reference.role !== "speaker" && reference.role !== "addressee") ||
        !["single-candidate", "ambiguous", "unresolved"].includes(reference.candidateStatus) ||
        reference.pronounEvidence.excerpt.normalize("NFC").toLowerCase() !== reference.pronoun.normalize("NFC").toLowerCase()) {
      throw new TypeError("Referencia pronominal duplicada o ajena al snapshot.");
    }
    requireCanonicalId(reference.findingId, "reference.findingId");
    findingIds.add(reference.findingId);
    const candidateEntityIds = reference.candidates.map((candidate: NarrativePronounReference["candidates"][number]) => {
      if (!candidate || typeof candidate.entityId !== "string" || !candidate.entityId.trim() ||
          candidate.entityKind !== "character" || !validEvidence(candidate.mentionEvidence, snapshot) ||
          candidate.mentionEvidence.end > reference.pronounEvidence.start ||
          typeof candidate.matchedForm !== "string" ||
          candidate.mentionEvidence.excerpt.normalize("NFC").toLowerCase() !== candidate.matchedForm.normalize("NFC").toLowerCase()) {
        throw new TypeError("Candidato pronominal de personaje mal formado o con evidencia ajena al snapshot.");
      }
      requireCanonicalId(candidate.entityId, "candidate.entityId");
      return candidate.entityId;
    });
    if (new Set(candidateEntityIds).size !== candidateEntityIds.length ||
        (reference.candidateStatus === "single-candidate" && candidateEntityIds.length !== 1) ||
        (reference.candidateStatus === "ambiguous" && candidateEntityIds.length < 2) ||
        (reference.candidateStatus === "unresolved" && candidateEntityIds.length !== 0)) {
      throw new RangeError("candidateStatus no coincide con la cardinalidad o unicidad de candidatos.");
    }
    if (reference.candidateStatus === "unresolved") {
      unresolvedCount += 1;
      return Object.freeze({ findingId: reference.findingId, contextBasis: "same-sentence-cooccurrence" as const, eventIds: Object.freeze([]),
        candidateEntityIds: Object.freeze([]), coLocatedCandidateEntityIds: Object.freeze([]),
        coLocatedAmbiguousCandidateEntityIds: Object.freeze([]), status: "unresolved" as const, resolutionStatus: "not-confirmed" as const,
        semanticRole: "not-assessed" as const });
    }
    const p = reference.pronounEvidence;
    const containing = findContainingEvents(p.start, p.end);
    if (containing.length === 0) {
      unmatchedCount += 1;
      return Object.freeze({ findingId: reference.findingId, contextBasis: "same-sentence-cooccurrence" as const, eventIds: Object.freeze([]),
        candidateEntityIds: Object.freeze(candidateEntityIds), coLocatedCandidateEntityIds: Object.freeze([]),
        coLocatedAmbiguousCandidateEntityIds: Object.freeze([]), status: "unmatched" as const, resolutionStatus: "not-confirmed" as const,
        semanticRole: "not-assessed" as const });
    }
    const linkedIds = new Set<string>();
    const ambiguousLinkedIds = new Set<string>();
    for (const event of containing) {
      const links = linksByEvent.get(event.id);
      if (!links) continue;
      for (const id of links.entityIds) linkedIds.add(id);
      for (const id of links.ambiguousEntityIds) ambiguousLinkedIds.add(id);
    }
    const coLocated = candidateEntityIds.filter((id: string) => linkedIds.has(id));
    const coLocatedAmbiguous = coLocated.filter((id: string) => ambiguousLinkedIds.has(id));
    const status = containing.length !== 1 || reference.candidateStatus === "ambiguous" ||
      containing.some(event => event.status === "ambiguous") ||
      coLocatedAmbiguous.length > 0 || coLocated.length === 0
      ? "ambiguous" as const : "candidate" as const;
    eventContextCount += 1;
    if (status === "ambiguous") ambiguousCount += 1;
    return Object.freeze({ findingId: reference.findingId,
      contextBasis: "same-sentence-cooccurrence" as const,
      eventIds: Object.freeze(containing.map(event => event.id)),
      candidateEntityIds: Object.freeze(candidateEntityIds),
      coLocatedCandidateEntityIds: Object.freeze(coLocated),
      coLocatedAmbiguousCandidateEntityIds: Object.freeze(coLocatedAmbiguous),
      status, resolutionStatus: "not-confirmed" as const,
      semanticRole: "not-assessed" as const });
  });
  return Object.freeze({ version: NARRATIVE_PRONOUN_EVENT_CONTEXT_VERSION, items: Object.freeze(items), eventContextCount, unmatchedCount,
    ambiguousCount, unresolvedCount,
    limitations: Object.freeze([
      "El contexto se deriva de enlaces con linkBasis same-sentence-cooccurrence y conserva esa base en cada elemento.",
      "La co-localización solo indica que el pronombre y una mención enlazada aparecen dentro de la evidencia de un mismo acontecimiento/oración.",
      "No demuestra correferencia, antecedente, identidad de personaje, agencia, paciente, experimentante ni ningún otro rol semántico.",
      "Los enlaces evento-entidad deben proceder de un informe validado y conservar semanticRole not-assessed.",
      "La ambigüedad de un enlace solo afecta a este contexto cuando corresponde a una de las identidades candidatas del pronombre; enlaces ambiguos de personajes ajenos se conservan en el informe de origen sin contaminar esta referencia.",
      "La presencia del pronombre en un acontecimiento no respalda por sí sola a ninguno de sus candidatos: debe existir una mención de la misma identidad enlazada en ese contexto.",
      "Los candidatos no coincidentes se conservan; no se sustituye el candidato por una entidad co-localizada.",
      "La referencia y ambos informes deben corresponder exactamente al mismo proyecto, documento, revisión y texto.",
      "No se infieren relaciones a través de oraciones, discurso indirecto, anáforas de larga distancia ni continuidad discursiva."
    ]) });
}
