#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";
import { evaluateLitBankSample } from "./evaluate-litbank-sample.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const AREA_ROOT = path.resolve(SCRIPT_DIR, "..");
const SOURCE_ROOT = path.resolve(AREA_ROOT, "../../2/data/external-litbank/alice");
const PRIVATE_ROOT = path.resolve(AREA_ROOT, ".private-training-corpus/comprehension30");

function parseSpans(source, text, label) {
  const rows = [];
  for (const line of source.split(/\r?\n/u).filter(Boolean)) {
    if (!line.startsWith("T")) continue;
    const fields = line.split("\t");
    const match = fields[1]?.match(/^(.+?) (\d+) (\d+)$/u);
    if (!match || fields.length < 3) throw new Error(label + " annotation format invalid.");
    const start = Number(match[2]), end = Number(match[3]), surface = fields.slice(2).join("\t");
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end <= start || text.slice(start, end) !== surface) {
      throw new Error(label + " annotation does not align to the pinned text.");
    }
    rows.push({ id: fields[0], type: match[1], start, end, surface });
  }
  return rows;
}
function contextFor(text, start, end) {
  const left = Math.max(0, start - 120);
  const right = Math.min(text.length, end + 120);
  const value = text.slice(left, right).trim();
  return value.length > 16_384 ? value.slice(0, 16_384) : value;
}
function record(id, task, text, label, provenance) {
  if (!text.trim()) return null;
  return Object.freeze({
    id, task, text: text.trim(), label, language: "en", variant: "en",
    documentId: "litbank-alice-chapter-1",
    sourceDocumentId: "litbank-alice-chapter-1",
    provenance
  });
}

export async function prepareLitBankNeuralTrainingExamples() {
  const audit = await evaluateLitBankSample();
  const text = await readFile(path.join(SOURCE_ROOT, "chapter-1.txt"), "utf8");
  const [corefRaw, entityRaw, eventRaw, quoteRaw] = await Promise.all([
    readFile(path.join(SOURCE_ROOT, "coreference.ann"), "utf8"),
    readFile(path.join(SOURCE_ROOT, "entities.ann"), "utf8"),
    readFile(path.join(SOURCE_ROOT, "events.ann"), "utf8"),
    readFile(path.join(SOURCE_ROOT, "quotations.ann"), "utf8")
  ]);
  const coreference = parseSpans(corefRaw, text, "coreference");
  const entities = parseSpans(entityRaw, text, "entities");
  const events = parseSpans(eventRaw, text, "events");
  const provenance = Object.freeze({
    ...audit.provenance,
    checksumSha256: audit.provenance.checksumSha256,
    purpose: "training",
    split: "train"
  });
  const examples = [];
  const add = (id, task, sample, label) => {
    const row = record(id, task, sample, label, provenance);
    if (row) examples.push(row);
  };

  for (const span of entities) {
    const label = span.type === "PER" ? "person-entity" : "non-person-entity";
    add("litbank-character-" + span.id, "character", contextFor(text, span.start, span.end), label);
  }
  for (const span of events) {
    add("litbank-event-" + span.id, "event", contextFor(text, span.start, span.end), "event-mention");
  }
  for (const span of entities.filter(item => item.type !== "PER")) {
    add("litbank-event-negative-" + span.id, "event", contextFor(text, span.start, span.end), "non-event-entity");
  }
  for (const span of coreference.filter(item => ["PRON_PER", "PROP_PER", "NOM_PER"].includes(item.type))) {
    add("litbank-reference-" + span.id, "reference", contextFor(text, span.start, span.end),
      span.type === "PRON_PER" ? "pronoun-mention" : "nominal-or-proper-mention");
  }
  const quoteRows = quoteRaw.split(/\r?\n/u).filter(line => line.startsWith("QUOTE\t"));
  const attributedIds = new Set(quoteRaw.split(/\r?\n/u).filter(line => line.startsWith("ATTRIB\t")).map(line => line.split("\t")[1]));
  for (const line of quoteRows) {
    const fields = line.split("\t");
    if (fields.length >= 7 && attributedIds.has(fields[1])) {
      add("litbank-dialogue-" + fields[1], "dialogue", fields.slice(6).join("\t"), "attributed-quoted-speech");
    }
  }
  const narration = text.split(/(?<=[.!?])\s+/u).filter(sentence => sentence.trim().length >= 25 && !/[‘’“”]/u.test(sentence));
  narration.slice(0, quoteRows.length).forEach((sentence, index) =>
    add("litbank-dialogue-negative-" + index, "dialogue", sentence, "narrative-not-quoted"));
  const taskCounts = Object.fromEntries([...new Set(examples.map(row => row.task))].map(task =>
    [task, examples.filter(row => row.task === task).length]));
  for (const [task, count] of Object.entries(taskCounts)) {
    const labels = new Set(examples.filter(row => row.task === task).map(row => row.label));
    if (count < 2 || labels.size < 2) throw new Error("LitBank did not provide two classes for " + task + ".");
  }
  return Object.freeze({
    audit,
    examples: Object.freeze(examples),
    taskCounts: Object.freeze(taskCounts),
    labels: Object.freeze(Object.fromEntries(Object.keys(taskCounts).map(task =>
      [task, [...new Set(examples.filter(row => row.task === task).map(row => row.label))].sort()])))
  });
}

export async function trainLitBankNeuralSample(options = {}) {
  const prepared = await prepareLitBankNeuralTrainingExamples();
  const model = NarrativeNeuralEngine.train(prepared.examples, {
    inputSize: options.inputSize ?? 384,
    hiddenSize: options.hiddenSize ?? 64,
    epochs: options.epochs ?? 24,
    learningRate: options.learningRate ?? 0.035,
    seed: options.seed ?? 301206,
    requireAllTasks: false
  });
  return Object.freeze({
    model,
    report: Object.freeze({
      source: prepared.audit.dataset,
      sourceRevision: prepared.audit.revision,
      license: prepared.audit.license,
      examplesSeen: model.exportArtifact().training.examplesSeen,
      taskCounts: model.exportArtifact().training.taskCounts,
      labels: prepared.labels,
      trainingLoss: model.exportArtifact().training.finalTrainingLoss,
      trainingAccuracyDiagnosticOnly: model.exportArtifact().training.trainingAccuracy,
      provenanceSummary: model.exportArtifact().training.provenanceSummary,
      evaluationStatus: "training-only-single-work-no-independent-holdout",
      limitations: Object.freeze([
        "This is a single English chapter from one public-domain-reviewed work, with CC BY 4.0 annotations.",
        "The labels are annotation-derived mention/event/dialogue classes, not complete character, reference, memory or causal understanding.",
        "No independent work-level holdout is available in this one-work package; training accuracy is diagnostic only.",
        "No 30-language or 97-variant capability is established by this sample."
      ])
    })
  });
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    const args = process.argv.slice(2);
    const outputPath = path.resolve(args.find(value => !value.startsWith("--")) ??
      path.join(PRIVATE_ROOT, "litbank-neural-checkpoint.json"));
    const relative = path.relative(PRIVATE_ROOT, outputPath);
    if (!relative || relative === ".." || relative.startsWith(".." + path.sep)) {
      throw new Error("Checkpoint must remain inside 3/.private-training-corpus/comprehension30/.");
    }
    const trained = await trainLitBankNeuralSample();
    await mkdir(path.dirname(outputPath), { recursive: true, mode: 0o700 });
    await writeFile(outputPath, JSON.stringify(trained.model.exportArtifact()), { mode: 0o600 });
    process.stdout.write(JSON.stringify({ ...trained.report, checkpointPath: outputPath, checkpointContainsSourceText: false }, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 9;
  }
}
