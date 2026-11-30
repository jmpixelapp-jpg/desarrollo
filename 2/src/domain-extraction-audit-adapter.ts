import type { DocumentSnapshot } from "./contracts.js";
import type {
  NarrativeExecutionArtifactInput,
  NarrativeExecutionHandler,
  NarrativeExecutionHandlerContext
} from "./execution-runner.js";
import { validateDocumentSnapshot } from "./evidence.js";

export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ADAPTER_VERSION = "0.2.0" as const;
export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT = "narrative-domain-extraction-audit-evidence.v1.0.0" as const;
export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_EVIDENCE_ARTIFACT_ID = "narrative.domain-extraction-audit-evidence" as const;
export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_HOST_DEPENDENCY = "narrative-domain-extraction-audit.host-function" as const;
export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ARTIFACT_ID = "narrative.domain-extraction-audit" as const;
export const NARRATIVE_DOMAIN_AUDIT_DOMAINS = Object.freeze([
  "actions", "events", "character-knowledge", "information-reception",
  "information-concealment", "character-state", "relationships", "locations", "objects"
] as const);
export type NarrativeDomainAuditDomain = typeof NARRATIVE_DOMAIN_AUDIT_DOMAINS[number];

export const MAX_NARRATIVE_DOMAIN_AUDIT_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_EVIDENCE_PER_DOMAIN = 50_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_GAPS_PER_DOMAIN = 1_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_DOCUMENTS = 500;
export const MAX_NARRATIVE_DOMAIN_AUDIT_BATCH_TEXT_UNITS = 20_000_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_TOTAL_EVIDENCE = 450_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_TOTAL_GAPS = 50_000;
export const DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_DOCUMENTS = 100;
export const MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_DOCUMENTS = MAX_NARRATIVE_DOMAIN_AUDIT_DOCUMENTS;
export const DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_TEXT_UNITS = 5_000_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_TEXT_UNITS = MAX_NARRATIVE_DOMAIN_AUDIT_BATCH_TEXT_UNITS;
export const DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_EVIDENCE_ITEMS = 50_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_EVIDENCE_ITEMS = MAX_NARRATIVE_DOMAIN_AUDIT_TOTAL_EVIDENCE;
export const DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_GAPS = 10_000;
export const MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_GAPS = MAX_NARRATIVE_DOMAIN_AUDIT_TOTAL_GAPS;
const MAX_TOTAL_SENTENCES = 10_000_000;

export interface NarrativeDomainAuditEvidence {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly status?: "stale";
}
export interface NarrativeDomainAuditEvidenceSource { readonly evidence: NarrativeDomainAuditEvidence; }
export type NarrativeDomainAuditEvidenceByDomain =
  Readonly<Partial<Record<NarrativeDomainAuditDomain, readonly NarrativeDomainAuditEvidenceSource[]>>>;
export interface NarrativeDomainExtractionAuditInput {
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly baseOffset?: number;
  readonly evidenceByDomain: NarrativeDomainAuditEvidenceByDomain;
}
export interface NarrativeDomainAuditGap {
  readonly id: string;
  readonly domain: NarrativeDomainAuditDomain;
  readonly evidence: Omit<NarrativeDomainAuditEvidence, "status">;
  readonly reason: "no-evidence-overlap";
  readonly reviewStatus: "unreviewed";
}
export interface NarrativeDomainAuditCoverage {
  readonly domain: NarrativeDomainAuditDomain;
  readonly sentenceCount: number;
  readonly coveredSentences: number;
  readonly uncoveredSentences: number;
  readonly coverageRatio: number;
  readonly gaps: readonly NarrativeDomainAuditGap[];
  readonly omittedGaps: number;
  readonly truncated: boolean;
}
export interface NarrativeDomainExtractionAuditResult {
  readonly documentId: string;
  readonly revision: number;
  readonly sourceLength: number;
  readonly domains: readonly NarrativeDomainAuditCoverage[];
  readonly interpretation: "evidence-coverage-not-semantic-completeness";
}
export interface NarrativeDomainExtractionAuditDocumentPayload {
  readonly documentId: string;
  readonly revision: number;
  readonly status: "complete" | "partial";
  readonly result: NarrativeDomainExtractionAuditResult;
}
export interface NarrativeDomainExtractionAuditPayload {
  readonly producer: "narrative-domain-extraction-audit";
  readonly contractVersion: typeof NARRATIVE_DOMAIN_EXTRACTION_AUDIT_CONTRACT_VERSION;
  readonly documents: readonly NarrativeDomainExtractionAuditDocumentPayload[];
}
export interface NarrativeDomainAuditInvocationDocument {
  readonly snapshot: DocumentSnapshot;
  readonly auditInput: NarrativeDomainExtractionAuditInput;
  readonly audit: (input: NarrativeDomainExtractionAuditInput) => NarrativeDomainExtractionAuditResult;
}
export interface NarrativeDomainAuditInvocationInput {
  readonly documents: readonly NarrativeDomainAuditInvocationDocument[];
}
export interface NarrativeDomainExtractionAuditEvidenceDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly evidenceByDomain: NarrativeDomainAuditEvidenceByDomain;
}
export interface NarrativeDomainExtractionAuditEvidencePayload {
  readonly contractVersion: typeof NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT_VERSION;
  readonly documents: readonly NarrativeDomainExtractionAuditEvidenceDocument[];
}

type UnknownRecord = Record<string, unknown>;
function isPlainRecord(value: unknown): value is UnknownRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function readRecord(value: unknown, label: string): UnknownRecord {
  if (!isPlainRecord(value)) throw new TypeError(label + " debe ser un objeto plano.");
  const result: UnknownRecord = Object.create(null) as UnknownRecord;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new TypeError(label + " no admite Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    result[key] = descriptor.value as unknown;
  }
  return result;
}
function assertKeys(record: Readonly<UnknownRecord>, required: readonly string[], optional: readonly string[], label: string): void {
  const allowed = new Set([...required, ...optional]);
  const missing = required.filter(key => !Object.prototype.hasOwnProperty.call(record, key));
  const extra = Object.keys(record).filter(key => !allowed.has(key));
  if (missing.length || extra.length) throw new TypeError(label + " tiene campos ausentes (" + missing.join(", ") + ") o no admitidos (" + extra.join(", ") + ").");
}
function readArray(value: unknown, label: string, maximum: number): readonly unknown[] {
  if (!Array.isArray(value) || value.length > maximum) throw new RangeError(label + " debe ser una lista dentro del límite.");
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) || Number(key) >= value.length) {
      throw new TypeError(label + " no admite propiedades adicionales.");
    }
  }
  const result: unknown[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) throw new TypeError(label + " no admite huecos ni elementos accessor.");
    result.push(descriptor.value as unknown);
  }
  return Object.freeze(result);
}
function safeCount(value: unknown, label: string, maximum = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > maximum) {
    throw new RangeError(label + " debe ser un entero seguro dentro del límite.");
  }
  return value;
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xD800 && before <= 0xDBFF && after >= 0xDC00 && after <= 0xDFFF;
}
function snapshotFrom(raw: unknown): DocumentSnapshot {
  const record = readRecord(raw, "snapshot");
  assertKeys(record, ["projectId", "documentId", "revision", "language", "text", "sourceFormat"], ["title"], "snapshot");
  const snapshot = Object.freeze({
    projectId: record.projectId, documentId: record.documentId, revision: record.revision,
    language: record.language, text: record.text, sourceFormat: record.sourceFormat,
    ...(record.title === undefined ? {} : { title: record.title })
  }) as DocumentSnapshot;
  validateDocumentSnapshot(snapshot);
  return snapshot;
}
function normalizeInput(raw: unknown, snapshot: DocumentSnapshot): { input: NarrativeDomainExtractionAuditInput; evidenceCount: number } {
  const record = readRecord(raw, "auditInput");
  assertKeys(record, ["documentId", "revision", "text", "evidenceByDomain"], ["baseOffset"], "auditInput");
  if (record.documentId !== snapshot.documentId || record.revision !== snapshot.revision) throw new RangeError("auditInput no coincide con documento y revisión del snapshot.");
  if (typeof record.text !== "string" || record.text.length > MAX_NARRATIVE_DOMAIN_AUDIT_TEXT_UNITS) throw new RangeError("Texto de auditoría fuera de límite.");
  const base = record.baseOffset === undefined ? 0 : safeCount(record.baseOffset, "baseOffset");
  if (base > snapshot.text.length || record.text.length > snapshot.text.length - base ||
      splitsSurrogatePair(snapshot.text, base) || splitsSurrogatePair(snapshot.text, base + record.text.length) ||
      snapshot.text.slice(base, base + record.text.length) !== record.text) {
    throw new RangeError("auditInput.text debe ser un tramo literal UTF-16 del snapshot.");
  }
  const rawDomains = readRecord(record.evidenceByDomain, "evidenceByDomain");
  const evidenceByDomain: Partial<Record<NarrativeDomainAuditDomain, readonly NarrativeDomainAuditEvidenceSource[]>> = {};
  let evidenceCount = 0;
  for (const [key, rawSources] of Object.entries(rawDomains)) {
    if (!(NARRATIVE_DOMAIN_AUDIT_DOMAINS as readonly string[]).includes(key)) throw new TypeError("Dominio desconocido: " + key + ".");
    const domain = key as NarrativeDomainAuditDomain;
    const sources = readArray(rawSources, "evidenceByDomain." + domain, MAX_NARRATIVE_DOMAIN_AUDIT_EVIDENCE_PER_DOMAIN);
    const normalized: NarrativeDomainAuditEvidenceSource[] = [];
    for (let i = 0; i < sources.length; i += 1) {
      const entry = readRecord(sources[i], "evidenceByDomain." + domain + "[" + i + "]");
      assertKeys(entry, ["evidence"], [], "evidence source");
      const e = readRecord(entry.evidence, "evidence");
      assertKeys(e, ["documentId", "revision", "start", "end", "excerpt"], ["status"], "evidence");
      const start = e.start, end = e.end, excerpt = e.excerpt;
      if ((e.status !== undefined && e.status !== "stale") || e.status === "stale" ||
          e.documentId !== snapshot.documentId || e.revision !== snapshot.revision ||
          typeof start !== "number" || !Number.isSafeInteger(start) ||
          typeof end !== "number" || !Number.isSafeInteger(end) ||
          start < base || end <= start || end > base + record.text.length ||
          typeof excerpt !== "string" || excerpt.length !== end - start ||
          splitsSurrogatePair(record.text, start - base) || splitsSurrogatePair(record.text, end - base) ||
          record.text.slice(start - base, end - base) !== excerpt) {
        throw new RangeError("Evidencia " + domain + " stale, ajena o no literal al snapshot.");
      }
      normalized.push(Object.freeze({ evidence: Object.freeze({
        documentId: snapshot.documentId, revision: snapshot.revision, start, end, excerpt
      }) }));
      evidenceCount += 1;
    }
    evidenceByDomain[domain] = Object.freeze(normalized);
  }
  return {
    input: Object.freeze({
      documentId: snapshot.documentId, revision: snapshot.revision, text: record.text,
      baseOffset: base, evidenceByDomain: Object.freeze(evidenceByDomain)
    }),
    evidenceCount
  };
}
function isThenable(value: unknown): boolean {
  return ((typeof value === "object" && value !== null) || typeof value === "function") &&
    typeof (value as { readonly then?: unknown }).then === "function";
}
function validateGapEvidence(raw: unknown, snapshot: DocumentSnapshot, input: NarrativeDomainExtractionAuditInput, label: string): NarrativeDomainAuditGap["evidence"] {
  const e = readRecord(raw, label);
  assertKeys(e, ["documentId", "revision", "start", "end", "excerpt"], [], label);
  const base = input.baseOffset ?? 0;
  const start = safeCount(e.start, label + ".start"), end = safeCount(e.end, label + ".end");
  if (e.documentId !== snapshot.documentId || e.revision !== snapshot.revision ||
      start < base || end <= start || end > base + input.text.length ||
      typeof e.excerpt !== "string" || e.excerpt.length !== end - start ||
      splitsSurrogatePair(input.text, start - base) || splitsSurrogatePair(input.text, end - base) ||
      input.text.slice(start - base, end - base) !== e.excerpt) throw new RangeError(label + " no coincide literalmente con el snapshot.");
  return Object.freeze({ documentId: snapshot.documentId, revision: snapshot.revision, start, end, excerpt: e.excerpt });
}
function validateResult(raw: unknown, snapshot: DocumentSnapshot, input: NarrativeDomainExtractionAuditInput) {
  const record = readRecord(raw, "audit result");
  assertKeys(record, ["documentId", "revision", "sourceLength", "domains", "interpretation"], [], "audit result");
  if (record.documentId !== snapshot.documentId || record.revision !== snapshot.revision ||
      record.sourceLength !== input.text.length ||
      record.interpretation !== "evidence-coverage-not-semantic-completeness") {
    throw new RangeError("El resultado de auditoría no coincide con identidad, longitud o semántica wire.");
  }
  const rows = readArray(record.domains, "domains", NARRATIVE_DOMAIN_AUDIT_DOMAINS.length);
  if (rows.length !== NARRATIVE_DOMAIN_AUDIT_DOMAINS.length) throw new RangeError("La salida debe contener los nueve dominios.");
  const domains: NarrativeDomainAuditCoverage[] = [];
  let partial = false, totalGaps = 0, totalSentences = 0;
  for (let i = 0; i < NARRATIVE_DOMAIN_AUDIT_DOMAINS.length; i += 1) {
    const domain = NARRATIVE_DOMAIN_AUDIT_DOMAINS[i]!;
    const row = readRecord(rows[i], "domains[" + i + "]");
    assertKeys(row, ["domain", "sentenceCount", "coveredSentences", "uncoveredSentences", "coverageRatio", "gaps", "omittedGaps", "truncated"], [], "domain coverage");
    if (row.domain !== domain) throw new TypeError("Los dominios deben conservar orden canónico: " + domain + ".");
    const sentenceCount = safeCount(row.sentenceCount, domain + ".sentenceCount", MAX_TOTAL_SENTENCES);
    const covered = safeCount(row.coveredSentences, domain + ".coveredSentences", sentenceCount);
    const uncovered = safeCount(row.uncoveredSentences, domain + ".uncoveredSentences", sentenceCount);
    const omitted = safeCount(row.omittedGaps, domain + ".omittedGaps", uncovered);
    if (covered + uncovered !== sentenceCount) throw new RangeError(domain + ": covered + uncovered != sentenceCount.");
    const expectedRatio = sentenceCount === 0 ? 1 : covered / sentenceCount;
    if (typeof row.coverageRatio !== "number" || !Number.isFinite(row.coverageRatio) ||
        row.coverageRatio < 0 || row.coverageRatio > 1 ||
        Math.abs(row.coverageRatio - expectedRatio) > 1e-12) throw new RangeError(domain + ": coverageRatio inconsistente.");
    if (typeof row.truncated !== "boolean" || row.truncated !== (omitted > 0)) throw new TypeError(domain + ": truncated debe coincidir con omittedGaps.");
    const rawGaps = readArray(row.gaps, domain + ".gaps", MAX_NARRATIVE_DOMAIN_AUDIT_GAPS_PER_DOMAIN);
    if (rawGaps.length + omitted !== uncovered) throw new RangeError(domain + ": gaps + omittedGaps != uncoveredSentences.");
    const gaps: NarrativeDomainAuditGap[] = [];
    const seen = new Set<string>();
    let priorStart = -1;
    for (let j = 0; j < rawGaps.length; j += 1) {
      const gap = readRecord(rawGaps[j], domain + ".gaps[" + j + "]");
      assertKeys(gap, ["id", "domain", "evidence", "reason", "reviewStatus"], [], "domain gap");
      const evidence = validateGapEvidence(gap.evidence, snapshot, input, domain + ".gap.evidence");
      const expectedId = "domain-gap:" + domain + ":" + snapshot.documentId + ":" + snapshot.revision + ":" + evidence.start;
      if (gap.id !== expectedId || gap.domain !== domain || gap.reason !== "no-evidence-overlap" ||
          gap.reviewStatus !== "unreviewed" || seen.has(expectedId) || evidence.start < priorStart) {
        throw new TypeError(domain + ": gap con identidad, orden o estado incorrecto.");
      }
      seen.add(expectedId); priorStart = evidence.start;
      gaps.push(Object.freeze({ id: expectedId, domain, evidence, reason: "no-evidence-overlap", reviewStatus: "unreviewed" }));
    }
    partial ||= omitted > 0;
    totalGaps += gaps.length; totalSentences += sentenceCount;
    domains.push(Object.freeze({
      domain, sentenceCount, coveredSentences: covered, uncoveredSentences: uncovered,
      coverageRatio: row.coverageRatio, gaps: Object.freeze(gaps), omittedGaps: omitted, truncated: row.truncated
    }));
  }
  if (totalGaps > MAX_NARRATIVE_DOMAIN_AUDIT_TOTAL_GAPS || totalSentences > MAX_TOTAL_SENTENCES) {
    throw new RangeError("La auditoría supera el presupuesto agregado de resultados.");
  }
  return {
    result: Object.freeze({
      documentId: snapshot.documentId, revision: snapshot.revision, sourceLength: input.text.length,
      domains: Object.freeze(domains), interpretation: "evidence-coverage-not-semantic-completeness" as const
    }),
    partial,
    gaps: totalGaps,
    sentences: totalSentences
  };
}

/** Invoca al auditor del anfitrión y valida el artefacto de cobertura; no replica su algoritmo. */
export function invokeAndCreateNarrativeDomainExtractionAuditArtifact(
  raw: NarrativeDomainAuditInvocationInput
): NarrativeExecutionArtifactInput {
  const top = readRecord(raw, "domain audit invocation");
  assertKeys(top, ["documents"], [], "domain audit invocation");
  const docs = readArray(top.documents, "documents", MAX_NARRATIVE_DOMAIN_AUDIT_DOCUMENTS);
  if (docs.length === 0) throw new RangeError("La auditoría necesita al menos un documento.");
  const prepared: Array<{
    snapshot: DocumentSnapshot;
    input: NarrativeDomainExtractionAuditInput;
    audit: NarrativeDomainAuditInvocationDocument["audit"];
  }> = [];
  let projectId: string | undefined, textUnits = 0, evidenceCount = 0;
  const seen = new Set<string>();
  for (let i = 0; i < docs.length; i += 1) {
    const entry = readRecord(docs[i], "documents[" + i + "]");
    assertKeys(entry, ["snapshot", "auditInput", "audit"], [], "audit document");
    const snapshot = snapshotFrom(entry.snapshot);
    if (projectId === undefined) projectId = snapshot.projectId;
    else if (snapshot.projectId !== projectId) throw new RangeError("Todos los snapshots deben pertenecer al mismo proyecto.");
    if (seen.has(snapshot.documentId)) throw new TypeError("El lote repite documentId.");
    seen.add(snapshot.documentId);
    const validated = normalizeInput(entry.auditInput, snapshot);
    if (typeof entry.audit !== "function") throw new TypeError("Cada documento requiere la función audit del anfitrión.");
    textUnits += validated.input.text.length; evidenceCount += validated.evidenceCount;
    if (textUnits > MAX_NARRATIVE_DOMAIN_AUDIT_BATCH_TEXT_UNITS ||
        evidenceCount > MAX_NARRATIVE_DOMAIN_AUDIT_TOTAL_EVIDENCE) throw new RangeError("El lote supera el presupuesto agregado.");
    prepared.push({ snapshot, input: validated.input, audit: entry.audit as NarrativeDomainAuditInvocationDocument["audit"] });
  }

  const documents: NarrativeDomainExtractionAuditDocumentPayload[] = [];
  let totalGaps = 0, totalSentences = 0;
  for (const item of prepared) {
    const rawResult: unknown = item.audit(item.input);
    if (isThenable(rawResult)) throw new TypeError("La auditoría del anfitrión debe ser síncrona; Promise/thenables no admitidos.");
    const validated = validateResult(rawResult, item.snapshot, item.input);
    totalGaps += validated.gaps; totalSentences += validated.sentences;
    if (totalGaps > MAX_NARRATIVE_DOMAIN_AUDIT_TOTAL_GAPS || totalSentences > MAX_TOTAL_SENTENCES) {
      throw new RangeError("El lote supera el presupuesto agregado de gaps o segmentos.");
    }
    documents.push(Object.freeze({
      documentId: item.snapshot.documentId, revision: item.snapshot.revision,
      status: validated.partial ? "partial" : "complete", result: validated.result
    }));
  }
  const payload: NarrativeDomainExtractionAuditPayload = Object.freeze({
    producer: "narrative-domain-extraction-audit",
    contractVersion: NARRATIVE_DOMAIN_EXTRACTION_AUDIT_CONTRACT_VERSION,
    documents: Object.freeze(documents)
  });
  return Object.freeze({
    artifactId: NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ARTIFACT_ID,
    projectId: projectId as string,
    documentRevisions: Object.freeze(Object.fromEntries(prepared.map(item => [item.snapshot.documentId, item.snapshot.revision]))),
    payload
  });
}


function requireHandlerBudget(
  context: NarrativeExecutionHandlerContext,
  key: string,
  maximum: number
): number {
  const value = context.stage.effectiveBudgets[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw new RangeError("Presupuesto efectivo inválido para domain-extraction-audit." + key + ".");
  }
  return value;
}

function requireContextArtifactPayload(
  context: NarrativeExecutionHandlerContext,
  artifactId: string
): unknown {
  const artifact = context.inputArtifacts[artifactId];
  if (!artifact) throw new Error("Falta el artefacto de entrada " + artifactId + ".");
  if (artifact.projectId !== context.projectId) {
    throw new Error("El artefacto " + artifactId + " pertenece a otro proyecto.");
  }
  return artifact.payload;
}

function readHandlerSnapshots(
  context: NarrativeExecutionHandlerContext,
  maximumDocuments: number
): readonly DocumentSnapshot[] {
  const payload = readRecord(
    requireContextArtifactPayload(context, "narrative.document-snapshot-set"),
    "narrative.document-snapshot-set payload"
  );
  assertKeys(payload, ["documents"], [], "narrative.document-snapshot-set payload");
  const rawSnapshots = readArray(payload.documents, "document snapshots", maximumDocuments);
  if (rawSnapshots.length !== context.documentIds.length) {
    throw new RangeError("El snapshot set no contiene exactamente los documentos solicitados.");
  }
  const byId = new Map<string, DocumentSnapshot>();
  for (const rawSnapshot of rawSnapshots) {
    const snapshot = snapshotFrom(rawSnapshot);
    if (snapshot.projectId !== context.projectId ||
        !context.documentIds.includes(snapshot.documentId) ||
        context.documentRevisions[snapshot.documentId] !== snapshot.revision ||
        byId.has(snapshot.documentId)) {
      throw new RangeError("El snapshot set contiene un documento ajeno, duplicado o de otra revisión.");
    }
    byId.set(snapshot.documentId, snapshot);
  }
  return Object.freeze(context.documentIds.map(documentId => {
    const snapshot = byId.get(documentId);
    if (!snapshot) throw new RangeError("Falta el snapshot de " + documentId + ".");
    return snapshot;
  }));
}

function countEvidenceItems(raw: unknown, documentId: string): number {
  const byDomain = readRecord(raw, "evidenceByDomain " + documentId);
  let total = 0;
  for (const [domain, rawItems] of Object.entries(byDomain)) {
    if (!(NARRATIVE_DOMAIN_AUDIT_DOMAINS as readonly string[]).includes(domain)) {
      throw new TypeError("Dominio de evidencia no admitido: " + domain + ".");
    }
    total += readArray(
      rawItems,
      "evidenceByDomain." + domain,
      MAX_NARRATIVE_DOMAIN_AUDIT_EVIDENCE_PER_DOMAIN
    ).length;
  }
  return total;
}

function readHandlerEvidenceByDocument(
  context: NarrativeExecutionHandlerContext,
  snapshots: readonly DocumentSnapshot[],
  maximumEvidence: number
): ReadonlyMap<string, NarrativeDomainAuditEvidenceByDomain> {
  const payload = readRecord(
    requireContextArtifactPayload(context, NARRATIVE_DOMAIN_EXTRACTION_AUDIT_EVIDENCE_ARTIFACT_ID),
    "domain audit evidence payload"
  );
  assertKeys(payload, ["contractVersion", "documents"], [], "domain audit evidence payload");
  if (payload.contractVersion !== NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT_VERSION) {
    throw new RangeError("Versión del contrato de evidencias de auditoría no admitida.");
  }
  const entries = readArray(
    payload.documents,
    "domain audit evidence documents",
    MAX_NARRATIVE_DOMAIN_AUDIT_DOCUMENTS
  );
  if (entries.length !== snapshots.length) {
    throw new RangeError("El artefacto de evidencias no contiene exactamente los documentos solicitados.");
  }
  const snapshotIds = new Set(snapshots.map(snapshot => snapshot.documentId));
  const byDocument = new Map<string, NarrativeDomainAuditEvidenceByDomain>();
  let totalEvidence = 0;
  for (const rawEntry of entries) {
    const entry = readRecord(rawEntry, "domain audit evidence document");
    assertKeys(entry, ["documentId", "revision", "evidenceByDomain"], [], "domain audit evidence document");
    const documentId = entry.documentId;
    const snapshot = typeof documentId === "string"
      ? snapshots.find(item => item.documentId === documentId)
      : undefined;
    if (typeof documentId !== "string" || !snapshotIds.has(documentId) ||
        !snapshot || entry.revision !== snapshot.revision || byDocument.has(documentId)) {
      throw new RangeError("Las evidencias pertenecen a un documento o revisión ajenos, o están duplicadas.");
    }
    totalEvidence += countEvidenceItems(entry.evidenceByDomain, documentId);
    if (totalEvidence > maximumEvidence) {
      throw new RangeError("El artefacto de evidencias excede el presupuesto efectivo del handler.");
    }
    byDocument.set(documentId, entry.evidenceByDomain as NarrativeDomainAuditEvidenceByDomain);
  }
  if (snapshots.some(snapshot => !byDocument.has(snapshot.documentId))) {
    throw new RangeError("El artefacto de evidencias omitió uno o más documentos.");
  }
  return byDocument;
}

/**
 * Handler de etapa DAG para la auditoría de cobertura. La función anfitriona
 * se inyecta explícitamente; nunca se importa ni se simula como dependencia nativa.
 * El estado de etapa complete significa que el informe íntegro fue generado.
 * Cada documento conserva su propio status complete/partial por omisión de gaps.
 */
export function createNarrativeDomainExtractionAuditHandler(
  audit: NarrativeDomainAuditInvocationDocument["audit"]
): NarrativeExecutionHandler {
  if (typeof audit !== "function") {
    throw new TypeError("Se requiere inyectar la función auditNarrativeExtractionByDomain del host.");
  }
  return (context: NarrativeExecutionHandlerContext) => {
    if (!context.availableExternalDependencies.includes(NARRATIVE_DOMAIN_EXTRACTION_AUDIT_HOST_DEPENDENCY)) {
      throw new Error("No se confirmó la dependencia externa de auditoría del host.");
    }
    if (context.shouldStop()) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["La auditoría no comenzó porque la ejecución estaba cancelada o agotó su plazo."],
        omissions: ["No se invocó el auditor anfitrión."]
      };
    }

    const maxDocuments = requireHandlerBudget(context, "documents", MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_DOCUMENTS);
    const maxTextUnits = requireHandlerBudget(context, "textUnits", MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_TEXT_UNITS);
    const maxEvidenceItems = requireHandlerBudget(context, "evidenceItems", MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_EVIDENCE_ITEMS);
    const maxGaps = requireHandlerBudget(context, "gaps", MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_GAPS);

    const snapshots = readHandlerSnapshots(context, maxDocuments);
    const totalTextUnits = snapshots.reduce((sum, snapshot) => sum + snapshot.text.length, 0);
    if (totalTextUnits > maxTextUnits) {
      throw new RangeError("Los snapshots exceden el presupuesto efectivo de texto de auditoría.");
    }
    const evidenceByDocument = readHandlerEvidenceByDocument(context, snapshots, maxEvidenceItems);
    const artifact = invokeAndCreateNarrativeDomainExtractionAuditArtifact({
      documents: snapshots.map(snapshot => ({
        snapshot,
        auditInput: {
          documentId: snapshot.documentId,
          revision: snapshot.revision,
          text: snapshot.text,
          baseOffset: 0,
          evidenceByDomain: evidenceByDocument.get(snapshot.documentId)!
        },
        audit
      }))
    });

    const payload = readRecord(artifact.payload, "domain audit output payload");
    const outputDocuments = readArray(payload.documents, "domain audit output documents", maxDocuments);
    let omittedGapCount = 0;
    let hasCoverageGaps = false;
    const omissions: string[] = [];
    for (const rawDocument of outputDocuments) {
      const document = readRecord(rawDocument, "domain audit output document");
      const result = readRecord(document.result, "domain audit document result");
      const domains = readArray(result.domains, "domain audit output domains", NARRATIVE_DOMAIN_AUDIT_DOMAINS.length);
      for (const rawDomain of domains) {
        const domain = readRecord(rawDomain, "domain audit output domain");
        const omitted = safeCount(domain.omittedGaps, "omittedGaps", maxGaps);
        const uncovered = safeCount(domain.uncoveredSentences, "uncoveredSentences");
        omittedGapCount += omitted;
        hasCoverageGaps ||= uncovered > 0;
        if (omitted > 0) {
          omissions.push(
            String(document.documentId) + "/" + String(domain.domain) +
            ": " + omitted + " huecos no enumerados por el límite efectivo del auditor."
          );
        }
      }
    }
    if (omittedGapCount > maxGaps) {
      throw new RangeError("La auditoría excede el presupuesto efectivo agregado de gaps.");
    }
    if (context.shouldStop()) {
      return {
        status: "partial",
        artifacts: [],
        warnings: ["La ejecución se detuvo antes de publicar el artefacto de auditoría."],
        omissions: ["El resultado calculado se descartó para respetar cancelación o plazo."]
      };
    }

    const warnings: string[] = [];
    if (hasCoverageGaps) {
      warnings.push("El informe contiene oraciones sin evidencia solapada en uno o más dominios; requieren revisión y no prueban ausencia semántica.");
    }
    if (omittedGapCount > 0) {
      warnings.push("Uno o más dominios presentan gaps omitidos por presupuesto; los contadores omittedGaps y el status parcial se conservan en el artefacto.");
    }
    return Object.freeze({
      status: "complete" as const,
      artifacts: Object.freeze([artifact]),
      warnings: Object.freeze(warnings),
      omissions: Object.freeze(omissions)
    });
  };
}
