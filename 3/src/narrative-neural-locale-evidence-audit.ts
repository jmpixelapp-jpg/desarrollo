export type NarrativeLocaleEvidenceSplit = "train" | "calibration" | "test";
export type NarrativeLocaleEvidenceLabel = "signal-present" | "signal-absent";

export interface NarrativeLocaleEvidenceRow {
  language: string;
  variant: string;
  task: string;
  label: NarrativeLocaleEvidenceLabel;
  provenance: { workId: string };
}

export interface NarrativeLocaleTarget {
  language: string;
  variant: string;
}

/**
 * Reports independent-work support for every target locale, task and class.
 * It deliberately does not convert coverage into a competence claim.
 */
export function auditNarrativeLocaleEvidence(
  splits: Readonly<Record<NarrativeLocaleEvidenceSplit, readonly NarrativeLocaleEvidenceRow[]>>,
  targets: readonly NarrativeLocaleTarget[],
  tasks: readonly string[],
  minimumExamples = 2,
  minimumWorks = 2
) {
  if (!Number.isSafeInteger(minimumExamples) || minimumExamples < 2 ||
      !Number.isSafeInteger(minimumWorks) || minimumWorks < 2 ||
      targets.length === 0 || tasks.length === 0) {
    throw new TypeError("Invalid locale evidence audit configuration.");
  }
  const expected = new Set(targets.map(target => target.language + "/" + target.variant));
  if (expected.size !== targets.length) throw new TypeError("Duplicate target locale.");
  const bySplit = {} as Record<NarrativeLocaleEvidenceSplit, {
    observedLocaleVariants: number;
    expectedLocaleVariants: number;
    supportedTaskLocalePairs: number;
    expectedTaskLocalePairs: number;
    complete: boolean;
    failures: readonly string[];
  }>;
  for (const split of ["train", "calibration", "test"] as const) {
    const rows = splits[split];
    const observed = new Set(rows.map(row => row.language + "/" + row.variant));
    const evidence = new Map<string, { count: number; works: Set<string> }>();
    for (const row of rows) {
      if (typeof row.provenance?.workId !== "string" || row.provenance.workId.trim().length === 0) {
        throw new TypeError("Locale evidence rows require a non-empty independent work ID.");
      }
      const key = [row.language, row.variant, row.task, row.label].join("\\u0000");
      const entry = evidence.get(key) ?? { count: 0, works: new Set<string>() };
      entry.count += 1;
      entry.works.add(row.provenance.workId);
      evidence.set(key, entry);
    }
    const failures: string[] = [];
    let supportedTaskLocalePairs = 0;
    for (const target of targets) {
      const locale = target.language + "/" + target.variant;
      for (const task of tasks) {
        let pairSupported = true;
        for (const label of ["signal-present", "signal-absent"] as const) {
          const entry = evidence.get([target.language, target.variant, task, label].join("\\u0000"));
          const count = entry?.count ?? 0;
          const workCount = entry?.works.size ?? 0;
          if (count < minimumExamples || workCount < minimumWorks) {
            pairSupported = false;
            failures.push(locale + "/" + task + "/" + label +
              ": " + count + " examples across " + workCount +
              " works; requires " + minimumExamples + " examples and " + minimumWorks + " works in " + split);
          }
        }
        if (pairSupported) supportedTaskLocalePairs += 1;
      }
    }
    for (const locale of expected) {
      if (!observed.has(locale)) failures.push(locale + ": locale absent in " + split);
    }
    bySplit[split] = Object.freeze({
      observedLocaleVariants: [...expected].filter(locale => observed.has(locale)).length,
      expectedLocaleVariants: expected.size,
      supportedTaskLocalePairs,
      expectedTaskLocalePairs: expected.size * tasks.length,
      complete: failures.length === 0,
      failures: Object.freeze(failures)
    });
  }
  return Object.freeze({
    expectedLocaleVariants: expected.size,
    taskCount: tasks.length,
    minimumExamples,
    minimumIndependentWorks: minimumWorks,
    complete: bySplit.train.complete && bySplit.calibration.complete && bySplit.test.complete,
    bySplit: Object.freeze(bySplit)
  });
}
