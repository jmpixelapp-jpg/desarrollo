import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyExternalLicense, parseOasst1DatasetRows, prepareExternalTrainingRecords
} from "../scripts/prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed, assertArea2Oasst1PreparedRecords } from "../scripts/external-training-source-policy.mjs";

const REVISION = "fdf72ae0827c1cda404aff25b6603abec9e3399b";
const SOURCE_URL = "https://huggingface.co/datasets/OpenAssistant/oasst1/blob/" +
  REVISION + "/data/train-00000-of-00001-b42a775f407cee45.parquet";
const catalog = {
  targets: [
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "no", languageTag: "no" },
    { baseLanguage: "no", languageTag: "nb-NO" },
    { baseLanguage: "cs", languageTag: "cs" },
    { baseLanguage: "he", languageTag: "he" },
    { baseLanguage: "ro", languageTag: "ro" }
  ],
  packages: new Map([["en", {}], ["no", {}], ["cs", {}], ["he", {}], ["ro", {}]])
};

test("OASST1 is admitted only for its pinned Apache-2.0 train split", () => {
  const approval = assertArea2ExternalDatasetAllowed("oasst1-dataset", "training");
  assert.equal(approval.revision, REVISION);
  assert.equal(approval.license, "Apache-2.0");
  assert.throws(() => assertArea2ExternalDatasetAllowed("oasst1-dataset", "validation-import"), /outside its approved train-only pair scope/u);
});

test("Apache-2.0 requires explicit attribution handling", () => {
  assert.equal(classifyExternalLicense("Apache-2.0").status, "blocked");
  const accepted = classifyExternalLicense("Apache-2.0", { allowAttribution: true });
  assert.equal(accepted.status, "approved");
  assert.equal(accepted.licenseId, "apache-2.0");
  assert.equal(accepted.attributionRequired, true);
});

test("OASST1 parser reconstructs only reviewed prompter-to-assistant pairs and discards IDs", () => {
  const rows = [
    { message_id: "prompt-1", parent_id: null, text: "How can I preserve Unicode text?", role: "prompter", lang: "en", review_count: 1, review_result: true, deleted: false, synthetic: false, user_id: "must-not-be-retained" },
    { message_id: "answer-1", parent_id: "prompt-1", text: "Normalize only when the application requires it and preserve the original offsets.", role: "assistant", lang: "en", review_count: 2, review_result: true, deleted: false, synthetic: false, rank: 0, user_id: "must-not-be-retained" },
    { message_id: "prompt-2", parent_id: null, text: "Hvordan leser jeg en bok?", role: "prompter", lang: "nb", review_count: 1, review_result: true, deleted: false, synthetic: false },
    { message_id: "answer-2", parent_id: "prompt-2", text: "Du kan begynne med innholdsfortegnelsen.", role: "assistant", lang: "nb", review_count: 1, review_result: true, deleted: false, synthetic: false, rank: null },
    { message_id: "answer-orphan", parent_id: "missing", text: "This has no parent.", role: "assistant", lang: "en", review_result: true, deleted: false, synthetic: false },
    { message_id: "answer-negative", parent_id: "prompt-1", text: "This review is negative.", role: "assistant", lang: "en", review_result: false, deleted: false, synthetic: false },
    { message_id: "answer-deleted", parent_id: "prompt-1", text: "This message was deleted.", role: "assistant", lang: "en", review_result: true, deleted: true, synthetic: false },
    { message_id: "answer-synthetic", parent_id: "prompt-1", text: "This message is synthetic.", role: "assistant", lang: "en", review_result: true, deleted: false, synthetic: true },
    { message_id: "answer-wrong-lang", parent_id: "prompt-1", text: "This has a different language tag.", role: "assistant", lang: "fr", review_result: true, deleted: false, synthetic: false },
    { message_id: "prompt-pii", parent_id: null, text: "A prompt marked as PII.", role: "prompter", lang: "en", review_result: true, deleted: false, synthetic: false, labels: { name: ["pii"], value: [1] } },
    { message_id: "answer-pii-parent", parent_id: "prompt-pii", text: "A response to a PII prompt.", role: "assistant", lang: "en", review_result: true, deleted: false, synthetic: false },
    { message_id: "prompt-clean", parent_id: null, text: "A clean prompt.", role: "prompter", lang: "en", review_result: true, deleted: false, synthetic: false },
    { message_id: "answer-pii", parent_id: "prompt-clean", text: "A response marked as PII.", role: "assistant", lang: "en", review_result: true, deleted: false, synthetic: false, labels: { name: ["pii"], value: [0.75] } }
  ];
  const pairs = parseOasst1DatasetRows(rows, {
    datasetVersion: REVISION, sourceRevision: REVISION, sourceUrl: SOURCE_URL
  });
  assert.equal(pairs.length, 2);
  assert.equal(pairs[0].prompt, rows[0].text);
  assert.equal(pairs[0].completion, rows[1].text);
  assert.equal(pairs[0].rolePair, "prompter-to-assistant");
  assert.equal(pairs[0].reviewStatus, "positive");
  assert.equal(pairs[0].preferenceRank, 0);
  assert.equal(pairs[1].language, "nb");
  assert.equal(Object.hasOwn(pairs[0], "user_id"), false);
  assert.equal(Object.hasOwn(pairs[0], "message_id"), false);
  assert.equal(Object.hasOwn(pairs[0], "parent_id"), false);
  assert.equal(Object.hasOwn(pairs[0], "labels"), false);
  assert.equal(pairs[0].sourceUrl, SOURCE_URL);
});

test("OASST1 prepared records map only exact source codes and retain pair provenance", () => {
  const rows = parseOasst1DatasetRows([
    { message_id: "p-en", text: "How do I start?", role: "prompter", lang: "en", review_result: true, deleted: false, synthetic: false },
    { message_id: "a-en", parent_id: "p-en", text: "Start with a small, testable step.", role: "assistant", lang: "en", review_result: true, deleted: false, synthetic: false, review_count: 3, rank: 0 },
    { message_id: "p-nb", text: "Hvordan går jeg videre?", role: "prompter", lang: "nb", review_result: true, deleted: false, synthetic: false },
    { message_id: "a-nb", parent_id: "p-nb", text: "Ta ett trinn om gangen.", role: "assistant", lang: "nb", review_result: true, deleted: false, synthetic: false, review_count: 1 }
  ], { datasetVersion: REVISION, sourceRevision: REVISION, sourceUrl: SOURCE_URL });
  const prepared = prepareExternalTrainingRecords(rows, {
    datasetId: "oasst1-dataset", datasetVersion: REVISION, allowAttribution: true, catalog
  });
  assert.equal(prepared.accepted.length, 2);
  assert.equal(prepared.accepted[0].textType, "instruction-pair");
  assert.equal(prepared.accepted[0].prompt, "How do I start?");
  assert.equal(prepared.accepted[0].completion, "Start with a small, testable step.");
  assert.equal(prepared.accepted[0].annotationType, "human-reviewed-conversation-pair");
  assert.equal(prepared.accepted[0].preferenceRank, 0);
  assert.equal(assertArea2Oasst1PreparedRecords(prepared.accepted), true);
  assert.throws(() => assertArea2Oasst1PreparedRecords([{ ...prepared.accepted[0], message_id: "must-not-persist" }]), /prohibited identifier/u);
  assert.equal(prepared.accepted[0].reviewCount, 3);
  assert.equal(prepared.accepted[0].license, "apache-2.0");
  assert.equal(prepared.accepted[0].attributionRequired, true);
  assert.equal(prepared.accepted[0].languageTag, "en");
  assert.equal(prepared.accepted[1].languageTag, "no");
  assert.equal(prepared.accepted[1].languageTagWasExplicit, false);
  assert.equal(prepared.report.explicitRegionalVariantDocuments, 0);
  assert.equal(prepared.report.baseLanguageFallbackDocuments, 1);
});

test("OASST1 parser rejects a changed revision or a different source file URL", () => {
  assert.throws(() => parseOasst1DatasetRows([], {
    datasetVersion: "v1", sourceRevision: REVISION, sourceUrl: SOURCE_URL
  }), /SHA completo/u);
  assert.throws(() => parseOasst1DatasetRows([], {
    datasetVersion: REVISION, sourceRevision: REVISION,
    sourceUrl: "https://huggingface.co/datasets/OpenAssistant/oasst1/blob/" + REVISION + "/data/validation.parquet"
  }), /URL HTTPS exacta/u);
});
