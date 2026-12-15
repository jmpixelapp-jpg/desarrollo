/**
 * Safe, structured epoch telemetry for DATA-30 neural training.
 * Checkpoints expose nextEpoch as the first epoch that would run on resume;
 * therefore nextEpoch=1 means epoch 1 has just completed and is valid.
 */
export function createNeuralTrainingEpochEvent(phase, checkpoint) {
  if (typeof phase !== "string" || !/^[a-z0-9][a-z0-9._-]{0,127}$/iu.test(phase)) {
    throw new TypeError("DATA-30 epoch telemetry requires a safe phase identifier.");
  }
  const completedEpoch = checkpoint?.nextEpoch;
  if (!Number.isSafeInteger(completedEpoch) || completedEpoch < 1) {
    throw new TypeError("DATA-30 epoch telemetry requires a completed epoch checkpoint.");
  }
  const checkpointId = checkpoint?.checkpointId;
  if (checkpointId !== undefined &&
      (typeof checkpointId !== "string" || !/^[a-z0-9][a-z0-9._-]{0,127}$/iu.test(checkpointId))) {
    throw new TypeError("DATA-30 epoch telemetry received an invalid checkpoint identifier.");
  }
  return {
    event: "data30-training-epoch",
    phase,
    completedEpoch,
    nextEpoch: completedEpoch + 1,
    checkpointSaved: true,
    ...(checkpointId === undefined ? {} : { checkpointId }),
    ...(typeof checkpoint?.modelType === "string" ? { modelType: checkpoint.modelType } : {})
  };
}
