/** Auditoría determinista de evidencia, offsets y cobertura de texto extraído. */
export const INGESTION_PACKAGE_VERSION = "0.1.0" as const;
export const INGESTION_CONTRACT_VERSION = "1.0.0" as const;
export const MAX_AUDIT_TEXT_UNITS = 100_000_000;
export const MAX_AUDIT_SPANS = 250_000;
export const MAX_AUDIT_PAGE_BREAKS = 100_000;
export const MAX_AUDIT_ISSUES = 10_000;
export const MAX_AUDIT_UNCOVERED_RANGES = 10_000;
export const MAX_ISSUE_EXCERPT_UNITS = 160;

export type IngestionSourceFormat = "txt" | "md" | "epub" | "pdf" | "docx" | "html" | "unknown";
export type ExtractionLayer = "source" | "structure" | "segment" | "auxiliary";
export type ExtractionOrigin = "digital" | "ocr" | "reconstructed" | "host";
export type AuditStatus = "complete" | "partial" | "rejected";
export type AuditSeverity = "error" | "warning";

export interface ExtractionSpan {
  readonly id: string; readonly kind: string; readonly layer: ExtractionLayer;
  readonly start: number; readonly end: number; readonly excerpt: string;
  readonly parentId?: string; readonly origin?: ExtractionOrigin;
  readonly contributesToCoverage?: boolean;
}
export interface ExtractionPageBreak { readonly offset: number; readonly pageNumber?: number; readonly label?: string }
export interface ExtractionIntegrityInput {
  readonly projectId: string; readonly documentId: string; readonly revision: number;
  readonly sourceFormat: IngestionSourceFormat; readonly text: string;
  readonly spans: readonly ExtractionSpan[]; readonly pageBreaks?: readonly ExtractionPageBreak[];
  readonly limits?: { readonly maxTextUnits?: number; readonly maxSpans?: number; readonly maxPageBreaks?: number; readonly maxIssues?: number; readonly maxUncoveredRanges?: number };
}
export interface AuditIssue { readonly code: string; readonly severity: AuditSeverity; readonly message: string; readonly spanId?: string; readonly offset?: number }
export interface UncoveredRange { readonly start: number; readonly end: number; readonly excerpt: string; readonly omittedAfterLimit: boolean }
export interface ExtractionIntegrityResult {
  readonly contractVersion: typeof INGESTION_CONTRACT_VERSION; readonly engineVersion: typeof INGESTION_PACKAGE_VERSION;
  readonly operation: "audit-extraction-integrity"; readonly status: AuditStatus;
  readonly source: { readonly projectId: string; readonly documentId: string; readonly revision: number; readonly sourceFormat: IngestionSourceFormat; readonly textLengthUtf16: number } | null;
  readonly spans: { readonly received: number; readonly valid: number; readonly rejected: number; readonly duplicateIds: number; readonly checkedForOverlap: number };
  readonly coverage: { readonly metric: "non-whitespace-utf16-units"; readonly measuredUnits: number; readonly coveredUnits: number; readonly uncoveredUnits: number; readonly ratio: number; readonly ranges: readonly UncoveredRange[]; readonly omittedRanges: number };
  readonly pageBreaks: { readonly received: number; readonly valid: number };
  readonly issues: readonly AuditIssue[]; readonly omittedIssues: number;
}
export interface OperationRequest {
  readonly requestId: string; readonly projectId: string; readonly documentIds: readonly string[]; readonly operation: string;
  readonly options?: Readonly<Record<string, unknown>>;
  readonly budgets?: { readonly maxTextUnits?: number; readonly maxItems?: number; readonly maxDurationMs?: number };
}
export interface EngineAreaAdapter {
  readonly areaId: "ingestion"; readonly version: string; readonly contractVersion: typeof INGESTION_CONTRACT_VERSION;
  getCapabilities(): readonly string[]; validateRequest(request: OperationRequest): void;
}

type RecordValue = Record<string, unknown>;
type ValidSpan = ExtractionSpan & { readonly contributesToCoverage: boolean };
const formats = new Set<IngestionSourceFormat>(["txt", "md", "epub", "pdf", "docx", "html", "unknown"]);
const layers = new Set<ExtractionLayer>(["source", "structure", "segment", "auxiliary"]);
const origins = new Set<ExtractionOrigin>(["digital", "ocr", "reconstructed", "host"]);
const hard = { maxTextUnits: MAX_AUDIT_TEXT_UNITS, maxSpans: MAX_AUDIT_SPANS, maxPageBreaks: MAX_AUDIT_PAGE_BREAKS, maxIssues: MAX_AUDIT_ISSUES, maxUncoveredRanges: MAX_AUDIT_UNCOVERED_RANGES };
const record = (v: unknown): v is RecordValue => typeof v === "object" && v !== null && !Array.isArray(v);
const safe = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const nonempty = (v: unknown, max = 256): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const cmp = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
function splitPair(text: string, at: number): boolean {
  if (at <= 0 || at >= text.length) return false;
  const a = text.charCodeAt(at - 1), b = text.charCodeAt(at);
  return a >= 0xd800 && a <= 0xdbff && b >= 0xdc00 && b <= 0xdfff;
}
function unpaired(text: string): number | undefined {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) { const n = text.charCodeAt(i + 1); if (!(n >= 0xdc00 && n <= 0xdfff)) return i; i++; }
    else if (c >= 0xdc00 && c <= 0xdfff) return i;
  }
  return undefined;
}
function count(text: string, start = 0, end = text.length): number {
  let n = 0; for (let i = start; i < end; i++) if (!/\s/u.test(text[i] ?? "")) n++; return n;
}
function excerpt(text: string, start: number, end: number): string {
  const s = text.slice(start, Math.min(end, start + MAX_ISSUE_EXCERPT_UNITS)); return s.length < end - start ? `${s}…` : s;
}
function empty(issue: AuditIssue): ExtractionIntegrityResult {
  return { contractVersion: INGESTION_CONTRACT_VERSION, engineVersion: INGESTION_PACKAGE_VERSION, operation: "audit-extraction-integrity", status: "rejected", source: null,
    spans: { received: 0, valid: 0, rejected: 0, duplicateIds: 0, checkedForOverlap: 0 },
    coverage: { metric: "non-whitespace-utf16-units", measuredUnits: 0, coveredUnits: 0, uncoveredUnits: 0, ratio: 1, ranges: [], omittedRanges: 0 },
    pageBreaks: { received: 0, valid: 0 }, issues: [issue], omittedIssues: 0 };
}
function validateSpan(v: unknown): v is ExtractionSpan {
  if (!record(v)) return false;
  return nonempty(v.id, 200) && nonempty(v.kind, 80) && typeof v.layer === "string" && layers.has(v.layer as ExtractionLayer) &&
    safe(v.start) && safe(v.end) && typeof v.excerpt === "string" &&
    (v.parentId === undefined || nonempty(v.parentId, 200)) &&
    (v.origin === undefined || (typeof v.origin === "string" && origins.has(v.origin as ExtractionOrigin))) &&
    (v.contributesToCoverage === undefined || typeof v.contributesToCoverage === "boolean");
}
function validatePage(v: unknown): v is ExtractionPageBreak {
  return record(v) && safe(v.offset) && (v.pageNumber === undefined || (safe(v.pageNumber) && v.pageNumber > 0)) &&
    (v.label === undefined || (typeof v.label === "string" && v.label.length <= 120));
}

/** Contrasta spans contra una instantánea inmutable de texto y revisa cobertura. */
export function auditExtractionIntegrity(input: unknown): ExtractionIntegrityResult {
  if (!record(input)) return empty({ code: "invalid-input", severity: "error", message: "La solicitud de auditoría debe ser un objeto." });
  const { projectId, documentId, revision, sourceFormat, text, spans } = input;
  if (!nonempty(projectId) || !nonempty(documentId) || !safe(revision) || revision < 0 || typeof sourceFormat !== "string" || !formats.has(sourceFormat as IngestionSourceFormat) || typeof text !== "string" || !Array.isArray(spans))
    return empty({ code: "invalid-source-snapshot", severity: "error", message: "Faltan identidad, formato, texto o catálogo de spans válidos." });
  const suppliedLimits = input.limits;
  if (suppliedLimits !== undefined && !record(suppliedLimits)) return empty({ code: "invalid-audit-limits", severity: "error", message: "Los límites deben ser un objeto." });
  const limits = { ...hard };
  if (record(suppliedLimits)) for (const k of Object.keys(limits) as (keyof typeof limits)[]) {
    const v = suppliedLimits[k]; if (v !== undefined) { if (!safe(v) || v < 1 || v > hard[k]) return empty({ code: "invalid-audit-limits", severity: "error", message: "Los límites deben ser positivos y no superar los máximos." }); limits[k] = v; }
  }
  if (text.length > limits.maxTextUnits) return empty({ code: "text-budget-exceeded", severity: "error", message: "El texto supera el presupuesto de auditoría." });
  if (spans.length > limits.maxSpans) return empty({ code: "span-budget-exceeded", severity: "error", message: "El catálogo de spans supera el presupuesto." });
  const rawPages: unknown = input.pageBreaks === undefined ? [] : input.pageBreaks;
  if (!Array.isArray(rawPages)) return empty({ code: "invalid-page-break-catalog", severity: "error", message: "pageBreaks debe ser una lista." });
  if (rawPages.length > limits.maxPageBreaks) return empty({ code: "page-break-budget-exceeded", severity: "error", message: "El catálogo de páginas supera el presupuesto." });
  const issues: AuditIssue[] = []; let omittedIssues = 0;
  const report = (i: AuditIssue) => { if (issues.length < limits.maxIssues) issues.push(i); else omittedIssues++; };
  const bad = unpaired(text);
  if (bad !== undefined) report({ code: "unpaired-surrogate-in-source-text", severity: "error", message: "El texto contiene una unidad sustituta UTF-16 aislada.", offset: bad });
  const valid: ValidSpan[] = [], byId = new Map<string, ValidSpan>(); let rejected = 0, duplicateIds = 0;
  for (const raw of spans as unknown[]) {
    if (!validateSpan(raw)) { rejected++; report({ code: "invalid-span-shape", severity: "error", message: "Se descartó un span con campos inválidos." }); continue; }
    if (byId.has(raw.id)) { duplicateIds++; rejected++; report({ code: "duplicate-span-id", severity: "error", message: `El identificador ${raw.id} está repetido.`, spanId: raw.id }); continue; }
    if (raw.start < 0 || raw.end <= raw.start || raw.end > text.length) { rejected++; report({ code: "span-range-out-of-bounds", severity: "error", message: "El rango del span es vacío, invertido o excede el texto.", spanId: raw.id, offset: raw.start }); continue; }
    const split = splitPair(text, raw.start) ? raw.start : splitPair(text, raw.end) ? raw.end : undefined;
    if (split !== undefined) { rejected++; report({ code: "span-splits-surrogate-pair", severity: "error", message: "El rango divide un carácter Unicode suplementario.", spanId: raw.id, offset: split }); continue; }
    if (text.slice(raw.start, raw.end) !== raw.excerpt) { rejected++; report({ code: "evidence-text-mismatch", severity: "error", message: "El fragmento no coincide exactamente con el texto fuente.", spanId: raw.id, offset: raw.start }); continue; }
    const s: ValidSpan = { ...raw, contributesToCoverage: raw.contributesToCoverage ?? raw.layer !== "auxiliary" };
    valid.push(s); byId.set(s.id, s);
  }
  for (const s of valid) if (s.parentId !== undefined) {
    const p = byId.get(s.parentId);
    if (!p) report({ code: "parent-span-not-found", severity: "warning", message: "El padre declarado no existe.", spanId: s.id, offset: s.start });
    else if (p.id === s.id || p.start > s.start || p.end < s.end) report({ code: "parent-span-does-not-contain-child", severity: "error", message: "El rango del padre no contiene completamente al hijo.", spanId: s.id, offset: s.start });
  }
  // Detección iterativa de ciclos para no depender de la profundidad de recursión.
  const marks = new Map<string, number>();
  for (const s of valid) {
    if ((marks.get(s.id) ?? 0) === 2) continue;
    let current: string | undefined = s.id; const path: string[] = [];
    while (current && (marks.get(current) ?? 0) === 0) { marks.set(current, 1); path.push(current); current = byId.get(current)?.parentId; }
    if (current && marks.get(current) === 1) report({ code: "parent-cycle", severity: "error", message: "La jerarquía contiene una referencia circular.", spanId: current });
    for (const id of path) marks.set(id, 2);
  }
  const ordered = [...valid].sort((a, b) => cmp(a.layer, b.layer) || a.start - b.start || a.end - b.end || cmp(a.id, b.id));
  let checkedForOverlap = 0, previous: ValidSpan | undefined;
  for (const s of ordered) {
    if (previous && previous.layer === s.layer) {
      checkedForOverlap++;
      if (previous.start === s.start && previous.end === s.end && previous.parentId !== s.id && s.parentId !== previous.id)
        report({ code: "identical-span-range", severity: "warning", message: "Dos spans de la misma capa comparten exactamente el rango.", spanId: s.id, offset: s.start });
      if (s.start < previous.end && !(s.start >= previous.start && s.end <= previous.end) && !(previous.start >= s.start && previous.end <= s.end) && previous.parentId !== s.id && s.parentId !== previous.id)
        report({ code: "non-nested-span-overlap", severity: "warning", message: "Dos spans de la misma capa se solapan sin relación de contención.", spanId: s.id, offset: s.start });
    }
    if (!previous || previous.layer !== s.layer || s.end > previous.end) previous = s;
  }
  const intervals = valid.filter(s => s.contributesToCoverage).map(s => ({ start: s.start, end: s.end })).sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: { start: number; end: number }[] = [];
  for (const it of intervals) { const last = merged[merged.length - 1]; if (!last || it.start > last.end) merged.push({ ...it }); else if (it.end > last.end) last.end = it.end; }
  const measuredUnits = count(text); let coveredUnits = 0;
  for (const it of merged) coveredUnits += count(text, it.start, it.end);
  const uncoveredUnits = Math.max(0, measuredUnits - coveredUnits); const ranges: UncoveredRange[] = []; let omittedRanges = 0;
  const addGap = (start: number, end: number) => {
    if (start >= end || count(text, start, end) === 0) return;
    if (ranges.length >= limits.maxUncoveredRanges) { omittedRanges++; return; }
    ranges.push({ start, end, excerpt: excerpt(text, start, end), omittedAfterLimit: false });
  };
  let cursor = 0; for (const it of merged) { if (it.start > cursor) addGap(cursor, it.start); cursor = Math.max(cursor, it.end); } if (cursor < text.length) addGap(cursor, text.length);
  if (uncoveredUnits) report({ code: "uncovered-source-text", severity: "warning", message: `${uncoveredUnits} unidades UTF-16 no blancas no están cubiertas por spans.` });
  if (omittedRanges) report({ code: "uncovered-range-catalog-truncated", severity: "warning", message: `Se omitieron ${omittedRanges} rangos por el límite de catálogo.` });
  let validPages = 0, lastOffset = -1, lastPage = 0;
  for (const raw of rawPages as unknown[]) {
    if (!validatePage(raw)) { report({ code: "invalid-page-break", severity: "error", message: "Se descartó un salto de página inválido." }); continue; }
    if (raw.offset < 0 || raw.offset > text.length || splitPair(text, raw.offset)) { report({ code: "page-break-offset-invalid", severity: "error", message: "El offset de página está fuera del texto o divide un carácter Unicode.", offset: raw.offset }); continue; }
    if (raw.offset < lastOffset) { report({ code: "page-break-order-regression", severity: "error", message: "Los saltos de página no están ordenados por offset.", offset: raw.offset }); continue; }
    if (raw.pageNumber !== undefined && raw.pageNumber <= lastPage) { report({ code: "page-number-order-regression", severity: "error", message: "Los números de página deben aumentar estrictamente.", offset: raw.offset }); continue; }
    if (raw.pageNumber !== undefined && lastPage > 0 && raw.pageNumber > lastPage + 1) report({ code: "page-number-gap", severity: "warning", message: `La secuencia de páginas salta de ${lastPage} a ${raw.pageNumber}.`, offset: raw.offset });
    if (raw.offset === lastOffset) report({ code: "duplicate-page-break-offset", severity: "warning", message: "Dos saltos de página comparten el mismo offset.", offset: raw.offset });
    validPages++; lastOffset = raw.offset; if (raw.pageNumber !== undefined) lastPage = raw.pageNumber;
  }
  const status: AuditStatus = issues.length || omittedIssues ? "partial" : "complete";
  return { contractVersion: INGESTION_CONTRACT_VERSION, engineVersion: INGESTION_PACKAGE_VERSION, operation: "audit-extraction-integrity", status,
    source: { projectId, documentId, revision, sourceFormat: sourceFormat as IngestionSourceFormat, textLengthUtf16: text.length },
    spans: { received: spans.length, valid: valid.length, rejected, duplicateIds, checkedForOverlap },
    coverage: { metric: "non-whitespace-utf16-units", measuredUnits, coveredUnits, uncoveredUnits, ratio: measuredUnits === 0 ? 1 : Number((coveredUnits / measuredUnits).toFixed(6)), ranges, omittedRanges },
    pageBreaks: { received: rawPages.length, valid: validPages }, issues, omittedIssues };
}

export function validateIngestionOperationRequest(request: OperationRequest): void {
  if (!record(request) || !nonempty(request.requestId) || !nonempty(request.projectId) || !Array.isArray(request.documentIds) || !request.documentIds.length || !request.documentIds.every(id => nonempty(id)) || !(request.operation === "audit-extraction-integrity" || request.operation === "segment-structural-text"))
    throw new Error("Solicitud incompatible con las operaciones de ingesta.");
  if (request.operation === "segment-structural-text" && request.documentIds.length !== 1)
    throw new Error("segment-structural-text requiere exactamente un documento.");
  if (request.budgets !== undefined) {
    if (!record(request.budgets)) throw new Error("El presupuesto debe ser un objeto.");
    for (const key of ["maxTextUnits", "maxItems", "maxDurationMs"] as const) { const v = request.budgets[key]; if (v !== undefined && (!safe(v) || v < 1)) throw new Error(`El presupuesto ${key} debe ser un entero positivo.`); }
  }
}
const capabilities = Object.freeze(["audit-extraction-integrity", "validate-utf16-evidence-offsets", "measure-source-text-coverage", "validate-structural-parent-spans", "audit-page-break-order", "segment-structural-text", "preserve-structural-utf16-offsets"]);
export const ingestionAdapter: EngineAreaAdapter = Object.freeze({
  areaId: "ingestion", version: INGESTION_PACKAGE_VERSION, contractVersion: INGESTION_CONTRACT_VERSION,
  getCapabilities: () => capabilities, validateRequest: validateIngestionOperationRequest
});
