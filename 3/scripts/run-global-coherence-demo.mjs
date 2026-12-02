import { pathToFileURL } from "node:url";
import {
  LiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Mara guardó la llave en el cajón. Más tarde, Mara afirmó que nunca tuvo la llave.";
const snapshot = Object.freeze({
  projectId: "demo-project",
  documentId: "demo-document",
  revision: 1,
  language: "es",
  title: "Escena sintética de continuidad",
  text,
  sourceFormat: "txt"
});

function evidence(needle) {
  const start = text.indexOf(needle);
  if (start < 0) throw new Error("No se encontró el fragmento de evidencia: " + needle);
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end: start + needle.length,
    excerpt: text.slice(start, start + needle.length)
  });
}

export async function runGlobalCoherenceDemo() {
  const first = evidence("guardó la llave");
  const second = evidence("nunca tuvo la llave");
  const request = Object.freeze({
    requestId: "demo-global-coherence-001",
    projectId: snapshot.projectId,
    documentIds: [snapshot.documentId],
    operation: "narrative-global-coherence-audit",
    options: {
      globalCoherence: {
        contractVersion: "1.0.0",
        producerArea: "literary-host",
        producerId: "demo-explicit-annotations-v1",
        projectId: snapshot.projectId,
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        observations: [
          {
            observationId: "audit-a::observation-1",
            auditId: "audit-a",
            domain: "character",
            subjectIds: ["character-mara"],
            classification: "possession:held",
            severity: "major",
            status: "supported",
            timelineId: "main",
            chronologyOrder: 1,
            evidence: [first]
          },
          {
            observationId: "audit-b::observation-1",
            auditId: "audit-b",
            domain: "character",
            subjectIds: ["character-mara"],
            classification: "possession:never-held",
            severity: "major",
            status: "supported",
            timelineId: "main",
            chronologyOrder: 2,
            evidence: [second]
          }
        ],
        links: [
          {
            linkId: "link-explicit-contradiction-1",
            sourceObservationId: "audit-a::observation-1",
            targetObservationId: "audit-b::observation-1",
            relation: "contradicts",
            status: "supported",
            evidence: second
          }
        ]
      }
    },
    budgets: { maxTextUnits: 10_000, maxItems: 100, maxDurationMs: 5_000 }
  });

  const executor = new LiteraryOperationExecutor({ maxConcurrent: 1, maxQueued: 0 });
  return executor.execute(request, createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: async (projectId, documentIds) => {
      if (projectId !== snapshot.projectId || documentIds.length !== 1 ||
          documentIds[0] !== snapshot.documentId) return [];
      return [snapshot];
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await runGlobalCoherenceDemo();
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (result.status !== "completed") process.exitCode = 1;
}
