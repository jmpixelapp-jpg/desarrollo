/**
 * Privacy-safe, checkpoint-backed DATA-30 training progress events.
 * These records contain counters only; never include source text or prompts.
 */
export function buildTrainingEpochProgress(phase, checkpoint) {
  if (typeof phase !== "string" || !phase.trim()) throw new TypeError("phase must be a non-empty string.");
  const epoch = checkpoint?.nextEpoch;
  if (!Number.isSafeInteger(epoch) || epoch < 1) {
    throw new Error("El progreso de entrenamiento requiere un checkpoint de época válido.");
  }
  return Object.freeze({
    event: "data30-training-epoch",
    phase,
    completedEpoch: epoch,
    checkpointSaved: true
  });
}

export function buildTrainingStageProgress(phase, training) {
  if (typeof phase !== "string" || !phase.trim()) throw new TypeError("phase must be a non-empty string.");
  const counter = key => Number.isSafeInteger(training?.[key]) && training[key] >= 0
    ? training[key] : null;
  const completedEpochs = counter("completedEpochs") ??
    (Array.isArray(training?.lossByEpoch) ? training.lossByEpoch.length : null);
  return Object.freeze({
    event: "data30-training-stage-complete",
    phase,
    documents: counter("documents"),
    samples: counter("samples"),
    completedEpochs
  });
}

export function reportTrainingEpoch(phase, checkpoint) {
  const event = buildTrainingEpochProgress(phase, checkpoint);
  console.log(JSON.stringify(event));
  return event;
}

export function reportTrainingStage(phase, training) {
  const event = buildTrainingStageProgress(phase, training);
  console.log(JSON.stringify(event));
  return event;
}

/**
 * A reporting defect must never abort model optimization after a checkpoint
 * has been durably saved. Invalid checkpoint metadata is surfaced as a
 * privacy-safe warning; the strict builder remains available for tests.
 */
export function reportTrainingEpochSafely(phase, checkpoint) {
  try {
    return reportTrainingEpoch(phase, checkpoint);
  } catch {
    const safePhase = typeof phase === "string" && /^[a-z0-9-]{1,80}$/u.test(phase)
      ? phase : "unknown";
    const event = Object.freeze({
      event: "data30-training-progress-warning",
      phase: safePhase,
      reason: "invalid-checkpoint-progress-metadata",
      checkpointSaved: true
    });
    console.log(JSON.stringify(event));
    return null;
  }
}
