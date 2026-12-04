import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  normalizeWordToken,
  prepareUdWordSegmentationProfiles
} from "../scripts/prepare-ud-word-segmentation-profiles.mjs";

const TEST_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.resolve(
  TEST_DIRECTORY,
  "../data/external-corpus/word-segmentation-candidates.json"
);

function token(id, form, misc = "_") {
  return [String(id), form, "_", "NOUN", "_", "_", "0", "root", "_", misc].join("\t");
}

const fixtures = new Map([
  ["zh_gsd-ud-train.conllu", [
    "# sent_id = zh-1",
    "# text = 我喜歡書。",
    token(1, "我", "SpaceAfter=No"),
    token(2, "喜歡", "SpaceAfter=No"),
    token(3, "書", "SpaceAfter=No"),
    token(4, "。"),
    ""
  ].join("\n")],
  ["zh_gsdsimp-ud-train.conllu", [
    "# sent_id = zh-hans-1",
    "# text = 我喜欢书。",
    token(1, "我", "SpaceAfter=No"),
    token(2, "喜欢", "SpaceAfter=No"),
    token(3, "书", "SpaceAfter=No"),
    token(4, "。"),
    ""
  ].join("\n")],
  ["ja_gsd-ud-train.conllu", [
    "# sent_id = ja-1",
    "# text = 猫が窓辺にいる。",
    token(1, "猫", "SpaceAfter=No"),
    token(2, "_", "SpaceAfter=No"),
    token(3, "が", "SpaceAfter=No"),
    token(4, "窓辺", "SpaceAfter=No"),
    token(5, "に", "SpaceAfter=No"),
    token(6, "いる", "SpaceAfter=No"),
    token(7, "。"),
    ""
  ].join("\n")],
  ["vi_vtb-ud-train.conllu", [
    "# sent_id = vi-1",
    "# text = Tôi nhớ chủ tịch xã .",
    token(1, "Tôi"),
    token(2, "nhớ"),
    token(3, "chủ tịch"),
    token(4, "xã"),
    token(5, "."),
    ""
  ].join("\n")],
  ["th_tud-ud-train.conllu", [
    "# sent_id = th-1",
    "# text = ไทยไม่มีช่องว่าง",
    token(1, "ไทย", "SpaceAfter=No"),
    token(2, "ไม่มี", "SpaceAfter=No"),
    token(3, "ช่องว่าง"),
    ""
  ].join("\n")]
]);

test("normaliza tokens con Full Case Folding Unicode 18.0.0 propio", () => {
  assert.equal(normalizeWordToken("Straße", "ja"), "strasse");
  assert.equal(normalizeWordToken("ẞ", "vi"), "ss");
  assert.equal(normalizeWordToken("I", "tr"), "ı");
  assert.equal(normalizeWordToken("İ", "tr"), "i");
  assert.equal(normalizeWordToken("I", "az"), "ı");
  assert.equal(normalizeWordToken("İ", "az"), "i");
  assert.equal(normalizeWordToken("I", "en"), "i");
  assert.equal(normalizeWordToken("E\u0301", "vi"), "é");
  assert.equal(normalizeWordToken("ĐẠI   HỌC", "vi"), "đại học");
  assert.equal(normalizeWordToken("  शब्द  ", "hi"), null);
  assert.equal(normalizeWordToken("12345", "ja"), null);
});

async function makeFixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "ud-word-profile-"));
  return {
    root,
    inputDirectory: path.join(root, "input"),
    outputDirectory: path.join(root, "profiles")
  };
}

function mockFetch(calls) {
  return async url => {
    calls.push(String(url));
    const filename = new URL(url).pathname.split("/").at(-1);
    const source = fixtures.get(filename);
    if (source === undefined) return { status: 404, ok: false };
    const bytes = new TextEncoder().encode(source);
    const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return {
      status: 200,
      ok: true,
      headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.byteLength) : null },
      arrayBuffer: async () => copy
    };
  };
}

test("descarga solo train y prepara cinco perfiles privados con hashes de tokens", async t => {
  const fixture = await makeFixture();
  t.after(() => rm(fixture.root, { recursive: true, force: true }));
  const calls = [];
  const result = await prepareUdWordSegmentationProfiles({
    ...fixture,
    catalogPath: CATALOG_PATH
  }, {
    fetchImpl: mockFetch(calls),
    acquiredAt: "2026-12-04T00:00:00.000Z"
  });

  assert.equal(result.status, "prepared-and-trained");
  assert.equal(result.acquisition.status, "acquired");
  assert.equal(result.acquisition.sourceCount, 5);
  assert.equal(result.training.status, "prepared-private-profiles");
  assert.equal(result.training.languagesTrained, 4);
  assert.equal(result.training.profiles.length, 5);
  assert.equal(new Set(result.training.profiles.map(profile => profile.outputFile)).size, 5);
  assert.deepEqual(
    result.training.profiles.map(profile => profile.variantTag).sort(),
    ["ja-JP", "th-TH", "vi-VN", "zh-Hans", "zh-Hant"]
  );
  assert.equal(result.training.rawTokenFormsStored, false);
  assert.equal(result.training.rawSentenceTextStored, false);
  assert.equal(result.training.publicDistributionApproved, false);
  assert.equal(result.training.runtimeIntegrationComplete, false);
  assert.equal(result.training.totalUnavailableFormTokenCount, 1);
  const japaneseProfile = result.training.profiles.find(profile => profile.variantTag === "ja-JP");
  assert.equal(japaneseProfile.unavailableFormTokenCount, 1);
  assert.equal(japaneseProfile.unavailableSurfaceFormTokenCount, 1);
  assert.equal(result.training.totalUnavailableSurfaceFormTokenCount, 1);
  assert.equal(japaneseProfile.literalUnderscoreTokenCount, 0);
  assert.equal(result.training.totalLiteralUnderscoreTokenCount, 0);
  assert.equal(calls.length, 5);
  assert.ok(calls.every(url => /-train\.conllu$/u.test(url)));
  assert.ok(calls.every(url => !/-dev\.conllu$|-test\.conllu$/u.test(url)));

  for (const profile of result.training.profiles) {
    assert.ok(profile.sentenceCount > 0);
    assert.ok(profile.lexicalTokenCount > 0);
    assert.ok(profile.uniqueTokenCount > 0);
    assert.equal(profile.reconstructionMismatchCount, 0);
    assert.match(profile.profileSha256, /^[a-f0-9]{64}$/u);
  }

  const profileFiles = await Promise.all(
    result.training.profiles.map(profile =>
      readFile(path.join(fixture.outputDirectory, profile.outputFile), "utf8")
    )
  );
  for (const modelText of profileFiles) {
    const model = JSON.parse(modelText);
    assert.equal(model.schemaVersion, "hashed-ud-word-segmentation-frequency-profile/1.1.0");
    assert.equal(model.unicodeVersion, "18.0.0");
    assert.equal(model.normalizationMode, "default");
    assert.equal(model.hashDomainSeparator, "ud-word-token-v2-unicode-18.0.0");
    assert.ok(model.normalization.includes("Full Case Folding C/F"));
    assert.equal(model.privacy.literalTokenFormsStored, false);
    assert.equal(model.privacy.rawSentenceTextStored, false);
    assert.equal(model.distribution.publicDistributionApproved, false);
    if (model.languageBase === "ja") {
      assert.equal(model.statistics.unavailableFormTokenCount, 1);
      assert.equal(model.statistics.unavailableSurfaceFormTokenCount, 1);
      assert.equal(model.statistics.literalUnderscoreTokenCount, 0);
    }
    assert.ok(model.countsBySha256);
    assert.ok(Object.keys(model.countsBySha256).every(hash => /^[a-f0-9]{64}$/u.test(hash)));
    assert.ok(!modelText.includes("chủ tịch"));
    assert.ok(!modelText.includes("喜歡"));
  }

  const lockText = await readFile(result.acquisition.lockPath, "utf8");
  assert.ok(!lockText.includes("chủ tịch"));
  assert.ok(!lockText.includes("ไทยไม่มี"));
  assert.equal(JSON.parse(lockText).policy.devFilesDownloaded, false);
  assert.equal(JSON.parse(lockText).policy.testFilesDownloaded, false);
});

test("rechaza respuestas ausentes sin crear un perfil parcial", async t => {
  const fixture = await makeFixture();
  t.after(() => rm(fixture.root, { recursive: true, force: true }));
  await assert.rejects(
    prepareUdWordSegmentationProfiles({
      ...fixture,
      catalogPath: CATALOG_PATH
    }, {
      fetchImpl: async () => ({ status: 503, ok: false })
    }),
    error => error.code === "ud-train-download-failed"
  );
});

test("bloquea el perfil UD cuando una sentencia no reconstruye exactamente # text", async t => {
  const fixture = await makeFixture();
  t.after(() => rm(fixture.root, { recursive: true, force: true }));
  const calls = [];
  const fetchImpl = async url => {
    calls.push(String(url));
    const filename = new URL(url).pathname.split("/").at(-1);
    let source = fixtures.get(filename);
    if (source === undefined) return { status: 404, ok: false };
    if (filename === "zh_gsd-ud-train.conllu") {
      source = source.replace("# text = 我喜歡書。", "# text = 我喜歡新書。");
    }
    const bytes = new TextEncoder().encode(source);
    const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return {
      status: 200,
      ok: true,
      headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.byteLength) : null },
      arrayBuffer: async () => copy
    };
  };

  await assert.rejects(
    prepareUdWordSegmentationProfiles({
      ...fixture,
      catalogPath: CATALOG_PATH
    }, {
      fetchImpl,
      acquiredAt: "2026-12-04T00:00:00.000Z"
    }),
    error => error.code === "ud-train-reconstruction-mismatch" &&
      error.message.includes("ud-zh-gsd") &&
      error.message.includes("mismatchCount=1") &&
      error.message.includes("firstSentenceIdSha256=") &&
      !error.message.includes("我喜歡新書")
  );

  assert.equal(calls.length, 5, "la comprobación recorre las cinco fuentes train fijadas");
  assert.deepEqual(await readdir(fixture.outputDirectory), [],
    "una fuente inexacta no debe producir ningún perfil");
});

test("prevalida también la última fuente UD antes de escribir el primer perfil", async t => {
  const fixture = await makeFixture();
  t.after(() => rm(fixture.root, { recursive: true, force: true }));
  const calls = [];
  const fetchImpl = async url => {
    calls.push(String(url));
    const filename = new URL(url).pathname.split("/").at(-1);
    let source = fixtures.get(filename);
    if (source === undefined) return { status: 404, ok: false };
    if (filename === "th_tud-ud-train.conllu") {
      source = source.replace("# text = ไทยไม่มีช่องว่าง", "# text = ไทยไม่มีช่องว่าง!");
    }
    const bytes = new TextEncoder().encode(source);
    const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return {
      status: 200,
      ok: true,
      headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.byteLength) : null },
      arrayBuffer: async () => copy
    };
  };

  await assert.rejects(
    prepareUdWordSegmentationProfiles({
      ...fixture,
      catalogPath: CATALOG_PATH
    }, {
      fetchImpl,
      acquiredAt: "2026-12-04T00:00:00.000Z"
    }),
    error => error.code === "ud-train-reconstruction-mismatch"
  );

  assert.equal(calls.length, 5, "la fuente defectuosa es la última de las cinco");
  assert.deepEqual(await readdir(fixture.outputDirectory), [],
    "ningún perfil debe escribirse antes de validar todas las fuentes");
});

test("no descarga splits dev ni test aunque estén declarados en el catálogo", async t => {
  const fixture = await makeFixture();
  t.after(() => rm(fixture.root, { recursive: true, force: true }));
  const calls = [];
  await prepareUdWordSegmentationProfiles({
    ...fixture,
    catalogPath: CATALOG_PATH
  }, {
    fetchImpl: mockFetch(calls),
    acquiredAt: "2026-12-04T00:00:00.000Z"
  });
  assert.deepEqual(
    calls.map(url => new URL(url).pathname.split("/").at(-1)).sort(),
    [...fixtures.keys()].sort()
  );
});
