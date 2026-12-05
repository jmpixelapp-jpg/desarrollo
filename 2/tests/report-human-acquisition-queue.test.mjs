import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { auditOriginalSourceIntake, DEFAULT_WORKSPACE as AUDIT_DEFAULT_WORKSPACE } from "../scripts/audit-original-source-intake.mjs";
import { DEFAULT_SOURCE_INTAKE_WORKSPACE } from "../scripts/source-intake-workspace-path.mjs";
import { prepareOriginalSourceIntake } from "../scripts/prepare-original-source-intake.mjs";
import {
  createHumanAcquisitionQueue,
  DEFAULT_WORKSPACE,
  main,
  renderHumanAcquisitionQueueCsv,
  renderHumanAcquisitionTagProgressCsv
} from "../scripts/report-human-acquisition-queue.mjs";

async function createEmptyQueueFixture(t) {
  const root = await mkdtemp(join(tmpdir(), "data149-human-queue-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = join(root, "private-source-intake");
  await prepareOriginalSourceIntake({ workspace });
  const audit = await auditOriginalSourceIntake({ workspace, projectId: "data149-test" });
  return { root, workspace, audit };
}

test("DATA-149 exports all 194 real intake slots without inventing authors or documents", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const queue = createHumanAcquisitionQueue(fixture.audit);
  assert.equal(queue.expectedSlotCount, 194);
  assert.equal(queue.baseLanguageCount, 30);
  assert.equal(queue.targetVariantCount, 97);
  assert.equal(queue.familyCount, 2);
  assert.equal(queue.receivedSlotCount, 0);
  assert.equal(queue.notReceivedSlotCount, 194);
  assert.equal(queue.documentCount, 0);
  assert.equal(queue.byStatus["not-received"], 194);
  assert.equal(queue.byFamily["literary-corpus"].slots, 97);
  assert.equal(queue.byFamily["dialogue-corpus"].slots, 97);
  assert.equal(queue.languageProgress.length, 30);
  assert.equal(queue.rows.length, 194);
  assert.equal(queue.reportRevision, "DATA-150-exact-tag-progress");
  assert.equal(queue.tagProgress.length, 97);
  assert.equal(queue.tagProgress.every(item => item.familySlotCount === 2), true);
  assert.equal(queue.tagProgress.every(item => item.byStatus["not-received"] === 2), true);
  assert.equal(queue.progress.denominatorSlotCount, 194);
  assert.equal(queue.progress.slotReceiptPercent, 0);
  assert.equal(queue.progress.structuralCompletionPercent, 0);
  assert.equal(queue.progress.humanReviewPendingPercent, 0);
  assert.equal(queue.progress.signaturePendingPercent, 0);
  assert.equal(queue.tagProgress.every(item => item.slotReceiptPercent === 0), true);
  assert.equal(queue.tagProgress.every(item => item.structuralCompletionPercent === 0), true);
  assert.equal(queue.languageProgress.every(item => item.slotReceiptPercent === 0), true);
  assert.equal(queue.tagProgress.reduce((sum, item) => sum + item.familySlotCount, 0), 194);
  assert.equal(queue.languageProgress.reduce((sum, item) => sum + item.targetVariantCount, 0), 97);
  assert.equal(queue.rows.every(row => row.status === "not-received"), true);
  assert.equal(queue.rows.every(row => row.minimumOriginalDocuments === 3), true);
  assert.equal(queue.rows.every(row => row.minimumDistinctSources === 3), true);
  assert.equal(queue.rows.every(row => row.minimumDistinctSourceOwners === 2), true);
  assert.equal(queue.rows.every(row => row.requiredPartitions.join("|") === "development|validation|test"), true);
  assert.equal(queue.rows.every(row => row.nextAction === "receive-three-original-human-authored-documents"), true);
  assert.equal(queue.gates.humanAuthorshipAuthenticated, false);
  assert.equal(queue.gates.productIntakeEligible, false);
  assert.equal(queue.gates.comprehension30, "BLOCKED");
  assert.equal(queue.privacy.sourceTextIncluded, false);
  assert.equal(queue.rows.every(row => !Object.hasOwn(row, "documentId")), true);
  assert.equal(queue.privacy.documentIdsIncluded, false);
  assert.equal(queue.privacy.sourceHashesIncluded, false);
  assert.equal(/\\b[a-f0-9]{64}\\b/u.test(JSON.stringify(queue)), false);
});

test("DATA-149 shares the canonical intake workspace with the auditor and coverage flow", async () => {
  assert.equal(DEFAULT_WORKSPACE, DEFAULT_SOURCE_INTAKE_WORKSPACE);
  assert.equal(DEFAULT_WORKSPACE, AUDIT_DEFAULT_WORKSPACE);
});

test("DATA-188 diagnostic codes reach human acquisition queue rows and tag summaries", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const slots = fixture.audit.slots.map(slot => ({ ...slot }));
  const blocked = slots.find(slot =>
    slot.languageTag === "es" && slot.family === "literary-corpus"
  );
  blocked.status = "blocked";
  blocked.diagnosticCode = "receipt-resource-with-empty-payload";
  blocked.recommendedAction = "manual-review-preserve-files";
  blocked.documentCount = 0;
  blocked.meetsStructuralMinimum = false;
  const mixedAudit = {
    ...fixture.audit,
    slots,
    notReceivedSlotCount: 193,
    blockedSlotCount: 1
  };
  const queue = createHumanAcquisitionQueue(mixedAudit);
  const row = queue.rows.find(item =>
    item.languageTag === "es" && item.family === "literary-corpus"
  );
  const family = queue.tagProgress.find(item => item.languageTag === "es")
    .families.find(item => item.family === "literary-corpus");
  const tag = queue.tagProgress.find(item => item.languageTag === "es");

  assert.equal(row.diagnosticCode, "receipt-resource-with-empty-payload");
  assert.equal(row.recommendedAction, "manual-review-preserve-files");
  assert.equal(row.nextAction, "preserve-intake-files-and-request-manual-recovery-review");
  assert.equal(family.diagnosticCode, row.diagnosticCode);
  assert.equal(family.recommendedAction, row.recommendedAction);
  assert.equal(family.nextAction, row.nextAction);
  assert.equal(tag.diagnosticCount, 1);
  assert.deepEqual(tag.diagnosticCodes, ["receipt-resource-with-empty-payload"]);
  assert.equal(tag.nextAction, row.nextAction);

  const csv = renderHumanAcquisitionQueueCsv(queue);
  const tagCsv = renderHumanAcquisitionTagProgressCsv(queue);
  assert.match(csv, /receipt-resource-with-empty-payload,manual-review-preserve-files/u);
  assert.match(tagCsv, /receipt-resource-with-empty-payload/u);
  const serialized = JSON.stringify(queue);
  assert.equal(serialized.includes("documentsPath"), false);
  assert.equal(serialized.includes("resourceSha256"), false);
  assert.equal(serialized.includes("private-source-intake"), false);
  assert.equal(queue.rows.every(item => !Object.hasOwn(item, "documentId")), true);
  assert.equal(queue.privacy.sourceTextIncluded, false);
});

test("DATA-149 CSV has one row per tag/family and remains machine-readable", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const queue = createHumanAcquisitionQueue(fixture.audit);
  const csv = renderHumanAcquisitionQueueCsv(queue);
  const lines = csv.trimEnd().split("\r\n");
  assert.equal(lines.length, 195);
  assert.match(lines[0], /^baseLanguage,languageTag,family,status,/u);
  assert.match(csv, /en,en,dialogue-corpus,not-received,none,none,0,3,3,2,2,/u);
  assert.match(csv, /zh,zh,literary-corpus,not-received,none,none,0,3,3,2,2,/u);
  assert.equal(csv.includes("An original"), false);
  assert.equal(csv.includes("documentId"), false);
});

test("DATA-150 provides an exact per-tag summary while preserving independent family states", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const targetTag = fixture.audit.slots[0].languageTag;
  const slots = fixture.audit.slots.map(slot =>
    slot.languageTag === targetTag && slot.family === "literary-corpus"
      ? { ...slot, status: "pending-human-review", documentCount: 3, meetsStructuralMinimum: true }
      : slot
  );
  const mixedAudit = {
    ...fixture.audit,
    slots,
    receivedSlotCount: 1,
    notReceivedSlotCount: 193,
    structurallyCompleteSlotCount: 1,
    pendingHumanReviewSlotCount: 1,
    documentCount: 3
  };
  const queue = createHumanAcquisitionQueue(mixedAudit);
  const progress = queue.tagProgress.find(item => item.languageTag === targetTag);
  assert.equal(progress.familySlotCount, 2);
  assert.equal(progress.receivedSlotCount, 1);
  assert.equal(progress.documentsReceived, 3);
  assert.equal(progress.structurallyCompleteFamilyCount, 1);
  assert.equal(progress.slotReceiptPercent, 50);
  assert.equal(progress.structuralCompletionPercent, 50);
  assert.equal(progress.humanReviewPendingPercent, 50);
  assert.equal(progress.signaturePendingPercent, 0);
  assert.equal(queue.progress.slotReceiptPercent, 0.52);
  assert.equal(queue.progress.structuralCompletionPercent, 0.52);
  assert.equal(queue.progress.humanReviewPendingPercent, 0.52);
  assert.equal(queue.progress.signaturePendingPercent, 0);
  const language = queue.languageProgress.find(item => item.baseLanguage === progress.baseLanguage);
  assert.equal(language.structuralCompletionPercent,
    Number((100 / (language.targetVariantCount * 2)).toFixed(2)));
  assert.equal(progress.status, "partial");
  assert.equal(progress.families.find(item => item.family === "literary-corpus").status, "pending-human-review");
  assert.equal(progress.families.find(item => item.family === "dialogue-corpus").status, "not-received");
  assert.equal(progress.families.every(item => !Object.hasOwn(item, "documentId")), true);
});

test("DATA-150 tag CSV exports exactly 97 aggregate rows without private source fields", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const queue = createHumanAcquisitionQueue(fixture.audit);
  const csv = renderHumanAcquisitionTagProgressCsv(queue);
  const lines = csv.trimEnd().split("\r\n");
  assert.equal(lines.length, 98);
  assert.match(lines[0], /^baseLanguage,languageTag,status,familySlotCount,receivedSlotCount,documentsReceived,structurallyCompleteFamilyCount,slotReceiptPercent,structuralCompletionPercent,humanReviewPendingPercent,signaturePendingPercent,/u);
  assert.match(csv, /en,en,not-received,2,0,0,0,0,0,0,/u);
  assert.equal(csv.includes("documentId"), false);
  assert.equal(csv.includes("sourceId"), false);
  assert.equal(csv.includes("sha256"), false);
});

test("DATA-150 rejects a duplicate or missing tag/family slot before reporting progress", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const slots = [...fixture.audit.slots];
  slots[1] = { ...slots[0] };
  assert.throws(
    () => createHumanAcquisitionQueue({ ...fixture.audit, slots }),
    /duplica una combinación tag/u
  );
});

test("DATA-149 refuses incomplete or altered target inventories", () => {
  assert.throws(() => createHumanAcquisitionQueue({ expectedSlotCount: 194, slots: [], languages: [] }), /informe original de preflight/);
});

test("DATA-149 CLI cannot create a queue without an explicit project identifier", async () => {
  await assert.rejects(main(["--format", "csv"]), /--project-id es obligatorio/);
});


test("DATA-150 report ordering is deterministic when preflight slots and language rows are permuted",async t=>{
 const fixture=await createEmptyQueueFixture(t);
 const forward=createHumanAcquisitionQueue(fixture.audit);
 const reversed=createHumanAcquisitionQueue({
  ...fixture.audit,
  slots:[...fixture.audit.slots].reverse(),
  languages:[...fixture.audit.languages].reverse()
 });
 assert.deepEqual(reversed.rows,forward.rows);
 assert.deepEqual(reversed.tagProgress,forward.tagProgress);
 assert.deepEqual(reversed.languageProgress,forward.languageProgress);
 assert.equal(renderHumanAcquisitionQueueCsv(reversed),renderHumanAcquisitionQueueCsv(forward));
 assert.equal(renderHumanAcquisitionTagProgressCsv(reversed),renderHumanAcquisitionTagProgressCsv(forward));
});

test("DATA-150 freezes nested queue collections so callers cannot rewrite audited progress", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const queue = createHumanAcquisitionQueue(fixture.audit);
  assert.equal(Object.isFrozen(queue.rows), true);
  assert.equal(Object.isFrozen(queue.rows[0]), true);
  assert.equal(Object.isFrozen(queue.rows[0].requiredPartitions), true);
  assert.equal(Object.isFrozen(queue.tagProgress), true);
  assert.equal(Object.isFrozen(queue.tagProgress[0].families), true);
  assert.equal(Object.isFrozen(queue.tagProgress[0].byStatus), true);
  assert.equal(Object.isFrozen(queue.languageProgress), true);
  assert.equal(Object.isFrozen(queue.byStatus), true);
  assert.equal(Object.isFrozen(queue.byFamily), true);
  assert.equal(Object.isFrozen(queue.byFamily["literary-corpus"]), true);
  assert.equal(Object.isFrozen(queue.privacy), true);
  assert.equal(Object.isFrozen(queue.gates), true);
  assert.throws(() => queue.rows[0].requiredPartitions.push("production"), TypeError);
  assert.throws(() => queue.tagProgress[0].families.push({ family: "injected" }), TypeError);
  assert.throws(() => { queue.byFamily["literary-corpus"].slots = 0; }, TypeError);
});
