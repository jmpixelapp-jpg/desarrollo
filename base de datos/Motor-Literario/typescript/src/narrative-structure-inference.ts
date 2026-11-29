export const MAX_NARRATIVE_STRUCTURE_INFERENCE_TEXT_UNITS = 5_000_000;
export const MAX_NARRATIVE_STRUCTURE_CANDIDATES = 5_000;

export interface NarrativeStructureInferenceInput {
  readonly text: string;
  readonly baseOffset?: number;
  readonly maxCandidates?: number;
}
export interface NarrativeStructureCandidate {
  readonly id: string;
  readonly kind: "ornamental-separator" | "numbered-sequence" | "isolated-heading";
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly confidence: number;
  readonly evidence: readonly string[];
  readonly sequencePosition?: number;
  readonly contextBefore?: string;
  readonly contextAfter?: string;
  readonly contextualSignals?: readonly string[];
}
export interface NarrativeStructureInferenceResult {
  readonly candidates: readonly NarrativeStructureCandidate[];
  readonly status: "complete" | "limit-reached";
  readonly sourceLength: number;
  readonly inspectedLines: number;
}
interface Line { start: number; end: number; text: string; }

function getLines(text: string): Line[] {
  const out: Line[] = [];
  for (const match of text.matchAll(/[^\r\n]+/gu)) {
    const raw = match.index ?? 0;
    const bom = raw === 0 && match[0].startsWith("\uFEFF");
    const value = bom ? match[0].slice(1) : match[0];
    if (value.trim()) out.push({ start: raw + (bom ? 1 : 0), end: raw + match[0].length, text: value });
  }
  return out;
}
function separated(gap: string): boolean {
  return /(?:\r\n|\r|\n)[ \t]*(?:\r\n|\r|\n)/u.test(gap);
}
function ordinal(value: string): number | null {
  if (/^\d{1,4}$/u.test(value)) { const numeric = Number(value); return numeric > 0 ? numeric : null; }
  const roman = value.toUpperCase();
  if (!/^[IVXLCDM]{1,8}$/u.test(roman) || !/^(?=.)M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/u.test(roman)) return null;
  const values: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < roman.length; i += 1) {
    const current = values[roman[i]!]!;
    const next = values[roman[i + 1]!] ?? 0;
    total += current < next ? -current : current;
  }
  return total > 0 ? total : null;
}
function numbered(value: string): { number: number } | null {
  const match = value.trim().match(/^([0-9]{1,4}|[IVXLCDM]{1,8})[.)—–:-]\s+(.{2,100})$/iu);
  if (!match || !/\p{Lu}/u.test(match[2]!) || /[.!?…]$/u.test(match[2]!.trim())) return null;
  const number = ordinal(match[1]!);
  return number === null ? null : { number };
}
function ornamental(value: string): boolean {
  const compact = value.trim().replace(/\s/gu, "");
  return compact.length >= 3 && compact.length <= 12 &&
    /^(?:\*{3,}|-{3,}|_{3,}|—{2,}|–{2,}|·{3,})$/u.test(compact);
}
function paragraphContext(text: string, lines: Line[], index: number, direction: -1 | 1): string {
  const selected: Line[] = [];
  let cursor = index + direction;
  while (cursor >= 0 && cursor < lines.length) {
    const current = lines[cursor]!;
    if (selected.length > 0) {
      const adjacent = lines[cursor - direction]!;
      if (separated(text.slice(Math.min(current.end, adjacent.end), Math.max(current.start, adjacent.start)))) break;
    }
    selected.push(current);
    cursor += direction;
  }
  selected.sort((a, b) => a.start - b.start);
  const value = selected.map(line => line.text.trim()).join(" ").trim();
  return direction < 0 ? value.slice(-240) : value.slice(0, 240);
}
function separatorSignals(before: string, after: string): string[] {
  const signals: string[] = [];
  if (before && after) signals.push("Hay texto a ambos lados del separador.");
  if (/\b(al día siguiente|más tarde|a la mañana siguiente|esa noche|mientras tanto|años después|al amanecer|al anochecer)\b/iu.test(after)) {
    signals.push("El bloque posterior contiene un posible indicador temporal.");
  }
  if (/\b(en otra parte|lejos de allí|al otro lado|en la ciudad|en el pueblo|de regreso en|meanwhile|the next morning|later that night|elsewhere)\b/iu.test(after)) {
    signals.push("El bloque posterior contiene un posible indicador de cambio de lugar o foco.");
  }
  return signals;
}
function validate(input: NarrativeStructureInferenceInput): void {
  if (!input || typeof input !== "object" || typeof input.text !== "string" ||
      input.text.length > MAX_NARRATIVE_STRUCTURE_INFERENCE_TEXT_UNITS ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) ||
        input.baseOffset < 0 || input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length)) ||
      (input.maxCandidates !== undefined && (!Number.isSafeInteger(input.maxCandidates) ||
        input.maxCandidates < 1 || input.maxCandidates > MAX_NARRATIVE_STRUCTURE_CANDIDATES))) {
    throw new Error("Entrada inválida para inferencia estructural.");
  }
}

/** Devuelve hipótesis editoriales; nunca modifica ni segmenta el manuscrito. */
export function inferNarrativeStructure(input: NarrativeStructureInferenceInput): NarrativeStructureInferenceResult {
  validate(input);
  const text = input.text;
  const base = input.baseOffset ?? 0;
  const limit = input.maxCandidates ?? MAX_NARRATIVE_STRUCTURE_CANDIDATES;
  const lines = getLines(text);
  const candidates: NarrativeStructureCandidate[] = [];
  const numberedLines: { line: Line; number: number; segment: number }[] = [];
  let status: NarrativeStructureInferenceResult["status"] = "complete";
  let segment = 0;
  const add = (candidate: NarrativeStructureCandidate): boolean => {
    if (candidates.length >= limit) {
      status = "limit-reached";
      return false;
    }
    candidates.push(candidate);
    return true;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    const value = line.text.trim();
    if (ornamental(value)) {
      const before = paragraphContext(text, lines, i, -1);
      const after = paragraphContext(text, lines, i, 1);
      if (!add({
        id: "separator:" + (base + line.start),
        kind: "ornamental-separator",
        start: base + line.start,
        end: base + line.end,
        text: value,
        confidence: 0.72,
        evidence: ["Línea compuesta por glifos ornamentales habituales."],
        contextBefore: before,
        contextAfter: after,
        contextualSignals: separatorSignals(before, after)
      })) break;
      segment += 1;
      continue;
    }

    const previous = lines[i - 1];
    const next = lines[i + 1];
    const isolated = (!previous || separated(text.slice(previous.end, line.start))) &&
      (!next || separated(text.slice(line.end, next.start)));
    const numberedHeading = numbered(value);
    if (numberedHeading && isolated) {
      if (numberedLines.length >= limit) {
        status = "limit-reached";
        break;
      }
      numberedLines.push({ line, number: numberedHeading.number, segment });
      continue;
    }

    const letters = value.match(/[\p{L}\p{M}]/gu) ?? [];
    const words = value.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
    if (isolated && letters.length >= 3 && !/\p{Ll}/u.test(value) &&
        words.length <= 10 && value.length <= 80 && !/[.!?…]$/u.test(value) &&
        !/^\d+[.)]/u.test(value)) {
      if (!add({
        id: "heading:" + (base + line.start),
        kind: "isolated-heading",
        start: base + line.start,
        end: base + line.end,
        text: value,
        confidence: 0.55,
        evidence: ["Línea breve aislada por líneas en blanco.", "Mayúsculas compatibles con rótulo, pero no concluyentes."]
      })) break;
      segment += 1;
    }
  }

  for (let i = 0; i < numberedLines.length;) {
    let end = i + 1;
    while (end < numberedLines.length &&
      numberedLines[end]!.segment === numberedLines[end - 1]!.segment &&
      numberedLines[end]!.number === numberedLines[end - 1]!.number + 1) end += 1;
    if (end - i >= 2) {
      for (let j = i; j < end; j += 1) {
        const item = numberedLines[j]!;
        if (!add({
          id: "sequence:" + (base + item.line.start),
          kind: "numbered-sequence",
          start: base + item.line.start,
          end: base + item.line.end,
          text: item.line.text.trim(),
          confidence: 0.66,
          sequencePosition: item.number,
          evidence: [
            "Encabezado numerado aislado.",
            "Ordinal consecutivo dentro del mismo tramo estructural.",
            "La secuencia también podría corresponder a una lista; requiere revisión."
          ]
        })) break;
      }
    }
    i = end;
  }

  candidates.sort((a, b) => a.start - b.start || a.end - b.end);
  return { candidates, status, sourceLength: text.length, inspectedLines: lines.length };
}
