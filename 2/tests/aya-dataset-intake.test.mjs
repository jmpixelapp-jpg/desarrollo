import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyExternalLicense, parseAyaDatasetRows, prepareExternalTrainingRecords
} from "../scripts/prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed, assertArea2AyaPreparedRecords } from "../scripts/external-training-source-policy.mjs";

const REVISION = "476abc28e9c61b77c600bd5239a3d007c583887d";
const catalog = {
  targets: [
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "en", languageTag: "en-US" },
    { baseLanguage: "ar", languageTag: "ar" }
  ],
  packages: new Map([["en", {}], ["ar", {}]])
};

test("Aya is admitted only through its exact pinned source policy", () => {
  const approval = assertArea2ExternalDatasetAllowed("aya-dataset", "training");
  assert.equal(approval.revision, REVISION);
  assert.equal(approval.license, "Apache-2.0");
  assert.throws(() => assertArea2ExternalDatasetAllowed("aya-dataset", "audio-import"), /outside its approved annotation-only scope/u);
});

test("Apache-2.0 requires explicit attribution/notice handling", () => {
  assert.equal(classifyExternalLicense("Apache-2.0").status, "blocked");
  const accepted = classifyExternalLicense("Apache-2.0", { allowAttribution: true });
  assert.equal(accepted.status, "approved");
  assert.equal(accepted.licenseId, "apache-2.0");
  assert.equal(accepted.attributionRequired, true);
});

test("Aya parser preserves prompt/completion pairs and exact base language codes without dialect inference", () => {
  const rows = parseAyaDatasetRows([
    {
      inputs: "Explain why the river changes direction.",
      targets: "The river changes direction as erosion and deposition alter its channel.",
      language: "English",
      language_code: "eng",
      annotation_type: "original-annotations",
      user_id: "must-not-be-retained"
    },
    {
      inputs: "اشرح معنى الجملة.",
      targets: "هذا شرح تجريبي باللغة العربية.",
      language: "Moroccan Arabic",
      language_code: "ary",
      annotation_type: "re-annotations",
      user_id: "must-not-be-retained"
    }
  ], { datasetVersion: REVISION, sourceRevision: REVISION });

  assert.equal(rows.length, 2);
  assert.equal(rows[0].language, "eng");
  assert.equal(rows[0].prompt, "Explain why the river changes direction.");
  assert.match(rows[0].text, /river changes direction/u);
  assert.equal(rows[1].language, "ary");
  assert.equal(Object.hasOwn(rows[0], "user_id"), false);

  const prepared = prepareExternalTrainingRecords(rows, {
    datasetId: "aya-dataset", datasetVersion: REVISION, allowAttribution: true, catalog
  });
  assert.equal(prepared.accepted.length, 2);
  assert.equal(prepared.accepted[0].textType, "instruction-pair");
  assert.equal(prepared.accepted[0].prompt, rows[0].prompt);
  assert.equal(prepared.accepted[0].completion, rows[0].completion);
  assert.equal(prepared.accepted[0].annotationType, "original-annotations");
  assert.equal(prepared.accepted[0].license, "apache-2.0");
  assert.equal(prepared.accepted[0].attributionRequired, true);
  assert.equal(prepared.accepted[0].languageTag, "en");
  assert.equal(prepared.accepted[1].languageTag, "ar");
  assert.equal(prepared.accepted[1].languageTagWasExplicit, false);
  assert.equal(prepared.report.explicitRegionalVariantDocuments, 0);
  assert.equal(prepared.report.baseLanguageFallbackDocuments, 2);
  assert.equal(assertArea2AyaPreparedRecords(prepared.accepted), true);
  assert.throws(() => assertArea2AyaPreparedRecords([{ ...prepared.accepted[0], text: "prompt only" }]), /pinned Apache-2.0 instruction-pair contract/u);
});

test("Aya rejects unsupported language codes, missing pair fields, and unrecognized annotation types", () => {
  const rows = parseAyaDatasetRows([
    { inputs: "A useful prompt.", targets: "A useful answer.", language: "Unknown", language_code: "zzz", annotation_type: "original-annotations" },
    { inputs: "", targets: "An answer with no prompt.", language: "English", language_code: "eng", annotation_type: "original-annotations" },
    { inputs: "A prompt.", targets: "An answer.", language: "English", language_code: "eng", annotation_type: "unknown" }
  ], { datasetVersion: REVISION, sourceRevision: REVISION });
  const prepared = prepareExternalTrainingRecords(rows, {
    datasetId: "aya-dataset", datasetVersion: REVISION, allowAttribution: true, catalog
  });
  assert.equal(prepared.accepted.length, 0);
  assert.ok(prepared.rejected.some(item => item.reason === "language-outside-30-language-catalog"));
  assert.ok(prepared.rejected.some(item => item.reason === "invalid-aya-instruction-pair"));
});

test("Aya parser requires a full immutable revision and official HTTPS source", () => {
  assert.throws(() => parseAyaDatasetRows([], { datasetVersion: "v1", sourceRevision: "476abc2" }), /SHA completo/u);
  assert.throws(() => parseAyaDatasetRows([], {
    datasetVersion: "v1", sourceRevision: REVISION, sourceUrl: "http://example.org/data"
  }), /SHA completo/u);
  assert.throws(() => parseAyaDatasetRows([], {
    datasetVersion: REVISION, sourceRevision: REVISION,
    sourceUrl: "https://huggingface.co/datasets/other/repo/tree/" + REVISION + "/data"
  }), /URL HTTPS exacta/u);
});
