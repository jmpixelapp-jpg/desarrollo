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

export interface NarrativeNeuralWorkSupportSummary {
  readonly totalWorks:number;
  readonly positiveWorks:number;
  readonly negativeWorks:number;
}

/**
 * Counts independent source works rather than examples. Multiple weak-evidence
 * windows from one document must never inflate the apparent number of
 * independent positive or negative observations.
 */
export function summarizeNarrativeNeuralWorkSupport(
  rows:readonly {task:string;label:string;provenance:{sourceId:string;workId:string;release:string}}[]
):Readonly<Record<string,NarrativeNeuralWorkSupportSummary>>{
  if(!Array.isArray(rows))throw new TypeError("Las filas de soporte por obra deben ser un arreglo.");
  const groups=new Map<string,{all:Set<string>;positive:Set<string>;negative:Set<string>}>();
  for(const row of rows){
    if(!row||typeof row.task!=="string"||row.task.trim().length===0||
      typeof row.label!=="string"||row.label.trim().length===0||
      !row.provenance||typeof row.provenance.sourceId!=="string"||row.provenance.sourceId.trim().length===0||
      typeof row.provenance.workId!=="string"||row.provenance.workId.trim().length===0||
      typeof row.provenance.release!=="string"||row.provenance.release.trim().length===0){
      throw new TypeError("Cada fila requiere tarea, etiqueta y procedencia sourceId/workId/release válidos.");
    }
    const identity=JSON.stringify([row.provenance.sourceId,row.provenance.workId,row.provenance.release]);
    const group=groups.get(row.task)??{all:new Set<string>(),positive:new Set<string>(),negative:new Set<string>()};
    group.all.add(identity);
    if(row.label==="signal-present")group.positive.add(identity);
    if(row.label==="signal-absent")group.negative.add(identity);
    groups.set(row.task,group);
  }
  return Object.freeze(Object.fromEntries([...groups.entries()].sort(([a],[b])=>a.localeCompare(b))
    .map(([task,group])=>[task,Object.freeze({
      totalWorks:group.all.size,positiveWorks:group.positive.size,negativeWorks:group.negative.size
    })])));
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
  const expectedPrevalence=metrics.positiveSupport/metrics.examples;
  const expectedPositiveF1=metrics.positivePrecision+metrics.positiveRecall===0?0:
    2*metrics.positivePrecision*metrics.positiveRecall/
      (metrics.positivePrecision+metrics.positiveRecall);
  // The diagnostic consumes aggregate metrics emitted by multiple runners.
  // Validate the internal arithmetic as well as each field's range, so a
  // malformed report cannot manufacture a positive-lift or significance claim.
  if(Math.abs(metrics.positivePrevalence-expectedPrevalence)>1e-6||
    Math.abs(metrics.positiveF1-expectedPositiveF1)>1e-6){
    throw new TypeError("La prevalencia o F1 positivo no concuerda con el soporte y las métricas de clase.");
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
