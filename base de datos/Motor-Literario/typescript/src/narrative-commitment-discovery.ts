/**
 * Descubrimiento de actos de compromiso y habla prospectiva explícitos.
 *
 * Reconoce señales léxicas en español, inglés y portugués. Los participantes
 * se resuelven solo contra entidades de personaje conocidas y solo cuando la
 * evidencia local permite una asociación inequívoca. No interpreta promesas
 * como hechos cumplidos ni ejecuta inferencias de resolución.
 */
import type { NarrativeEntity, TextEvidence } from "./narrative-knowledge";

export type NarrativeCommitmentKind =
  | "promise"
  | "vow"
  | "threat"
  | "warning"
  | "offer"
  | "commitment";

export type NarrativeParticipantResolution =
  | "resolved"
  | "ambiguous"
  | "unresolved";

export interface NarrativeCommitmentParticipant {
  readonly entityId?: string;
  readonly resolution: NarrativeParticipantResolution;
  readonly evidence?: TextEvidence;
  readonly candidateEntityIds: readonly string[];
}

export interface NarrativeCommitmentCandidate {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly kind: NarrativeCommitmentKind;
  readonly speechAct: string;
  readonly speaker: NarrativeCommitmentParticipant;
  readonly addressee: NarrativeCommitmentParticipant;
  readonly contentEvidence?: TextEvidence;
  readonly conditionEvidence?: TextEvidence;
  readonly polarity: "affirmed" | "negated";
  readonly polarityEvidence?: TextEvidence;
  readonly modality: "explicit-commitment" | "conditional" | "negated";
  readonly epistemicFrame: "narrator-reported" | "direct-quote-or-dialogue" | "uncertain";
  readonly evidence: TextEvidence;
  readonly confidence: "medium" | "low";
  readonly reviewStatus: "candidate";
}

export interface NarrativeCommitmentDiscoveryInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly entities: readonly NarrativeEntity[];
  readonly baseOffset?: number;
}

export const MAX_NARRATIVE_COMMITMENT_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_COMMITMENT_ENTITIES = 10_000;
export const MAX_NARRATIVE_COMMITMENT_ALIASES = 100;
export const MAX_NARRATIVE_COMMITMENT_CANDIDATES = 500;
export const MAX_NARRATIVE_COMMITMENT_NAME_LENGTH = 256;
export const MAX_NARRATIVE_COMMITMENT_SEGMENTS = 30_000;

interface Pattern {
  readonly kind: NarrativeCommitmentKind;
  readonly expression: RegExp;
}

const SPEECH_ATTRIBUTION = /(?<![\p{L}\p{M}\p{N}_])(?:dijo|dice|decía|afirmó|afirma|aseguró|asegura|respondió|responde|declaró|declaraba|anunció|anuncia|confesó|confiesa|said|says|told|replied|answered|disse|diz|afirmou|respondeu|falou)(?![\p{L}\p{M}\p{N}_])/giu;

const PATTERNS: readonly Pattern[] = [
  { kind: "promise", expression: /(?<![\p{L}\p{M}\p{N}_])(?:prometi[oó]|promet(?:e|o|ía|er[aá]|er[ií]a|eremos|erán)|promised|promise[sd]?|prometeu|prometo|prometia|prometer[aá]|prometeria)(?![\p{L}\p{M}\p{N}_])/iu },
  { kind: "vow", expression: /(?<![\p{L}\p{M}\p{N}_])(?:jur[oó]|jur(?:a|e|o|aba|ar[aá]|ar[ií]a)|swore|swear|vow(?:ed|s)?|jurou|juro|jurava|jurar[aá]|juraria)(?![\p{L}\p{M}\p{N}_])/iu },
  { kind: "threat", expression: /(?<![\p{L}\p{M}\p{N}_])(?:amenaz[oó]|amenaz(?:a|e|o|aba|ar[aá]|ar[ií]a)|threatened|threaten(?:s)?|ameaçou|amea[cç]a|amea[cç]ava|amea[cç]ar[aá]|amea[cç]aria)(?![\p{L}\p{M}\p{N}_])/iu },
  { kind: "warning", expression: /(?<![\p{L}\p{M}\p{N}_])(?:advirti[oó]|advert(?:ir|ía|ir[aá]|ir[ií]a)|avis[oó]|avis(?:a|e|o|aba)|warned|warn(?:s|ed)?|alerted|alert(?:s|ed)?|avisou|avisa|avisava|alertou|alerta)(?![\p{L}\p{M}\p{N}_])/iu },
  { kind: "offer", expression: /(?<![\p{L}\p{M}\p{N}_])(?:ofreci[oó]|ofrec(?:e|ió|ía|er|er[aá]|er[ií]a)|ofert[oó]|offer(?:ed|s)?|offered|offer|ofereceu|oferece|oferecia|oferecer[aá])(?![\p{L}\p{M}\p{N}_])/iu },
  { kind: "commitment", expression: /(?<![\p{L}\p{M}\p{N}_])(?:se\s+comprometi[oó]|me\s+comprometo|se\s+compromete|se\s+compromet[ií]a|committed\s+to|commit(?:s)?\s+to|comprometeu-se|comprometo-me|compromete-se|comprometia-se)(?![\p{L}\p{M}\p{N}_])/iu }
];

interface Span { readonly start: number; readonly end: number; }

export interface NarrativeCommitmentDiscoveryResult {
  readonly candidates: readonly NarrativeCommitmentCandidate[];
  readonly status: "complete" | "limit-reached";
  readonly scannedSegments: number;
}

function splitSentences(text: string): { spans: readonly Span[]; truncated: boolean } {
  const spans: Span[] = [];
  for (const line of text.matchAll(/[^\n]+/gu)) {
    const expression = /[^.!?]+(?:[.!?]+|$)/gu;
    for (const sentence of line[0].matchAll(expression)) {
      const leading = sentence[0].search(/\S/u);
      const end = sentence[0].trimEnd().length;
      if (leading < 0 || end <= leading) continue;
      spans.push({
        start: line.index + sentence.index + leading,
        end: line.index + sentence.index + end
      });
      if (spans.length >= MAX_NARRATIVE_COMMITMENT_SEGMENTS) {
        return { spans, truncated: true };
      }
    }
  }
  return { spans, truncated: false };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function nameOccurrences(
  sentence: string,
  entities: readonly NarrativeEntity[]
): { entityId: string; start: number; end: number; excerpt: string }[] {
  const occurrences: { entityId: string; start: number; end: number; excerpt: string }[] = [];
  for (const entity of entities) {
    if (entity.kind !== "character") continue;
    const names = [...new Set([entity.canonicalName, ...entity.aliases])];
    for (const name of names) {
      if (!name.trim()) continue;
      const expression = new RegExp(
        "(?<![\\p{L}\\p{M}\\p{N}_])" + escapeRegExp(name) +
        "(?![\\p{L}\\p{M}\\p{N}_])", "giu"
      );
      for (const match of sentence.matchAll(expression)) {
        occurrences.push({
          entityId: entity.id, start: match.index!,
          end: match.index! + match[0].length, excerpt: match[0]
        });
      }
    }
  }
  return occurrences.sort((a,b) => a.start-b.start || a.end-b.end || a.entityId.localeCompare(b.entityId));
}

function participant(
  candidates: readonly { entityId: string; start: number; end: number; excerpt: string }[],
  input: NarrativeCommitmentDiscoveryInput,
  sentenceStart: number,
  base: number
): NarrativeCommitmentParticipant {
  const ids = [...new Set(candidates.map(item => item.entityId))];
  if (ids.length !== 1) {
    return { resolution: ids.length ? "ambiguous" : "unresolved", candidateEntityIds: ids };
  }
  const id = ids[0]!;
  const matching = candidates.filter(item => item.entityId === id);
  const occurrence = matching[matching.length - 1]!;
  return {
    entityId: id,
    resolution: "resolved",
    candidateEntityIds: ids,
    evidence: {
      documentId: input.documentId,
      revision: input.revision,
      start: base + sentenceStart + occurrence.start,
      end: base + sentenceStart + occurrence.end,
      excerpt: occurrence.excerpt
    }
  };
}

function makeEvidence(
  input: NarrativeCommitmentDiscoveryInput,
  start: number,
  end: number,
  excerpt: string,
  base: number
): TextEvidence {
  return {
    documentId: input.documentId,
    revision: input.revision,
    start: base + start,
    end: base + end,
    excerpt
  };
}

function validate(input: NarrativeCommitmentDiscoveryInput): void {
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" ||
      input.text.length > MAX_NARRATIVE_COMMITMENT_TEXT_UNITS ||
      !Array.isArray(input.entities) ||
      input.entities.length > MAX_NARRATIVE_COMMITMENT_ENTITIES ||
      (input.baseOffset !== undefined &&
        (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
          input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para descubrir compromisos narrativos.");
  }
  const ids = new Set<string>();
  for (const entity of input.entities) {
    if (!entity || entity.projectId !== input.projectId ||
        typeof entity.id !== "string" || !entity.id.trim() || ids.has(entity.id) ||
        typeof entity.kind !== "string" ||
        typeof entity.canonicalName !== "string" || !entity.canonicalName.trim() ||
        entity.canonicalName.length > MAX_NARRATIVE_COMMITMENT_NAME_LENGTH ||
        !Array.isArray(entity.aliases) ||
        entity.aliases.length > MAX_NARRATIVE_COMMITMENT_ALIASES ||
        entity.aliases.some((alias: string) => typeof alias !== "string" || !alias.trim() ||
          alias.length > MAX_NARRATIVE_COMMITMENT_NAME_LENGTH)) {
      throw new Error("Las entidades deben ser válidas, únicas y pertenecer al proyecto.");
    }
    ids.add(entity.id);
  }
}

export function discoverNarrativeCommitments(
  input: NarrativeCommitmentDiscoveryInput
): NarrativeCommitmentDiscoveryResult {
  validate(input);
  const base = input.baseOffset ?? 0;
  const candidates = new Map<string, NarrativeCommitmentCandidate>();
  const segmentation = splitSentences(input.text);

  for (const span of segmentation.spans) {
    const sentence = input.text.slice(span.start, span.end);
    const mentions = nameOccurrences(sentence, input.entities);
    for (const pattern of PATTERNS) {
      pattern.expression.lastIndex = 0;
      const match = pattern.expression.exec(sentence);
      if (!match) continue;
      const markerStart = match.index;
      const markerEnd = markerStart + match[0].length;
      const before = mentions.filter(item => item.end <= markerStart);
      let attribution: RegExpExecArray | null = null;
      SPEECH_ATTRIBUTION.lastIndex = 0;
      for (const signal of sentence.matchAll(SPEECH_ATTRIBUTION)) {
        if (signal.index! >= markerStart) break;
        attribution = signal as RegExpExecArray;
      }
      const speakerAnchor = attribution?.index ?? markerStart;
      const anchoredMentions = before.filter(item => item.end <= speakerAnchor);
      const nearestEnd = anchoredMentions.length
        ? Math.max(...anchoredMentions.map(item => item.end)) : -1;
      const nearestSpeakerMentions = anchoredMentions.filter(item => item.end === nearestEnd);
      const speaker = participant(nearestSpeakerMentions, input, span.start, base);

      const after = mentions.filter(item => item.start >= markerEnd);
      const addresseeCue = /^(?:\s|[,;:—–-])*(?:a|para|to|for|para)\s+/iu.exec(sentence.slice(markerEnd));
      let addresseeCandidates: typeof mentions = [];
      if (addresseeCue) {
        const cueEnd = markerEnd + addresseeCue[0].length;
        const next = after.filter(item => item.start >= cueEnd);
        if (next.length) {
          const firstStart = Math.min(...next.map(item => item.start));
          addresseeCandidates = next.filter(item => item.start === firstStart);
        }
      }
      if (!addresseeCandidates.length && attribution) {
        const attributionEnd = attribution.index! + attribution[0].length;
        const reportedRecipients = mentions.filter(item =>
          item.start > attributionEnd && item.end <= markerStart &&
          /\ba\s+(?:el\s+)?$/iu.test(sentence.slice(attributionEnd, item.start))
        );
        if (reportedRecipients.length) {
          const firstRecipientStart = Math.min(...reportedRecipients.map(item => item.start));
          addresseeCandidates = reportedRecipients.filter(item => item.start === firstRecipientStart);
        }
      }
      const addressee = participant(addresseeCandidates, input, span.start, base);

      const recipientEnd = addresseeCandidates.some(item => item.start < markerStart)
        ? markerEnd
        : addresseeCandidates.length
          ? Math.max(...addresseeCandidates.map(item => item.end))
          : markerEnd;
      const connector = /^(?:\s|[,;:—–-])*(?:que|that|to|a|con|with|de)\s+/iu.exec(sentence.slice(recipientEnd));
      const contentStart = recipientEnd + (connector?.[0].length ?? 0);
      const contentRaw = sentence.slice(contentStart);
      const contentLeading = contentRaw.search(/\S/u);
      const content = contentLeading >= 0 ? contentRaw.slice(contentLeading).trimEnd() : "";
      const contentEvidence = content
        ? makeEvidence(input, span.start + contentStart + contentLeading,
            span.start + contentStart + contentLeading + content.length, content, base)
        : undefined;

      const conditionExpression = /(?<![\p{L}\p{M}\p{N}_])(?:siempre\s+que|a\s+menos\s+que|con\s+tal\s+de\s+que|si|unless|provided\s+that|if|a\s+menos\s+que|desde\s+que)(?![\p{L}\p{M}\p{N}_])/iu;
      const conditionMatch = contentEvidence
        ? conditionExpression.exec(content) : null;
      const conditionEvidence = conditionMatch
        ? makeEvidence(input,
            span.start + contentStart + contentLeading + conditionMatch.index,
            span.start + contentStart + contentLeading + conditionMatch.index + conditionMatch[0].length,
            conditionMatch[0], base)
        : undefined;

      const prefix = sentence.slice(Math.max(0, markerStart - 30), markerStart);
      const negation = /(?:\bno\s+|\bnunca\s+|\bjam[aá]s\s+)$/iu.exec(prefix);
      const polarity = negation ? "negated" : "affirmed";
      const negationText = negation?.[0].trim();
      const negationLeading = negation && negationText ? negation[0].indexOf(negationText) : 0;
      const polarityEvidence = negation && negationText
        ? makeEvidence(input,
            span.start + markerStart - negation[0].length + negationLeading,
            span.start + markerStart - negation[0].length + negationLeading + negationText.length,
            negationText, base)
        : undefined;
      const dialogue = /[«»“”"—–]/u.test(sentence);
      const modality = polarity === "negated" ? "negated" :
        conditionEvidence ? "conditional" : "explicit-commitment";
      const evidence = makeEvidence(input, span.start, span.end, sentence, base);
      const id = `commitment:${input.documentId}:${base + span.start}:${pattern.kind}:${markerStart}`;
      candidates.set(id, {
        id, projectId: input.projectId, documentId: input.documentId,
        revision: input.revision, kind: pattern.kind, speechAct: match[0],
        speaker, addressee, ...(contentEvidence ? { contentEvidence } : {}),
        ...(conditionEvidence ? { conditionEvidence } : {}),
        polarity, ...(polarityEvidence ? { polarityEvidence } : {}),
        modality,
        epistemicFrame: dialogue ? "direct-quote-or-dialogue" :
          speaker.resolution === "resolved" ? "narrator-reported" : "uncertain",
        evidence, confidence: speaker.resolution === "resolved" ? "medium" : "low",
        reviewStatus: "candidate"
      });
    }
  }

  const ordered = [...candidates.values()]
    .sort((a,b) => a.evidence.start-b.evidence.start ||
      a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));
  return {
    candidates: ordered.slice(0, MAX_NARRATIVE_COMMITMENT_CANDIDATES),
    status: segmentation.truncated ||
      ordered.length > MAX_NARRATIVE_COMMITMENT_CANDIDATES
      ? "limit-reached" : "complete",
    scannedSegments: segmentation.spans.length
  };
}
