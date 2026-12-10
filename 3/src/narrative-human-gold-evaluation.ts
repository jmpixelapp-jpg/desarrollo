/**
 * COMPRENSIÓN-30 — validación de evaluación humana de historias completas.
 *
 * Este módulo NO genera etiquetas ni convierte heurísticas en verdad de referencia.
 * Solo admite anotaciones humanas con evidencia localizable, doble revisión y
 * adjudicación explícita; mantiene la identidad de obra para evitar fugas entre splits.
 */
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const HUMAN_GOLD_TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);

/** Guía operacional compartida; las anotaciones siguen siendo decisiones humanas. */
export const HUMAN_GOLD_TASK_RUBRICS: Readonly<Record<NarrativeNeuralTask, string>> = Object.freeze({
  character: "Identifica entidades/personajes persistentes; separa alias, homónimos y cambios de identidad con evidencia.",
  memory: "Marca recuerdos explícitos o inferibles con evidencia; distingue evento recordado, personaje que recuerda y momento de evocación.",
  event: "Anota sucesos con participantes y evidencia; separa acciones, estados, planes, hipótesis y sucesos negados.",
  dialogue: "Identifica turnos de habla y cita exacta; atribuye hablante solo con evidencia y permite hablante desconocido.",
  reference: "Resuelve pronombres, demostrativos y expresiones correferenciales a un antecedente explícito; usa uncertain si hay ambigüedad.",
  temporal: "Anota relaciones antes/después, simultaneidad, duración y flashback según tiempo de la historia, no orden de narración.",
  causal: "Marca causa/consecuencia solo cuando el texto sustenta relación causal; no confundir sucesión temporal con causalidad.",
  coherence: "Evalúa continuidad global de entidades, hechos, objetivos y restricciones; registra contradicciones y evidencia en contexto."
});

export type HumanGoldSplit = "train" | "calibration" | "test";
export type AnnotationPolarity = "present" | "absent" | "uncertain";

export interface EvidenceSpan {
  /** Offsets UTF-16 [start,end), compatibles con String.slice. */
  readonly start: number;
  readonly end: number;
  readonly quote: string;
}
export interface HumanTaskJudgment {
  readonly task: NarrativeNeuralTask;
  readonly annotatorId: string;
  readonly polarity: AnnotationPolarity;
  readonly evidence: readonly EvidenceSpan[];
  readonly rationale: string;
}
export interface AdjudicatedTaskJudgment {
  readonly task: NarrativeNeuralTask;
  readonly polarity: AnnotationPolarity;
  readonly evidence: readonly EvidenceSpan[];
  readonly rationale: string;
  readonly adjudicatorId: string;
  readonly resolvedDisagreement: boolean;
}
export interface HumanGoldStorySegment {
  readonly segmentId: string;
  readonly workId: string;
  readonly storyId: string;
  readonly sequenceIndex: number;
  readonly text: string;
  readonly language: string;
  readonly variant: string;
  readonly split: HumanGoldSplit;
  readonly annotatorJudgments: readonly HumanTaskJudgment[];
  readonly adjudicated: readonly AdjudicatedTaskJudgment[];
}
export interface HumanGoldValidationIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}
export interface HumanGoldLocaleCoverage {
  readonly language: string;
  readonly variant: string;
  readonly storyCount: number;
  readonly segmentCount: number;
  readonly taskCoverage: Readonly<Record<NarrativeNeuralTask, number>>;
}
export interface HumanGoldValidationReport {
  readonly valid: boolean;
  readonly issues: readonly HumanGoldValidationIssue[];
  readonly storyCount: number;
  readonly segmentCount: number;
  readonly taskCoverage: Readonly<Record<NarrativeNeuralTask, number>>;
  /** All 97 target variants, including explicit zero-coverage entries. */
  readonly localeCoverageByVariant: Readonly<Record<string, HumanGoldLocaleCoverage>>;
  readonly adjudicatedDisagreements: number;
  readonly annotatorAgreementByTask: Readonly<Record<NarrativeNeuralTask, {
    readonly pairCount: number;
    readonly agreements: number;
    readonly agreementRate: number | null;
  }>>;
}

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value === value.trim();
const taskSet = new Set<string>(HUMAN_GOLD_TASKS);
const splitSet = new Set<string>(["train", "calibration", "test"]);
const polaritySet = new Set<string>(["present", "absent", "uncertain"]);

function validateEvidence(
  text: string, spans: readonly EvidenceSpan[], path: string, issues: HumanGoldValidationIssue[],
  required: boolean
): void {
  if (!Array.isArray(spans) || (required && spans.length === 0)) {
    issues.push({ code: "EVIDENCE_REQUIRED", path, message: "La decisión necesita al menos un fragmento de evidencia." });
    return;
  }
  for (let i = 0; i < spans.length; i += 1) {
    const span = spans[i];
    if (!span || typeof span !== "object" || !Number.isInteger(span.start) || !Number.isInteger(span.end) ||
        span.start < 0 || span.end <= span.start || span.end > text.length ||
        !isText(span.quote) || text.slice(span.start, span.end) !== span.quote) {
      issues.push({ code: "EVIDENCE_SPAN_INVALID", path: path + "[" + i + "]",
        message: "El fragmento debe coincidir exactamente con los offsets UTF-16 del segmento." });
    }
  }
}

/** Valida anotaciones, doble anotación independiente y decisión final humana por tarea. */
export function validateHumanGoldStory(
  segments: readonly HumanGoldStorySegment[]
): HumanGoldValidationReport {
  const issues: HumanGoldValidationIssue[] = [];
  const ids = new Set<string>();
  const storySplits = new Map<string, HumanGoldSplit>();
  const workSplits = new Map<string, HumanGoldSplit>();
  const storySequences = new Map<string, Set<number>>();
  const storyLocales = new Map<string, string>();
  const storyKeysByLocale = new Map<string, Set<string>>();
  const localeCoverage = new Map<string, { language: string; variant: string; storyCount: number; segmentCount: number; taskCoverage: Record<NarrativeNeuralTask, number> }>();
  for (const [language, variants] of Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)) {
    for (const variant of variants) localeCoverage.set(variant, { language, variant, storyCount: 0, segmentCount: 0,
      taskCoverage: Object.fromEntries(HUMAN_GOLD_TASKS.map(task => [task, 0])) as Record<NarrativeNeuralTask, number> });
  }
  const taskCoverage = Object.fromEntries(HUMAN_GOLD_TASKS.map(task => [task, 0])) as Record<NarrativeNeuralTask, number>;
  let adjudicatedDisagreements = 0;
  const agreementCounts = Object.fromEntries(HUMAN_GOLD_TASKS.map(task => [task, { pairCount: 0, agreements: 0 }])) as
    Record<NarrativeNeuralTask, { pairCount: number; agreements: number }>;
  const storyKeys = new Set<string>();

  if (!Array.isArray(segments) || segments.length === 0) {
    issues.push({ code: "EMPTY_STORY", path: "segments", message: "La evaluación requiere al menos un segmento." });
  }

  for (let i = 0; i < (segments?.length ?? 0); i += 1) {
    const segment = segments[i];
    const path = "segments[" + i + "]";
    if (!segment || !isText(segment.segmentId) || !isText(segment.workId) ||
        !isText(segment.storyId) || !isText(segment.text) || !isText(segment.language) ||
        !isText(segment.variant) || !Number.isInteger(segment.sequenceIndex) || segment.sequenceIndex < 0) {
      issues.push({ code: "SEGMENT_METADATA_INVALID", path, message: "Metadatos y texto del segmento incompletos o no canónicos." });
      continue;
    }
    if (ids.has(segment.segmentId)) issues.push({ code: "DUPLICATE_SEGMENT", path, message: "segmentId duplicado." });
    ids.add(segment.segmentId);
    if (!splitSet.has(segment.split)) issues.push({ code: "SPLIT_INVALID", path: path + ".split", message: "Partición no admitida." });

    const previousWorkSplit = workSplits.get(segment.workId);
    if (previousWorkSplit && previousWorkSplit !== segment.split) {
      issues.push({ code: "WORK_SPLIT_LEAKAGE", path, message: "Una obra completa debe permanecer en una sola partición, incluso si contiene varias historias." });
    } else workSplits.set(segment.workId, segment.split);

    const storyKey = segment.workId + "::" + segment.storyId;
    const localeKey = segment.language + "/" + segment.variant;
    const expectedVariants = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[segment.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    if (!expectedVariants?.includes(segment.variant)) {
      issues.push({ code: "LOCALE_NOT_IN_TARGET", path: path + ".variant", message: "La pareja idioma/variante no pertenece al catálogo objetivo 30/97." });
    }
    const previousLocale = storyLocales.get(storyKey);
    if (previousLocale && previousLocale !== localeKey) {
      issues.push({ code: "STORY_LOCALE_MISMATCH", path, message: "Todos los segmentos de una historia deben conservar el mismo idioma y variante exactos." });
    } else storyLocales.set(storyKey, localeKey);
    const localeEntry = localeCoverage.get(segment.variant);
    if (localeEntry && localeEntry.language === segment.language) {
      if (!storyKeysByLocale.has(localeKey)) storyKeysByLocale.set(localeKey, new Set<string>());
      const localeStories = storyKeysByLocale.get(localeKey)!;
      if (!localeStories.has(storyKey)) { localeStories.add(storyKey); localeEntry.storyCount += 1; }
      localeEntry.segmentCount += 1;
    }
    storyKeys.add(storyKey);
    const previousSplit = storySplits.get(storyKey);
    if (previousSplit && previousSplit !== segment.split) {
      issues.push({ code: "STORY_SPLIT_LEAKAGE", path, message: "Todos los segmentos de una historia deben permanecer en una sola partición." });
    } else storySplits.set(storyKey, segment.split);
    const sequence = storySequences.get(storyKey) ?? new Set<number>();
    if (sequence.has(segment.sequenceIndex)) issues.push({ code: "DUPLICATE_SEQUENCE", path, message: "sequenceIndex repetido dentro de la historia." });
    sequence.add(segment.sequenceIndex);
    storySequences.set(storyKey, sequence);

    const judgments = Array.isArray(segment.annotatorJudgments) ? segment.annotatorJudgments : [];
    const adjudications = Array.isArray(segment.adjudicated) ? segment.adjudicated : [];
    for (const task of HUMAN_GOLD_TASKS) {
      const independent = judgments.filter(j => j?.task === task);
      const final = adjudications.filter(j => j?.task === task);
      const uniqueAnnotators = new Set(independent.map(j => j.annotatorId));
      const taskPath = path + "." + task;
      for (let left = 0; left < independent.length; left += 1) {
        for (let right = left + 1; right < independent.length; right += 1) {
          if (independent[left]!.annotatorId === independent[right]!.annotatorId) continue;
          agreementCounts[task].pairCount += 1;
          if (independent[left]!.polarity === independent[right]!.polarity) agreementCounts[task].agreements += 1;
        }
      }
      if (uniqueAnnotators.size !== independent.length) {
        issues.push({ code: "DUPLICATE_ANNOTATOR_JUDGMENT", path: taskPath, message: "Cada anotador solo puede emitir un juicio por tarea y segmento." });
      }
      if (independent.length !== 2 || uniqueAnnotators.size !== 2) {
        issues.push({ code: "DOUBLE_ANNOTATION_REQUIRED", path: taskPath, message: "Se requieren exactamente dos juicios de dos anotadores humanos independientes por tarea y segmento." });
      }
      if (final.length !== 1) {
        issues.push({ code: "ADJUDICATION_REQUIRED", path: taskPath, message: "Se requiere exactamente una decisión adjudicada por tarea." });
      }
      for (const judgment of independent) {
        if (!taskSet.has(judgment.task) || !isText(judgment.annotatorId) ||
            !polaritySet.has(judgment.polarity) || !isText(judgment.rationale)) {
          issues.push({ code: "JUDGMENT_INVALID", path: taskPath, message: "Juicio humano incompleto." });
        }
        validateEvidence(segment.text, judgment.evidence, taskPath + ".annotatorEvidence", issues, judgment.polarity !== "uncertain");
      }
      const decision = final[0];
      if (decision) {
        if (!polaritySet.has(decision.polarity) || !isText(decision.adjudicatorId) ||
            !isText(decision.rationale) || typeof decision.resolvedDisagreement !== "boolean") {
          issues.push({ code: "ADJUDICATION_INVALID", path: taskPath, message: "Adjudicación incompleta." });
        }
        if (uniqueAnnotators.has(decision.adjudicatorId)) {
          issues.push({ code: "ADJUDICATOR_NOT_INDEPENDENT", path: taskPath,
            message: "La adjudicación debe realizarla una persona distinta de los anotadores del segmento." });
        }
        validateEvidence(segment.text, decision.evidence, taskPath + ".finalEvidence", issues, decision.polarity !== "uncertain");
        if (independent.length === 2) {
          const disagreement = independent[0]!.polarity !== independent[1]!.polarity;
          const annotatedPolarities = new Set(independent.map(j => j.polarity));
          if (!disagreement && decision.polarity !== independent[0]!.polarity) {
            issues.push({ code: "ADJUDICATION_CONTRADICTS_AGREEMENT", path: taskPath,
              message: "La adjudicación no puede contradecir el acuerdo unánime de los dos anotadores." });
          }
          if (disagreement && !annotatedPolarities.has(decision.polarity)) {
            issues.push({ code: "ADJUDICATION_INVENTS_POLARITY", path: taskPath,
              message: "La adjudicación debe elegir una de las dos polaridades humanas en desacuerdo." });
          }
          if (disagreement && !decision.resolvedDisagreement) {
            issues.push({ code: "DISAGREEMENT_UNRESOLVED", path: taskPath, message: "La adjudicación debe declarar y resolver el desacuerdo." });
          }
          if (!disagreement && decision.resolvedDisagreement) {
            issues.push({ code: "FALSE_DISAGREEMENT", path: taskPath,
              message: "No debe marcarse como desacuerdo una tarea en la que ambos anotadores coinciden." });
          }
          if (disagreement && decision.resolvedDisagreement) adjudicatedDisagreements += 1;
        }
        taskCoverage[task] += 1;
        if (localeEntry && localeEntry.language === segment.language) localeEntry.taskCoverage[task] += 1;
      }
    }
    for (const judgment of judgments) {
      if (!taskSet.has(judgment.task)) issues.push({ code: "TASK_UNKNOWN", path: path + ".annotatorJudgments", message: "Tarea desconocida." });
    }
    for (const decision of adjudications) {
      if (!taskSet.has(decision.task)) issues.push({ code: "TASK_UNKNOWN", path: path + ".adjudicated", message: "Tarea desconocida." });
    }
  }
  for (const [storyKey, sequence] of storySequences) {
    const ordered = [...sequence].sort((a, b) => a - b);
    if (ordered.length && (ordered[0] !== 0 || ordered.some((value, index) => value !== index))) {
      issues.push({ code: "STORY_SEQUENCE_INCOMPLETE", path: storyKey, message: "La historia completa debe incluir índices consecutivos desde cero, sin capítulos omitidos." });
    }
  }
  const localeCoverageByVariant = Object.freeze(Object.fromEntries([...localeCoverage.entries()].map(([variant, value]) =>
    [variant, Object.freeze({ ...value, taskCoverage: Object.freeze({ ...value.taskCoverage }) })]
  )) as Record<string, HumanGoldLocaleCoverage>);
  return Object.freeze({
    valid: issues.length === 0,
    issues: Object.freeze(issues),
    storyCount: storyKeys.size,
    segmentCount: segments?.length ?? 0,
    taskCoverage: Object.freeze(taskCoverage),
    localeCoverageByVariant,
    adjudicatedDisagreements,
    annotatorAgreementByTask: Object.freeze(Object.fromEntries(HUMAN_GOLD_TASKS.map(task => {
      const counts = agreementCounts[task];
      return [task, Object.freeze({
        pairCount: counts.pairCount,
        agreements: counts.agreements,
        agreementRate: counts.pairCount > 0 ? counts.agreements / counts.pairCount : null
      })];
    })) as Record<NarrativeNeuralTask, { pairCount: number; agreements: number; agreementRate: number | null }>)
  });
}
