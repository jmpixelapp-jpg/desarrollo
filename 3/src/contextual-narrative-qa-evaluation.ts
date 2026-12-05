export interface NarrativeContextualQaGoldCase {
  readonly caseId: string;
  readonly datasetId: string;
  readonly storyId: string;
  readonly language: string;
  readonly sectionId: string;
  readonly sectionOrder: number;
  readonly sectionText: string;
  readonly fullStoryText: string;
  readonly conceptWordIndex: number;
  readonly question: string;
  readonly answer: string;
  readonly knowledgeTriple: Readonly<{
    subject: string;
    relation: string;
    object: string;
  }>;
  readonly requiresExternalKnowledge: true;
}

export interface NarrativeContextualQaPrediction {
  readonly caseId: string;
  readonly answer: string;
  readonly evidenceQuotes?: readonly string[];
  readonly knowledgeTriple?: Readonly<{
    subject: string;
    relation: string;
    object: string;
  }>;
}

export interface NarrativeContextualQaScoreReport {
  readonly scoringVersion: "contextual-narrative-qa-v1";
  readonly evaluatedCount: number;
  readonly exactMatchCount: number;
  readonly exactMatchRate: number;
  readonly macroTokenF1: number;
  readonly evidenceGroundedCount: number;
  readonly evidenceGroundingRate: number;
  readonly knowledgeTripleMatchCount: number;
  readonly knowledgeTripleMatchRate: number;
  readonly missingPredictionCount: number;
  readonly unexpectedPredictionCount: number;
  readonly perCase: readonly Readonly<{
    caseId: string;
    exactMatch: boolean;
    tokenF1: number;
    evidenceGrounded: boolean;
    knowledgeTripleMatched: boolean;
  }>[];
}

function normalize(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("en")
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

function tokens(value: string): string[] {
  const normalized = normalize(value);
  return normalized.length === 0 ? [] : normalized.split(" ");
}

function tokenF1(prediction: string, gold: string): number {
  const predictedTokens = tokens(prediction);
  const goldTokens = tokens(gold);
  if (predictedTokens.length === 0 && goldTokens.length === 0) return 1;
  if (predictedTokens.length === 0 || goldTokens.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const token of goldTokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  let overlap = 0;
  for (const token of predictedTokens) {
    const remaining = counts.get(token) ?? 0;
    if (remaining > 0) {
      overlap += 1;
      counts.set(token, remaining - 1);
    }
  }
  if (overlap === 0) return 0;
  const precision = overlap / predictedTokens.length;
  const recall = overlap / goldTokens.length;
  return (2 * precision * recall) / (precision + recall);
}

function evidenceMatches(sectionText: string, quote: string): boolean {
  const normalizedSection = normalize(sectionText);
  const normalizedQuote = normalize(quote);
  return normalizedQuote.length > 0 && normalizedSection.includes(normalizedQuote);
}

function tripleMatches(
  prediction: NarrativeContextualQaPrediction["knowledgeTriple"],
  gold: NarrativeContextualQaGoldCase["knowledgeTriple"]
): boolean {
  return Boolean(prediction &&
    normalize(prediction.subject) === normalize(gold.subject) &&
    normalize(prediction.relation) === normalize(gold.relation) &&
    normalize(prediction.object) === normalize(gold.object));
}

/**
 * Scores predictions against expert-authored narrative QA cases.
 * Story evidence and external knowledge-triple use are scored separately;
 * answer overlap alone does not establish grounded reasoning.
 */
export function scoreNarrativeContextualQaPredictions(
  goldCases: readonly NarrativeContextualQaGoldCase[],
  predictions: readonly NarrativeContextualQaPrediction[]
): NarrativeContextualQaScoreReport {
  const goldIds = new Set<string>();
  for (const item of goldCases) {
    if (!item.caseId || goldIds.has(item.caseId)) throw new Error("Gold QA case IDs must be non-empty and unique.");
    goldIds.add(item.caseId);
  }
  const predictionById = new Map<string, NarrativeContextualQaPrediction>();
  for (const prediction of predictions) {
    if (!prediction.caseId || predictionById.has(prediction.caseId)) {
      throw new Error("Prediction case IDs must be non-empty and unique.");
    }
    predictionById.set(prediction.caseId, prediction);
  }
  const unexpectedPredictionCount = predictions.filter(item => !goldIds.has(item.caseId)).length;
  const perCase = goldCases.map(gold => {
    const prediction = predictionById.get(gold.caseId);
    const exactMatch = Boolean(prediction && normalize(prediction.answer) === normalize(gold.answer));
    const f1 = prediction ? tokenF1(prediction.answer, gold.answer) : 0;
    const evidenceGrounded = Boolean(prediction?.evidenceQuotes?.some(quote => evidenceMatches(gold.sectionText, quote)));
    const knowledgeTripleMatched = tripleMatches(prediction?.knowledgeTriple, gold.knowledgeTriple);
    return Object.freeze({
      caseId: gold.caseId,
      exactMatch,
      tokenF1: f1,
      evidenceGrounded,
      knowledgeTripleMatched
    });
  });
  const evaluatedCount = goldCases.length;
  const exactMatchCount = perCase.filter(item => item.exactMatch).length;
  const evidenceGroundedCount = perCase.filter(item => item.evidenceGrounded).length;
  const knowledgeTripleMatchCount = perCase.filter(item => item.knowledgeTripleMatched).length;
  const macroTokenF1 = evaluatedCount === 0 ? 0 :
    perCase.reduce((sum, item) => sum + item.tokenF1, 0) / evaluatedCount;
  return Object.freeze({
    scoringVersion: "contextual-narrative-qa-v1",
    evaluatedCount,
    exactMatchCount,
    exactMatchRate: evaluatedCount === 0 ? 0 : exactMatchCount / evaluatedCount,
    macroTokenF1,
    evidenceGroundedCount,
    evidenceGroundingRate: evaluatedCount === 0 ? 0 : evidenceGroundedCount / evaluatedCount,
    knowledgeTripleMatchCount,
    knowledgeTripleMatchRate: evaluatedCount === 0 ? 0 : knowledgeTripleMatchCount / evaluatedCount,
    missingPredictionCount: goldCases.filter(item => !predictionById.has(item.caseId)).length,
    unexpectedPredictionCount,
    perCase: Object.freeze(perCase)
  });
}
