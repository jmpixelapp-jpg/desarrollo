import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { auditOriginalSourceIntake } from "../scripts/audit-original-source-intake.mjs";
import { prepareOriginalSourceIntake } from "../scripts/prepare-original-source-intake.mjs";
import {
  createHumanAcquisitionQueue,
  main,
  renderHumanAcquisitionQueueCsv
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

test("DATA-149 CSV has one row per tag/family and remains machine-readable", async t => {
  const fixture = await createEmptyQueueFixture(t);
  const queue = createHumanAcquisitionQueue(fixture.audit);
  const csv = renderHumanAcquisitionQueueCsv(queue);
  const lines = csv.trimEnd().split("\r\n");
  assert.equal(lines.length, 195);
  assert.match(lines[0], /^baseLanguage,languageTag,family,status,/u);
  assert.match(csv, /en,en,dialogue-corpus,not-received,0,3,3,2,2,/u);
  assert.match(csv, /zh,zh,literary-corpus,not-received,0,3,3,2,2,/u);
  assert.equal(csv.includes("An original"), false);
  assert.equal(csv.includes("documentId"), false);
});

test("DATA-149 refuses incomplete or altered target inventories", () => {
  assert.throws(() => createHumanAcquisitionQueue({ expectedSlotCount: 194, slots: [], languages: [] }), /informe original de preflight/);
});

test("DATA-149 CLI cannot create a queue without an explicit project identifier", async () => {
  await assert.rejects(main(["--format", "csv"]), /--project-id es obligatorio/);
});
