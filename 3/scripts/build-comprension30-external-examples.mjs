import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateNarrativeNeuralExternalPackage } from "../dist/narrative-neural-external-package.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const litBankDirectory = join(root, "2/data/external-litbank");
const outputDirectory = join(root, "3/artifacts/private-training");
const POLICY_URL = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md";
const LITBANK_REVISION = "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8";
const LITBANK_DATASET_ID = "litbank-alice-chapter1-en";
const SOURCE_ID = LITBANK_DATASET_ID;
const WORK_ID = "alice-adventures-in-wonderland-chapter-1";

function gitBlobSha(bytes) {
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}
function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
function dateStamp(now) {
  const value = now().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) throw new Error("Reloj inválido para la revisión de fuente.");
  return value;
}
function parseBratTextAnnotations(source, text, label) {
  const rows = source.split(/\r?\n/u).filter(Boolean);
  const annotations = [];
  for (const line of rows) {
    if (!line.startsWith("T")) continue;
    const fields = line.split("\t");
    if (fields.length < 3) throw new Error(label + ": annotation row is incomplete.");
    const match = fields[1].match(/^(.+?) (\d+) (\d+)$/u);
    if (!match) throw new Error(label + ": unsupported span format in " + fields[0] + ".");
    const start = Number(match[2]), end = Number(match[3]), surface = fields.slice(2).join("\t");
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start ||
        text.slice(start, end) !== surface) {
      throw new Error(label + ": text span mismatch in " + fields[0] + ".");
    }
    annotations.push(Object.freeze({ id: fields[0], type: match[1], start, end, surface }));
  }
  return annotations;
}
function parseQuotationAttributions(source) {
  const quotes = new Map(), attributions = new Map();
  for (const line of source.split(/\r?\n/u).filter(Boolean)) {
    const fields = line.split("\t");
    if (fields[0] === "QUOTE") {
      if (fields.length < 7 || quotes.has(fields[1])) throw new Error("LitBank quotation ID is invalid or duplicated.");
      quotes.set(fields[1], fields.slice(6).join("\t").trim());
    } else if (fields[0] === "ATTRIB") {
      if (fields.length !== 3 || !quotes.has(fields[1]) || attributions.has(fields[1])) {
        throw new Error("LitBank quotation attribution is missing, duplicated or unlinked.");
      }
      attributions.set(fields[1], fields[2]);
    }
  }
  if (!quotes.size || quotes.size !== attributions.size) throw new Error("LitBank speaker attribution coverage is incomplete.");
  return [...quotes].map(([id, quote]) => ({ id, quote, speaker: attributions.get(id) }));
}
function contextAround(text, start, end, radius = 112) {
  const from = Math.max(0, start - radius), to = Math.min(text.length, end + radius);
  return text.slice(from, to).replace(/\s+/gu, " ").trim();
}
function screenPrivacy(text) {
  const indicators = [
    ["email", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/iu],
    ["url", /\bhttps?:\/\/[^\s]+/iu],
    ["us-ssn", /\b\d{3}-\d{2}-\d{4}\b/u],
    ["phone", /(?:\+?\d[\d(). -]{8,}\d)/u]
  ];
  const hits = indicators.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
  if (hits.length) throw new Error("LitBank privacy screen found possible personal-data indicators: " + hits.join(", "));
  return Object.freeze({
    status: "approved", reviewerReference: "AUTO:COMPRENSION30-PRIVACY-SCREEN-v1",
    reviewedAt: null, method: "automated-fictional-source-screen-v1; no email, URL, SSN or phone indicators; public-domain literary text; no human adjudication"
  });
}
function makeExample({ id, task, text, label, now, checksum, privacyReview, annotationStatus = "source-annotation", annotationMethod }) {
  if (!text.trim() || !label.trim()) throw new Error("External training example is empty: " + id);
  const today = dateStamp(now);
  const attributionText = "LitBank annotations by David Bamman, Sejal Popat, Sheng Shen, Matthew Sims, Jong Ho Park, Olivia Lewke and Anya Mansoor (CC BY 4.0); source text: Lewis Carroll, Alice's Adventures in Wonderland (1865), public domain in Brazil and the United States; changes: spans converted into COMPRENSIÓN-30 task examples.";
  return {
    id, task, text: text.slice(0, 16000), label,
    language: "en", variant: "en",
    provenance: {
      origin: "external-corpus", sourceId: SOURCE_ID, workId: WORK_ID, release: LITBANK_REVISION,
      licenseId: "public-domain", rightsVerified: true,
      rightsEvidenceUrl: "https://planalto.gov.br/ccivil_03/leis/l9610.htm",
      purpose: "training", split: "train"
    },
    rightsManifest: {
      provider: "LitBank (dbamman/litbank)", title: "Alice's Adventures in Wonderland — Chapter 1 annotated excerpt",
      authorOrRightsholder: "Lewis Carroll; LitBank annotation contributors",
      sourceUrl: "https://github.com/dbamman/litbank/tree/" + LITBANK_REVISION,
      release: LITBANK_REVISION, retrievedAt: now().toISOString(), checksumSha256: checksum,
      textLicenseId: "public-domain", annotationLicenseId: "CC-BY-4.0",
      jurisdiction: "Brazil and United States",
      permissions: { download: true, storage: true, processing: true, training: true, evaluation: true, commercialUse: true, redistribution: true },
      privacyReview: { ...privacyReview, reviewedAt: today, evidenceUrl: "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/2/data/external-litbank/README.md" },
      retention: "ephemeral-private-ci-training-workspace; delete normalized source examples after training",
      accessControl: "restricted-CI-runner; raw text and normalized examples are not uploaded as artifacts",
      attributionRequired: true, attributionText
    },
    annotationProvenance: {
      status: annotationStatus,
      method: annotationMethod ?? "pinned-LitBank-CC-BY-4.0-source-annotations; exact BRAT spans verified against pinned source text; not independently adjudicated by the project",
      licenseId: "CC-BY-4.0", rightsVerified: true,
      rightsEvidenceUrl: "https://creativecommons.org/licenses/by/4.0/",
      reviewerReference: "AUTO:COMPRENSION30-LITBANK-RELEASE-VERIFY-v1", reviewedAt: today
    }
  };
}
async function readPinnedFile(manifest, relativePath) {
  const entry = manifest.files.find(file => file.path === relativePath);
  if (!entry) throw new Error("LitBank manifest omits required file: " + relativePath);
  const bytes = await readFile(join(root, relativePath));
  if (bytes.length !== entry.bytes || gitBlobSha(bytes) !== entry.gitBlobSha) {
    throw new Error("LitBank file hash/size differs from pinned Area 2 manifest: " + relativePath);
  }
  return bytes.toString("utf8");
}

export async function buildLitBankExternalExamples({ now = () => new Date() } = {}) {
  const manifest = JSON.parse(await readFile(join(litBankDirectory, "manifest.json"), "utf8"));
  if (manifest.datasetId !== LITBANK_DATASET_ID || manifest.sourceRevision !== LITBANK_REVISION ||
      manifest.datasetLicense?.id !== "CC-BY-4.0" ||
      manifest.sourceWork?.status !== "public-domain-reviewed-for-Brazil-and-US" ||
      !manifest.sourceWork.territoryReview?.includes("BR") || !manifest.sourceWork.territoryReview?.includes("US") ||
      !String(manifest.permittedUses?.training ?? "").includes("permitted under CC BY 4.0")) {
    throw new Error("LitBank rights manifest no longer matches the approved source and training scope.");
  }
  const paths = [
    "2/data/external-litbank/alice/chapter-1.txt",
    "2/data/external-litbank/alice/coreference.ann",
    "2/data/external-litbank/alice/entities.ann",
    "2/data/external-litbank/alice/events.ann",
    "2/data/external-litbank/alice/quotations.ann"
  ];
  const [text, corefRaw, entityRaw, eventRaw, quotationRaw] = await Promise.all(paths.map(path => readPinnedFile(manifest, path)));
  const coreference = parseBratTextAnnotations(corefRaw, text, "coreference");
  const entities = parseBratTextAnnotations(entityRaw, text, "entities");
  const events = parseBratTextAnnotations(eventRaw, text, "events");
  const quotations = parseQuotationAttributions(quotationRaw);
  if (coreference.length !== manifest.records.coreferenceMentions ||
      entities.length !== manifest.records.entityMentions || events.length !== manifest.records.eventMentions ||
      quotations.length !== manifest.records.quotationTurns ||
      quotations.length !== manifest.records.speakerAttributions) {
    throw new Error("LitBank annotation counts differ from the pinned Area 2 manifest.");
  }
  const privacyReview = screenPrivacy(text);
  const checksum = sha256(text);
  const make = (value) => makeExample({ ...value, now, checksum, privacyReview });
  const examples = [];

  for (const annotation of entities) {
    examples.push(make({
      id: "litbank:character:" + annotation.id, task: "character",
      text: "Candidate entity: " + annotation.surface + "\nContext: " + contextAround(text, annotation.start, annotation.end),
      label: annotation.type === "PER" ? "signal-present" : "signal-absent"
    }));
  }

  const eventSpans = events.map(event => ({ start: event.start, end: event.end }));
  for (const annotation of events) {
    examples.push(make({
      id: "litbank:event:" + annotation.id, task: "event",
      text: "Candidate event: " + annotation.surface + "\nContext: " + contextAround(text, annotation.start, annotation.end),
      label: "signal-present"
    }));
  }
  for (const annotation of entities.filter(entity =>
    !eventSpans.some(span => entity.start < span.end && entity.end > span.start))) {
    examples.push(make({
      id: "litbank:event-negative:" + annotation.id, task: "event",
      text: "Candidate mention: " + annotation.surface + "\nContext: " + contextAround(text, annotation.start, annotation.end),
      label: "signal-absent", annotationStatus: "weak",
      annotationMethod: "deterministic-negative-controls-from-non-overlapping-entity-spans; not source gold"
    }));
  }

  const clusterRows = coreference.map(annotation => {
    const match = annotation.type.match(/^(.+)-(\\d+)$/u);
    return match ? { ...annotation, cluster: match[1].replace(/_/gu, " ") } : null;
  }).filter(Boolean);
  const clusterBySpan = new Map(clusterRows.map(annotation => [annotation.start + ":" + annotation.end, annotation.cluster]));
  const coreferenceMentions = coreference.filter(item => !/^.+-\\d+$/u.test(item.type));
  let referenceIndex = 0;
  for (const mention of coreferenceMentions.filter(item => item.type.startsWith("PRON_"))) {
    const cluster = clusterBySpan.get(mention.start + ":" + mention.end);
    if (!cluster) continue;
    const priorSame = clusterRows.filter(row => row.cluster === cluster && row.start < mention.start)
      .sort((a, b) => b.start - a.start)[0];
    const priorOther = clusterRows.filter(row => row.cluster !== cluster && row.start < mention.start)
      .sort((a, b) => b.start - a.start)[0];
    if (!priorSame || !priorOther) continue;
    const pairText = (candidate) => "Candidate antecedent: " + candidate.surface +
      "\nAnaphoric mention: " + mention.surface +
      "\nContext: " + contextAround(text, mention.start, mention.end);
    examples.push(make({
      id: "litbank:reference:positive:" + referenceIndex, task: "reference",
      text: pairText(priorSame), label: "signal-present"
    }));
    examples.push(make({
      id: "litbank:reference:negative:" + referenceIndex++, task: "reference",
      text: pairText(priorOther), label: "signal-absent", annotationStatus: "weak",
      annotationMethod: "incorrect-antecedent-negative-derived-from-distinct-LitBank-coreference-clusters; not human-adjudicated"
    }));
  }

  const clusters = new Map();
  for (const annotation of clusterRows) {
    const rows = clusters.get(annotation.cluster) ?? [];
    rows.push(annotation); clusters.set(annotation.cluster, rows);
  }
  let memoryIndex = 0;
  const orderedClusters = [...clusters].map(([name, rows]) => [name, rows.sort((a,b)=>a.start-b.start)]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  for (const [clusterName, rows] of orderedClusters) {
    for (let index = 1; index < rows.length; index += 1) {
      const previous = rows[index - 1], current = rows[index];
      examples.push(make({
        id: "litbank:memory:positive:" + memoryIndex++, task: "memory",
        text: "Prior mention: " + previous.surface + "\nCurrent mention: " + current.surface +
          "\nCurrent context: " + contextAround(text, current.start, current.end),
        label: "signal-present", annotationStatus: "weak",
        annotationMethod: "pairwise-memory-label-derived-from-pinned-LitBank-coreference-clusters; not human-adjudicated"
      }));
      const other = orderedClusters.find(([name, candidates]) => name !== clusterName && candidates.length);
      if (other) {
        const negative = other[1][Math.min(index - 1, other[1].length - 1)];
        examples.push(make({
          id: "litbank:memory:negative:" + memoryIndex++, task: "memory",
          text: "Prior mention: " + previous.surface + "\nCurrent mention: " + negative.surface +
            "\nCurrent context: " + contextAround(text, negative.start, negative.end),
          label: "signal-absent", annotationStatus: "weak",
          annotationMethod: "different-cluster-negative-pair-derived-from-pinned-LitBank-coreference-clusters; not human-adjudicated"
        }));
      }
    }
  }

  const speakers = [...new Set(quotations.map(quote => quote.speaker))];
  for (const quote of quotations) {
    const quoteText = (candidate) => "Attributed quotation: " + quote.quote + "\nCandidate speaker: " + candidate;
    examples.push(make({
      id: "litbank:dialogue:positive:" + quote.id, task: "dialogue",
      text: quoteText(quote.speaker), label: "signal-present"
    }));
    const otherSpeaker = speakers.find(speaker => speaker !== quote.speaker);
    if (otherSpeaker) {
      examples.push(make({
        id: "litbank:dialogue:negative:" + quote.id, task: "dialogue",
        text: quoteText(otherSpeaker), label: "signal-absent", annotationStatus: "weak",
        annotationMethod: "incorrect-speaker-negative-derived-from-distinct-LitBank-attribution-IDs; not human-adjudicated"
      }));
    }
  }

  const validated = validateNarrativeNeuralExternalPackage(examples);
  const taskCounts = validated.reduce((counts, example) => {
    counts[example.task] = (counts[example.task] ?? 0) + 1;
    return counts;
  }, {});
  return Object.freeze({
    examples: validated,
    report: Object.freeze({
      sourceId: SOURCE_ID, workId: WORK_ID, release: LITBANK_REVISION,
      sourceLicense: "public-domain", annotationLicense: "CC-BY-4.0",
      sourceChecksumSha256: checksum, privacyScreen: privacyReview.method,
      sourceCounts: { coreferenceMentions: coreference.length, entityMentions: entities.length,
        eventMentions: events.length, quotationTurns: quotations.length },
      trainingExamples: validated.length, taskCounts: Object.freeze(taskCounts),
      annotationStatusCounts: Object.freeze(validated.reduce((counts, example) => {
        counts[example.annotationProvenance.status] = (counts[example.annotationProvenance.status] ?? 0) + 1;
        return counts;
      }, {})),
      split: "train-only; one work; no external calibration or test examples",
      excludedSources: ["StorySparkQA is held until per-section Project Gutenberg text verification and its privacy/adjudication metadata are complete."],
      limitations: [
        "LitBank is one English literary excerpt and is used only for training, never for external test metrics.",
        "Source annotations are not independently adjudicated by the project.",
        "Character and event positives come from source spans; reference and dialogue positives are source-linked pairs; generated negatives and memory pairs are weak conversions, not gold.",
        "Reference pairs test local pronoun antecedents; memory pairs test mention continuity within one chapter, not a human-adjudicated cross-chapter character-knowledge timeline.",
        "No LitBank labels are mapped to causal or diegetic-temporal relations.",
        "The privacy screen is automated and scope-limited; it is not independent human adjudication."
      ]
    })
  });
}

export async function writePrivateExternalExamples({ output = join(outputDirectory, "examples.jsonl"), now = () => new Date() } = {}) {
  const built = await buildLitBankExternalExamples({ now });
  await mkdir(dirname(output), { recursive: true, mode: 0o700 });
  await writeFile(output, built.examples.map(example => JSON.stringify(example)).join("\n") + "\n", { mode: 0o600 });
  await writeFile(join(dirname(output), "admission-report.json"), JSON.stringify(built.report, null, 2) + "\n", { mode: 0o600 });
  return { path: output, reportPath: join(dirname(output), "admission-report.json"), report: built.report };
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    const result = await writePrivateExternalExamples();
    process.stdout.write(JSON.stringify({ status: "external-training-examples-prepared", ...result.report }) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 9;
  }
}
