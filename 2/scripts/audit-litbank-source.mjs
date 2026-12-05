import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AREA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_ROOT = path.join(AREA_ROOT, "data", "external-litbank");
const MANIFEST_PATH = path.join(DATA_ROOT, "manifest.json");
const SHA1 = /^[a-f0-9]{40}$/u;

function gitBlobSha(bytes) {
  return createHash("sha1").update(Buffer.concat([Buffer.from("blob " + bytes.length + "\0"), bytes])).digest("hex");
}

/**
 * Audits license/provenance and byte integrity for the pinned LitBank source.
 * It reports metadata only and never prints or uploads source text.
 */
export async function auditLitBankSource() {
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  if (manifest.datasetId !== "litbank-alice-chapter1-en" ||
      manifest.dataset !== "LitBank" ||
      manifest.sourceRepository !== "https://github.com/dbamman/litbank" ||
      !SHA1.test(manifest.sourceRevision ?? "") ||
      manifest.datasetLicense?.id !== "CC-BY-4.0" ||
      manifest.datasetLicense?.url !== "https://creativecommons.org/licenses/by/4.0/" ||
      manifest.datasetLicense?.attributionRequired !== true ||
      manifest.language !== "en" ||
      manifest.sourceWork?.title !== "Alice's Adventures in Wonderland" ||
      manifest.sourceWork?.author !== "Lewis Carroll" ||
      manifest.sourceWork?.publicationYear !== 1865 ||
      manifest.sourceWork?.authorDeathYear !== 1898 ||
      !manifest.sourceWork?.territoryReview?.includes("BR") ||
      !manifest.permittedUses?.training?.includes("permitted") ||
      !manifest.permittedUses?.evaluation?.includes("permitted") ||
      !Array.isArray(manifest.files) || manifest.files.length !== 5) {
    throw new Error("LitBank source manifest does not satisfy the reviewed license/provenance contract.");
  }

  const expected = new Set([
    "2/data/external-litbank/alice/chapter-1.txt",
    "2/data/external-litbank/alice/coreference.ann",
    "2/data/external-litbank/alice/entities.ann",
    "2/data/external-litbank/alice/events.ann",
    "2/data/external-litbank/alice/quotations.ann"
  ]);
  const files = [];
  for (const entry of manifest.files) {
    if (!expected.delete(entry.path) || !SHA1.test(entry.gitBlobSha ?? "") ||
        !Number.isSafeInteger(entry.bytes) || entry.bytes < 1) {
      throw new Error("LitBank manifest contains an unexpected or malformed file entry.");
    }
    const absolute = path.resolve(AREA_ROOT, entry.path.slice("2/".length));
    if (!absolute.startsWith(DATA_ROOT + path.sep)) throw new Error("LitBank file escaped its data directory.");
    const bytes = await readFile(absolute);
    const actualGitBlobSha = gitBlobSha(bytes);
    if (bytes.length !== entry.bytes || actualGitBlobSha !== entry.gitBlobSha) {
      throw new Error("LitBank source file failed byte-length or Git blob SHA verification: " + entry.path);
    }
    files.push(Object.freeze({
      path: entry.path,
      bytes: bytes.length,
      gitBlobSha: actualGitBlobSha,
      sha256: createHash("sha256").update(bytes).digest("hex")
    }));
  }
  if (expected.size !== 0) throw new Error("LitBank source manifest is missing required files.");
  return Object.freeze({
    status: "source-license-and-provenance-audited",
    dataset: manifest.dataset,
    datasetId: manifest.datasetId,
    sourceRevision: manifest.sourceRevision,
    license: manifest.datasetLicense.id,
    language: manifest.language,
    files: Object.freeze(files),
    records: Object.freeze({ ...manifest.records }),
    limitations: Object.freeze([
      "One English-language excerpt only; not multilingual coverage.",
      "This Area 2 audit verifies license metadata and byte provenance, not narrative model accuracy.",
      "Area 3 separately validates annotation spans and speaker attribution."
    ])
  });
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  if (!process.argv.slice(2).some(argument => argument === "--help" || argument === "-h")) {
    assertExternalCorpusOperationDisabled("audit-litbank-source.mjs");
  }
  try {
    process.stdout.write(JSON.stringify(await auditLitBankSource(), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
