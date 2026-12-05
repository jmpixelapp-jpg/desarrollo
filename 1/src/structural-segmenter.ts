/** Segmentador estructural conservador para textos TXT y Markdown; nunca reescribe la fuente. */
export const MAX_SEGMENTATION_TEXT_UNITS = 64 * 1024 * 1024;
export const MAX_SEGMENTATION_LINES = 1_000_000;
export const MAX_SEGMENTATION_BLOCKS = 500_000;
export const MAX_SEGMENTATION_ISSUES = 10_000;

export type StructuralSourceFormat = "txt" | "md";
export type StructuralBlockKind = "paragraph" | "heading" | "list" | "blockquote" | "code" | "table" | "thematic-break";
export type StructuralLineEnding = "lf" | "crlf" | "cr" | "line-separator" | "paragraph-separator" | "none";
export interface StructuralTextDocument {
  readonly fileName: string;
  readonly sourceFormat: StructuralSourceFormat;
  readonly text: string;
  readonly encoding?: string;
  readonly bom?: string;
}
export interface StructuralSegmentationLimits {
  readonly maxTextUnits?: number;
  readonly maxLines?: number;
  readonly maxBlocks?: number;
  readonly maxIssues?: number;
}
export interface StructuralSegmentationInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly document: StructuralTextDocument;
  readonly limits?: StructuralSegmentationLimits;
}
export interface StructuralListItem {
  readonly start: number;
  readonly end: number;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly marker: string;
  readonly kind: "ordered" | "unordered";
  readonly indent: number;
  readonly excerpt: string;
}
export interface StructuralBlock {
  readonly id: string;
  readonly kind: StructuralBlockKind;
  readonly start: number;
  readonly end: number;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly excerpt: string;
  readonly headingLevel?: number;
  readonly headingStyle?: "atx" | "setext";
  readonly listKind?: "ordered" | "unordered";
  readonly listMarker?: string;
  readonly listItems?: readonly StructuralListItem[];
  readonly fenceMarker?: string;
  readonly fenceInfo?: string;
}
export interface StructuralSeparator {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly excerpt: string;
}
export interface StructuralSegmentationIssue {
  readonly code: string;
  readonly severity: "warning" | "error";
  readonly message: string;
  readonly line: number;
  readonly offset: number;
}
export interface StructuralSegmentationResult {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "segment-structural-text";
  readonly status: "complete" | "partial" | "rejected";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly sourceFormat: StructuralSourceFormat;
    readonly textLengthUtf16: number;
    readonly lineCount: number;
  } | null;
  readonly blocks: readonly StructuralBlock[];
  readonly separators: readonly StructuralSeparator[];
  readonly issues: readonly StructuralSegmentationIssue[];
  readonly omittedIssues: number;
  readonly reconstruction: {
    readonly exact: boolean;
    readonly coveredUnitsUtf16: number;
    readonly uncoveredUnitsUtf16: number;
  };
}
interface Line {
  readonly number: number;
  readonly start: number;
  readonly contentEnd: number;
  readonly end: number;
  readonly ending: StructuralLineEnding;
}
interface ParsedList {
  readonly indent: number;
  readonly marker: string;
  readonly kind: "ordered" | "unordered";
}
type Obj = Record<string, unknown>;
type Limits = { maxTextUnits: number; maxLines: number; maxBlocks: number; maxIssues: number };
const HARD: Limits = {
  maxTextUnits: MAX_SEGMENTATION_TEXT_UNITS,
  maxLines: MAX_SEGMENTATION_LINES,
  maxBlocks: MAX_SEGMENTATION_BLOCKS,
  maxIssues: MAX_SEGMENTATION_ISSUES
};
const isObject = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const safeInteger = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const nonempty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= 512;

function reject(code: string, message: string): StructuralSegmentationResult {
  return {
    contractVersion: "1.0.0", engineVersion: "0.1.0", operation: "segment-structural-text",
    status: "rejected", source: null, blocks: [], separators: [],
    issues: [{ code, severity: "error", message, line: 0, offset: 0 }],
    omittedIssues: 0,
    reconstruction: { exact: false, coveredUnitsUtf16: 0, uncoveredUnitsUtf16: 0 }
  };
}
function resolveLimits(raw: unknown): Limits | null {
  if (raw !== undefined && !isObject(raw)) return null;
  const limits = { ...HARD };
  if (isObject(raw)) {
    for (const key of Object.keys(limits) as (keyof Limits)[]) {
      const value = raw[key];
      if (value !== undefined) {
        if (!safeInteger(value) || value < 1 || value > HARD[key]) return null;
        limits[key] = value;
      }
    }
  }
  return limits;
}
function scanLines(text: string, maximum: number): Line[] | null {
  const lines: Line[] = [];
  let start = 0;
  while (start < text.length) {
    let cursor = start;
    while (cursor < text.length && text.charCodeAt(cursor) !== 10 && text.charCodeAt(cursor) !== 13 && text.charCodeAt(cursor) !== 0x2028 && text.charCodeAt(cursor) !== 0x2029) cursor++;
    const contentEnd = cursor;
    let end = cursor, ending: StructuralLineEnding = "none";
    if (cursor < text.length) {
      const code = text.charCodeAt(cursor);
      if (code === 13 && text.charCodeAt(cursor + 1) === 10) {
        end = cursor + 2; ending = "crlf";
      } else {
        end = cursor + 1;
        ending = code === 10 ? "lf"
          : code === 13 ? "cr"
          : code === 0x2028 ? "line-separator"
          : "paragraph-separator";
      }
    }
    lines.push({ number: lines.length + 1, start, contentEnd, end, ending });
    if (lines.length > maximum) return null;
    start = end;
  }
  return lines;
}
function lineText(text: string, line: Line): string { return text.slice(line.start, line.contentEnd); }
function blank(text: string, line: Line): boolean { return /^[\s\t]*$/u.test(lineText(text, line)); }
function indentation(value: string): number {
  let width = 0;
  for (const ch of value) {
    if (ch === " ") width++;
    else if (ch === "\t") width += 4;
    else break;
  }
  return width;
}
function parseFence(value: string): { marker: string; info: string } | null {
  const match = /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(value);
  if (!match) return null;
  const marker = match[1] ?? "";
  const info = (match[2] ?? "").trim();
  if (marker.startsWith("`") && info.includes("`")) return null;
  return { marker, info };
}
function closesFence(value: string, marker: string): boolean {
  const ch = marker[0];
  const match = /^ {0,3}(`+|~+)[ \t]*$/u.exec(value);
  const candidate = match?.[1] ?? "";
  return candidate.length >= marker.length && candidate[0] === ch;
}
function atxHeading(value: string): number | null {
  const match = /^ {0,3}(#{1,6})(?:[ \t]+|$)/u.exec(value);
  return match?.[1]?.length ?? null;
}
function setextHeading(value: string): number | null {
  if (/^ {0,3}=+[ \t]*$/u.test(value)) return 1;
  if (/^ {0,3}-+[ \t]*$/u.test(value)) return 2;
  return null;
}
function listMarker(value: string): ParsedList | null {
  const match = /^( {0,3})([-+*]|\d{1,9}[.)])[ \t]+/u.exec(value);
  if (!match) return null;
  const marker = match[2] ?? "";
  return {
    indent: indentation(match[1] ?? ""),
    marker,
    kind: /^[-+*]$/u.test(marker) ? "unordered" : "ordered"
  };
}
function quoteLine(value: string): boolean { return /^ {0,3}>/u.test(value); }
function thematicBreak(value: string): boolean {
  return /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})[ \t]*$/u.test(value);
}
function pipeRow(value: string): boolean { return value.includes("|") && value.trim().length > 0; }
function tableDelimiter(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed.includes("|")) return false;
  const cells = trimmed.replace(/^\|/u, "").replace(/\|$/u, "").split("|");
  return cells.length >= 2 && cells.every(cell => /^\s*:?-{3,}:?\s*$/u.test(cell));
}
function compatibleList(a: ParsedList, b: ParsedList): boolean {
  if (b.indent > a.indent) return true;
  return b.indent === a.indent && b.kind === a.kind &&
    (a.kind === "ordered" ? b.marker.slice(-1) === a.marker.slice(-1) : b.marker === a.marker);
}

/** Segmenta un snapshot sin normalizarlo. Todos los offsets son UTF-16 absolutos y [start,end). */
export function segmentTextDocument(input: unknown): StructuralSegmentationResult {
  if (!isObject(input)) return reject("invalid-input", "La solicitud de segmentación debe ser un objeto.");
  const { projectId, documentId, revision, document } = input;
  if (!nonempty(projectId) || !nonempty(documentId) || !safeInteger(revision) || revision < 0 ||
      !isObject(document) || !nonempty(document.fileName) ||
      (document.sourceFormat !== "txt" && document.sourceFormat !== "md") || typeof document.text !== "string") {
    return reject("invalid-document-snapshot", "Se requiere identidad de revisión y un snapshot TXT/Markdown válido.");
  }
  const text = document.text;
  const limits = resolveLimits(input.limits);
  if (!limits) return reject("invalid-segmentation-limits", "Los límites deben ser enteros positivos y no superar los máximos.");
  if (text.length > limits.maxTextUnits) return reject("text-budget-exceeded", "El texto supera el presupuesto de segmentación.");
  const lines = scanLines(text, limits.maxLines);
  if (!lines) return reject("line-budget-exceeded", "El documento supera el máximo de líneas; no se devuelve una segmentación parcial silenciosa.");

  const markdown = document.sourceFormat === "md";
  const blocks: StructuralBlock[] = [];
  const separators: StructuralSeparator[] = [];
  const issues: StructuralSegmentationIssue[] = [];
  let omittedIssues = 0, blockNumber = 0, separatorNumber = 0, index = 0;
  let cursor = 0, reconstructionExact = true;
  const report = (issue: StructuralSegmentationIssue) => {
    if (issues.length < limits.maxIssues) issues.push(issue);
    else omittedIssues++;
  };
  const addBlock = (
    kind: StructuralBlockKind, first: number, lastExclusive: number,
    extra: Partial<StructuralBlock> = {}
  ): boolean => {
    if (blocks.length >= limits.maxBlocks) return false;
    const start = lines[first]!.start, end = lines[lastExclusive - 1]!.end;
    const excerpt = text.slice(start, end);
    if (start !== cursor || text.slice(start, end) !== excerpt) reconstructionExact = false;
    cursor = end;
    blockNumber++;
    blocks.push({
      id: "block-" + String(blockNumber).padStart(6, "0"),
      kind, start, end,
      lineStart: lines[first]!.number,
      lineEnd: lines[lastExclusive - 1]!.number,
      excerpt, ...extra
    });
    return true;
  };
  const addSeparator = (first: number, lastExclusive: number) => {
    const start = lines[first]!.start, end = lines[lastExclusive - 1]!.end;
    const excerpt = text.slice(start, end);
    if (start !== cursor || text.slice(start, end) !== excerpt) reconstructionExact = false;
    cursor = end;
    separatorNumber++;
    separators.push({
      id: "separator-" + String(separatorNumber).padStart(6, "0"),
      start, end, lineStart: lines[first]!.number,
      lineEnd: lines[lastExclusive - 1]!.number, excerpt
    });
  };
  const blockLimit = () => reject("block-budget-exceeded", "El documento supera el máximo de bloques; no se devuelve un resultado parcial silencioso.");

  while (index < lines.length) {
    const current = lines[index]!;
    const value = lineText(text, current);
    if (blank(text, current)) {
      const first = index++;
      while (index < lines.length && blank(text, lines[index]!)) index++;
      addSeparator(first, index);
      continue;
    }

    if (markdown) {
      const fence = parseFence(value);
      if (fence) {
        const first = index++;
        let closed = false;
        while (index < lines.length) {
          if (closesFence(lineText(text, lines[index]!), fence.marker)) {
            index++; closed = true; break;
          }
          index++;
        }
        if (!closed) report({
          code: "unclosed-fenced-code", severity: "warning",
          message: "La cerca de código llega al final del documento sin cierre; se conserva hasta EOF.",
          line: current.number, offset: current.start
        });
        if (!addBlock("code", first, index, { fenceMarker: fence.marker, fenceInfo: fence.info })) return blockLimit();
        continue;
      }

      const atx = atxHeading(value);
      if (atx !== null) {
        if (!addBlock("heading", index, index + 1, { headingLevel: atx, headingStyle: "atx" })) return blockLimit();
        index++; continue;
      }
      const setext = index + 1 < lines.length && !blank(text, lines[index + 1]!)
        ? setextHeading(lineText(text, lines[index + 1]!)) : null;
      if (setext !== null) {
        if (!addBlock("heading", index, index + 2, { headingLevel: setext, headingStyle: "setext" })) return blockLimit();
        index += 2; continue;
      }
      if (thematicBreak(value)) {
        if (!addBlock("thematic-break", index, index + 1)) return blockLimit();
        index++; continue;
      }
      if (index + 1 < lines.length && pipeRow(value) && tableDelimiter(lineText(text, lines[index + 1]!))) {
        const first = index; index += 2;
        while (index < lines.length && pipeRow(lineText(text, lines[index]!)) && !blank(text, lines[index]!)) index++;
        if (!addBlock("table", first, index)) return blockLimit();
        continue;
      }

      const list = listMarker(value);
      if (list) {
        const first = index++;
        while (index < lines.length) {
          const nextLine = lines[index]!;
          if (blank(text, nextLine)) {
            let nextNonblank = index;
            while (nextNonblank < lines.length && blank(text, lines[nextNonblank]!)) nextNonblank++;
            if (nextNonblank >= lines.length) break;
            const candidate = listMarker(lineText(text, lines[nextNonblank]!));
            if (!candidate || !compatibleList(list, candidate)) break;
            index = nextNonblank;
            continue;
          }
          const candidate = lineText(text, nextLine);
          const marker = listMarker(candidate);
          if (marker) {
            if (compatibleList(list, marker)) { index++; continue; }
            if (marker.indent <= list.indent) break;
            index++; continue;
          }
          if (indentation(candidate) > list.indent) { index++; continue; }
          break;
        }
        const itemStarts: number[] = [];
        for (let lineIndex = first; lineIndex < index; lineIndex++) {
          if (listMarker(lineText(text, lines[lineIndex]!))) itemStarts.push(lineIndex);
        }
        const listItems = itemStarts.map((itemLine, itemIndex) => {
          const itemStart = lines[itemLine]!.start;
          const nextItemLine = itemStarts[itemIndex + 1] ?? index;
          const itemEnd = lines[nextItemLine - 1]!.end;
          const parsed = listMarker(lineText(text, lines[itemLine]!))!;
          return {
            start: itemStart, end: itemEnd,
            lineStart: lines[itemLine]!.number, lineEnd: lines[nextItemLine - 1]!.number,
            marker: parsed.marker, kind: parsed.kind, indent: parsed.indent,
            excerpt: text.slice(itemStart, itemEnd)
          };
        });
        if (!addBlock("list", first, index, { listKind: list.kind, listMarker: list.marker, listItems })) return blockLimit();
        continue;
      }

      if (quoteLine(value)) {
        const first = index++;
        while (index < lines.length && !blank(text, lines[index]!) && quoteLine(lineText(text, lines[index]!))) index++;
        if (!addBlock("blockquote", first, index)) return blockLimit();
        continue;
      }
    }

    const first = index++;
    while (index < lines.length && !blank(text, lines[index]!)) {
      if (markdown) {
        const next = lineText(text, lines[index]!);
        if (parseFence(next) || atxHeading(next) !== null || thematicBreak(next) ||
            listMarker(next) || quoteLine(next) ||
            (index + 1 < lines.length && setextHeading(lineText(text, lines[index + 1]!)) !== null) ||
            (index + 1 < lines.length && pipeRow(next) && tableDelimiter(lineText(text, lines[index + 1]!)))) break;
      }
      index++;
    }
    if (!addBlock("paragraph", first, index)) return blockLimit();
  }

  if (cursor !== text.length) reconstructionExact = false;
  if (!reconstructionExact) report({
    code: "reconstruction-mismatch", severity: "error",
    message: "Los bloques y separadores no cubren la instantánea exacta; revise el segmentador.",
    line: 0, offset: cursor
  });
  return {
    contractVersion: "1.0.0", engineVersion: "0.1.0",
    operation: "segment-structural-text",
    status: issues.length || omittedIssues ? "partial" : "complete",
    source: {
      projectId, documentId, revision,
      sourceFormat: document.sourceFormat,
      textLengthUtf16: text.length, lineCount: lines.length
    },
    blocks, separators, issues, omittedIssues,
    reconstruction: {
      exact: reconstructionExact,
      coveredUnitsUtf16: cursor,
      uncoveredUnitsUtf16: Math.max(0, text.length - cursor)
    }
  };
}
