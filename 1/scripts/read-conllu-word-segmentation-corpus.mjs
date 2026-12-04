#!/usr/bin/env node
/**
 * Small, dependency-free CoNLL-U reader for annotated word-boundary corpora.
 *
 * It keeps sentence text and token forms in memory only. Callers must not
 * persist or print source text. Multiword-token range rows and empty nodes
 * are skipped; integer-ID syntactic words are retained as token boundaries.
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

function parseTokenLine(line, lineNumber) {
  const columns = line.split("\t");
  if (columns.length !== 10) {
    throw inputError("invalid-column-count", "Cada línea CoNLL-U debe tener exactamente 10 columnas.", lineNumber);
  }
  const id = columns[0];
  if (/^\d+-\d+$/u.test(id) || /^\d+\.\d+$/u.test(id)) return null;
  if (!/^\d+$/u.test(id)) {
    throw inputError("invalid-token-id", "El ID del token debe ser entero, rango multiword o nodo vacío.", lineNumber);
  }
  const form = columns[1];
  // CoNLL-U permits "_" when a syntactic word has no available surface form.
  // Count it, but never turn the placeholder into a literal vocabulary item.
  if (form === "_") {
    return Object.freeze({
      id: Number(id),
      form: null,
      spaceAfterNo: false,
      missingForm: true
    });
  }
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
  const misc = columns[9];
  const features = misc === "_" || misc.length === 0 ? [] : misc.split("|");
  return Object.freeze({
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
  const tokens = [];
  let previousId = 0;
  let syntacticTokenCount = 0;
  let unavailableFormTokenCount = 0;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (line.length === 0 || line.startsWith("#")) continue;
    const token = parseTokenLine(line, index + 1);
    if (token === null) continue;
    if (token.id <= previousId) {
      throw inputError("non-monotonic-token-id", "Los IDs de tokens deben crecer estrictamente.", index + 1);
    }
    previousId = token.id;
    syntacticTokenCount++;
    if (token.form === null) {
      unavailableFormTokenCount++;
      continue;
    }
    tokens.push(token);
    if (syntacticTokenCount > maxTokens) {
      throw inputError("token-budget-exceeded", "La oración CoNLL-U supera el máximo de tokens.");
    }
  }
  if (tokens.length === 0) {
    throw inputError("empty-token-list", "La oración CoNLL-U no contiene tokens sintácticos.");
  }

  let reconstructedText = "";
  for (let index = 0; index < tokens.length; index++) {
    if (index > 0 && !tokens[index - 1].spaceAfterNo) reconstructedText += " ";
    reconstructedText += tokens[index].form;
  }
  return Object.freeze({
    schemaVersion: CONLLU_WORD_READER_SCHEMA_VERSION,
    sentenceId: metadata.sentenceId,
    text: metadata.text,
    tokens: Object.freeze(tokens),
    tokenCount: syntacticTokenCount,
    surfaceTokenCount: tokens.length,
    unavailableFormTokenCount,
    reconstructedText,
    reconstructionExact: reconstructedText === metadata.text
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
