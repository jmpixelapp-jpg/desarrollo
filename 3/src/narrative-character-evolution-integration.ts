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
import type { NarrativeCharacterKnowledgeEvolutionReport } from "./narrative-character-knowledge-evolution.js";
import type { DocumentSnapshot } from "./contracts.js";
import {
  advanceNarrativeNeuralCharacterMemory,
  type NarrativeNeuralCharacterMemoryModel,
  type NarrativeNeuralCharacterMemorySnapshot,
  type NarrativeNeuralCharacterMemoryLocale,
  type NarrativeNeuralCharacterMemoryDiagnostics
} from "./narrative-neural-character-memory-bridge.js";
import {
  auditNarrativeEpistemicTrajectories,
  type NarrativeEpistemicTrajectoryReport
} from "./narrative-epistemic-trajectories.js";

export const NARRATIVE_CHARACTER_EVOLUTION_INTEGRATION_VERSION = "0.1.0" as const;

export interface NarrativeCharacterEvolutionIntegrationInput {
  readonly work: NarrativeWorkContextReport;
  readonly continuity: NarrativeIdentityContinuityReport;
  readonly eventState: NarrativeEventCharacterStateBridgeReport;
  readonly documentOrders: readonly CharacterEvolutionDocumentOrder[];
  /** Informe opcional de conocimiento/memoria ya consolidado. */
  readonly knowledgeEvolution?: NarrativeCharacterKnowledgeEvolutionReport;
  /** Conecta la evolución estructurada a memoria neuronal persistente por personaje. */
  readonly neuralCharacterMemory?: {
    readonly model: NarrativeNeuralCharacterMemoryModel;
    readonly snapshots: readonly DocumentSnapshot[];
    readonly localeByDocument: Readonly<Record<string, NarrativeNeuralCharacterMemoryLocale>>;
    readonly previousState?: NarrativeNeuralCharacterMemorySnapshot;
    readonly expectedGeneration?: number;
  };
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
  readonly epistemicTrajectories?: NarrativeEpistemicTrajectoryReport;
  readonly neuralCharacterMemory?: Readonly<{
    state: NarrativeNeuralCharacterMemorySnapshot;
    diagnostics: NarrativeNeuralCharacterMemoryDiagnostics;
  }>;
  readonly documentCoverage: readonly NarrativeCharacterEvolutionDocumentCoverage[];
  readonly counts: Readonly<{
    continuityGroups: number;
    characterTimelines: number;
    characterStateTracks: number;
    epistemicTrajectoryPairs: number;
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
  const epistemicTrajectories = input.knowledgeEvolution
    ? auditNarrativeEpistemicTrajectories({ evolution: input.knowledgeEvolution, continuity: input.continuity })
    : undefined;
  if (input.neuralCharacterMemory && !input.knowledgeEvolution) {
    throw new TypeError("La memoria neuronal por personaje requiere knowledgeEvolution explícito.");
  }
  const neuralCharacterMemory = input.neuralCharacterMemory
    ? advanceNarrativeNeuralCharacterMemory(input.neuralCharacterMemory.model, {
        report: input.knowledgeEvolution!,
        snapshots: input.neuralCharacterMemory.snapshots,
        localeByDocument: input.neuralCharacterMemory.localeByDocument,
        ...(input.neuralCharacterMemory.previousState
          ? { previousState: input.neuralCharacterMemory.previousState } : {}),
        ...(input.neuralCharacterMemory.expectedGeneration !== undefined
          ? { expectedGeneration: input.neuralCharacterMemory.expectedGeneration } : {})
      })
    : undefined;

  if (evolution.projectId !== timelineComparison.projectId ||
      evolution.projectId !== stateSynthesis.projectId ||
      (epistemicTrajectories !== undefined && evolution.projectId !== epistemicTrajectories.projectId) ||
      (neuralCharacterMemory !== undefined && neuralCharacterMemory.state.projectId !== evolution.projectId)) {
    throw new Error("Los informes integrados deben pertenecer al mismo proyecto.");
  }

  const coverageByDocument = new Map<string, {
    readonly continuityGroupIds: Set<string>;
    facets: number;
    supportedFacets: number;
    ambiguousFacets: number;
    reviewRequiredFacets: number;
    facetsWithTimeline: number;
  }>();
  for (const group of evolution.groups) {
    for (const document of group.documents) {
      const key = document.documentId + "\u0000" + document.revision;
      const coverage = coverageByDocument.get(key) ?? {
        continuityGroupIds: new Set<string>(),
        facets: 0,
        supportedFacets: 0,
        ambiguousFacets: 0,
        reviewRequiredFacets: 0,
        facetsWithTimeline: 0
      };
      coverage.continuityGroupIds.add(group.continuityGroupId);
      for (const facet of document.facets) {
        coverage.facets += 1;
        if (facet.status === "supported") coverage.supportedFacets += 1;
        if (facet.status === "ambiguous") coverage.ambiguousFacets += 1;
        if (facet.status === "review-required") coverage.reviewRequiredFacets += 1;
        if (facet.timelineId) coverage.facetsWithTimeline += 1;
      }
      coverageByDocument.set(key, coverage);
    }
  }
  const documentCoverage = input.documentOrders
    .map(order => {
      const coverage = coverageByDocument.get(order.documentId + "\u0000" + order.revision);
      return Object.freeze({
        documentId: order.documentId,
        revision: order.revision,
        documentOrder: order.documentOrder,
        continuityGroups: coverage?.continuityGroupIds.size ?? 0,
        facets: coverage?.facets ?? 0,
        supportedFacets: coverage?.supportedFacets ?? 0,
        ambiguousFacets: coverage?.ambiguousFacets ?? 0,
        reviewRequiredFacets: coverage?.reviewRequiredFacets ?? 0,
        facetsWithTimeline: coverage?.facetsWithTimeline ?? 0
      });
    })
    .sort((a, b) => a.documentOrder - b.documentOrder);

  return Object.freeze({
    version: NARRATIVE_CHARACTER_EVOLUTION_INTEGRATION_VERSION,
    projectId: evolution.projectId,
    evolution,
    timelineComparison,
    stateSynthesis,
    ...(epistemicTrajectories ? { epistemicTrajectories } : {}),
    ...(neuralCharacterMemory ? { neuralCharacterMemory } : {}),
    documentCoverage: Object.freeze(documentCoverage),
    counts: Object.freeze({
      continuityGroups: evolution.groups.length,
      characterTimelines: timelineComparison.counts.tracks,
      characterStateTracks: stateSynthesis.counts.tracks,
      epistemicTrajectoryPairs: epistemicTrajectories?.counts.pairs ?? 0,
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
      "La integración no constituye validación lingüística de los 30 idiomas ni de las 97 variantes.",
      "Las trayectorias epistémicas solo se calculan cuando se aporta un informe independiente de conocimiento/memoria; comparan etiquetas anotadas, no comprensión semántica ni estados mentales."
    ])
  });
}
