import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { scanMultilingualConnectiveCandidates } from "./multilingual-connective-candidates.js";
import { proposeMultilingualClauseFragments, type ClauseFragmentCandidate } from "./multilingual-clause-fragment-candidates.js";
import { linkMultilingualVerbalFormsToFragments, type VerbFragmentLink } from "./multilingual-verb-fragment-linker.js";

export const MULTILINGUAL_CAUSAL_FRAGMENT_BRIDGE_VERSION = "0.1.0" as const;
export interface CausalFragmentBridgeCandidate {
  readonly candidateId: string;
  readonly connectiveCandidateId: string;
  readonly connectiveEvidence: TextEvidence;
  readonly leftFragmentEvidence?: TextEvidence;
  readonly rightFragmentEvidence?: TextEvidence;
  readonly leftVerbalFormCandidateIds: readonly string[];
  readonly leftVerbalFormEvidence: readonly TextEvidence[];
  readonly rightVerbalFormCandidateIds: readonly string[];
  readonly rightVerbalFormEvidence: readonly TextEvidence[];
  readonly orientation: "unresolved";
  readonly status: "two-sided-surface-verb-candidates" | "incomplete-fragment-or-verbal-evidence";
  readonly fragmentStatus: ClauseFragmentCandidate["status"];
  readonly connectiveKind: "causal";
  readonly limitations: readonly string[];
}
export interface MultilingualCausalFragmentBridgeReport {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Exclude<DocumentSnapshot["language"], "und">;
  readonly version: typeof MULTILINGUAL_CAUSAL_FRAGMENT_BRIDGE_VERSION;
  readonly candidates: readonly CausalFragmentBridgeCandidate[];
  readonly counts: Readonly<{
    causalConnectiveCandidates: number;
    twoSidedSurfaceVerbCandidates: number;
    incompleteCandidates: number;
    leftVerbalForms: number;
    rightVerbalForms: number;
  }>;
  readonly limitations: readonly string[];
}
function sameSnapshot(a: TextEvidence, s: DocumentSnapshot): boolean {
  return a.projectId === s.projectId && a.documentId === s.documentId &&
    a.revision === s.revision && Number.isSafeInteger(a.start) &&
    Number.isSafeInteger(a.end) && a.start >= 0 && a.end > a.start &&
    a.end <= s.text.length && s.text.slice(a.start, a.end) === a.excerpt;
}
function linksFor(links: readonly VerbFragmentLink[], fragmentId: string, side: "left" | "right"):
  { ids: readonly string[]; evidence: readonly TextEvidence[] } {
  const matching = links.filter(link => link.fragmentCandidateId === fragmentId && link.side === side);
  return {
    ids: Object.freeze(matching.flatMap(link => [...link.verbalCandidateIds])),
    evidence: Object.freeze(matching.flatMap(link => [...link.verbalEvidence]))
  };
}

/**
 * Connects existing causal connective, clause-fragment and verbal-form candidate modules.
 * It identifies text on both sides and co-located surface verb-form candidates, but never
 * asserts that those forms are predicates, that the fragments are clauses, or that causality holds.
 */
export function bridgeMultilingualCausalFragments(snapshot: DocumentSnapshot): MultilingualCausalFragmentBridgeReport {
  if (!snapshot || typeof snapshot.text !== "string") throw new TypeError("snapshot documental obligatorio.");\n  if (snapshot.language === "und") throw new TypeError("Se requiere uno de los 30 idiomas objetivo.");
  const connectiveReport = scanMultilingualConnectiveCandidates(snapshot);
  const fragmentReport = proposeMultilingualClauseFragments(snapshot);
  const verbReport = linkMultilingualVerbalFormsToFragments(snapshot);
  const fragmentsByTrigger = new Map<string, ClauseFragmentCandidate[]>();
  for (const fragment of fragmentReport.candidates) {
    if (fragment.triggerKind !== "connective") continue;
    const group = fragmentsByTrigger.get(fragment.triggerId) ?? [];
    group.push(fragment);
    fragmentsByTrigger.set(fragment.triggerId, group);
  }
  const candidates: CausalFragmentBridgeCandidate[] = [];
  for (const connective of connectiveReport.candidates) {
    if (connective.kind !== "causal") continue;
    if (!sameSnapshot(connective.evidence, snapshot)) throw new RangeError("Conector ajeno al snapshot.");
    const fragments = fragmentsByTrigger.get(connective.candidateId) ?? [];
    for (const fragment of fragments) {
      if (!sameSnapshot(fragment.triggerEvidence, snapshot)) throw new RangeError("Disparador de fragmento ajeno al snapshot.");
      if (fragment.leftFragment && !sameSnapshot(fragment.leftFragment, snapshot)) throw new RangeError("Fragmento izquierdo ajeno al snapshot.");
      if (fragment.rightFragment && !sameSnapshot(fragment.rightFragment, snapshot)) throw new RangeError("Fragmento derecho ajeno al snapshot.");
      const left = linksFor(verbReport.links, fragment.candidateId, "left");
      const right = linksFor(verbReport.links, fragment.candidateId, "right");
      const complete = !!fragment.leftFragment && !!fragment.rightFragment &&
        left.evidence.length > 0 && right.evidence.length > 0;
      candidates.push(Object.freeze({
        candidateId: "mcfb:" + connective.candidateId,
        connectiveCandidateId: connective.candidateId,
        connectiveEvidence: Object.freeze({ ...connective.evidence }),
        ...(fragment.leftFragment ? { leftFragmentEvidence: Object.freeze({ ...fragment.leftFragment }) } : {}),
        ...(fragment.rightFragment ? { rightFragmentEvidence: Object.freeze({ ...fragment.rightFragment }) } : {}),
        leftVerbalFormCandidateIds: left.ids,
        leftVerbalFormEvidence: left.evidence,
        rightVerbalFormCandidateIds: right.ids,
        rightVerbalFormEvidence: right.evidence,
        orientation: "unresolved",
        status: complete ? "two-sided-surface-verb-candidates" : "incomplete-fragment-or-verbal-evidence",
        fragmentStatus: fragment.status,
        connectiveKind: "causal",
        limitations: Object.freeze([
          "Los verbos asociados son candidatos de forma superficial por co-ubicación; no se confirma que sean predicados de esas cláusulas.",
          "Los fragmentos se generan mediante conectores y puntuación; no equivalen a cláusulas ni proposiciones analizadas.",
          "La orientación causal permanece sin resolver y la presencia del conector no confirma causalidad.",
          "No se asignan agentes, pacientes, sujetos, argumentos, alcance, verdad ni relación causa-efecto."
        ])
      }));
    }
  }
  return Object.freeze({
    projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision,
    language: snapshot.language, version: MULTILINGUAL_CAUSAL_FRAGMENT_BRIDGE_VERSION,
    candidates: Object.freeze(candidates),
    counts: Object.freeze({
      causalConnectiveCandidates: candidates.length,
      twoSidedSurfaceVerbCandidates: candidates.filter(item => item.status === "two-sided-surface-verb-candidates").length,
      incompleteCandidates: candidates.filter(item => item.status === "incomplete-fragment-or-verbal-evidence").length,
      leftVerbalForms: candidates.reduce((sum,item) => sum + item.leftVerbalFormEvidence.length,0),
      rightVerbalForms: candidates.reduce((sum,item) => sum + item.rightVerbalFormEvidence.length,0)
    }),
    limitations: Object.freeze([
      "Puente de candidatos: reutiliza inventarios existentes para conectores, fragmentos y formas verbales en lugar de duplicarlos.",
      "La cobertura depende de léxicos iniciales y no demuestra comprensión semántica, sintáctica ni validación humana en 30 idiomas."
    ])
  });
}
