/**
 * Selects the largest narrative token window that fits the bounded RNN
 * training budget. This keeps long-range context from shrinking silently
 * when additional, rights-reviewed train-only examples are admitted.
 */
export interface NarrativeNeuralTrainingWindowBudgetInput {
  readonly trainingExamples: number;
  readonly tokenSize: number;
  readonly hiddenSize: number;
  readonly candidateEpochs: readonly number[];
  readonly maxOperations: number;
  readonly targetMaxTokens?: number;
  readonly minimumMaxTokens?: number;
}

export function calculateNarrativeNeuralTrainingMaxTokens(
  input: NarrativeNeuralTrainingWindowBudgetInput
): number {
  const positiveInteger = (value: number): boolean =>
    Number.isSafeInteger(value) && value > 0;
  if (!input || typeof input !== "object" ||
      !positiveInteger(input.trainingExamples) ||
      !positiveInteger(input.tokenSize) ||
      !positiveInteger(input.hiddenSize) ||
      !positiveInteger(input.maxOperations) ||
      !Array.isArray(input.candidateEpochs) ||
      input.candidateEpochs.length === 0 ||
      !input.candidateEpochs.every(positiveInteger)) {
    throw new TypeError("Parámetros de presupuesto neuronal inválidos.");
  }
  const targetMaxTokens = input.targetMaxTokens ?? 96;
  const minimumMaxTokens = input.minimumMaxTokens ?? 32;
  if (!positiveInteger(targetMaxTokens) || !positiveInteger(minimumMaxTokens) ||
      minimumMaxTokens > targetMaxTokens) {
    throw new RangeError("Ventana de contexto objetivo inválida.");
  }
  const totalEpochs = input.candidateEpochs.reduce((sum, value) => sum + value, 0);
  if (!positiveInteger(totalEpochs)) {
    throw new RangeError("Épocas acumuladas fuera del rango seguro.");
  }
  // BPTT updates recurrent/input weights plus the sparse lexical residual table.
  // The latter adds another hiddenSize × tokenSize multiply-accumulate per token.
  const operationsPerToken =
    input.trainingExamples * input.hiddenSize *
    (2 * input.tokenSize + input.hiddenSize) * totalEpochs;
  if (!Number.isSafeInteger(operationsPerToken) || operationsPerToken <= 0) {
    throw new RangeError("El coste por token excede el rango entero seguro.");
  }
  const affordableTokens = Math.floor(input.maxOperations / operationsPerToken);
  if (affordableTokens < minimumMaxTokens) {
    throw new RangeError(
      "El corpus combinado excede el presupuesto incluso con una ventana de " +
      minimumMaxTokens + " tokens."
    );
  }
  return Math.min(targetMaxTokens, affordableTokens);
}
