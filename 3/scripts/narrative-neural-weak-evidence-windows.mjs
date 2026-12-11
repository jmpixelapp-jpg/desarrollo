/**
 * Training-only evidence windows derived from project-original writing.
 * Character windows preserve broad context; sentence windows localize the
 * weakly detected evidence with adjacent context. Calibration/test are never
 * modified and labels remain weak (never gold).
 */
export function augmentTrainingExamplesWithWeakEvidenceWindows(examples, options = {}) {
  if (!Array.isArray(examples) || examples.length === 0) throw new TypeError("Se requieren ejemplos narrativos.");
  const windowChars = options.windowChars ?? 480;
  const stride = options.stride ?? 240;
  const maxWindowsPerExample = options.maxWindowsPerExample ?? 2;
  const maxSentenceWindowsPerExample = options.maxSentenceWindowsPerExample ?? 2;
  const maxSentenceWindowChars = options.maxSentenceWindowChars ?? 1600;
  const signalDetector = options.signalDetector;
  if (!Number.isSafeInteger(windowChars) || windowChars < 64 ||
      !Number.isSafeInteger(stride) || stride < 1 || stride > windowChars ||
      !Number.isSafeInteger(maxWindowsPerExample) || maxWindowsPerExample < 1 || maxWindowsPerExample > 8 ||
      !Number.isSafeInteger(maxSentenceWindowsPerExample) || maxSentenceWindowsPerExample < 0 || maxSentenceWindowsPerExample > 4 ||
      !Number.isSafeInteger(maxSentenceWindowChars) || maxSentenceWindowChars < 256 || maxSentenceWindowChars > 4096 ||
      typeof signalDetector !== "function") throw new RangeError("Configuración de ventanas de evidencia inválida.");
  const ids = new Set();
  for (const example of examples) {
    if (!example || typeof example.id !== "string" || !example.id || ids.has(example.id)) {
      throw new TypeError("Los ejemplos de entrada deben tener IDs únicos.");
    }
    ids.add(example.id);
  }
  const output = [];
  const byTask = Object.create(null);
  let addedExamples = 0;
  for (const example of examples) {
    output.push(example);
    if (example.provenance?.origin !== "project-original" ||
        example.provenance?.split !== "train" ||
        example.label !== "signal-present" ||
        typeof example.text !== "string") continue;
    const text = example.text;
    const seen = new Set([text.normalize("NFC").trim()]);
    let ordinal = 0;
    const append = (candidate, kind) => {
      const windowText = candidate.normalize("NFC").trim();
      if (!windowText || seen.has(windowText) || !signalDetector(example.task, windowText)) return false;
      seen.add(windowText);
      const id = example.id + ":weak-window:" + kind + ":" + (++ordinal);
      if (ids.has(id)) throw new TypeError("ID de ventana duplicado: " + id);
      ids.add(id);
      output.push(Object.freeze({ ...example, id, text: windowText }));
      addedExamples += 1;
      byTask[example.task] = (byTask[example.task] ?? 0) + 1;
      return true;
    };

    // Broad character windows are retained as a control for long documents.
    if (text.length > windowChars && maxWindowsPerExample > 0) {
      const maxStart = text.length - windowChars;
      const starts = [];
      for (let start = 0; start <= maxStart; start += stride) starts.push(start);
      if (starts.at(-1) !== maxStart) starts.push(maxStart);
      const candidates = [];
      for (const start of starts) {
        let end = start + windowChars;
        let safeStart = start;
        if (safeStart > 0 && safeStart < text.length) {
          const code = text.charCodeAt(safeStart);
          if (code >= 0xdc00 && code <= 0xdfff) safeStart -= 1;
        }
        if (end > 0 && end < text.length) {
          const code = text.charCodeAt(end - 1);
          if (code >= 0xd800 && code <= 0xdbff) end += 1;
        }
        const candidate = text.slice(safeStart, end).normalize("NFC").trim();
        if (!seen.has(candidate) && signalDetector(example.task, candidate)) candidates.push(candidate);
      }
      const selected = candidates.length <= maxWindowsPerExample
        ? candidates
        : Array.from({ length: maxWindowsPerExample }, (_, index) =>
            candidates[Math.floor(index * (candidates.length - 1) / Math.max(1, maxWindowsPerExample - 1))]
          ).filter((value, index, all) => all.indexOf(value) === index);
      for (const candidate of selected) append(candidate, "char");
    }

    // Localize evidence to its sentence plus one neighboring sentence on each
    // side. This keeps arguments/participants close to causal, memory and
    // reference cues instead of asking the model to classify a whole essay.
    if (maxSentenceWindowsPerExample > 0) {
      let sentences;
      try {
        const segmenter = new Intl.Segmenter(example.variant, { granularity: "sentence" });
        sentences = Array.from(segmenter.segment(text), part => part.segment.trim()).filter(Boolean);
      } catch {
        sentences = (text.match(/[^.!?。！？؟]+[.!?。！？؟]?/gu) ?? []).map(value => value.trim()).filter(Boolean);
      }
      const candidates = [];
      for (let index = 0; index < sentences.length; index += 1) {
        if (!signalDetector(example.task, sentences[index])) continue;
        const candidate = sentences.slice(Math.max(0, index - 1), Math.min(sentences.length, index + 2)).join(" ");
        if (candidate.length <= maxSentenceWindowChars && !seen.has(candidate.normalize("NFC").trim())) {
          candidates.push(candidate);
        }
      }
      const unique = [...new Set(candidates)];
      const selected = unique.length <= maxSentenceWindowsPerExample
        ? unique
        : Array.from({ length: maxSentenceWindowsPerExample }, (_, index) =>
            unique[Math.floor(index * (unique.length - 1) / Math.max(1, maxSentenceWindowsPerExample - 1))]
          ).filter((value, index, all) => all.indexOf(value) === index);
      for (const candidate of selected) append(candidate, "sentence");
    }
  }
  return Object.freeze({
    examples: Object.freeze(output),
    addedExamples,
    byTask: Object.freeze({ ...byTask }),
    policy: Object.freeze({
      windowChars, stride, maxWindowsPerExample, maxSentenceWindowsPerExample, maxSentenceWindowChars,
      scope: "project-original-positive-train-only",
      normalization: "NFC",
      sentenceContext: "target-sentence-plus-one-neighbor-on-each-side",
      calibrationAndTestModified: false,
      labelsRemainWeak: true
    })
  });
}
