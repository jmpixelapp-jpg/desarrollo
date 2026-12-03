import type { DocumentSnapshot } from "./contracts.js";
import {
  analyzeNarrativeEntityRecurrence,
  type NarrativeContextReport,
  type NarrativeEntityReferenceInput
} from "./narrative-context.js";

export const NARRATIVE_ENTITY_MENTIONS_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_UPSTREAM_ENTITY_FINDINGS = 10_000;

export interface NarrativeEntityMentionsAdapterInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  /** Salida serializada de discoverEntityMentions de Carpeta 2. */
  readonly discovery: unknown;
  readonly minOccurrences?: number;
}

export interface NarrativeEntityMentionsAdapterResult {
  readonly status: "complete" | "partial";
  readonly adapterVersion: typeof NARRATIVE_ENTITY_MENTIONS_ADAPTER_VERSION;
  readonly source: {
    readonly extractor: "narrative-intelligence/entity-mentions";
    readonly extractorVersion: string;
    readonly processedFindings: number;
    readonly upstreamStatus: "complete" | "partial";
    readonly warnings: readonly string[];
    readonly omissions: readonly string[];
  };
  readonly recurrence: NarrativeContextReport;
  /** Menciones explícitas validadas y supported, incluso si aparecen una sola vez. */
  readonly supportedMentions: readonly NarrativeEntityReferenceInput[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

type PlainRecord = Record<string, unknown>;

function isPlainRecord(value: unknown): value is PlainRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function requireIdentifier(value: unknown, label: string, max = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(label + " debe ser un identificador no vacío y acotado.");
  }
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff &&
    after >= 0xdc00 && after <= 0xdfff;
}

function requireStringList(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.length > MAX_UPSTREAM_ENTITY_FINDINGS) {
    throw new TypeError(label + " debe ser una lista acotada.");
  }
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    requireIdentifier(item, label + "[]");
    if (seen.has(item)) throw new TypeError(label + " contiene identificadores duplicados.");
    seen.add(item);
    result.push(item);
  }
  return result;
}

function requireMessageList(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.length > 1_000) {
    throw new TypeError(label + " debe ser una lista de mensajes acotada.");
  }
  return value.map((item, index) => {
    if (typeof item !== "string" || !item.trim() || item.length > 2_000) {
      throw new TypeError(label + "[" + index + "] debe ser un mensaje no vacío de hasta 2.000 unidades.");
    }
    return item;
  });
}

function adaptFinding(
  finding: unknown,
  index: number,
  snapshot: DocumentSnapshot
): NarrativeEntityReferenceInput {
  if (!isPlainRecord(finding) || finding.kind !== "entity-mention") {
    throw new TypeError("findings[" + index + "] no es un hallazgo entity-mention válido.");
  }
  requireIdentifier(finding.id, "finding.id", 1_500_000);
  if (finding.status !== "supported" && finding.status !== "ambiguous") {
    throw new TypeError("findings[" + index + "] tiene un estado no admitido para menciones.");
  }
  if (!isPlainRecord(finding.value) || finding.value.projectId !== snapshot.projectId) {
    throw new TypeError("findings[" + index + "] pertenece a otro proyecto o carece de value válido.");
  }
  const candidatesRaw = finding.value.candidates;
  if (!Array.isArray(candidatesRaw) || candidatesRaw.length < 1 ||
      candidatesRaw.length > 5_000) {
    throw new TypeError("findings[" + index + "].value.candidates no es una lista válida.");
  }
  const candidates: { entityId: string; entityKind: string }[] = [];
  const seenCandidates = new Set<string>();
  for (const candidate of candidatesRaw) {
    if (!isPlainRecord(candidate)) throw new TypeError("Un candidato de entidad está mal formado.");
    requireIdentifier(candidate.entityId, "candidate.entityId");
    requireIdentifier(candidate.entityKind, "candidate.entityKind", 128);
    if (seenCandidates.has(candidate.entityId)) throw new TypeError("Un hallazgo repite el mismo candidato de entidad.");
    seenCandidates.add(candidate.entityId);
    candidates.push({ entityId: candidate.entityId, entityKind: candidate.entityKind });
  }
  const entityIds = requireStringList(finding.value.entityIds, "value.entityIds");
  const expectedIds = candidates.map(candidate => candidate.entityId).sort();
  if (entityIds.length !== expectedIds.length ||
      entityIds.some((id, position) => id !== expectedIds[position])) {
    throw new TypeError("entityIds no coincide con los candidatos de la mención.");
  }
  if ((finding.status === "supported" && candidates.length !== 1) ||
      (finding.status === "ambiguous" && candidates.length < 2)) {
    throw new TypeError("El estado del hallazgo no coincide con la cantidad de candidatos.");
  }
  if (!Array.isArray(finding.evidence) || finding.evidence.length !== 1 ||
      !isPlainRecord(finding.evidence[0])) {
    throw new TypeError("Cada mención debe aportar exactamente una evidencia textual.");
  }
  const evidence = finding.evidence[0];
  if (evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      (evidence.start as number) < 0 ||
      (evidence.end as number) <= (evidence.start as number) ||
      (evidence.end as number) > snapshot.text.length ||
      splitsSurrogatePair(snapshot.text, evidence.start as number) ||
      splitsSurrogatePair(snapshot.text, evidence.end as number) ||
      typeof evidence.excerpt !== "string" ||
      snapshot.text.slice(evidence.start as number, evidence.end as number) !== evidence.excerpt) {
    throw new RangeError("La evidencia de findings[" + index + "] no coincide con el snapshot exacto.");
  }
  if (finding.value.surface !== evidence.excerpt) {
    throw new RangeError("La superficie textual de la mención no coincide con su evidencia literal.");
  }
  const candidate = candidates[0]!;
  return Object.freeze({
    entityId: finding.status === "supported" ? candidate.entityId : "ambiguous:" + String(finding.id ?? index),
    entityKind: finding.status === "supported" ? candidate.entityKind : "ambiguous",
    status: finding.status,
    evidence: Object.freeze({
      projectId: snapshot.projectId,
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      start: evidence.start as number,
      end: evidence.end as number,
      excerpt: evidence.excerpt
    })
  });
}

/**
 * Adapta menciones ya extraídas por Carpeta 2 al análisis de recurrencia de Carpeta 3.
 * No vuelve a descubrir entidades ni resuelve homónimos: los hallazgos ambiguos se excluyen.
 */
export function adaptNarrativeEntityMentions(
  input: NarrativeEntityMentionsAdapterInput
): NarrativeEntityMentionsAdapterResult {
  if (!isPlainRecord(input)) throw new TypeError("input debe ser un objeto plano.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!isPlainRecord(snapshot)) throw new TypeError("snapshot debe ser un objeto plano.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || (snapshot.revision as number) < 0 ||
      typeof snapshot.text !== "string") {
    throw new TypeError("snapshot no contiene identidad, revisión y texto válidos.");
  }
  if (!isPlainRecord(input.discovery)) throw new TypeError("discovery debe ser un resultado de Carpeta 2.");
  const discovery = input.discovery;
  if (discovery.status !== "complete" && discovery.status !== "partial") {
    throw new TypeError("discovery.status debe ser complete o partial.");
  }
  if (!Array.isArray(discovery.findings) ||
      discovery.findings.length > MAX_UPSTREAM_ENTITY_FINDINGS) {
    throw new RangeError("discovery.findings supera el límite permitido.");
  }
  if (typeof discovery.processedMentions !== "number" ||
      !Number.isSafeInteger(discovery.processedMentions) ||
      discovery.processedMentions !== discovery.findings.length) {
    throw new TypeError("processedMentions debe coincidir con la cantidad de hallazgos recibidos.");
  }
  const extractorVersions = new Set<string>();
  const mentions = discovery.findings.map((finding: unknown, index: number) => {
    if (!isPlainRecord(finding) || !isPlainRecord(finding.extractor) ||
        finding.extractor.name !== "narrative-intelligence/entity-mentions") {
      throw new TypeError("La procedencia del hallazgo " + index + " no corresponde al extractor de menciones.");
    }
    requireIdentifier(finding.extractor.version, "extractor.version", 64);
    extractorVersions.add(finding.extractor.version);
    return adaptFinding(finding, index, snapshot as unknown as DocumentSnapshot);
  });
  if (extractorVersions.size > 1) throw new TypeError("Una misma respuesta no puede mezclar versiones de extractor.");
  const warnings = requireMessageList(discovery.warnings, "discovery.warnings");
  const omissions = requireMessageList(discovery.omissions, "discovery.omissions");
  const recurrence = analyzeNarrativeEntityRecurrence({
    requestId: input.requestId,
    snapshot: snapshot as unknown as DocumentSnapshot,
    entityMentions: mentions,
    ...(input.minOccurrences !== undefined ? { minOccurrences: input.minOccurrences } : {})
  });
  const status = discovery.status === "partial" ? "partial" : "complete";
  return Object.freeze({
    status,
    adapterVersion: NARRATIVE_ENTITY_MENTIONS_ADAPTER_VERSION,
    source: Object.freeze({
      extractor: "narrative-intelligence/entity-mentions" as const,
      extractorVersion: extractorVersions.values().next().value ?? "unknown",
      processedFindings: mentions.length,
      upstreamStatus: discovery.status,
      warnings: Object.freeze(warnings),
      omissions: Object.freeze(omissions)
    }),
    recurrence,
    supportedMentions: Object.freeze(mentions.filter(mention => mention.status === "supported")),
    warnings: Object.freeze([...warnings, ...recurrence.limitations]),
    omissions: Object.freeze([...omissions])
  });
}
