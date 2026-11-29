import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { createTextEvidence, validateDocumentSnapshot } from "./evidence.js";
import {
  discoverEntityMentions,
  MAX_ENTITY_MENTIONS,
  type EntityMentionCandidate,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";

export const DESCRIPTIVE_MENTION_EXTRACTOR_VERSION = "0.1.0";
export const DEFAULT_DESCRIPTIVE_MENTION_CANDIDATES = 2_000;
export const MAX_DESCRIPTIVE_MENTION_CANDIDATES = 5_000;

export interface DescriptiveMentionCandidateValue {
  readonly projectId: string;
  readonly proposedDescription: string;
  readonly relation: "appositive-description";
  readonly anchorCandidates: readonly EntityMentionCandidate[];
  readonly reviewStatus: "candidate";
}
export interface DescriptiveMentionDiscoveryInput {
  readonly snapshot: DocumentSnapshot;
  readonly entities: readonly NarrativeEntityCatalogEntry[];
  readonly maxCandidates?: number;
}
export interface DescriptiveMentionDiscoveryResult {
  readonly findings: readonly EngineFinding<DescriptiveMentionCandidateValue>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedAnchors: number;
}

const WORD = "[\\p{L}\\p{M}]+(?:[’'-][\\p{L}\\p{M}]+)*";
const DETERMINER = "(?:el|la|los|las|un|una|unos|unas|o|a|os|as|um|uma|uns|umas|the|an)";
const CONNECTOR = "(?:de\\s+(?:la|las|los)|del|de|con|sin|en|desde|do|da|dos|das|com|sem|em|of|with|without|from|in)";
const LABEL = "(?:" + DETERMINER + ")[ \\t\\u00a0]+" + WORD +
  "(?:[ \\t\\u00a0]+(?:(?:" + CONNECTOR + ")[ \\t\\u00a0]+)?" + WORD + "){0,5}";
const APPOSITION = new RegExp(
  "[ \\t\\u00a0]*,[ \\t\\u00a0]*(?<label>" + LABEL + ")[ \\t\\u00a0]*(?:,|—|–)",
  "iuy"
);

/**
 * Detecta descripciones nominales en aposición inmediatamente posteriores a
 * una mención nominal catalogada. La salida siempre es candidata y no altera
 * fichas, alias ni el texto del escritor.
 */
export function discoverDescriptiveMentionCandidates(
  input: DescriptiveMentionDiscoveryInput
): DescriptiveMentionDiscoveryResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para detectar menciones descriptivas.");
  }
  validateDocumentSnapshot(input.snapshot);
  const maxCandidates = input.maxCandidates ?? DEFAULT_DESCRIPTIVE_MENTION_CANDIDATES;
  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 ||
      maxCandidates > MAX_DESCRIPTIVE_MENTION_CANDIDATES) {
    throw new Error("maxCandidates fuera del límite permitido.");
  }

  const mentions = discoverEntityMentions({
    snapshot: input.snapshot,
    entities: input.entities,
    maxMentions: MAX_ENTITY_MENTIONS
  });
  const findings: EngineFinding<DescriptiveMentionCandidateValue>[] = [];
  const warnings = [...mentions.warnings];
  const omissions = [...mentions.omissions];
  let truncated = mentions.status === "partial";
  let processedAnchors = 0;

  for (const mention of mentions.findings) {
    processedAnchors += 1;
    const anchorEvidence = mention.evidence[0];
    if (!anchorEvidence) {
      throw new Error("La mención nominal no contiene evidencia de anclaje.");
    }
    APPOSITION.lastIndex = anchorEvidence.end;
    const match = APPOSITION.exec(input.snapshot.text);
    if (!match?.groups?.label) continue;

    if (findings.length >= maxCandidates) {
      truncated = true;
      warnings.push("Se alcanzó maxCandidates; existen propuestas posteriores sin procesar.");
      omissions.push("Las propuestas posteriores al límite no se procesaron; su cantidad exacta no se calculó.");
      break;
    }

    const proposedDescription = match.groups.label;
    const labelStart = anchorEvidence.end + match[0].indexOf(proposedDescription);
    const labelEnd = labelStart + proposedDescription.length;
    const descriptionEvidence: TextEvidence = createTextEvidence(input.snapshot, labelStart, labelEnd);
    const anchorCandidates = mention.value.candidates;
    const ambiguous = anchorCandidates.length > 1;
    findings.push({
      id: "descriptive-mention:" + JSON.stringify([
        input.snapshot.projectId,
        input.snapshot.documentId,
        input.snapshot.revision,
        anchorEvidence.start,
        labelStart,
        labelEnd,
        mention.value.entityIds
      ]),
      kind: "descriptive-mention",
      status: ambiguous ? "ambiguous" : "candidate",
      value: {
        projectId: input.snapshot.projectId,
        proposedDescription,
        relation: "appositive-description",
        anchorCandidates,
        reviewStatus: "candidate"
      },
      evidence: [anchorEvidence, descriptionEvidence],
      explanation: ambiguous
        ? "La aposición sigue a una forma nominal compartida por varias entidades; la vinculación permanece ambigua."
        : "Se detectó una descripción nominal delimitada en aposición a una mención catalogada; requiere revisión humana.",
      limitations: [
        "La aposición es una propuesta contextual, no confirma que la descripción sea verdadera ni permanente.",
        "La descripción no se incorpora automáticamente al catálogo ni se convierte en alias.",
        "Solo se reconocen aposiciones nominales con determinante y delimitación por coma o raya; otras construcciones quedan fuera."
      ],
      extractor: {
        name: "narrative-intelligence/descriptive-mentions",
        version: DESCRIPTIVE_MENTION_EXTRACTOR_VERSION
      }
    });
  }

  findings.sort((a, b) =>
    a.evidence[1]!.start - b.evidence[1]!.start ||
    a.evidence[1]!.end - b.evidence[1]!.end ||
    a.id.localeCompare(b.id)
  );
  return {
    findings,
    status: truncated ? "partial" : "complete",
    warnings,
    omissions,
    processedAnchors
  };
}
