import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const dataPath = name => fileURLToPath(new URL("../../2/data/external-litbank/alice/" + name, import.meta.url));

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
  assertExternalCorpusOperationDisabled("LitBank evaluation");
  const [text, corefRaw, entityRaw, eventRaw, quotationRaw] = await Promise.all([
    readUtf8("chapter-1.txt"), readUtf8("coreference.ann"), readUtf8("entities.ann"),
    readUtf8("events.ann"), readUtf8("quotations.ann")
  ]);
  const coreference = parseBratTextAnnotations(corefRaw, text, "coreference");
  const entities = parseBratTextAnnotations(entityRaw, text, "entities");
  const events = parseBratTextAnnotations(eventRaw, text, "events");
  const quotations = parseQuotationAttributions(quotationRaw);
  if (quotations.quoteCount === 0 || quotations.quoteCount !== quotations.attributedQuoteCount) {
    throw new Error("LitBank quotation speaker attribution coverage is incomplete.");
  }
  return Object.freeze({
    dataset: "LitBank",
    revision: "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8",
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
    limitations: Object.freeze([
      "One English-language excerpt only; this is not multilingual validation.",
      "The report validates source annotation alignment and import readiness, not COMPRENSIÓN-30 prediction accuracy.",
      "LitBank labels require an explicit mapping to internal task contracts before model-quality scoring."
    ])
  });
}


// Reference-only policy: this legacy script is retained for provenance/history,
// but it must never read or evaluate external corpus material.
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    await evaluateLitBankSample();
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 9;
  }
}
