import type { DocumentSnapshot } from "./contracts.js";
import type { NarrativeExecutionArtifactInput } from "./execution-runner.js";
import { validateDocumentSnapshot } from "./evidence.js";

export const NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ADAPTER_VERSION = "0.1.0" as const;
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
