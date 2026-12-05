import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { segmentMultilingualSentenceUnits } from "./multilingual-sentence-units.js";

export const MULTILINGUAL_PRAGMATIC_FIGURATIVE_ANALYSIS_VERSION = "0.1.0" as const;
export const MAX_PRAGMATIC_FIGURATIVE_DRAFTS = 1_000;

type Language = Exclude<EngineLanguage, "und">;
export type PragmaticFigurativeKind = "speech-act" | "register-pragmatics" | "figurative-language";
export type PragmaticFigurativeQualityDimension =
  | "grammar" | "lexicalFit" | "naturalness" | "pragmatics" | "regionalFit" | "originality" | "privacy";

export interface PragmaticFigurativeSpanEvidence {
  readonly spanName: string;
  readonly evidence: TextEvidence;
}

export interface PragmaticInterpretationCandidate {
  readonly candidateId: string;
  readonly sourceEntryId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly sampleKind: string;
  readonly readingLabel: string;
  readonly sourceEvidence: TextEvidence;
  readonly referenceSampleText: string;
  readonly markedSpans: readonly PragmaticFigurativeSpanEvidence[];
  readonly dialogueContext: string | null;
  readonly regionalReviewRequired: boolean;
  readonly status: "pragmatic-reading-candidate-not-confirmed";
  readonly reviewStatus: "awaiting-two-independent-competent-native-reviews";
}

export interface FigurativeInterpretationCandidate {
  readonly candidateId: string;
  readonly sourceEntryId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly figureKind: "simile" | "metaphor";
  readonly readingLabel: "non-literal-candidate";
  readonly sourceEvidence: TextEvidence;
  readonly referenceSampleText: string;
  readonly figurativeEvidence: TextEvidence;
  readonly comparisonMarkerEvidence: TextEvidence | null;
  readonly tenorEvidence: TextEvidence;
  readonly vehicleEvidence: TextEvidence;
  readonly status: "figurative-reading-candidate-not-confirmed";
  readonly reviewStatus: "awaiting-two-independent-competent-native-reviews";
}

export interface PragmaticFigurativeHumanReviewTask {
  readonly taskId: string;
  readonly responseId: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly phenomenon: "speech-act" | "register-and-politeness" | "figurative-language";
  readonly evidence: TextEvidence;
  readonly requiredReviewers: 2;
  readonly requiresDistinctReviewers: true;
  readonly requiresAdjudicatorOnDisagreement: true;
  readonly requiredQualityDimensions: readonly PragmaticFigurativeQualityDimension[];
  readonly status: "awaiting-two-independent-competent-native-reviews";
  readonly goldStatus: "not-gold";
  readonly admittedToProduct: false;
}

export interface MultilingualPragmaticFigurativeCandidateAnalysisReport {
  readonly version: typeof MULTILINGUAL_PRAGMATIC_FIGURATIVE_ANALYSIS_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Language;
  readonly variantTag: string;
  readonly productionEligible: false;
  readonly sourceProvenance: "project-authored-original-drafts-pending-review";
  readonly pragmaticCandidates: readonly PragmaticInterpretationCandidate[];
  readonly figurativeCandidates: readonly FigurativeInterpretationCandidate[];
  readonly humanReviewQueue: readonly PragmaticFigurativeHumanReviewTask[];
  readonly idiomaticExpressionCoverage: "no-reviewed-idiom-inventory";
  readonly culturalInterpretationStatus: "candidate-only-native-regional-review-required";
  readonly counts: Readonly<{
    suppliedDrafts: number;
    speechActCandidates: number;
    registerCandidates: number;
    figurativeCandidates: number;
    markedSpanCount: number;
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

function textSource(row: RecordValue): string | null {
  if (isRecord(row.responseTurn) && typeof row.responseTurn.text === "string") return row.responseTurn.text;
  if (isRecord(row.utterance) && typeof row.utterance.text === "string") return row.utterance.text;
  if (typeof row.sentence === "string") return row.sentence;
  if (isRecord(row.sentence) && typeof row.sentence.text === "string") return row.sentence.text;
  return null;
}

function validateSourceEnvelope(row: RecordValue, text: string): void {
  const envelope = isRecord(row.responseTurn) ? row.responseTurn
    : isRecord(row.utterance) ? row.utterance
    : isRecord(row.sentence) ? row.sentence
    : null;
  if (envelope && (
    envelope.startUtf16 !== 0 ||
    envelope.endUtf16 !== text.length ||
    envelope.text !== text
  )) {
    throw new RangeError("El texto fuente no coincide con su envoltura UTF-16.");
  }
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

interface DraftSpanRecord {
  readonly spanName: string;
  readonly text: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
}

function validateDraftSpan(
  sampleText: string,
  value: unknown,
  spanName: string
): DraftSpanRecord {
  if (!isRecord(value) ||
      !Number.isSafeInteger(value.startUtf16) ||
      !Number.isSafeInteger(value.endUtf16) ||
      (value.startUtf16 as number) < 0 ||
      (value.endUtf16 as number) <= (value.startUtf16 as number) ||
      (value.endUtf16 as number) > sampleText.length ||
      typeof value.text !== "string" ||
      (value.endUtf16 as number) - (value.startUtf16 as number) !== value.text.length ||
      sampleText.slice(value.startUtf16 as number, value.endUtf16 as number) !== value.text) {
    throw new RangeError("El span de referencia " + spanName + " no coincide con el texto de muestra UTF-16.");
  }
  return Object.freeze({
    spanName,
    text: value.text,
    startUtf16: value.startUtf16 as number,
    endUtf16: value.endUtf16 as number
  });
}

const UNSEGMENTED_LANGUAGES = new Set<Language>(["zh", "ja", "th"]);
const ATTACHED_MORPHEME_LANGUAGES = new Set<Language>([
  "ar", "bn", "fa", "hi", "id", "ko", "ta", "tr", "ur"
]);
const WORD_CHARACTER = /[\p{L}\p{M}\p{N}]/u;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
}

function targetLiteralMatches(
  snapshot: DocumentSnapshot,
  form: string,
  sentenceUnits: readonly TextEvidence[]
): readonly Readonly<{start:number;end:number}>[] {
  if (!form) return Object.freeze([]);
  const language = snapshot.language as Language;
  const expression = new RegExp(escapeRegExp(form.normalize("NFC")), "giu");
  const matches: Array<{start:number;end:number;wholeToken:boolean;unitIndex:number}> = [];
  let match: RegExpExecArray | null;
  while ((match = expression.exec(snapshot.text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? Array.from(snapshot.text.slice(0, start)).at(-1) : undefined;
    const after = end < snapshot.text.length ? Array.from(snapshot.text.slice(end))[0] : undefined;
    const wholeToken = !(before && WORD_CHARACTER.test(before)) && !(after && WORD_CHARACTER.test(after));
    if (wholeToken || UNSEGMENTED_LANGUAGES.has(language) || ATTACHED_MORPHEME_LANGUAGES.has(language)) {
      const unitIndex = sentenceUnits.findIndex(unit => unit.start <= start && unit.end >= end);
      matches.push({start,end,wholeToken,unitIndex});
    }
    if (matches.length > 20_000) throw new RangeError("Demasiadas coincidencias de marcadores pragmáticos/figurativos.");
    if (match[0].length === 0) expression.lastIndex++;
  }

  // Prefer observed whole-token evidence within each sentence. This prevents
  // short markers such as Indonesian "Ya" matching inside words such as "saya".
  const wholeTokenUnits = new Set(matches
    .filter(item => item.wholeToken && item.unitIndex >= 0)
    .map(item => item.unitIndex));
  return Object.freeze(matches
    .filter(item => item.wholeToken || item.unitIndex < 0 || !wholeTokenUnits.has(item.unitIndex))
    .map(({start,end}) => Object.freeze({start,end})));
}

function targetSpansInUnit(
  snapshot: DocumentSnapshot,
  unit: TextEvidence,
  sourceSpans: readonly DraftSpanRecord[],
  requiredNames: readonly string[]
): readonly PragmaticFigurativeSpanEvidence[] | null {
  const output: PragmaticFigurativeSpanEvidence[] = [];
  for (const sourceSpan of sourceSpans) {
    const matches = targetLiteralMatches(snapshot, sourceSpan.text, [unit])
      .filter(match => match.start >= unit.start && match.end <= unit.end);
    const match = matches[0];
    if (!match) {
      if (requiredNames.includes(sourceSpan.spanName)) return null;
      continue;
    }
    output.push(Object.freeze({
      spanName: sourceSpan.spanName,
      evidence: makeEvidence(snapshot, match.start, match.end)
    }));
  }
  return Object.freeze(output);
}


function validateDraft(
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
      !nonEmpty(row.sampleKind) ||
      row.annotationStatus !== "candidate" ||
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
    throw new TypeError("Borrador pragmático/figurativo inválido, de otro locale o no elegible para producción.");
  }
  seenIds.add(row.entryId);
}

function reviewTask(input: {
  readonly id: string;
  readonly language: Language;
  readonly variantTag: string;
  readonly phenomenon: PragmaticFigurativeHumanReviewTask["phenomenon"];
  readonly evidence: TextEvidence;
  readonly dimensions: readonly PragmaticFigurativeQualityDimension[];
}): PragmaticFigurativeHumanReviewTask {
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

export function analyzeMultilingualPragmaticFigurativeCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly drafts: readonly unknown[];
}): MultilingualPragmaticFigurativeCandidateAnalysisReport {
  const snapshot = input?.snapshot;
  if (!snapshot || typeof snapshot.text !== "string" ||
      !nonEmpty(snapshot.projectId) || !nonEmpty(snapshot.documentId) ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.language !== "string" || snapshot.language === "und") {
    throw new TypeError("Se requiere un snapshot con un idioma objetivo y texto fuente íntegro.");
  }
  if (snapshot.text.length > 2_000_000) {
    throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.drafts) || input.drafts.length === 0 ||
      input.drafts.length > MAX_PRAGMATIC_FIGURATIVE_DRAFTS) {
    throw new RangeError("Se requieren entre 1 y 1.000 borradores pragmáticos o figurativos.");
  }

  const seenIds = new Set<string>();
  const pragmatics: PragmaticInterpretationCandidate[] = [];
  const figurative: FigurativeInterpretationCandidate[] = [];
  const tasks: PragmaticFigurativeHumanReviewTask[] = [];
  const sentenceUnits = segmentMultilingualSentenceUnits(snapshot).units;
  const sentenceUnitEvidence = sentenceUnits.map(unit => unit.evidence);

  for (const draft of input.drafts) {
    validateDraft(draft, snapshot, seenIds);
    const row = draft;
    const review = row.review as RecordValue;
    const referenceSampleText = textSource(row);
    if (referenceSampleText === null) {
      throw new TypeError("El borrador debe incluir su texto de referencia original.");
    }
    validateSourceEnvelope(row, referenceSampleText);

    // Validate annotation spans against the reference sample, then search their
    // surface cues in the independent target document being analyzed.
    const referenceSpans = Object.entries(row)
      .filter(([key, value]) => key.endsWith("Span") && key !== "sentenceSpan" &&
        value !== undefined && value !== null)
      .map(([key, value]) => validateDraftSpan(referenceSampleText, value, key));

    const referenceContext = nonEmpty(row.requestTurn) ? row.requestTurn
      : nonEmpty(row.situationContext) ? row.situationContext
      : null;

    if (row.family === "literary-figurative-language") {
      if ((row.sampleKind !== "simile" && row.sampleKind !== "metaphor") ||
          row.figurativeReading !== "non-literal-candidate") {
        throw new TypeError("La figura literaria debe declarar símil/metáfora y lectura no literal candidata.");
      }
      const byName = new Map(referenceSpans.map(item => [item.spanName, item]));
      const referenceFigure = byName.get("figurativeSpan");
      const referenceTenor = byName.get("tenorSpan");
      const referenceVehicle = byName.get("vehicleSpan");
      if (!referenceFigure || !referenceTenor || !referenceVehicle) {
        throw new TypeError("La figura debe incluir figurativeSpan, tenorSpan y vehicleSpan verificables.");
      }
      const comparisonMarker = byName.get("comparisonMarkerSpan");
      const targetMatches = targetLiteralMatches(snapshot, referenceFigure.text, sentenceUnitEvidence);
      for (const match of targetMatches) {
        const unit = sentenceUnits.find(item =>
          item.evidence.start <= match.start && item.evidence.end >= match.end
        )?.evidence ?? makeEvidence(snapshot, match.start, match.end);
        const targetSpans = targetSpansInUnit(
          snapshot, unit, referenceSpans, ["figurativeSpan", "tenorSpan", "vehicleSpan"]
        );
        if (!targetSpans) continue;
        const byTargetName = new Map(targetSpans.map(item => [item.spanName, item.evidence]));
        const figurativeEvidence = byTargetName.get("figurativeSpan");
        const tenorEvidence = byTargetName.get("tenorSpan");
        const vehicleEvidence = byTargetName.get("vehicleSpan");
        if (!figurativeEvidence || !tenorEvidence || !vehicleEvidence) continue;
        const comparisonMarkerEvidence = comparisonMarker
          ? byTargetName.get("comparisonMarkerSpan") ?? null
          : null;
        const candidate = Object.freeze({
          candidateId: "figurative:" + row.entryId + ":" + match.start,
          sourceEntryId: row.entryId as string,
          language: snapshot.language as Language,
          variantTag: row.variantTag as string,
          figureKind: row.sampleKind,
          readingLabel: "non-literal-candidate" as const,
          sourceEvidence: unit,
          referenceSampleText,
          figurativeEvidence,
          comparisonMarkerEvidence,
          tenorEvidence,
          vehicleEvidence,
          status: "figurative-reading-candidate-not-confirmed" as const,
          reviewStatus: "awaiting-two-independent-competent-native-reviews" as const
        });
        figurative.push(candidate);
        tasks.push(reviewTask({
          id: candidate.candidateId,
          language: snapshot.language as Language,
          variantTag: row.variantTag as string,
          phenomenon: "figurative-language",
          evidence: unit,
          dimensions: ["grammar", "lexicalFit", "naturalness", "pragmatics", "regionalFit"]
        }));
      }
      continue;
    }

    const isSpeechAct = row.family === "literary-pragmatics-speech-acts";
    const isRegister = row.family === "literary-pragmatics-register-and-politeness";
    if (!isSpeechAct && !isRegister) {
      throw new TypeError("Familia pragmática/figurativa no reconocida.");
    }
    const primarySpanName = isRegister ? "registerCueSpan" : "actMarkerSpan";
    const primarySpan = referenceSpans.find(item => item.spanName === primarySpanName);
    if (!primarySpan) {
      throw new TypeError(isRegister
        ? "La anotación de registro necesita registerCueSpan."
        : "El acto de habla necesita actMarkerSpan.");
    }

    for (const match of targetLiteralMatches(snapshot, primarySpan.text, sentenceUnitEvidence)) {
      const unit = sentenceUnits.find(item =>
        item.evidence.start <= match.start && item.evidence.end >= match.end
      )?.evidence ?? makeEvidence(snapshot, match.start, match.end);
      const targetSpans = targetSpansInUnit(snapshot, unit, referenceSpans, [primarySpanName]);
      if (!targetSpans) continue;
      const candidate = Object.freeze({
        candidateId: "pragmatic:" + row.entryId + ":" + match.start,
        sourceEntryId: row.entryId as string,
        language: snapshot.language as Language,
        variantTag: row.variantTag as string,
        sampleKind: row.sampleKind as string,
        readingLabel: (nonEmpty(row.readingStatus) ? row.readingStatus
          : nonEmpty(row.registerLabel) ? row.registerLabel
          : row.sampleKind) as string,
        sourceEvidence: unit,
        referenceSampleText,
        markedSpans: targetSpans,
        dialogueContext: referenceContext,
        regionalReviewRequired: isRegister || review.regionalRegisterStatus === "pending" ||
          review.culturalReviewStatus === "pending",
        status: "pragmatic-reading-candidate-not-confirmed" as const,
        reviewStatus: "awaiting-two-independent-competent-native-reviews" as const
      });
      pragmatics.push(candidate);
      tasks.push(reviewTask({
        id: candidate.candidateId,
        language: snapshot.language as Language,
        variantTag: row.variantTag as string,
        phenomenon: isRegister ? "register-and-politeness" : "speech-act",
        evidence: unit,
        dimensions: isRegister
          ? ["grammar", "lexicalFit", "naturalness", "pragmatics", "regionalFit"]
          : ["grammar", "lexicalFit", "naturalness", "pragmatics"]
      }));
    }
  }

  const speechActCandidates = pragmatics.filter(item =>
    item.sampleKind !== "formal-register-request" && item.sampleKind !== "informal-register-request"
  );
  const registerCandidates = pragmatics.length - speechActCandidates.length;
  return Object.freeze({
    version: MULTILINGUAL_PRAGMATIC_FIGURATIVE_ANALYSIS_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language as Language,
    variantTag: snapshot.language,
    productionEligible: false,
    sourceProvenance: "project-authored-original-drafts-pending-review",
    pragmaticCandidates: Object.freeze(pragmatics),
    figurativeCandidates: Object.freeze(figurative),
    humanReviewQueue: Object.freeze(tasks),
    idiomaticExpressionCoverage: "no-reviewed-idiom-inventory",
    culturalInterpretationStatus: "candidate-only-native-regional-review-required",
    counts: Object.freeze({
      suppliedDrafts: input.drafts.length,
      speechActCandidates: speechActCandidates.length,
      registerCandidates,
      figurativeCandidates: figurative.length,
      markedSpanCount: pragmatics.reduce((count, item) => count + item.markedSpans.length, 0) +
        figurative.length * 3 + figurative.filter(item => item.comparisonMarkerEvidence !== null).length,
      humanReviewTasks: tasks.length
    }),
    limitations: Object.freeze([
      "Las etiquetas de actos de habla y registro proceden de borradores originales sin revisión nativa; son hipótesis, no intenciones confirmadas.",
      "El contexto de petición/situación se conserva como contexto declarativo del borrador, no como evidencia de que el interlocutor realmente lo haya compartido.",
      "Símiles y metáforas conservan tenor, vehículo y spans exactos, pero no deciden si una lectura literal alternativa es imposible.",
      "No se deducen normas culturales, cortesía, edad, jerarquía, ironía ni adecuación regional solo a partir de una etiqueta de registro.",
      "La cobertura de modismos sigue vacía: el inventario de figuras literarias no equivale a un inventario revisado de expresiones idiomáticas.",
      "Cada entrada requiere dos revisiones competentes independientes; el desacuerdo exige un tercer adjudicador.",
      "Todos los resultados siguen como candidatos no gold y no pueden admitirse automáticamente en el producto."
    ])
  });
}
