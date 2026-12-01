import test from "node:test";
import assert from "node:assert/strict";
import {
  assessMultilingualGuidelineCoverage,
  MULTILINGUAL_GUIDELINE_COVERAGE_VERSION
} from "../dist/multilingual-locale-guideline-coverage.js";
import { MULTILINGUAL_GOLD_TASKS } from "../dist/multilingual-gold-annotation.js";

function approval(overrides = {}) {
  return {
    approvalId: "approval-es-MX-lexical-sense-v1",
    language: "es",
    variantTag: "es-MX",
    task: "lexical-sense",
    guidelineVersion: "gold-es-MX-v1",
    status: "approved",
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    approverReference: "approver-c",
    ...overrides
  };
}

test("starts with every one of the 873 variant-task scopes pending", () => {
  const report = assessMultilingualGuidelineCoverage([]);
  assert.equal(MULTILINGUAL_GUIDELINE_COVERAGE_VERSION, "0.2.0");
  assert.equal(report.expectedScopes, 873);
  assert.equal(report.entries.length, 873);
  assert.equal(report.pendingScopes, 873);
  assert.equal(report.approvedScopes, 0);
  assert.equal(report.complete, false);
  assert.equal(report.byLanguage.length, 30);
  assert.equal(report.byTask.length, 9);
  assert.ok(report.byLanguage.every(item => item.expectedScopes > 0 && item.pendingScopes === item.expectedScopes));
  assert.ok(report.byTask.every(item => item.expectedScopes > 0 && item.pendingScopes === item.expectedScopes));
});

test("counts one exact variant-task approval without promoting sibling variants or tasks", () => {
  const report = assessMultilingualGuidelineCoverage([approval()]);
  assert.equal(report.approvedScopes, 1);
  assert.equal(report.pendingScopes, 872);
  assert.equal(report.complete, false);
  const selected = report.entries.find(entry => entry.variantTag === "es-MX" && entry.task === "lexical-sense");
  const siblingVariant = report.entries.find(entry => entry.variantTag === "es-AR" && entry.task === "lexical-sense");
  const siblingTask = report.entries.find(entry => entry.variantTag === "es-MX" && entry.task === "syntax");
  assert.equal(selected.status, "approved-structure");
  assert.equal(siblingVariant.status, "pending");
  assert.equal(siblingTask.status, "pending");
  const spanish = report.byLanguage.find(item => item.key === "es");
  const lexical = report.byTask.find(item => item.key === "lexical-sense");
  assert.equal(spanish.approvedScopes, 1);
  assert.equal(spanish.expectedScopes, 45);
  assert.equal(lexical.approvedScopes, 1);
  assert.equal(lexical.expectedScopes, 97);
  assert.equal(report.byLanguage.reduce((sum, item) => sum + item.expectedScopes, 0), 873);
  assert.equal(report.byTask.reduce((sum, item) => sum + item.expectedScopes, 0), 873);
});

test("requires matching language, exact catalog tag, supported task and distinct roles", () => {
  const wrongLanguage = assessMultilingualGuidelineCoverage([approval({ language: "fr" })]);
  assert.equal(wrongLanguage.approvedScopes, 0);
  assert.equal(wrongLanguage.invalidApprovals, 1);
  const outsideCatalog = assessMultilingualGuidelineCoverage([approval({ variantTag: "es-CL" })]);
  assert.equal(outsideCatalog.invalidApprovals, 1);
  const sameReviewer = assessMultilingualGuidelineCoverage([approval({ reviewerReferences: ["same", "same"] })]);
  assert.equal(sameReviewer.invalidApprovals, 1);
  const selfApproval = assessMultilingualGuidelineCoverage([approval({ approverReference: "reviewer-a" })]);
  assert.equal(selfApproval.invalidApprovals, 1);
  const unsupportedTask = assessMultilingualGuidelineCoverage([approval({ task: "translation" })]);
  assert.equal(unsupportedTask.invalidApprovals, 1);
});

test("marks duplicate approvals for one variant-task scope as conflict, not approved", () => {
  const report = assessMultilingualGuidelineCoverage([
    approval(),
    approval({ approvalId: "approval-es-MX-lexical-sense-v2", guidelineVersion: "gold-es-MX-v2" })
  ]);
  assert.equal(report.approvedScopes, 0);
  assert.equal(report.duplicateScopes, 1);
  assert.equal(report.pendingScopes, 872);
  assert.equal(report.entries.find(entry => entry.variantTag === "es-MX" && entry.task === "lexical-sense").status, "duplicate-scope");
  assert.equal(report.byLanguage.find(item => item.key === "es").duplicateScopes, 1);
  assert.equal(report.byTask.find(item => item.key === "lexical-sense").duplicateScopes, 1);
});

test("rejects reused approval identifiers across different scopes", () => {
  const report = assessMultilingualGuidelineCoverage([
    approval(),
    approval({ variantTag: "es-AR" })
  ]);
  assert.equal(report.approvedScopes, 0);
  assert.equal(report.invalidApprovals, 0);
  assert.equal(report.invalidScopes, 2);
  assert.equal(report.entries.find(entry => entry.variantTag === "es-MX" && entry.task === "lexical-sense").status, "invalid");
  assert.equal(report.entries.find(entry => entry.variantTag === "es-AR" && entry.task === "lexical-sense").status, "invalid");
  assert.equal(report.byLanguage.find(item => item.key === "es").invalidScopes, 2);
});

test("every language profile has all nine tasks represented", () => {
  const report = assessMultilingualGuidelineCoverage([]);
  const languages = new Set(report.entries.map(entry => entry.language));
  assert.equal(languages.size, 30);
  assert.equal(report.byLanguage.length, 30);
  assert.equal(report.byTask.length, MULTILINGUAL_GOLD_TASKS.length);
  for (const entry of report.entries) assert.ok(MULTILINGUAL_GOLD_TASKS.includes(entry.task));
});
