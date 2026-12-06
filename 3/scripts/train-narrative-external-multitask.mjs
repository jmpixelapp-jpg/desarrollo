#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";
import { trainNarrativeNeuralEngineAcrossAllTasks } from "../dist/narrative-neural-multitask-training.js";
import { buildApprovedExternalNarrativeSupervision } from "../dist/narrative-approved-external-supervision.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const OUTPUT = resolve(ROOT, "3/artifacts");
const LITBANK_ROOT = resolve(ROOT, "2/data/external-litbank");
const STORYSPARK_ROOT = resolve(ROOT, "2/data/external-storysparkqa");
const sha1 = bytes => createHash("sha1").update(Buffer.concat([
  Buffer.from("blob " + bytes.length + "\0"), bytes
])).digest("hex");
const within = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
async function readVerifiedFiles(root, manifest, expectedFiles) {
  if (!Array.isArray(manifest.files) || manifest.files.length !== expectedFiles.length) {
    throw new Error("External manifest file inventory does not match the reviewed source.");
  }
  const allowed = new Set(expectedFiles);
  const content = new Map();
  for (const entry of manifest.files) {
    if (!allowed.has(entry.path) || !/^[a-f0-9]{40}$/u.test(entry.gitBlobSha ?? "") ||
        !Number.isSafeInteger(entry.bytes) || entry.bytes < 1) {
      throw new Error("External manifest contains an unapproved file or malformed hash.");
    }
    const path = resolve(ROOT, entry.path);
    if (!within(root, path)) throw new Error("External source path escaped its reviewed directory.");
    const bytes = await readFile(path);
    if (bytes.length !== entry.bytes || sha1(bytes) !== entry.gitBlobSha) {
      throw new Error("External source bytes do not match their pinned Git blob hash: " + entry.path);
    }
    content.set(entry.path, bytes.toString("utf8"));
    allowed.delete(entry.path);
  }
  if (allowed.size) throw new Error("External source manifest omits required files.");
  return content;
}
function parseCsv(input) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (ch !== "\r") field += ch;
  }
  if (quoted) throw new Error("StorySparkQA CSV ends inside a quoted field.");
  if (field.length || row.length) { row.push(field); rows.push(row); }
  const headers = ["section_id", "section_text", "word_id", "concept(sub)", "relation", "obj", "question", "answer"];
  if (JSON.stringify(rows.shift()) !== JSON.stringify(headers)) throw new Error("StorySparkQA CSV schema changed.");
  return rows.filter(r => r.some(Boolean)).map(r => {
    if (r.length !== headers.length) throw new Error("StorySparkQA CSV row has invalid field count.");
    return Object.fromEntries(headers.map((h, i) => [h, r[i]]));
  });
}
async function loadReviewedSources() {
  const litManifest = JSON.parse(await readFile(resolve(LITBANK_ROOT, "manifest.json"), "utf8"));
  const litReadme = await readFile(resolve(LITBANK_ROOT, "README.md"), "utf8");
  if (litManifest.dataset !== "LitBank" || litManifest.sourceRevision !== "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8" ||
      litManifest.datasetLicense?.id !== "CC-BY-4.0" ||
      litManifest.sourceWork?.status !== "public-domain-reviewed-for-Brazil-and-US" ||
      !litManifest.sourceWork.territoryReview.includes("BR") || !litManifest.sourceWork.territoryReview.includes("US") ||
      !litReadme.includes("CC BY 4.0") || !litReadme.includes("entrenamiento también permitido")) {
    throw new Error("LitBank source-specific rights contract is not satisfied.");
  }
  const litFiles = await readVerifiedFiles(LITBANK_ROOT, litManifest, [
    "2/data/external-litbank/alice/chapter-1.txt",
    "2/data/external-litbank/alice/coreference.ann",
    "2/data/external-litbank/alice/entities.ann",
    "2/data/external-litbank/alice/events.ann",
    "2/data/external-litbank/alice/quotations.ann"
  ]);

  const storyManifest = JSON.parse(await readFile(resolve(STORYSPARK_ROOT, "manifest.json"), "utf8"));
  const storyReadme = await readFile(resolve(STORYSPARK_ROOT, "README.md"), "utf8");
  if (storyManifest.dataset !== "StorySparkQA" ||
      storyManifest.sourceRevision !== "ad161e9cd2ecc1a926adc144ce39a5416996aea9" ||
      storyManifest.datasetLicense?.id !== "MIT" ||
      storyManifest.datasetLicense?.noticeRequired !== true ||
      storyManifest.sourceWork?.publicDomainInBrazilFrom !== "2014-01-01" ||
      !storyManifest.sourceWork.territoryReview.includes("BR") ||
      !storyManifest.sourceWork.territoryReview.includes("US") ||
      !storyReadme.includes("MIT") || !storyReadme.includes("Uso permitido para entrenamiento y evaluación")) {
    throw new Error("StorySparkQA source-specific rights contract is not satisfied.");
  }
  const storyFiles = await readVerifiedFiles(STORYSPARK_ROOT, storyManifest, [
    "2/data/external-storysparkqa/peter-rabbit.csv",
    "2/data/external-storysparkqa/LICENSE"
  ]);
  const mitNotice = storyFiles.get("2/data/external-storysparkqa/LICENSE");
  if (!mitNotice?.startsWith("MIT License") || !mitNotice.includes("Copyright (c) 2024 Jiaju Chen")) {
    throw new Error("StorySparkQA MIT attribution notice is missing.");
  }
  const rows = parseCsv(storyFiles.get("2/data/external-storysparkqa/peter-rabbit.csv"));
  if (rows.length !== 19 || new Set(rows.map(x => x.section_id)).size !== 9) {
    throw new Error("StorySparkQA source counts do not match the pinned manifest.");
  }
  return {
    source: {
      litBank: {
        text: litFiles.get("2/data/external-litbank/alice/chapter-1.txt"),
        coreference: litFiles.get("2/data/external-litbank/alice/coreference.ann"),
        entities: litFiles.get("2/data/external-litbank/alice/entities.ann"),
        events: litFiles.get("2/data/external-litbank/alice/events.ann"),
        quotations: litFiles.get("2/data/external-litbank/alice/quotations.ann"),
        sourceRevision: litManifest.sourceRevision, licenseId: "CC-BY-4.0",
        rightsEvidenceUrl: "https://creativecommons.org/licenses/by/4.0/"
      },
      storySpark: {
        rows, sourceRevision: storyManifest.sourceRevision, licenseId: "MIT",
        rightsEvidenceUrl: "https://github.com/neuhai/StorySparkQA/blob/ad161e9cd2ecc1a926adc144ce39a5416996aea9/LICENSE"
      }
    },
    sourceManifests: {
      litBank: { dataset: "LitBank", sourceRevision: litManifest.sourceRevision, licenseId: "CC-BY-4.0" },
      storySpark: { dataset: "StorySparkQA", sourceRevision: storyManifest.sourceRevision, licenseId: "MIT", mitNotice }
    }
  };
}

const loaded = await loadReviewedSources();
const supervision = buildApprovedExternalNarrativeSupervision(loaded.source);
const trained = trainNarrativeNeuralEngineAcrossAllTasks(supervision.examples, {
  inputSize: 256, hiddenSize: 32, epochs: 16, learningRate: 0.035, seed: 3012062026
});
const model = trained.engine.exportArtifact();
const probePredictions = Object.fromEntries(
  ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"].map(task => {
    const sample = supervision.examples.find(x => x.task === task);
    const prediction = trained.engine.predict(task, sample.text, 0);
    return [task, { predictedLabel: prediction.label, confidence: prediction.confidence }];
  })
);
const report = {
  schemaVersion: "1.0.0",
  status: "trained-on-reviewed-external-annotations-and-weak-supervision",
  modelVersion: model.version,
  architecture: model.architecture,
  training: {
    examples: model.training.examplesSeen,
    epochs: model.training.epochs,
    finalTrainingLoss: model.training.finalTrainingLoss,
    inSampleTrainingAccuracy: model.training.trainingAccuracy,
    inSampleTrainingAccuracyByTask: model.training.trainingAccuracyByTask,
    taskCounts: supervision.countsByTask,
    sourceCounts: supervision.countsBySource,
    supervisionCounts: supervision.countsBySupervision,
    languages: trained.languages,
    variants: trained.variants,
    taskHeads: Object.keys(model.heads)
  },
  sourceManifests: loaded.sourceManifests,
  sourceAttribution: supervision.sourceAttribution,
  probePredictions,
  evaluation: {
    independentWorkLevelHoldout: false,
    heldoutMetricsReported: false,
    humanGoldValidation: false,
    productionEligible: false
  },
  limitations: supervision.limitations
};
await mkdir(OUTPUT, { recursive: true });
await writeFile(resolve(OUTPUT, "comprension30-external-neural-model.json"), JSON.stringify(model, null, 2) + "\n");
await writeFile(resolve(OUTPUT, "comprension30-external-neural-training-report.json"), JSON.stringify(report, null, 2) + "\n");
process.stdout.write(JSON.stringify({
  status: report.status, modelVersion: report.modelVersion,
  examples: report.training.examples, taskCounts: report.training.taskCounts,
  sourceCounts: report.training.sourceCounts, supervisionCounts: report.training.supervisionCounts,
  finalTrainingLoss: report.training.finalTrainingLoss,
  inSampleTrainingAccuracy: report.training.inSampleTrainingAccuracy,
  inSampleTrainingAccuracyByTask: report.training.inSampleTrainingAccuracyByTask,
  taskHeads: report.training.taskHeads, heldoutMetricsReported: false
}, null, 2) + "\n");
