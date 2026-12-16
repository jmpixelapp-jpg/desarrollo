export interface NarrativeNeuralTaskDiagnosticMetrics {
  readonly examples:number;
  readonly positiveSupport:number;
  readonly positiveTruePositive:number;
  readonly positivePredicted:number;
  readonly negativeSupport:number;
  readonly negativeTruePositive:number;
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
  readonly positivePrecisionLower95:number;
  readonly balancedAccuracyLower95:number;
  readonly confidenceLevel:0.95;
  readonly confidenceMethod:"wilson-exact-confusion-counts-and-99pct-normal-balanced-accuracy";
  readonly positiveRecall:number;
  readonly positiveF1:number;
  readonly labelQuality:"weak-label";
  readonly humanGoldValidated:false;
  readonly productionEligible:false;
  readonly interpretation:string;
}

const Z_95=1.959963984540054;
const Z_BALANCED_99=2.3263478740408408;
const TOLERANCE=1e-8;

function wilsonLowerBound(successes:number,trials:number):number {
  if(trials<=0)return 0;
  const p=successes/trials,z2=Z_95*Z_95;
  const denominator=1+z2/trials;
  const center=p+z2/(2*trials);
  const margin=Z_95*Math.sqrt((p*(1-p)+z2/(4*trials))/trials);
  return Math.max(0,(center-margin)/denominator);
}

/**
 * Conservative 95% diagnostic against weak labels. Positive signal requires
 * both the Wilson lower bound for precision to exceed label prevalence and
 * the approximate lower confidence bound for balanced accuracy to exceed
 * chance. This is not a gold-quality or production-readiness decision.
 */
export function diagnoseNarrativeNeuralTask(
  metrics:NarrativeNeuralTaskDiagnosticMetrics
):NarrativeNeuralTaskDiagnostic {
  const unitInterval=(value:number)=>Number.isFinite(value)&&value>=0&&value<=1;
  if(!metrics||!Number.isSafeInteger(metrics.examples)||metrics.examples<=0||
    !Number.isSafeInteger(metrics.positiveSupport)||metrics.positiveSupport<0||
    metrics.positiveSupport>metrics.examples||
    !Number.isSafeInteger(metrics.positiveTruePositive)||metrics.positiveTruePositive<0||
    metrics.positiveTruePositive>metrics.positiveSupport||
    !Number.isSafeInteger(metrics.positivePredicted)||metrics.positivePredicted<metrics.positiveTruePositive||
    metrics.positivePredicted>metrics.examples||
    !Number.isSafeInteger(metrics.negativeSupport)||metrics.negativeSupport!==metrics.examples-metrics.positiveSupport||
    !Number.isSafeInteger(metrics.negativeTruePositive)||metrics.negativeTruePositive<0||
    metrics.negativeTruePositive>metrics.negativeSupport||
    !unitInterval(metrics.positivePrevalence)||
    !unitInterval(metrics.positivePrecision)||
    !unitInterval(metrics.positiveRecall)||
    !unitInterval(metrics.positiveF1)||
    !Number.isFinite(metrics.precisionLift)||metrics.precisionLift < -1||metrics.precisionLift>1||
    !unitInterval(metrics.balancedAccuracy)){
    throw new TypeError("Las métricas de diagnóstico neuronal deben ser finitas y estar dentro de sus rangos.");
  }
  const expectedPrevalence=metrics.positiveSupport/metrics.examples;
  const expectedPrecision=metrics.positivePredicted===0?0:metrics.positiveTruePositive/metrics.positivePredicted;
  const expectedRecall=metrics.positiveSupport===0?0:metrics.positiveTruePositive/metrics.positiveSupport;
  const negativeRecall=metrics.negativeSupport===0?0:metrics.negativeTruePositive/metrics.negativeSupport;
  const expectedBalancedAccuracy=(expectedRecall+negativeRecall)/2;
  const expectedF1=expectedPrecision+expectedRecall===0?0:
    2*expectedPrecision*expectedRecall/(expectedPrecision+expectedRecall);
  const expectedLift=expectedPrecision-expectedPrevalence;
  if(Math.abs(metrics.positivePrevalence-expectedPrevalence)>TOLERANCE||
    Math.abs(metrics.positivePrecision-expectedPrecision)>TOLERANCE||
    Math.abs(metrics.positiveRecall-expectedRecall)>TOLERANCE||
    Math.abs(metrics.positiveF1-expectedF1)>TOLERANCE||
    Math.abs(metrics.precisionLift-expectedLift)>TOLERANCE||
    Math.abs(metrics.balancedAccuracy-expectedBalancedAccuracy)>TOLERANCE){
    throw new TypeError("Las métricas de diagnóstico neuronal son internamente inconsistentes.");
  }

  const positivePrecisionLower95=wilsonLowerBound(metrics.positiveTruePositive,metrics.positivePredicted);
  const balancedAccuracyStandardError=0.5*Math.sqrt(
    metrics.positiveRecall*(1-metrics.positiveRecall)/Math.max(1,metrics.positiveSupport)+
    negativeRecall*(1-negativeRecall)/Math.max(1,metrics.negativeSupport)
  );
  // Use a 99% one-sided normal lower bound for balanced accuracy, alongside
  // the conservative Wilson lower bound for precision. Bonferroni leaves
  // at least 95% joint coverage for the two required signal conditions.
  const balancedAccuracyLower95=Math.max(
    0,metrics.balancedAccuracy-Z_BALANCED_99*balancedAccuracyStandardError
  );
  const positiveSignalDetected=metrics.positivePredicted>0&&
    positivePrecisionLower95>metrics.positivePrevalence&&metrics.positiveRecall>0;
  const balancedAccuracyAboveChance=balancedAccuracyLower95>0.5;
  const status:NarrativeNeuralTaskDiagnosticStatus=positiveSignalDetected
    ? balancedAccuracyAboveChance?"weak-label-signal-above-chance":"weak-label-positive-lift-only"
    :"no-reliable-positive-signal";
  const interpretation=status==="weak-label-signal-above-chance"
    ?"Los límites inferiores aproximados del 95 % superan la prevalencia positiva y el azar; es una señal diagnóstica frente a etiquetas débiles, no validación humana."
    :status==="weak-label-positive-lift-only"
      ?"La precisión muestra lift conservador frente a la prevalencia, pero la exactitud balanceada no supera el azar con el criterio del 95 %."
      :"No se demuestra una señal positiva fiable con el criterio conservador del 95 %.";
  return Object.freeze({
    status,positiveSignalDetected,balancedAccuracyAboveChance,
    positivePrecisionLift:metrics.precisionLift,positivePrecisionLower95,
    balancedAccuracyLower95,confidenceLevel:0.95,
    confidenceMethod:"wilson-exact-confusion-counts-and-99pct-normal-balanced-accuracy",
    positiveRecall:metrics.positiveRecall,positiveF1:metrics.positiveF1,
    labelQuality:"weak-label",humanGoldValidated:false,productionEligible:false,
    interpretation
  });
}
