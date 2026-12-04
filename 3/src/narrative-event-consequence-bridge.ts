import type { NarrativeEventContextGraphReport, NarrativeEventContextParticipant } from "./narrative-event-context-graph.js";
import type { NarrativeCausalityAuditInput, CausalRelationKind } from "./narrative-causality-audit.js";
import type { CharacterConsequencePropagationAuditInput, CharacterConsequenceImpactInput } from "./character-consequence-propagation-audit.js";
import { auditNarrativeCausality } from "./narrative-causality-audit.js";
import { auditCharacterConsequencePropagation } from "./character-consequence-propagation-audit.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_EVENT_CONSEQUENCE_BRIDGE_VERSION = "0.2.0" as const;
export interface NarrativeEventCausalEdge {
  readonly linkId: string;
  readonly causeEventId: string;
  readonly effectEventId: string;
  readonly relation: CausalRelationKind;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeEventCharacterImpact {
  readonly impactId: string;
  readonly consequenceId: string;
  readonly sourceCharacterId: string;
  readonly targetCharacterId: string;
  readonly impactKind: CharacterConsequenceImpactInput["impactKind"];
  readonly relation: CharacterConsequenceImpactInput["relation"];
  readonly parentImpactIds: readonly string[];
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeEventConsequenceNode {
  readonly eventId: string;
  readonly evidence: TextEvidence;
  readonly participants: readonly NarrativeEventContextParticipant[];
  readonly causalEdgesAsCause: readonly NarrativeEventCausalEdge[];
  readonly causalEdgesAsEffect: readonly NarrativeEventCausalEdge[];
  readonly characterImpacts: readonly NarrativeEventCharacterImpact[];
  readonly impactChainIds: readonly string[];
  readonly reviewStatus: "requires-human-review";
}
export interface NarrativeEventConsequenceBridgeReport {
  readonly version: typeof NARRATIVE_EVENT_CONSEQUENCE_BRIDGE_VERSION;
  readonly projectId: string;
  readonly eventGraphVersion: NarrativeEventContextGraphReport["version"];
  readonly events: readonly NarrativeEventConsequenceNode[];
  readonly supportedCausalEdgeCount: number;
  readonly correlationEdgeCount: number;
  readonly ambiguousCausalEdgeCount: number;
  readonly characterImpactCount: number;
  readonly ambiguousCharacterImpactCount: number;
  readonly propagationChainCount: number;
  readonly causalityAudit: ReturnType<typeof auditNarrativeCausality>;
  readonly consequenceAudit: ReturnType<typeof auditCharacterConsequencePropagation>;
  readonly limitations: readonly string[];
}
function exactEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.projectId === b.projectId && a.documentId === b.documentId && a.revision === b.revision &&
    a.start === b.start && a.end === b.end && a.excerpt === b.excerpt;
}
function validateGraphEvidence(e: TextEvidence, snapshot: NarrativeCausalityAuditInput["snapshot"]): void {
  if (e.projectId !== snapshot.projectId || e.documentId !== snapshot.documentId || e.revision !== snapshot.revision ||
      !Number.isSafeInteger(e.start) || !Number.isSafeInteger(e.end) || e.start < 0 || e.end <= e.start ||
      e.end > snapshot.text.length || snapshot.text.slice(e.start, e.end) !== e.excerpt) {
    throw new RangeError("La evidencia del grafo no coincide con el snapshot de auditoría.");
  }
}
/**
 * Cruza el grafo de eventos con causalidad e impactos previamente anotados y auditados.
 * La integración no deduce causalidad desde tiempo, coaparición ni orden de lectura.
 */
export function bridgeNarrativeEventsAndConsequences(input: {
  readonly eventGraph: NarrativeEventContextGraphReport;
  readonly causality: NarrativeCausalityAuditInput;
  readonly consequences: CharacterConsequencePropagationAuditInput;
}): NarrativeEventConsequenceBridgeReport {
  if (!input || typeof input !== "object" || !input.eventGraph || input.eventGraph.version !== "0.2.0" || !Array.isArray(input.eventGraph.events) || !input.causality || !input.consequences) {
    throw new TypeError("Se requieren grafo, auditoría causal y auditoría de impactos.");
  }
  const projectId = input.eventGraph.projectId;
  if (!projectId || input.causality.snapshot.projectId !== projectId || input.consequences.snapshot.projectId !== projectId) {
    throw new RangeError("Todos los informes deben pertenecer al mismo proyecto.");
  }
  if (input.causality.snapshot.documentId !== input.consequences.snapshot.documentId ||
      input.causality.snapshot.revision !== input.consequences.snapshot.revision ||
      input.causality.snapshot.text !== input.consequences.snapshot.text) {
    throw new RangeError("Las auditorías causal y de consecuencias deben usar el mismo snapshot exacto.");
  }
  const causalAudit = auditNarrativeCausality(input.causality);
  const consequenceAudit = auditCharacterConsequencePropagation(input.consequences);
  const graphEvents = new Map(input.eventGraph.events.map(event => [event.eventId, event]));
  if (graphEvents.size !== input.eventGraph.events.length) throw new RangeError("El grafo repite eventId.");
  const causalEvents = new Map(input.causality.events.map(event => [event.eventId, event]));
  if (causalEvents.size !== input.causality.events.length) throw new RangeError("La entrada causal repite eventId.");
  for (const event of input.causality.events) {
    validateGraphEvidence(event.evidence, input.causality.snapshot);
    const graphEvent = graphEvents.get(event.eventId);
    if (!graphEvent || !exactEvidence(graphEvent.evidence, event.evidence)) {
      throw new RangeError("Cada evento causal debe enlazar con el mismo eventId y evidencia exacta del grafo.");
    }
  }
  const causalLinkIds = new Set<string>();
  const causalEdges: NarrativeEventCausalEdge[] = input.causality.links.map(link => {
    if (causalLinkIds.has(link.linkId)) throw new RangeError("La entrada causal repite linkId.");
    causalLinkIds.add(link.linkId);
    const cause = causalEvents.get(link.causeEventId);
    const effect = causalEvents.get(link.effectEventId);
    if (!cause || !effect || !graphEvents.has(link.causeEventId) || !graphEvents.has(link.effectEventId)) {
      throw new RangeError("Los extremos del vínculo causal deben existir en las entradas auditadas y el grafo.");
    }
    validateGraphEvidence(link.evidence, input.causality.snapshot);
    return Object.freeze({ linkId: link.linkId, causeEventId: link.causeEventId, effectEventId: link.effectEventId,
      relation: link.relation, status: link.status, evidence: Object.freeze({ ...link.evidence }) });
  });
  const impactsByEvent = new Map<string, NarrativeEventCharacterImpact[]>();
  const impactIds = new Set<string>();
  for (const impact of input.consequences.impacts) {
    if (impactIds.has(impact.impactId)) throw new RangeError("La entrada de consecuencias repite impactId.");
    impactIds.add(impact.impactId);
    const sourceEvent = causalEvents.get(impact.sourceEventId);
    const graphEvent = graphEvents.get(impact.sourceEventId);
    if (!sourceEvent || !graphEvent || !exactEvidence(sourceEvent.evidence, graphEvent.evidence)) {
      throw new RangeError("Cada impacto debe apuntar a un acontecimiento del mismo snapshot presente en el grafo.");
    }
    validateGraphEvidence(impact.evidence, input.consequences.snapshot);
    const list = impactsByEvent.get(impact.sourceEventId) ?? [];
    list.push(Object.freeze({ impactId: impact.impactId, consequenceId: impact.consequenceId,
      sourceCharacterId: impact.sourceCharacterId, targetCharacterId: impact.targetCharacterId,
      impactKind: impact.impactKind, relation: impact.relation, parentImpactIds: Object.freeze([...impact.parentImpactIds]),
      chronologyOrder: impact.chronologyOrder, status: impact.status, evidence: Object.freeze({ ...impact.evidence }) }));
    impactsByEvent.set(impact.sourceEventId, list);
  }
  const chainByImpact = new Map<string, string[]>();
  for (const chain of consequenceAudit.chains) for (const impactId of chain.impactIds) {
    const list = chainByImpact.get(impactId) ?? []; list.push(chain.rootImpactId); chainByImpact.set(impactId, list);
  }
  const causalEdgesByCause = new Map<string, NarrativeEventCausalEdge[]>();
  const causalEdgesByEffect = new Map<string, NarrativeEventCausalEdge[]>();
  for (const edge of causalEdges) {
    const outgoing = causalEdgesByCause.get(edge.causeEventId) ?? [];
    outgoing.push(edge);
    causalEdgesByCause.set(edge.causeEventId, outgoing);
    const incoming = causalEdgesByEffect.get(edge.effectEventId) ?? [];
    incoming.push(edge);
    causalEdgesByEffect.set(edge.effectEventId, incoming);
  }
  const compareOrdinal = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
  const events = input.eventGraph.events.map(event => {
    const causalEdgesAsCause = causalEdgesByCause.get(event.eventId) ?? [];
    const causalEdgesAsEffect = causalEdgesByEffect.get(event.eventId) ?? [];
    const characterImpacts = (impactsByEvent.get(event.eventId) ?? []).sort((a, b) =>
      a.chronologyOrder - b.chronologyOrder || compareOrdinal(a.impactId, b.impactId));
    const impactChainIds = [...new Set(characterImpacts.flatMap(impact => chainByImpact.get(impact.impactId) ?? []))].sort(compareOrdinal);
    return Object.freeze({ eventId: event.eventId, evidence: event.evidence,
      participants: Object.freeze([...event.participants]),
      causalEdgesAsCause: Object.freeze(causalEdgesAsCause), causalEdgesAsEffect: Object.freeze(causalEdgesAsEffect),
      characterImpacts: Object.freeze(characterImpacts), impactChainIds: Object.freeze(impactChainIds),
      reviewStatus: "requires-human-review" as const });
  });
  const supportedCausalEdgeCount = causalEdges.filter(edge => edge.status === "supported" &&
    ["causes", "contributes-to", "enables", "prevents"].includes(edge.relation)).length;
  const correlationEdgeCount = causalEdges.filter(edge => edge.status === "supported" && edge.relation === "correlates-with").length;
  return Object.freeze({ version: NARRATIVE_EVENT_CONSEQUENCE_BRIDGE_VERSION, projectId,
    eventGraphVersion: input.eventGraph.version, events: Object.freeze(events),
    supportedCausalEdgeCount, correlationEdgeCount, ambiguousCausalEdgeCount: causalEdges.filter(edge => edge.status === "ambiguous").length,
    characterImpactCount: input.consequences.impacts.filter(impact => impact.status === "supported").length,
    ambiguousCharacterImpactCount: input.consequences.impacts.filter(impact => impact.status === "ambiguous").length,
    propagationChainCount: consequenceAudit.chains.length, causalityAudit: causalAudit, consequenceAudit,
    limitations: Object.freeze([
      "Los vínculos causales y los impactos proceden de anotaciones explícitas auditadas; no se extraen de la coaparición ni del orden temporal.",
      "correlates-with se contabiliza aparte y nunca se presenta como causa.",
      "Las relaciones causes, contributes-to, enables y prevents conservan la etiqueta declarada; no se reinterpretan ni se convierten entre sí.",
      "Los impactos conectan personajes y acontecimientos según IDs upstream; no verifican por sí solos la atribución semántica de esos IDs.",
      "Las cadenas de impactos conservan parentImpactIds y los resultados de auditoría; una cadena no demuestra causalidad física o narrativa real.",
      "Los elementos ambiguos se conservan como tales y requieren revisión humana.",
      "El grafo temporal, la coaparición y la causalidad son familias distintas: una no prueba la otra.",
      "La ausencia de un vínculo o impacto no demuestra que no exista en el texto.",
      "El resultado no equivale a comprensión humana validada ni a cobertura lingüística certificada de los 30 idiomas."
    ]) });
}