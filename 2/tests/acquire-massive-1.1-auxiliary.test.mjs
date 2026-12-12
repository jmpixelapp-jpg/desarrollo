import test from "node:test";
import assert from "node:assert/strict";
import { LOCALE_TO_TARGET, MASSIVE_LICENSE, extractMassiveAnnotatedSlots, normalizeMassiveRecord, validateMassiveLocaleMap, validateMassiveCoverage } from "../scripts/acquire-massive-1.1-auxiliary.mjs";

test("MASSIVE exact locale map covers 29 tags without inventing Czech/Ukrainian", () => {
  assert.equal(validateMassiveLocaleMap(), true);
  assert.equal(Object.keys(LOCALE_TO_TARGET).length, 29);
  assert.equal(new Set(Object.values(LOCALE_TO_TARGET).map(pair => pair[0])).size, 28);
  assert.equal(LOCALE_TO_TARGET["nb-NO"][0], "no");
  assert.equal(LOCALE_TO_TARGET["zh-TW"][1], "zh-TW");
  assert.equal(Object.hasOwn(LOCALE_TO_TARGET, "cs-CZ"), false);
  assert.equal(Object.hasOwn(LOCALE_TO_TARGET, "uk-UA"), false);
});

test("MASSIVE requires real records in every exact locale and base language", () => {
  const complete = Object.fromEntries(Object.keys(LOCALE_TO_TARGET).map(locale => [locale, 1]));
  const report = validateMassiveCoverage(complete);
  assert.equal(report.exactLocaleCount, 29);
  assert.equal(report.baseLanguageCount, 28);
  assert.deepEqual(report.missingLocales, []);
  assert.deepEqual(report.missingBaseLanguages, []);
  const missing = { ...complete };
  delete missing["id-ID"];
  assert.throws(() => validateMassiveCoverage(missing), /locales objetivo sin ejemplos reales: id-ID/u);
  assert.throws(() => validateMassiveCoverage({ ...complete, "cs-CZ": 1 }), /locales fuera del alcance: cs-CZ/u);
});

test("MASSIVE record retains intent/slot labels and exact source partition but excludes worker data", () => {
  const record = normalizeMassiveRecord({
    id: "abc123", locale: "es-ES", partition: "dev", utt: "enciende la luz",
    annot_utt: "enciende [device : la luz]", intent: "iot_hue_lighton",
    scenario: "iot", slot_method: [{ slot: "device", method: "span" }],
    worker_id: "must-not-copy", judgments: [{ worker_id: "must-not-copy", intent_score: 1 }]
  }, "es-ES");
  assert.equal(record.license, MASSIVE_LICENSE);
  assert.equal(record.baseLanguage, "es");
  assert.equal(record.languageTag, "es-ES");
  assert.equal(record.split, "validation");
  assert.equal(record.intent, "iot_hue_lighton");
  assert.deepEqual(record.slots, [{ slot: "device", method: "span" }]);
  assert.equal("worker_id" in record, false);
  assert.equal("judgments" in record, false);
});

test("MASSIVE import rejects unknown locales, partitions and missing labels", () => {
  const base = { id:"1", partition:"train", utt:"hello", annot_utt:"hello", intent:"greet", scenario:"general" };
  assert.throws(() => normalizeMassiveRecord(base, "cs-CZ"), /locale no admitido/u);
  assert.throws(() => normalizeMassiveRecord({ ...base, partition:"other" }, "en-US"), /partición/u);
  assert.throws(() => normalizeMassiveRecord({ ...base, intent:"" }, "en-US"), /intent/u);
});


test("MASSIVE en-US recovers original slot labels from annot_utt when slot_method is absent", () => {
  const record = normalizeMassiveRecord({
    id: "en-original-1",
    partition: "test",
    utt: "wake me up at five am this week",
    annot_utt: "wake me up at [time : five am] [date : this week]",
    intent: "alarm_set",
    scenario: "alarm",
    worker_id: "must-not-copy"
  }, "en-US");
  assert.equal(record.baseLanguage, "en");
  assert.equal(record.split, "test");
  assert.deepEqual(record.slots, [
    { slot: "time", method: "source-original" },
    { slot: "date", method: "source-original" }
  ]);
  assert.equal("worker_id" in record, false);
  assert.equal("judgments" in record, false);
});

test("MASSIVE original utterances without annotated spans remain slot-empty", () => {
  assert.deepEqual(extractMassiveAnnotatedSlots("wake me up tomorrow"), []);
  assert.deepEqual(
    extractMassiveAnnotatedSlots("[person : Ada Lovelace] met [place_name : London]"),
    [
      { slot: "person", method: "source-original" },
      { slot: "place_name", method: "source-original" }
    ]
  );
  const record = normalizeMassiveRecord({
    id: "en-empty-1", partition: "train", utt: "hello",
    annot_utt: "hello", intent: "general_greet", scenario: "general"
  }, "en-US");
  assert.deepEqual(record.slots, []);
});

test("MASSIVE rejects a malformed slot_method field instead of silently dropping annotations", () => {
  assert.throws(() => normalizeMassiveRecord({
    id: "bad-slot-list", partition: "train", utt: "hello", annot_utt: "hello",
    intent: "general_greet", scenario: "general", slot_method: {}
  }, "en-US"), /slot_method debe ser una lista/u);
});
