/**
 * Creates a blinded, test-only annotation queue for independent narrative gold.
 * Weak labels and model predictions are deliberately absent from every record.
 */
export const NARRATIVE_GOLD_TASKS = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);

const TASK_GUIDE = Object.freeze({
  character: "¿El texto aporta evidencia explícita sobre un personaje, hablante o participante identificable? No inferir identidades sin evidencia textual.",
  memory: "¿El texto expresa recordar, olvidar, reconocer un recuerdo o recuperar información de una experiencia anterior?",
  event: "¿El texto presenta una acción, suceso o cambio de estado concreto, no solo una descripción estática?",
  dialogue: "¿Hay intercambio verbal, habla citada o un turno de comunicación explícito?",
  reference: "¿Hay una expresión referencial cuyo antecedente o referente se recupera del contexto textual?",
  temporal: "¿El texto expresa tiempo, orden temporal, duración, fecha o relación de anterioridad/posterioridad?",
  causal: "¿El texto expresa una relación de causa, motivo, consecuencia o resultado?",
  coherence: "¿El texto contiene una relación discursiva explícita que conecta proposiciones (contraste, secuencia, adición, concesión, etc.)?"
});
const VALID_PARTITIONS = new Set(["development", "validation", "test"]);

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function canonical(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateDocument(document) {
  if (!document || !canonical(document.documentId) || !canonical(document.sourceId) ||
      !canonical(document.baseLanguage) || !canonical(document.variantTag) ||
      !VALID_PARTITIONS.has(document.partition) || typeof document.text !== "string" ||
      !document.text.trim() || document.authorshipClass !== "assistant-generated-original-project-writing" ||
      document.origin !== "project-created" || document.humanAuthored !== false ||
      document.thirdPartyContentUsed !== false || document.goldStatus !== "not-gold") {
    throw new TypeError("La cola gold solo admite documentos originales íntegros de DATA-77.");
  }
}

/**
 * Sample complete test documents uniformly within each exact language/variant.
 * Sampling does not inspect weak labels, signal detectors, or model predictions.
 */
export function createNarrativeHumanGoldAnnotationQueue(documents, options = {}) {
  if (!Array.isArray(documents) || documents.length === 0 || documents.length > 100000) {
    throw new RangeError("Se requiere una partición test DATA-77 no vacía y acotada.");
  }
  const maxDocumentsPerLocale = options.maxDocumentsPerLocale ?? 2;
  if (!Number.isSafeInteger(maxDocumentsPerLocale) || maxDocumentsPerLocale < 1 || maxDocumentsPerLocale > 20) {
    throw new RangeError("El máximo de documentos por variante debe estar entre 1 y 20.");
  }
  const ids = new Set();
  const groups = new Map();
  for (const document of documents) {
    validateDocument(document);
    if (document.partition !== "test") {
      throw new TypeError("La cola de evaluación humana solo puede contener documentos test; train/calibration quedan excluidos.");
    }
    if (ids.has(document.documentId) || ids.has(document.sourceId)) {
      throw new TypeError("La cola requiere IDs de documento y fuente únicos.");
    }
    ids.add(document.documentId);
    ids.add(document.sourceId);
    const key = document.baseLanguage + "/" + document.variantTag;
    const group = groups.get(key) ?? [];
    group.push(document);
    groups.set(key, group);
  }

  const selected = [];
  for (const [locale, group] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const ranked = [...group].sort((a, b) => {
      const left = stableHash(locale + ":" + a.sourceId);
      const right = stableHash(locale + ":" + b.sourceId);
      return left - right || a.sourceId.localeCompare(b.sourceId);
    });
    selected.push(...ranked.slice(0, maxDocumentsPerLocale));
  }

  const records = [];
  const manifests = [];
  const assignmentPlan = [];
  for (const document of selected) {
    const documentId = document.documentId;
    const spanId = documentId + ":full-document";
    manifests.push(Object.freeze({
      documentId,
      language: document.baseLanguage,
      variant: document.variantTag,
      sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      workId: documentId,
      release: "DATA-77-1940",
      sourceText: document.text,
      spans: Object.freeze([Object.freeze({
        spanId, start: 0, end: document.text.length,
        requiredTasks: NARRATIVE_GOLD_TASKS
      })])
    }));
    for (const task of NARRATIVE_GOLD_TASKS) {
      const reviewerAssignmentKey = JSON.stringify([document.baseLanguage, document.variantTag, task]);
      if (!assignmentPlan.some(item => item.key === reviewerAssignmentKey)) {
        assignmentPlan.push(Object.freeze({
          key: reviewerAssignmentKey,
          language: document.baseLanguage,
          variant: document.variantTag,
          task,
          reviewerSlots: Object.freeze(["reviewer-1", "reviewer-2"]),
          independentSubmissionsRequired: true
        }));
      }
      records.push(Object.freeze({
        documentId,
        reviewerAssignmentKey,
        requiredReviewerSlots: Object.freeze(["reviewer-1", "reviewer-2"]),
        example: Object.freeze({
          id: documentId + ":" + task + ":human-gold",
          task,
          text: document.text,
          language: document.baseLanguage,
          variant: document.variantTag,
          continuity: Object.freeze({
            continuityId: documentId,
            sequenceIndex: 0,
            sequenceOffset: 0,
            sequenceSpanId: spanId
          }),
          provenance: Object.freeze({
            origin: "project-original",
            sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
            workId: documentId,
            release: "DATA-77-1940",
            licenseId: "project-created-internal",
            rightsVerified: true,
            purpose: "evaluation",
            split: "test"
          })
        }),
        annotations: Object.freeze([])
      }));
    }
  }

  const localePairs = [...groups.keys()].sort();
  const countsByLocale = Object.fromEntries(localePairs.map(locale => [
    locale, selected.filter(document => document.baseLanguage + "/" + document.variantTag === locale).length
  ]));
  return Object.freeze({
    schemaVersion: "1.0.0",
    purpose: "independent-human-gold-evaluation",
    sourceRelease: "DATA-77-1940",
    sourcePartition: "test",
    sampling: Object.freeze({
      method: "deterministic-uniform-hash-within-exact-language-variant",
      maxDocumentsPerLocale,
      labelsUsedForSampling: false,
      predictionsUsedForSampling: false,
      selectedDocuments: selected.length,
      availableTestDocuments: documents.length,
      representedLanguageVariantPairs: localePairs.length,
      documentsByLanguageVariant: Object.freeze(countsByLocale)
    }),
    reviewerAssignmentPlan: Object.freeze(assignmentPlan),
    blinding: Object.freeze({
      weakLabelsIncluded: false,
      modelPredictionsIncluded: false,
      annotatorsMustNotSeeWeakLabelsOrPredictions: true
    }),
    annotationGuide: Object.freeze({
      labels: Object.freeze({
        "signal-present": "La evidencia textual satisface la definición de la tarea.",
        "signal-absent": "El texto no contiene evidencia suficiente para la tarea."
      }),
      tasks: TASK_GUIDE,
      requirements: Object.freeze([
        "Dos personas distintas y competentes en el idioma/variante exacto anotan cada registro de forma independiente.",
        "Mantener el mismo par de revisores dentro de cada tarea y pareja exacta idioma/variante para que el acuerdo sea interpretable.",
        "Cada anotación cita un fragmento literal del texto y sus offsets UTF-16 [start,end).",
        "Si los dos labels discrepan, una tercera persona adjudica y documenta rationale y evidencia.",
        "No inferir hechos ausentes del texto ni usar conocimiento externo.",
        "No mostrar a los anotadores etiquetas débiles, predicciones ni métricas del modelo."
      ])
    }),
    manifests: Object.freeze(manifests),
    records: Object.freeze(records)
  });
}
/**
 * Create one reviewer-isolated packet. The two packets contain identical
 * source examples but never share annotation payloads or reviewer identity.
 */
export function createNarrativeHumanGoldReviewerPacket(queue, reviewerSlot) {
  if (!queue || queue.purpose !== "independent-human-gold-evaluation" ||
      !Array.isArray(queue.records) || !Array.isArray(queue.manifests) ||
      !["reviewer-1", "reviewer-2"].includes(reviewerSlot)) {
    throw new TypeError("Se requiere una cola gold válida y un slot de revisor autorizado.");
  }
  const records = queue.records.map(record => Object.freeze({
    ...record,
    reviewerSlot,
    annotations: Object.freeze([])
  }));
  return Object.freeze({
    schemaVersion: "1.0.0",
    purpose: "independent-human-gold-annotation",
    sourceRelease: queue.sourceRelease,
    sourcePartition: queue.sourcePartition,
    reviewerSlot,
    independentSubmissionRequired: true,
    reviewerAssignmentPlan: queue.reviewerAssignmentPlan,
    blinding: Object.freeze({
      weakLabelsIncluded: false,
      modelPredictionsIncluded: false,
      otherReviewerAnnotationsIncluded: false
    }),
    manifests: queue.manifests,
    records: Object.freeze(records)
  });
}
