import type { NarrativeEventCandidate, NarrativeSignalReport, NarrativeSignal } from "./narrative-signal-analysis.js";
import { NARRATIVE_SIMULTANEOUS_MARKERS, NARRATIVE_RELATION_TEMPORAL_MARKERS } from "./narrative-signal-analysis.js";

export const NARRATIVE_TEMPORAL_RELATION_CANDIDATES_VERSION = "0.1.0" as const;
export type NarrativeTemporalRelation =
  | "after" | "before" | "sequence-unspecified" | "simultaneous" | "unresolved";
export interface NarrativeTemporalRelationCandidate {
  readonly id: string;
  /** El acontecimiento previo usado como referencia local; no implica orden absoluto. */
  readonly referenceEventId: string;
  /** Todos los acontecimientos anteriores que compiten como referencia local. */
  readonly referenceEventCandidateIds: readonly string[];
  /** La unicidad se refiere solo al contexto previo visible, no a resolución semántica global. */
  readonly referenceSelectionStatus: "unique" | "ambiguous";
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
  /** Relaciones creadas cuya interpretación no alcanza el nivel de candidata. */
  readonly ambiguousRelationCount: number;
  readonly limitations: readonly string[];
}

const CUES: Readonly<Record<NarrativeTemporalRelation, readonly string[]>> = Object.freeze({
  after: Object.freeze([
    "after","afterwards","afterward","later","después","luego de","más tarde","más adelante",
    "après","plus tard","nach","danach","später","после","позже","後で","その後","以后","之后",
    "بعد","لاحقا","بعدا","بعد ذلك","بعداً","بعد ذلك",
    "depois","più tardi","danach","daarna","позже","その後","그 후","बाद में","পরে","اس کے بعد",
    "sonrasında","później","efteråt","پس از آن","setelah itu","sau đó","αργότερα","לאחר מכן",
    "після цього","după aceea","poté","หลังจากนั้น","bagefter","etterpå","அதன் பிறகு","dopo","후에","इसके बाद","এরপর","بعد میں","daha sonra","після цього","αργότερα","אחר כך","пізніше","mai târziu","později","senere","senare","μετά","mai târziu","mais tarde","más tarde","later","senere"
  ]),
  before: Object.freeze([
    "before","earlier","previously","antes","anteriormente","avant","auparavant","vorher",
    "zuvor","до","ранее","前に","之前","قبل","پیش از","पहले","আগে","önce","przed",
    "före","innan","înainte","před","আগে","اس سے پہلے","öncesinde","wcześniej","tidigare","پیش از آن","sebelumnya","trước đó","νωρίτερα","לפני כן","до цього","înainte de","předtím","ก่อนหน้านั้น","før","før det","அதற்கு முன்",
    "prima di","vor","vooraf","раніше","その前に","그 전에","इससे पहले","তার আগে","اس سے پہلے",
    "öncesinde","wcześniej","tidigare","پیش از آن","sebelumnya","trước đó","νωρίτερα","לפני כן",
    "до цього","înainte de","předtím","ก่อนหน้านั้น","før","før det","அதற்கு முன்",
    "prima","precedentemente","prima di","vor","eerder","przedtem","dříve","innan","före",
    "سابقا","سابقاً","قبل ذلك","sebelum itu","trước đây","trước đó","anterior","înainte",
    "पहले","पहले ही","पूर्व में","قبلاً","πριν","קודם לכן","перед тим","ก่อน","tidligere","முன்னர்"
  ]),
  "sequence-unspecified": Object.freeze([
    "then","next","subsequently","entonces","después","luego","ensuite","puis","dann",
    "затем","потом","それから","然后","ثم","پھر","फिर","তারপর","sonra","potem",
    "sedan","då","apoi","ต่อมา","பிறகு","随后","然后","entonces","ensuite","puis","dann","anschließend","затем","потом","それから","então","em seguida","poi","successivamente","ثم","그다음","vervolgens","daarop","फिर","তারপর","এরপর","پھر","ardından","następnie","därefter","سپس","kemudian","lalu","tiếp theo","rồi","έπειτα","ואז","потім","apoi","následně","จากนั้น","derefter","deretter","பின்னர்"
  ]),
  simultaneous: Object.freeze([...new Set(Object.values(NARRATIVE_SIMULTANEOUS_MARKERS).flat())]),
  unresolved: Object.freeze([])
});

function requireCanonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico sin espacios exteriores y de hasta 256 unidades.");
  }
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}
function validEvidence(e: NarrativeEventCandidate["evidence"]): boolean {
  return !!e && typeof e.projectId === "string" && e.projectId.length > 0 &&
    e.projectId === e.projectId.trim() && e.projectId.length <= 256 &&
    typeof e.documentId === "string" && e.documentId.length > 0 &&
    e.documentId === e.documentId.trim() && e.documentId.length <= 256 &&
    Number.isSafeInteger(e.revision) && e.revision >= 0 &&
    Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) &&
    e.start >= 0 && e.end > e.start &&
    typeof e.excerpt === "string" && e.excerpt.length === e.end - e.start &&
    !(e.excerpt.length > 0 && e.excerpt.charCodeAt(0) >= 0xdc00 && e.excerpt.charCodeAt(0) <= 0xdfff) &&
    !(e.excerpt.length > 0 && e.excerpt.charCodeAt(e.excerpt.length - 1) >= 0xd800 &&
      e.excerpt.charCodeAt(e.excerpt.length - 1) <= 0xdbff);
}
function classifyCue(value: string, language: NarrativeSignalReport["language"]): NarrativeTemporalRelation {
  const normalized = value.normalize("NFC").toLocaleLowerCase();
  const languageMarkers = new Set(NARRATIVE_RELATION_TEMPORAL_MARKERS[language]
    .map(cue => cue.normalize("NFC").toLocaleLowerCase()));
  const simultaneousMarkers = new Set(NARRATIVE_SIMULTANEOUS_MARKERS[language]
    .map(cue => cue.normalize("NFC").toLocaleLowerCase()));
  // La extracción incorpora ambos catálogos; la clasificación debe aceptar también
  // los marcadores simultáneos, aunque no formen parte del inventario direccional.
  if (!languageMarkers.has(normalized) && !simultaneousMarkers.has(normalized)) return "unresolved";
  const matches = (Object.keys(CUES) as NarrativeTemporalRelation[])
    .filter(relation => relation !== "unresolved" &&
      CUES[relation].some(cue => cue.normalize("NFC").toLocaleLowerCase() === normalized) &&
      (relation !== "simultaneous" || simultaneousMarkers.has(normalized)));
  if (matches.length === 0) return "unresolved";
  // "después" is context-sensitive in Spanish; retain uncertainty instead of guessing.
  if (language === "es" && normalized === "después") return "unresolved";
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
  if (!report || !Array.isArray(report.eventCandidates) ||
      !Array.isArray(report.signals) || !Array.isArray(report.sentences)) {
    throw new TypeError("Se requiere un informe de señales narrativas válido con oraciones.");
  }
  if (typeof report.language !== "string" ||
      !Object.prototype.hasOwnProperty.call(NARRATIVE_RELATION_TEMPORAL_MARKERS, report.language) ||
      !Object.prototype.hasOwnProperty.call(NARRATIVE_SIMULTANEOUS_MARKERS, report.language)) {
    throw new TypeError("El informe debe declarar uno de los 30 perfiles lingüísticos admitidos.");
  }
  const sentences = new Map<number, NarrativeSignalReport["sentences"][number]>();
  for (const sentence of report.sentences) {
    if (!sentence || !Number.isSafeInteger(sentence.index) || sentence.index < 0 ||
        sentences.has(sentence.index) || !validEvidence(sentence.evidence)) {
      throw new TypeError("El informe contiene oraciones mal formadas o índices duplicados.");
    }
    sentences.set(sentence.index, sentence);
  }
  const orderedSentences = [...sentences.values()].sort((a,b) => a.index - b.index);
  for (let i = 1; i < orderedSentences.length; i += 1) {
    if (orderedSentences[i]!.evidence.start < orderedSentences[i - 1]!.evidence.end) {
      throw new RangeError("Las evidencias de oración se solapan o no respetan el orden de sus offsets en el documento.");
    }
  }
  let sentencesTextLength = 0;
  for (const sentence of sentences.values()) {
    if (sentence.evidence.end > sentencesTextLength) sentencesTextLength = sentence.evidence.end;
  }
  const sameSnapshot = (a: NarrativeEventCandidate["evidence"], b: NarrativeEventCandidate["evidence"]) =>
    a.projectId === b.projectId && a.documentId === b.documentId &&
    a.revision === b.revision;
  const snapshotKeys = new Set([...sentences.values()].map(s =>
    JSON.stringify([s.evidence.projectId, s.evidence.documentId, s.evidence.revision])
  ));
  if (snapshotKeys.size > 1) {
    throw new RangeError("Todas las oraciones deben pertenecer al mismo snapshot documental.");
  }
  const matchesText = (e: NarrativeEventCandidate["evidence"]) =>
    validEvidence(e) && e.end <= sentencesTextLength;
  // El informe mantiene cada señal dos veces: en la lista global y en su oración.
  // Se exige identidad estructural para impedir que ambas vistas diverjan.
  const globalSignals = new Map<string, NarrativeSignal>();
  for (const signal of report.signals) {
    if (!signal || typeof signal.id !== "string" || !signal.id.trim() ||
        globalSignals.has(signal.id) || typeof signal.kind !== "string" ||
        typeof signal.value !== "string" || !Number.isSafeInteger(signal.sentenceIndex) ||
        !signal.evidence || !matchesText(signal.evidence)) {
      throw new TypeError("El informe contiene señales globales mal formadas, evidencia no literal respecto a la oración o IDs duplicados.");
    }
    requireCanonicalId(signal.id, "signal.id");
    const sentence = sentences.get(signal.sentenceIndex);
    if (!sentence || !sameSnapshot(signal.evidence, sentence.evidence) ||
        signal.evidence.start < sentence.evidence.start ||
        signal.evidence.end > sentence.evidence.end ||
        splitsSurrogatePair(sentence.evidence.excerpt, signal.evidence.start - sentence.evidence.start) ||
        splitsSurrogatePair(sentence.evidence.excerpt, signal.evidence.end - sentence.evidence.start) ||
        sentence.evidence.excerpt.slice(
          signal.evidence.start - sentence.evidence.start,
          signal.evidence.end - sentence.evidence.start
        ) !== signal.evidence.excerpt ||
        signal.value !== signal.evidence.excerpt) {
      throw new RangeError("La señal global no coincide con su oración y evidencia literal.");
    }
    globalSignals.set(signal.id, signal);
  }
  const sentenceSignalIds = new Set<string>();
  for (const sentence of sentences.values()) {
    if (!Array.isArray(sentence.signals)) {
      throw new TypeError("Cada oración debe contener su lista de señales.");
    }
    for (const localSignal of sentence.signals) {
      const globalSignal = localSignal && globalSignals.get(localSignal.id);
      if (!globalSignal || sentenceSignalIds.has(localSignal.id) ||
          globalSignal.kind !== localSignal.kind ||
          globalSignal.value !== localSignal.value ||
          globalSignal.sentenceIndex !== sentence.index ||
          localSignal.sentenceIndex !== sentence.index ||
          globalSignal.evidence.projectId !== localSignal.evidence?.projectId ||
          globalSignal.evidence.documentId !== localSignal.evidence?.documentId ||
          globalSignal.evidence.revision !== localSignal.evidence?.revision ||
          globalSignal.evidence.start !== localSignal.evidence?.start ||
          globalSignal.evidence.end !== localSignal.evidence?.end ||
          globalSignal.evidence.excerpt !== localSignal.evidence?.excerpt) {
        throw new RangeError("Las señales locales y globales del informe no coinciden.");
      }
      sentenceSignalIds.add(localSignal.id);
    }
  }
  if (sentenceSignalIds.size !== globalSignals.size) {
    throw new RangeError("El informe omite señales en la vista local de sus oraciones.");
  }
  const events = [...report.eventCandidates];
  const bySentence = new Map<number, NarrativeEventCandidate>();
  const eventIds = new Set<string>();
  for (const event of events) {
    if (!event || typeof event.id !== "string" || !event.id.trim() ||
        eventIds.has(event.id) || !Number.isSafeInteger(event.sentenceIndex) ||
        event.sentenceIndex < 0 || !event.evidence ||
        !matchesText(event.evidence) ||
        !["action", "speech", "mixed"].includes(event.kind) ||
        !["candidate", "ambiguous", "hypothetical", "modal", "question"].includes(event.status) ||
        !Array.isArray(event.predicateSignals) ||
        !Array.isArray(event.temporalSignals) ||
        !Array.isArray(event.negationSignals) ||
        !Array.isArray(event.modalitySignals) ||
        !Array.isArray(event.participantReferenceSignals) ||
        !Array.isArray(event.dialogueSignals)) {
      throw new TypeError("Un acontecimiento candidato tiene ID, evidencia, estado, tipo, señales o índice inválido o no coincide con su oración.");
    }
    const sentence = sentences.get(event.sentenceIndex);
    if (!sentence || !sameSnapshot(event.evidence, sentence.evidence) ||
        event.evidence.start !== sentence.evidence.start ||
        event.evidence.end !== sentence.evidence.end ||
        event.evidence.excerpt !== sentence.evidence.excerpt) {
      throw new RangeError("La evidencia del acontecimiento no coincide con su oración fuente.");
    }
    requireCanonicalId(event.id, "event.id");
    const expectedSignalGroups: readonly [readonly NarrativeSignal[], readonly string[]][] = [
      [event.predicateSignals, ["action", "speech"]],
      [event.temporalSignals, ["temporal"]],
      [event.negationSignals, ["negation"]],
      [event.modalitySignals, ["modality"]],
      [event.participantReferenceSignals, ["pronoun"]],
      [event.dialogueSignals, ["dialogue"]]
    ];
    for (const [group, allowedKinds] of expectedSignalGroups) {
      const expected = sentences.get(event.sentenceIndex)!.signals
        .filter(signal => allowedKinds.includes(signal.kind)).map(signal => signal.id);
      const actual = group.map(signal => signal?.id);
      if (actual.length !== expected.length ||
          actual.some((id, index) => id !== expected[index]) ||
          group.some(signal => !signal || typeof signal.id !== "string" || !globalSignals.has(signal.id))) {
        throw new RangeError("Las colecciones de señales del acontecimiento no coinciden con las señales de su oración fuente.");
      }
    }
    eventIds.add(event.id);
    if (bySentence.has(event.sentenceIndex)) {
      throw new RangeError("El informe contiene más de un candidato de acontecimiento por oración.");
    }
    bySentence.set(event.sentenceIndex, event);
  }
  events.sort((a,b) => a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end);
  const temporalSignals = report.signals.filter(signal => signal?.kind === "temporal");
  const signalIds = new Set<string>();
  for (const signal of temporalSignals) {
    if (!signal || typeof signal.id !== "string" || !signal.id.trim() ||
        signalIds.has(signal.id) || typeof signal.value !== "string" ||
        !Number.isSafeInteger(signal.sentenceIndex) || !signal.evidence ||
        !matchesText(signal.evidence)) {
      throw new TypeError("Una señal temporal tiene ID, valor o evidencia inválidos.");
    }
    requireCanonicalId(signal.id, "temporalSignal.id");
    const sentence = sentences.get(signal.sentenceIndex);
    if (!sentence || !sameSnapshot(signal.evidence, sentence.evidence) ||
        signal.evidence.start < sentence.evidence.start ||
        signal.evidence.end > sentence.evidence.end ||
        splitsSurrogatePair(sentence.evidence.excerpt, signal.evidence.start - sentence.evidence.start) ||
        splitsSurrogatePair(sentence.evidence.excerpt, signal.evidence.end - sentence.evidence.start) ||
        sentence.evidence.excerpt.slice(
          signal.evidence.start - sentence.evidence.start,
          signal.evidence.end - sentence.evidence.start
        ) !== signal.evidence.excerpt ||
        signal.value.normalize("NFC").toLocaleLowerCase() !==
          signal.evidence.excerpt.normalize("NFC").toLocaleLowerCase()) {
      throw new RangeError("La señal temporal no coincide literalmente con su oración fuente.");
    }
    signalIds.add(signal.id);
  }
  temporalSignals.sort((a,b) => a.evidence.start - b.evidence.start);
  const relations: NarrativeTemporalRelationCandidate[] = [];
  const eventIdsWithCue = new Set<string>();
  let unresolvedCueCount = 0;
  let ambiguousRelationCount = 0;
  for (const cue of temporalSignals) {
    const current = bySentence.get(cue.sentenceIndex);
    if (!current) {
      // El marcador existe, pero la oración no aporta un acontecimiento al que
      // anclarlo. Contarlo como no resuelto evita ocultar señales sin relación.
      unresolvedCueCount += 1;
      continue;
    }
    eventIdsWithCue.add(current.id);
    const precedingEvents = events.filter(event => event.sentenceIndex < current.sentenceIndex);
    // Se conserva el antecedente más cercano como referencia provisional,
    // pero varios eventos previos impiden tratar esa elección como inequívoca.
    const prior = precedingEvents.at(-1);
    const competingReferenceEvents = precedingEvents.length > 1;
    if (!prior) {
      unresolvedCueCount += 1;
      continue;
    }
    const sentence = sentences.get(cue.sentenceIndex)!;
    const cuesInSentence = temporalSignals.filter(item => item.sentenceIndex === cue.sentenceIndex);
    const cueInsideDialogue = sentence.signals.some(item =>
      item.kind === "dialogue" &&
      item.evidence.start <= cue.evidence.start &&
      item.evidence.end >= cue.evidence.end
    );
    // Varias señales temporales en una oración pueden competir entre sí.
    // Un marcador dentro de diálogo citado expresa palabras de un personaje,
    // no necesariamente la cronología de la voz narrativa.
    const relation = cuesInSentence.length > 1 || cueInsideDialogue
      ? "unresolved" as const
      : classifyCue(cue.value, report.language);
    if (relation === "unresolved") unresolvedCueCount += 1;
    // Una acción negada no se trata como un acontecimiento afirmado.
    // El alcance de la negación puede ser complejo; por eso se conserva el vínculo
    // temporal como ambiguo en vez de descartar la evidencia o confirmar el evento.
    const hasNegatedPredicate = prior.negationSignals.length > 0 ||
      current.negationSignals.length > 0;
    // Una relación temporal no convierte en hechos los predicados hipotéticos,
    // modales o interrogativos. Solo dos candidatos afirmativos pueden producir
    // una relación con estado candidate.
    const isAmbiguous = relation === "unresolved" || relation === "simultaneous" ||
      competingReferenceEvents || prior.status !== "candidate" ||
      current.status !== "candidate" || hasNegatedPredicate;
    if (isAmbiguous) ambiguousRelationCount += 1;
    relations.push(Object.freeze({
      id: "ntr-" + (relations.length + 1),
      referenceEventId: prior.id,
      referenceEventCandidateIds: Object.freeze(precedingEvents.map(event => event.id)),
      referenceSelectionStatus: competingReferenceEvents ? "ambiguous" : "unique",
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
    ambiguousRelationCount,
    limitations: Object.freeze([
      "Solo se proponen relaciones cuando un marcador temporal explícito aparece en una oración con acontecimiento candidato y existe un acontecimiento anterior en el texto.",
      "unresolvedCueCount cuenta marcadores sin relación interpretable; ambiguousRelationCount cuenta relaciones emitidas que conservan una referencia o etiqueta tentativa, pero no alcanzan estado candidate.",
      "La referencia al acontecimiento anterior es local y heurística; el marcador puede referirse a otro pasaje, capítulo, recuerdo o cronología. Se exponen todos los acontecimientos previos como candidatos; si hay varios, el más cercano se conserva solo como referencia provisional y la relación queda ambigua.",
      "Los marcadores ambiguos o con más de una lectura se conservan como unresolved y no se convierten en orden confirmado.",
      "La presencia de negación en cualquiera de los dos acontecimientos mantiene la relación temporal como ambigua; no se interpreta automáticamente el alcance de la negación.",
      "Si el acontecimiento previo o actual es ambiguo, hipotético, modal o interrogativo, la relación temporal nunca recibe estado candidate; se conserva como ambigua sin afirmar la ocurrencia de ninguno de los predicados.",
      "La secuencia narrativa no demuestra causalidad, simultaneidad física ni duración.",
      "No se infieren fechas, intervalos, zonas horarias ni orden absoluto.",
      "El catálogo de marcadores es inicial y no constituye cobertura lingüística validada de los 30 idiomas."
    ])
  });
}
