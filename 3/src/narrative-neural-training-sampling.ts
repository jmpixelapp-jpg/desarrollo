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
  readonly method: "deterministic-task-locale-work-positive-supported-3-to-1-v2";
  readonly scope: "train-only";
  readonly maxAbsentPerPresent: number;
  readonly totalExamplesBefore: number;
  readonly totalExamplesAfter: number;
  readonly totalNegativesDropped: number;
  readonly positiveExamplesPreserved: true;
  readonly calibrationAndTestUnchanged: true;
  readonly byTask: Readonly<Record<string, NarrativeNeuralTrainingNegativeCapTaskReport>>;
  readonly byTaskAndLocale: Readonly<Record<string, Readonly<{ before: NarrativeNeuralTrainingLabelCounts; after: NarrativeNeuralTrainingLabelCounts; negativesDropped: number }>>>;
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
  rows: readonly NarrativeNeuralExample[]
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
      rows: [...workRows].sort((a, b) => stableOrder(a.id, b.id, task + ":" + locale + ":" + workId)),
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
 * Caps weak negative labels independently within each exact locale/task.
 * Every positive remains; a locale receives weak negatives only when that
 * locale has positive support for the same task. Work queues keep selection
 * deterministic and spread retained negatives across works. Calibration and
 * test inputs are rejected rather than silently changed.
 */
export function capNarrativeNeuralTrainingWeakNegatives(
  rows: readonly NarrativeNeuralExample[],
  maximumAbsentPerPresent = NARRATIVE_NEURAL_MAX_TRAIN_NEGATIVES_PER_POSITIVE
): NarrativeNeuralTrainingNegativeCapResult {
  invariant(Array.isArray(rows) && rows.length > 0 && rows.length <= 100_000,
    "Se requiere un conjunto train no vacío y acotado.");
  invariant(Number.isSafeInteger(maximumAbsentPerPresent) &&
    maximumAbsentPerPresent >= 1 && maximumAbsentPerPresent <= 20,
    "El límite de negativos por positivo debe estar entre 1 y 20.");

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
    const taskRows = byTask.get(row.task) ?? [];
    taskRows.push(row);
    byTask.set(row.task, taskRows);
  }

  const retainedIds = new Set<string>();
  const reportByTask: Record<string, NarrativeNeuralTrainingNegativeCapTaskReport> = {};
  const reportByTaskAndLocale: Record<string, {
    before: NarrativeNeuralTrainingLabelCounts;
    after: NarrativeNeuralTrainingLabelCounts;
    negativesDropped: number;
  }> = {};
  let totalNegativesDropped = 0;

  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const taskRows = byTask.get(task) ?? [];
    const present = taskRows.filter(row => row.label === "signal-present");
    const absent = taskRows.filter(row => row.label === "signal-absent");
    for (const row of present) retainedIds.add(row.id);

    const byLocale = new Map<string, NarrativeNeuralExample[]>();
    for (const row of taskRows) {
      const locale = row.language + "/" + row.variant;
      const group = byLocale.get(locale) ?? [];
      group.push(row);
      byLocale.set(locale, group);
    }
    const selectedAbsent: NarrativeNeuralExample[] = [];
    for (const [locale, localeRows] of [...byLocale.entries()]
      .sort(([a], [b]) => stableOrder(a, b, task + ":locale"))) {
      const localePresent = localeRows.filter(row => row.label === "signal-present");
      const localeAbsent = localeRows.filter(row => row.label === "signal-absent");
      // A task with no positive support anywhere cannot be learned yet; retain
      // its negatives so the downstream two-class readiness gate fails loudly.
      // Once a task has positives, discard negatives from locales with no
      // positive evidence instead of teaching the model that the locale itself
      // implies absence.
      const localeLimit = present.length === 0
        ? localeAbsent.length
        : Math.min(localeAbsent.length, localePresent.length * maximumAbsentPerPresent);
      const queue = createLocaleQueue(task, locale, localeAbsent);
      const selectedLocaleAbsent: NarrativeNeuralExample[] = [];
      for (let index = 0; index < localeLimit; index += 1) {
        const next = queue.take();
        if (!next) break;
        selectedLocaleAbsent.push(next);
        selectedAbsent.push(next);
        retainedIds.add(next.id);
      }
      reportByTaskAndLocale[task + ":" + locale] = Object.freeze({
        before: countLabels(localeRows),
        after: Object.freeze({ present: localePresent.length, absent: selectedLocaleAbsent.length }),
        negativesDropped: localeAbsent.length - selectedLocaleAbsent.length
      });
    }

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
    method: "deterministic-task-locale-work-positive-supported-3-to-1-v2",
    scope: "train-only",
    maxAbsentPerPresent: maximumAbsentPerPresent,
    totalExamplesBefore: rows.length,
    totalExamplesAfter: selected.length,
    totalNegativesDropped,
    positiveExamplesPreserved: true,
    calibrationAndTestUnchanged: true,
    byTask: Object.freeze(reportByTask),
    byTaskAndLocale: Object.freeze(reportByTaskAndLocale)
  });
  return Object.freeze({ examples: Object.freeze(selected), report });
}


export interface NarrativeNeuralExternalWeakCapReport {
  readonly method: "external-weak-labels-excluded-from-semantic-classifier-v1" | "external-weak-label-per-task-class-locale-capped-to-project-support-v2";
  readonly semanticWeakLabelsEnabled: boolean;
  readonly externalTrainBefore: number;
  readonly externalTrainAfter: number;
  readonly externalTrainDropped: number;
  readonly externalNonTrainPreserved: number;
  readonly byTaskAndLabel: Readonly<Record<string, Readonly<{ referenceSupport: number; before: number; after: number }>>>;
  readonly byTaskLabelLocale: Readonly<Record<string, Readonly<{ referenceSupport: number; before: number; after: number }>>>;
}

export interface NarrativeNeuralExternalWeakCapResult {
  readonly examples: readonly NarrativeNeuralExample[];
  readonly report: NarrativeNeuralExternalWeakCapReport;
}

/**
 * External text remains useful for language modelling, but automatically
 * generated narrative cue labels must not swamp the project's own supervision.
 * By default, external weak labels are excluded from semantic classification:
 * external text is still used by the separate language-model objective, but
 * lexical cue heuristics are not treated as semantic truth. A capped weak-label
 * experiment requires explicit opt-in. Calibration and test rows pass through.
 */
export function capExternalNarrativeWeakExamplesToProjectSupport(
  externalRows: readonly NarrativeNeuralExample[],
  projectRows: readonly NarrativeNeuralExample[],
  options: { readonly allowWeakLabels?: boolean } = {}
): NarrativeNeuralExternalWeakCapResult {
  invariant(Array.isArray(externalRows) && Array.isArray(projectRows),
    "Los ejemplos externos y de referencia deben ser arrays.");
  const reference = new Map<string, number>();
  for (const row of projectRows) {
    if (row.provenance?.origin !== "project-original" ||
        row.provenance.split !== "train" || row.provenance.purpose !== "training") continue;
    const key = row.task + ":" + row.label + ":" + row.language + "/" + row.variant;
    reference.set(key, (reference.get(key) ?? 0) + 1);
  }
  const externalTrain = externalRows.filter(row =>
    row.provenance?.split === "train" && row.provenance.purpose === "training");
  const externalNonTrain = externalRows.filter(row =>
    row.provenance?.split !== "train" || row.provenance.purpose !== "training");
  const groups = new Map<string, NarrativeNeuralExample[]>();
  for (const row of externalTrain) {
    invariant(row.provenance?.origin === "external-corpus",
      "El limitador externo solo acepta ejemplos de corpus externo en train.");
    invariant(typeof row.language === "string" && typeof row.variant === "string",
      "Cada etiqueta externa requiere idioma y variante exactos.");
    const key = row.task + ":" + row.label + ":" + row.language + "/" + row.variant;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  const retained: NarrativeNeuralExample[] = [];
  const byLocale: Record<string, { referenceSupport: number; before: number; after: number }> = {};
  const byTaskAndLabel: Record<string, { referenceSupport: number; before: number; after: number }> = {};
  for (const [key, rows] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const referenceSupport = reference.get(key) ?? 0;
    const limit = options.allowWeakLabels === true ? Math.min(rows.length, referenceSupport) : 0;
    const [task, label, locale] = [rows[0]!.task, rows[0]!.label, rows[0]!.language + "/" + rows[0]!.variant];
    const localeQueue = createLocaleQueue(task, locale, rows);
    const selected: NarrativeNeuralExample[] = [];
    for (let index = 0; index < limit; index += 1) {
      const next = localeQueue.take();
      if (next) selected.push(next);
    }
    retained.push(...selected);
    byLocale[key] = Object.freeze({ referenceSupport, before: rows.length, after: selected.length });
    const summaryKey = task + ":" + label;
    const summary = byTaskAndLabel[summaryKey] ?? { referenceSupport: 0, before: 0, after: 0 };
    byTaskAndLabel[summaryKey] = {
      referenceSupport: summary.referenceSupport + referenceSupport,
      before: summary.before + rows.length,
      after: summary.after + selected.length
    };
  }
  const selectedIds = new Set(retained.map(row => row.id));
  const orderedTrain = externalTrain.filter(row => selectedIds.has(row.id));
  const examples = [...orderedTrain, ...externalNonTrain];
  return Object.freeze({
    examples: Object.freeze(examples),
    report: Object.freeze({
      method: options.allowWeakLabels === true
        ? "external-weak-label-per-task-class-locale-capped-to-project-support-v2" as const
        : "external-weak-labels-excluded-from-semantic-classifier-v1" as const,
      semanticWeakLabelsEnabled: options.allowWeakLabels === true,
      externalTrainBefore: externalTrain.length,
      externalTrainAfter: orderedTrain.length,
      externalTrainDropped: externalTrain.length - orderedTrain.length,
      externalNonTrainPreserved: externalNonTrain.length,
      byTaskAndLabel: Object.freeze(Object.fromEntries(Object.entries(byTaskAndLabel).map(([key,value])=>[key,Object.freeze(value)]))),
      byTaskLabelLocale: Object.freeze(byLocale)
    })
  });
}
