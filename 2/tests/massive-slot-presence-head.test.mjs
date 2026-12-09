import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeSlotLabels, summarizeBinaryMetrics, predictSlotPresence, serializeSlotTrainingReport, selectFbetaThreshold, SLOT_NEGATIVE_TO_POSITIVE_RATIO
} from "../scripts/train-massive-slot-presence-head.mjs";

test("MASSIVE slot labels are validated, unique and stable", () => {
  assert.deepEqual(normalizeSlotLabels([
    { slot:"device", method:"span" },
    { slot:"location", method:"span" },
    { slot:"device", method:"span" }
  ]), ["device","location"]);
  assert.throws(() => normalizeSlotLabels([{ slot:"Bad Slot", method:"span" }]), /anotación de slot inválida/u);
  assert.throws(() => normalizeSlotLabels(null), /slots debe ser una lista/u);
});

test("MASSIVE slot presence reports binary precision, recall and F1", () => {
  const metrics = summarizeBinaryMetrics({ tp:8, fp:2, fn:2, tn:10 });
  assert.equal(metrics.support, 10);
  assert.equal(metrics.predicted, 10);
  assert.ok(Math.abs(metrics.precision - 0.8) < 1e-12);
  assert.ok(Math.abs(metrics.recall - 0.8) < 1e-12);
  assert.ok(Math.abs(metrics.f1 - 0.8) < 1e-12);
  assert.throws(() => summarizeBinaryMetrics({ tp:-1, fp:0, fn:0, tn:0 }), /contadores binarios inválidos/u);
});

test("MASSIVE slot-presence inference respects a caller-supplied threshold", () => {
  const model = {
    slotLabels:["device"], vocabSize:8192, featureLimit:20,
    weights:[Array(8192).fill(0)], biases:[0]
  };
  assert.deepEqual(predictSlotPresence("turn on the light", model, 0.49), ["device"]);
  assert.deepEqual(predictSlotPresence("turn on the light", { ...model, slotThresholds:[0.51] }), []);
  assert.deepEqual(predictSlotPresence("turn on the light", { ...model, slotThresholds:[0.49] }), ["device"]);
  assert.deepEqual(predictSlotPresence("turn on the light", model, 0.51), []);
  assert.throws(() => predictSlotPresence("", model), /modelo o umbral inválido/u);
  assert.throws(() => predictSlotPresence("turn on the light", {
    ...model, weights:[[0, 1]], biases:[0]
  }), /modelo o umbral inválido/u);
  assert.throws(() => predictSlotPresence("turn on the light", {
    ...model, biases:[Number.NaN]
  }), /modelo o umbral inválido/u);
});

test("slot training report is valid JSON with a real trailing newline", () => {
  const report = { status:"trained-private-slot-presence-head", count:3 };
  const serialized = serializeSlotTrainingReport(report);
  assert.equal(serialized.endsWith("\\n"), false);
  assert.equal(serialized.endsWith("\n"), true);
  assert.deepEqual(JSON.parse(serialized), report);
});

test("slot-presence inference rejects malformed per-slot validation thresholds", () => {
  const model = { slotLabels:["device"], vocabSize:8192, featureLimit:20, weights:[Array(8192).fill(0)], biases:[0], slotThresholds:[1.2] };
  assert.throws(() => predictSlotPresence("turn on the light", model), /modelo o umbral inválido/u);
});

test("slot head trains with a conservative negative sampling prior", () => {
  assert.equal(SLOT_NEGATIVE_TO_POSITIVE_RATIO, 4);
});

test("slot-presence inference selects locale-specific thresholds when a locale is supplied", () => {
  const model = {
    slotLabels:["device"], vocabSize:8192, featureLimit:20, locales:["en-US","fr-FR"],
    weights:[Array(8192).fill(0)], biases:[0], slotThresholds:[0.51],
    slotThresholdsByLocale:{"en-US":[0.49],"fr-FR":[0.51]}
  };
  assert.deepEqual(predictSlotPresence("turn on the light", model, null, "en-US"), ["device"]);
  assert.deepEqual(predictSlotPresence("turn on the light", model, null, "fr-FR"), []);
  assert.deepEqual(predictSlotPresence("turn on the light", model), []);
  assert.throws(() => predictSlotPresence("turn on the light", model, null, "de-DE"), /modelo o umbral inválido/u);
});

test("slot threshold calibration weights precision more than recall", () => {
  const rows = [
    { probability:0.99, actual:true }, { probability:0.90, actual:false },
    { probability:0.80, actual:true }, { probability:0.70, actual:false },
    { probability:0.60, actual:false }, { probability:0.50, actual:true },
    { probability:0.40, actual:false }, { probability:0.30, actual:false },
    { probability:0.20, actual:true }, { probability:0.10, actual:false }
  ];
  const f1Threshold = selectFbetaThreshold(rows, 0.975, 1);
  const precisionWeightedThreshold = selectFbetaThreshold(rows, 0.975, 0.5);
  assert.ok(precisionWeightedThreshold > f1Threshold);
  assert.equal(selectFbetaThreshold([], 0.975, 0.5), 0.975);
  assert.throws(() => selectFbetaThreshold(rows, 1.2, 0.5), /muestras o parámetros de calibración inválidos/u);
});
