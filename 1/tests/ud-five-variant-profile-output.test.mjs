import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepareUdWordSegmentationProfiles } from "../scripts/prepare-ud-word-segmentation-profiles.mjs";

const TEST_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.resolve(TEST_DIRECTORY, "../data/external-corpus/word-segmentation-candidates.json");

function token(id, form, misc = "_") {
  return [String(id), form, "_", "NOUN", "_", "_", "0", "root", "_", misc].join("\t");
}

const sentences = [
  ["zh_gsd-ud-train.conllu", "我喜歡書。", ["我", "喜歡", "書", "。"], true],
  ["zh_gsdsimp-ud-train.conllu", "我喜欢书。", ["我", "喜欢", "书", "。"], true],
  ["ja_gsd-ud-train.conllu", "猫が窓辺にいる。", ["猫", "が", "窓辺", "に", "いる", "。"], true],
  ["vi_vtb-ud-train.conllu", "Tôi nhớ chủ tịch xã .", ["Tôi", "nhớ", "chủ tịch", "xã", "."], false],
  ["th_tud-ud-train.conllu", "ไทยไม่มีช่องว่าง", ["ไทย", "ไม่มี", "ช่องว่าง"], true]
];

const fixtures = new Map(sentences.map(([filename, text, forms, spaceFree]) => {
  const rows = [
    "# sent_id = " + filename.split("_")[0] + "-1",
    "# text = " + text,
    ...forms.map((form, index) => token(index + 1, form, spaceFree && index < forms.length - 1 ? "SpaceAfter=No" : "_")),
    ""
  ];
  return [filename, rows.join("\n")];
}));

function mockFetch(calls) {
  return async url => {
    calls.push(String(url));
    const filename = new URL(url).pathname.split("/").at(-1);
    const source = fixtures.get(filename);
    if (source === undefined) return { status: 404, ok: false };
    const bytes = new TextEncoder().encode(source);
    return {
      status: 200,
      ok: true,
      headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.byteLength) : null },
      arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    };
  };
}

test("crea cinco perfiles UD distintos para dos variantes zh y cuatro bases lingüísticas", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "ud-five-variant-output-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const inputDirectory = path.join(root, "source");
  const outputDirectory = path.join(root, "profiles");
  const calls = [];
  const result = await prepareUdWordSegmentationProfiles({
    inputDirectory,
    outputDirectory,
    catalogPath: CATALOG_PATH
  }, {
    fetchImpl: mockFetch(calls),
    acquiredAt: "2026-12-03T23:59:00.000Z"
  });

  assert.equal(result.status, "prepared-and-trained");
  assert.equal(result.acquisition.status, "acquired");
  assert.equal(result.acquisition.sourceCount, 5);
  assert.equal(result.training.sourceCount, 5);
  assert.equal(result.training.languagesTrained, 4);
  assert.equal(result.training.profiles.length, 5);
  assert.deepEqual(
    result.training.profiles.map(profile => profile.variantTag).sort(),
    ["ja-JP", "th-TH", "vi-VN", "zh-Hans", "zh-Hant"]
  );
  assert.deepEqual(
    result.training.profiles.map(profile => profile.outputFile).sort(),
    [
      "ud-word-segmentation-profile-ja-jp.json",
      "ud-word-segmentation-profile-th-th.json",
      "ud-word-segmentation-profile-vi-vn.json",
      "ud-word-segmentation-profile-zh-hans.json",
      "ud-word-segmentation-profile-zh-hant.json"
    ]
  );
  assert.equal(new Set(result.training.profiles.map(profile => profile.outputFile)).size, 5);
  assert.equal(calls.length, 5);
  assert.ok(calls.every(url => /-train\.conllu$/u.test(url)));
  assert.ok(calls.every(url => !/-dev\.conllu$|-test\.conllu$/u.test(url)));
  assert.ok(result.training.profiles.every(profile => profile.reconstructionMismatchCount === 0));
  assert.equal(result.training.rawTokenFormsStored, false);
  assert.equal(result.training.rawSentenceTextStored, false);
  assert.equal(result.training.publicDistributionApproved, false);
  assert.equal(result.training.runtimeIntegrationComplete, false);
});
