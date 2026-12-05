import {
  buildNarrativeCrossDocumentCharacterEvolution,
  type NarrativeCrossDocumentCharacterEvolutionReport
} from "./narrative-cross-document-character-evolution.js";
import type {
  CharacterEvolutionDocumentOrder
} from "./narrative-cross-document-character-evolution.js";
import {
  compareNarrativeCharacterTimelineLabels,
  type NarrativeCharacterTimelineComparisonReport
} from "./narrative-character-timeline-comparison.js";
import {
  synthesizeNarrativeCharacterState,
  type NarrativeCharacterStateSynthesisReport
} from "./narrative-character-state-synthesis.js";
import type { NarrativeEventCharacterStateBridgeReport } from "./narrative-event-character-state-bridge.js";
import type { NarrativeIdentityContinuityReport } from "./narrative-identity-continuity.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_CHARACTER_EVOLUTION_INTEGRATION_VERSION = "0.1.0" as const;

export interface NarrativeCharacterEvolutionIntegrationInput {
  readonly work: NarrativeWorkContextReport;
  readonly continuity: NarrativeIdentityContinuityReport;
  readonly eventState: NarrativeEventCharacterStateBridgeReport;
  readonly documentOrders: readonly CharacterEvolutionDocumentOrder[];
}

export interface NarrativeCharacterEvolutionDocumentCoverage {
  readonly documentId: string;
  readonly revision: number;
  readonly documentOrder: number;
  readonly continuityGroups: number;
  readonly facets: number;
  readonly supportedFacets: number;
  readonly ambiguousFacets: number;
  readonly reviewRequiredFacets: number;
  readonly facetsWithTimeline: number;
}

export interface NarrativeCharacterEvolutionIntegrationReport {
  readonly version: typeof NARRATIVE_CHARACTER_EVOLUTION_INTEGRATION_VERSION;
  readonly projectId: string;
  readonly evolution: NarrativeCrossDocumentCharacterEvolutionReport;
  readonly timelineComparison: NarrativeCharacterTimelineComparisonReport;
  readonly stateSynthesis: NarrativeCharacterStateSynthesisReport;
  readonly documentCoverage: readonly NarrativeCharacterEvolutionDocumentCoverage[];
  readonly counts: Readonly<{
    continuityGroups: number;
    characterTimelines: number;
    characterStateTracks: number;
    crossKindEvidenceLinks: number;
    ambiguousFacets: number;
    reviewRequiredFacets: number;
  }>;
  readonly limitations: readonly string[];
}

/**
 * Ejecuta en una sola operación la continuidad de identidad revisada,
 * la evolución de facetas entre documentos, la comparación de checkpoints
 * y la síntesis multidimensional del estado del personaje.
 *
 * No extrae menciones del texto ni convierte etiquetas en hechos: consume
 * informes ya producidos y conserva ambigüedad, revisión y evidencia.
 */
export function integrateNarrativeCharacterEvolution(
  input: NarrativeCharacterEvolutionIntegrationInput
): NarrativeCharacterEvolutionIntegrationReport {
  if (!input || typeof input !== "object") {
    throw new TypeError("input es obligatorio.");
  }

  const evolution = buildNarrativeCrossDocumentCharacterEvolution({
    work: input.work,
    continuity: input.continuity,
    eventState: input.eventState,
    documentOrders: input.documentOrders
  });
  const timelineComparison = compareNarrativeCharacterTimelineLabels({ evolution });
  const stateSynthesis = synthesizeNarrativeCharacterState({ evolution });

  if (evolution.projectId !== timelineComparison.projectId ||
      evolution.projectId !== stateSynthesis.projectId) {
    throw new Error("Los informes integrados deben pertenecer al mismo proyecto.");
  }

  const documentCoverage = input.documentOrders
    .map(order => {
      const matchingGroups = evolution.groups.filter(group =>
        group.documents.some(document => document.documentId === order.documentId && document.revision === order.revision)
      );
      const facets = matchingGroups.flatMap(group =>
        group.documents
          .filter(document => document.documentId === order.documentId && document.revision === order.revision)
          .flatMap(document => document.facets)
      );
      return Object.freeze({
        documentId: order.documentId,
        revision: order.revision,
        documentOrder: order.documentOrder,
        continuityGroups: matchingGroups.length,
        facets: facets.length,
        supportedFacets: facets.filter(facet => facet.status === "supported").length,
        ambiguousFacets: facets.filter(facet => facet.status === "ambiguous").length,
        reviewRequiredFacets: facets.filter(facet => facet.status === "review-required").length,
        facetsWithTimeline: facets.filter(facet => Boolean(facet.timelineId)).length
      });
    })
    .sort((a, b) => a.documentOrder - b.documentOrder);

  return Object.freeze({
    version: NARRATIVE_CHARACTER_EVOLUTION_INTEGRATION_VERSION,
    projectId: evolution.projectId,
    evolution,
    timelineComparison,
    stateSynthesis,
    documentCoverage: Object.freeze(documentCoverage),
    counts: Object.freeze({
      continuityGroups: evolution.groups.length,
      characterTimelines: timelineComparison.counts.tracks,
      characterStateTracks: stateSynthesis.counts.tracks,
      crossKindEvidenceLinks: stateSynthesis.counts.crossKindEvidenceLinks,
      ambiguousFacets: evolution.counts.ambiguousFacets,
      reviewRequiredFacets: evolution.counts.reviewRequiredFacets
    }),
    limitations: Object.freeze([
      "La integración ejecuta módulos sobre anotaciones e informes existentes; no incorpora un extractor lingüístico ni afirma comprensión autónoma del texto.",
      "La identidad entre documentos solo se acepta desde grupos reviewed-continuity; grupos conflictivos o no vinculados permanecen excluidos.",
      "Las diferencias de etiquetas son diferencias de anotación, no pruebas de transformación psicológica o cambio real del personaje.",
      "Los enlaces entre dimensiones exigen evidencia exactamente coincidente; compartir un fragmento no demuestra causalidad.",
      "El orden entre capítulos es editorial y explícito; no reemplaza la cronología interna de los acontecimientos.",
      "Los resultados ambiguos y pendientes se conservan y no se elevan a hechos.",
      "La integración no constituye validación lingüística de los 30 idiomas ni de las 97 variantes."
    ])
  });
}
