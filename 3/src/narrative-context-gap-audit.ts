import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_CONTEXT_GAP_AUDIT_VERSION = "0.1.0" as const;
export const MAX_CONTEXT_DEPENDENCIES = 10_000;
export const MAX_CONTEXT_TEXT_UNITS = 2_000_000;

export type ContextDependencyState =
  | "available-before"
  | "introduced-later"
  | "missing"
  | "intentionally-withheld"
  | "unknown";
export type ContextRequirementKind =
  | "identity" | "background" | "motivation" | "cause"
  | "time" | "place" | "object" | "other";

export interface NarrativeContextDependencyInput {
  readonly dependencyId: string;
  readonly sceneId: string;
  /** Identidad estable de la información que se necesita; no se infiere aquí. */
  readonly requiredInformationId: string;
  readonly requirementKind: ContextRequirementKind;
  readonly state: ContextDependencyState;
  readonly status: "supported" | "ambiguous";
  /** Fragmento donde la comprensión requiere el dato. */
  readonly dependentEvidence: TextEvidence;
  /** Evidencia de la presentación del dato, si existe. */
  readonly prerequisiteEvidence?: TextEvidence;
}

export interface NarrativeContextGapAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly dependencies: readonly NarrativeContextDependencyInput[];
}

export interface NarrativeContextGapSignal {
  readonly reason:
    | "required-context-marked-missing"
    | "context-introduced-after-dependent-passage"
    | "context-intentionally-withheld";
  readonly dependencyId: string;
  readonly sceneId: string;
  readonly requiredInformationId: string;
  readonly requirementKind: ContextRequirementKind;
  readonly dependentEvidence: TextEvidence;
  readonly prerequisiteEvidence?: TextEvidence;
}

export interface NarrativeContextGapAuditReport {
  readonly indexedDependencies: number;
  readonly excludedAmbiguousDependencies: number;
  readonly missingContextCount: number;
  readonly lateContextCount: number;
  readonly intentionallyWithheldCount: number;
  readonly unknownContextCount: number;
  readonly signals: readonly NarrativeContextGapSignal[];
  readonly limitations: readonly string[];
}

const STATES: readonly ContextDependencyState[] = [
  "available-before", "introduced-later", "missing", "intentionally-withheld", "unknown"
];
const REQUIREMENTS: readonly ContextRequirementKind[] = [
  "identity", "background", "motivation", "cause", "time", "place", "object", "other"
];

function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(
  evidence: TextEvidence,
  snapshot: DocumentSnapshot,
  label: string
): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      typeof evidence.excerpt !== "string" ||
      snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
    throw new RangeError(label + " no coincide exactamente con el snapshot.");
  }
}
function copyEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}

/**
 * Audita dependencias de contexto previamente anotadas por una fuente narrativa.
 * No infiere qué necesita saber el lector ni decide si un misterio debe explicarse.
 */
export function auditNarrativeContextGaps(
  input: NarrativeContextGapAuditInput
): NarrativeContextGapAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CONTEXT_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.dependencies) || input.dependencies.length > MAX_CONTEXT_DEPENDENCIES) {
    throw new RangeError("dependencies debe contener hasta 10.000 dependencias.");
  }

  const ids = new Set<string>();
  const ranges = new Set<string>();
  const signals: NarrativeContextGapSignal[] = [];
  let indexedDependencies = 0;
  let excludedAmbiguousDependencies = 0;
  let missingContextCount = 0;
  let lateContextCount = 0;
  let intentionallyWithheldCount = 0;
  let unknownContextCount = 0;

  for (let index = 0; index < input.dependencies.length; index += 1) {
    const dependency = input.dependencies[index];
    if (!dependency || typeof dependency !== "object") {
      throw new TypeError("dependencies[" + index + "] debe ser un objeto.");
    }
    requireId(dependency.dependencyId, "dependencyId");
    requireId(dependency.sceneId, "sceneId");
    requireId(dependency.requiredInformationId, "requiredInformationId");
    if (!REQUIREMENTS.includes(dependency.requirementKind)) {
      throw new TypeError("requirementKind no admitido.");
    }
    if (!STATES.includes(dependency.state)) throw new TypeError("state no admitido.");
    if (dependency.status !== "supported" && dependency.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    validateEvidence(dependency.dependentEvidence, snapshot, "dependentEvidence");
    if (dependency.prerequisiteEvidence !== undefined) {
      validateEvidence(dependency.prerequisiteEvidence, snapshot, "prerequisiteEvidence");
    }
    if (dependency.state === "available-before" || dependency.state === "introduced-later") {
      if (!dependency.prerequisiteEvidence) {
        throw new TypeError("Este estado requiere prerequisiteEvidence.");
      }
      if (dependency.state === "available-before" &&
          dependency.prerequisiteEvidence.end > dependency.dependentEvidence.start) {
        throw new RangeError("available-before requiere evidencia previa al pasaje dependiente.");
      }
      if (dependency.state === "introduced-later" &&
          dependency.prerequisiteEvidence.start <= dependency.dependentEvidence.start) {
        throw new RangeError("introduced-later requiere evidencia posterior al pasaje dependiente.");
      }
    } else if (dependency.state === "missing" && dependency.prerequisiteEvidence !== undefined) {
      throw new TypeError("missing no debe incluir prerequisiteEvidence.");
    }
    if (dependency.status === "ambiguous") {
      excludedAmbiguousDependencies += 1;
      continue;
    }
    if (ids.has(dependency.dependencyId)) throw new RangeError("dependencyId duplicado.");
    ids.add(dependency.dependencyId);
    const rangeKey = JSON.stringify([
      dependency.sceneId,
      dependency.requiredInformationId,
      dependency.dependentEvidence.start,
      dependency.dependentEvidence.end
    ]);
    if (ranges.has(rangeKey)) throw new RangeError("Dependencia y evidencia dependiente duplicadas.");
    ranges.add(rangeKey);
    indexedDependencies += 1;

    let reason: NarrativeContextGapSignal["reason"] | undefined;
    if (dependency.state === "missing") {
      missingContextCount += 1;
      reason = "required-context-marked-missing";
    } else if (dependency.state === "introduced-later") {
      lateContextCount += 1;
      reason = "context-introduced-after-dependent-passage";
    } else if (dependency.state === "intentionally-withheld") {
      intentionallyWithheldCount += 1;
      reason = "context-intentionally-withheld";
    } else if (dependency.state === "unknown") {
      unknownContextCount += 1;
    }
    if (reason) {
      signals.push(Object.freeze({
        reason,
        dependencyId: dependency.dependencyId,
        sceneId: dependency.sceneId,
        requiredInformationId: dependency.requiredInformationId,
        requirementKind: dependency.requirementKind,
        dependentEvidence: copyEvidence(dependency.dependentEvidence),
        ...(dependency.prerequisiteEvidence
          ? { prerequisiteEvidence: copyEvidence(dependency.prerequisiteEvidence) } : {})
      }));
    }
  }

  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.sceneId.localeCompare(b.sceneId) || a.dependencyId.localeCompare(b.dependencyId));
  return Object.freeze({
    indexedDependencies,
    excludedAmbiguousDependencies,
    missingContextCount,
    lateContextCount,
    intentionallyWithheldCount,
    unknownContextCount,
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La fuente debe identificar explícitamente qué información requiere cada pasaje y clasificar su disponibilidad; el módulo no deduce necesidades de comprensión.",
      "missing solo significa que la fuente marcó el dato como ausente en el alcance que evaluó; no prueba que falte en el libro completo.",
      "introduced-later describe el orden de aparición textual, no demuestra confusión del lector ni un error: puede ser una revelación deliberada o un flashback.",
      "intentionally-withheld se informa por separado y no se clasifica como defecto; puede corresponder a misterio, suspense o sorpresa.",
      "unknown no se convierte en ausencia. La falta de anotación o de evidencia no demuestra una laguna.",
      "La evidencia y los offsets corresponden a una única revisión del documento. Para proyectos o documentos completos se requiere que la fuente haya evaluado ese alcance.",
      "El módulo no infiere causalidad, identidad, motivación, conocimiento del lector ni calidad narrativa y no modifica el manuscrito."
    ])
  });
}
