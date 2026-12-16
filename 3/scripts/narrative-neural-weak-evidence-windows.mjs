/**
 * Training-only weak-evidence window augmentation.
 * Calibration/test stay document-level; weak labels never become gold.
 */
export function augmentTrainingExamplesWithWeakEvidenceWindows(examples, options = {}) {
  if (!Array.isArray(examples) || examples.length === 0) throw new TypeError("Se requieren ejemplos narrativos.");
  const windowChars = options.windowChars ?? 480;
  const stride = options.stride ?? 240;
  const maxWindowsPerExample = options.maxWindowsPerExample ?? 2;
  const taskOverrides = options.taskOverrides ?? {};
  const signalDetector = options.signalDetector;
  if (!Number.isSafeInteger(windowChars) || windowChars < 64 ||
      !Number.isSafeInteger(stride) || stride < 1 || stride > windowChars ||
      !Number.isSafeInteger(maxWindowsPerExample) || maxWindowsPerExample < 1 || maxWindowsPerExample > 8 ||
      !taskOverrides || typeof taskOverrides !== "object" || Array.isArray(taskOverrides) ||
      typeof signalDetector !== "function") throw new RangeError("Configuración de ventanas de evidencia inválida.");
  const normalizedTaskOverrides = Object.create(null);
  for (const [task, override] of Object.entries(taskOverrides)) {
    if (!task || !override || typeof override !== "object" || Array.isArray(override)) {
      throw new RangeError("Anulación de ventana por tarea inválida.");
    }
    const localWindowChars = override.windowChars ?? windowChars;
    const localStride = override.stride ?? stride;
    const localMaxWindows = override.maxWindowsPerExample ?? maxWindowsPerExample;
    if (!Number.isSafeInteger(localWindowChars) || localWindowChars < 64 ||
        !Number.isSafeInteger(localStride) || localStride < 1 || localStride > localWindowChars ||
        !Number.isSafeInteger(localMaxWindows) || localMaxWindows < 1 || localMaxWindows > 8) {
      throw new RangeError("Parámetros de ventana por tarea inválidos: " + task);
    }
    normalizedTaskOverrides[task] = Object.freeze({
      windowChars: localWindowChars,
      stride: localStride,
      maxWindowsPerExample: localMaxWindows
    });
  }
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
    const localOptions = normalizedTaskOverrides[example.task] ?? {
      windowChars, stride, maxWindowsPerExample
    };
    const localWindowChars = localOptions.windowChars;
    const localStride = localOptions.stride;
    const localMaxWindowsPerExample = localOptions.maxWindowsPerExample;
    if (example.provenance?.origin !== "project-original" ||
        example.provenance?.split !== "train" ||
        example.label !== "signal-present" ||
        typeof example.text !== "string" ||
        example.text.length <= localWindowChars) continue;
    const text = example.text;
    const maxStart = text.length - localWindowChars;
    const starts = [];
    for (let start = 0; start <= maxStart; start += localStride) starts.push(start);
    if (starts.at(-1) !== maxStart) starts.push(maxStart);
    const candidates = [];
    const seen = new Set();
    for (const start of starts) {
      let end = start + localWindowChars;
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
      if (seen.has(windowText) || !signalDetector(example.task, windowText)) continue;
      seen.add(windowText);
      candidates.push(windowText);
    }
    if (!candidates.length) continue;
    const selected = candidates.length <= localMaxWindowsPerExample
      ? candidates
      : Array.from({ length: localMaxWindowsPerExample }, (_, index) =>
          candidates[Math.floor(index * (candidates.length - 1) / Math.max(1, localMaxWindowsPerExample - 1))]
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
      byTask[example.task] = (byTask[example.task] ?? 0) + 1;
    }
  }
  return Object.freeze({
    examples: Object.freeze(output),
    addedExamples,
    byTask: Object.freeze({ ...byTask }),
    policy: Object.freeze({
      windowChars, stride, maxWindowsPerExample,
      taskOverrides: Object.freeze({ ...normalizedTaskOverrides }),
      scope: "project-original-positive-train-only",
      normalization: "NFC",
      calibrationAndTestModified: false,
      labelsRemainWeak: true
    })
  });
}
