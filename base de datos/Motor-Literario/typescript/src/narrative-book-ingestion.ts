import {
  extractNarrativeEntities,
  extractNarrativeEvents,
  type NarrativeEntity,
  type NarrativeEvent
} from "./narrative-knowledge";
import {
  discoverNarrativeIdeaCandidates,
  MAX_NARRATIVE_IDEA_DISCOVERY_TEXT_UNITS,
  type NarrativeIdeaCandidate
} from "./narrative-idea-discovery";
import {
  discoverNarrativeObservationCandidates,
  MAX_NARRATIVE_OBSERVATION_TEXT_UNITS,
  type NarrativeObservationCandidate
} from "./narrative-observation-discovery";
import {
  discoverNarrativeActionLinks,
  type NarrativeActionLinkCandidate
} from "./narrative-action-link-discovery";
import {
  discoverNarrativeObjectTransitionCandidates,
  type NarrativeObjectTransitionCandidate
} from "./narrative-object-state-discovery";
import {
  discoverNarrativeCharacterStateCandidates,
  type NarrativeCharacterStateCandidate
} from "./narrative-character-state-discovery";
import {
  discoverNarrativeLocationTransitionCandidates,
  type NarrativeLocationTransitionCandidate
} from "./narrative-location-transition-discovery";
import {
  discoverNarrativeLocationPresenceCandidates,
  type NarrativeLocationPresenceCandidate
} from "./narrative-location-presence-discovery";
import {
  discoverNarrativeTemporalReferenceCandidates,
  MAX_NARRATIVE_TEMPORAL_TEXT_UNITS,
  type NarrativeTemporalReferenceCandidate
} from "./narrative-temporal-reference-discovery";
import { auditNarrativeExtractionCoverage, type NarrativeExtractionAudit } from "./narrative-extraction-audit";

/**
 * Ingesta estructural de texto de libros para el Motor Literario.
 *
 * Recibe texto ya decodificado por el anfitrión (TXT/EPUB/PDF/DOCX deben
 * resolverse en sus adaptadores de entrada). No inventa hechos: cada señal
 * conserva el fragmento literal y offsets UTF-16 absolutos del texto fuente.
 */
export const MAX_NARRATIVE_BOOK_TEXT_UNITS = 5_000_000;
export const MAX_NARRATIVE_BOOK_CHAPTERS = 2_000;
export const MAX_NARRATIVE_BOOK_PARAGRAPHS = 100_000;
export const MAX_NARRATIVE_BOOK_SIGNALS = 20_000;

export interface NarrativeBookIngestionInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly title?: string;
  readonly language?: string;
  readonly baseOffset?: number;
  /** Fichas ya identificadas del mismo libro para enriquecer acciones con menciones verificables. */
  readonly entities?: readonly NarrativeEntity[];
}

export interface NarrativeBookEvidence {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
}

export interface NarrativeBookChapter {
  readonly id: string;
  readonly index: number;
  readonly title: string;
  readonly heading: string | null;
  readonly start: number;
  readonly end: number;
  readonly paragraphCount: number;
  readonly wordCount: number;
  readonly evidence: NarrativeBookEvidence;
}

export type NarrativeBookStructuralMarkerKind =
  | "chapter" | "part" | "book" | "section" | "act" | "scene"
  | "prologue" | "epilogue" | "introduction" | "interlude"
  | "conclusion" | "appendix" | "numbered-heading" | "typographic-heading";

export interface NarrativeBookStructuralMarker {
  readonly id: string;
  readonly kind: NarrativeBookStructuralMarkerKind;
  readonly title: string;
  readonly start: number;
  readonly end: number;
  readonly confidence: number;
  readonly evidence: string;
}

export interface NarrativeBookParagraph {
  readonly id: string;
  readonly chapterId: string;
  readonly index: number;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly kind: "narration" | "dialogue" | "mixed";
}

export interface NarrativeBookSignal {
  readonly id: string;
  readonly chapterId: string;
  readonly paragraphId: string;
  readonly kind: "action" | "temporal-reference" | "causal-marker" | "contrast-marker";
  readonly label: string;
  readonly surface: string;
  readonly polarity: "affirmed" | "negated" | "unknown";
  readonly evidence: NarrativeBookEvidence;
  /** Señal lingüística candidata; no equivale a un acontecimiento confirmado. */
  readonly requiresReview: true;
}

export interface NarrativeBookIngestionResult {
  readonly version: 1;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly title: string;
  readonly language: string;
  readonly sourceLength: number;
  readonly chapters: readonly NarrativeBookChapter[];
  /** Encabezados editoriales detectados; no todos crean límites de capítulo. */
  readonly structuralMarkers: readonly NarrativeBookStructuralMarker[];
  readonly structuralMarkerStatus: "complete" | "limit-reached";
  readonly paragraphs: readonly NarrativeBookParagraph[];
  readonly signals: readonly NarrativeBookSignal[];
  /** Acontecimientos declarados explícitamente con ACONTECIMIENTO:/EVENTO:; no inferidos. */
  readonly eventCandidates: readonly NarrativeEvent[];
  /** Ideas temáticas candidatas descubiertas en la prosa; nunca se confirman automáticamente. */
  readonly ideaCandidates: readonly NarrativeIdeaCandidate[];
  readonly ideaDiscoveryStatus: "extracted" | "omitted-text-budget";
  /** Entidades nombradas explícitamente con etiquetas como «Personaje Ana»; candidatas, no confirmadas. */
  readonly entityCandidates: readonly NarrativeEntity[];
  /** Acciones vinculadas a entidades conocidas; siguen siendo candidatos revisables. */
  readonly observations: readonly NarrativeObservationCandidate[];
  /** Vínculos temporales/causales/contrastivos explícitos entre acciones; requieren revisión. */
  readonly actionLinks: readonly NarrativeActionLinkCandidate[];
  /** Cambios candidatos de objetos derivados de acciones y participantes explícitos. */
  readonly objectTransitionCandidates: readonly NarrativeObjectTransitionCandidate[];
  /** Afirmaciones explícitas de condición de personajes; no son estados consolidados. */
  readonly characterStateCandidates: readonly NarrativeCharacterStateCandidate[];
  /** Movimientos espaciales candidatos respaldados por lugar y preposición explícitos. */
  readonly locationTransitionCandidates: readonly NarrativeLocationTransitionCandidate[];
  /** Afirmaciones candidatas de presencia de personajes en lugares explícitos. */
  readonly locationPresenceCandidates: readonly NarrativeLocationPresenceCandidate[];
  /** Referencias temporales literales; las relativas no se resuelven sin ancla. */
  readonly temporalReferences: readonly NarrativeTemporalReferenceCandidate[];
  readonly temporalReferenceStatus: "extracted" | "omitted-text-budget";
  /** Pasajes no cubiertos por las extracciones actuales, expuestos para revisión humana. */
  readonly extractionAudit: NarrativeExtractionAudit;
  readonly observationStatus: "extracted" | "no-entities" | "omitted-text-budget";
  readonly coverage: {
    readonly chapterCount: number;
    readonly paragraphCount: number;
    readonly wordCount: number;
    readonly signalCount: number;
    readonly ideaCandidateCount: number;
    readonly omittedSignals: number;
    /** Párrafos que no se pudieron materializar por alcanzar el límite de catálogo. */
    readonly omittedParagraphs: number;
    readonly truncated: boolean;
  };
}

interface Span { start: number; end: number; text: string; }

const EXPLICIT_CHAPTER_HEADING = /^\s*(?:#{1,6}\s*)?(?:(?:cap[ií]tulo|chapter|parte|part|libro|book|secci[oó]n|section|acto|act|escena|scene)\s+(?:[ivxlcdm]+|\d+|[a-záéíóúñ-]+)(?:\s*[:.—-]\s*.*)?|(?:primera|segunda|tercera|cuarta|quinta|sexta|s[eé]ptima|octava|novena|d[eé]cima|first|second|third)\s+(?:parte|part)(?:\s*[:.—-]\s*.*)?|(?:parte|part)\s+(?:primera|segunda|tercera|cuarta|quinta|sexta|s[eé]ptima|octava|novena|décima)(?:\s*[:.—-]\s*.*)?|pr[oó]logo|ep[ií]logo|introducci[oó]n|interludio|conclusi[oó]n|ap[eé]ndice)\s*$/iu;
const ACTIONS: readonly { label: string; expression: RegExp }[] = [
  { label: "death", expression: /(?<![\p{L}\p{M}\p{N}_])(?:muri[oó]|falleci[oó]|mat[oó]|asesin[oó]|pereci[oó])(?![\p{L}\p{M}\p{N}_])/giu },
  { label: "arrival", expression: /(?<![\p{L}\p{M}\p{N}_])(?:lleg(?:o|as|a|an|amos|ué|aste|ó|aron|aba|abas|ábamos|aban|aré|ará|arás|aremos|arán|aría|arías|aríamos|arían|ar|ando|ado)|arrib(?:o|as|a|an|amos|é|ó|aron|aba|aban|ará|arán|ar|ando|ado)|regres(?:o|as|a|an|amos|é|ó|aste|aron|aba|aban|ará|arán|ar|ando|ado)|volv(?:ió|ieron|ía|ías|íamos|ían|er|erá|erán|ería|erían|iendo|ido))(?![\p{L}\p{M}\p{N}_])/giu },
  { label: "departure", expression: /(?<![\p{L}\p{M}\p{N}_])(?:parti[oó]|sali[oó]|huy[oó]|escap[oó])(?![\p{L}\p{M}\p{N}_])/giu },
  { label: "discovery", expression: /(?<![\p{L}\p{M}\p{N}_])(?:descubri[oó]|encontr[oó]|hall[oó]|revel[oó])(?![\p{L}\p{M}\p{N}_])/giu },
  { label: "decision", expression: /(?<![\p{L}\p{M}\p{N}_])(?:decidi[oó]|resolvi[oó]|acept[oó]|rechaz[oó])(?![\p{L}\p{M}\p{N}_])/giu },
  { label: "conflict", expression: /(?<![\p{L}\p{M}\p{N}_])(?:atac[oó]|golpe[oó]|luch[oó]|combati[oó]|traicion[oó])(?![\p{L}\p{M}\p{N}_])/giu },
  { label: "communication", expression: /(?<![\p{L}\p{M}\p{N}_])(?:dijo|declar[oó]|confes[oó]|pregunt[oó]|respondi[oó]|advirti[oó])(?![\p{L}\p{M}\p{N}_])/giu },
  { label: "movement", expression: /(?<![\p{L}\p{M}\p{N}_])(?:entr(?:o|as|a|an|amos|é|ó|aste|aron|aba|abas|ábamos|aban|ará|arán|ar|ando|ado)|cruz(?:o|as|a|an|amos|é|ó|aste|aron|aba|abas|ábamos|aban|ará|arán|ar|ando|ado)|camin(?:o|as|a|an|amos|é|ó|aste|aron|aba|abas|ábamos|aban|ará|arán|ar|ando|ado)|corr(?:o|es|e|en|emos|í|ió|iste|ieron|ía|ías|íamos|ían|er|erá|erán|iendo|ido)|sub(?:o|es|e|en|imos|í|ió|iste|ieron|ía|ías|íamos|ían|ir|irá|irán|iendo|ido)|baj(?:o|as|a|an|amos|é|ó|aste|aron|aba|abas|ábamos|aban|ará|arán|ar|ando|ado))(?![\p{L}\p{M}\p{N}_])/giu }
];
const TEMPORAL: readonly { label: string; expression: RegExp }[] = [
  { label: "explicit-date", expression: /\b(?:el\s+)?\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/giu },
  { label: "year", expression: /\b(?:en\s+)?(?:1[0-9]{3}|20[0-9]{2})\b/gu },
  { label: "relative-time", expression: /\b(?:antes|despu[eé]s|mientras|entonces|luego|posteriormente|al\s+d[ií]a\s+siguiente|esa\s+noche|a\s+la\s+ma[nñ]ana\s+siguiente|una\s+semana\s+despu[eé]s)\b/giu }
];
const CAUSAL: readonly { label: string; expression: RegExp }[] = [
  { label: "cause", expression: /\b(?:porque|ya\s+que|puesto\s+que|debido\s+a|a\s+causa\s+de)\b/giu },
  { label: "consequence", expression: /\b(?:por\s+eso|por\s+lo\s+tanto|por\s+consiguiente|as[ií]\s+que|de\s+modo\s+que|en\s+consecuencia)\b/giu },
  { label: "condition", expression: /\b(?:si|a\s+menos\s+que|siempre\s+que)\b/giu }
];
const CONTRAST: readonly { label: string; expression: RegExp }[] = [
  { label: "contrast", expression: /\b(?:pero|sin\s+embargo|no\s+obstante|aunque|en\s+cambio|por\s+el\s+contrario)\b/giu }
];

function validate(input: NarrativeBookIngestionInput): void {
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_BOOK_TEXT_UNITS ||
      (input.baseOffset !== undefined &&
        (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
         input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length)) ||
      (input.title !== undefined && typeof input.title !== "string") ||
      (input.language !== undefined && typeof input.language !== "string") ||
      (input.entities !== undefined && !Array.isArray(input.entities))) {
    throw new Error("Entrada inválida para la ingesta del libro.");
  }
  for (const entity of input.entities ?? []) {
    if (!entity || entity.projectId !== input.projectId ||
        typeof entity.id !== "string" || !entity.id.trim() ||
        typeof entity.kind !== "string" ||
        typeof entity.canonicalName !== "string" || !entity.canonicalName.trim() ||
        !Array.isArray(entity.aliases)) {
      throw new Error("La ingesta recibió entidades inválidas o pertenecientes a otro libro.");
    }
  }
}

function evidence(input: NarrativeBookIngestionInput, start: number, end: number): NarrativeBookEvidence {
  const base = input.baseOffset ?? 0;
  return {
    documentId: input.documentId,
    revision: input.revision,
    start: base + start,
    end: base + end,
    excerpt: input.text.slice(start, end)
  };
}

function splitLines(text: string): Span[] {
  const result: Span[] = [];
  const expression = /[^\r\n]+/gu;
  for (const match of text.matchAll(expression)) {
    const rawStart = match.index ?? 0;
    const hasBom = rawStart === 0 && match[0].startsWith("\uFEFF");
    const start = rawStart + (hasBom ? 1 : 0);
    const value = hasBom ? match[0].slice(1) : match[0];
    if (value.trim()) result.push({ start, end: start + value.length, text: value });
  }
  return result;
}

function hasBlankLineSeparator(gap: string): boolean {
  let lineBreaks = 0;
  for (let index = 0; index < gap.length; index += 1) {
    const character = gap[index]!;
    if (character === "\r") {
      lineBreaks += 1;
      if (gap[index + 1] === "\n") index += 1;
      continue;
    }
    if (character === "\n") {
      lineBreaks += 1;
      continue;
    }
    if (character !== " " && character !== "\t") return false;
  }
  return lineBreaks >= 2;
}

interface DetectedStructuralHeading {
  readonly line: Span;
  readonly kind: NarrativeBookStructuralMarkerKind;
  readonly confidence: number;
  readonly evidence: string;
}

function classifyStructuralHeading(value: string): NarrativeBookStructuralMarkerKind {
  const normalized = value.replace(/^#{1,6}\s*/u, "").normalize("NFD")
    .replace(/[\u0300-\u036f]/gu, "").toLocaleLowerCase().trim();
  if (/^prologo\b/u.test(normalized)) return "prologue";
  if (/^epilogo\b/u.test(normalized)) return "epilogue";
  if (/^introduccion\b/u.test(normalized)) return "introduction";
  if (/^interludio\b/u.test(normalized)) return "interlude";
  if (/^conclusion\b/u.test(normalized)) return "conclusion";
  if (/^apendice\b/u.test(normalized)) return "appendix";
  if (/^(?:capitulo|chapter)\b/u.test(normalized)) return "chapter";
  if (/^(?:parte|part)\b|^(?:primera|segunda|tercera|cuarta|quinta|sexta|septima|octava|novena|decima|first|second|third)\s+(?:parte|part)\b/u.test(normalized)) return "part";
  if (/^(?:libro|book)\b/u.test(normalized)) return "book";
  if (/^(?:seccion|section)\b/u.test(normalized)) return "section";
  if (/^(?:acto|act)\b/u.test(normalized)) return "act";
  if (/^(?:escena|scene)\b/u.test(normalized)) return "scene";
  if (/^(?:[ivxlcdm]{1,12}|\d{1,3})\s*[.)—–:-]\s+/iu.test(value.trim())) return "numbered-heading";
  return "typographic-heading";
}

function detectStructuralHeadings(lines: readonly Span[], text: string): { items: DetectedStructuralHeading[]; limitReached: boolean } {
  const result: DetectedStructuralHeading[] = [];
  let limitReached = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (result.length >= 10_000) { limitReached = true; break; }
    const value = line.text.trim();
    if (EXPLICIT_CHAPTER_HEADING.test(value)) {
      result.push({ line, kind: classifyStructuralHeading(value), confidence: 0.99,
        evidence: "Rótulo estructural explícito reconocido por su denominación." });
      continue;
    }
    const previous = lines[index - 1], next = lines[index + 1];
    const separatedBefore = !previous || hasBlankLineSeparator(text.slice(previous.end, line.start));
    const separatedAfter = !next || hasBlankLineSeparator(text.slice(line.end, next.start));
    if ((!separatedBefore && !separatedAfter) || value.length > 120 || countWords(value) > 14) continue;
    if (/^(?:[ivxlcdm]{1,12}|\d{1,3})\s*[.)—–:-]\s+\p{Lu}[\p{L}\p{M}\p{N}]/iu.test(value)) {
      result.push({ line, kind: "numbered-heading", confidence: 0.88,
        evidence: "Numeración autónoma y separación tipográfica compatibles con un encabezado." });
      continue;
    }
    const letters = value.match(/[\p{L}\p{M}]/gu) ?? [];
    if (separatedBefore && separatedAfter && letters.length >= 3 &&
        !/\p{Ll}/u.test(value) && !/[.!?…]$/u.test(value) && value.length <= 90) {
      result.push({ line, kind: "typographic-heading", confidence: 0.78,
        evidence: "Línea breve en mayúsculas, aislada por separadores de párrafo." });
    }
  }
  return { items: result, limitReached };
}

function countWords(text: string): number {
  return (text.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? []).length;
}

function classifyParagraph(text: string): NarrativeBookParagraph["kind"] {
  const hasDialogue = /[«»“”„]|(?:^|\s)[—–-]\s*\p{Lu}/mu.test(text);
  const withoutDialogue = text.replace(/[«“„][^»”]+[»”]/gu, "").replace(/(?:^|\n)\s*[—–-].*$/gmu, "");
  const hasNarration = /\p{L}/u.test(withoutDialogue);
  return hasDialogue && hasNarration ? "mixed" : hasDialogue ? "dialogue" : "narration";
}

function isActionNegated(text: string, actionStart: number, paragraphStart: number): boolean {
  const prefix = text.slice(paragraphStart, actionStart);
  const boundary = Math.max(
    prefix.lastIndexOf("."),
    prefix.lastIndexOf("!"),
    prefix.lastIndexOf("?"),
    prefix.lastIndexOf(";"),
    prefix.lastIndexOf("\n")
  );
  const clausePrefix = prefix.slice(boundary + 1);
  return /(?:^|[\s(])(?:no|nunca|jamás|tampoco)(?:\s+[\p{L}\p{M}]+){0,2}\s*$/iu.test(clausePrefix);
}

function collectSignals(
  input: NarrativeBookIngestionInput,
  chapterId: string,
  paragraph: NarrativeBookParagraph,
  output: NarrativeBookSignal[]
): number {
  const matches: { index: number; end: number; kind: NarrativeBookSignal["kind"]; label: string; surface: string }[] = [];
  const groups = [
    { kind: "action" as const, entries: ACTIONS },
    { kind: "temporal-reference" as const, entries: TEMPORAL },
    { kind: "causal-marker" as const, entries: CAUSAL },
    { kind: "contrast-marker" as const, entries: CONTRAST }
  ];
  for (const group of groups) for (const item of group.entries) {
    item.expression.lastIndex = 0;
    for (const match of paragraph.text.matchAll(item.expression)) {
      const surface = match[0];
      const index = match.index ?? 0;
      matches.push({ index, end: index + surface.length, kind: group.kind, label: item.label, surface });
    }
  }
  matches.sort((a, b) => a.index - b.index || a.end - b.end || a.kind.localeCompare(b.kind));
  let omitted = 0;
  for (const match of matches) {
    if (output.length >= MAX_NARRATIVE_BOOK_SIGNALS) { omitted++; continue; }
    const start = paragraph.start + match.index;
    const end = paragraph.start + match.end;
    // La señal de ingesta conserva contexto alrededor del verbo para que sus offsets
    // sigan siendo navegables respecto del texto fuente original (incluido un BOM).
    const contextStart = Math.max(paragraph.start, start - 100);
    const contextEnd = Math.min(paragraph.end, end + 100);
    const negated = match.kind === "action" && isActionNegated(input.text, start, paragraph.start);
    output.push({
      id: "nbs-" + input.documentId + "-" + input.revision + "-" + (input.baseOffset ?? 0) + "-" + start + "-" + match.kind,
      chapterId,
      paragraphId: paragraph.id,
      kind: match.kind,
      label: match.label,
      surface: match.surface,
      polarity: negated ? "negated" : match.kind === "action" ? "affirmed" : "unknown",
      evidence: evidence(input, contextStart, contextEnd),
      requiresReview: true
    });
  }
  return omitted;
}

export const MAX_NARRATIVE_BOOK_FILE_BYTES = 20_000_000;

export interface NarrativeBookFileInput {
  readonly name: string;
  readonly type?: string;
  readonly size?: number;
  /** Permite leer por bloques y aplicar el límite antes de acumular el archivo completo. */
  stream?(): ReadableStream<Uint8Array>;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface NarrativeBookTextSource {
  readonly fileName: string;
  readonly mediaType: "text/plain" | "text/markdown";
  readonly byteLength: number;
  readonly text: string;
}

type SupportedTextEncoding = "utf-8" | "utf-16le" | "utf-16be" | "windows-1252";

function normalizeTextEncoding(label: string): SupportedTextEncoding | "utf-16" | undefined {
  const normalized = label.trim().toLowerCase().replace(/_/gu, "-");
  if (["utf-8", "utf8"].includes(normalized)) return "utf-8";
  if (["utf-16le", "utf16le"].includes(normalized)) return "utf-16le";
  if (["utf-16be", "utf16be"].includes(normalized)) return "utf-16be";
  if (["utf-16", "utf16"].includes(normalized)) return "utf-16";
  if (["windows-1252", "cp1252", "iso-8859-1", "latin1", "latin-1"].includes(normalized)) {
    return "windows-1252";
  }
  return undefined;
}

function detectTextEncoding(bytes: Uint8Array, declaredType: string): SupportedTextEncoding {
  let bomEncoding: SupportedTextEncoding | undefined;
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    bomEncoding = "utf-8";
  } else if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    bomEncoding = "utf-16le";
  } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    bomEncoding = "utf-16be";
  }

  const charsetMatch = /(?:^|;)\s*charset\s*=\s*["']?([^;"'\s]+)/iu.exec(declaredType);
  const declaredLabel = charsetMatch?.[1];
  const declaredEncoding = declaredLabel ? normalizeTextEncoding(declaredLabel) : undefined;
  if (declaredLabel && !declaredEncoding) {
    throw new Error("La codificación declarada no está admitida. Use UTF-8, UTF-16 o Windows-1252.");
  }
  if (bomEncoding && declaredEncoding && declaredEncoding !== "utf-16" &&
      declaredEncoding !== bomEncoding) {
    throw new Error("La codificación declarada contradice la marca BOM del archivo.");
  }
  return bomEncoding ?? (declaredEncoding === "utf-16" ? "utf-16le" : declaredEncoding) ?? "utf-8";
}

export async function readNarrativeBookFileBytes(file: NarrativeBookFileInput): Promise<Uint8Array> {
  if (typeof file.stream === "function") {
    const stream = file.stream();
    if (!stream || typeof stream.getReader !== "function") {
      throw new Error("El archivo devolvió un flujo de lectura inválido.");
    }
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let byteLength = 0;
    try {
      while (true) {
        const item = await reader.read();
        if (item.done) break;
        if (!(item.value instanceof Uint8Array)) {
          throw new Error("El flujo del archivo debe producir bloques Uint8Array.");
        }
        byteLength += item.value.byteLength;
        if (byteLength > MAX_NARRATIVE_BOOK_FILE_BYTES) {
          throw new Error("El archivo supera el límite de tamaño de la ingesta.");
        }
        chunks.push(item.value.slice());
      }
    } catch (error) {
      try { await reader.cancel(error); } catch { /* El flujo puede estar ya cerrado. */ }
      throw error;
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(byteLength);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes;
  }

  const buffer = await file.arrayBuffer();
  if (!(buffer instanceof ArrayBuffer)) {
    throw new Error("La lectura del archivo no devolvió un ArrayBuffer válido.");
  }
  if (buffer.byteLength > MAX_NARRATIVE_BOOK_FILE_BYTES) {
    throw new Error("El archivo supera el límite de tamaño de la ingesta.");
  }
  return new Uint8Array(buffer);
}

/**
 * Lee TXT/Markdown usando las APIs estándar del entorno.
 * Admite UTF-8, UTF-16 con detección BOM y Windows-1252 declarado.
 * El flujo se consume por bloques cuando está disponible para aplicar el límite
 * de bytes sin pedir primero una copia completa del archivo.
 *
 * No interpreta todavía EPUB, PDF, DOCX ni imágenes/OCR: requieren adaptadores
 * específicos y no deben tratarse como texto plano.
 */
export async function readNarrativeBookFile(file: NarrativeBookFileInput): Promise<NarrativeBookTextSource> {
  if (!file || typeof file !== "object" ||
      typeof file.name !== "string" || !file.name.trim() ||
      typeof file.arrayBuffer !== "function" ||
      (file.type !== undefined && typeof file.type !== "string") ||
      (file.size !== undefined && (!Number.isSafeInteger(file.size) || file.size < 0))) {
    throw new Error("Archivo de libro inválido.");
  }
  const normalizedName = file.name.trim().toLowerCase();
  const markdown = /\.(?:md|markdown)$/u.test(normalizedName);
  const plainText = /\.txt$/u.test(normalizedName);
  if (!markdown && !plainText) {
    throw new Error("Formato no admitido: esta etapa acepta archivos TXT y Markdown.");
  }
  const mediaType = markdown ? "text/markdown" : "text/plain";
  const rawType = file.type ?? "";
  const declaredType = rawType.split(";")[0]!.trim().toLowerCase();
  const acceptedTypes = new Set([
    "", "text/plain", "text/markdown", "text/x-markdown", "application/octet-stream"
  ]);
  if (!acceptedTypes.has(declaredType)) {
    throw new Error("El tipo MIME del archivo no coincide con un documento de texto admitido.");
  }
  if (file.size !== undefined && file.size > MAX_NARRATIVE_BOOK_FILE_BYTES) {
    throw new Error("El archivo supera el límite de tamaño de la ingesta.");
  }

  const bytes = await readNarrativeBookFileBytes(file);
  let text: string;
  try {
    const encoding = detectTextEncoding(bytes, rawType);
    text = new TextDecoder(encoding, { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch (error) {
    if (error instanceof Error && /codificación|BOM|límite|flujo|ArrayBuffer/iu.test(error.message)) {
      throw error;
    }
    throw new Error("El archivo contiene una secuencia inválida para su codificación declarada o detectada.");
  }
  if (text.replace(/^\uFEFF/u, "").length === 0) {
    throw new Error("El archivo no contiene contenido textual después de su marca BOM.");
  }
  if (text.includes("\u0000")) {
    throw new Error("El archivo contiene caracteres nulos y no parece ser un manuscrito de texto.");
  }
  return { fileName: file.name, mediaType, byteLength: bytes.byteLength, text };
}

/**
 * Convierte texto de libro en unidades estructurales y señales revisables.
 * No afirma quién ejecutó una acción ni transforma marcadores causales en
 * relaciones causales confirmadas: entrega evidencia para etapas posteriores.
 */
export function ingestNarrativeBookText(input: NarrativeBookIngestionInput): NarrativeBookIngestionResult {
  validate(input);
  const lines = splitLines(input.text);
  const structuralHeadingDiscovery = detectStructuralHeadings(lines, input.text);
  const structuralHeadings = structuralHeadingDiscovery.items;
  const chapterLevelKinds = new Set<NarrativeBookStructuralMarkerKind>([
    "chapter", "section", "prologue", "epilogue", "introduction", "interlude",
    "conclusion", "appendix", "numbered-heading", "typographic-heading"
  ]);
  const chapterStarts = structuralHeadings.filter(item => chapterLevelKinds.has(item.kind)).map(item => item.line);
  const structuralMarkers: NarrativeBookStructuralMarker[] = structuralHeadings.map((item, index) => ({
    id: "nbsm-" + input.documentId + "-" + input.revision + "-" + index,
    kind: item.kind,
    title: item.line.text.trim().replace(/^#{1,6}\s*/u, ""),
    start: (input.baseOffset ?? 0) + item.line.start,
    end: (input.baseOffset ?? 0) + item.line.end,
    confidence: item.confidence,
    evidence: item.evidence
  }));
  const chapters: NarrativeBookChapter[] = [];
  const paragraphs: NarrativeBookParagraph[] = [];
  const signals: NarrativeBookSignal[] = [];
  let omittedSignals = 0;
  let omittedParagraphs = 0;
  let paragraphIndex = 0;
  let lineCursor = 0;

  const boundaries = chapterStarts.length
    ? [
        ...(chapterStarts[0]!.start > 0 && input.text.slice(0, chapterStarts[0]!.start).trim()
          ? [{ start: 0, end: chapterStarts[0]!.start, heading: "", contentStart: 0, preamble: true }]
          : []),
        ...chapterStarts.map((line, index) => ({
          start: line.start,
          end: chapterStarts[index + 1]?.start ?? input.text.length,
          heading: line.text.trim().replace(/^#{1,6}\s*/u, ""),
          contentStart: line.end,
          preamble: false
        }))
      ]
    : [{ start: 0, end: input.text.length, heading: "", contentStart: 0, preamble: false }];

  if (boundaries.length > MAX_NARRATIVE_BOOK_CHAPTERS) {
    throw new Error("El libro supera el máximo de capítulos admitido.");
  }

  for (let chapterIndex = 0; chapterIndex < boundaries.length; chapterIndex++) {
    const boundary = boundaries[chapterIndex]!;
    const chapterId = "nbc-" + input.documentId + "-" + input.revision + "-" + chapterIndex;
    while (lineCursor < lines.length && lines[lineCursor]!.start < boundary.contentStart) lineCursor += 1;
    const chapterLines: Span[] = [];
    while (lineCursor < lines.length && lines[lineCursor]!.start < boundary.end) {
      chapterLines.push(lines[lineCursor]!);
      lineCursor += 1;
    }
    const chapterParagraphs: NarrativeBookParagraph[] = [];
    let pending: Span | undefined;
    const flush = () => {
      if (!pending) return;
      if (paragraphs.length >= MAX_NARRATIVE_BOOK_PARAGRAPHS) {
        omittedParagraphs += 1;
        pending = undefined;
        return;
      }
      const paragraph: NarrativeBookParagraph = {
        id: "nbp-" + input.documentId + "-" + input.revision + "-" + paragraphIndex++,
        chapterId,
        index: chapterParagraphs.length,
        start: (input.baseOffset ?? 0) + pending.start,
        end: (input.baseOffset ?? 0) + pending.end,
        text: pending.text,
        kind: classifyParagraph(pending.text)
      };
      chapterParagraphs.push(paragraph);
      paragraphs.push(paragraph);
      omittedSignals += collectSignals(input, chapterId, { ...paragraph, start: pending.start, end: pending.end }, signals);
      pending = undefined;
    };
    for (const line of chapterLines) {
      if (pending && hasBlankLineSeparator(input.text.slice(pending.end, line.start))) flush();
      if (!pending) pending = { ...line };
      else pending = { start: pending.start, end: line.end, text: input.text.slice(pending.start, line.end) };
    }
    flush();
    const contentText = input.text.slice(boundary.contentStart, boundary.end);
    const heading = boundary.heading || (boundary.preamble ? "Contenido previo al primer encabezado" : boundaries.length === 1 ? (input.title?.trim() || "Texto completo") : "Capítulo " + (chapterIndex + 1));
    const start = boundary.start;
    const end = boundary.end;
    chapters.push({
      id: chapterId,
      index: chapterIndex,
      title: heading,
      heading: boundary.heading || null,
      start: (input.baseOffset ?? 0) + start,
      end: (input.baseOffset ?? 0) + end,
      paragraphCount: chapterParagraphs.length,
      wordCount: countWords(contentText),
      evidence: evidence(input, start, end)
    });
  }

  const totalWords = countWords(input.text);
  // Solo promueve nombres a candidatos cuando el propio texto aporta una etiqueta explícita.
  // No intenta adivinar nombres propios a partir de mayúsculas aisladas.
  const entityCandidates = (input.entities?.length ?? 0) === 0 &&
      input.text.length <= MAX_NARRATIVE_OBSERVATION_TEXT_UNITS
    ? extractNarrativeEntities(
        input.projectId,
        input.documentId,
        input.revision,
        input.text,
        Date.now(),
        input.baseOffset ?? 0
      )
    : [];
  const entitiesForObservation = (input.entities?.length ?? 0) > 0
    ? input.entities!
    : entityCandidates;
  const hasEntities = entitiesForObservation.length > 0;
  const observationStatus = input.text.length > MAX_NARRATIVE_OBSERVATION_TEXT_UNITS
    ? "omitted-text-budget" as const
    : !hasEntities ? "no-entities" as const
    : "extracted" as const;
  const observations = observationStatus === "extracted"
    ? discoverNarrativeObservationCandidates({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        text: input.text,
        entities: entitiesForObservation,
        baseOffset: input.baseOffset ?? 0
      })
    : [];
  const actionLinks = observations.length > 1
    ? discoverNarrativeActionLinks({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        text: input.text,
        observations,
        baseOffset: input.baseOffset ?? 0
      })
    : [];
  const objectTransitionCandidates = observations.length > 0
    ? discoverNarrativeObjectTransitionCandidates({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        observations
      })
    : [];
  const characterStateCandidates = entitiesForObservation.length > 0 &&
      input.text.length <= MAX_NARRATIVE_OBSERVATION_TEXT_UNITS
    ? discoverNarrativeCharacterStateCandidates({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        text: input.text,
        entities: entitiesForObservation,
        baseOffset: input.baseOffset ?? 0
      })
    : [];
  const locationTransitionCandidates = observations.length > 0
    ? discoverNarrativeLocationTransitionCandidates({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        observations
      })
    : [];

  const locationPresenceCandidates = entitiesForObservation.length > 0 &&
      input.text.length <= MAX_NARRATIVE_OBSERVATION_TEXT_UNITS
    ? discoverNarrativeLocationPresenceCandidates({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        text: input.text,
        entities: entitiesForObservation,
        baseOffset: input.baseOffset ?? 0
      })
    : [];

  const temporalReferenceStatus = input.text.length <= MAX_NARRATIVE_TEMPORAL_TEXT_UNITS
    ? "extracted" as const
    : "omitted-text-budget" as const;
  const temporalReferences = temporalReferenceStatus === "extracted"
    ? discoverNarrativeTemporalReferenceCandidates({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        text: input.text,
        baseOffset: input.baseOffset ?? 0
      })
    : [];

  // Los acontecimientos se extraen solo cuando el escritor usa una etiqueta explícita.
  // Las entidades locales sirven para sugerir participantes, nunca para confirmar roles.
  const eventCandidates = input.text.length <= MAX_NARRATIVE_BOOK_TEXT_UNITS
    ? extractNarrativeEvents(
        input.projectId,
        input.documentId,
        input.revision,
        input.text,
        entitiesForObservation,
        input.baseOffset ?? 0
      )
    : [];
  const ideaDiscoveryStatus = input.text.length <= MAX_NARRATIVE_IDEA_DISCOVERY_TEXT_UNITS
    ? "extracted" as const
    : "omitted-text-budget" as const;
  const ideaCandidates = ideaDiscoveryStatus === "extracted"
    ? discoverNarrativeIdeaCandidates({
        projectId: input.projectId,
        documentId: input.documentId,
        revision: input.revision,
        text: input.text,
        baseOffset: input.baseOffset ?? 0
      })
    : [];

  const extractionAudit = auditNarrativeExtractionCoverage({
    documentId: input.documentId,
    revision: input.revision,
    text: input.text,
    baseOffset: input.baseOffset ?? 0,
    observations: observations.map(observation => ({ evidence: observation.actionEvidence })),
    events: eventCandidates.map(event => ({
      evidence: event.evidence.map(item => ({
        ...item,
        excerpt: input.text.slice(
          item.start - (input.baseOffset ?? 0),
          item.end - (input.baseOffset ?? 0)
        )
      }))
    })),
    additionalEvidence: [
      ...characterStateCandidates.map(candidate => ({ evidence: candidate.evidence })),
      ...locationTransitionCandidates.map(candidate => ({ evidence: candidate.locationEvidence })),
      ...locationPresenceCandidates.map(candidate => ({ evidence: candidate.evidence })),
      ...temporalReferences.map(candidate => ({ evidence: candidate.evidence })),
      ...ideaCandidates.map(candidate => ({ evidence: candidate.evidence }))
    ]
  });
  return {
    version: 1,
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    title: input.title?.trim() || "Libro sin título",
    language: input.language?.trim() || "und",
    sourceLength: input.text.length,
    chapters,
    structuralMarkers,
    structuralMarkerStatus: structuralHeadingDiscovery.limitReached ? "limit-reached" : "complete",
    paragraphs,
    signals,
    entityCandidates,
    observations,
    actionLinks,
    objectTransitionCandidates,
    characterStateCandidates,
    locationTransitionCandidates,
    locationPresenceCandidates,
    temporalReferences,
    temporalReferenceStatus,
    eventCandidates,
    ideaCandidates,
    ideaDiscoveryStatus,
    extractionAudit,
    observationStatus,
    coverage: {
      chapterCount: chapters.length,
      paragraphCount: paragraphs.length,
      wordCount: totalWords,
      signalCount: signals.length,
      ideaCandidateCount: ideaCandidates.length,
      omittedSignals,
      omittedParagraphs,
      truncated: omittedParagraphs > 0 || omittedSignals > 0 || ideaDiscoveryStatus === "omitted-text-budget" || structuralHeadingDiscovery.limitReached
    }
  };
}
