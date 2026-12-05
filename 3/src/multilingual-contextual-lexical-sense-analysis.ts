import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { segmentMultilingualSentenceUnits } from "./multilingual-sentence-units.js";

export const MULTILINGUAL_CONTEXTUAL_LEXICAL_SENSE_ANALYSIS_VERSION = "0.1.0" as const;
export const MAX_CONTEXTUAL_LEXICAL_DRAFTS = 1_000;
export const MAX_CONTEXTUAL_SENSE_MATCHES = 50_000;

type Language = Exclude<EngineLanguage, "und">;
type CandidateStatus = "candidate" | "ambiguous" | "insufficient-evidence";

export interface ContextualLexicalSenseCandidate {
  readonly candidateId: string;
  readonly sourceEntryId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly lemma: string;
  readonly partOfSpeech: string;
  readonly glossEs: string;
  readonly semanticDomain: string;
  readonly contextDefinition: string;
  readonly evidence: TextEvidence;
  readonly contextEvidence: TextEvidence;
  readonly boundaryStatus: LiteralMatch["boundaryStatus"];
  readonly exampleContextMatchCount: number;
  readonly exampleContextMatches: readonly string[];
  readonly status: CandidateStatus;
  readonly reviewStatus: "pending-independent-native-review";
}

export interface PolysemySenseCandidate {
  readonly candidateId: string;
  readonly sourceEntryId: string;
  readonly groupId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly lemma: string;
  readonly surfaceForm: string;
  readonly exampleSurfaceForm: string;
  readonly senseId: string;
  readonly senseType: string;
  readonly senseLabelEs: string;
  readonly contextualCueLabel: string;
  readonly evidence: TextEvidence;
  readonly contextEvidence: TextEvidence;
  readonly boundaryStatus: LiteralMatch["boundaryStatus"];
  readonly discriminativeFeatures: readonly string[];
  readonly matchedContextFeatures: readonly string[];
  readonly normalizedContextScore: number | null;
  readonly status: CandidateStatus;
  readonly reviewStatus: "pending-independent-native-review";
}

export interface ContextualPolysemyGroup {
  readonly groupId: string;
  readonly evidence: TextEvidence;
  readonly candidates: readonly PolysemySenseCandidate[];
  readonly preferredSenseId: string | null;
  readonly selectionStatus:
    | "unique-contextual-preference-candidate"
    | "ambiguous-contextual-sense"
    | "insufficient-context-evidence";
  readonly status: "candidate-only-not-confirmed";
}

export interface ContextualLexicalHumanReviewTask {
  readonly taskId: string;
  readonly responseId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly phenomenon: "contextual-lexical-sense" | "contextual-polysemy";
  readonly evidence: TextEvidence;
  readonly requiredReviewers: 2;
  readonly requiresDistinctReviewers: true;
  readonly requiresAdjudicatorOnDisagreement: true;
  readonly requiredQualityDimensions: readonly ("grammar" | "lexicalFit" | "naturalness" | "pragmatics" | "regionalFit")[];
  readonly status: "awaiting-two-independent-competent-native-reviews";
  readonly goldStatus: "not-gold";
  readonly admittedToProduct: false;
}

export interface MultilingualContextualLexicalSenseAnalysisReport {
  readonly version: typeof MULTILINGUAL_CONTEXTUAL_LEXICAL_SENSE_ANALYSIS_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Language;
  readonly variantTag: string;
  readonly productionEligible: false;
  readonly sourceProvenance: "project-authored-original-drafts-pending-review";
  readonly lexicalSenseCandidates: readonly ContextualLexicalSenseCandidate[];
  readonly polysemyGroups: readonly ContextualPolysemyGroup[];
  readonly humanReviewQueue: readonly ContextualLexicalHumanReviewTask[];
  readonly counts: Readonly<{
    suppliedDrafts: number;
    contextualLexiconDrafts: number;
    polysemyDrafts: number;
    lexicalSenseOccurrences: number;
    polysemyOccurrences: number;
    ambiguousPolysemyOccurrences: number;
    preferredPolysemyCandidates: number;
    insufficientPolysemyContext: number;
    humanReviewTasks: number;
  }>;
  readonly idiomaticExpressionCoverage: "no-reviewed-idiom-inventory";
  readonly limitations: readonly string[];
}

interface RecordValue {
  readonly [key: string]: unknown;
}

interface LiteralMatch {
  readonly start: number;
  readonly end: number;
  readonly boundaryStatus: "whole-token-boundary-observed" | "unsegmented-substring-context-required";
}

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
}

function codePointBefore(text: string, index: number): string | undefined {
  if (index <= 0) return undefined;
  let start = index - 1;
  const last = text.charCodeAt(start);
  if (last >= 0xdc00 && last <= 0xdfff && start > 0) {
    const previous = text.charCodeAt(start - 1);
    if (previous >= 0xd800 && previous <= 0xdbff) start--;
  }
  return text.slice(start, index);
}

function codePointAt(text: string, index: number): string | undefined {
  if (index < 0 || index >= text.length) return undefined;
  const value = text.codePointAt(index);
  return value === undefined ? undefined : String.fromCodePoint(value);
}

const WORD_CHARACTER = /^[\p{L}\p{M}\p{N}]$/u;
function wordCharacter(value: string | undefined): boolean {
  return value !== undefined && WORD_CHARACTER.test(value);
}

const UNSEGMENTED_LANGUAGES = new Set<Language>(["zh", "ja", "th"]);
const ATTACHED_MORPHEME_LANGUAGES = new Set<Language>([
  "ar", "bn", "fa", "hi", "id", "ko", "ta", "tr", "ur"
]);

function findLiteralMatches(text: string, form: string, language: Language): readonly LiteralMatch[] {
  if (!form) return Object.freeze([]);
  const expression = new RegExp(escapeRegExp(form.normalize("NFC")), "giu");
  const matches: LiteralMatch[] = [];
  let match: RegExpExecArray | null;
  while ((match = expression.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const wholeToken = !wordCharacter(codePointBefore(text, start)) && !wordCharacter(codePointAt(text, end));
    const unsegmentedSubstring = UNSEGMENTED_LANGUAGES.has(language);
    const attachedMorpheme = ATTACHED_MORPHEME_LANGUAGES.has(language) &&
      Array.from(form).length >= 3 &&
      (!wordCharacter(codePointBefore(text, start)) || !wordCharacter(codePointAt(text, end)));
    if (wholeToken || unsegmentedSubstring || attachedMorpheme) {
      matches.push(Object.freeze({
        start,
        end,
        boundaryStatus: wholeToken
          ? "whole-token-boundary-observed"
          : "unsegmented-substring-context-required"
      }));
      if (matches.length > MAX_CONTEXTUAL_SENSE_MATCHES) {
        throw new RangeError("El análisis supera el máximo de 50.000 coincidencias contextuales.");
      }
    }
    if (match[0].length === 0) expression.lastIndex++;
  }
  return Object.freeze(matches);
}

function makeEvidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end,
    excerpt: snapshot.text.slice(start, end)
  });
}

function validateSourceSpan(
  snapshot: DocumentSnapshot,
  span: unknown,
  fieldName: string,
  expectedText?: string
): TextEvidence {
  if (!isRecord(span) ||
      !Number.isSafeInteger(span.startUtf16) ||
      !Number.isSafeInteger(span.endUtf16) ||
      (span.startUtf16 as number) < 0 ||
      (span.endUtf16 as number) <= (span.startUtf16 as number) ||
      (span.endUtf16 as number) > snapshot.text.length ||
      typeof span.text !== "string" ||
      (span.endUtf16 as number) - (span.startUtf16 as number) !== span.text.length ||
      snapshot.text.slice(span.startUtf16 as number, span.endUtf16 as number) !== span.text ||
      (expectedText !== undefined && span.text !== expectedText)) {
    throw new RangeError("El span " + fieldName + " no coincide con el snapshot fuente.");
  }
  return makeEvidence(snapshot, span.startUtf16 as number, span.endUtf16 as number);
}

function validateOriginalDraft(
  row: unknown,
  snapshot: DocumentSnapshot,
  seenIds: Set<string>
): asserts row is RecordValue {
  if (!isRecord(row) ||
      !nonEmpty(row.entryId) ||
      seenIds.has(row.entryId) ||
      row.schemaVersion !== "0.1.0" ||
      row.languageCode !== snapshot.language ||
      row.languageTag !== snapshot.language ||
      row.variantTag !== snapshot.language ||
      row.sourcePolicy !== "no-third-party-dataset-used" ||
      row.packageIntegration !== false ||
      !isRecord(row.authorship) ||
      row.authorship.status !== "assistant-authored-original-draft" ||
      row.authorship.writtenSpecificallyFor !== "Motor Literario" ||
      row.authorship.translatedFrom !== null ||
      row.authorship.externalTextCopied !== false ||
      !isRecord(row.review) ||
      row.review.nativeSpeakerStatus !== "pending" ||
      row.review.goldStatus !== "not-gold") {
    throw new TypeError("Recurso semántico inválido, de otro idioma o no elegible para el producto.");
  }
  seenIds.add(row.entryId);
}

function textFeatures(value: string, language: Language): ReadonlySet<string> {
  const normalized = value.normalize("NFC").toLocaleLowerCase("und");
  if (UNSEGMENTED_LANGUAGES.has(language)) {
    const runs = normalized.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
    const features = new Set<string>();
    for (const run of runs) {
      const chars = Array.from(run);
      for (const width of [2, 3]) {
        for (let index = 0; index + width <= chars.length; index++) {
          features.add(chars.slice(index, index + width).join(""));
        }
      }
    }
    return features;
  }
  const tokens = normalized.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return new Set(tokens.filter(token => Array.from(token).length > 1));
}

function contextWithoutSpan(text: string, start: number, end: number): string {
  return text.slice(0, start) + " " + text.slice(end);
}

function createReviewTask(input: {
  readonly id: string;
  readonly language: Language;
  readonly evidence: TextEvidence;
  readonly phenomenon: ContextualLexicalHumanReviewTask["phenomenon"];
}): ContextualLexicalHumanReviewTask {
  return Object.freeze({
    taskId: "native-review:" + input.id,
    responseId: input.id,
    language: input.language,
    variantTag: input.language,
    phenomenon: input.phenomenon,
    evidence: input.evidence,
    requiredReviewers: 2,
    requiresDistinctReviewers: true,
    requiresAdjudicatorOnDisagreement: true,
    requiredQualityDimensions: Object.freeze(["grammar", "lexicalFit", "naturalness", "pragmatics", "regionalFit"] as const),
    status: "awaiting-two-independent-competent-native-reviews",
    goldStatus: "not-gold",
    admittedToProduct: false
  });
}

function contextUnit(
  units: ReturnType<typeof segmentMultilingualSentenceUnits>["units"],
  start: number,
  end: number,
  fallback: TextEvidence
): TextEvidence {
  return units.find(unit => unit.evidence.start <= start && unit.evidence.end >= end)?.evidence ?? fallback;
}

/**
 * Builds language-scoped meaning candidates from project-authored examples.
 * Polysemy preferences are ranked only when discriminative features occur in
 * the exact local context; ties and missing cues remain ambiguous/abstained.
 * No output is promoted to a confirmed sense, gold or production data.
 */
export function analyzeMultilingualContextualLexicalSenses(input: {
  readonly snapshot: DocumentSnapshot;
  readonly contextualLexiconDrafts?: readonly unknown[];
  readonly polysemyDrafts?: readonly unknown[];
}): MultilingualContextualLexicalSenseAnalysisReport {
  const snapshot = input?.snapshot;
  if (!snapshot || typeof snapshot.text !== "string" ||
      !nonEmpty(snapshot.projectId) || !nonEmpty(snapshot.documentId) ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.language !== "string" || snapshot.language === "und") {
    throw new TypeError("Se requiere un snapshot documental con uno de los 30 idiomas.");
  }
  if (snapshot.text.length > 2_000_000) {
    throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
  }
  const contextualDrafts = input.contextualLexiconDrafts ?? [];
  const polysemyDrafts = input.polysemyDrafts ?? [];
  if (!Array.isArray(contextualDrafts) || !Array.isArray(polysemyDrafts) ||
      contextualDrafts.length + polysemyDrafts.length === 0 ||
      contextualDrafts.length + polysemyDrafts.length > MAX_CONTEXTUAL_LEXICAL_DRAFTS) {
    throw new RangeError("Se requieren entre 1 y 1.000 borradores léxicos contextuales/polisémicos.");
  }

  const seenIds = new Set<string>();
  const allDrafts = [...contextualDrafts, ...polysemyDrafts];
  for (const draft of allDrafts) validateOriginalDraft(draft, snapshot, seenIds);

  const units = segmentMultilingualSentenceUnits(snapshot).units;
  const lexicalCandidates: ContextualLexicalSenseCandidate[] = [];
  const tasks: ContextualLexicalHumanReviewTask[] = [];

  for (const draft of contextualDrafts as readonly RecordValue[]) {
    if (!nonEmpty(draft.lemma) || !nonEmpty(draft.partOfSpeech) ||
        !nonEmpty(draft.glossEs) || !nonEmpty(draft.semanticDomain) ||
        !nonEmpty(draft.contextDefinition) || !nonEmpty(draft.exampleText)) {
      throw new TypeError("Entrada del léxico contextual incompleta.");
    }
    const exampleFeatures = textFeatures(draft.exampleText, snapshot.language as Language);
    for (const match of findLiteralMatches(snapshot.text, draft.lemma, snapshot.language as Language)) {
      const evidence = makeEvidence(snapshot, match.start, match.end);
      const contextEvidence = contextUnit(units, match.start, match.end, evidence);
      const context = contextWithoutSpan(snapshot.text.slice(contextEvidence.start, contextEvidence.end),
        match.start - contextEvidence.start, match.end - contextEvidence.start);
      const localFeatures = textFeatures(context, snapshot.language as Language);
      const matchedContextFeatures = [...exampleFeatures].filter(feature => localFeatures.has(feature)).slice(0, 20);
      const candidate = Object.freeze({
        candidateId: "lexical-sense:" + draft.entryId + ":" + match.start,
        sourceEntryId: draft.entryId as string,
        language: snapshot.language as Language,
        variantTag: draft.variantTag as string,
        lemma: draft.lemma as string,
        partOfSpeech: draft.partOfSpeech as string,
        glossEs: draft.glossEs as string,
        semanticDomain: draft.semanticDomain as string,
        contextDefinition: draft.contextDefinition as string,
        evidence,
        contextEvidence,
        boundaryStatus: match.boundaryStatus,
        exampleContextMatchCount: matchedContextFeatures.length,
        exampleContextMatches: Object.freeze(matchedContextFeatures),
        status: matchedContextFeatures.length > 0 ? "candidate" as const : "insufficient-evidence" as const,
        reviewStatus: "pending-independent-native-review" as const
      });
      lexicalCandidates.push(candidate);
      tasks.push(createReviewTask({
        id: candidate.candidateId,
        language: snapshot.language as Language,
        evidence: contextEvidence,
        phenomenon: "contextual-lexical-sense"
      }));
    }
  }

  const polysemyGroups = new Map<string, RecordValue[]>();
  for (const draft of polysemyDrafts as readonly RecordValue[]) {
    if (draft.family !== "lexical-semantics" || draft.sampleKind !== "contextual-polysemy" ||
        draft.relationType !== "polysemy" ||
        !nonEmpty(draft.polysemyGroupId) || !nonEmpty(draft.senseId) ||
        !nonEmpty(draft.senseType) || !nonEmpty(draft.senseLabelEs) ||
        !nonEmpty(draft.lemma) || !nonEmpty(draft.surfaceForm) ||
        !nonEmpty(draft.contextEvidence) || !isRecord(draft.surfaceSpan) ||
        !isRecord(draft.sentenceSpan) || typeof draft.sentence !== "string") {
      throw new TypeError("Anotación de polisemia incompleta.");
    }
    const sourceText = draft.sentence;
    if (!isRecord(draft.sentenceSpan) ||
        draft.sentenceSpan.startUtf16 !== 0 ||
        draft.sentenceSpan.endUtf16 !== sourceText.length ||
        draft.sentenceSpan.text !== sourceText) {
      throw new RangeError("El span de oración de polisemia no coincide con el borrador.");
    }
    const sourceSurface = validateSourceSpan({
      projectId: "polysemy-fixture",
      documentId: String(draft.entryId),
      revision: 1,
      language: snapshot.language,
      text: sourceText,
      sourceFormat: "txt"
    }, draft.surfaceSpan, "surfaceSpan", draft.surfaceForm as string);
    const key = draft.polysemyGroupId as string;
    const rows = polysemyGroups.get(key) ?? [];
    rows.push(draft);
    polysemyGroups.set(key, rows);
    void sourceSurface;
  }

  const groups: ContextualPolysemyGroup[] = [];
  for (const [groupId, rows] of polysemyGroups) {
    if (rows.length < 2) throw new RangeError("Un grupo polisémico necesita al menos dos sentidos candidatos.");
    const exampleSets = rows.map(row => {
      const sentence = row.sentence as string;
      const span = row.surfaceSpan as RecordValue;
      return textFeatures(contextWithoutSpan(sentence, span.startUtf16 as number, span.endUtf16 as number),
        snapshot.language as Language);
    });
    const discriminative = exampleSets.map((set, index) => {
      const other = new Set(exampleSets.filter((_, otherIndex) => otherIndex !== index)
        .flatMap(otherSet => [...otherSet]));
      return new Set([...set].filter(feature => !other.has(feature)));
    });
    const senseRows: PolysemySenseCandidate[] = [];
    // Collect observed surface occurrences from any member of the sense group.
    // Some languages inflect the same lemma differently across contexts (e.g. gender).
    const observedOccurrences = new Map<string, LiteralMatch>();
    for (const row of rows) {
      for (const match of findLiteralMatches(
        snapshot.text, row.surfaceForm as string, snapshot.language as Language
      )) {
        const key = match.start + ":" + match.end;
        if (!observedOccurrences.has(key)) observedOccurrences.set(key, match);
      }
    }
    for (const match of observedOccurrences.values()) {
      const evidence = makeEvidence(snapshot, match.start, match.end);
      const contextEvidence = contextUnit(units, match.start, match.end, evidence);
      const localContext = contextWithoutSpan(
        snapshot.text.slice(contextEvidence.start, contextEvidence.end),
        match.start - contextEvidence.start,
        match.end - contextEvidence.start
      );
      const localFeatures = textFeatures(localContext, snapshot.language as Language);
      for (let senseIndex = 0; senseIndex < rows.length; senseIndex++) {
        const row = rows[senseIndex]!;
        const discriminativeFeatures = [...(discriminative[senseIndex] ?? [])];
        const matchedContextFeatures = discriminativeFeatures.filter(feature => localFeatures.has(feature));
        const candidate = Object.freeze({
          candidateId: "polysemy:" + row.entryId + ":" + match.start,
          sourceEntryId: row.entryId as string,
          groupId,
          language: snapshot.language as Language,
          variantTag: row.variantTag as string,
          lemma: row.lemma as string,
          surfaceForm: evidence.excerpt,
          exampleSurfaceForm: row.surfaceForm as string,
          senseId: row.senseId as string,
          senseType: row.senseType as string,
          senseLabelEs: row.senseLabelEs as string,
          contextualCueLabel: row.contextEvidence as string,
          evidence,
          contextEvidence,
          boundaryStatus: match.boundaryStatus,
          discriminativeFeatures: Object.freeze(discriminativeFeatures.slice(0, 30)),
          matchedContextFeatures: Object.freeze(matchedContextFeatures.slice(0, 30)),
          normalizedContextScore: discriminativeFeatures.length === 0
            ? null
            : matchedContextFeatures.length / discriminativeFeatures.length,
          status: "candidate" as const,
          reviewStatus: "pending-independent-native-review" as const
        });
        senseRows.push(candidate);
      }
    }
    const byOccurrence = new Map<string, PolysemySenseCandidate[]>();
    for (const candidate of senseRows) {
      const key = candidate.evidence.start + ":" + candidate.evidence.end;
      const list = byOccurrence.get(key) ?? [];
      list.push(candidate);
      byOccurrence.set(key, list);
    }
    for (const candidates of byOccurrence.values()) {
      const normalizedScore = (candidate: PolysemySenseCandidate): number =>
        candidate.normalizedContextScore ?? 0;
      const ranked = [...candidates].sort((a, b) => normalizedScore(b) - normalizedScore(a));
      const top = ranked[0]!;
      const runner = ranked[1];
      const maxScore = normalizedScore(top);
      const hasTie = runner !== undefined && Math.abs(normalizedScore(runner) - maxScore) < 1e-9;
      const selectionStatus: ContextualPolysemyGroup["selectionStatus"] =
        maxScore === 0
          ? "insufficient-context-evidence"
          : hasTie
            ? "ambiguous-contextual-sense"
            : "unique-contextual-preference-candidate";
      const status = selectionStatus === "ambiguous-contextual-sense" ? "ambiguous" as const
        : selectionStatus === "insufficient-context-evidence" ? "insufficient-evidence" as const
        : "candidate" as const;
      const updatedCandidates = Object.freeze(candidates.map(candidate => Object.freeze({
        ...candidate,
        status: status === "candidate" && candidate.senseId === top.senseId
          ? "candidate" as const
          : status === "candidate"
            ? "ambiguous" as const
            : status
      })));
      const groupEvidence = candidates[0]!.contextEvidence;
      const group = Object.freeze({
        groupId: groupId + ":" + candidates[0]!.evidence.start,
        evidence: groupEvidence,
        candidates: updatedCandidates,
        preferredSenseId: selectionStatus === "unique-contextual-preference-candidate" ? top.senseId : null,
        selectionStatus,
        status: "candidate-only-not-confirmed" as const
      });
      groups.push(group);
      tasks.push(createReviewTask({
        id: group.groupId,
        language: snapshot.language as Language,
        evidence: groupEvidence,
        phenomenon: "contextual-polysemy"
      }));
    }
  }

  groups.sort((a, b) => a.evidence.start - b.evidence.start || a.groupId.localeCompare(b.groupId));
  lexicalCandidates.sort((a, b) => a.evidence.start - b.evidence.start || a.candidateId.localeCompare(b.candidateId));
  const ambiguousPolysemyOccurrences = groups.filter(group => group.selectionStatus === "ambiguous-contextual-sense").length;
  const preferredPolysemyCandidates = groups.filter(group => group.selectionStatus === "unique-contextual-preference-candidate").length;
  const insufficientPolysemyContext = groups.filter(group => group.selectionStatus === "insufficient-context-evidence").length;
  return Object.freeze({
    version: MULTILINGUAL_CONTEXTUAL_LEXICAL_SENSE_ANALYSIS_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language as Language,
    variantTag: snapshot.language,
    productionEligible: false,
    sourceProvenance: "project-authored-original-drafts-pending-review",
    lexicalSenseCandidates: Object.freeze(lexicalCandidates),
    polysemyGroups: Object.freeze(groups),
    humanReviewQueue: Object.freeze(tasks),
    counts: Object.freeze({
      suppliedDrafts: contextualDrafts.length + polysemyDrafts.length,
      contextualLexiconDrafts: contextualDrafts.length,
      polysemyDrafts: polysemyDrafts.length,
      lexicalSenseOccurrences: lexicalCandidates.length,
      polysemyOccurrences: groups.length,
      ambiguousPolysemyOccurrences,
      preferredPolysemyCandidates,
      insufficientPolysemyContext,
      humanReviewTasks: tasks.length
    }),
    idiomaticExpressionCoverage: "no-reviewed-idiom-inventory",
    limitations: Object.freeze([
      "El léxico contextual y los pares polisémicos son borradores originales no revisados; no constituyen un diccionario aprobado.",
      "La preferencia polisémica se calcula por coincidencia de rasgos contextuales discriminativos presentes en ejemplos del mismo idioma; es una heurística candidata, no un desambiguador semántico completo.",
      "Los grupos conservan todos los sentidos: un empate o ausencia de señales produce ambigüedad/insuficiencia, no una selección arbitraria.",
      "La coincidencia de lema/superficie es superficial; no se generan automáticamente formas flexionadas ni análisis morfológicos completos.",
      "Las señales de contexto se comparan dentro de la oración candidata y pueden ser sensibles a género, orden de palabras, polisíntesis, segmentación, ortografía y variedad.",
      "No se infieren implicaturas, intención, ironía, presuposiciones, modismos ni normas culturales con este módulo.",
      "Cada resultado requiere dos revisiones nativas independientes y adjudicación ante desacuerdo; nada se admite automáticamente al producto."
    ])
  });
}
