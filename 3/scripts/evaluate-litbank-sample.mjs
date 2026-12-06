import { createHash } from "node:crypto";
import path from "node:path";
import { assertApprovedNarrativeCorpusSource, assertSha1 } from "./narrative-external-corpus-source-policy.mjs";

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const sourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../2/data/external-litbank");
const dataPath = name => path.join(sourceRoot, "alice", name);
const manifestPath = path.join(sourceRoot, "manifest.json");
function gitBlobSha(bytes) {
  return createHash("sha1").update(Buffer.concat([Buffer.from("blob " + bytes.length + "\0"), bytes])).digest("hex");
}

async function readUtf8(name) {
  return new TextDecoder("utf-8", { fatal: true }).decode(await readFile(dataPath(name)));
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
    const start = Number(match[2]);
    const end = Number(match[3]);
    const surface = fields.slice(2).join("\t");
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start ||
        text.slice(start, end) !== surface) {
      throw new Error(label + ": text span mismatch in " + fields[0] + ".");
    }
    annotations.push(Object.freeze({ id: fields[0], type: match[1], start, end, surface }));
  }
  return annotations;
}

function parseQuotationAttributions(source) {
  const quotes = new Set();
  const attributions = new Map();
  for (const line of source.split(/\r?\n/u).filter(Boolean)) {
    const fields = line.split("\t");
    if (fields[0] === "QUOTE") {
      if (fields.length < 7 || quotes.has(fields[1])) throw new Error("LitBank quotation ID is invalid or duplicated.");
      quotes.add(fields[1]);
    } else if (fields[0] === "ATTRIB") {
      if (fields.length !== 3 || !quotes.has(fields[1]) || attributions.has(fields[1])) {
        throw new Error("LitBank quotation attribution is missing, duplicated or unlinked.");
      }
      attributions.set(fields[1], fields[2]);
    }
  }
  return { quoteCount: quotes.size, attributedQuoteCount: attributions.size };
}

/**
 * Validates the pinned, CC BY 4.0 LitBank excerpt and returns an import/evaluation
 * inventory. This checks annotation alignment, not COMPRENSIÓN-30 model accuracy.
 */
export async function evaluateLitBankSample() {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const provenance = assertApprovedNarrativeCorpusSource(manifest, "litbank");
  const expected = new Map(manifest.files.map(entry => [entry.path, entry]));
  const names = ["chapter-1.txt", "coreference.ann", "entities.ann", "events.ann", "quotations.ann"];
  const bytesByName = new Map();
  for (const name of names) {
    const relativePath = "2/data/external-litbank/alice/" + name;
    const entry = expected.get(relativePath);
    if (!entry) throw new Error("LitBank manifest is missing " + relativePath);
    assertSha1(entry.gitBlobSha);
    const bytes = await readFile(dataPath(name));
    if (bytes.length !== entry.bytes || gitBlobSha(bytes) !== entry.gitBlobSha) {
      throw new Error("LitBank source bytes do not match the pinned manifest: " + name);
    }
    bytesByName.set(name, bytes);
  }
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytesByName.get("chapter-1.txt"));
  const corefRaw = new TextDecoder("utf-8", { fatal: true }).decode(bytesByName.get("coreference.ann"));
  const entityRaw = new TextDecoder("utf-8", { fatal: true }).decode(bytesByName.get("entities.ann"));
  const eventRaw = new TextDecoder("utf-8", { fatal: true }).decode(bytesByName.get("events.ann"));
  const quotationRaw = new TextDecoder("utf-8", { fatal: true }).decode(bytesByName.get("quotations.ann"));
  const coreference = parseBratTextAnnotations(corefRaw, text, "coreference");
  const entities = parseBratTextAnnotations(entityRaw, text, "entities");
  const events = parseBratTextAnnotations(eventRaw, text, "events");
  const quotations = parseQuotationAttributions(quotationRaw);
  if (quotations.quoteCount === 0 || quotations.quoteCount !== quotations.attributedQuoteCount) {
    throw new Error("LitBank quotation speaker attribution coverage is incomplete.");
  }
  const checksumSha256 = createHash("sha256").update(
    names.map(name => name + ":" + createHash("sha256").update(bytesByName.get(name)).digest("hex")).join("\n"),
    "utf8"
  ).digest("hex");
  return Object.freeze({
    dataset: "LitBank",
    revision: manifest.sourceRevision,
    language: "en",
    license: "CC-BY-4.0",
    textCharacters: Array.from(text).length,
    coreferenceMentions: coreference.length,
    entityMentions: entities.length,
    eventMentions: events.length,
    quotationTurns: quotations.quoteCount,
    speakerAttributions: quotations.attributedQuoteCount,
    spanIntegrity: "all-annotations-aligned",
    speakerAttributionCoverage: 1,
    provenance: Object.freeze({ ...provenance, checksumSha256 }),
    limitations: Object.freeze([
      "One English-language excerpt only; this is not multilingual validation.",
      "The report validates pinned source and annotation integrity, not COMPRENSIÓN-30 prediction accuracy.",
      "LitBank labels require an explicit mapping to internal task contracts before model-quality scoring.",
      "CC BY 4.0 attribution and the underlying-work public-domain review must accompany any permitted reuse."
    ])
  });
}


// COMPRENSIÓN-30-specific source gate: only the exact reviewed LitBank release is admitted.
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    await evaluateLitBankSample();
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 9;
  }
}
