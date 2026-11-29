/**
 * Resuelve los participantes explícitos de preguntas, solicitudes y respuestas.
 *
 * Consume candidatos de intervención y segmentos de diálogo ya descubiertos.
 * No crea turnos, no deduce identidades por alternancia y no confunde emisor
 * con destinatario. Los resultados son asignaciones candidatas revisables.
 */
import type { NarrativeEntity, TextEvidence } from "./narrative-knowledge";
import type { NarrativeDialogueSegmentCandidate } from "./narrative-dialogue-speaker-discovery";
import type { NarrativeQuestionResponseCandidate } from "./narrative-question-response-discovery";

export interface NarrativeDialogueParticipantCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly role: "speaker" | "addressee";
  readonly nameEvidence: TextEvidence;
  readonly speechVerbEvidence?: TextEvidence;
}

export interface NarrativeDialogueParticipantReferenceCandidate {
  readonly role: "speaker" | "addressee";
  readonly pronoun: string;
  readonly evidence: TextEvidence;
  readonly resolutionStatus: "unresolved";
}

export interface NarrativeDialogueParticipantAssignment {
  readonly id: string;
  readonly interventionCandidateId: string;
  readonly interventionKind: "question" | "request" | "response";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly dialogueSegmentIds: readonly string[];
  readonly speakerCandidates: readonly NarrativeDialogueParticipantCandidate[];
  readonly addresseeCandidates: readonly NarrativeDialogueParticipantCandidate[];
  readonly unresolvedPronounReferences: readonly NarrativeDialogueParticipantReferenceCandidate[];
  readonly speakerStatus: "explicit-single" | "narrator-reported" | "ambiguous" | "unresolved" | "not-dialogue";
  readonly addresseeStatus: "explicit-single" | "narrator-reported" | "ambiguous" | "unresolved" | "not-dialogue";
  readonly participantSource: "direct-dialogue" | "narrator-reported" | "unresolved";
  readonly reviewStatus: "candidate";
}

export interface NarrativeDialogueParticipantResolutionInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly interventions: readonly NarrativeQuestionResponseCandidate[];
  readonly dialogueSegments: readonly NarrativeDialogueSegmentCandidate[];
  readonly entities: readonly NarrativeEntity[];
  readonly baseOffset?: number;
  readonly maxAssignments?: number;
}

export interface NarrativeDialogueParticipantResolutionResult {
  readonly assignments: readonly NarrativeDialogueParticipantAssignment[];
  readonly status: "complete" | "limit-reached";
  readonly processedInterventions: number;
}

export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_INTERVENTIONS = 5_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_SEGMENTS = 5_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ENTITIES = 10_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS = 5_000;

function validateEvidence(evidence: TextEvidence, input: NarrativeDialogueParticipantResolutionInput, base: number): void {
  const start = evidence?.start - base;
  const end = evidence?.end - base;
  if (!evidence || evidence.status === "stale" || evidence.documentId !== input.documentId ||
      evidence.revision !== input.revision || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end < start || end > input.text.length ||
      input.text.slice(start, end) !== evidence.excerpt || !evidence.excerpt.length) {
    throw new Error("La evidencia de participantes no coincide con el texto de la revisión vigente.");
  }
}

function validate(input: NarrativeDialogueParticipantResolutionInput): void {
  const max = input?.maxAssignments ?? MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS;
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TEXT_UNITS ||
      !Array.isArray(input.interventions) || input.interventions.length > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_INTERVENTIONS ||
      !Array.isArray(input.dialogueSegments) || input.dialogueSegments.length > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_SEGMENTS ||
      !Array.isArray(input.entities) || input.entities.length > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ENTITIES ||
      !Number.isSafeInteger(max) || max < 1 || max > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
        input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para resolver participantes de intervenciones narrativas.");
  }
  const base = input.baseOffset ?? 0;
  const interventionIds = new Set<string>();
  for (const item of input.interventions) {
    if (!item || !item.id || interventionIds.has(item.id) || item.projectId !== input.projectId ||
        item.documentId !== input.documentId || item.revision !== input.revision) {
      throw new Error("Intervención duplicada o ajena al proyecto, documento o revisión.");
    }
    interventionIds.add(item.id);
    validateEvidence(item.evidence, input, base);
    validateEvidence(item.triggerEvidence, input, base);
  }
  const segmentIds = new Set<string>();
  for (const segment of input.dialogueSegments) {
    if (!segment || !segment.id || segmentIds.has(segment.id) || segment.projectId !== input.projectId ||
        segment.documentId !== input.documentId || segment.revision !== input.revision) {
      throw new Error("Segmento de diálogo duplicado o ajeno al proyecto, documento o revisión.");
    }
    segmentIds.add(segment.id);
    validateEvidence(segment.utteranceEvidence, input, base);
    validateEvidence(segment.segmentEvidence, input, base);
    if (segment.attributionEvidence) validateEvidence(segment.attributionEvidence, input, base);
    for (const speaker of segment.speakerCandidates) {
      validateEvidence(speaker.nameEvidence, input, base);
      validateEvidence(speaker.speechVerbEvidence, input, base);
    }
  }
  const entityIds = new Set<string>();
  for (const entity of input.entities) {
    if (!entity || entity.projectId !== input.projectId || !entity.id || entityIds.has(entity.id) ||
        typeof entity.canonicalName !== "string" || !entity.canonicalName.trim() ||
        !Array.isArray(entity.aliases) || entity.aliases.some((alias: string) => typeof alias !== "string" || !alias.trim())) {
      throw new Error("Las entidades deben ser únicas, válidas y del mismo proyecto.");
    }
    entityIds.add(entity.id);
  }
  const entitiesById = new Map(input.entities.map(entity => [entity.id, entity]));
  for (const segment of input.dialogueSegments) {
    for (const speaker of segment.speakerCandidates) {
      const entity = entitiesById.get(speaker.entityId);
      if (!entity || entity.kind !== "character" || speaker.entityKind !== entity.kind ||
          ![entity.canonicalName, ...entity.aliases].includes(speaker.nameEvidence.excerpt)) {
        throw new Error("El hablante debe corresponder a una entidad-personaje y a un nombre explícito del proyecto.");
      }
    }
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}

function addresseeCandidates(
  segment: NarrativeDialogueSegmentCandidate,
  entities: readonly NarrativeEntity[]
): NarrativeDialogueParticipantCandidate[] {
  const attribution = segment.attributionEvidence;
  if (!attribution) return [];
  const characters = attribution.excerpt.split("");
  const utteranceStart = Math.max(0, segment.utteranceEvidence.start - attribution.start);
  const utteranceEnd = Math.min(characters.length, segment.utteranceEvidence.end - attribution.start);
  for (let offset = utteranceStart; offset < utteranceEnd; offset++) characters[offset] = " ";
  // Names inside the quoted words are not addressees of the surrounding speech tag.
  const text = characters.join("");
  const speechVerb = /(?<![\p{L}\p{M}\p{N}_])(?:pregunt(?:ó|aba|aron|a|an)|pid(?:ió|ieron|e|en)|solicit(?:ó|aron|aba|aban)|rog(?:ó|aron|aba|aban)|suplic(?:ó|aron|aba|aban)|orden(?:ó|aron|aba|aban)|mand(?:ó|aron|aba|aban)|instruy(?:ó|eron)|respond(?:ió|ía|ieron|e|en)|contest(?:ó|aba|aron|a|an)|dij(?:o|eron)|asked|answered|replied|responded|pergunt(?:ou|ava|aram)|respondeu)(?![\p{L}\p{M}\p{N}_])/iu.exec(text);
  if (!speechVerb) return [];
  const found: NarrativeDialogueParticipantCandidate[] = [];
  for (const entity of entities) {
    if (entity.kind !== "character") continue;
    const names = [entity.canonicalName, ...entity.aliases].filter(name => typeof name === "string" && name.trim());
    let chosen: { start: number; end: number; excerpt: string } | undefined;
    for (const name of names) {
      const expression = new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])(?:a|para|hacia)\\s+(" +
        escapeRegExp(name) + ")(?![\\p{L}\\p{M}\\p{N}_])", "giu");
      const match = expression.exec(text);
      if (match) {
        const start = match.index + match[0].lastIndexOf(match[1]!);
        chosen = { start, end: start + match[1]!.length, excerpt: match[1]! };
        break;
      }
    }
    if (chosen) {
      found.push({
        entityId: entity.id, entityKind: entity.kind, role: "addressee",
        nameEvidence: {
          documentId: attribution.documentId, revision: attribution.revision,
          start: attribution.start + chosen.start, end: attribution.start + chosen.end,
          excerpt: chosen.excerpt
        },
        speechVerbEvidence: {
          documentId: attribution.documentId, revision: attribution.revision,
          start: attribution.start + speechVerb.index!, end: attribution.start + speechVerb.index! + speechVerb[0].length,
          excerpt: speechVerb[0]
        }
      });
    }
  }
  return [...new Map(found.map(item => [item.entityId, item])).values()];
}


interface ReportedParticipantResolution {
  readonly speakers: readonly NarrativeDialogueParticipantCandidate[];
  readonly addressees: readonly NarrativeDialogueParticipantCandidate[];
  readonly hasExplicitReportingVerb: boolean;
}

const REPORTED_SPEECH_VERB_SOURCE =
  "(?:pregunt(?:ó|aba|aron|a|an)|pid(?:ió|ieron|e|en)|solicit(?:ó|aron|aba|aban)|rog(?:ó|aron|aba|aban)|suplic(?:ó|aron|aba|aban)|orden(?:ó|aron|aba|aban)|mand(?:ó|aron|aba|aban)|instruy(?:ó|eron)|respond(?:ió|ía|ieron|e|en)|contest(?:ó|aba|aron|a|an)|replic(?:ó|aron|aba|aban|a|an)|answered|replied|responded|asked|requested|ordered|commanded|pergunt(?:ou|ava|aram)|pediu|solicitou|respondeu|responderam)";

function reportedParticipants(
  intervention: NarrativeQuestionResponseCandidate,
  entities: readonly NarrativeEntity[]
): ReportedParticipantResolution {
  const excerpt = intervention.evidence.excerpt;
  const triggerStart = intervention.triggerEvidence.start - intervention.evidence.start;
  const triggerEnd = intervention.triggerEvidence.end - intervention.evidence.start;
  const verbExpression = new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])" +
    REPORTED_SPEECH_VERB_SOURCE + "(?![\\p{L}\\p{M}\\p{N}_])", "giu");
  const verbMatch = [...excerpt.matchAll(verbExpression)].find(match =>
    match.index! < triggerEnd && triggerStart < match.index! + match[0].length
  );
  if (!verbMatch) return { speakers: [], addressees: [], hasExplicitReportingVerb: false };
  const verbStart = verbMatch.index!;
  const verbEnd = verbStart + verbMatch[0].length;
  const beforeVerb = excerpt.slice(0, verbStart);
  const afterVerb = excerpt.slice(verbEnd);
  const speakers: NarrativeDialogueParticipantCandidate[] = [];
  const addressees: NarrativeDialogueParticipantCandidate[] = [];
  for (const entity of entities) {
    if (entity.kind !== "character") continue;
    for (const name of [entity.canonicalName, ...entity.aliases]) {
      if (typeof name !== "string" || !name.trim()) continue;
      const escaped = escapeRegExp(name);
      const speakerExpression = new RegExp(
        "(?:^|[^\\p{L}\\p{M}\\p{N}_])(" + escaped +
        ")(?:\\s+(?:le|les|him|her|them))?\\s*$", "iu"
      );
      const speakerMatch = speakerExpression.exec(beforeVerb);
      if (speakerMatch) {
        const nameStart = speakerMatch.index + speakerMatch[0].lastIndexOf(speakerMatch[1]!);
        const preceding = beforeVerb.slice(Math.max(0, nameStart - 12), nameStart);
        if (!/\b(?:a|para|hacia|y|e|and|und|et)\s+$/iu.test(preceding)) {
          speakers.push({
            entityId: entity.id, entityKind: entity.kind, role: "speaker",
            nameEvidence: {
              documentId: intervention.documentId, revision: intervention.revision,
              start: intervention.evidence.start + nameStart,
              end: intervention.evidence.start + nameStart + speakerMatch[1]!.length,
              excerpt: speakerMatch[1]!
            },
            speechVerbEvidence: {
              documentId: intervention.documentId, revision: intervention.revision,
              start: intervention.evidence.start + verbStart,
              end: intervention.evidence.start + verbEnd,
              excerpt: verbMatch[0]
            }
          });
        }
      }
      const addresseeExpression = new RegExp(
        "^\\s+(?:a|para|hacia)\\s+(" + escaped +
        ")(?![\\p{L}\\p{M}\\p{N}_])", "iu"
      );
      const addresseeMatch = addresseeExpression.exec(afterVerb);
      if (addresseeMatch) {
        const nameStart = verbEnd + addresseeMatch.index + addresseeMatch[0].lastIndexOf(addresseeMatch[1]!);
        addressees.push({
          entityId: entity.id, entityKind: entity.kind, role: "addressee",
          nameEvidence: {
            documentId: intervention.documentId, revision: intervention.revision,
            start: intervention.evidence.start + nameStart,
            end: intervention.evidence.start + nameStart + addresseeMatch[1]!.length,
            excerpt: addresseeMatch[1]!
          },
          speechVerbEvidence: {
            documentId: intervention.documentId, revision: intervention.revision,
            start: intervention.evidence.start + verbStart,
            end: intervention.evidence.start + verbEnd,
            excerpt: verbMatch[0]
          }
        });
      }
    }
  }
  return {
    speakers: [...new Map(speakers.map(item => [item.entityId, item])).values()],
    addressees: [...new Map(addressees.map(item => [item.entityId, item])).values()],
    hasExplicitReportingVerb: true
  };
}


function vocativeAddresseeCandidates(
  segment: NarrativeDialogueSegmentCandidate,
  entities: readonly NarrativeEntity[]
): NarrativeDialogueParticipantCandidate[] {
  const utterance = segment.utteranceEvidence;
  const found: NarrativeDialogueParticipantCandidate[] = [];
  for (const entity of entities) {
    if (entity.kind !== "character") continue;
    for (const name of [entity.canonicalName, ...entity.aliases]) {
      if (typeof name !== "string" || !name.trim()) continue;
      const expression = new RegExp("^\\s*(" + escapeRegExp(name) + ")(?=\\s*[,!:])", "iu");
      const match = expression.exec(utterance.excerpt);
      if (!match) continue;
      const start = utterance.start + match.index + match[0].indexOf(match[1]!);
      found.push({
        entityId: entity.id, entityKind: entity.kind, role: "addressee",
        nameEvidence: {
          documentId: utterance.documentId, revision: utterance.revision,
          start, end: start + match[1]!.length, excerpt: match[1]!
        }
      });
      break;
    }
  }
  return [...new Map(found.map(item => [item.entityId, item])).values()];
}

function unresolvedPronounReferences(
  intervention: NarrativeQuestionResponseCandidate
): NarrativeDialogueParticipantReferenceCandidate[] {
  const excerpt = intervention.evidence.excerpt;
  const triggerStart = intervention.triggerEvidence.start - intervention.evidence.start;
  const triggerEnd = intervention.triggerEvidence.end - intervention.evidence.start;
  const verbs = new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])" + REPORTED_SPEECH_VERB_SOURCE +
    "(?![\\p{L}\\p{M}\\p{N}_])", "giu");
  const verb = [...excerpt.matchAll(verbs)].find(match =>
    match.index! < triggerEnd && triggerStart < match.index! + match[0].length
  );
  if (!verb) return [];
  const before = excerpt.slice(Math.max(0, verb.index! - 48), verb.index!);
  const after = excerpt.slice(verb.index! + verb[0].length, verb.index! + verb[0].length + 48);
  const refs: NarrativeDialogueParticipantReferenceCandidate[] = [];
  const add = (role: "speaker" | "addressee", match: RegExpExecArray | null, base: number) => {
    if (!match) return;
    const offset = base + match.index + match[0].lastIndexOf(match[1]!);
    refs.push({
      role, pronoun: match[1]!,
      evidence: {
        documentId: intervention.documentId, revision: intervention.revision,
        start: intervention.evidence.start + offset,
        end: intervention.evidence.start + offset + match[1]!.length,
        excerpt: match[1]!
      },
      resolutionStatus: "unresolved"
    });
  };
  add("speaker", /(?:^|[^\p{L}\p{M}\p{N}_])(él|ella|ellos|ellas|ele|ela|eles|elas|he|she|they)\s*$/iu.exec(before), Math.max(0, verb.index! - 48));
  add("addressee", /(?:^|[^\p{L}\p{M}\p{N}_])(le|les|lhe|lhes|him|her|them)\s*$/iu.exec(before), Math.max(0, verb.index! - 48));
  add("addressee", /^\s*(?:a|para|hacia)\s+(él|ella|ellos|ellas|ele|ela|eles|elas|him|her|them)(?![\p{L}\p{M}\p{N}_])/iu.exec(after),
    verb.index! + verb[0].length);
  return refs;
}

function status(count: number): "explicit-single" | "ambiguous" | "unresolved" {
  return count === 1 ? "explicit-single" : count > 1 ? "ambiguous" : "unresolved";
}

/**
 * Alinea cada intervención con un segmento solo cuando sus rangos de evidencia
 * se solapan. Si más de un segmento puede explicarla, conserva la ambigüedad.
 */
export function resolveNarrativeDialogueParticipants(
  input: NarrativeDialogueParticipantResolutionInput
): NarrativeDialogueParticipantResolutionResult {
  validate(input);
  const max = input.maxAssignments ?? MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS;
  const assignments: NarrativeDialogueParticipantAssignment[] = [];
  const processed = input.interventions.slice(0, max);
  for (const intervention of processed) {
    const start = intervention.evidence.start;
    const end = intervention.evidence.end;
    const matched = input.dialogueSegments.filter(segment => {
      const trigger = intervention.triggerEvidence;
      const triggerInUtterance = trigger.start >= segment.utteranceEvidence.start &&
        trigger.end <= segment.utteranceEvidence.end;
      const triggerInAttribution = segment.attributionEvidence !== undefined &&
        trigger.start >= segment.attributionEvidence.start && trigger.end <= segment.attributionEvidence.end;
      // Questions must be inside the spoken words. Request/response markers may
      // be in an explicit attribution tag, but a nearby quote is not enough.
      const overlapsUtterance = segment.utteranceEvidence.start < end && start < segment.utteranceEvidence.end;
      if (intervention.kind === "response") return triggerInAttribution && overlapsUtterance;
      if (intervention.kind === "request") return triggerInUtterance || (triggerInAttribution && overlapsUtterance);
      return triggerInUtterance;
    });
    const triggerInsideAnyUtterance = input.dialogueSegments.some(segment =>
      intervention.triggerEvidence.start >= segment.utteranceEvidence.start &&
      intervention.triggerEvidence.end <= segment.utteranceEvidence.end
    );
    const reported = matched.length === 0 && !triggerInsideAnyUtterance
      ? reportedParticipants(intervention, input.entities)
      : { speakers: [], addressees: [], hasExplicitReportingVerb: false };
    const speakers = matched.length > 0
      ? [...new Map(matched.flatMap(segment => segment.speakerCandidates.map(candidate => ({
          entityId: candidate.entityId, entityKind: candidate.entityKind, role: "speaker" as const,
          nameEvidence: candidate.nameEvidence, speechVerbEvidence: candidate.speechVerbEvidence
        }))).map(item => [item.entityId, item])).values()]
      : reported.speakers;
    const vocatives = matched.length > 0
      ? matched.flatMap(segment => vocativeAddresseeCandidates(segment, input.entities))
      : [];
    const addressees = [...new Map([
      ...(matched.length > 0
        ? matched.flatMap(segment => addresseeCandidates(segment, input.entities))
        : reported.addressees),
      ...vocatives
    ].map(item => [item.entityId, item])).values()];
    const pronounReferences = matched.length === 0 && !triggerInsideAnyUtterance
      ? unresolvedPronounReferences(intervention) : [];
    const hasDialogue = matched.length > 0;
    const hasReportedAttribution = !hasDialogue && reported.hasExplicitReportingVerb;
    assignments.push({
      id: "dialogue-participants:" + intervention.id,
      interventionCandidateId: intervention.id,
      interventionKind: intervention.kind,
      projectId: input.projectId, documentId: input.documentId, revision: input.revision,
      dialogueSegmentIds: matched.map(segment => segment.id),
      speakerCandidates: speakers,
      addresseeCandidates: addressees,
      unresolvedPronounReferences: pronounReferences,
      speakerStatus: hasDialogue
        ? matched.length > 1 ? "ambiguous" : status(speakers.length)
        : speakers.length === 1 ? "narrator-reported" : speakers.length > 1 ? "ambiguous" : hasReportedAttribution ? "unresolved" : "not-dialogue",
      addresseeStatus: hasDialogue
        ? matched.length > 1 ? "ambiguous" : status(addressees.length)
        : addressees.length === 1 ? "narrator-reported" : addressees.length > 1 ? "ambiguous" : hasReportedAttribution ? "unresolved" : "not-dialogue",
      participantSource: hasDialogue ? "direct-dialogue" : hasReportedAttribution ? "narrator-reported" : "unresolved",
      reviewStatus: "candidate"
    });
  }
  return {
    assignments,
    status: input.interventions.length > max ? "limit-reached" : "complete",
    processedInterventions: processed.length
  };
}
