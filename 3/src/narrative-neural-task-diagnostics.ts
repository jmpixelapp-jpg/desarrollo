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
  readonly balancedAccuracyLower95Approx:number;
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
  const negativeSupport=metrics.examples-metrics.positiveSupport;
  const negativeRecall=2*metrics.balancedAccuracy-metrics.positiveRecall;
  if(negativeRecall < -1e-9 || negativeRecall > 1+1e-9){
    throw new TypeError("La exactitud balanceada no concuerda con el recall de ambas clases.");
  }
  const positiveSignalDetected=metrics.positiveSupport>0&&negativeSupport>0&&
    metrics.positivePrecision>metrics.positivePrevalence&&metrics.positiveRecall>0;
  // Delta-method 95% lower bound for balanced accuracy. Requiring its lower
  // bound, rather than a point estimate barely above 0.5, prevents tiny
  // samples and near-chance effects from being described as signal.
  const specificity=Math.max(0,Math.min(1,negativeRecall));
  const standardError=metrics.positiveSupport>0&&negativeSupport>0
    ? Math.sqrt(
      metrics.positiveRecall*(1-metrics.positiveRecall)/metrics.positiveSupport+
      specificity*(1-specificity)/negativeSupport
    )/2
    : 0.5;
  const balancedAccuracyLower95Approx=Math.max(0,metrics.balancedAccuracy-1.96*standardError);
  const balancedAccuracyAboveChance=balancedAccuracyLower95Approx>0.5;
  const status:NarrativeNeuralTaskDiagnosticStatus=positiveSignalDetected
    ? balancedAccuracyAboveChance?"weak-label-signal-above-chance":"weak-label-positive-lift-only"
    :"no-reliable-positive-signal";
  const interpretation=status==="weak-label-signal-above-chance"
    ?"La cota inferior aproximada del 95% de exactitud balanceada supera el azar frente a etiquetas débiles; requiere validación humana independiente."
    :status==="weak-label-positive-lift-only"
      ?"Hay lift positivo, pero la evidencia estadística de exactitud balanceada superior al azar es insuficiente."
      :"No se observa discriminación positiva fiable frente a la prevalencia de etiquetas débiles.";
  return Object.freeze({
    status,positiveSignalDetected,balancedAccuracyAboveChance,balancedAccuracyLower95Approx,
    positivePrecisionLift:metrics.precisionLift,positiveRecall:metrics.positiveRecall,
    positiveF1:metrics.positiveF1,labelQuality:"weak-label",humanGoldValidated:false,
    productionEligible:false,interpretation
  });
}
