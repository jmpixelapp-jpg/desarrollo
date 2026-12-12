/**
 * Parses private narrative JSONL without leaking malformed source records.
 * Diagnostics contain only 1-based line numbers; never echo raw lines or parser errors.
 */
export function parseNarrativeNeuralExternalJsonl(source) {
  if (typeof source !== "string") {
    throw new TypeError("El paquete JSONL debe leerse como texto UTF-8.");
  }

  const examples = [];
  const invalidLineNumbers = [];
  const lines = source.split(/\r?\n/u);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) continue;

    try {
      const parsed = JSON.parse(line);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        invalidLineNumbers.push(index + 1);
        continue;
      }
      examples.push(parsed);
    } catch {
      // Intentionally discard the exception: V8 diagnostics may include source excerpts.
      invalidLineNumbers.push(index + 1);
    }
  }

  return Object.freeze({
    examples: Object.freeze(examples),
    invalidLineCount: invalidLineNumbers.length,
    invalidLineNumberPreview: Object.freeze(invalidLineNumbers.slice(0, 20))
  });
}
