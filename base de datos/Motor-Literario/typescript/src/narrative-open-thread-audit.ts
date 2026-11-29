/**
 * Auditoría conservadora de hilos narrativos a partir de evidencias ya extraídas.
 *
 * No descubre promesas, preguntas, conflictos ni resoluciones por sí misma:
 * integra asociaciones explícitas aportadas por analizadores/revisión humana.
 * La ausencia de evidencia posterior nunca se interpreta como abandono.
 */
import type { TextEvidence } from "./narrative-knowledge";

export type NarrativeOpenThreadEvidenceRole =
  | "opening"
  | "development"
  | "partial-resolution"
  | "resolution"
  | "contradiction";

export type NarrativeOpenThreadStatus =
  | "possible-resolution"
  | "partial-resolution"
  | "contradictory-evidence"
  | "unresolved-candidate"
  | "insufficient-evidence";

export interface NarrativeOpenThreadEvidence {
  readonly id: string;
  readonly role: NarrativeOpenThreadEvidenceRole;
  readonly evidence: TextEvidence;
  /** Capítulo/posición editorial aportado por el proyecto, no inferido del ID. */
  readonly chapterOrder: number;
  readonly chapterLabel?: string;
  /** Explicación de la asociación revisable; no es una conclusión automática. */
  readonly relationNote?: string;
}

export interface NarrativeOpenThread {
  readonly id: string;
  readonly kind: "question" | "conflict" | "goal" | "promise" | "threat" |
    "commitment" | "object" | "mystery" | "other";
  readonly label: string;
  readonly evidence: readonly NarrativeOpenThreadEvidence[];
}

export interface NarrativeOpenThreadAuditInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly baseOffset?: number;
  readonly threads: readonly NarrativeOpenThread[];
  readonly maxThreads?: number;
}

export interface NarrativeOpenThreadAssessment {
  readonly threadId: string;
  readonly kind: NarrativeOpenThread["kind"];
  readonly label: string;
  readonly status: NarrativeOpenThreadStatus;
  readonly openingEvidence: readonly TextEvidence[];
  readonly developmentEvidence: readonly TextEvidence[];
  readonly partialResolutionEvidence: readonly TextEvidence[];
  readonly resolutionEvidence: readonly TextEvidence[];
  readonly contradictionEvidence: readonly TextEvidence[];
  readonly firstChapterOrder: number | null;
  readonly lastChapterOrder: number | null;
  readonly interveningChapterOrders: readonly number[];
  readonly conclusion: string;
  readonly limitations: readonly string[];
  readonly reviewStatus: "candidate";
}

export interface NarrativeOpenThreadAuditResult {
  readonly assessments: readonly NarrativeOpenThreadAssessment[];
  readonly status: "complete" | "limit-reached";
  readonly inspectedThreads: number;
}

export const MAX_NARRATIVE_OPEN_THREAD_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_OPEN_THREAD_ITEMS = 5_000;
export const MAX_NARRATIVE_OPEN_THREAD_EVIDENCE_PER_ITEM = 500;
export const MAX_NARRATIVE_OPEN_THREAD_AUDIT_THREADS = 1_000;

function isExactEvidence(
  evidence: TextEvidence,
  input: NarrativeOpenThreadAuditInput,
  base: number
): boolean {
  return !!evidence &&
    evidence.documentId === input.documentId &&
    evidence.revision === input.revision &&
    Number.isSafeInteger(evidence.start) &&
    Number.isSafeInteger(evidence.end) &&
    evidence.start >= base &&
    evidence.end > evidence.start &&
    evidence.end <= base + input.text.length &&
    typeof evidence.excerpt === "string" &&
    evidence.end - evidence.start === evidence.excerpt.length &&
    evidence.status !== "stale" &&
    input.text.slice(evidence.start - base, evidence.end - base) === evidence.excerpt;
}

function validate(input: NarrativeOpenThreadAuditInput): void {
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" ||
      input.text.length > MAX_NARRATIVE_OPEN_THREAD_TEXT_UNITS ||
      !Array.isArray(input.threads) ||
      input.threads.length > MAX_NARRATIVE_OPEN_THREAD_ITEMS ||
      (input.baseOffset !== undefined &&
        (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
          input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length)) ||
      (input.maxThreads !== undefined &&
        (!Number.isSafeInteger(input.maxThreads) || input.maxThreads < 0 ||
          input.maxThreads > MAX_NARRATIVE_OPEN_THREAD_AUDIT_THREADS))) {
    throw new Error("Contexto inválido para auditar hilos narrativos.");
  }

  const threadIds = new Set<string>();
  let totalEvidence = 0;
  const base = input.baseOffset ?? 0;
  for (const thread of input.threads) {
    if (!thread || typeof thread.id !== "string" || !thread.id.trim() ||
        threadIds.has(thread.id) ||
        !["question", "conflict", "goal", "promise", "threat", "commitment",
          "object", "mystery", "other"].includes(thread.kind) ||
        typeof thread.label !== "string" || !thread.label.trim() ||
        !Array.isArray(thread.evidence) || thread.evidence.length === 0 ||
        thread.evidence.length > MAX_NARRATIVE_OPEN_THREAD_EVIDENCE_PER_ITEM) {
      throw new Error("Cada hilo debe tener identidad única, tipo, rótulo y evidencias.");
    }
    threadIds.add(thread.id);
    const evidenceIds = new Set<string>();
    for (const item of thread.evidence) {
      totalEvidence += 1;
      if (totalEvidence > MAX_NARRATIVE_OPEN_THREAD_ITEMS *
          MAX_NARRATIVE_OPEN_THREAD_EVIDENCE_PER_ITEM ||
          !item || typeof item.id !== "string" || !item.id.trim() ||
          evidenceIds.has(item.id) ||
          !["opening", "development", "partial-resolution", "resolution",
            "contradiction"].includes(item.role) ||
          !Number.isSafeInteger(item.chapterOrder) || item.chapterOrder < 0 ||
          !isExactEvidence(item.evidence, input, base) ||
          (item.chapterLabel !== undefined &&
            (typeof item.chapterLabel !== "string" || !item.chapterLabel.trim())) ||
          (item.relationNote !== undefined &&
            (typeof item.relationNote !== "string" || !item.relationNote.trim()))) {
        throw new Error("Evidencia de hilo inválida, duplicada o ajena al documento/revisión.");
      }
      evidenceIds.add(item.id);
    }
  }
}

/**
 * Clasifica el estado probatorio de hilos previamente agrupados.
 * No determina que un hilo esté definitivamente cerrado o abandonado.
 */
export function auditNarrativeOpenThreads(
  input: NarrativeOpenThreadAuditInput
): NarrativeOpenThreadAuditResult {
  validate(input);
  const maxThreads = input.maxThreads ??
    MAX_NARRATIVE_OPEN_THREAD_AUDIT_THREADS;
  const selected = input.threads.slice(0, maxThreads);
  const assessments = selected.map(thread => {
    const ordered = [...thread.evidence].sort((a, b) =>
      a.chapterOrder - b.chapterOrder ||
      a.evidence.start - b.evidence.start ||
      a.id.localeCompare(b.id)
    );
    const byRole = (role: NarrativeOpenThreadEvidenceRole) =>
      ordered.filter(item => item.role === role).map(item => item.evidence);
    const openings = byRole("opening");
    const developments = byRole("development");
    const partials = byRole("partial-resolution");
    const resolutions = byRole("resolution");
    const contradictions = byRole("contradiction");
    const firstChapterOrder = ordered.length ? ordered[0]!.chapterOrder : null;
    const lastChapterOrder = ordered.length
      ? ordered[ordered.length - 1]!.chapterOrder : null;
    const hasOpening = openings.length > 0;
    const hasOutcome = partials.length > 0 || resolutions.length > 0;
    let status: NarrativeOpenThreadStatus;
    let conclusion: string;

    if (!hasOpening) {
      status = "insufficient-evidence";
      conclusion = "No hay evidencia de apertura identificada; no se puede evaluar el cierre del hilo.";
    } else if (contradictions.length > 0) {
      status = "contradictory-evidence";
      conclusion = "Hay evidencia asociada que contradice o reabre el estado propuesto; requiere revisión.";
    } else if (resolutions.length > 0 && partials.length > 0) {
      status = "partial-resolution";
      conclusion = "Se aportaron señales de resolución y de resolución parcial; el alcance del cierre requiere revisión.";
    } else if (resolutions.length > 0) {
      status = "possible-resolution";
      conclusion = "Se aportó una evidencia etiquetada como resolución; es un cierre posible, no una confirmación automática.";
    } else if (partials.length > 0) {
      status = "partial-resolution";
      conclusion = "Hay evidencia de resolución parcial, pero no de cierre completo.";
    } else {
      status = "unresolved-candidate";
      conclusion = "No se aportó una resolución verificable; el hilo permanece como candidato pendiente, no como abandono demostrado.";
    }

    const chapterOrders = [...new Set(ordered.map(item => item.chapterOrder))].sort((a, b) => a - b);
    const interveningChapterOrders: number[] = [];
    if (firstChapterOrder !== null && lastChapterOrder !== null) {
      const observed = new Set(chapterOrders);
      for (let order = firstChapterOrder + 1; order < lastChapterOrder; order += 1) {
        if (!observed.has(order)) interveningChapterOrders.push(order);
      }
    }

    return {
      threadId: thread.id,
      kind: thread.kind,
      label: thread.label,
      status,
      openingEvidence: openings,
      developmentEvidence: developments,
      partialResolutionEvidence: partials,
      resolutionEvidence: resolutions,
      contradictionEvidence: contradictions,
      firstChapterOrder,
      lastChapterOrder,
      interveningChapterOrders,
      conclusion,
      limitations: [
        "La pertenencia de cada evidencia al hilo debe ser establecida por un extractor o una revisión explícita; este módulo no agrupa por similitud.",
        "La ausencia de una mención o de una transición detectada no demuestra que el elemento haya desaparecido o sido abandonado.",
        "Una evidencia etiquetada como resolución puede ser irónica, falsa, provisional o posteriormente revertida.",
        "El orden de capítulos y los roles probatorios son datos aportados por el llamador; no se infieren de nombres ni fechas.",
        "El resultado es una clasificación de evidencia candidata, no un dictamen semántico definitivo."
      ],
      reviewStatus: "candidate" as const
    };
  });

  return {
    assessments,
    status: input.threads.length > selected.length ? "limit-reached" : "complete",
    inspectedThreads: selected.length
  };
}
