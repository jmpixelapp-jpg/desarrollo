/**
 * Asociación probatoria de preguntas/solicitudes con respuestas.
 *
 * No descubre relaciones por proximidad, orden, tema ni coincidencia de hablantes.
 * Consume vínculos explícitos del extractor anfitrión o de revisión humana y
 * verifica que candidatos y evidencias pertenezcan al mismo documento/revisión.
 */
import type { TextEvidence } from "./narrative-knowledge";
import type { NarrativeQuestionResponseCandidate } from "./narrative-question-response-discovery";

export type NarrativeDialogueRelationKind =
  | "answers-question"
  | "clarifies-question"
  | "responds-to-request"
  | "refuses-request";

export type NarrativeDialogueAssociationProvenance =
  | "text-explicit-reference"
  | "human-reviewed";

export interface NarrativeDialogueAssociationProposal {
  readonly id: string;
  /** Una referencia puede señalar varias preguntas candidatas; no se elige entre ellas. */
  readonly questionOrRequestCandidateIds: readonly string[];
  readonly responseCandidateId: string;
  readonly relationKind: NarrativeDialogueRelationKind;
  readonly provenance: NarrativeDialogueAssociationProvenance;
  /** Fragmento que expresa la referencia o documenta la decisión revisada. */
  readonly evidence: TextEvidence;
}

export interface NarrativeDialogueAssociation {
  readonly proposalId: string;
  readonly status: "associated" | "ambiguous";
  readonly relationKind: NarrativeDialogueRelationKind;
  readonly provenance: NarrativeDialogueAssociationProvenance;
  readonly responseCandidateId: string;
  readonly questionOrRequestCandidateIds: readonly string[];
  readonly questionOrRequestCandidateId?: string;
  readonly evidence: TextEvidence;
  readonly semanticSufficiency: "not-assessed";
  readonly fulfillmentStatus: "not-assessed";
}

export interface NarrativeQuestionResponseAssociationInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly baseOffset?: number;
  readonly candidates: readonly NarrativeQuestionResponseCandidate[];
  readonly proposals: readonly NarrativeDialogueAssociationProposal[];
  readonly maxProposals?: number;
}

export interface NarrativeQuestionResponseAssociationResult {
  readonly associations: readonly NarrativeDialogueAssociation[];
  readonly status: "complete" | "limit-reached";
  readonly processedProposals: number;
  readonly rejectedByAmbiguity: number;
}

export const MAX_NARRATIVE_QUESTION_RESPONSE_ASSOCIATION_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_ASSOCIATION_CANDIDATES = 5_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_PROPOSALS = 2_000;
export const MAX_NARRATIVE_QUESTION_RESPONSE_ALTERNATIVES = 20;

function assertEvidence(evidence: TextEvidence, input: NarrativeQuestionResponseAssociationInput): void {
  const base = input.baseOffset ?? 0;
  const localStart = evidence.start - base;
  const localEnd = evidence.end - base;
  if (!evidence || evidence.status === "stale" ||
      evidence.documentId !== input.documentId || evidence.revision !== input.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      localStart < 0 || localEnd < localStart || localEnd > input.text.length ||
      input.text.slice(localStart, localEnd) !== evidence.excerpt || !evidence.excerpt.length) {
    throw new Error("La evidencia de asociación no coincide con el texto, documento u revisión vigentes.");
  }
}

function validate(input: NarrativeQuestionResponseAssociationInput): void {
  const max = input?.maxProposals ?? MAX_NARRATIVE_QUESTION_RESPONSE_PROPOSALS;
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_QUESTION_RESPONSE_ASSOCIATION_TEXT_UNITS ||
      !Array.isArray(input.candidates) || input.candidates.length > MAX_NARRATIVE_QUESTION_RESPONSE_ASSOCIATION_CANDIDATES ||
      !Array.isArray(input.proposals) ||
      !Number.isSafeInteger(max) || max < 1 || max > MAX_NARRATIVE_QUESTION_RESPONSE_PROPOSALS ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) ||
        input.baseOffset < 0 || input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Entrada inválida para asociar preguntas, solicitudes y respuestas.");
  }
  const candidateIds = new Set<string>();
  for (const candidate of input.candidates) {
    if (!candidate || typeof candidate.id !== "string" || !candidate.id.trim() ||
        candidateIds.has(candidate.id) || candidate.projectId !== input.projectId ||
        candidate.documentId !== input.documentId || candidate.revision !== input.revision ||
        !["question", "request", "response"].includes(candidate.kind)) {
      throw new Error("Candidato duplicado o ajeno al proyecto, documento o revisión.");
    }
    candidateIds.add(candidate.id);
    assertEvidence(candidate.evidence, input);
    assertEvidence(candidate.triggerEvidence, input);
  }
  if (input.proposals.length > MAX_NARRATIVE_QUESTION_RESPONSE_PROPOSALS) {
    throw new Error("La cantidad de propuestas de asociación excede el límite permitido.");
  }
  const proposalIds = new Set<string>();
  for (const proposal of input.proposals) {
    if (!proposal || typeof proposal.id !== "string" || !proposal.id.trim() ||
        proposalIds.has(proposal.id) || !Array.isArray(proposal.questionOrRequestCandidateIds) ||
        proposal.questionOrRequestCandidateIds.length < 1 ||
        proposal.questionOrRequestCandidateIds.length > MAX_NARRATIVE_QUESTION_RESPONSE_ALTERNATIVES ||
        new Set(proposal.questionOrRequestCandidateIds).size !== proposal.questionOrRequestCandidateIds.length ||
        !["answers-question", "clarifies-question", "responds-to-request", "refuses-request"].includes(proposal.relationKind) ||
        !["text-explicit-reference", "human-reviewed"].includes(proposal.provenance)) {
      throw new Error("Propuesta de asociación inválida o duplicada.");
    }
    proposalIds.add(proposal.id);
    assertEvidence(proposal.evidence, input);
  }
}

export function associateNarrativeQuestionsAndResponses(
  input: NarrativeQuestionResponseAssociationInput
): NarrativeQuestionResponseAssociationResult {
  validate(input);
  const byId = new Map(input.candidates.map(candidate => [candidate.id, candidate]));
  const max = input.maxProposals ?? MAX_NARRATIVE_QUESTION_RESPONSE_PROPOSALS;
  const proposals = input.proposals.slice(0, max);
  const associations: NarrativeDialogueAssociation[] = [];
  let rejectedByAmbiguity = 0;

  for (const proposal of proposals) {
    const response = byId.get(proposal.responseCandidateId);
    if (!response || response.kind !== "response") {
      throw new Error("La propuesta debe referenciar un candidato de respuesta existente.");
    }
    const targets = proposal.questionOrRequestCandidateIds.map(id => byId.get(id));
    if (targets.some(target => !target || (target.kind !== "question" && target.kind !== "request"))) {
      throw new Error("La propuesta contiene una pregunta o solicitud inexistente o incompatible.");
    }
    const expectsRequest = proposal.relationKind === "responds-to-request" || proposal.relationKind === "refuses-request";
    if (targets.some(target => expectsRequest ? target!.kind !== "request" : target!.kind !== "question")) {
      throw new Error("El tipo de relación no es compatible con el tipo de candidato de origen.");
    }
    if (targets.some(target => target!.projectId !== response.projectId ||
        target!.documentId !== response.documentId || target!.revision !== response.revision)) {
      throw new Error("No se permiten asociaciones entre documentos o revisiones diferentes.");
    }
    const ambiguous = targets.length !== 1;
    if (ambiguous) rejectedByAmbiguity++;
    associations.push({
      proposalId: proposal.id,
      status: ambiguous ? "ambiguous" : "associated",
      relationKind: proposal.relationKind,
      provenance: proposal.provenance,
      responseCandidateId: response.id,
      questionOrRequestCandidateIds: [...proposal.questionOrRequestCandidateIds],
      ...(!ambiguous ? { questionOrRequestCandidateId: targets[0]!.id } : {}),
      evidence: { ...proposal.evidence },
      semanticSufficiency: "not-assessed",
      fulfillmentStatus: "not-assessed"
    });
  }

  return {
    associations,
    status: input.proposals.length > max ? "limit-reached" : "complete",
    processedProposals: proposals.length,
    rejectedByAmbiguity
  };
}
