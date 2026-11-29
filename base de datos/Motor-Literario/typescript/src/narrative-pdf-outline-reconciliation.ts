/**
 * Auditoría conservadora entre marcadores editoriales PDF y capítulos segmentados.
 * Función pura: no modifica texto, capítulos, marcadores ni estado persistente.
 */
export interface NarrativeOutlineChapterInput {
  readonly id: string; readonly index: number; readonly title: string;
  readonly heading?: string | null; readonly start: number; readonly end: number;
}
export interface NarrativeOutlineEntryInput {
  readonly title: string; readonly level: number; readonly objectNumber: number;
  readonly parentObjectNumber?: number; readonly targetPageNumber?: number;
  readonly destinationKind: "internal" | "unresolved";
}
export interface NarrativeOutlineSourceReferenceInput {
  readonly start: number; readonly end: number; readonly pageNumber: number;
}
export interface NarrativePdfOutlineReconciliationInput {
  readonly chapters: readonly NarrativeOutlineChapterInput[];
  readonly outline: readonly NarrativeOutlineEntryInput[];
  readonly sourceReferences?: readonly NarrativeOutlineSourceReferenceInput[];
}
export type NarrativePdfOutlineFindingKind =
  | "matched" | "title-mismatch" | "ordinal-mismatch"
  | "outline-without-text-chapter" | "chapter-without-outline"
  | "unresolved-outline-destination" | "repeated-outline-destination";
export interface NarrativePdfOutlineFinding {
  readonly kind: NarrativePdfOutlineFindingKind; readonly confidence: number;
  readonly outlineIndex?: number; readonly chapterId?: string;
  readonly outlineTitle?: string; readonly chapterTitle?: string;
  readonly targetPageNumber?: number; readonly chapterPageRange?: readonly [number, number];
  readonly evidence: readonly string[];
}
export interface NarrativePdfOutlineReconciliationResult {
  readonly status: "compared" | "no-outline" | "no-chapters" | "insufficient-input";
  readonly findings: readonly NarrativePdfOutlineFinding[]; readonly matchedCount: number;
  readonly unmatchedOutlineCount: number; readonly unmatchedChapterCount: number;
  readonly hasDiscrepancies: boolean;
}
interface Prepared { chapter: NarrativeOutlineChapterInput; pageRange?: readonly [number, number]; }
interface Score { score: number; confidence: number; kind: "matched" | "title-mismatch" | "ordinal-mismatch"; evidence: readonly string[]; }

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/gu, "").toLocaleLowerCase()
    .replace(/[’']/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/gu, " ");
}
function core(value: string): string {
  return normalize(value).replace(/^(?:capitulo|chapter|parte|part|libro|book)\s+(?:[ivxlcdm]+|\d+|[a-z]+)\s*/u, "").trim();
}
function ordinal(value: string): string | undefined {
  const match = normalize(value).match(/^(?:capitulo|chapter|parte|part|libro|book)\s+([ivxlcdm]+|\d+)\b/u);
  if (!match) return undefined;
  const raw = match[1]!;
  if (/^\d+$/u.test(raw)) return String(Number(raw));
  const values: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
  let total = 0;
  for (let i = 0; i < raw.length; i++) total += (values[raw[i]!] ?? 0) < (values[raw[i + 1]!] ?? 0) ? -(values[raw[i]!] ?? 0) : (values[raw[i]!] ?? 0);
  return String(total);
}
function similarity(a: string, b: string): number {
  const x = new Set(a.split(" ").filter(Boolean)), y = new Set(b.split(" ").filter(Boolean));
  if (!x.size || !y.size) return 0;
  let common = 0; for (const token of x) if (y.has(token)) common++;
  return common / (x.size + y.size - common);
}
function scorePair(entry: NarrativeOutlineEntryInput, chapter: NarrativeOutlineChapterInput): Score {
  const left = entry.title, right = chapter.heading || chapter.title;
  if (normalize(left) === normalize(right)) return { score: 1, confidence: 1, kind: "matched", evidence: ["Títulos iguales tras normalizar mayúsculas, espacios y diacríticos."] };
  const a = core(left) || normalize(left), b = core(right) || normalize(right);
  const sim = similarity(a, b), oa = ordinal(left), ob = ordinal(right);
  if (oa !== undefined && ob !== undefined && oa !== ob) return {
    score: 0.6 + sim * 0.25, confidence: 0.9, kind: "ordinal-mismatch",
    evidence: ["Los ordinales explícitos difieren (" + oa + " frente a " + ob + ")."]
  };
  return { score: sim >= 0.58 ? 0.55 + sim * 0.4 : sim * 0.45,
    confidence: sim, kind: "title-mismatch",
    evidence: ["Similitud de títulos por tokens: " + Math.round(sim * 100) + "%; no es una identidad confirmada."] };
}
function pageRange(chapter: NarrativeOutlineChapterInput, refs: readonly NarrativeOutlineSourceReferenceInput[]): readonly [number, number] | undefined {
  const pages = refs.filter(r => r.end > chapter.start && r.start < chapter.end && Number.isSafeInteger(r.pageNumber) && r.pageNumber > 0).map(r => r.pageNumber);
  return pages.length ? [Math.min(...pages), Math.max(...pages)] : undefined;
}

/** Alineación ordenada con penalización por huecos; reduce cruces en títulos repetidos. */
function align(outline: readonly NarrativeOutlineEntryInput[], chapters: readonly Prepared[]): Map<number, { chapterIndex: number; pair: Score }> {
  const n = outline.length, m = chapters.length, gap = 0.52;
  const dp = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
  const trace = Array.from({ length: n + 1 }, () => Array<"match" | "outline" | "chapter">(m + 1).fill("match"));
  const scores = outline.map(entry => chapters.map(item => scorePair(entry, item.chapter)));
  for (let i = 1; i <= n; i++) { dp[i]![0] = -i * gap; trace[i]![0] = "outline"; }
  for (let j = 1; j <= m; j++) { dp[0]![j] = -j * gap; trace[0]![j] = "chapter"; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const p = scores[i - 1]![j - 1]!;
    const matched = dp[i - 1]![j - 1]! + (p.score >= 0.58 ? p.score : p.score - 0.2);
    const skipO = dp[i - 1]![j]! - gap, skipC = dp[i]![j - 1]! - gap;
    if (matched >= skipO && matched >= skipC) { dp[i]![j] = matched; trace[i]![j] = "match"; }
    else if (skipO >= skipC) { dp[i]![j] = skipO; trace[i]![j] = "outline"; }
    else { dp[i]![j] = skipC; trace[i]![j] = "chapter"; }
  }
  const result = new Map<number, { chapterIndex: number; pair: Score }>();
  let i = n, j = m;
  while (i || j) {
    const step = trace[i]![j]!;
    if (i && j && step === "match") {
      const p = scores[i - 1]![j - 1]!;
      if (p.score >= 0.58) result.set(i - 1, { chapterIndex: j - 1, pair: p });
      i--; j--;
    } else if (i && (!j || step === "outline")) i--;
    else if (j) j--; else break;
  }
  return result;
}

export function reconcileNarrativePdfOutline(input: NarrativePdfOutlineReconciliationInput): NarrativePdfOutlineReconciliationResult {
  if (!input || !Array.isArray(input.chapters) || !Array.isArray(input.outline) ||
      (input.sourceReferences !== undefined && !Array.isArray(input.sourceReferences))) throw new Error("Entrada inválida para contrastar el esquema PDF.");
  for (const c of input.chapters) if (!c || typeof c.id !== "string" || !c.id || typeof c.title !== "string" ||
      !Number.isSafeInteger(c.start) || !Number.isSafeInteger(c.end) || c.start < 0 || c.end < c.start) throw new Error("Capítulo inválido en la reconciliación.");
  for (const o of input.outline) if (!o || typeof o.title !== "string" || !Number.isSafeInteger(o.objectNumber) ||
      !Number.isSafeInteger(o.level) || o.level < 1 || !["internal", "unresolved"].includes(o.destinationKind)) throw new Error("Marcador inválido en la reconciliación.");
  const chapters = input.chapters.map(chapter => {
    const range = pageRange(chapter, input.sourceReferences ?? []);
    return { chapter, ...(range ? { pageRange: range } : {}) };
  });
  const findings: NarrativePdfOutlineFinding[] = [];
  if (!input.outline.length && !chapters.length) return { status: "insufficient-input", findings, matchedCount: 0, unmatchedOutlineCount: 0, unmatchedChapterCount: 0, hasDiscrepancies: false };
  if (!input.outline.length) {
    for (const c of chapters) findings.push({ kind: "chapter-without-outline", confidence: 1, chapterId: c.chapter.id, chapterTitle: c.chapter.title,
      ...(c.pageRange ? { chapterPageRange: c.pageRange } : {}), evidence: ["No se proporcionó esquema PDF; no implica un error editorial."] });
    return { status: "no-outline", findings, matchedCount: 0, unmatchedOutlineCount: 0, unmatchedChapterCount: chapters.length, hasDiscrepancies: false };
  }
  if (!chapters.length) {
    input.outline.forEach((o, i) => findings.push({ kind: o.destinationKind === "unresolved" ? "unresolved-outline-destination" : "outline-without-text-chapter",
      confidence: 1, outlineIndex: i, outlineTitle: o.title, ...(o.targetPageNumber !== undefined ? { targetPageNumber: o.targetPageNumber } : {}),
      evidence: ["Marcador PDF sin capítulos textuales disponibles para comparar."] }));
    return { status: "no-chapters", findings, matchedCount: 0, unmatchedOutlineCount: input.outline.length, unmatchedChapterCount: 0, hasDiscrepancies: true };
  }
  const matches = align(input.outline, chapters), used = new Set<number>(), destinations = new Map<number, number>();
  let matchedCount = 0;
  input.outline.forEach((o, i) => {
    const match = matches.get(i), page = o.targetPageNumber;
    if (page !== undefined && destinations.has(page)) findings.push({ kind: "repeated-outline-destination", confidence: 0.98,
      outlineIndex: i, outlineTitle: o.title, targetPageNumber: page,
      evidence: ["Comparte destino con el marcador " + destinations.get(page) + "; puede ser intencional."] });
    if (page !== undefined && !destinations.has(page)) destinations.set(page, i);
    if (!match) {
      findings.push({ kind: o.destinationKind === "unresolved" ? "unresolved-outline-destination" : "outline-without-text-chapter",
        confidence: 0.82, outlineIndex: i, outlineTitle: o.title, ...(page !== undefined ? { targetPageNumber: page } : {}),
        evidence: [o.destinationKind === "unresolved" ? "El destino del marcador no se pudo resolver." : "No se halló capítulo textual con evidencia suficiente."] });
      return;
    }
    matchedCount++; used.add(match.chapterIndex);
    if (o.destinationKind === "unresolved") findings.push({ kind: "unresolved-outline-destination", confidence: 1,
      outlineIndex: i, outlineTitle: o.title, ...(page !== undefined ? { targetPageNumber: page } : {}),
      evidence: ["El título pudo alinearse, pero el destino PDF sigue sin resolverse."] });
    const c = chapters[match.chapterIndex]!, evidence = [...match.pair.evidence];
    if (page !== undefined && c.pageRange) evidence.push(page >= c.pageRange[0] && page <= c.pageRange[1]
      ? "El destino cae dentro del rango de páginas del capítulo."
      : "El destino queda fuera del rango textual estimado del capítulo.");
    else if (page !== undefined) evidence.push("No hay referencias de página suficientes para validar el destino.");
    findings.push({ kind: match.pair.kind, confidence: match.pair.confidence, outlineIndex: i,
      chapterId: c.chapter.id, outlineTitle: o.title, chapterTitle: c.chapter.title,
      ...(page !== undefined ? { targetPageNumber: page } : {}), ...(c.pageRange ? { chapterPageRange: c.pageRange } : {}), evidence });
  });
  chapters.forEach((c, j) => { if (!used.has(j)) findings.push({ kind: "chapter-without-outline", confidence: 0.82,
    chapterId: c.chapter.id, chapterTitle: c.chapter.title, ...(c.pageRange ? { chapterPageRange: c.pageRange } : {}),
    evidence: ["Capítulo segmentado por el texto sin marcador PDF alineado."] }); });
  const unmatchedOutlineCount = input.outline.filter((_, i) => !matches.has(i)).length;
  return { status: "compared", findings, matchedCount, unmatchedOutlineCount, unmatchedChapterCount: chapters.length - used.size,
    hasDiscrepancies: findings.some(f => f.kind !== "matched") };
}
