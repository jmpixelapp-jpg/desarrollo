import {
  MULTILINGUAL_GOLD_TASKS,
  type MultilingualGoldTask,
  type MultilingualLocaleGuidelineApproval
} from "./multilingual-gold-annotation.js";
import {
  MULTILINGUAL_LOCALE_REVIEW_PROFILES,
  MULTILINGUAL_LOCALE_REVIEW_PROFILE_COUNT
} from "./multilingual-locale-review-catalog.js";

export const MULTILINGUAL_GUIDELINE_COVERAGE_VERSION = "0.2.0";

export type GuidelineCoverageStatus = "approved-structure" | "pending" | "invalid" | "duplicate-scope";

export interface MultilingualGuidelineCoverageEntry {
  readonly language: string;
  readonly variantTag: string;
  readonly task: MultilingualGoldTask;
  readonly status: GuidelineCoverageStatus;
  readonly approvalId: string | null;
  readonly issues: readonly string[];
}

export interface MultilingualGuidelineCoverageDimensionSummary {
  readonly key: string;
  readonly expectedScopes: number;
  readonly approvedScopes: number;
  readonly pendingScopes: number;
  readonly invalidScopes: number;
  readonly duplicateScopes: number;
}

export interface MultilingualGuidelineCoverageReport {
  readonly version: string;
  readonly expectedScopes: number;
  readonly receivedApprovals: number;
  readonly approvedScopes: number;
  readonly pendingScopes: number;
  readonly invalidApprovals: number;
  readonly invalidScopes: number;
  readonly duplicateScopes: number;
  readonly complete: boolean;
  readonly byLanguage: readonly MultilingualGuidelineCoverageDimensionSummary[];
  readonly byTask: readonly MultilingualGuidelineCoverageDimensionSummary[];
  readonly entries: readonly MultilingualGuidelineCoverageEntry[];
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value === value.trim();
}

function inspectApproval(value: unknown): {
  readonly approval: MultilingualLocaleGuidelineApproval | null;
  readonly issues: readonly string[];
} {
  const issues: string[] = [];
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { approval: null, issues: Object.freeze(["approval-must-be-object"]) };
  }
  const item = value as Partial<MultilingualLocaleGuidelineApproval>;
  if (!isNonEmpty(item.approvalId)) issues.push("approval-id-invalid");
  if (!isNonEmpty(item.language)) issues.push("approval-language-invalid");
  if (!isNonEmpty(item.variantTag)) issues.push("approval-variant-invalid");
  if (!MULTILINGUAL_GOLD_TASKS.includes(item.task as MultilingualGoldTask)) issues.push("approval-task-unsupported");
  if (!isNonEmpty(item.guidelineVersion)) issues.push("approval-guideline-version-invalid");
  if (item.status !== "approved") issues.push("approval-status-not-approved");
  if (!Array.isArray(item.reviewerReferences) || item.reviewerReferences.length !== 2 ||
      item.reviewerReferences.some(reference => !isNonEmpty(reference)) ||
      new Set(item.reviewerReferences).size !== 2) {
    issues.push("approval-requires-two-distinct-reviewers");
  }
  if (!isNonEmpty(item.approverReference) ||
      (Array.isArray(item.reviewerReferences) && item.reviewerReferences.includes(item.approverReference))) {
    issues.push("approval-requires-distinct-approver");
  }
  const profile = isNonEmpty(item.variantTag)
    ? MULTILINGUAL_LOCALE_REVIEW_PROFILES[item.variantTag]
    : undefined;
  if (!profile) issues.push("approval-variant-outside-target-catalog");
  else if (profile.corpusLanguage !== item.language) issues.push("approval-language-variant-mismatch");
  return {
    approval: issues.length === 0 ? item as MultilingualLocaleGuidelineApproval : null,
    issues: Object.freeze(issues)
  };
}

function summarize(
  keys: readonly string[],
  entries: readonly MultilingualGuidelineCoverageEntry[],
  keyOf: (entry: MultilingualGuidelineCoverageEntry) => string
): readonly MultilingualGuidelineCoverageDimensionSummary[] {
  return Object.freeze(keys.map(key => {
    const scoped = entries.filter(entry => keyOf(entry) === key);
    const approvedScopes = scoped.filter(entry => entry.status === "approved-structure").length;
    const pendingScopes = scoped.filter(entry => entry.status === "pending").length;
    const invalidScopes = scoped.filter(entry => entry.status === "invalid").length;
    const duplicateScopes = scoped.filter(entry => entry.status === "duplicate-scope").length;
    return Object.freeze({
      key,
      expectedScopes: scoped.length,
      approvedScopes,
      pendingScopes,
      invalidScopes,
      duplicateScopes
    });
  }));
}

/**
 * Computes exact structural guideline coverage for all 97 target variants × 9 tasks.
 * Approval references are procedural metadata only: this report cannot authenticate
 * people, prove independence, or assess linguistic correctness. Dimension summaries
 * are projections of the same 873 entries and never create or propagate approvals.
 */
export function assessMultilingualGuidelineCoverage(
  approvals: readonly unknown[]
): MultilingualGuidelineCoverageReport {
  const safeApprovals = Array.isArray(approvals) ? approvals : [];
  const parsed = safeApprovals.map(inspectApproval);
  const invalidApprovals = parsed.filter(item => item.approval === null).length;
  const valid = parsed.flatMap(item => item.approval ? [item.approval] : []);
  const approvalIdCounts = new Map<string, number>();
  const scopeCounts = new Map<string, number>();
  for (const approval of valid) {
    approvalIdCounts.set(approval.approvalId, (approvalIdCounts.get(approval.approvalId) ?? 0) + 1);
    const scope = [approval.variantTag, approval.task].join("|");
    scopeCounts.set(scope, (scopeCounts.get(scope) ?? 0) + 1);
  }
  const entries: MultilingualGuidelineCoverageEntry[] = [];
  for (const profile of Object.values(MULTILINGUAL_LOCALE_REVIEW_PROFILES)) {
    for (const task of MULTILINGUAL_GOLD_TASKS) {
      const scope = [profile.variantTag, task].join("|");
      const matches = valid.filter(approval => approval.variantTag === profile.variantTag && approval.task === task);
      const issues: string[] = [];
      let status: GuidelineCoverageStatus = "pending";
      let approvalId: string | null = null;
      if (matches.length > 1 || (matches.length === 1 && scopeCounts.get(scope) !== 1)) {
        status = "duplicate-scope";
        issues.push("multiple-approvals-for-same-variant-task");
      } else if (matches.length === 1) {
        const match = matches[0]!;
        if (approvalIdCounts.get(match.approvalId) !== 1) {
          status = "invalid";
          issues.push("approval-id-not-unique");
        } else {
          status = "approved-structure";
          approvalId = match.approvalId;
        }
      }
      entries.push(Object.freeze({
        language: profile.corpusLanguage,
        variantTag: profile.variantTag,
        task,
        status,
        approvalId,
        issues: Object.freeze(issues)
      }));
    }
  }
  const frozenEntries = Object.freeze(entries);
  const approvedScopes = entries.filter(entry => entry.status === "approved-structure").length;
  const pendingScopes = entries.filter(entry => entry.status === "pending").length;
  const invalidScopes = entries.filter(entry => entry.status === "invalid").length;
  const duplicateScopes = entries.filter(entry => entry.status === "duplicate-scope").length;
  const languages = [...new Set(entries.map(entry => entry.language))];
  const tasks = [...MULTILINGUAL_GOLD_TASKS];
  return Object.freeze({
    version: MULTILINGUAL_GUIDELINE_COVERAGE_VERSION,
    expectedScopes: MULTILINGUAL_LOCALE_REVIEW_PROFILE_COUNT * MULTILINGUAL_GOLD_TASKS.length,
    receivedApprovals: safeApprovals.length,
    approvedScopes,
    pendingScopes,
    invalidApprovals,
    invalidScopes,
    duplicateScopes,
    complete: approvedScopes === MULTILINGUAL_LOCALE_REVIEW_PROFILE_COUNT * MULTILINGUAL_GOLD_TASKS.length &&
      pendingScopes === 0 && invalidApprovals === 0 && invalidScopes === 0 && duplicateScopes === 0,
    byLanguage: summarize(languages, frozenEntries, entry => entry.language),
    byTask: summarize(tasks, frozenEntries, entry => entry.task),
    entries: frozenEntries
  });
}
