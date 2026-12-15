export interface NarrativeNeuralTaskDiagnosticMetrics {
  readonly examples:number;
  readonly positiveSupport:number;
  readonly positivePrevalence:number;
  readonly positivePrecision:number;
  readonly positiveRecall:number;
  readonly positiveF1:number;
  readonly precisionLift:number;
  readonly balancedAccuracy:number;
}

export type NarrativeNeuralTaskDiagnosticStatus =
  | "weak-label-signal-above-chance"
  | "weak-label-positive-lift-only"
  | "no-reliable-positive-signal";

export interface NarrativeNeuralTaskDiagnostic {
  readonly status:NarrativeNeuralTaskDiagnosticStatus;
  readonly positiveSignalDetected:boolean;
  readonly balancedAccuracyAboveChance:boolean;
  readonly positivePrecisionLift:number;
  readonly positiveRecall:number;
  readonly positiveF1:number;
  readonly labelQuality:"weak-label";
  readonly humanGoldValidated:false;
  readonly productionEligible:false;
  readonly interpretation:string;
}

/**
 * Classifies only observable discrimination against weak labels. It is a
 * diagnostic, never a gold-quality or production-readiness decision.
 */
export function diagnoseNarrativeNeuralTask(
  metrics:NarrativeNeuralTaskDiagnosticMetrics
):NarrativeNeuralTaskDiagnostic {
  const unitInterval=(value:number)=>Number.isFinite(value)&&value>=0&&value<=1;
  if(!metrics||!Number.isSafeInteger(metrics.examples)||metrics.examples<=0||
    !Number.isSafeInteger(metrics.positiveSupport)||metrics.positiveSupport<0||
    metrics.positiveSupport>metrics.examples||
    !unitInterval(metrics.positivePrevalence)||
    !unitInterval(metrics.positivePrecision)||
    !unitInterval(metrics.positiveRecall)||
    !unitInterval(metrics.positiveF1)||
    !Number.isFinite(metrics.precisionLift)||metrics.precisionLift < -1||metrics.precisionLift>1||
    Math.abs(metrics.precisionLift-(metrics.positivePrecision-metrics.positivePrevalence))>1e-9||
    !unitInterval(metrics.balancedAccuracy)){
    throw new TypeError("Las métricas de diagnóstico neuronal deben ser finitas y estar dentro de sus rangos.");
  }
  const positiveSignalDetected=metrics.positiveSupport>0&&metrics.positivePrecision>metrics.positivePrevalence&&metrics.positiveRecall>0;
  const balancedAccuracyAboveChance=metrics.balancedAccuracy>0.5;
  const status:NarrativeNeuralTaskDiagnosticStatus=positiveSignalDetected
    ? balancedAccuracyAboveChance?"weak-label-signal-above-chance":"weak-label-positive-lift-only"
    :"no-reliable-positive-signal";
  const interpretation=status==="weak-label-signal-above-chance"
    ?"Señal positiva observable frente a etiquetas débiles y exactitud balanceada superior al azar; requiere validación humana independiente."
    :status==="weak-label-positive-lift-only"
      ?"Lift positivo de precisión, pero sin exactitud balanceada superior al azar; no acredita capacidad robusta."
      :"No se observa discriminación positiva fiable frente a la prevalencia de etiquetas débiles.";
  return Object.freeze({
    status,positiveSignalDetected,balancedAccuracyAboveChance,
    positivePrecisionLift:metrics.precisionLift,positiveRecall:metrics.positiveRecall,
    positiveF1:metrics.positiveF1,labelQuality:"weak-label",humanGoldValidated:false,
    productionEligible:false,interpretation
  });
}
