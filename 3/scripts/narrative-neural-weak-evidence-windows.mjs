/**
 * Training-only weak-evidence window augmentation.
 * Calibration/test stay document-level; weak labels never become gold.
 */
export function augmentTrainingExamplesWithWeakEvidenceWindows(examples, options = {}) {
  if (!Array.isArray(examples) || examples.length === 0) throw new TypeError("Se requieren ejemplos narrativos.");
  const windowChars = options.windowChars ?? 480;
  const stride = options.stride ?? 240;
  const maxWindowsPerExample = options.maxWindowsPerExample ?? 2;
  const maxWindowsPerExampleByTask = options.maxWindowsPerExampleByTask ?? {};
  const maxWindowsPerExampleByOrigin = options.maxWindowsPerExampleByOrigin ?? {};
  const signalDetector = options.signalDetector;
  if (!Number.isSafeInteger(windowChars) || windowChars < 64 ||
      !Number.isSafeInteger(stride) || stride < 1 || stride > windowChars ||
      !Number.isSafeInteger(maxWindowsPerExample) || maxWindowsPerExample < 1 || maxWindowsPerExample > 8 ||
      !maxWindowsPerExampleByTask || typeof maxWindowsPerExampleByTask !== "object" ||
      Array.isArray(maxWindowsPerExampleByTask) ||
      Object.entries(maxWindowsPerExampleByTask).some(([task, cap]) =>
        !["character","memory","event","dialogue","reference","temporal","causal","coherence"].includes(task) ||
        !Number.isSafeInteger(cap) || cap < 1 || cap > 8) ||
      !maxWindowsPerExampleByOrigin || typeof maxWindowsPerExampleByOrigin !== "object" ||
      Array.isArray(maxWindowsPerExampleByOrigin) ||
      Object.entries(maxWindowsPerExampleByOrigin).some(([origin, cap]) =>
        !["project-original","external-corpus"].includes(origin) ||
        !Number.isSafeInteger(cap) || cap < 1 || cap > 8) ||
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
    if (!["project-original","external-corpus"].includes(example.provenance?.origin) ||
        example.provenance?.split !== "train" ||
        example.label !== "signal-present" ||
        typeof example.text !== "string" ||
        example.text.length <= windowChars) continue;
    const text = example.text;
    const maxStart = text.length - windowChars;
    const starts = [];
    for (let start = 0; start <= maxStart; start += stride) starts.push(start);
    if (starts.at(-1) !== maxStart) starts.push(maxStart);
    const candidates = [];
    const seen = new Set();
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
      // Slicing can cut across a canonical combining sequence. Normalize
      // each derived training window to NFC before passing it to the engine.
      const rawWindow = text.slice(safeStart, end);
      const leadingTrim = rawWindow.length - rawWindow.trimStart().length;
      const windowText = rawWindow.normalize("NFC").trim();
      if (seen.has(windowText) || !signalDetector(example.task, windowText)) continue;
      seen.add(windowText);
      candidates.push({
        text: windowText,
        sourceOffsetDelta: safeStart + leadingTrim
      });
    }
    if (!candidates.length) continue;
    const taskWindowCap = maxWindowsPerExampleByTask[example.task] ?? maxWindowsPerExample;
    const originWindowCap = maxWindowsPerExampleByOrigin[example.provenance.origin] ?? taskWindowCap;
    const effectiveWindowCap = Math.min(taskWindowCap, originWindowCap);
    const selected = candidates.length <= effectiveWindowCap
      ? candidates
      : Array.from({ length: effectiveWindowCap }, (_, index) =>
          candidates[Math.floor(index * (candidates.length - 1) / Math.max(1, effectiveWindowCap - 1))]
        ).filter((value, index, all) => all.findIndex(candidate => candidate.text === value.text) === index);
    let ordinal = 0;
    for (const candidate of selected) {
      const id = example.id + ":weak-window:" + (++ordinal);
      if (ids.has(id)) throw new TypeError("ID de ventana duplicado: " + id);
      ids.add(id);
      const continuity = example.continuity?.sequenceOffset === undefined
        ? example.continuity
        : Object.freeze({
            ...example.continuity,
            sequenceOffset: example.continuity.sequenceOffset + candidate.sourceOffsetDelta
          });
      output.push(Object.freeze({ ...example, id, text: candidate.text, ...(continuity ? { continuity } : {}) }));
      addedExamples += 1;
      byTask[example.task] = (byTask[example.task] ?? 0) + 1;
    }
  }
  return Object.freeze({
    examples: Object.freeze(output),
    addedExamples,
    byTask: Object.freeze({ ...byTask }),
    policy: Object.freeze({
      windowChars, stride, maxWindowsPerExample,
      maxWindowsPerExampleByTask: Object.freeze({ ...maxWindowsPerExampleByTask }),
      maxWindowsPerExampleByOrigin: Object.freeze({ ...maxWindowsPerExampleByOrigin }),
      scope: "rights-admitted-train-positive-only",
      normalization: "NFC",
      calibrationAndTestModified: false,
      labelsRemainWeak: true
    })
  });
}
