import type { DocumentSnapshot } from "./contracts.js";
import type { CharacterKnowledgeEventInput } from "./character-knowledge-audit.js";
import type { CharacterMemoryEventInput } from "./character-memory-audit.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { NarrativeIdentityContinuityReport } from "./narrative-identity-continuity.js";
import {
  buildNarrativeCharacterKnowledgeEvolution,
  type NarrativeCharacterKnowledgeEvolutionReport,
  type NarrativeKnowledgeEvolutionBinding,
  type NarrativeKnowledgeEvolutionDocumentOrder
} from "./narrative-character-knowledge-evolution.js";
import {
  auditNarrativeEpistemicTrajectories,
  type NarrativeEpistemicTrajectoryReport
} from "./narrative-epistemic-trajectories.js";
import {
  auditNarrativeKnowledgeTransmissions,
  type NarrativeKnowledgeTransmissionReport,
  type KnowledgeTransmissionSourceBinding
} from "./narrative-knowledge-transmission.js";
import {
  auditNarrativeEpistemicDivergence,
  type NarrativeEpistemicDivergenceReport
} from "./narrative-epistemic-divergence.js";

export const NARRATIVE_PROJECT_CHARACTER_KNOWLEDGE_CONTEXT_VERSION = "0.1.0" as const;

export interface NarrativeProjectCharacterKnowledgeOptions {
  readonly identityContinuity: NarrativeIdentityContinuityReport;
  readonly documentOrders: readonly NarrativeKnowledgeEvolutionDocumentOrder[];
  readonly bindings: readonly NarrativeKnowledgeEvolutionBinding[];
  readonly knowledgeEvents: readonly CharacterKnowledgeEventInput[];
  readonly memoryEvents: readonly CharacterMemoryEventInput[];
  readonly sourceBindings: readonly KnowledgeTransmissionSourceBinding[];
}

export interface NarrativeProjectCharacterKnowledgeContextReport {
  readonly version: typeof NARRATIVE_PROJECT_CHARACTER_KNOWLEDGE_CONTEXT_VERSION;
  readonly projectId: string;
  readonly evolution: NarrativeCharacterKnowledgeEvolutionReport;
  readonly trajectories: NarrativeEpistemicTrajectoryReport;
  readonly transmissions: NarrativeKnowledgeTransmissionReport;
  readonly divergences: NarrativeEpistemicDivergenceReport;
  readonly counts: Readonly<{
    knowledgeTracks: number;
    memoryTracks: number;
    knowledgeEntries: number;
    memoryEntries: number;
    transmissions: number;
    priorSourceAcquisitions: number;
    unresolvedTransmissionSources: number;
    ambiguousTransmissions: number;
    epistemicDivergences: number;
    reviewRequiredDivergences: number;
    epistemicTrajectories: number;
    ambiguousOrTiedEvolutionEntries: number;
  }>;
  readonly limitations: readonly string[];
}

/**
 * Composes audited character knowledge, memory, transfer and epistemic comparison
 * into one project-level report. Identity continuity and editorial document order
 * must be supplied explicitly; dialogue or shared names never create identity or
 * knowledge-transfer annotations automatically.
 */
export function buildNarrativeProjectCharacterKnowledgeContext(input: {
  readonly work: NarrativeWorkContextReport;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly options: NarrativeProjectCharacterKnowledgeOptions;
}): NarrativeProjectCharacterKnowledgeContextReport {
  if (!input?.work || !input.options || input.work.version !== "0.1.0" ||
      !Array.isArray(input.snapshots) || input.work.projectId !== input.options.identityContinuity?.projectId) {
    throw new RangeError("Se requieren contexto narrativo, snapshots y continuidad de identidad del mismo proyecto.");
  }
  const options = input.options;
  for (const key of ["documentOrders", "bindings", "knowledgeEvents", "memoryEvents", "sourceBindings"] as const) {
    if (!Array.isArray(options[key])) throw new TypeError(key + " debe ser una lista.");
  }
  const common = {
    work: input.work,
    continuity: options.identityContinuity,
    snapshots: input.snapshots,
    documentOrders: options.documentOrders,
    bindings: options.bindings
  };
  const evolution = buildNarrativeCharacterKnowledgeEvolution({
    ...common,
    knowledgeEvents: options.knowledgeEvents,
    memoryEvents: options.memoryEvents
  });
  const trajectories = auditNarrativeEpistemicTrajectories({
    evolution,
    continuity: options.identityContinuity
  });
  const transmissions = auditNarrativeKnowledgeTransmissions({
    ...common,
    characterBindings: options.bindings,
    sourceBindings: options.sourceBindings,
    events: options.knowledgeEvents
  });
  const divergences = auditNarrativeEpistemicDivergence({
    ...common,
    bindings: options.bindings,
    events: options.knowledgeEvents
  });
  const knowledgeTracks = evolution.tracks.filter(track => track.domain === "knowledge").length;
  const memoryTracks = evolution.tracks.filter(track => track.domain === "memory").length;
  return Object.freeze({
    version: NARRATIVE_PROJECT_CHARACTER_KNOWLEDGE_CONTEXT_VERSION,
    projectId: input.work.projectId,
    evolution,
    trajectories,
    transmissions,
    divergences,
    counts: Object.freeze({
      knowledgeTracks,
      memoryTracks,
      knowledgeEntries: evolution.counts.knowledgeEntries,
      memoryEntries: evolution.counts.memoryEntries,
      transmissions: transmissions.counts.transfers,
      priorSourceAcquisitions: transmissions.counts.priorAcquisitions,
      unresolvedTransmissionSources: transmissions.counts.unresolvedSources,
      ambiguousTransmissions: transmissions.counts.ambiguous,
      epistemicDivergences: divergences.findings.length,
      reviewRequiredDivergences: divergences.findings.filter(item => item.interpretation === "review-required").length,
      epistemicTrajectories: trajectories.findings.length,
      ambiguousOrTiedEvolutionEntries: evolution.counts.ambiguousEntries + evolution.counts.tiedEntries
    }),
    limitations: Object.freeze([
      "El informe reúne anotaciones explícitas; no deduce estados mentales a partir de menciones, diálogos o acciones aisladas.",
      "La continuidad de identidad y el orden editorial de documentos deben estar declarados y auditados externamente.",
      "Una transferencia anotada no demuestra que el receptor haya comprendido, aceptado o considerado verdadera la información.",
      "La adquisición previa del emisor se informa solo cuando existe una anotación compatible y temporalmente anterior.",
      "Las divergencias epistemológicas son señales para revisión, no pruebas de contradicción factual ni de engaño.",
      "Los empates de orden y observaciones ambiguas se conservan sin desempate automático.",
      "Los recuerdos y conocimientos son pistas separadas; compartir un identificador no los vuelve equivalentes."
    ])
  });
}
