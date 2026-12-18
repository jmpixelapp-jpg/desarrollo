/**
 * Training-only weak-evidence window augmentation.
 * Calibration/test stay document-level; weak labels never become gold.
 */
export function augmentTrainingExamplesWithWeakEvidenceWindows(examples, options = {}) {
  if (!Array.isArray(examples) || examples.length === 0) throw new TypeError("Se requieren ejemplos narrativos.");
  const windowChars = options.windowChars ?? 480;
  const stride = options.stride ?? 240;
  const maxWindowsPerExample = options.maxWindowsPerExample ?? 2;
  const signalDetector = options.signalDetector;
  if (!Number.isSafeInteger(windowChars) || windowChars < 64 ||
      !Number.isSafeInteger(stride) || stride < 1 || stride > windowChars ||
      !Number.isSafeInteger(maxWindowsPerExample) || maxWindowsPerExample < 1 || maxWindowsPerExample > 8 ||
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
  const skippedByReason = {
    nonProjectOriginal: 0, nonTrainingSplit: 0, nonPositiveLabel: 0,
    invalidText: 0, textNotLongEnough: 0, noLocalWeakSignal: 0
  };
  const diagnosticsByTask = Object.create(null);
  for (const example of examples) {
    output.push(example);
    if (example.provenance?.origin !== "project-original") {
      skippedByReason.nonProjectOriginal += 1; continue;
    }
    if (example.provenance?.split !== "train") {
      skippedByReason.nonTrainingSplit += 1; continue;
    }
    if (example.label !== "signal-present") {
      skippedByReason.nonPositiveLabel += 1; continue;
    }
    if (typeof example.text !== "string") {
      skippedByReason.invalidText += 1; continue;
    }
    if (example.text.length <= windowChars) {
      skippedByReason.textNotLongEnough += 1; continue;
    }
    const taskStats = diagnosticsByTask[example.task] ??= {
      eligibleLongPositiveExamples: 0, candidateWindows: 0,
      signalMatchedWindows: 0, examplesWithoutLocalSignal: 0, addedWindows: 0
    };
    taskStats.eligibleLongPositiveExamples += 1;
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
      const windowText = text.slice(safeStart, end).normalize("NFC").trim();
      if (seen.has(windowText)) continue;
      seen.add(windowText);
      taskStats.candidateWindows += 1;
      if (!signalDetector(example.task, windowText)) continue;
      taskStats.signalMatchedWindows += 1;
      candidates.push(windowText);
    }
    if (!candidates.length) {
      skippedByReason.noLocalWeakSignal += 1;
      taskStats.examplesWithoutLocalSignal += 1;
      continue;
    }
    const selected = candidates.length <= maxWindowsPerExample
      ? candidates
      : Array.from({ length: maxWindowsPerExample }, (_, index) =>
          candidates[Math.floor(index * (candidates.length - 1) / Math.max(1, maxWindowsPerExample - 1))]
        ).filter((value, index, all) => all.indexOf(value) === index);
    let ordinal = 0;
    for (const windowText of selected) {
      const id = example.id + ":weak-window:" + (++ordinal);
      if (ids.has(id)) throw new TypeError("ID de ventana duplicado: " + id);
      ids.add(id);
      // A derived window is an augmentation of one paragraph, not a new
      // ordered narrative span. Keep it outside the continuity graph so its
      // shortened text cannot collide with the source paragraph offset.
      const { continuity: _continuity, ...withoutContinuity } = example;
      output.push(Object.freeze({ ...withoutContinuity, id, text: windowText }));
      addedExamples += 1;
      taskStats.addedWindows += 1;
      byTask[example.task] = (byTask[example.task] ?? 0) + 1;
    }
  }
  return Object.freeze({
    examples: Object.freeze(output),
    addedExamples,
    byTask: Object.freeze({ ...byTask }),
    diagnostics: Object.freeze({
      skippedByReason: Object.freeze({ ...skippedByReason }),
      byTask: Object.freeze(Object.fromEntries(Object.entries(diagnosticsByTask)
        .map(([task, stats]) => [task, Object.freeze({ ...stats })]))),
      interpretation: "Counts explain eligibility and local-signal coverage; they do not create labels or alter calibration/test."
    }),
    policy: Object.freeze({
      windowChars, stride, maxWindowsPerExample,
      scope: "project-original-positive-train-only",
      normalization: "NFC",
      calibrationAndTestModified: false,
      labelsRemainWeak: true
    })
  });
}
