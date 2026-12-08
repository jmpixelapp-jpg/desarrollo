import test from "node:test";
import assert from "node:assert/strict";
import { parseHeqDatasetRows, prepareExternalTrainingRecords, classifyExternalLicense } from "../scripts/prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed, assertArea2HeqPreparedRecords } from "../scripts/external-training-source-policy.mjs";

const REVISION = "f46d2ff1b796a95e897530f167ae0d5bed123fe1";
const SOURCE_URL = "https://raw.githubusercontent.com/NNLP-IL/Hebrew-Question-Answering-Dataset/" + REVISION + "/data/data%20v1.1/train%20v1.1.json";
const catalog = {
  targets: [{ baseLanguage: "he", languageTag: "he" }],
  packages: new Map([["he", {}]])
};
const payload = { version: "v1.1", data: [{
  title: "מאמר לדוגמה", source: "Geektime", paragraphs: [{
    context: "טקסט הקשר שאסור לשמור.", qas: [
      { id: "uuid-must-not-persist", question: "מי כתב את המאמר?", answers: [{ text: "המחבר", "answer.start": 0 }], is_impossible: false, "question quality": "good", wrong_answers: [] },
      { id: "uuid-unanswerable", question: "מהו מידע שאינו מופיע?", answers: [], is_impossible: true, "question quality": "unchecked", wrong_answers: [{ text: "לא ידוע" }] }
    ]
  }]
}, { title: "Wikipedia source excluded", source: "Wikipedia", paragraphs: [{
    context: "לא ייכנס.", qas: [{ question: "שאלה מוויקיפדיה?", answers: [{ text: "תשובה" }], is_impossible: false, "question quality": "good" }]
  }]
}] };

test("HeQ is admitted only for the exact pinned CC-BY-4.0 train source", () => {
  const approval = assertArea2ExternalDatasetAllowed("heq-dataset", "training");
  assert.equal(approval.revision, REVISION);
  assert.equal(approval.license, "CC-BY-4.0");
  assert.throws(() => assertArea2ExternalDatasetAllowed("heq-dataset", "validation-import"), /outside its approved answerable Hebrew QA pair scope/u);
});

test("HeQ parser projects only answerable Hebrew question/answer spans and excludes context and IDs", () => {
  const rows = parseHeqDatasetRows(payload, { datasetVersion: REVISION, sourceRevision: REVISION, sourceUrl: SOURCE_URL });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].language, "he");
  assert.equal(rows[0].prompt, "מי כתב את המאמר?");
  assert.equal(rows[0].completion, "המחבר");
  assert.equal(rows[0].collection, "Geektime");
  assert.equal(rows[0].annotationType, "heq-answerable-reading-comprehension");
  assert.equal(Object.hasOwn(rows[0], "context"), false);
  assert.equal(Object.hasOwn(rows[0], "id"), false);
  assert.equal(Object.hasOwn(rows[0], "wrong_answers"), false);
});

test("HeQ preparation preserves CC-BY attribution and passes the private training gate", () => {
  const rows = parseHeqDatasetRows(payload, { datasetVersion: REVISION, sourceRevision: REVISION, sourceUrl: SOURCE_URL });
  const prepared = prepareExternalTrainingRecords(rows, { datasetId: "heq-dataset", datasetVersion: REVISION, allowAttribution: true, catalog });
  assert.equal(prepared.accepted.length, 1);
  assert.equal(prepared.accepted[0].textType, "instruction-pair");
  assert.equal(prepared.accepted[0].license, "cc-by-4.0");
  assert.equal(prepared.accepted[0].attributionRequired, true);
  assert.equal(prepared.accepted[0].baseLanguage, "he");
  assert.equal(prepared.accepted[0].languageTag, "he");
  assert.equal(assertArea2HeqPreparedRecords(prepared.accepted), true);
  assert.equal(classifyExternalLicense("CC-BY-4.0", { allowAttribution: true }).status, "approved");
  assert.throws(() => assertArea2HeqPreparedRecords([{ ...prepared.accepted[0], context: "must-not-persist" }]), /excluded source paragraph/u);
});

test("HeQ parser rejects a changed revision, schema or source URL", () => {
  assert.throws(() => parseHeqDatasetRows(payload, { datasetVersion: "v1.1", sourceRevision: "abc" }), /revisión completa/u);
  assert.throws(() => parseHeqDatasetRows({ version: "v1.0", data: [] }, { datasetVersion: REVISION, sourceRevision: REVISION }), /JSON train v1.1/u);
  assert.throws(() => parseHeqDatasetRows(payload, { datasetVersion: REVISION, sourceRevision: REVISION, sourceUrl: "https://example.org/heq.json" }), /URL raw HTTPS exacta/u);
});
