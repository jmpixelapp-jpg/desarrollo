import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { NARRATIVE_NEURAL_SEQUENCE_TASKS } from "./narrative-neural-sequence-engine.js";

export const NARRATIVE_NEURAL_MAX_TRAIN_NEGATIVES_PER_POSITIVE = 3 as const;

export interface NarrativeNeuralTrainingLabelCounts {
  readonly present: number;
  readonly absent: number;
}

export interface NarrativeNeuralTrainingNegativeCapTaskReport {
  readonly before: NarrativeNeuralTrainingLabelCounts;
  readonly after: NarrativeNeuralTrainingLabelCounts;
  readonly negativesDropped: number;
  readonly negativeToPositiveRatioAfter: number | null;
}

export interface NarrativeNeuralTrainingNegativeCapReport {
  readonly method: "deterministic-task-locale-cross-task-hard-negative-round-robin-3-to-1-v3";
  readonly scope: "train-only";
  readonly maxAbsentPerPresent: number;
  readonly totalExamplesBefore: number;
  readonly totalExamplesAfter: number;
  readonly totalNegativesDropped: number;
  readonly positiveExamplesPreserved: true;
  readonly calibrationAndTestUnchanged: true;
  readonly byTask: Readonly<Record<string, NarrativeNeuralTrainingNegativeCapTaskReport>>;
}

export interface NarrativeNeuralTrainingNegativeCapResult {
  readonly examples: readonly NarrativeNeuralExample[];
  readonly report: NarrativeNeuralTrainingNegativeCapReport;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

function stableHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function stableOrder(a: string, b: string, seed: string): number {
  const left = stableHash(seed + ":" + a);
  const right = stableHash(seed + ":" + b);
  return left - right || a.localeCompare(b);
}

function countLabels(rows: readonly NarrativeNeuralExample[]): NarrativeNeuralTrainingLabelCounts {
  return Object.freeze({
    present: rows.filter(row => row.label === "signal-present").length,
    absent: rows.filter(row => row.label === "signal-absent").length
  });
}

interface WorkQueue {
  readonly workId: string;
  readonly rows: readonly NarrativeNeuralExample[];
  cursor: number;
}

interface LocaleQueue {
  readonly locale: string;
  readonly works: WorkQueue[];
  cursor: number;
  take(): NarrativeNeuralExample | undefined;
}

function createLocaleQueue(
  task: NarrativeNeuralTask,
  locale: string,
  rows: readonly NarrativeNeuralExample[],
  scoreHardness?: (row: NarrativeNeuralExample) => number
): LocaleQueue {
  const byWork = new Map<string, NarrativeNeuralExample[]>();
  for (const row of rows) {
    const workId = row.provenance.workId;
    const group = byWork.get(workId) ?? [];
    group.push(row);
    byWork.set(workId, group);
  }
  const works = [...byWork.entries()]
    .sort(([a], [b]) => stableOrder(a, b, task + ":" + locale + ":work"))
    .map(([workId, workRows]) => ({
      workId,
      rows: [...workRows].sort((a, b) => {
        const scoreA = scoreHardness ? scoreHardness(a) : 0;
        const scoreB = scoreHardness ? scoreHardness(b) : 0;
        return scoreB - scoreA || stableOrder(a.id, b.id, task + ":" + locale + ":" + workId);
      }),
      cursor: 0
    }));
  return {
    locale,
    works,
    cursor: 0,
    take(): NarrativeNeuralExample | undefined {
      if (works.length === 0) return undefined;
      for (let attempt = 0; attempt < works.length; attempt += 1) {
        const work = works[this.cursor]!;
        this.cursor = (this.cursor + 1) % works.length;
        if (work.cursor < work.rows.length) {
          const selected = work.rows[work.cursor];
          work.cursor += 1;
          return selected;
        }
      }
      return undefined;
    }
  };
}

/**
 * Caps only weak negative labels in a train split. Every positive remains,
 * and negative sampling cycles across exact locale pairs and independent
 * works before taking a second example from any locale. Calibration and test
 * inputs are rejected rather than silently changed.
 */
export function capNarrativeNeuralTrainingWeakNegatives(
  rows: readonly NarrativeNeuralExample[],
  maximumAbsentPerPresent = NARRATIVE_NEURAL_MAX_TRAIN_NEGATIVES_PER_POSITIVE,
  options: { readonly hardNegativeScore?: (row: NarrativeNeuralExample) => number } = {}
): NarrativeNeuralTrainingNegativeCapResult {
  invariant(Array.isArray(rows) && rows.length > 0 && rows.length <= 100_000,
    "Se requiere un conjunto train no vacío y acotado.");
  invariant(Number.isSafeInteger(maximumAbsentPerPresent) &&
    maximumAbsentPerPresent >= 1 && maximumAbsentPerPresent <= 20,
    "El límite de negativos por positivo debe estar entre 1 y 20.");
  invariant(options && typeof options === "object" &&
    (options.hardNegativeScore === undefined || typeof options.hardNegativeScore === "function"),
    "La puntuación opcional de negativos difíciles debe ser una función.");

  const ids = new Set<string>();
  const byTask = new Map<NarrativeNeuralTask, NarrativeNeuralExample[]>();
  for (const row of rows) {
    invariant(row && typeof row === "object" &&
      typeof row.id === "string" && row.id.length > 0 &&
      row.provenance?.split === "train" && row.provenance.purpose === "training",
      "El limitador acepta exclusivamente ejemplos de la partición train.");
    invariant(NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(row.task),
      "Tarea neuronal no admitida.");
    invariant(row.label === "signal-present" || row.label === "signal-absent",
      "Etiqueta débil no admitida.");
    invariant(typeof row.language === "string" && row.language.length > 0 &&
      typeof row.variant === "string" && row.variant.length > 0 &&
      typeof row.provenance.workId === "string" && row.provenance.workId.length > 0,
      "Cada ejemplo train requiere idioma, variante y obra.");
    invariant(!ids.has(row.id), "ID train duplicado: " + row.id);
    ids.add(row.id);
    if (row.label === "signal-absent" && options.hardNegativeScore) {
      const score = options.hardNegativeScore(row);
      invariant(typeof score === "number" && Number.isFinite(score) && score >= 0,
        "La puntuación de negativo difícil debe ser finita y no negativa.");
    }
    const taskRows = byTask.get(row.task) ?? [];
    taskRows.push(row);
    byTask.set(row.task, taskRows);
  }

  const retainedIds = new Set<string>();
  const reportByTask: Record<string, NarrativeNeuralTrainingNegativeCapTaskReport> = {};
  let totalNegativesDropped = 0;

  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const taskRows = byTask.get(task) ?? [];
    const present = taskRows.filter(row => row.label === "signal-present");
    const absent = taskRows.filter(row => row.label === "signal-absent");
    for (const row of present) retainedIds.add(row.id);

    const selectedAbsent: NarrativeNeuralExample[] = [];
    if (present.length === 0) {
      // A task with no positive supervision cannot establish a locale prior;
      // retain its negatives for the existing explicit missing-positive gate.
      selectedAbsent.push(...absent);
    } else {
      const positiveByLocale = new Map<string, number>();
      for (const row of present) {
        const locale = row.language + "/" + row.variant;
        positiveByLocale.set(locale, (positiveByLocale.get(locale) ?? 0) + 1);
      }
      const negativesByLocale = new Map<string, NarrativeNeuralExample[]>();
      for (const row of absent) {
        const locale = row.language + "/" + row.variant;
        const group = negativesByLocale.get(locale) ?? [];
        group.push(row);
        negativesByLocale.set(locale, group);
      }
      // A global 3:1 cap still lets a locale with zero positive support
      // consume the entire negative budget. Bound each exact locale by its
      // own positive support, then round-robin only among supported locales.
      const localeQueues = [...negativesByLocale.entries()]
        .map(([locale, localeRows]) => ({
          queue: createLocaleQueue(task, locale, localeRows, options.hardNegativeScore),
          quota: Math.min(localeRows.length,
            (positiveByLocale.get(locale) ?? 0) * maximumAbsentPerPresent),
          selected: 0
        }))
        .filter(item => item.quota > 0)
        .sort((a, b) => stableOrder(a.queue.locale, b.queue.locale, task + ":locale"));
      const negativeLimit = localeQueues.reduce((sum, item) => sum + item.quota, 0);
      while (selectedAbsent.length < negativeLimit) {
        let progressed = false;
        for (const item of localeQueues) {
          if (selectedAbsent.length >= negativeLimit) break;
          if (item.selected >= item.quota) continue;
          const next = item.queue.take();
          if (next) {
            selectedAbsent.push(next);
            item.selected += 1;
            retainedIds.add(next.id);
            progressed = true;
          }
        }
        if (!progressed) break;
      }
    }
    for (const row of selectedAbsent) retainedIds.add(row.id);

    const after = Object.freeze({ present: present.length, absent: selectedAbsent.length });
    invariant(after.present === present.length,
      "El limitador no puede eliminar positivos: " + task);
    invariant(after.present === 0 || after.absent <= after.present * maximumAbsentPerPresent,
      "El ratio negativo/positivo excede el límite para " + task);
    const dropped = absent.length - selectedAbsent.length;
    totalNegativesDropped += dropped;
    reportByTask[task] = Object.freeze({
      before: countLabels(taskRows),
      after,
      negativesDropped: dropped,
      negativeToPositiveRatioAfter: after.present > 0 ? after.absent / after.present : null
    });
  }

  const selected = rows.filter(row => retainedIds.has(row.id));
  invariant(selected.length === rows.length - totalNegativesDropped,
    "El total seleccionado no coincide con los negativos eliminados.");
  const report: NarrativeNeuralTrainingNegativeCapReport = Object.freeze({
    method: "deterministic-task-locale-cross-task-hard-negative-round-robin-3-to-1-v3",
    scope: "train-only",
    maxAbsentPerPresent: maximumAbsentPerPresent,
    totalExamplesBefore: rows.length,
    totalExamplesAfter: selected.length,
    totalNegativesDropped,
    positiveExamplesPreserved: true,
    calibrationAndTestUnchanged: true,
    byTask: Object.freeze(reportByTask)
  });
  return Object.freeze({ examples: Object.freeze(selected), report });
}
