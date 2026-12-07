import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AREA2_EXTERNAL_DATA_POLICY_ID,
  assertArea2ExternalDatasetAllowed,
  assertArea2CommonVoiceLocaleAttestation,
  assertArea2CommonVoicePreparedRecords
} from "../scripts/external-training-source-policy.mjs";

test("DATA-30 admits Common Voice v27 text-only CC0 training under its current source registry", () => {
  const approval = assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.equal(approval.release, "v27.0");
  assert.equal(approval.license, "CC0-1.0");
});

test("DATA-30 admits Wikisource only through per-work and jurisdiction review", () => {
  const approval = assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "text-import");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.throws(() => assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "bulk-site-scrape"), /outside its approved per-work scope/u);
});

test("DATA-30 does not reactivate PleIAs full-text acquisition or historical Tatoeba imports", () => {
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training"), /not currently admitted/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"), /not currently admitted/u);
});

test("Common Voice requires an exact official per-locale CC0 v27.0 attestation", () => {
  assert.equal(assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th",
    datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    license: "CC0-1.0",
    release: "v27.0"
  }), true);
  assert.throws(() => assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th", datasetUrl: "https://example.org/dataset", license: "CC0-1.0", release: "v27.0"
  }), /official Mozilla Data Collective/u);
  assert.throws(() => assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th", datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    license: "CC-BY-4.0", release: "v27.0"
  }), /exact v27.0 locale attestation/u);
});


test("DATA-30 records the official Common Voice v27 Greek CC0 page without claiming an import", () => {
  const registry = JSON.parse(readFileSync(new URL("../data/external-training-sources/registry.json", import.meta.url), "utf8"));
  const source = registry.sources.find(item => item.datasetId === "mozilla-common-voice");
  const greek = source.releaseDiscovery.verifiedPublishedLocales.find(item => item.languageTag === "el");
  assert.ok(greek, "Greek must have a per-locale source record");
  assert.equal(greek.baseLanguage, "el");
  assert.equal(greek.datasetId, "cmu62fru800nko107kvyi4hrc");
  assert.equal(greek.datasetUrl, "https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc");
  assert.equal(greek.license, "CC0-1.0");
  assert.equal(greek.release, "v27.0");
  assert.equal(greek.validatedSentenceCount, 8950);
  assert.equal(greek.imported, false, "catalog evidence is not an acquisition receipt");
  assert.equal(assertArea2CommonVoiceLocaleAttestation({
    languageTag: "el",
    datasetUrl: greek.datasetUrl,
    license: greek.license,
    release: greek.release
  }), true);
});

test("DATA-30 records the official Common Voice v27 Arabic CC0 page without claiming an import", () => {
  const registry = JSON.parse(readFileSync(new URL("../data/external-training-sources/registry.json", import.meta.url), "utf8"));
  const source = registry.sources.find(item => item.datasetId === "mozilla-common-voice");
  const arabic = source.releaseDiscovery.verifiedPublishedLocales.find(item => item.languageTag === "ar");
  assert.ok(arabic, "Arabic must have a per-locale source record");
  assert.equal(arabic.baseLanguage, "ar");
  assert.equal(arabic.datasetId, "cmu5wom3z00ceo107guxtg4xa");
  assert.equal(arabic.datasetUrl, "https://mozilladatacollective.com/datasets/cmu5wom3z00ceo107guxtg4xa");
  assert.equal(arabic.license, "CC0-1.0");
  assert.equal(arabic.release, "v27.0");
  assert.equal(arabic.validatedSentenceCount, 59439);
  assert.equal(arabic.totalSentenceCount, 1801562);
  assert.equal(arabic.imported, false, "catalog evidence is not an acquisition receipt");
  assert.equal(assertArea2CommonVoiceLocaleAttestation({
    languageTag: "ar",
    datasetUrl: arabic.datasetUrl,
    license: arabic.license,
    release: arabic.release
  }), true);
});

test("DATA-30 records the official Common Voice v27 Dutch CC0 page without claiming an import", () => {
  const registry = JSON.parse(readFileSync(new URL("../data/external-training-sources/registry.json", import.meta.url), "utf8"));
  const source = registry.sources.find(item => item.datasetId === "mozilla-common-voice");
  const dutch = source.releaseDiscovery.verifiedPublishedLocales.find(item => item.languageTag === "nl");
  assert.ok(dutch, "Dutch must have a per-locale source record");
  assert.equal(dutch.baseLanguage, "nl");
  assert.equal(dutch.datasetId, "cmu62gjbl00nso107n7ct8dyl");
  assert.equal(dutch.datasetUrl, "https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl");
  assert.equal(dutch.license, "CC0-1.0");
  assert.equal(dutch.release, "v27.0");
  assert.equal(dutch.validatedSentenceCount, 260921);
  assert.equal(dutch.totalSentenceCount, 271439);
  assert.equal(dutch.imported, false, "catalog evidence is not an acquisition receipt");
  assert.equal(assertArea2CommonVoiceLocaleAttestation({
    languageTag: "nl",
    datasetUrl: dutch.datasetUrl,
    license: dutch.license,
    release: dutch.release
  }), true);
});

test("Common Voice training rechecks release, exact source page, text-only fields and SHA-256 at the trainer boundary", () => {
  const text = "A short verified sentence.";
  const targetRegistry = JSON.parse(readFileSync(new URL("../data/source-corpus-intake/target-registry.json", import.meta.url), "utf8"));
  const allowedTags = targetRegistry.languages.flatMap(language => language.targetVariantTags ?? []);
  const record = {
    datasetId: "mozilla-common-voice",
    datasetVersion: "v27.0",
    license: "cc0-1.0",
    textType: "sentence",
    audioIncluded: false,
    speakerMetadataIncluded: false,
    languageTag: "th",
    baseLanguage: "th",
    languageTagWasExplicit: true,
    sourceLanguageCode: "th",
    sourceUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    text,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex")
  };
  assert.equal(assertArea2CommonVoicePreparedRecords([record], { allowedTags }), true);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,textSha256:"0".repeat(64)}], { allowedTags }), /SHA-256/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,datasetVersion:"v26.0"}], { allowedTags }), /schema/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,sourceUrl:"https://example.org/datasets/id"}], { allowedTags }), /official dataset page/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,audioIncluded:true}], { allowedTags }), /schema/u);
});
