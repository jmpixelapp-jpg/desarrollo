import { chmod, lstat, readFile, writeFile } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralSequenceEngine } from "../dist/narrative-neural-sequence-engine.js";
import { evaluateNarrativeNeuralAgainstIndependentHumanGold } from "../dist/narrative-neural-human-gold-evaluation.js";
import {
  preparePrivateNarrativeArtifactDirectory,
  resolvePrivateNarrativeCorpusFile
} from "./narrative-neural-private-storage.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const artifactDirectory = await preparePrivateNarrativeArtifactDirectory(
  process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR, root
);
const queueFilename = process.env.COMPRENSION30_NARRATIVE_GOLD_QUEUE_JSON ??
  join(artifactDirectory, "comprension30-human-gold-annotation-queue.json");
const queuePath = await resolvePrivateNarrativeCorpusFile(queueFilename, root);

async function readPrivateArtifact(filename) {
  const path = join(artifactDirectory, filename);
  const metadata = await lstat(path);
  if (metadata.isSymbolicLink() || !metadata.isFile() ||
      (process.platform !== "win32" && (metadata.mode & 0o077) !== 0)) {
    throw new TypeError("El modelo neuronal debe ser un archivo regular con permisos privados 0600.");
  }
  return JSON.parse(await readFile(path, "utf8"));
}

const [modelArtifact, queue] = await Promise.all([
  readPrivateArtifact("comprension30-neural-model.json"),
  readFile(queuePath, "utf8").then(JSON.parse)
]);
if (queue?.purpose !== "independent-human-gold-evaluation" ||
    queue?.sourcePartition !== "test" ||
    queue?.blinding?.weakLabelsIncluded !== false ||
    queue?.blinding?.modelPredictionsIncluded !== false ||
    !Array.isArray(queue.records) || queue.records.length === 0 ||
    !Array.isArray(queue.manifests) || queue.manifests.length === 0) {
  throw new TypeError("La cola no es un paquete gold humano ciego y verificable.");
}
for (const record of queue.records) {
  if (!record || !record.example || Object.hasOwn(record.example, "label") ||
      !Array.isArray(record.annotations) || record.annotations.length !== 2) {
    throw new TypeError("Cada registro debe conservar las dos anotaciones independientes y no incluir etiquetas débiles.");
  }
}
const engine = NarrativeNeuralSequenceEngine.fromArtifact(modelArtifact);
const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(
  engine, queue.records, queue.manifests
);
const reportPath = join(artifactDirectory, "comprension30-neural-narrative-human-gold-report.json");
await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", {mode:0o600});
await chmod(reportPath, 0o600);
console.log(JSON.stringify({
  reportPath,
  goldEvaluation: report.goldEvaluation,
  productionEligible: report.productionEligible,
  submittedRecords: report.submittedRecords,
  acceptedRecords: report.acceptedRecords,
  unresolvedDisagreements: report.unresolvedDisagreements,
  adjudicatedDisagreements: report.adjudicatedDisagreements,
  narrativeCoverage: report.narrativeCoverage,
  localeCoverage: {
    targetLanguageVariantCount: report.localeCoverage.targetLanguageVariantCount,
    representedLanguageVariantCount: report.localeCoverage.representedLanguageVariantCount,
    missingLanguageVariantPairs: report.localeCoverage.missingLanguageVariantPairs
  },
  agreementByTask: report.agreementByTask,
  engineMetrics: report.engineMetrics,
  limitations: report.limitations
}, null, 2));
