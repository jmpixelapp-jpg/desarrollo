#!/usr/bin/env node
/**
 * Small, dependency-free CoNLL-U reader for annotated word-boundary corpora.
 *
 * It keeps sentence text and token forms in memory only. Callers must not
 * persist or print source text. Multiword-token range rows provide surface
 * forms for reconstruction; integer-ID syntactic words remain training units.
 */
export const CONLLU_WORD_READER_SCHEMA_VERSION = "1.0.0";
export const DEFAULT_CONLLU_MAX_SENTENCE_LINES = 20_000;
export const MAX_CONLLU_SENTENCE_LINES = 100_000;
export const DEFAULT_CONLLU_MAX_TOKENS_PER_SENTENCE = 10_000;
export const MAX_CONLLU_TOKENS_PER_SENTENCE = 50_000;
export const MAX_CONLLU_FORM_UTF16 = 16_384;

function inputError(code, message, lineNumber) {
  const error = new TypeError(message);
  error.code = code;
  if (lineNumber !== undefined) error.lineNumber = lineNumber;
  return error;
}

function parseMetadata(lines) {
  let sentenceId = null;
  let text = null;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (!line.startsWith("#")) continue;
    const idMatch = /^#\s*sent_id\s*=\s*(.*?)\s*$/u.exec(line);
    if (idMatch) {
      if (sentenceId !== null) {
        throw inputError("duplicate-sent-id", "CoNLL-U contiene más de un sent_id en la oración.", index + 1);
      }
      sentenceId = idMatch[1];
    }
    const textMatch = /^#\s*text\s*=\s?(.*)$/u.exec(line);
    if (textMatch) {
      if (text !== null) {
        throw inputError("duplicate-sentence-text", "CoNLL-U contiene más de un comentario # text.", index + 1);
      }
      text = textMatch[1];
    }
  }
  if (sentenceId === null || sentenceId.length === 0) {
    throw inputError("missing-sent-id", "La oración CoNLL-U requiere # sent_id.");
  }
  if (text === null || text.length === 0) {
    throw inputError("missing-sentence-text", "La oración CoNLL-U requiere # text.");
  }
  return { sentenceId, text };
}

function parseFormValue(form, lineNumber) {
  // CoNLL-U reserves a standalone underscore for an unspecified FORM. A literal
  // underscore is application-dependent; treating it as missing is safe because
  // the sentence-level surface reconstruction below must still match # text exactly.
  if (form === "_") return null;
  let formProblem = null;
  if (form.length === 0) formProblem = "empty-form";
  else if (form.length > MAX_CONLLU_FORM_UTF16) formProblem = "form-too-long";
  else if (form.trim() !== form) formProblem = "leading-or-trailing-whitespace";
  else if (/[\u0000-\u001f\u007f]/u.test(form)) formProblem = "control-character";
  if (formProblem !== null) {
    const error = inputError("invalid-token-form", "FORM debe ser texto no vacío, acotado y sin controles.", lineNumber);
    error.formProblem = formProblem;
    throw error;
  }
  return form;
}

function parseTokenLine(line, lineNumber) {
  const columns = line.split("\t");
  if (columns.length !== 10) {
    throw inputError("invalid-column-count", "Cada línea CoNLL-U debe tener exactamente 10 columnas.", lineNumber);
  }
  const id = columns[0];
  const rangeMatch = /^(\d+)-(\d+)$/u.exec(id);
  const multiwordToken = rangeMatch !== null;
  if (!multiwordToken && /^\d+\.\d+$/u.test(id)) return null;
  if (!multiwordToken && !/^\d+$/u.test(id)) {
    throw inputError("invalid-token-id", "El ID del token debe ser entero, rango multiword o nodo vacío.", lineNumber);
  }
  const form = parseFormValue(columns[1], lineNumber);
  const misc = columns[9];
  const features = misc === "_" || misc.length === 0 ? [] : misc.split("|");
  if (multiwordToken) {
    const startId = Number(rangeMatch[1]);
    const endId = Number(rangeMatch[2]);
    if (!Number.isSafeInteger(startId) || !Number.isSafeInteger(endId) ||
        startId < 1 || endId <= startId) {
      throw inputError("invalid-multiword-range", "El rango multiword debe cubrir al menos dos IDs positivos y ordenados.", lineNumber);
    }
    return Object.freeze({
      kind: "multiword",
      id: startId,
      endId,
      form,
      spaceAfterNo: features.includes("SpaceAfter=No")
    });
  }
  return Object.freeze({
    kind: "word",
    id: Number(id),
    form,
    spaceAfterNo: features.includes("SpaceAfter=No")
  });
}

/**
 * Parses one CoNLL-U sentence. Token FORM values are kept exactly and may
 * contain internal spaces (for example, Vietnamese multi-syllabic words).
 * The reconstruction flag checks FORM values plus SpaceAfter=No against
 * the sentence's # text comment.
 */
const MAX_SURFACE_RECONSTRUCTION_STATES = 256;

function resolveSurfaceRows(surfaceRows, targetText) {
  let states = [{
    offset: 0,
    hasPrevious: false,
    previousSpaceAfterNo: false,
    decisions: "",
    ambiguous: false
  }];

  for (const row of surfaceRows) {
    const next = new Map();
    const add = candidate => {
      const key = candidate.offset + "|" + candidate.hasPrevious + "|" + candidate.previousSpaceAfterNo;
      const previous = next.get(key);
      if (previous === undefined) {
        next.set(key, candidate);
      } else if (previous.decisions !== candidate.decisions || candidate.ambiguous) {
        previous.ambiguous = true;
      }
    };
    for (const state of states) {
      const separator = state.hasPrevious && !state.previousSpaceAfterNo ? " " : "";
      if (row.form !== null) {
        const chunk = separator + row.form;
        if (targetText.startsWith(chunk, state.offset)) {
          add({
            ...state,
            offset: state.offset + chunk.length,
            hasPrevious: true,
            previousSpaceAfterNo: row.spaceAfterNo
          });
        }
        continue;
      }

      // FORM '_' may be unavailable or a literal underscore. Keep both
      // readings only while each still matches the authoritative # text.
      add({ ...state, decisions: state.decisions + "M" });
      const literalChunk = separator + "_";
      if (targetText.startsWith(literalChunk, state.offset)) {
        add({
          ...state,
          offset: state.offset + literalChunk.length,
          hasPrevious: true,
          previousSpaceAfterNo: row.spaceAfterNo,
          decisions: state.decisions + "L"
        });
      }
    }
    if (next.size > MAX_SURFACE_RECONSTRUCTION_STATES) {
      throw inputError(
        "surface-reconstruction-choice-budget-exceeded",
        "La oración supera el presupuesto seguro de alternativas de reconstrucción."
      );
    }
    states = [...next.values()];
    if (states.length === 0) break;
  }

  const complete = states.filter(state => state.offset === targetText.length);
  if (complete.length === 0) {
    return Object.freeze({
      status: "mismatch",
      literalSurfaceRowIndexes: Object.freeze([]),
      unavailableSurfaceFormTokenCount: surfaceRows.filter(row => row.form === null).length,
      literalUnderscoreTokenCount: 0
    });
  }
  if (complete.length !== 1 || complete[0].ambiguous) {
    return Object.freeze({
      status: "ambiguous",
      literalSurfaceRowIndexes: Object.freeze([]),
      unavailableSurfaceFormTokenCount: surfaceRows.filter(row => row.form === null).length,
      literalUnderscoreTokenCount: 0
    });
  }

  const literalSurfaceRowIndexes = [];
  let placeholderIndex = 0;
  let unavailableSurfaceFormTokenCount = 0;
  for (let rowIndex = 0; rowIndex < surfaceRows.length; rowIndex++) {
    if (surfaceRows[rowIndex].form !== null) continue;
    if (complete[0].decisions[placeholderIndex] === "L") literalSurfaceRowIndexes.push(rowIndex);
    else unavailableSurfaceFormTokenCount++;
    placeholderIndex++;
  }
  return Object.freeze({
    status: "exact",
    literalSurfaceRowIndexes: Object.freeze(literalSurfaceRowIndexes),
    unavailableSurfaceFormTokenCount,
    literalUnderscoreTokenCount: literalSurfaceRowIndexes.length
  });
}

export function parseConlluSentence(lines, options = {}) {
  if (!Array.isArray(lines) || lines.length === 0 ||
      !lines.every(line => typeof line === "string")) {
    throw inputError("invalid-sentence-lines", "Se requiere una lista no vacía de líneas CoNLL-U.");
  }
  const maxLines = options.maxSentenceLines ?? DEFAULT_CONLLU_MAX_SENTENCE_LINES;
  const maxTokens = options.maxTokensPerSentence ?? DEFAULT_CONLLU_MAX_TOKENS_PER_SENTENCE;
  if (!Number.isSafeInteger(maxLines) || maxLines < 1 || maxLines > MAX_CONLLU_SENTENCE_LINES ||
      !Number.isSafeInteger(maxTokens) || maxTokens < 1 || maxTokens > MAX_CONLLU_TOKENS_PER_SENTENCE) {
    throw inputError("invalid-reader-limits", "Los límites del lector CoNLL-U están fuera del rango permitido.");
  }
  if (lines.length > maxLines) {
    throw inputError("sentence-line-budget-exceeded", "La oración CoNLL-U supera el máximo de líneas.");
  }
  const metadata = parseMetadata(lines);
  const wordRows = [];
  const multiwordTokens = [];
  let previousId = 0;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (line.length === 0 || line.startsWith("#")) continue;
    const token = parseTokenLine(line, index + 1);
    if (token === null) continue;
    if (token.kind === "multiword") {
      multiwordTokens.push(token);
      continue;
    }
    if (token.id <= previousId) {
      throw inputError("non-monotonic-token-id", "Los IDs de tokens deben crecer estrictamente.", index + 1);
    }
    previousId = token.id;
    wordRows.push(token);
    if (wordRows.length > maxTokens) {
      throw inputError("token-budget-exceeded", "La oración CoNLL-U supera el máximo de tokens.");
    }
  }
  if (wordRows.length === 0) {
    throw inputError("empty-token-list", "La oración CoNLL-U no contiene palabras sintácticas.");
  }

  // Integer-ID rows are the syntactic words used for training; range rows
  // are their surface forms and are used only for reconstructing # text.
  const wordIds = new Set(wordRows.map(token => token.id));
  const sortedRanges = [...multiwordTokens].sort((a, b) => a.id - b.id);
  const coveredWordIds = new Set();
  let previousRangeEnd = 0;
  for (const range of sortedRanges) {
    if (range.id <= previousRangeEnd || range.endId - range.id + 1 > maxTokens) {
      throw inputError("overlapping-multiword-range", "Los rangos multiword no pueden solaparse ni superar el presupuesto de tokens.");
    }
    for (let id = range.id; id <= range.endId; id++) {
      if (!wordIds.has(id)) {
        throw inputError("multiword-range-missing-word", "Cada ID de un rango multiword debe tener su fila de palabra.");
      }
      coveredWordIds.add(id);
    }
    previousRangeEnd = range.endId;
  }

  const surfaceRows = [...sortedRanges];
  for (const word of wordRows) {
    if (!coveredWordIds.has(word.id)) surfaceRows.push(word);
  }
  surfaceRows.sort((a, b) => a.id - b.id);
  const reconstruction = resolveSurfaceRows(surfaceRows, metadata.text);
  const literalSurfaceRowIndexes = new Set(reconstruction.literalSurfaceRowIndexes);
  const wordToSurfaceIndex = new Map();
  for (let index = 0; index < surfaceRows.length; index++) {
    if (surfaceRows[index].kind === "word") wordToSurfaceIndex.set(surfaceRows[index].id, index);
  }

  const tokens = [];
  let unavailableFormTokenCount = 0;
  for (const word of wordRows) {
    if (word.form !== null) {
      tokens.push(word);
      continue;
    }
    const surfaceIndex = wordToSurfaceIndex.get(word.id);
    const literalUnderscore = reconstruction.status === "exact" &&
      surfaceIndex !== undefined && literalSurfaceRowIndexes.has(surfaceIndex);
    if (literalUnderscore) tokens.push(Object.freeze({ ...word, form: "_" }));
    else unavailableFormTokenCount++;
  }
  const surfaceTokenCount = reconstruction.status === "exact"
    ? surfaceRows.length - reconstruction.unavailableSurfaceFormTokenCount
    : surfaceRows.filter(row => row.form !== null).length;
  return Object.freeze({
    schemaVersion: CONLLU_WORD_READER_SCHEMA_VERSION,
    sentenceId: metadata.sentenceId,
    text: metadata.text,
    tokens: Object.freeze(tokens),
    tokenCount: wordRows.length,
    surfaceTokenCount,
    multiwordTokenCount: multiwordTokens.length,
    unavailableFormTokenCount,
    unavailableSurfaceFormTokenCount: reconstruction.unavailableSurfaceFormTokenCount,
    literalUnderscoreTokenCount: reconstruction.literalUnderscoreTokenCount,
    reconstructedText: reconstruction.status === "exact" ? metadata.text : null,
    reconstructionExact: reconstruction.status === "exact",
    reconstructionAmbiguous: reconstruction.status === "ambiguous"
  });
}

/** Streams complete CoNLL-U sentences from an async iterable of UTF-8 lines. */
export async function* iterateConlluSentences(lines, options = {}) {
  if (lines === null || lines === undefined || typeof lines[Symbol.asyncIterator] !== "function") {
    throw inputError("invalid-line-stream", "Se requiere un flujo async iterable de líneas CoNLL-U.");
  }
  let sentenceLines = [];
  for await (const line of lines) {
    if (typeof line !== "string") {
      throw inputError("invalid-line-type", "El flujo CoNLL-U debe producir cadenas.");
    }
    if (line.length === 0) {
      if (sentenceLines.length > 0) {
        yield parseConlluSentence(sentenceLines, options);
        sentenceLines = [];
      }
      continue;
    }
    sentenceLines.push(line);
    if (sentenceLines.length > (options.maxSentenceLines ?? DEFAULT_CONLLU_MAX_SENTENCE_LINES)) {
      throw inputError("sentence-line-budget-exceeded", "La oración CoNLL-U supera el máximo de líneas.");
    }
  }
  if (sentenceLines.length > 0) {
    yield parseConlluSentence(sentenceLines, options);
  }
}
