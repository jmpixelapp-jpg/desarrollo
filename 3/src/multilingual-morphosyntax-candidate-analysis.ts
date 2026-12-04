import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { understandMultilingualDocument } from "./multilingual-document-understanding.js";

export const MULTILINGUAL_MORPHOSYNTAX_CANDIDATE_ANALYSIS_VERSION = "0.1.0" as const;
export const MAX_MORPHOSYNTAX_DRAFTS_PER_DOCUMENT = 500;
export const MAX_MORPHOLOGY_FORM_HITS = 50_000;

type SupportedLanguage = Exclude<EngineLanguage, "und">;
type DraftFamily = "morphology" | "syntax";
type ReviewDimension = "grammar" | "lexicalFit" | "pragmatics" | "regionalFit" | "naturalness";

export interface MorphologyFormCandidate {
  readonly candidateId: string;
  readonly sourceEntryId: string;
  readonly language: SupportedLanguage;
  readonly variantTag: string;
  readonly lemma: string | null;
  readonly partOfSpeech: string | null;
  readonly surfaceForm: string;
  readonly featureDescription: string;
  readonly derivationalProcess: string | null;
  readonly contextualMeaningDraft: string | null;
  readonly evidence: TextEvidence;
  readonly contextEvidence: TextEvidence;
  readonly boundaryStatus: "whole-token-boundary-observed" | "unsegmented-substring-context-required";
  readonly status: "candidate" | "ambiguous";
  readonly reviewStatus: "pending-independent-native-review";
}

export interface MorphologyAmbiguityGroup {
  readonly groupId: string;
  readonly evidence: TextEvidence;
  readonly candidateIds: readonly string[];
  readonly competingFeatureDescriptions: readonly string[];
  readonly status: "competing-morphological-analyses-review-required";
}

export interface SyntacticRelationCandidate {
  readonly candidateId: string;
  readonly relationTypeCandidate: string;
  readonly connectiveEvidence: TextEvidence;
  readonly leftFragment?: TextEvidence;
  readonly rightFragment?: TextEvidence;
  readonly status: "relation-hypothesis-not-parsed-clause";
}

export interface DraftConstituentCandidate {
  readonly text: string;
  readonly roleCandidate: string;
  readonly evidence: TextEvidence;
  readonly status: "synthetic-annotation-candidate-not-gold";
}

export interface DraftClauseCandidate {
  readonly text: string;
  readonly roleCandidate: string;
  readonly evidence: TextEvidence;
  readonly status: "synthetic-annotation-candidate-not-gold";
}

export interface SyntacticDraftAnnotation {
  readonly sourceEntryId: string;
  readonly sampleKind: string;
  readonly constructionCandidate: string | null;
  readonly constituentCandidates: readonly DraftConstituentCandidate[];
  readonly clauseCandidates: readonly DraftClauseCandidate[];
  readonly connectiveCandidate: TextEvidence | null;
  readonly relationCandidate: string | null;
  readonly status: "synthetic-annotation-candidate-not-gold";
}

export interface ContextualMeaningCandidate {
  readonly candidateId: string;
  readonly sentenceEvidence: TextEvidence;
  readonly negationCues: readonly TextEvidence[];
  readonly modalityCues: readonly TextEvidence[];
  readonly connectiveCues: readonly Readonly<{ kind: string; evidence: TextEvidence }>[];
  readonly verbalFormCues: readonly Readonly<{ formClass: string; evidence: TextEvidence }>[];
  readonly dialogueCues: readonly TextEvidence[];
  readonly referenceCues: readonly TextEvidence[];
  readonly ambiguityStatus: "no-overlap-detected" | "competing-cues-review-required";
  readonly status: "contextual-hypothesis-not-resolved-meaning";
}

export interface LinguisticHumanReviewTask {
  readonly taskId: string;
  readonly responseId: string;
  readonly language: SupportedLanguage;
  readonly variantTag: string;
  readonly phenomenon: "morphology" | "syntax" | "contextual-semantics" | "pragmatics-cultural-nuance";
  readonly evidence: TextEvidence;
  readonly requiredReviewers: 2;
  readonly requiresDistinctReviewers: true;
  readonly requiresAdjudicatorOnDisagreement: true;
  readonly requiredQualityDimensions: readonly ReviewDimension[];
  readonly status: "awaiting-two-independent-competent-native-reviews";
  readonly goldStatus: "not-gold";
  readonly admittedToProduct: false;
}

export interface MultilingualMorphosyntaxCandidateAnalysisReport {
  readonly version: typeof MULTILINGUAL_MORPHOSYNTAX_CANDIDATE_ANALYSIS_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: SupportedLanguage;
  readonly variantTag: string;
  readonly productionEligible: false;
  readonly sourceProvenance: "project-authored-synthetic-drafts-pending-review";
  readonly morphologyCandidates: readonly MorphologyFormCandidate[];
  readonly morphologyAmbiguities: readonly MorphologyAmbiguityGroup[];
  readonly syntacticRelationCandidates: readonly SyntacticRelationCandidate[];
  readonly syntacticDraftAnnotations: readonly SyntacticDraftAnnotation[];
  readonly contextualMeaningCandidates: readonly ContextualMeaningCandidate[];
  readonly idiomaticExpressionCoverage: "no-reviewed-idiom-inventory";
  readonly pragmaticAndCulturalCoverage: "candidate-cues-only-human-review-required";
  readonly humanReviewQueue: readonly LinguisticHumanReviewTask[];
  readonly counts: Readonly<{
    suppliedDrafts: number;
    morphologyDrafts: number;
    syntaxDrafts: number;
    morphologyCandidates: number;
    ambiguousMorphologyGroups: number;
    syntacticRelationCandidates: number;
    syntacticDraftAnnotations: number;
    contextualMeaningCandidates: number;
    humanReviewTasks: number;
  }>;
  readonly limitations: readonly string[];
}

interface RecordValue {
  readonly [key: string]: unknown;
}

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function validEvidence(snapshot: DocumentSnapshot, start: unknown, end: unknown, text: unknown): text is string {
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) &&
    (start as number) >= 0 && (end as number) > (start as number) &&
    (end as number) <= snapshot.text.length &&
    typeof text === "string" &&
    (end as number) - (start as number) === text.length &&
    snapshot.text.slice(start as number, end as number) === text;
}

function evidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end,
    excerpt: snapshot.text.slice(start, end)
  });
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
  const point = text.codePointAt(index);
  return point === undefined ? undefined : String.fromCodePoint(point);
}

const LETTER_MARK_NUMBER = /^[\p{L}\p{M}\p{N}]$/u;
function isWordLike(value: string | undefined): boolean {
  return value !== undefined && LETTER_MARK_NUMBER.test(value);
}

const ATTACHED_MORPHEME_LANGUAGES = new Set<SupportedLanguage>([
  "ar", "bn", "fa", "hi", "ja", "ko", "ta", "th", "tr", "ur", "zh"
]);

function findLiteralOccurrences(
  text: string,
  needle: string,
  language: SupportedLanguage
): readonly Readonly<{ start: number; end: number; boundaryStatus: MorphologyFormCandidate["boundaryStatus"] }>[] {
  if (!needle) return Object.freeze([]);
  const attachedMorphemesPossible = ATTACHED_MORPHEME_LANGUAGES.has(language);
  // Unicode case-insensitive matching preserves offsets on the original text;
  // unlike transforming the whole text, regex indices remain UTF-16 source offsets.
  const expression = new RegExp(needle.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\function findLiteralOccurrences(
  text: string,
  needle: string,
  language: SupportedLanguage
): readonly Readonly<{ start: number; end: number; boundaryStatus: MorphologyFormCandidate["boundaryStatus"] }>[] {
  if (!needle) return Object.freeze([]);
  const unsegmented = language === "zh" || language === "ja" || language === "th";
  const output: Array<{ start: number; end: number; boundaryStatus: MorphologyFormCandidate["boundaryStatus"] }> = [];
  let cursor = 0;
  while (cursor <= text.length - needle.length) {
    const start = text.indexOf(needle, cursor);
    if (start < 0) break;
    const end = start + needle.length;
    const leftIsBoundary = !isWordLike(codePointBefore(text, start));
    const rightIsBoundary = !isWordLike(codePointAt(text, end));
    if (unsegmented || (leftIsBoundary && rightIsBoundary)) {
      output.push({
        start,
        end,
        boundaryStatus: unsegmented
          ? "unsegmented-substring-context-required"
          : "whole-token-boundary-observed"
      });
      if (output.length > MAX_MORPHOLOGY_FORM_HITS) {
        throw new RangeError("El análisis morfológico supera el máximo de 50.000 coincidencias.");
      }
    }
    cursor = end > start ? end : start + 1;
  }
  return Object.freeze(output.map(item => Object.freeze(item)));
}"), "giu");
  const output: Array<{ start: number; end: number; boundaryStatus: MorphologyFormCandidate["boundaryStatus"] }> = [];
  let match: RegExpExecArray | null;
  while ((match = expression.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const leftIsBoundary = !isWordLike(codePointBefore(text, start));
    const rightIsBoundary = !isWordLike(codePointAt(text, end));
    if (leftIsBoundary && rightIsBoundary) {
      output.push({ start, end, boundaryStatus: "whole-token-boundary-observed" });
    } else if (attachedMorphemesPossible) {
      output.push({ start, end, boundaryStatus: "unsegmented-substring-context-required" });
    }
    if (output.length > MAX_MORPHOLOGY_FORM_HITS) {
      throw new RangeError("El análisis morfológico supera el máximo de 50.000 coincidencias.");
    }
    if (match[0].length === 0) expression.lastIndex++;
  }
  return Object.freeze(output.map(item => Object.freeze(item)));
}

function contextFor(
  units: ReturnType<typeof understandMultilingualDocument>["sentenceUnits"]["units"],
  span: TextEvidence
): TextEvidence {
  const unit = units.find(item => item.evidence.start <= span.start && item.evidence.end >= span.end);
  return unit?.evidence ?? span;
}

function validateDraft(
  value: unknown,
  snapshot: DocumentSnapshot,
  variantTag: string,
  seenIds: Set<string>
): asserts value is RecordValue {
  if (!isRecord(value) || !nonEmpty(value.entryId) || seenIds.has(value.entryId) ||
      value.schemaVersion !== "0.1.0" || value.languageCode !== snapshot.language ||
      value.languageTag !== variantTag || value.variantTag !== variantTag ||
      !nonEmpty(value.sampleKind) ||
      (value.family !== "morphology" && value.family !== "syntax") ||
      value.annotationStatus !== "candidate" || value.sourcePolicy !== "no-third-party-dataset-used" ||
      value.packageIntegration !== false ||
      !isRecord(value.authorship) ||
      value.authorship.status !== "assistant-authored-original-draft" ||
      value.authorship.writtenSpecificallyFor !== "Motor Literario" ||
      value.authorship.translatedFrom !== null ||
      value.authorship.externalTextCopied !== false ||
      !isRecord(value.review) ||
      value.review.nativeSpeakerStatus !== "pending" ||
      value.review.goldStatus !== "not-gold") {
    throw new TypeError("Borrador morfosintáctico inválido, de otro locale o no elegible para análisis candidato.");
  }
  seenIds.add(value.entryId);
}

function analyzeMorphologyDraft(
  snapshot: DocumentSnapshot,
  row: RecordValue,
  units: ReturnType<typeof understandMultilingualDocument>["sentenceUnits"]["units"]
): MorphologyFormCandidate[] {
  const patterns: Array<{
    readonly surfaceForm: string;
    readonly featureDescription: string;
    readonly derivationalProcess: string | null;
    readonly contextualMeaningDraft: string | null;
  }> = [];

  if (Array.isArray(row.forms)) {
    for (const form of row.forms) {
      if (!isRecord(form) || !nonEmpty(form.form) || !nonEmpty(form.features)) {
        throw new TypeError("El paradigma morfológico contiene una forma o rasgo vacío.");
      }
      patterns.push({
        surfaceForm: form.form,
        featureDescription: form.features,
        derivationalProcess: null,
        contextualMeaningDraft: null
      });
    }
  }
  if (nonEmpty(row.derivedForm)) {
    patterns.push({
      surfaceForm: row.derivedForm,
      featureDescription: nonEmpty(row.process) ? "derivational-process=" + row.process : "derived-form-candidate",
      derivationalProcess: nonEmpty(row.process) ? row.process : null,
      contextualMeaningDraft: nonEmpty(row.meaningEs) ? row.meaningEs : null
    });
  }
  if (patterns.length === 0) {
    throw new TypeError("El borrador morfológico no contiene formas flexivas ni derivadas.");
  }

  const output: MorphologyFormCandidate[] = [];
  for (let index = 0; index < patterns.length; index++) {
    const pattern = patterns[index]!;
    for (const match of findLiteralOccurrences(snapshot.text, pattern.surfaceForm, snapshot.language as SupportedLanguage)) {
      const span = evidence(snapshot, match.start, match.end);
      output.push(Object.freeze({
        candidateId: row.entryId + ":" + index + ":" + match.start + ":" + match.end,
        sourceEntryId: row.entryId as string,
        language: snapshot.language as SupportedLanguage,
        variantTag: row.variantTag as string,
        lemma: nonEmpty(row.lemma) ? row.lemma : nonEmpty(row.baseForm) ? row.baseForm : null,
        partOfSpeech: nonEmpty(row.partOfSpeech) ? row.partOfSpeech : null,
        surfaceForm: pattern.surfaceForm,
        featureDescription: pattern.featureDescription,
        derivationalProcess: pattern.derivationalProcess,
        contextualMeaningDraft: pattern.contextualMeaningDraft,
        evidence: span,
        contextEvidence: contextFor(units, span),
        boundaryStatus: match.boundaryStatus,
        status: "candidate",
        reviewStatus: "pending-independent-native-review"
      }));
    }
  }
  return output;
}

function validateSyntaxDraft(snapshot: DocumentSnapshot, row: RecordValue): SyntacticDraftAnnotation | null {
  if (row.sentence !== snapshot.text) return null;
  const constituentCandidates: DraftConstituentCandidate[] = [];
  const clauseCandidates: DraftClauseCandidate[] = [];

  if (row.constituents !== undefined) {
    if (!Array.isArray(row.constituents)) throw new TypeError("constituents debe ser una lista.");
    for (const item of row.constituents) {
      if (!isRecord(item) || !nonEmpty(item.role) ||
          !validEvidence(snapshot, item.startUtf16, item.endUtf16, item.text)) {
        throw new RangeError("Un constituyente no coincide con su span UTF-16 de origen.");
      }
      constituentCandidates.push(Object.freeze({
        text: item.text,
        roleCandidate: item.role,
        evidence: evidence(snapshot, item.startUtf16 as number, item.endUtf16 as number),
        status: "synthetic-annotation-candidate-not-gold"
      }));
    }
  }
  if (row.clauses !== undefined) {
    if (!Array.isArray(row.clauses)) throw new TypeError("clauses debe ser una lista.");
    for (const item of row.clauses) {
      if (!isRecord(item) || !nonEmpty(item.role) ||
          !validEvidence(snapshot, item.startUtf16, item.endUtf16, item.text)) {
        throw new RangeError("Una cláusula no coincide con su span UTF-16 de origen.");
      }
      clauseCandidates.push(Object.freeze({
        text: item.text,
        roleCandidate: item.role,
        evidence: evidence(snapshot, item.startUtf16 as number, item.endUtf16 as number),
        status: "synthetic-annotation-candidate-not-gold"
      }));
    }
  }

  let connectiveCandidate: TextEvidence | null = null;
  if (row.connector !== undefined) {
    if (!isRecord(row.connector) || !nonEmpty(row.connector.text) ||
        !validEvidence(snapshot, row.connector.startUtf16, row.connector.endUtf16, row.connector.text)) {
      throw new RangeError("El conector no coincide con su span UTF-16 de origen.");
    }
    connectiveCandidate = evidence(snapshot, row.connector.startUtf16 as number, row.connector.endUtf16 as number);
  }

  return Object.freeze({
    sourceEntryId: row.entryId as string,
    sampleKind: row.sampleKind as string,
    constructionCandidate: nonEmpty(row.construction) ? row.construction : null,
    constituentCandidates: Object.freeze(constituentCandidates),
    clauseCandidates: Object.freeze(clauseCandidates),
    connectiveCandidate,
    relationCandidate: nonEmpty(row.relation) ? row.relation : null,
    status: "synthetic-annotation-candidate-not-gold"
  });
}

function buildMorphologyAmbiguities(
  candidates: readonly MorphologyFormCandidate[]
): readonly MorphologyAmbiguityGroup[] {
  const groups = new Map<string, MorphologyFormCandidate[]>();
  for (const candidate of candidates) {
    const key = candidate.evidence.start + ":" + candidate.evidence.end;
    const list = groups.get(key) ?? [];
    list.push(candidate);
    groups.set(key, list);
  }
  const output: MorphologyAmbiguityGroup[] = [];
  for (const list of groups.values()) {
    const features = [...new Set(list.map(item => item.featureDescription))].sort();
    if (features.length < 2) continue;
    const first = list[0]!;
    output.push(Object.freeze({
      groupId: "morphology-ambiguity:" + first.evidence.start + ":" + first.evidence.end,
      evidence: first.evidence,
      candidateIds: Object.freeze(list.map(item => item.candidateId).sort()),
      competingFeatureDescriptions: Object.freeze(features),
      status: "competing-morphological-analyses-review-required"
    }));
  }
  output.sort((a, b) => a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end);
  const ambiguous = new Set(output.flatMap(group => group.candidateIds));
  return Object.freeze(output);
}

function buildReviewTask(input: {
  readonly id: string;
  readonly language: SupportedLanguage;
  readonly variantTag: string;
  readonly phenomenon: LinguisticHumanReviewTask["phenomenon"];
  readonly evidence: TextEvidence;
  readonly dimensions: readonly ReviewDimension[];
}): LinguisticHumanReviewTask {
  return Object.freeze({
    taskId: "native-review:" + input.id,
    responseId: input.id,
    language: input.language,
    variantTag: input.variantTag,
    phenomenon: input.phenomenon,
    evidence: input.evidence,
    requiredReviewers: 2,
    requiresDistinctReviewers: true,
    requiresAdjudicatorOnDisagreement: true,
    requiredQualityDimensions: Object.freeze([...new Set(input.dimensions)]),
    status: "awaiting-two-independent-competent-native-reviews",
    goldStatus: "not-gold",
    admittedToProduct: false
  });
}

/**
 * Candidate-only morphosyntax and contextual-evidence pass.
 *
 * The supplied patterns are project-authored synthetic drafts which are still
 * pending competent native review. This API deliberately cannot emit gold,
 * supported, production-approved or corpus-admitted language knowledge.
 */
export function analyzeMultilingualMorphosyntaxCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly drafts: readonly unknown[];
  readonly variantTag?: string;
}): MultilingualMorphosyntaxCandidateAnalysisReport {
  const snapshot = input?.snapshot;
  if (!snapshot || typeof snapshot.text !== "string" ||
      !nonEmpty(snapshot.projectId) || !nonEmpty(snapshot.documentId) ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.language !== "string" || snapshot.language === "und") {
    throw new TypeError("Se requiere un snapshot íntegro con uno de los 30 idiomas.");
  }
  if (!Array.isArray(input.drafts) || input.drafts.length === 0 ||
      input.drafts.length > MAX_MORPHOSYNTAX_DRAFTS_PER_DOCUMENT) {
    throw new RangeError("Se requieren entre 1 y 500 borradores morfosintácticos.");
  }
  if (snapshot.text.length > 2_000_000) {
    throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
  }
  const variantTag = input.variantTag ?? snapshot.language;
  if (!nonEmpty(variantTag)) throw new TypeError("variantTag debe ser un locale explícito.");

  const seenIds = new Set<string>();
  const validDrafts: RecordValue[] = [];
  for (const draft of input.drafts) {
    validateDraft(draft, snapshot, variantTag, seenIds);
    validDrafts.push(draft);
  }

  const understanding = understandMultilingualDocument(snapshot);
  const morphologyDrafts = validDrafts.filter(row => row.family === "morphology");
  const syntaxDrafts = validDrafts.filter(row => row.family === "syntax");
  const morphologyCandidates = morphologyDrafts.flatMap(row =>
    analyzeMorphologyDraft(snapshot, row, understanding.sentenceUnits.units)
  );
  const morphologyAmbiguities = buildMorphologyAmbiguities(morphologyCandidates);
  const ambiguityIds = new Set(morphologyAmbiguities.flatMap(group => group.candidateIds));
  const finalizedMorphologyCandidates = Object.freeze(morphologyCandidates.map(candidate =>
    ambiguityIds.has(candidate.candidateId)
      ? Object.freeze({ ...candidate, status: "ambiguous" as const })
      : candidate
  ));

  const connectiveById = new Map(
    understanding.connectives.candidates.map(candidate => [candidate.candidateId, candidate])
  );
  const syntacticRelationCandidates: SyntacticRelationCandidate[] = [];
  for (const fragment of understanding.clauseFragments.candidates) {
    if (fragment.triggerKind !== "connective") continue;
    const connective = connectiveById.get(fragment.triggerId);
    if (!connective) continue;
    syntacticRelationCandidates.push(Object.freeze({
      candidateId: "syntax-relation:" + fragment.candidateId,
      relationTypeCandidate: connective.kind,
      connectiveEvidence: fragment.triggerEvidence,
      ...(fragment.leftFragment ? { leftFragment: fragment.leftFragment } : {}),
      ...(fragment.rightFragment ? { rightFragment: fragment.rightFragment } : {}),
      status: "relation-hypothesis-not-parsed-clause"
    }));
  }

  const syntacticDraftAnnotations = syntaxDrafts.flatMap(row => {
    const annotation = validateSyntaxDraft(snapshot, row);
    return annotation ? [annotation] : [];
  });

  const contextualMeaningCandidates: ContextualMeaningCandidate[] =
    understanding.sentenceUnits.units.map(unit => {
      const within = <T extends { readonly evidence: TextEvidence }>(items: readonly T[]) =>
        items.filter(item =>
          item.evidence.start >= unit.evidence.start && item.evidence.end <= unit.evidence.end
        );
      const negation = within(understanding.negation.candidates);
      const modality = within(understanding.modality.candidates);
      const connectives = understanding.connectives.candidates.filter(item =>
        item.evidence.start >= unit.evidence.start && item.evidence.end <= unit.evidence.end
      );
      const verbalForms = within(understanding.verbalForms.candidates);
      const dialogues = understanding.dialogueAttribution.candidates
        .filter(item => item.cueEvidence.start >= unit.evidence.start && item.cueEvidence.end <= unit.evidence.end)
        .map(item => item.cueEvidence);
      const referenceCues = within(understanding.pronounReferences.candidates).map(item => item.evidence);
      const connectiveKinds = new Set(connectives.map(item => item.kind));
      const overlappingConnectiveSpans = new Map<string, Set<string>>();
      for (const item of connectives) {
        const key = item.evidence.start + ":" + item.evidence.end;
        const labels = overlappingConnectiveSpans.get(key) ?? new Set<string>();
        labels.add(item.kind);
        overlappingConnectiveSpans.set(key, labels);
      }
      const hasConnectiveAmbiguity = [...overlappingConnectiveSpans.values()].some(labels => labels.size > 1);
      return Object.freeze({
        candidateId: "contextual-meaning:" + unit.unitId,
        sentenceEvidence: unit.evidence,
        negationCues: Object.freeze(negation.map(item => item.evidence)),
        modalityCues: Object.freeze(modality.map(item => item.evidence)),
        connectiveCues: Object.freeze(connectives.map(item => Object.freeze({ kind: item.kind, evidence: item.evidence }))),
        verbalFormCues: Object.freeze(verbalForms.map(item => Object.freeze({ formClass: item.formClass, evidence: item.evidence }))),
        dialogueCues: Object.freeze(dialogues),
        referenceCues: Object.freeze(referenceCues),
        ambiguityStatus: hasConnectiveAmbiguity || connectiveKinds.size > 1
          ? "competing-cues-review-required"
          : "no-overlap-detected",
        status: "contextual-hypothesis-not-resolved-meaning"
      });
    });

  const tasks: LinguisticHumanReviewTask[] = [];
  for (const candidate of finalizedMorphologyCandidates) {
    tasks.push(buildReviewTask({
      id: candidate.candidateId,
      language: snapshot.language,
      variantTag,
      phenomenon: "morphology",
      evidence: candidate.contextEvidence,
      dimensions: ["grammar", "lexicalFit", "regionalFit", "naturalness"]
    }));
  }
  for (const candidate of syntacticRelationCandidates) {
    tasks.push(buildReviewTask({
      id: candidate.candidateId,
      language: snapshot.language,
      variantTag,
      phenomenon: "syntax",
      evidence: candidate.connectiveEvidence,
      dimensions: ["grammar", "pragmatics", "regionalFit", "naturalness"]
    }));
  }
  for (const annotation of syntacticDraftAnnotations) {
    for (const item of [...annotation.constituentCandidates, ...annotation.clauseCandidates]) {
      tasks.push(buildReviewTask({
        id: annotation.sourceEntryId + ":" + item.evidence.start + ":" + item.evidence.end + ":" + item.roleCandidate,
        language: snapshot.language,
        variantTag,
        phenomenon: "syntax",
        evidence: item.evidence,
        dimensions: ["grammar", "lexicalFit", "pragmatics", "regionalFit"]
      }));
    }
  }
  for (const candidate of contextualMeaningCandidates) {
    const cues = [
      ...candidate.negationCues,
      ...candidate.modalityCues,
      ...candidate.connectiveCues.map(item => item.evidence),
      ...candidate.verbalFormCues.map(item => item.evidence),
      ...candidate.dialogueCues,
      ...candidate.referenceCues
    ];
    if (cues.length === 0) continue;
    tasks.push(buildReviewTask({
      id: candidate.candidateId,
      language: snapshot.language,
      variantTag,
      phenomenon: "contextual-semantics",
      evidence: candidate.sentenceEvidence,
      dimensions: ["grammar", "lexicalFit", "pragmatics", "regionalFit", "naturalness"]
    }));
  }
  for (const candidate of contextualMeaningCandidates) {
    if (candidate.connectiveCues.length === 0 && candidate.modalityCues.length === 0 &&
        candidate.dialogueCues.length === 0 && candidate.referenceCues.length === 0) continue;
    tasks.push(buildReviewTask({
      id: candidate.candidateId + ":pragmatics-cultural-nuance",
      language: snapshot.language,
      variantTag,
      phenomenon: "pragmatics-cultural-nuance",
      evidence: candidate.sentenceEvidence,
      dimensions: ["pragmatics", "regionalFit", "naturalness", "lexicalFit"]
    }));
  }

  return Object.freeze({
    version: MULTILINGUAL_MORPHOSYNTAX_CANDIDATE_ANALYSIS_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language,
    variantTag,
    productionEligible: false,
    sourceProvenance: "project-authored-synthetic-drafts-pending-review",
    morphologyCandidates: finalizedMorphologyCandidates,
    morphologyAmbiguities,
    syntacticRelationCandidates: Object.freeze(syntacticRelationCandidates),
    syntacticDraftAnnotations: Object.freeze(syntacticDraftAnnotations),
    contextualMeaningCandidates: Object.freeze(contextualMeaningCandidates),
    idiomaticExpressionCoverage: "no-reviewed-idiom-inventory",
    pragmaticAndCulturalCoverage: "candidate-cues-only-human-review-required",
    humanReviewQueue: Object.freeze(tasks),
    counts: Object.freeze({
      suppliedDrafts: validDrafts.length,
      morphologyDrafts: morphologyDrafts.length,
      syntaxDrafts: syntaxDrafts.length,
      morphologyCandidates: finalizedMorphologyCandidates.length,
      ambiguousMorphologyGroups: morphologyAmbiguities.length,
      syntacticRelationCandidates: syntacticRelationCandidates.length,
      syntacticDraftAnnotations: syntacticDraftAnnotations.length,
      contextualMeaningCandidates: contextualMeaningCandidates.filter(item =>
        item.negationCues.length + item.modalityCues.length + item.connectiveCues.length +
        item.verbalFormCues.length + item.dialogueCues.length + item.referenceCues.length > 0
      ).length,
      humanReviewTasks: tasks.length
    }),
    limitations: Object.freeze([
      "Las formas morfológicas proceden de borradores sintéticos propios aún no revisados; se detectan coincidencias superficiales y no se generan paradigmas completos.",
      "Los sufijos ligados, alomorfía, armonía vocálica, clíticos, raíces discontinuas, sandhi y alternancias no se infieren automáticamente.",
      "En chino, japonés y tailandés las coincidencias morfológicas son subcadenas que requieren contexto y segmentación competentes.",
      "Los conectores y fragmentos son hipótesis; no equivalen a un árbol sintáctico, análisis de dependencias ni roles argumentales confirmados.",
      "Los paquetes de sintaxis de ejemplo se usan solo cuando su oración coincide exactamente con el snapshot; sus etiquetas siguen siendo sintéticas y no gold.",
      "La composición contextual reúne indicios de negación, modalidad, conectores, formas verbales y diálogo; no decide alcance, verdad, intención ni significado final.",
      "No existe todavía un inventario de modismos aprobado por idioma y variante; no se inventan equivalencias ni interpretaciones culturales.",
      "Pragmática y matices culturales permanecen como candidatos; necesitan revisión regional independiente, con abstención ante desacuerdo.",
      "Cada tarea exige dos revisiones nativas independientes; si discrepan, se requiere un adjudicador distinto. Este módulo no finge que esas personas ya revisaron el material.",
      "Ningún resultado de esta ruta experimental puede elevarse a gold, incorporarse a corpus o habilitar paquetes de producción."
    ])
  });
}
