import test from "node:test";
import assert from "node:assert/strict";
import {
  parseTatoebaCc0Tsv,
  prepareExternalTrainingRecords
} from "../scripts/prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { admitTatoebaCc0TrainingRecords } from "../scripts/train-data30-native-wikisource-subword.mjs";

const catalog = await loadArea2SourceCorpusTargetCatalog();
const version = "2026-12-16";

function preparedFeed() {
  const rows = parseTatoebaCc0Tsv([
    "21001\teng\tAn English sentence for native BPE training.\t2026-12-15",
    "21002\tcmn\t这是一条用于神经模型训练的中文句子。\t2026-12-15 06:10:00",
    "21003\tben\tএটি নিউরাল মডেল প্রশিক্ষণের জন্য একটি বাংলা বাক্য।\t2026-12-15",
    "21004\ttam\tஇது நரம்பியல் மாதிரி பயிற்சிக்கான ஒரு தமிழ் வாக்கியம்.\t2026-12-15"
  ].join("\n"), { datasetVersion: version });
  const prepared = prepareExternalTrainingRecords(rows, {
    datasetId: "tatoeba-cc0", datasetVersion: version, allowAttribution: false, catalog
  });
  assert.equal(prepared.rejected.length, 0);
  assert.equal(prepared.duplicates.length, 0);
  return prepared.accepted;
}

test("native DATA-30 intake admits freshly pinned Tatoeba CC0 records as train-only base-language data", () => {
  const rows = preparedFeed();
  const result = admitTatoebaCc0TrainingRecords(rows.map(row => JSON.stringify(row)).join("\n"), { catalog });
  assert.equal(result.documents.length, 4);
  assert.deepEqual(result.documents.map(row => row.sourceId), Array(4).fill("tatoeba-cc0"));
  assert.deepEqual(result.documents.map(row => row.split), Array(4).fill("train"));
  assert.deepEqual(result.documents.map(row => row.language), ["en", "zh", "bn", "ta"]);
  assert.deepEqual(result.documents.map(row => row.variant), ["en", "zh", "bn", "ta"]);
  assert.equal(result.metadata.explicitRegionalVariantDocuments, 0);
  assert.equal(result.metadata.baseLanguageTagsOnly, true);
  assert.equal(result.metadata.license, "cc0-1.0");
});

test("native DATA-30 intake rejects Tatoeba provenance, license, hash and inferred-variant drift", () => {
  const rows = preparedFeed();
  const mutations = [
    row => ({ ...row, sourceUrl: "https://example.org/sentence/" + row.sourceRecordId }),
    row => ({ ...row, license: "cc-by-4.0" }),
    row => ({ ...row, textSha256: "0".repeat(64) }),
    row => ({ ...row, sourceDateModified: "2026-13-45 99:99:99" }),
    row => ({ ...row, languageTagWasExplicit: true, languageTag: "en-US" })
  ];
  for (const mutate of mutations) {
    const changed = rows.map(row => ({ ...row }));
    changed[0] = mutate(changed[0]);
    assert.throws(() => admitTatoebaCc0TrainingRecords(
      changed.map(row => JSON.stringify(row)).join("\n"), { catalog }
    ));
  }
});

test("native DATA-30 intake rejects mixed releases and malformed prepared JSONL", () => {
  const rows = preparedFeed();
  const mixed = rows.map(row => ({ ...row }));
  mixed[1].datasetVersion = "2026-12-15";
  assert.throws(() => admitTatoebaCc0TrainingRecords(
    mixed.map(row => JSON.stringify(row)).join("\n"), { catalog }
  ), /mezcla versiones/u);
  assert.throws(() => admitTatoebaCc0TrainingRecords("{not-json}", { catalog }), /JSONL inválido/u);
});
