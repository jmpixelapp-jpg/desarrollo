import { readFile, writeFile, chmod } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rebalanceArea2OriginalWritingSplits } from "../dist/narrative-neural-corpus-supervision.js";
import { createNarrativeHumanGoldAnnotationQueue, createNarrativeHumanGoldReviewerPacket } from "./narrative-neural-human-annotation-queue.mjs";
import { preparePrivateNarrativeArtifactDirectory } from "./narrative-neural-private-storage.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const corpusDir = join(root, "2/data/original-written-corpus-30");
const outputDir = await preparePrivateNarrativeArtifactDirectory(process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR, root);
const shards = (await (await import("node:fs/promises")).readdir(corpusDir))
  .filter(name => /^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
if (shards.length !== 15) throw new Error("Se requieren los 15 shards DATA-77.");
const documents = [];
for (const shard of shards) {
  const raw = await readFile(join(corpusDir, shard), "utf8");
  for (const line of raw.split(/\r?\n/u)) if (line.trim()) documents.push(JSON.parse(line));
}
if (documents.length !== 1940 || new Set(documents.map(x => x.documentId)).size !== 1940) {
  throw new Error("DATA-77 debe contener 1.940 documentos originales únicos.");
}
const split = rebalanceArea2OriginalWritingSplits(documents);
const testDocuments = split.filter(document => document.partition === "test");
const queue = createNarrativeHumanGoldAnnotationQueue(testDocuments, {maxDocumentsPerLocale:2});
if (queue.sampling.representedLanguageVariantPairs !== 97) {
  throw new Error("La cola debe representar las 97 variantes presentes en el holdout DATA-77.");
}
const queuePath = join(outputDir, "comprension30-human-gold-annotation-queue.json");
await writeFile(queuePath, JSON.stringify(queue, null, 2) + "\n", {mode:0o600});
await chmod(queuePath, 0o600);
const reviewerPacketPaths = [];
for (const reviewerSlot of ["reviewer-1", "reviewer-2"]) {
  const packet = createNarrativeHumanGoldReviewerPacket(queue, reviewerSlot);
  const packetPath = join(outputDir, `comprension30-human-gold-${reviewerSlot}.json`);
  await writeFile(packetPath, JSON.stringify(packet, null, 2) + "\\n", {mode:0o600});
  await chmod(packetPath, 0o600);
  reviewerPacketPaths.push(packetPath);
}
console.log(JSON.stringify({
  queuePath,
  sourceRelease: queue.sourceRelease,
  availableTestDocuments: queue.sampling.availableTestDocuments,
  selectedDocuments: queue.sampling.selectedDocuments,
  representedLanguageVariantPairs: queue.sampling.representedLanguageVariantPairs,
  records: queue.records.length,
  reviewerAssignmentGroups: queue.reviewerAssignmentPlan.length,
  independentReviewerPackets: reviewerPacketPaths.length,
  reviewerPacketPaths,
  weakLabelsIncluded: queue.blinding.weakLabelsIncluded,
  modelPredictionsIncluded: queue.blinding.modelPredictionsIncluded,
  outputPermissions: "0600",
  evaluationUse: "human annotation only; never add these records to training"
}, null, 2));
