import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeHumanGoldCoverageRow {
  readonly language: string;
  readonly variant: string;
  readonly task: NarrativeNeuralTask;
  readonly label: "signal-present" | "signal-absent";
}

export interface NarrativeHumanGoldLocaleTaskSupport {
  readonly examples: number;
  readonly positive: number;
  readonly negative: number;
  readonly complete: boolean;
}

export interface NarrativeHumanGoldCoverageReport {
  readonly complete: boolean;
  readonly expectedLocaleCount: number;
  readonly coveredLocaleCount: number;
  readonly expectedTaskCount: number;
  readonly missingLocales: readonly string[];
  readonly missingLocaleTaskClasses: readonly string[];
  readonly byLocale: Readonly<Record<string, Readonly<Record<string, NarrativeHumanGoldLocaleTaskSupport>>>>;
}

/**
 * Gold coverage is complete only when every exact target locale has both
 * polarities for every narrative head. Global task support cannot mask a
 * missing language/variant pair or a missing positive class.
 */
export function assessNarrativeHumanGoldLocaleCoverage(
  rows: readonly NarrativeHumanGoldCoverageRow[],
  targetLocales: readonly string[],
  tasks: readonly NarrativeNeuralTask[]
): NarrativeHumanGoldCoverageReport {
  if (!Array.isArray(rows) || !Array.isArray(targetLocales) || targetLocales.length === 0 ||
      !Array.isArray(tasks) || tasks.length === 0) {
    throw new TypeError("Gold coverage requires rows, exact target locales and narrative tasks.");
  }
  const locales = [...new Set(targetLocales)];
  if (locales.length !== targetLocales.length ||
      locales.some(locale => typeof locale !== "string" || !locale.includes("/") ||
        locale.startsWith("/") || locale.endsWith("/")) ||
      new Set(tasks).size !== tasks.length) {
    throw new TypeError("Target locale pairs and tasks must be unique and canonical.");
  }
  const targetSet = new Set(locales);
  const counts = new Map<string, { examples: number; positive: number; negative: number }>();
  for (const row of rows) {
    if (!row || typeof row.language !== "string" || typeof row.variant !== "string" ||
        !tasks.includes(row.task) ||
        (row.label !== "signal-present" && row.label !== "signal-absent")) {
      throw new TypeError("Gold coverage row is malformed or contains an unsupported task/label.");
    }
    const locale = row.language + "/" + row.variant;
    if (!targetSet.has(locale)) {
      throw new TypeError("Gold coverage contains a locale outside the exact target catalog: " + locale);
    }
    const key = locale + "|" + row.task;
    const current = counts.get(key) ?? { examples: 0, positive: 0, negative: 0 };
    current.examples += 1;
    if (row.label === "signal-present") current.positive += 1;
    else current.negative += 1;
    counts.set(key, current);
  }

  const byLocale: Record<string, Record<string, NarrativeHumanGoldLocaleTaskSupport>> = {};
  const missingLocales: string[] = [];
  const missingLocaleTaskClasses: string[] = [];
  for (const locale of [...locales].sort()) {
    const byTask: Record<string, NarrativeHumanGoldLocaleTaskSupport> = {};
    let localeComplete = true;
    for (const task of tasks) {
      const count = counts.get(locale + "|" + task) ?? { examples: 0, positive: 0, negative: 0 };
      const complete = count.positive > 0 && count.negative > 0;
      byTask[task] = Object.freeze({ ...count, complete });
      if (!complete) {
        localeComplete = false;
        missingLocaleTaskClasses.push(locale + "|" + task);
      }
    }
    byLocale[locale] = Object.freeze(byTask);
    if (localeComplete) {
      // Count is computed below from the final immutable map.
    } else {
      missingLocales.push(locale);
    }
  }
  const coveredLocaleCount = locales.length - missingLocales.length;
  return Object.freeze({
    complete: missingLocales.length === 0 && missingLocaleTaskClasses.length === 0,
    expectedLocaleCount: locales.length,
    coveredLocaleCount,
    expectedTaskCount: tasks.length,
    missingLocales: Object.freeze(missingLocales),
    missingLocaleTaskClasses: Object.freeze(missingLocaleTaskClasses),
    byLocale: Object.freeze(byLocale)
  });
}
