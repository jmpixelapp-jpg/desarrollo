#!/usr/bin/env node
/**
 * Paired DATA-30 neural-run comparison.
 * Both reports must evaluate the exact same held-out documents. Reports and
 * model artifacts remain private; stdout contains aggregate deltas only.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const fail = message => { throw new TypeError("DATA-30 paired neural comparison: " + message); };
const obj = value => value !== null && typeof value === "object" && !Array.isArray(value);
const finitePositive = value => typeof value === "number" && Number.isFinite(value) && value > 0;
const sameKeys = (a,b,count,label) => {
  if (!obj(a) || !obj(b)) fail(label + " must be an object in both reports.");
  const ak = Object.keys(a).sort(), bk = Object.keys(b).sort();
  if (ak.length !== count || bk.length !== count || ak.some((key,index) => key !== bk[index])) {
    fail(label + " must contain the same exact " + count + " keys in both reports.");
  }
  return ak;
};
function validateReport(report,label) {
  if (!obj(report) || report.schemaVersion !== "1.0.0" ||
      report.status !== "experimental-trained-owned-original-corpus-only") fail(label + " is not a supported DATA-30 neural report.");
  const identity = report.evaluationIdentity;
  if (!obj(identity) || !/^[a-f0-9]{64}$/u.test(identity.testSplitFingerprint ?? "") ||
      identity.method !== "sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes" ||
      !Number.isSafeInteger(identity.testDocuments) || identity.testDocuments < 97) {
    fail(label + " has no verifiable held-out split fingerprint.");
  }
  const model = report.models?.subwordTransformer;
  if (!obj(model) || typeof model.architecture !== "string" || !model.architecture ||
      !obj(model.test) || !finitePositive(model.test.bitsPerByte) ||
      !finitePositive(model.test.perplexity) ||
      !Number.isSafeInteger(model.test.samples) || model.test.samples < 1) {
    fail(label + " has incomplete Transformer held-out metrics.");
  }
  const languages = sameKeys(model.testByLanguage, Object.keys(model.testByLanguage ?? {}).length, 30, label + " language metrics");
  const variants = sameKeys(model.testByVariant, Object.keys(model.testByVariant ?? {}).length, 97, label + " variant metrics");
  for (const [group,keys] of [["language",languages],["variant",variants]]) {
    const rows = group === "language" ? model.testByLanguage : model.testByVariant;
    for (const key of keys) {
      const row = rows[key];
      if (!obj(row) || !finitePositive(row.bitsPerByte) || !finitePositive(row.perplexity) ||
          !Number.isSafeInteger(row.samples) || row.samples < 1) fail(label + " has invalid " + group + " metric: " + key);
    }
  }
  return { identity, model, languages, variants };
}
export function compareData30NeuralRuns(baseline,candidate) {
  const a = validateReport(baseline,"baseline");
  const b = validateReport(candidate,"candidate");
  if (a.identity.testSplitFingerprint !== b.identity.testSplitFingerprint ||
      a.identity.testDocuments !== b.identity.testDocuments) {
    fail("held-out test split differs; paired comparison is not valid.");
  }
  if (a.model.architecture !== b.model.architecture) fail("Transformer architectures differ.");
  const delta = (before,after) => Number((after-before).toFixed(8));
  const byLanguage = Object.fromEntries(a.languages.map(key => [key, {
    baselineBitsPerByte:a.model.testByLanguage[key].bitsPerByte,
    candidateBitsPerByte:b.model.testByLanguage[key].bitsPerByte,
    deltaBitsPerByte:delta(a.model.testByLanguage[key].bitsPerByte,b.model.testByLanguage[key].bitsPerByte)
  }]));
  const byVariant = Object.fromEntries(a.variants.map(key => [key, {
    baselineBitsPerByte:a.model.testByVariant[key].bitsPerByte,
    candidateBitsPerByte:b.model.testByVariant[key].bitsPerByte,
    deltaBitsPerByte:delta(a.model.testByVariant[key].bitsPerByte,b.model.testByVariant[key].bitsPerByte)
  }]));
  const languageValues = Object.values(byLanguage).map(x => x.deltaBitsPerByte);
  const variantValues = Object.values(byVariant).map(x => x.deltaBitsPerByte);
  const mean = values => Number((values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(8));
  const improved = values => values.filter(value=>value<0).length;
  const regressed = values => values.filter(value=>value>0).length;
  const overallDelta = delta(a.model.test.bitsPerByte,b.model.test.bitsPerByte);
  return {
    schemaVersion:"data30-neural-run-comparison/1.0.0",
    status:"paired-held-out-comparison",
    sameHeldOutDocuments:true,
    testSplitFingerprint:a.identity.testSplitFingerprint,
    testDocuments:a.identity.testDocuments,
    architecture:a.model.architecture,
    overall:{
      baselineBitsPerByte:a.model.test.bitsPerByte,
      candidateBitsPerByte:b.model.test.bitsPerByte,
      deltaBitsPerByte:overallDelta,
      direction:overallDelta<0?"improved":overallDelta>0?"regressed":"unchanged",
      baselinePerplexity:a.model.test.perplexity,
      candidatePerplexity:b.model.test.perplexity,
      deltaPerplexity:delta(a.model.test.perplexity,b.model.test.perplexity)
    },
    byLanguage:{count:30,meanDeltaBitsPerByte:mean(languageValues),improved:improved(languageValues),regressed:regressed(languageValues),rows:byLanguage},
    byVariant:{count:97,meanDeltaBitsPerByte:mean(variantValues),improved:improved(variantValues),regressed:regressed(variantValues),rows:byVariant},
    interpretation:"Lower bits-per-byte is better. This paired language-model metric does not establish comprehension, fluency, native-speaker quality or production readiness."
  };
}
async function main() {
  const [baselinePath,candidatePath] = process.argv.slice(2);
  if (!baselinePath || !candidatePath) fail("usage: node scripts/compare-data30-neural-runs.mjs BASELINE_REPORT CANDIDATE_REPORT");
  const [baseline,candidate] = await Promise.all([
    readFile(resolve(baselinePath),"utf8").then(JSON.parse),
    readFile(resolve(candidatePath),"utf8").then(JSON.parse)
  ]);
  process.stdout.write(JSON.stringify(compareData30NeuralRuns(baseline,candidate),null,2)+"\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
