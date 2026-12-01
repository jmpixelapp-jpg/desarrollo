import { assessMultilingualCorpusReadiness, type MultilingualCorpusReadinessReport } from "./multilingual-corpus-readiness.js";
import { createTargetCorpusVariantScope } from "./multilingual-corpus-target-variants.js";

/**
 * Evalúa evidencias contra el alcance auditado completo de 30 idiomas / 93 tags.
 * No acepta cobertura implícita: cada variante ausente queda registrada como blocker.
 * Los registros siguen siendo declaraciones del productor y requieren auditoría externa.
 */
export function assessFullTargetMultilingualCorpusReadiness(records: unknown): MultilingualCorpusReadinessReport {
  return assessMultilingualCorpusReadiness({
    records,
    targetVariantTagsByLanguage: createTargetCorpusVariantScope()
  });
}
