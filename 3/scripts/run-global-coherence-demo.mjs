import { pathToFileURL } from "node:url";
import {
  LiteraryOperationExecutor,
  createEditorialFinding,
  adaptEditorialFindingsForGlobalCoherence,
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

function reviewedEditorialFinding(id, excerpt, explanation) {
  return createEditorialFinding(snapshot, {
    id,
    status: "supported",
    domain: "continuity",
    category: "character-continuity",
    severity: "major",
    scope: "scene",
    reviewState: "unreviewed",
    impact: "La posesión del objeto afecta la continuidad del personaje.",
    evidence: [evidence(excerpt)],
    explanation,
    limitations: [
      "La anotación de continuidad es explícita y sintética.",
      "Una contradicción puede ser una revelación intencional y requiere interpretación humana."
    ],
    extractor: { name: "demo-editorial-annotation", version: "1.0.0" }
  });
}

export async function runGlobalCoherenceDemo() {
  // El auditor global recibe hallazgos editoriales tipados mediante el adaptador
  // público, no observaciones narrativas fabricadas directamente por el script.
  const editorialSources = [
    {
      auditId: "character-possession-audit",
      finding: reviewedEditorialFinding(
        "mara-held-key",
        "guardó la llave",
        "La escena anota que Mara guardó la llave."
      ),
      subjectIds: ["character-mara"],
      timelineId: "main",
      chronologyOrder: 1
    },
    {
      auditId: "character-denial-audit",
      finding: reviewedEditorialFinding(
        "mara-denied-possession",
        "nunca tuvo la llave",
        "La escena posterior anota que Mara afirma que nunca tuvo la llave."
      ),
      subjectIds: ["character-mara"],
      timelineId: "main",
      chronologyOrder: 2
    }
  ];
  const ingestion = adaptEditorialFindingsForGlobalCoherence(snapshot, editorialSources);
  if (ingestion.observations.length !== 2 || ingestion.skippedFindings.length !== 0) {
    throw new Error("La adaptación de hallazgos editoriales no produjo las dos observaciones esperadas.");
  }

  const request = Object.freeze({
    requestId: "demo-global-coherence-002",
    projectId: snapshot.projectId,
    documentIds: [snapshot.documentId],
    operation: "narrative-global-coherence-audit",
    options: {
      globalCoherence: {
        contractVersion: "1.0.0",
        producerArea: "literary-host",
        producerId: "demo-editorial-findings-adapter-v1",
        projectId: snapshot.projectId,
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        observations: ingestion.observations,
        links: [
          {
            linkId: "link-explicit-contradiction-1",
            sourceObservationId: ingestion.observations[0].observationId,
            targetObservationId: ingestion.observations[1].observationId,
            relation: "contradicts",
            status: "supported",
            evidence: evidence("nunca tuvo la llave")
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
