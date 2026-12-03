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
import { analyzeNarrativeDocumentContinuity, type NarrativeDocumentInput, type NarrativeDocumentContinuityReport } from "./narrative-document-continuity.js";
import { buildNarrativeCharacterEventTrajectories, type NarrativeCharacterEventTrajectory } from "./narrative-character-event-trajectories.js";

export const NARRATIVE_COMPREHENSION_CANDIDATES_VERSION = "0.1.0" as const;
function isReadonlyArray<T>(value:unknown):value is readonly T[]{ return Array.isArray(value); }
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
  readonly documentContinuity?: NarrativeDocumentContinuityReport;
  readonly continuityEventLinks?: readonly Readonly<{ documentId:string; revision:number; report:ReturnType<typeof linkNarrativeEventEntities> }>[];
  readonly characterEventTrajectories?: readonly NarrativeCharacterEventTrajectory[];
  readonly counts: Readonly<{
    sentences:number; signals:number; eventCandidates:number; quotedDialogueSpans:number;
    dialogueAttributionCandidates:number; causalCues:number; causalEventPairCandidates:number;
    temporalRelationCandidates:number; entityEventLinks:number; graphEvents:number;
    pronounReferences:number; pronounEventContextItems:number; pronounDialogueMatches:number;
    recurringCharacters:number; continuityDocuments:number; continuityEventLinks:number; characterEventTrajectories:number; trajectoryEventLinks:number;
  }>;
  readonly limitations: readonly string[];
}

/**
 * Ejecuta la cadena local de candidatos narrativos sobre un snapshot completo.
 * Menciones y referencias pronominales son opcionales y deben venir de fuentes anotadas;
 * los turnos conversacionales también requieren participantes upstream.
 */
export function analyzeNarrativeComprehensionCandidates(input:{
  readonly requestId:string;
  readonly snapshot:DocumentSnapshot;
  readonly entityMentions?:readonly NarrativeEventEntityMention[];
  readonly pronounReferences?:readonly NarrativePronounReference[];
  readonly dialogueEvents?:readonly CharacterDialogueEventInput[];
  /** Secuencia editorial explícita; debe incluir exactamente el snapshot actual. */
  readonly continuityDocuments?:readonly NarrativeDocumentInput[];
}):NarrativeComprehensionCandidatesReport {
  if(!input||typeof input.requestId!=="string"||!input.requestId.trim()||input.requestId.length>256||
    !input.snapshot||typeof input.snapshot.text!=="string")
    throw new TypeError("requestId y snapshot documental válidos son obligatorios.");
  const snapshot=input.snapshot;
  const entityMentions=input.entityMentions??[];
  const pronounReferences=input.pronounReferences??[];
  const dialogueEvents=input.dialogueEvents;
  const continuityDocuments=input.continuityDocuments;
  if(!Array.isArray(entityMentions))throw new TypeError("entityMentions debe ser una lista de anotaciones.");
  if(!Array.isArray(pronounReferences))throw new TypeError("pronounReferences debe ser una lista de referencias anotadas.");
  if(dialogueEvents!==undefined&&!Array.isArray(dialogueEvents))throw new TypeError("dialogueEvents debe ser una lista de turnos anotados.");
  if(dialogueEvents!==undefined&&pronounReferences.length===0)throw new RangeError("dialogueEvents requiere referencias pronominales para enlazar.");
  if(continuityDocuments!==undefined&&!isReadonlyArray<NarrativeDocumentInput>(continuityDocuments))throw new TypeError("continuityDocuments debe ser una secuencia documental.");
  if(continuityDocuments!==undefined&&!continuityDocuments.some(item=>item?.snapshot?.projectId===snapshot.projectId&&item.snapshot.documentId===snapshot.documentId&&item.snapshot.revision===snapshot.revision&&item.snapshot.language===snapshot.language&&item.snapshot.text===snapshot.text))
    throw new RangeError("continuityDocuments debe incluir el snapshot actual con el mismo documento, revisión y texto.");
  const narrative=analyzeNarrativeSignals({requestId:input.requestId,snapshot});
  const dialogueAttribution=identifyNarrativeDialogueAttributionCandidates({snapshot,report:narrative});
  const connectiveCandidates=scanMultilingualConnectiveCandidates(snapshot);
  const causalCueLinks=identifyNarrativeCausalCueLinkCandidates({snapshot,narrative,connectives:connectiveCandidates});
  const temporalRelations=identifyNarrativeTemporalRelationCandidates(narrative);
  const eventEntityLinks=linkNarrativeEventEntities({report:narrative,entityMentions});
  const eventGraph=buildNarrativeEventContextGraph({projectId:snapshot.projectId,temporal:temporalRelations,entityLinks:eventEntityLinks});
  const pronounEventContext=pronounReferences.length
    ? connectNarrativePronounsToEvents({snapshot,references:pronounReferences,signalReport:narrative,entityLinkReport:eventEntityLinks})
    : undefined;
  const pronounDialogueBridge=pronounReferences.length&&dialogueEvents!==undefined
    ? bridgeNarrativePronounsToDialogue({snapshot,references:pronounReferences,dialogueEvents})
    : undefined;
  const documentContinuity=continuityDocuments!==undefined
    ? analyzeNarrativeDocumentContinuity({projectId:snapshot.projectId,documents:continuityDocuments.map(item=>({snapshot:item.snapshot,entityMentions:item.entityMentions.map(({entityId,entityKind,status,annotationOrigin,evidence})=>({entityId,entityKind,status,annotationOrigin,evidence}))}))})
    : undefined;
  const continuityEventLinks=continuityDocuments!==undefined
    ? Object.freeze(continuityDocuments.map((item,index)=>{
      const documentNarrative=analyzeNarrativeSignals({
        requestId:input.requestId+":continuity:"+index,
        snapshot:item.snapshot
      });
      const characterMentions: NarrativeEventEntityMention[]=item.entityMentions.map(mention=>({
        entityId:mention.entityId,
        entityKind:mention.entityKind,
        status:mention.status,
        annotationOrigin:mention.annotationOrigin??"unspecified",
        evidence:mention.evidence
      }));
      return Object.freeze({
        documentId:item.snapshot.documentId,
        revision:item.snapshot.revision,
        report:linkNarrativeEventEntities({report:documentNarrative,entityMentions:characterMentions})
      });
    }))
    : undefined;
  const characterEventTrajectories=documentContinuity&&continuityEventLinks
    ? buildNarrativeCharacterEventTrajectories({continuity:documentContinuity,eventLinks:continuityEventLinks})
    : undefined;
  const counts=Object.freeze({
    sentences:narrative.sentenceCount,signals:narrative.signals.length,eventCandidates:narrative.eventCandidates.length,
    quotedDialogueSpans:dialogueAttribution.counts.dialogueSpans,
    dialogueAttributionCandidates:dialogueAttribution.counts.candidateLinks,
    causalCues:causalCueLinks.counts.causalCues,causalEventPairCandidates:causalCueLinks.counts.candidateEventPairs,
    temporalRelationCandidates:temporalRelations.relations.length,entityEventLinks:eventEntityLinks.links.length,
    graphEvents:eventGraph.eventCount,pronounReferences:pronounReferences.length,
    pronounEventContextItems:pronounEventContext?.items.length??0,
    pronounDialogueMatches:pronounDialogueBridge?.matches.length??0,
    recurringCharacters:documentContinuity?.recurringCharacters.length??0,
    continuityDocuments:documentContinuity?.documentCount??0,
    continuityEventLinks:continuityEventLinks?.reduce((total,item)=>total+item.report.links.length,0)??0,
    characterEventTrajectories:characterEventTrajectories?.length??0,
    trajectoryEventLinks:characterEventTrajectories?.reduce((total,item)=>total+item.eventLinkCount,0)??0
  });
  return Object.freeze({
    version:NARRATIVE_COMPREHENSION_CANDIDATES_VERSION,
    projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language:snapshot.language,
    narrative,dialogueAttribution,connectiveCandidates,causalCueLinks,temporalRelations,eventEntityLinks,eventGraph,
    ...(pronounEventContext?{pronounEventContext}:{}),
    ...(pronounDialogueBridge?{pronounDialogueBridge}:{}),
    ...(documentContinuity?{documentContinuity}:{}),
    ...(continuityEventLinks?{continuityEventLinks}:{}),
    ...(characterEventTrajectories?{characterEventTrajectories}:{}),
    counts,
    limitations:Object.freeze([
      "Este es un orquestador de candidatos y evidencias; no es una interpretación semántica completa ni una respuesta literaria autónoma.",
      "La extracción de predicados y señales depende de léxicos iniciales; la cobertura por perfil no está validada por hablantes.",
      "La atribución de hablantes, destinatarios, correferencia, identidad y roles semánticos requiere anotaciones o analizadores validados adicionales.",
      "Los puentes pronominales solo se ejecutan cuando se proporcionan referencias upstream; no confirman correferencia ni identidad de personaje.",
      "Los enlaces temporales y causales conservan estados candidatos/ambiguos; orden de lectura y proximidad no demuestran cronología ni causalidad.",
      "Las menciones de entidad solo se integran si las proporciona una fuente upstream; sin ellas el pipeline no descubre personajes.",
      "La continuidad entre documentos solo se calcula cuando se proporciona una secuencia editorial explícita con menciones anotadas; los IDs upstream no se verifican como identidad real.",
      "continuityEventLinks relaciona menciones de personaje con eventos solo por coocurrencia en la oración de cada documento; nunca infiere agente, paciente, intención ni causalidad y mantiene offsets locales por documento.",
      "characterEventTrajectories agrupa enlaces solo por ID upstream y rango exacto de mención; no confirma identidad, evolución del personaje, causalidad ni cronología entre documentos.",
      "Los informes no afirman que los eventos hipotéticos, modales, negados o interrogativos hayan ocurrido."
    ])
  });
}
