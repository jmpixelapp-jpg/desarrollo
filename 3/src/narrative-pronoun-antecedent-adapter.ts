import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_PRONOUN_ANTECEDENT_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_UPSTREAM_PRONOUN_FINDINGS = 5_000;
export const MAX_UPSTREAM_PRONOUN_CANDIDATES = 5_000;
export const MAX_UPSTREAM_PRONOUN_CANDIDATE_TOTAL = 100_000;

export interface NarrativePronounCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly matchedForm: string;
  readonly matchType: "canonical-name" | "alias";
  readonly matchTypeVerification: "upstream-unverified";
  readonly mentionEvidence: TextEvidence;
  readonly distanceInUtf16: number;
  readonly grammaticalCompatibility: "not-assessed";
}

export interface NarrativePronounReference {
  readonly findingId: string;
  readonly role: "speaker" | "addressee";
  readonly pronoun: string;
  readonly pronounEvidence: TextEvidence;
  readonly candidates: readonly NarrativePronounCandidate[];
  readonly candidateStatus: "single-candidate" | "ambiguous" | "unresolved";
  readonly resolutionStatus: "not-confirmed";
  readonly reviewStatus: "candidate";
}

export interface NarrativePronounAntecedentAdapterInput {
  readonly snapshot: DocumentSnapshot;
  /** Resultado serializado de discoverPronounAntecedentCandidates de Carpeta 2. */
  readonly discovery: unknown;
}

export interface NarrativePronounAntecedentAdapterResult {
  readonly status: "complete" | "partial";
  readonly adapterVersion: typeof NARRATIVE_PRONOUN_ANTECEDENT_ADAPTER_VERSION;
  readonly references: readonly NarrativePronounReference[];
  readonly source: {
    readonly extractor: "narrative-intelligence/pronoun-antecedents";
    readonly extractorVersion: string;
    readonly processedReferences: number;
    readonly singleCandidateCount: number;
    readonly ambiguousCount: number;
    readonly unresolvedCount: number;
    readonly warnings: readonly string[];
    readonly omissions: readonly string[];
  };
  readonly limitations: readonly string[];
}

type Obj = Record<string, unknown>;

function isRecord(value: unknown): value is Obj {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function requireString(value: unknown, label: string, max = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > max || /\p{Cc}/u.test(value)) {
    throw new TypeError(label + " debe ser un texto no vacío de hasta " + max + " unidades.");
  }
}

function requireCanonicalId(value: unknown, label: string, max = 256): asserts value is string {
  requireString(value, label, max);
  if (value !== value.trim()) {
    throw new TypeError(label + " debe ser un identificador canónico sin espacios exteriores.");
  }
}

function requireMessageList(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.length > 1_000) {
    throw new TypeError(label + " debe ser una lista de mensajes acotada.");
  }
  return value.map((item, index) => {
    if (typeof item !== "string" || !item.trim() || item.length > 2_000) {
      throw new TypeError(label + "[" + index + "] debe ser un mensaje no vacío de hasta 2.000 unidades.");
    }
    return item;
  });
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff &&
    after >= 0xdc00 && after <= 0xdfff;
}

function adaptEvidence(
  raw: unknown,
  snapshot: DocumentSnapshot,
  label: string
): TextEvidence {
  // La evidencia legacy de Carpeta 2 puede omitir projectId. En ese caso se vincula
  // al snapshot solo después de validar el projectId del hallazgo y el par documento/revisión,
  // además de comprobar que el excerpt coincide exactamente con el texto fuente.
  if (!isRecord(raw) ||
      (raw.projectId !== undefined && raw.projectId !== snapshot.projectId) ||
      raw.documentId !== snapshot.documentId ||
      raw.revision !== snapshot.revision ||
      !Number.isSafeInteger(raw.start) ||
      !Number.isSafeInteger(raw.end) ||
      (raw.start as number) < 0 ||
      (raw.end as number) <= (raw.start as number) ||
      (raw.end as number) > snapshot.text.length ||
      splitsSurrogatePair(snapshot.text, raw.start as number) ||
      splitsSurrogatePair(snapshot.text, raw.end as number) ||
      typeof raw.excerpt !== "string" ||
      snapshot.text.slice(raw.start as number, raw.end as number) !== raw.excerpt) {
    throw new RangeError(label + " no coincide con el snapshot exacto.");
  }
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start: raw.start as number,
    end: raw.end as number,
    excerpt: raw.excerpt
  });
}

function adaptFinding(
  raw: unknown,
  index: number,
  snapshot: DocumentSnapshot
): NarrativePronounReference {
  if (!isRecord(raw) || raw.kind !== "pronoun-antecedent") {
    throw new TypeError("findings[" + index + "] no es un hallazgo pronoun-antecedent.");
  }
  requireCanonicalId(raw.id, "finding.id", 1_500_000);
  if (!isRecord(raw.value)) throw new TypeError("findings[" + index + "].value no es válido.");
  const value = raw.value;
  if (value.projectId !== snapshot.projectId ||
      (value.role !== "speaker" && value.role !== "addressee") ||
      value.resolutionStatus !== "not-confirmed" ||
      value.reviewStatus !== "candidate") {
    throw new TypeError("El proyecto, rol o estado de revisión del antecedente no es válido.");
  }
  requireString(value.pronoun, "pronoun", 64);
  const pronounEvidence = adaptEvidence(value.pronounEvidence, snapshot, "pronounEvidence");
  if (pronounEvidence.excerpt.normalize("NFC").toLowerCase() !==
      value.pronoun.normalize("NFC").toLowerCase()) {
    throw new RangeError("El pronombre no coincide con su evidencia literal.");
  }
  if (!Array.isArray(value.candidates) ||
      value.candidates.length > MAX_UPSTREAM_PRONOUN_CANDIDATES) {
    throw new RangeError("La lista de candidatos pronominales supera el límite.");
  }
  const candidates: NarrativePronounCandidate[] = [];
  const seen = new Set<string>();
  const seenMentionRanges: Array<{ start: number; end: number }> = [];
  for (let candidateIndex = 0; candidateIndex < value.candidates.length; candidateIndex += 1) {
    const candidate = value.candidates[candidateIndex];
    if (!isRecord(candidate) || !isRecord(candidate.mention)) {
      throw new TypeError("El candidato " + candidateIndex + " está mal formado.");
    }
    requireCanonicalId(candidate.entityId, "candidate.entityId");
    requireString(candidate.entityKind, "candidate.entityKind", 128);
    requireString(candidate.mention.matchedForm, "candidate.mention.matchedForm", 160);
    if (candidate.entityKind !== "character" ||
        candidate.mention.entityId !== candidate.entityId ||
        candidate.mention.entityKind !== candidate.entityKind ||
        (candidate.mention.matchType !== "canonical-name" && candidate.mention.matchType !== "alias") ||
        candidate.grammaticalCompatibility !== "not-assessed" ||
        !Number.isSafeInteger(candidate.distanceInUtf16) ||
        (candidate.distanceInUtf16 as number) < 0) {
      throw new TypeError("El candidato no cumple el contrato de antecedente de personaje: identidad, clase o distancia inválida.");
    }
    if (seen.has(candidate.entityId)) throw new RangeError("El hallazgo repite un candidato de personaje.");
    seen.add(candidate.entityId);
    const mentionEvidence = adaptEvidence(candidate.mentionEvidence, snapshot, "mentionEvidence");
    seenMentionRanges.push({ start: mentionEvidence.start, end: mentionEvidence.end });
    const candidatePronounEvidence = adaptEvidence(
      candidate.pronounEvidence, snapshot, "candidate.pronounEvidence"
    );
    if (candidatePronounEvidence.start !== pronounEvidence.start ||
        candidatePronounEvidence.end !== pronounEvidence.end ||
        candidatePronounEvidence.excerpt !== pronounEvidence.excerpt) {
      throw new RangeError("La evidencia pronominal del candidato no coincide con la referencia evaluada.");
    }
    if (mentionEvidence.end > pronounEvidence.start ||
        candidate.distanceInUtf16 !== pronounEvidence.start - mentionEvidence.end ||
        mentionEvidence.excerpt.normalize("NFC").toLowerCase() !== candidate.mention.matchedForm.normalize("NFC").toLowerCase()) {
      throw new RangeError("La distancia o la forma del antecedente no coincide con la evidencia literal.");
    }
    candidates.push(Object.freeze({
      entityId: candidate.entityId,
      entityKind: candidate.entityKind,
      matchedForm: candidate.mention.matchedForm,
      matchType: candidate.mention.matchType,
      matchTypeVerification: "upstream-unverified" as const,
      mentionEvidence,
      distanceInUtf16: candidate.distanceInUtf16 as number,
      grammaticalCompatibility: "not-assessed" as const
    }));
  }
  // Comprobar solapamientos después de ordenar los rangos evita el escaneo cuadrático
  // cuando un pronombre tiene muchos candidatos nominales.
  seenMentionRanges.sort((a, b) => a.start - b.start || a.end - b.end);
  for (let rangeIndex = 1; rangeIndex < seenMentionRanges.length; rangeIndex += 1) {
    if (seenMentionRanges[rangeIndex]!.start < seenMentionRanges[rangeIndex - 1]!.end) {
      throw new RangeError("Dos identidades candidatas reclaman la misma aparición textual o rangos de aparición textual solapados.");
    }
  }

  if (value.candidateStatus === "single-candidate") {
    if (raw.status !== "candidate" || candidates.length !== 1) {
      throw new RangeError("single-candidate exige un único candidato y status candidate.");
    }
  } else if (value.candidateStatus === "ambiguous") {
    if (raw.status !== "ambiguous" || candidates.length < 2) {
      throw new RangeError("ambiguous exige al menos dos candidatos y status ambiguous.");
    }
  } else if (value.candidateStatus === "unresolved") {
    if (raw.status !== "insufficient-evidence" || candidates.length !== 0) {
      throw new RangeError("unresolved exige cero candidatos y status insufficient-evidence.");
    }
  } else {
    throw new TypeError("candidateStatus no está admitido.");
  }

  if (!Array.isArray(raw.evidence) || raw.evidence.length !== candidates.length + 1) {
    throw new TypeError("El hallazgo debe contener exactamente una evidencia por candidato y una por pronombre.");
  }
  const findingEvidence = raw.evidence.map((item, evidenceIndex) =>
    adaptEvidence(item, snapshot, "evidence[" + evidenceIndex + "]")
  );
  const expectedRanges = [
    [pronounEvidence.start, pronounEvidence.end],
    ...candidates.map(candidate => [candidate.mentionEvidence.start, candidate.mentionEvidence.end])
  ].map(range => JSON.stringify(range)).sort();
  const actualRanges = findingEvidence.map(item =>
    JSON.stringify([item.start, item.end])
  ).sort();
  if (actualRanges.length !== expectedRanges.length ||
      actualRanges.some((range, rangeIndex) => range !== expectedRanges[rangeIndex])) {
    throw new RangeError("La lista de evidencias no coincide con el pronombre y sus antecedentes candidatos.");
  }

  return Object.freeze({
    findingId: raw.id,
    role: value.role,
    pronoun: value.pronoun,
    pronounEvidence,
    candidates: Object.freeze(candidates),
    candidateStatus: value.candidateStatus,
    resolutionStatus: "not-confirmed",
    reviewStatus: "candidate"
  });
}

/**
 * Normaliza los candidatos pronominales ya evaluados por Carpeta 2.
 * No vuelve a detectar pronombres, no calcula antecedentes y nunca confirma correferencia.
 */
export function adaptNarrativePronounAntecedents(
  input: NarrativePronounAntecedentAdapterInput
): NarrativePronounAntecedentAdapterResult {
  if (!isRecord(input) || !isRecord(input.snapshot)) {
    throw new TypeError("input y snapshot deben ser objetos válidos.");
  }
  const snapshot = input.snapshot;
  requireCanonicalId(snapshot.projectId, "snapshot.projectId");
  requireCanonicalId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || (snapshot.revision as number) < 0 ||
      typeof snapshot.text !== "string") {
    throw new TypeError("snapshot debe contener revisión y texto válidos.");
  }
  if (!isRecord(input.discovery)) throw new TypeError("discovery debe ser el resultado de Carpeta 2.");
  const discovery = input.discovery;
  if (discovery.status !== "complete" && discovery.status !== "partial") {
    throw new TypeError("discovery.status debe ser complete o partial.");
  }
  if (!Array.isArray(discovery.findings) ||
      discovery.findings.length > MAX_UPSTREAM_PRONOUN_FINDINGS) {
    throw new RangeError("discovery.findings supera el límite de 5.000.");
  }
  if (!Number.isSafeInteger(discovery.processedReferences) ||
      discovery.processedReferences !== discovery.findings.length) {
    throw new TypeError("processedReferences debe coincidir con la cantidad de hallazgos recibidos.");
  }
  // El límite por hallazgo no evita una expansión enorme al acumular miles de hallazgos.
  // Precontar longitudes antes de adaptar evita construir parcialmente un informe excesivo.
  let totalCandidates = 0;
  for (const [index, finding] of discovery.findings.entries()) {
    if (!isRecord(finding) || !isRecord(finding.value) ||
        !Array.isArray(finding.value.candidates)) {
      throw new TypeError("findings[" + index + "].value.candidates debe ser una lista.");
    }
    totalCandidates += finding.value.candidates.length;
    if (totalCandidates > MAX_UPSTREAM_PRONOUN_CANDIDATE_TOTAL) {
      throw new RangeError("La respuesta supera el límite total de 100.000 candidatos pronominales.");
    }
  }
  const versions = new Set<string>();
  const findingIds = new Set<string>();
  const pronounRanges = new Set<string>();
  const references = discovery.findings.map((finding: unknown, index: number) => {
    if (!isRecord(finding) || !isRecord(finding.extractor) ||
        finding.extractor.name !== "narrative-intelligence/pronoun-antecedents") {
      throw new TypeError("La procedencia del hallazgo " + index + " no corresponde al extractor pronominal.");
    }
    requireCanonicalId(finding.id, "finding.id", 1_500_000);
    if (findingIds.has(finding.id)) {
      throw new RangeError("La respuesta repite un identificador de hallazgo pronominal.");
    }
    findingIds.add(finding.id);
    requireString(finding.extractor.version, "extractor.version", 64);
    versions.add(finding.extractor.version);
    const reference = adaptFinding(finding, index, snapshot as unknown as DocumentSnapshot);
    const rangeKey = JSON.stringify([
      reference.pronounEvidence.projectId,
      reference.pronounEvidence.documentId,
      reference.pronounEvidence.revision,
      reference.pronounEvidence.start,
      reference.pronounEvidence.end
    ]);
    if (pronounRanges.has(rangeKey)) {
      throw new RangeError("La respuesta repite la misma referencia pronominal en el mismo snapshot.");
    }
    pronounRanges.add(rangeKey);
    return reference;
  });
  if (versions.size > 1) throw new TypeError("Una respuesta no puede mezclar versiones del extractor pronominal.");
  const warnings = requireMessageList(discovery.warnings, "discovery.warnings");
  const omissions = requireMessageList(discovery.omissions, "discovery.omissions");
  const singleCandidateCount = references.filter(item => item.candidateStatus === "single-candidate").length;
  const ambiguousCount = references.filter(item => item.candidateStatus === "ambiguous").length;
  const unresolvedCount = references.filter(item => item.candidateStatus === "unresolved").length;
  return Object.freeze({
    status: discovery.status,
    adapterVersion: NARRATIVE_PRONOUN_ANTECEDENT_ADAPTER_VERSION,
    references: Object.freeze(references),
    source: Object.freeze({
      extractor: "narrative-intelligence/pronoun-antecedents" as const,
      extractorVersion: versions.values().next().value ?? "unknown",
      processedReferences: references.length,
      singleCandidateCount,
      ambiguousCount,
      unresolvedCount,
      warnings: Object.freeze(warnings),
      omissions: Object.freeze(omissions)
    }),
    limitations: Object.freeze([
      "Los candidatos proceden de antecedentes nominales explícitos de Carpeta 2 y no demuestran correferencia.",
      "matchType (canonical-name o alias) se conserva como etiqueta declarada por el extractor upstream; matchTypeVerification es upstream-unverified porque este adaptador no valida la relación entre alias y personaje.",
      "La compatibilidad gramatical permanece not-assessed; no se infieren género, número, persona ni función sintáctica.",
      "Los resultados ambiguous y unresolved se conservan; no se selecciona ni inventa una identidad.",
      "La evidencia se valida contra el proyecto, documento, revisión y texto exactos; los offsets UTF-16 originales se conservan.",
      "Si la evidencia legacy omite projectId, se vincula al snapshot proporcionado únicamente cuando el hallazgo declara ese mismo proyecto y coinciden documento, revisión y fragmento literal; un projectId explícito de otro proyecto se rechaza.",
      "distanceInUtf16 representa solo el espacio literal entre rangos en unidades UTF-16; no equivale a distancia entre oraciones, párrafos ni distancia discursiva.",
      "No se evalúan límites de oración, concordancia, función sintáctica, saliencia discursiva ni continuidad de personaje; esas dimensiones requieren evidencia estructurada que el contrato upstream actual no aporta.",
      "Este adaptador no detecta pronombres ni vuelve a buscar menciones nominales."
    ])
  });
}
