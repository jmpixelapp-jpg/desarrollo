#!/usr/bin/env node
/**
 * DATA-30 LitBank intake adapter.
 * Converts only pinned source annotations (PER, PRON_PER, EVENT, QUOTE) into
 * evidence-backed feed envelopes. Unannotated spans are never treated as
 * negatives; all records remain external, source-annotated and train-only.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA_ROOT = resolve(HERE, "..");
const PRIVATE_ROOT = resolve(AREA_ROOT, ".private-training-corpus");
const SOURCE_DIR = resolve(AREA_ROOT, "data/external-litbank");
const SOURCE_REVISION = "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8";
const SOURCE_ID = "litbank";
const WORK_ID = "litbank-alice-adventures-in-wonderland";
const SOURCE_URL = "https://github.com/dbamman/litbank/tree/" + SOURCE_REVISION;
const README_URL = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/2/data/external-litbank/README.md";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const LAW_URL = "https://planalto.gov.br/ccivil_03/leis/l9610.htm";
const ATTRIBUTION = "David Bamman, Sejal Popat, Sheng Shen, Matthew Sims, Jong Ho Park, Olivia Lewke y Anya Mansoor, LitBank (2019–2020), Alice's Adventures in Wonderland, chapter 1. CC BY 4.0. Underlying work by Lewis Carroll (1865), public domain in Brazil and the United States.";
const FEED_SCHEMA = "data30-neural-feed-example/v1";
const PERMISSIONS = Object.freeze({
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false
});
const sha256 = parts => {
  const hash = createHash("sha256");
  for (const [name, content] of parts) hash.update(name + "\0").update(content).update("\0");
  return hash.digest("hex");
};
const gitBlobSha = content => {
  const bytes = Buffer.from(content, "utf8");
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
};
const fail = message => { throw new TypeError("DATA-30 LitBank feed: " + message); };
const within = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};

function parseBrat(source, text, expectedTypes) {
  const rows = [];
  for (const line of source.split(/\r?\n/u).filter(Boolean)) {
    if (!line.startsWith("T")) continue;
    const fields = line.split("\t");
    const match = fields[1]?.match(/^(.+?) (\d+) (\d+)$/u);
    if (!match || fields.length < 3) fail("anotación BRAT inválida.");
    const start = Number(match[2]), end = Number(match[3]), surface = fields.slice(2).join("\t");
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 ||
        end <= start || text.slice(start, end) !== surface) fail("span BRAT no coincide con el texto fijado.");
    if (expectedTypes.has(match[1])) rows.push({ start, end, surface, type: match[1] });
  }
  return rows.sort((a, b) => a.start - b.start || a.end - b.end);
}

function normalizeWithOffsets(value) {
  let normalized = "", inWhitespace = false;
  const offsets = [];
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (/\s/u.test(character)) {
      if (!inWhitespace) { normalized += " "; offsets.push(index); }
      inWhitespace = true;
    } else {
      normalized += character; offsets.push(index); inWhitespace = false;
    }
  }
  return { normalized, offsets };
}

function parseQuotes(source, text) {
  const mapped = normalizeWithOffsets(text);
  const quotes = new Map(), attributions = new Map(), usedStarts = new Set();
  for (const line of source.split(/\r?\n/u).filter(Boolean)) {
    const fields = line.split("\t");
    if (fields[0] === "QUOTE") {
      if (fields.length < 7 || quotes.has(fields[1])) fail("fila de cita duplicada o incompleta.");
      const normalizedSurface = fields.slice(6).join("\t").replace(/\s+/gu, " ").trim();
      let normalizedStart = mapped.normalized.indexOf(normalizedSurface);
      while (normalizedStart >= 0 && usedStarts.has(normalizedStart)) {
        normalizedStart = mapped.normalized.indexOf(normalizedSurface, normalizedStart + 1);
      }
      if (normalizedStart < 0 || !normalizedSurface.length) fail("texto de cita no localizado en la transcripción fijada.");
      const start = mapped.offsets[normalizedStart];
      const last = mapped.offsets[normalizedStart + normalizedSurface.length - 1];
      const end = last + 1;
      usedStarts.add(normalizedStart);
      quotes.set(fields[1], { start, end, surface: text.slice(start, end), type: "QUOTE" });
    } else if (fields[0] === "ATTRIB") {
      if (fields.length !== 3 || !quotes.has(fields[1]) || attributions.has(fields[1])) {
        fail("atribución de hablante ausente, duplicada o sin cita.");
      }
      attributions.set(fields[1], fields[2]);
    }
  }
  if (!quotes.size || quotes.size !== attributions.size) fail("cobertura de atribución de hablantes incompleta.");
  return [...quotes.values()].sort((a, b) => a.start - b.start);
}

function hasDirectContactDetails(value) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(value)) return true;
  const candidates = value.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  return candidates.some(candidate => (candidate.match(/[0-9]/gu) ?? []).length >= 10);
}

function contextFor(text, span) {
  const rawStart = Math.max(0, span.start - 96);
  const rawEnd = Math.min(text.length, span.end + 96);
  const raw = text.slice(rawStart, rawEnd);
  const leading = raw.match(/^\s*/u)?.[0].length ?? 0;
  const trailing = raw.match(/\s*$/u)?.[0].length ?? 0;
  const contextText = raw.slice(leading, raw.length - trailing);
  if (contextText.length < 24) return undefined;
  const contextStart = rawStart + leading;
  const start = span.start - contextStart;
  const end = span.end - contextStart;
  if (contextText.slice(start, end) !== span.surface) fail("la evidencia no coincide con el contexto recortado.");
  return { text: contextText, start, end, sourceOffset: span.start };
}

function rightsLayer(layerName, licenseId, evidenceUrl, reviewedAt, attributionRequired) {
  const underlying = layerName === "underlying-work";
  return {
    layer: layerName,
    licenseId,
    evidenceUrl,
    rightsReview: {
      status: "approved",
      reviewerReference: underlying ? "DATA-30-LitBank-Brazil-US-work-review" : "DATA-30-LitBank-CC-BY-4.0-source-review",
      reviewedAt,
      method: underlying
        ? "Per-work public-domain status and Brazilian term recorded in the DATA-30 source manifest"
        : "Pinned DATA-30 source manifest and CC BY 4.0 license evidence reviewed",
      jurisdiction: "Brazil and United States",
      evidenceUrl: underlying ? LAW_URL : README_URL
    },
    permissions: { ...PERMISSIONS },
    attributionRequired,
    ...(attributionRequired ? { attributionText: ATTRIBUTION } : {})
  };
}

function makeRightsManifest(checksumSha256, retrievedAt) {
  const date = retrievedAt.slice(0, 10);
  const rightsLayers = [
    rightsLayer("text", "CC-BY-4.0", LICENSE_URL, date, true),
    rightsLayer("underlying-work", "PUBLIC-DOMAIN", LAW_URL, date, false),
    rightsLayer("transcription", "CC-BY-4.0", README_URL, date, true),
    rightsLayer("annotation", "CC-BY-4.0", LICENSE_URL, date, true)
  ];
  return {
    provider: "LitBank",
    title: "LitBank annotations and text: Alice's Adventures in Wonderland, chapter 1",
    authorOrRightsholder: "David Bamman, Sejal Popat, Sheng Shen, Matthew Sims, Jong Ho Park, Olivia Lewke and Anya Mansoor",
    sourceUrl: SOURCE_URL,
    release: SOURCE_REVISION,
    retrievedAt,
    checksumSha256,
    textLicenseId: "CC-BY-4.0",
    annotationLicenseId: "CC-BY-4.0",
    jurisdiction: "Brazil and United States",
    permissions: { ...PERMISSIONS },
    privacyReview: {
      status: "approved",
      reviewerReference: "COMPRENSION30-AI-PRIVACY-SCREEN-2026-12-07",
      reviewedAt: date,
      evidenceUrl: README_URL,
      method: "Automated scan for direct contact details; source is a fictional literary work and speaker labels refer to fictional characters"
    },
    retention: "private training staging; delete after model training",
    accessControl: "private temporary workspace with owner-only file permissions",
    attributionRequired: true,
    attributionText: ATTRIBUTION,
    rightsLayers
  };
}

export async function buildLitBankNeuralFeedRows({ areaRoot = AREA_ROOT, retrievedAt = new Date().toISOString() } = {}) {
  const sourceDir = resolve(areaRoot, "data/external-litbank");
  const fileNames = [
    "alice/chapter-1.txt", "alice/coreference.ann", "alice/entities.ann",
    "alice/events.ann", "alice/quotations.ann"
  ];
  const contents = await Promise.all(fileNames.map(name =>
    readFile(resolve(sourceDir, name), "utf8")));
  const manifest = JSON.parse(await readFile(resolve(sourceDir, "manifest.json"), "utf8"));
  if (manifest.datasetId !== "litbank-alice-chapter1-en" ||
      manifest.sourceRevision !== SOURCE_REVISION ||
      manifest.datasetLicense?.id !== "CC-BY-4.0" ||
      manifest.datasetLicense?.attributionRequired !== true ||
      manifest.sourceWork?.status !== "public-domain-reviewed-for-Brazil-and-US" ||
      !manifest.sourceWork?.territoryReview?.includes("BR") ||
      !manifest.sourceWork?.territoryReview?.includes("US") ||
      manifest.permittedUses?.training?.startsWith("permitted under CC BY 4.0") !== true) {
    fail("el manifiesto no acredita el release, CC BY 4.0 y revisión de la obra para Brasil/EE. UU.");
  }
  for (let index = 0; index < fileNames.length; index += 1) {
    const file = manifest.files.find(item => item.path === "2/data/external-litbank/" + fileNames[index]);
    if (!file || gitBlobSha(contents[index]) !== file.gitBlobSha) {
      fail("Git blob SHA distinto del manifiesto para " + fileNames[index] + ".");
    }
  }
  const [text, coref, entities, events, quotations] = contents;
  if (hasDirectContactDetails(text)) fail("la revisión de privacidad detectó datos de contacto directos.");
  const groups = [
    ["character", parseBrat(entities, text, new Set(["PER"]))],
    ["reference", parseBrat(coref, text, new Set(["PRON_PER"]))],
    ["event", parseBrat(events, text, new Set(["EVENT"]))],
    ["dialogue", parseQuotes(quotations, text)]
  ];
  const checksum = sha256(fileNames.map((name, index) => [name, contents[index]]));
  const rightsManifest = makeRightsManifest(checksum, retrievedAt);
  const annotationBase = {
    status: "source-annotation",
    method: "Published LitBank BRAT spans and quotation speaker attributions; exact offsets checked against the pinned source text",
    reviewerReference: "LitBank-source-annotation-authors-2019-2020",
    reviewedAt: retrievedAt.slice(0, 10),
    confidence: 1,
    licenseId: "CC-BY-4.0",
    rightsEvidenceUrl: README_URL
  };
  const examples = [];
  const usedOffsets = new Set();
  for (const [task, spans] of groups) {
    for (const span of spans) {
      const context = contextFor(text, span);
      if (!context || usedOffsets.has(context.sourceOffset)) continue;
      usedOffsets.add(context.sourceOffset);
      const label = "signal-present";
      examples.push({
        schemaVersion: FEED_SCHEMA,
        example: {
          id: "litbank-alice-ch1-" + task + "-" + span.start + "-" + span.end,
          task,
          text: context.text,
          label,
          language: "en",
          variant: "en",
          continuity: { continuityId: WORK_ID, sequenceIndex: 0, sequenceOffset: context.sourceOffset },
          provenance: {
            origin: "external-corpus", sourceId: SOURCE_ID, workId: WORK_ID,
            release: SOURCE_REVISION, licenseId: "CC-BY-4.0", rightsVerified: true,
            rightsEvidenceUrl: README_URL, jurisdiction: "Brazil and United States",
            purpose: "training", split: "train"
          }
        },
        annotation: {
          ...annotationBase,
          task, label,
          evidence: [{ start: context.start, end: context.end, excerpt: span.surface }]
        },
        rightsManifest
      });
    }
  }
  examples.sort((left, right) =>
    left.example.continuity.sequenceOffset - right.example.continuity.sequenceOffset);
  const taskCounts = Object.fromEntries(groups.map(([task]) =>
    [task, examples.filter(item => item.example.task === task).length]));
  if (examples.length < 40 || Object.values(taskCounts).some(count => count === 0)) {
    fail("la muestra fijada no produjo cobertura suficiente de las cuatro tareas anotadas.");
  }
  return Object.freeze({
    rows: Object.freeze(examples),
    report: Object.freeze({
      sourceId: SOURCE_ID, workId: WORK_ID, release: SOURCE_REVISION,
      language: "en", variant: "en", split: "train", license: "CC-BY-4.0",
      attributionRequired: true, exampleCount: examples.length, taskCounts,
      sourceAnnotationOnly: true, rawTextPublished: false,
      limitations: [
        "Una sola obra inglesa y un capítulo; no acredita cobertura multilingüe.",
        "Solo se importan anotaciones fuente para character, reference, event y dialogue.",
        "Las ausencias de anotación no se convierten en negativos.",
        "La fuente se mantiene train-only; no es un conjunto de evaluación independiente."
      ]
    })
  });
}

export async function prepareLitBankNeuralFeedInput(outputPath = resolve(PRIVATE_ROOT, "litbank-neural-feed-input.jsonl")) {
  const output = resolve(outputPath);
  if (!within(PRIVATE_ROOT, output)) fail("la entrada del feed debe escribirse dentro de 2/.private-training-corpus/.");
  await mkdir(PRIVATE_ROOT, { recursive: true });
  const rootInfo = await lstat(PRIVATE_ROOT);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) fail("el workspace privado no puede ser un symlink.");
  const rootReal = await realpath(PRIVATE_ROOT);
  await mkdir(dirname(output), { recursive: true });
  const parentReal = await realpath(dirname(output));
  if (!within(rootReal, parentReal)) fail("el destino resuelve fuera del workspace privado.");
  const report = await buildLitBankNeuralFeedRows();
  const jsonl = report.rows.map(row => JSON.stringify(row)).join("\n") + "\n";
  await writeFile(output, jsonl, { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({ outputPath: output, ...report.report });
}

async function main(argv) {
  let outputPath;
  for (let index = 2; index < argv.length; index += 1) {
    if (argv[index] === "--output" && argv[index + 1]) outputPath = argv[++index];
    else fail("uso: node scripts/prepare-litbank-neural-feed-input.mjs [--output <ruta-privada>].");
  }
  const report = await prepareLitBankNeuralFeedInput(outputPath);
  process.stdout.write(JSON.stringify({ ...report, outputPath: "<private-temporary-path>" }, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(process.argv); }
  catch (error) { process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n"); process.exitCode = 1; }
}
