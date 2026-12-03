import type { DocumentSnapshot } from "./contracts.js";
import { analyzeNarrativeSignals } from "./narrative-signal-analysis.js";
import { identifyNarrativeDialogueAttributionCandidates } from "./narrative-dialogue-attribution-candidates.js";
import { scanMultilingualConnectiveCandidates } from "./multilingual-connective-candidates.js";
import { identifyNarrativeCausalCueLinkCandidates } from "./narrative-causal-cue-link-candidates.js";
import { identifyNarrativeTemporalRelationCandidates } from "./narrative-temporal-relation-candidates.js";
import { linkNarrativeEventEntities, type NarrativeEventEntityMention } from "./narrative-event-entity-linking.js";
import { buildNarrativeEventContextGraph } from "./narrative-event-context-graph.js";
import { connectNarrativePronounsToEvents, type NarrativePronounEventContextReport } from "./narrative-pronoun-event-context.js";
import { bridgeNarrativePronounsToDialogue, type NarrativePronounDialogueBridgeReport } from "./narrative-pronoun-dialogue-bridge.js";
import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { CharacterDialogueEventInput } from "./character-dialogue-audit.js";

export const NARRATIVE_COMPREHENSION_CANDIDATES_VERSION = "0.1.0" as const;
export interface NarrativeComprehensionCandidatesReport {
  readonly version: typeof NARRATIVE_COMPREHENSION_CANDIDATES_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: DocumentSnapshot["language"];
  readonly narrative: ReturnType<typeof analyzeNarrativeSignals>;
  readonly dialogueAttribution: ReturnType<typeof identifyNarrativeDialogueAttributionCandidates>;
  readonly connectiveCandidates: ReturnType<typeof scanMultilingualConnectiveCandidates>;
  readonly causalCueLinks: ReturnType<typeof identifyNarrativeCausalCueLinkCandidates>;
  readonly temporalRelations: ReturnType<typeof identifyNarrativeTemporalRelationCandidates>;
  readonly eventEntityLinks: ReturnType<typeof linkNarrativeEventEntities>;
  readonly eventGraph: ReturnType<typeof buildNarrativeEventContextGraph>;
  readonly pronounEventContext?: NarrativePronounEventContextReport;
  readonly pronounDialogueBridge?: NarrativePronounDialogueBridgeReport;
  readonly counts: Readonly<{
    sentences:number; signals:number; eventCandidates:number; quotedDialogueSpans:number;
    dialogueAttributionCandidates:number; causalCues:number; causalEventPairCandidates:number;
    temporalRelationCandidates:number; entityEventLinks:number; graphEvents:number;
    pronounReferences:number; pronounEventContextItems:number; pronounDialogueMatches:number;
  }>;
  readonly limitations: readonly string[];
}

/**
 * Ejecuta la cadena local de candidatos narrativos sobre un snapshot completo.
 * Las menciones de entidad son opcionales y deben venir de una fuente anotada;
 * el pipeline no inventa personajes, hablantes, roles ni causalidad confirmada.
 */
export function analyzeNarrativeComprehensionCandidates(input:{
  readonly requestId:string;
  readonly snapshot:DocumentSnapshot;
  readonly entityMentions?:readonly NarrativeEventEntityMention[];
}):NarrativeComprehensionCandidatesReport {
  if(!input||typeof input.requestId!=="string"||!input.requestId.trim()||input.requestId.length>256||
    !input.snapshot||typeof input.snapshot.text!=="string")
    throw new TypeError("requestId y snapshot documental válidos son obligatorios.");
  const snapshot=input.snapshot;
  const entityMentions=input.entityMentions??[];
  if(!Array.isArray(entityMentions))throw new TypeError("entityMentions debe ser una lista de anotaciones.");
  const narrative=analyzeNarrativeSignals({requestId:input.requestId,snapshot});
  const dialogueAttribution=identifyNarrativeDialogueAttributionCandidates({snapshot,report:narrative});
  const connectiveCandidates=scanMultilingualConnectiveCandidates(snapshot);
  const causalCueLinks=identifyNarrativeCausalCueLinkCandidates({snapshot,narrative,connectives:connectiveCandidates});
  const temporalRelations=identifyNarrativeTemporalRelationCandidates(narrative);
  const eventEntityLinks=linkNarrativeEventEntities({report:narrative,entityMentions});
  const eventGraph=buildNarrativeEventContextGraph({projectId:snapshot.projectId,temporal:temporalRelations,entityLinks:eventEntityLinks});
  const counts=Object.freeze({
    sentences:narrative.sentenceCount,signals:narrative.signals.length,eventCandidates:narrative.eventCandidates.length,
    quotedDialogueSpans:dialogueAttribution.counts.dialogueSpans,
    dialogueAttributionCandidates:dialogueAttribution.counts.candidateLinks,
    causalCues:causalCueLinks.counts.causalCues,causalEventPairCandidates:causalCueLinks.counts.candidateEventPairs,
    temporalRelationCandidates:temporalRelations.relations.length,entityEventLinks:eventEntityLinks.links.length,
    graphEvents:eventGraph.eventCount
  });
  return Object.freeze({
    version:NARRATIVE_COMPREHENSION_CANDIDATES_VERSION,
    projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language:snapshot.language,
    narrative,dialogueAttribution,connectiveCandidates,causalCueLinks,temporalRelations,eventEntityLinks,eventGraph,
    ...(pronounEventContext?{pronounEventContext}:{}),
    ...(pronounDialogueBridge?{pronounDialogueBridge}:{}),
    counts,
    limitations:Object.freeze([
      "Este es un orquestador de candidatos y evidencias; no es una interpretación semántica completa ni una respuesta literaria autónoma.",
      "La extracción de predicados y señales depende de léxicos iniciales; la cobertura por perfil no está validada por hablantes.",
      "La atribución de hablantes, destinatarios, correferencia, identidad y roles semánticos requiere anotaciones o analizadores validados adicionales.",
      "Los puentes pronominales solo se ejecutan cuando se proporcionan referencias upstream; no confirman correferencia ni identidad de personaje.",
      "Los enlaces temporales y causales conservan estados candidatos/ambiguos; orden de lectura y proximidad no demuestran cronología ni causalidad.",
      "Las menciones de entidad solo se integran si las proporciona una fuente upstream; sin ellas el pipeline no descubre personajes.",
      "Los informes no afirman que los eventos hipotéticos, modales, negados o interrogativos hayan ocurrido."
    ])
  });
}
