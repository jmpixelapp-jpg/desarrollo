import type { NarrativeEventCandidate, NarrativeSignalReport, NarrativeSignal } from "./narrative-signal-analysis.js";

export const NARRATIVE_TEMPORAL_RELATION_CANDIDATES_VERSION = "0.1.0" as const;
export type NarrativeTemporalRelation =
  | "after" | "before" | "sequence-unspecified" | "simultaneous" | "unresolved";
export interface NarrativeTemporalRelationCandidate {
  readonly id: string;
  /** El acontecimiento previo usado como referencia local; no implica orden absoluto. */
  readonly referenceEventId: string;
  /** El acontecimiento de la oración que contiene el marcador temporal. */
  readonly currentEventId: string;
  readonly relation: NarrativeTemporalRelation;
  readonly status: "candidate" | "ambiguous";
  readonly cue: NarrativeSignal;
  readonly referenceEventEvidence: NarrativeEventCandidate["evidence"];
  readonly currentEventEvidence: NarrativeEventCandidate["evidence"];
}
export interface NarrativeTemporalRelationCandidateReport {
  readonly relations: readonly NarrativeTemporalRelationCandidate[];
  readonly eventsWithTemporalCue: number;
  readonly unresolvedCueCount: number;
  readonly limitations: readonly string[];
}

const CUES: Readonly<Record<NarrativeTemporalRelation, readonly string[]>> = Object.freeze({
  after: Object.freeze([
    "after","afterwards","afterward","later","después","luego de","más tarde","más adelante",
    "après","plus tard","nach","danach","später","после","позже","後で","その後","以后","之后",
    "بعد","لاحقا","بعدا","بعد ذلك","بعداً","بعد ذلك"
  ]),
  before: Object.freeze([
    "before","earlier","previously","antes","anteriormente","avant","auparavant","vorher",
    "zuvor","до","ранее","前に","之前","قبل","پیش از","पहले","আগে","önce","przed",
    "före","innan","înainte","před","ก่อน","முன்"
  ]),
  "sequence-unspecified": Object.freeze([
    "then","next","subsequently","entonces","después","luego","ensuite","puis","dann",
    "затем","потом","それから","然后","ثم","پھر","फिर","তারপর","sonra","potem",
    "sedan","då","apoi","poté","ต่อมา","பிறகு"
  ]),
  simultaneous: Object.freeze([
    "meanwhile","at the same time",
    "mientras tanto","al mismo tiempo","simultáneamente",
    "pendant ce temps","en même temps","simultanément",
    "währenddessen","gleichzeitig","zur gleichen zeit",
    "тем временем","одновременно","в то же время",
    "同時に","その間に","与此同时","同时",
    "في الوقت نفسه","في نفس الوقت","بالتزامن",
    "그동안","동시에",
    "ondertussen","tegelijkertijd","op hetzelfde moment",
    "इस बीच","उसी समय","एक ही समय पर",
    "এদিকে","একই সময়ে",
    "اسی دوران","اسی وقت","ایک ہی وقت میں",
    "bu sırada","aynı zamanda","eşzamanlı olarak",
    "w międzyczasie","w tym samym czasie","jednocześnie",
    "under tiden","samtidigt",
    "در همین حال","همزمان","در همان زمان",
    "sementara itu","pada saat yang sama","bersamaan",
    "trong khi đó","cùng lúc","đồng thời",
    "εν τω μεταξύ","ταυτόχρονα","την ίδια στιγμή",
    "בינתיים","באותו זמן","במקביל",
    "тим часом","одночасно","у той самий час",
    "între timp","în același timp","simultan",
    "mezitím","současně","ve stejnou dobu",
    "ในขณะเดียวกัน","พร้อมกัน","ระหว่างนั้น","ในเวลาเดียวกัน",
    "imens","samtidig","på samme tid",
    "i mellomtiden","samtidig","på samme tid",
    "இதற்கிடையில்","அதே நேரத்தில்","ஒரே நேரத்தில்",
    "enquanto isso","ao mesmo tempo","simultaneamente",
    "nel frattempo","allo stesso tempo","contemporaneamente"
  ]),
  unresolved: Object.freeze([])
});

function classifyCue(value: string): NarrativeTemporalRelation {
  const normalized = value.normalize("NFC").toLocaleLowerCase();
  const matches = (Object.keys(CUES) as NarrativeTemporalRelation[])
    .filter(relation => relation !== "unresolved" &&
      CUES[relation].some(cue => cue.normalize("NFC").toLocaleLowerCase() === normalized));
  if (matches.length === 0) return "unresolved";
  // "después" is context-sensitive in Spanish; retain uncertainty instead of guessing.
  if (normalized === "después") return "unresolved";
  if (matches.length > 1) return "unresolved";
  return matches[0]!;
}

/**
 * Propone relaciones temporales locales usando solo marcadores explícitos.
 * "relation" describe el evento actual respecto al evento de referencia:
 * after = actual posterior; before = actual anterior; simultaneous = coincidencia temporal propuesta.
 * No crea cronologías absolutas ni deduce causalidad.
 */
export function identifyNarrativeTemporalRelationCandidates(
  report: NarrativeSignalReport
): NarrativeTemporalRelationCandidateReport {
  if (!report || !Array.isArray(report.eventCandidates) || !Array.isArray(report.signals)) {
    throw new TypeError("Se requiere un informe de señales narrativas válido.");
  }
  const events = [...report.eventCandidates].sort((a,b) =>
    a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end
  );
  const bySentence = new Map<number, NarrativeEventCandidate>();
  for (const event of events) {
    if (!Number.isSafeInteger(event.sentenceIndex) || event.sentenceIndex < 0 ||
        !event.evidence || !Number.isSafeInteger(event.evidence.start) ||
        !Number.isSafeInteger(event.evidence.end) || event.evidence.end <= event.evidence.start) {
      throw new TypeError("Un acontecimiento candidato tiene evidencia o índice inválido.");
    }
    if (bySentence.has(event.sentenceIndex)) {
      throw new RangeError("El informe contiene más de un candidato de acontecimiento por oración.");
    }
    bySentence.set(event.sentenceIndex, event);
  }
  const temporalSignals = report.signals.filter(signal => signal.kind === "temporal")
    .sort((a,b) => a.evidence.start - b.evidence.start);
  const relations: NarrativeTemporalRelationCandidate[] = [];
  const eventIdsWithCue = new Set<string>();
  let unresolvedCueCount = 0;
  for (const cue of temporalSignals) {
    const current = bySentence.get(cue.sentenceIndex);
    if (!current) continue;
    eventIdsWithCue.add(current.id);
    const prior = events.filter(event => event.sentenceIndex < current.sentenceIndex).at(-1);
    if (!prior) {
      unresolvedCueCount += 1;
      continue;
    }
    const relation = classifyCue(cue.value);
    if (relation === "unresolved") unresolvedCueCount += 1;
    const isAmbiguous = relation === "unresolved" ||
      prior.status === "ambiguous" || current.status === "ambiguous";
    relations.push(Object.freeze({
      id: "ntr-" + (relations.length + 1),
      referenceEventId: prior.id,
      currentEventId: current.id,
      relation,
      status: isAmbiguous ? "ambiguous" : "candidate",
      cue,
      referenceEventEvidence: prior.evidence,
      currentEventEvidence: current.evidence
    }));
  }
  return Object.freeze({
    relations: Object.freeze(relations),
    eventsWithTemporalCue: eventIdsWithCue.size,
    unresolvedCueCount,
    limitations: Object.freeze([
      "Solo se proponen relaciones cuando un marcador temporal explícito aparece en una oración con acontecimiento candidato y existe un acontecimiento anterior en el texto.",
      "La referencia al acontecimiento anterior es local y heurística; el marcador puede referirse a otro pasaje, capítulo, recuerdo o cronología.",
      "Los marcadores ambiguos o con más de una lectura se conservan como unresolved y no se convierten en orden confirmado.",
      "La secuencia narrativa no demuestra causalidad, simultaneidad física ni duración.",
      "No se infieren fechas, intervalos, zonas horarias ni orden absoluto.",
      "El catálogo de marcadores es inicial y no constituye cobertura lingüística validada de los 30 idiomas."
    ])
  });
}
