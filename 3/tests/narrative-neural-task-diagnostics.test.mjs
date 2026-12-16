import test from "node:test";
import assert from "node:assert/strict";
import { diagnoseNarrativeNeuralTask } from "../dist/index.js";

const metrics = overrides => ({
  examples: 2000, positiveSupport: 500, positiveTruePositive: 300, positivePredicted: 600,
  negativeSupport: 1500, negativeTruePositive: 1050, positivePrevalence: 0.25,
  positivePrecision: 0.5, positiveRecall: 0.6, positiveF1: 0.5454545454545454,
  precisionLift: 0.25, balancedAccuracy: 0.65, ...overrides
});
\n\ntest("rejects inconsistent exact confusion counts instead of estimating fractional Wilson samples",()=>{\n  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positiveTruePositive:501})),/métricas de diagnóstico/u);\n  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({positivePredicted:250})),/métricas de diagnóstico/u);\n  assert.throws(()=>diagnoseNarrativeNeuralTask(metrics({negativeSupport:1499})),/métricas de diagnóstico/u);\n});\n