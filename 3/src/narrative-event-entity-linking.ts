import type { TextEvidence } from "./contracts.js";
import type { NarrativeEventCandidate, NarrativeSignalReport } from "./narrative-signal-analysis.js";

export const NARRATIVE_EVENT_ENTITY_LINKING_VERSION = "0.1.0" as const;
export const MAX_EVENT_ENTITY_MENTIONS = 10_000;

export interface NarrativeEventEntityMention {
  readonly entityId: string;
  readonly entityKind: string;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeEventEntityLink {
  readonly eventId: string;
  readonly eventEvidence: TextEvidence;
  readonly entityId: string;
  readonly entityKind: string;
  readonly mentionEvidence: TextEvidence;
  readonly status: "candidate" | "ambiguous";
  readonly relation: "co-occurs-in-sentence";
  readonly semanticRole: "not-assessed";
}
export interface NarrativeEventEntityLinkReport {
  readonly links: readonly NarrativeEventEntityLink[];
  readonly linkedEventCount: number;
  readonly unlinkedEventCount: number;
  readonly ambiguousLinkCount: number;
  readonly limitations: readonly string[];
}
function validEvidence(e: TextEvidence, report: NarrativeSignalReport): boolean {
  return e.projectId.length > 0 && e.documentId.length > 0 &&
    Number.isSafeInteger(e.revision) && Number.isSafeInteger(e.start) &&
    Number.isSafeInteger(e.end) && e.start >= 0 && e.end > e.start &&
    e.end <= Number.MAX_SAFE_INTEGER && typeof e.excerpt === "string";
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
  for (const mention of entityMentions) {
    if (!mention || typeof mention.entityId !== "string" || !mention.entityId.trim() ||
        typeof mention.entityKind !== "string" || !mention.entityKind.trim() ||
        (mention.status !== "supported" && mention.status !== "ambiguous") ||
        !mention.evidence || !validEvidence(mention.evidence, report)) {
      throw new TypeError("Una mención de entidad está mal formada.");
    }
    const e = mention.evidence;
    if (e.projectId !== events[0]?.evidence.projectId && events.length > 0 ||
        e.documentId !== events[0]?.evidence.documentId && events.length > 0 ||
        e.revision !== events[0]?.evidence.revision && events.length > 0) {
      throw new RangeError("La mención pertenece a otro snapshot documental.");
    }
    if (e.projectId !== e.projectId || e.excerpt.length !== e.end - e.start) {
      throw new RangeError("La evidencia de mención no es consistente.");
    }
  }
  const links: NarrativeEventEntityLink[] = [];
  const linkedEvents = new Set<string>();
  for (const event of events) {
    for (const mention of entityMentions) {
      const e = mention.evidence;
      if (e.start >= event.evidence.start && e.end <= event.evidence.end) {
        linkedEvents.add(event.id);
        links.push(Object.freeze({
          eventId: event.id,
          eventEvidence: event.evidence,
          entityId: mention.entityId,
          entityKind: mention.entityKind,
          mentionEvidence: e,
          status: mention.status === "supported" && event.status === "candidate" ? "candidate" : "ambiguous",
          relation: "co-occurs-in-sentence",
          semanticRole: "not-assessed"
        }));
      }
    }
  }
  return Object.freeze({
    links: Object.freeze(links),
    linkedEventCount: linkedEvents.size,
    unlinkedEventCount: events.length - linkedEvents.size,
    ambiguousLinkCount: links.filter(link => link.status === "ambiguous").length,
    limitations: Object.freeze([
      "La coocurrencia en una oración no demuestra que una entidad sea agente, paciente, hablante, destinatario ni participante causal.",
      "Las menciones ambiguas se conservan como ambiguas y nunca se convierten en identidades confirmadas.",
      "Las entidades y sus evidencias deben proceder de una extracción externa validada; este módulo no vuelve a descubrirlas.",
      "El enlace depende de la segmentación de oraciones del informe narrativo; menciones que cruzan límites no se enlazan.",
      "La identidad, la correferencia y el rol semántico permanecen sin resolver."
    ])
  });
}
