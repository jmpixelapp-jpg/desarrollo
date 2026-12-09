#!/usr/bin/env node
/**
 * DATA-226 — download and safely prepare a balanced, private MOT v1.11 train-only sample.
 * No source text or per-document metadata is written to the repository or CI artifacts.
 */
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { spawn } from "node:child_process";
import { MOT_ARCHIVES, MOT_RELEASE, prepareMotArticleRecords } from "./mot-neural-corpus-adapter.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "../..");
const DEFAULT_ROOT = resolve(process.env.RUNNER_TEMP || "/tmp", "data30-mot-v1.11-private");
const ROOT_INPUT = process.env.AREA2_MOT_PRIVATE_ROOT || DEFAULT_ROOT;
const ROOT = resolve(ROOT_INPUT);
const RELEASE_API = "https://api.github.com/repos/bltlab/mot/releases/tags/v1.11";
const SAMPLE_CANDIDATES = 2400;
const ACCEPTED_PER_LANGUAGE = 96;
const MAX_JSON_BYTES = 2 * 1024 * 1024;

function assertPrivateRoot() {
  const relativePath = relative(REPO_ROOT, ROOT);
  if (!isAbsolute(ROOT_INPUT) || ROOT === REPO_ROOT ||
      (relativePath !== ".." && !relativePath.startsWith(".." + sep))) {
    throw new Error("DATA-226: private MOT staging must be an absolute path outside the repository.");
  }
}
function sha256Buffer(value) { return createHash("sha256").update(value).digest("hex"); }
async function sha256File(path) {
  const hash = createHash("sha256");
  const { createReadStream } = await import("node:fs");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}
async function fetchJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": "DATA-30-corpus-acquisition/1.0", "Accept": "application/vnd.github+json" } });
  if (!response.ok) throw new Error("MOT release metadata HTTP " + response.status);
  return response.json();
}
async function downloadAsset(asset, destination) {
  const url = "https://github.com/bltlab/mot/releases/download/v1.11/" + encodeURIComponent(asset.name);
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: "follow", headers: { "User-Agent": "DATA-30-corpus-acquisition/1.0" } });
      if (!response.ok || !response.body) throw new Error("MOT asset HTTP " + response.status + " for " + asset.name);
      const finalUrl = new URL(response.url);
      if (finalUrl.protocol !== "https:" || !["github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com"].includes(finalUrl.hostname)) {
        throw new Error("MOT asset redirected outside the approved GitHub HTTPS hosts.");
      }
      await pipeline(Readable.fromWeb(response.body), createWriteStream(destination, { flags: "wx", mode: 0o600 }));
      const info = await stat(destination);
      if (info.size !== asset.bytes) throw new Error("MOT asset size mismatch for " + asset.name + ": " + info.size + " != " + asset.bytes);
      return;
    } catch (error) {
      lastError = error;
      await rm(destination, { force: true });
      if (attempt === 3) break;
      await new Promise(resolvePromise => setTimeout(resolvePromise, 1500 * attempt));
    }
  }
  throw lastError;
}

const PYTHON_EXTRACT = String.raw`
import json, random, sys, tarfile
from pathlib import PurePosixPath

archive_path, output_path, seed, max_candidates, max_json_bytes = sys.argv[1:]
rng = random.Random(int(seed))
reservoir = []
seen = 0
with tarfile.open(archive_path, mode="r:gz") as archive:
    for member in archive:
        name = member.name
        path = PurePosixPath(name)
        if path.is_absolute() or "\\\\" in name or "\x00" in name or any(part == ".." for part in path.parts):
            raise RuntimeError("Unsafe MOT tar member path: " + repr(name))
        if member.isdir():
            continue
        if not member.isfile():
            raise RuntimeError("MOT archive contains a non-regular member: " + repr(name))
        if not name.lower().endswith(".json") or member.size <= 0 or member.size > int(max_json_bytes):
            continue
        stream = archive.extractfile(member)
        if stream is None:
            continue
        raw = stream.read(int(max_json_bytes) + 1)
        if len(raw) > int(max_json_bytes):
            continue
        try:
            row = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            continue
        if not isinstance(row, dict) or row.get("content_type") != "article":
            continue
        seen += 1
        item = (seen, raw)
        if len(reservoir) < int(max_candidates):
            reservoir.append(item)
        else:
            position = rng.randrange(seen)
            if position < int(max_candidates):
                reservoir[position] = item
with open(output_path, "w", encoding="utf-8", newline="\n") as out:
    for _, raw in sorted(reservoir, key=lambda item: item[0]):
        out.write(raw.decode("utf-8") + "\n")
print(json.dumps({"articleCandidatesSeen": seen, "sampledCandidates": len(reservoir)}, ensure_ascii=False))
`;

function runPython(args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.env.PYTHON || "python3", ["-c", PYTHON_EXTRACT, ...args], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    child.stdout.setEncoding("utf8"); child.stderr.setEncoding("utf8");
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolvePromise(stdout) : reject(new Error("Safe MOT archive scan failed: " + stderr.slice(-4000))));
  });
}

assertPrivateRoot();
await mkdir(ROOT, { recursive: true, mode: 0o700 });
await mkdir(resolve(ROOT, "archives"), { recursive: true, mode: 0o700 });
await mkdir(resolve(ROOT, "raw"), { recursive: true, mode: 0o700 });
const release = await fetchJson(RELEASE_API);
if (release.id !== MOT_RELEASE.releaseId || release.tag_name !== MOT_RELEASE.releaseTag) {
  throw new Error("MOT release identity does not match the pinned v1.11 metadata.");
}
const receipts = [];
const preparedRows = [];
const byLanguage = {};
for (const [archiveLanguage, pin] of Object.entries(MOT_ARCHIVES)) {
  const asset = release.assets?.find(item => item.id === pin.assetId && item.name === pin.name && item.size === pin.bytes);
  if (!asset) throw new Error("Pinned MOT release asset metadata mismatch: " + pin.name);
  const archivePath = resolve(ROOT, "archives", pin.name);
  const rawPath = resolve(ROOT, "raw", archiveLanguage + ".jsonl");
  await downloadAsset(pin, archivePath);
  const archiveSha256 = await sha256File(archivePath);
  const extractionSummary = JSON.parse((await runPython([
    archivePath, rawPath, String(pin.assetId), String(SAMPLE_CANDIDATES), String(MAX_JSON_BYTES)
  ])).trim().split("\n").at(-1));
  const raw = await readFile(rawPath, "utf8");
  const records = raw.split(/\r?\n/u).filter(Boolean).map(line => JSON.parse(line));
  const prepared = prepareMotArticleRecords(records, {
    archiveLanguage, archiveName: pin.name, archiveSha256, datasetVersion: "v1.11"
  });
  const selected = prepared.documents\n    .sort((left, right) => sha256Buffer(archiveSha256 + "|" + left.documentId).localeCompare(sha256Buffer(archiveSha256 + "|" + right.documentId)))\n    .slice(0, ACCEPTED_PER_LANGUAGE);
  if (selected.length !== ACCEPTED_PER_LANGUAGE) {
    throw new Error("MOT yielded only " + selected.length + " accepted records for " + pin.language + "; expected " + ACCEPTED_PER_LANGUAGE + ".");
  }
  preparedRows.push(...selected);
  byLanguage[pin.language] = selected.length;
  receipts.push({
    archiveLanguage, baseLanguage: pin.language, assetId: pin.assetId,
    archiveName: pin.name, archiveBytes: pin.bytes, archiveSha256,
    articleCandidatesSeen: extractionSummary.articleCandidatesSeen,
    sampledCandidates: extractionSummary.sampledCandidates,
    acceptedDocuments: selected.length,
    rejectedByReason: prepared.summary.rejectedByReason
  });
  await rm(archivePath, { force: true });
  await rm(rawPath, { force: true });
}
const expectedLanguages = Object.values(MOT_ARCHIVES).map(item => item.language);
if (preparedRows.length !== Object.keys(MOT_ARCHIVES).length * ACCEPTED_PER_LANGUAGE ||
    expectedLanguages.some(language => byLanguage[language] !== ACCEPTED_PER_LANGUAGE)) {
  throw new Error("MOT balanced sample does not cover all eight pinned languages equally.");
}
const preparedPath = resolve(ROOT, "prepared-training.jsonl");
const reportPath = resolve(ROOT, "preparation-report.json");
await writeFile(preparedPath, preparedRows.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
const report = {
  datasetId: "multilingual-open-text",
  datasetVersion: "v1.11",
  releaseId: MOT_RELEASE.releaseId,
  collectionLicense: "CC-BY-4.0",
  sourceWorkRights: "public-domain-as-declared-by-MOT",
  acceptedDocuments: preparedRows.length,
  languageCount: expectedLanguages.length,
  byLanguage,
  archiveReceipts: receipts,
  trainingOnly: true,
  balancedPerLanguage: true,
  rawTextIncludedInReport: false,
  sourceDocumentsPublished: false,
  samplePolicy: { articleCandidatesSampledPerArchive: SAMPLE_CANDIDATES, acceptedDocumentsPerLanguage: ACCEPTED_PER_LANGUAGE },
  citation: MOT_RELEASE.citation
};
await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
console.log(JSON.stringify({
  datasetId: report.datasetId, datasetVersion: report.datasetVersion,
  acceptedDocuments: report.acceptedDocuments, languageCount: report.languageCount,
  byLanguage, collectionLicense: report.collectionLicense, trainingOnly: true,
  archiveSha256: Object.fromEntries(receipts.map(item => [item.archiveLanguage, item.archiveSha256])),
  rawTextPublished: false
}, null, 2));
