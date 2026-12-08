import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, realpath, lstat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const AREA2 = path.join(ROOT, "2/data/external-litbank");
const SOURCE_REVISION = "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8";
const SOURCE_URL = "https://github.com/dbamman/litbank/tree/" + SOURCE_REVISION;
const README_URL = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/2/data/external-litbank/README.md";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const LAW_URL = "https://planalto.gov.br/ccivil_03/leis/l9610.htm";
const SOURCE_ID = "litbank";
const WORK_ID = "litbank-alice-adventures-in-wonderland";
const ATTRIBUTION = "David Bamman, Sejal Popat, Sheng Shen, Matthew Sims, Jong Ho Park, Olivia Lewke y Anya Mansoor, LitBank (2019–2020), Alice's Adventures in Wonderland, chapter 1. CC BY 4.0. Underlying work by Lewis Carroll (1865), public domain in Brazil and the United States.";
const PERMISSIONS = Object.freeze({
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false
});

function fail(message) { throw new TypeError("LitBank training intake: " + message); }
function gitBlobSha(content) {
  const bytes = Buffer.from(content, "utf8");
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}
function sha256(parts) {
  const hash = createHash("sha256");
  for (const [name, content] of parts) hash.update(name + "\0").update(content).update("\0");
  return hash.digest("hex");
}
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
function parsePersonCoreferenceClusters(corefSource, entitySource, text) {
  const personSpans = new Set(parseBrat(entitySource, text, new Set(["PER"]))
    .map(span => span.start + ":" + span.end));
  const clusters = new Set();
  for (const line of corefSource.split(/\r?\n/u).filter(Boolean)) {
    const fields = line.split("\t");
    const match = fields[1]?.match(/^(.+?) (\d+) (\d+)$/u);
    if (!match) continue;
    if (personSpans.has(Number(match[2]) + ":" + Number(match[3]))) clusters.add(match[1]);
  }
  if (!clusters.size) fail("no se pudieron verificar clusters de personajes para atribución de hablantes.");
  return clusters;
}
export function parseLitBankQuotationAttributions(source, text, personClusters) {
  if (typeof source !== "string" || typeof text !== "string" ||
      !(personClusters instanceof Set) || personClusters.size === 0) {
    fail("se requieren anotaciones, transcripción y clusters de personajes verificados.");
  }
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
      const speakerId = fields[2].trim();
      if (!speakerId || !personClusters.has(speakerId)) {
        fail("la atribución de hablante no corresponde a un cluster de personaje verificado: " + fields[1] + ".");
      }
      attributions.set(fields[1], speakerId);
    }
  }
  if (!quotes.size || quotes.size !== attributions.size) fail("cobertura de atribución de hablantes incompleta.");
  return [...quotes.entries()].map(([quoteId, quote]) => ({
    ...quote,
    speakerId: attributions.get(quoteId)
  })).sort((a, b) => a.start - b.start);
}
function hasDirectContactDetails(value) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(value)) return true;
  const candidates = value.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  return candidates.some(candidate => (candidate.match(/[0-9]/gu) ?? []).length >= 10);
}
function contextFor(text, span) {
  const start = Math.max(0, span.start - 96);
  const end = Math.min(text.length, span.end + 96);
  const raw = text.slice(start, end);
  const leading = raw.match(/^\s*/u)?.[0].length ?? 0;
  const trailing = raw.match(/\s*$/u)?.[0].length ?? 0;
  const value = raw.slice(leading, raw.length - trailing);
  if (value.length < 24) return undefined;
  return { text: value, offset: span.start };
}
function layer(layerName, licenseId, evidenceUrl, reviewedAt, attributionRequired) {
  const underlying = layerName === "underlying-work";
  const reviewEvidence = underlying ? LAW_URL : README_URL;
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
      evidenceUrl: reviewEvidence
    },
    permissions: PERMISSIONS,
    attributionRequired,
    ...(attributionRequired ? { attributionText: ATTRIBUTION } : {})
  };
}
function makeRightsManifest(checksumSha256, retrievedAt) {
  const rightsLayers = [
    layer("text", "CC-BY-4.0", LICENSE_URL, retrievedAt.slice(0, 10), true),
    layer("underlying-work", "PUBLIC-DOMAIN", LAW_URL, retrievedAt.slice(0, 10), false),
    layer("transcription", "CC-BY-4.0", README_URL, retrievedAt.slice(0, 10), true),
    layer("annotation", "CC-BY-4.0", LICENSE_URL, retrievedAt.slice(0, 10), true)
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
    permissions: PERMISSIONS,
    privacyReview: {
      status: "approved",
      reviewerReference: "COMPRENSION30-AI-PRIVACY-SCREEN-2026-12-07",
      reviewedAt: retrievedAt.slice(0, 10),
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
function makeExamples(text, groups, checksum, retrievedAt) {
  const manifest = makeRightsManifest(checksum, retrievedAt);
  const annotationProvenance = {
    status: "source-annotation",
    method: "Published LitBank BRAT spans and quotation speaker attributions; exact offsets checked against pinned source text",
    licenseId: "CC-BY-4.0",
    rightsVerified: true,
    rightsEvidenceUrl: README_URL,
    reviewerReference: "LitBank-source-annotation-authors-2019-2020",
    reviewedAt: retrievedAt.slice(0, 10)
  };
  const examples = [], usedOffsets = new Set();
  for (const [task, spans] of groups) {
    for (const span of spans) {
      const context = contextFor(text, span);
      // The sequence package requires one unique source offset per work/chapter.
      // Preserve that invariant while retaining source speaker IDs for dialogue.
      const offsetKey = context?.offset;
      if (!context || usedOffsets.has(offsetKey)) continue;
      usedOffsets.add(offsetKey);
      examples.push({
        id: "litbank-alice-ch1-" + task + "-" + span.start + "-" + span.end,
        task,
        text: context.text,
        // Dialogue is supervised by the source's actual speaker cluster, not
        // merely by the presence of a quotation mark or dialogue span.
        label: task === "dialogue" ? "speaker:" + span.speakerId : "signal-present",
        language: "en",
        variant: "en",
        provenance: {
          origin: "external-corpus",
          sourceId: SOURCE_ID,
          workId: WORK_ID,
          release: SOURCE_REVISION,
          licenseId: "CC-BY-4.0",
          rightsVerified: true,
          rightsEvidenceUrl: README_URL,
          jurisdiction: "Brazil and United States",
          purpose: "training",
          split: "train"
        },
        continuity: { continuityId: WORK_ID, sequenceIndex: 0, sequenceOffset: context.offset },
        rightsManifest: manifest,
        annotationProvenance
      });
    }
  }
  examples.sort((left, right) => left.continuity.sequenceOffset - right.continuity.sequenceOffset);
  return examples;
}

export async function prepareLitBankNeuralPackage(outputPath) {
  if (typeof outputPath !== "string" || !outputPath.trim()) fail("se requiere una ruta de salida privada.");
  const absolute = path.resolve(outputPath);
  await mkdir(path.dirname(absolute), { recursive: true, mode: 0o700 });
  const repoReal = await realpath(ROOT);
  const parentReal = await realpath(path.dirname(absolute));
  const canonical = path.resolve(parentReal, path.basename(absolute));
  const relative = path.relative(repoReal, canonical);
  const insideRepository = relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
  if (insideRepository) {
    fail("el paquete debe escribirse fuera del repositorio.");
  }
  try {
    const existing = await lstat(absolute);
    if (existing.isSymbolicLink() || existing.isFile()) fail("la ruta de salida ya existe o es un enlace simbólico.");
    fail("la ruta de salida ya existe.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  const files = [
    ["alice/chapter-1.txt", "text"],
    ["alice/coreference.ann", "coreference"],
    ["alice/entities.ann", "entities"],
    ["alice/events.ann", "events"],
    ["alice/quotations.ann", "quotations"]
  ];
  const contents = await Promise.all(files.map(async ([relativePath]) =>
    new TextDecoder("utf-8", { fatal: true }).decode(await readFile(path.join(AREA2, relativePath)))));
  const manifest = JSON.parse(await readFile(path.join(AREA2, "manifest.json"), "utf8"));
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
  for (let index = 0; index < files.length; index += 1) {
    const file = manifest.files.find(item => item.path === "2/data/external-litbank/" + files[index][0]);
    if (!file || gitBlobSha(contents[index]) !== file.gitBlobSha) fail("Git blob SHA distinto del manifiesto para " + files[index][0] + ".");
  }
  const [text, coref, entities, events, quotations] = contents;
  if (hasDirectContactDetails(text)) fail("la revisión de privacidad detectó datos de contacto directos; se bloquea el paquete.");
  const personClusters = parsePersonCoreferenceClusters(coref, entities, text);
  const groups = [
    ["character", parseBrat(entities, text, new Set(["PER"]))],
    ["reference", parseBrat(coref, text, new Set(["PRON_PER"]))],
    ["event", parseBrat(events, text, new Set(["EVENT"]))],
    ["dialogue", parseLitBankQuotationAttributions(quotations, text, personClusters)]
  ];
  const checksum = sha256(files.map(([name], index) => [name, contents[index]]));
  const retrievedAt = new Date().toISOString();
  const examples = makeExamples(text, groups, checksum, retrievedAt);
  const taskCounts = Object.fromEntries(groups.map(([task]) => [task, examples.filter(item => item.task === task).length]));
  if (examples.length < 40 || Object.values(taskCounts).some(count => count === 0)) {
    fail("la muestra fijada no produjo cobertura suficiente de las cuatro tareas anotadas.");
  }
  const jsonl = examples.map(item => JSON.stringify(item)).join("\n") + "\n";
  await writeFile(absolute, jsonl, { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({
    outputPath: absolute,
    exampleCount: examples.length,
    taskCounts: Object.freeze(taskCounts),
    language: "en",
    variant: "en",
    sourceId: SOURCE_ID,
    workId: WORK_ID,
    split: "train",
    license: "CC-BY-4.0",
    attributionRequired: true,
    rawTextPublished: false,
    limitations: Object.freeze([
      "LitBank contributes one English work and one chapter, train-only; it is not an independent test set.",
      "Only source-annotated character, reference, event and dialogue spans are added; unannotated spans are not treated as negative.",
      "The six remaining narrative tasks continue to receive DATA-77 supervision; LitBank does not imply 30/97 coverage."
    ])
  });
}

async function main(args) {
  let outputPath;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--output" && args[index + 1]) outputPath = args[++index];
    else throw new TypeError("Uso: node prepare-litbank-neural-package.mjs --output <ruta-fuera-del-repositorio>");
  }
  if (!outputPath) throw new TypeError("Falta --output.");
  const report = await prepareLitBankNeuralPackage(outputPath);
  process.stdout.write(JSON.stringify({ ...report, outputPath: "<private-temporary-path>" }, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await main(process.argv.slice(2)); }
  catch (error) { process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n"); process.exitCode = 1; }
}
