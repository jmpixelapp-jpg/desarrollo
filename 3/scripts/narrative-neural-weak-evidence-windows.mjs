/**
 * Training-only weak-evidence windows.
 * Calibration/test remain document-level; labels remain weak and rights-scoped.
 */
export function augmentTrainingExamplesWithWeakEvidenceWindows(examples, options = {}) {
  if (!Array.isArray(examples) || examples.length === 0) throw new TypeError("Se requieren ejemplos narrativos.");
  const windowChars = options.windowChars ?? 480;
  const stride = options.stride ?? 240;
  const maxWindowsPerExample = options.maxWindowsPerExample ?? 2;
  const maxWindowsPerExternalExample = options.maxWindowsPerExternalExample ?? 1;
  const externalTaskAllowlist = options.externalTaskAllowlist ??
    ["character", "memory", "event", "causal", "coherence"];
  const allTasks = new Set(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"]);
  const signalDetector = options.signalDetector;
  if (!Number.isSafeInteger(windowChars) || windowChars < 64 ||
      !Number.isSafeInteger(stride) || stride < 1 || stride > windowChars ||
      !Number.isSafeInteger(maxWindowsPerExample) || maxWindowsPerExample < 1 || maxWindowsPerExample > 8 ||
      !Number.isSafeInteger(maxWindowsPerExternalExample) || maxWindowsPerExternalExample < 1 ||
      maxWindowsPerExternalExample > 4 ||
      !Array.isArray(externalTaskAllowlist) || externalTaskAllowlist.length === 0 ||
      new Set(externalTaskAllowlist).size !== externalTaskAllowlist.length ||
      externalTaskAllowlist.some(task => typeof task !== "string" || !allTasks.has(task)) ||
      typeof signalDetector !== "function") {
    throw new RangeError("Configuración de ventanas de evidencia inválida.");
  }
  const ids = new Set();
  for (const example of examples) {
    if (!example || typeof example.id !== "string" || !example.id || ids.has(example.id)) {
      throw new TypeError("Los ejemplos de entrada deben tener IDs únicos.");
    }
    ids.add(example.id);
  }
  const isRightsReviewedExternalWeakTrain = example =>
    example.provenance?.origin === "external-corpus" &&
    example.provenance?.split === "train" &&
    example.annotationProvenance?.status === "weak" &&
    example.annotationProvenance?.rightsVerified === true &&
    typeof example.annotationProvenance?.rightsEvidenceUrl === "string" &&
    example.annotationProvenance.rightsEvidenceUrl.startsWith("https://") &&
    /^[0-9a-f]{64}$/iu.test(example.rightsManifest?.checksumSha256 ?? "") &&
    example.rightsManifest?.permissions?.training === true &&
    Array.isArray(example.rightsManifest?.rightsLayers) &&
    example.rightsManifest.rightsLayers.length >= 4 &&
    example.continuity?.continuityId === example.provenance?.workId &&
    Number.isSafeInteger(example.continuity?.sequenceIndex) &&
    Number.isSafeInteger(example.continuity?.sequenceOffset);
  const externalOffsetTexts = new Map();
  for (const example of examples) {
    if (example.provenance?.origin !== "external-corpus" ||
        !Number.isSafeInteger(example.continuity?.sequenceOffset)) continue;
    const key = JSON.stringify([
      example.provenance.workId,
      example.continuity.sequenceIndex,
      example.continuity.sequenceOffset
    ]);
    const prior = externalOffsetTexts.get(key);
    if (prior !== undefined && prior !== example.text) {
      throw new TypeError("Los spans externos de origen ya contienen offsets duplicados.");
    }
    externalOffsetTexts.set(key, example.text);
  }
  const output = [];
  const byTask = Object.create(null);
  const byOrigin = Object.create(null);
  const byTaskAndOrigin = Object.create(null);
  let addedExamples = 0;
  for (const example of examples) {
    output.push(example);
    const origin = example.provenance?.origin;
    const isProjectOriginal = origin === "project-original";
    const isExternalWeak = isRightsReviewedExternalWeakTrain(example);
    if (isExternalWeak && !externalTaskAllowlist.includes(example.task)) continue;
    if ((!isProjectOriginal && !isExternalWeak) ||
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
      // Normalize each derived window while preserving its original source offset.
      const normalizedSlice = text.slice(safeStart, end).normalize("NFC");
      const leadingTrim = normalizedSlice.match(/^\s*/u)?.[0].length ?? 0;
      const windowText = normalizedSlice.trim();
      if (seen.has(windowText) || !signalDetector(example.task, windowText)) continue;
      seen.add(windowText);
      const sourceStartOffset = safeStart + leadingTrim;
      if (isExternalWeak) {
        const sourceOffset = example.continuity.sequenceOffset + sourceStartOffset;
        if (!Number.isSafeInteger(sourceOffset) || sourceOffset < 0) continue;
        const offsetKey = JSON.stringify([
          example.provenance.workId,
          example.continuity.sequenceIndex,
          sourceOffset
        ]);
        const existingText = externalOffsetTexts.get(offsetKey);
        // The original full span already owns its starting offset. Never
        // attach a different substring to that same source position.
        if (existingText !== undefined && existingText !== windowText) continue;
        externalOffsetTexts.set(offsetKey, windowText);
      }
      candidates.push({
        text: windowText,
        sourceStartOffset,
        sourceEndOffset: end
      });
    }
    if (!candidates.length) continue;
    const cap = isExternalWeak ? maxWindowsPerExternalExample : maxWindowsPerExample;
    const selected = candidates.length <= cap
      ? candidates
      : Array.from({ length: cap }, (_, index) =>
          candidates[Math.floor(index * (candidates.length - 1) / Math.max(1, cap - 1))]
        ).filter((value, index, all) => all.findIndex(item => item.text === value.text) === index);
    let ordinal = 0;
    for (const candidate of selected) {
      const id = example.id + ":weak-window:" + (++ordinal);
      if (ids.has(id)) throw new TypeError("ID de ventana duplicado: " + id);
      ids.add(id);
      const continuity = example.continuity &&
        Number.isSafeInteger(example.continuity.sequenceOffset)
        ? Object.freeze({
            ...example.continuity,
            sequenceOffset: example.continuity.sequenceOffset + candidate.sourceStartOffset
          })
        : example.continuity;
      output.push(Object.freeze({
        ...example,
        id,
        text: candidate.text,
        ...(continuity ? { continuity } : {}),
        weakEvidenceWindow: Object.freeze({
          sourceExampleId: example.id,
          sourceStartOffset: candidate.sourceStartOffset,
          sourceEndOffset: candidate.sourceEndOffset,
          normalization: "NFC",
          method: "rights-scoped-local-cue-window-v2"
        })
      }));
      addedExamples += 1;
      byTask[example.task] = (byTask[example.task] ?? 0) + 1;
      byOrigin[origin] = (byOrigin[origin] ?? 0) + 1;
      const taskOrigins = byTaskAndOrigin[example.task] ?? Object.create(null);
      taskOrigins[origin] = (taskOrigins[origin] ?? 0) + 1;
      byTaskAndOrigin[example.task] = taskOrigins;
    }
  }
  return Object.freeze({
    examples: Object.freeze(output),
    addedExamples,
    byTask: Object.freeze({ ...byTask }),
    byOrigin: Object.freeze({ ...byOrigin }),
    byTaskAndOrigin: Object.freeze(Object.fromEntries(
      Object.entries(byTaskAndOrigin).map(([task, origins]) => [task, Object.freeze({ ...origins })])
    )),
    policy: Object.freeze({
      windowChars, stride, maxWindowsPerExample, maxWindowsPerExternalExample,
      externalTaskAllowlist: Object.freeze([...externalTaskAllowlist]),
      scope: "positive-train-only-project-original-and-rights-reviewed-external-weak-label",
      externalEligibility: "weak annotation provenance + verified training rights + source checksum + per-work continuity",
      normalization: "NFC",
      sourceOffsetsPreserved: true,
      calibrationAndTestModified: false,
      labelsRemainWeak: true
    })
  });
}
