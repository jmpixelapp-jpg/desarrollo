import type {
  DocumentSnapshot,
  EngineFinding,
  EngineLanguage,
  OperationResult,
  TextEvidence
} from "./contracts.js";

export const LITERARY_QUALITY_VERSION = "0.2.0";
export const MAX_TEXT_QUALITY_UNITS = 2_000_000;
export const MAX_TEXT_QUALITY_FINDINGS = 5_000;

export type TextQualityRuleId =
  | "repeated-word"
  | "space-before-punctuation"
  | "missing-space-after-punctuation"
  | "multiple-spaces"
  | "lowercase-sentence-start"
  | "es-article-number-agreement"
  | "pt-article-number-agreement";

export interface TextQualityValue {
  readonly ruleId: TextQualityRuleId;
  readonly severity: "info" | "warning";
  readonly suggestedReplacement?: string;
  readonly suggestedInsertion?: { readonly offset: number; readonly text: string };
}

export interface TextQualityInput extends DocumentSnapshot {
  readonly requestId: string;
  readonly baseOffset?: number;
  readonly maxFindings?: number;
}

export interface TextQualityReport {
  readonly findings: readonly EngineFinding<TextQualityValue>[];
  readonly inspectedTextUnits: number;
  readonly totalCandidates: number;
  readonly truncated: boolean;
  readonly ruleCounts: Readonly<Record<TextQualityRuleId, number>>;
}

interface Candidate {
  readonly ruleId: TextQualityRuleId;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly explanation: string;
  readonly suggestedReplacement?: string;
  readonly suggestedInsertion?: { readonly offset: number; readonly text: string };
}

const WORD = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu;

const SINGULAR_NOUNS: Readonly<Record<"es" | "pt", ReadonlySet<string>>> = {
  es: new Set([
    "animal", "árbol", "barco", "bicicleta", "caballo", "caja", "cama",
    "camino", "canción", "casa", "ciudad", "coche", "comida", "cuaderno",
    "cuadro", "día", "escuela", "estrella", "familia", "flor", "gato",
    "gobierno", "habitación", "hombre", "idea", "iglesia", "jardín",
    "libro", "luna", "mano", "mar", "mesa", "mujer", "niña", "niño",
    "noche", "ojo", "oreja", "país", "palabra", "pared", "persona",
    "perro", "piedra", "puerta", "río", "silla", "sombra", "taza",
    "techo", "tienda", "ventana", "vida", "voz"
  ]),
  pt: new Set([
    "animal", "árvore", "barco", "bicicleta", "cachorro", "caixa", "cama",
    "caminho", "canção", "casa", "cidade", "carro", "comida", "caderno",
    "quadro", "dia", "escola", "estrela", "família", "flor", "gato",
    "governo", "quarto", "homem", "ideia", "igreja", "jardim", "livro",
    "lua", "mão", "mar", "mesa", "mulher", "menina", "menino", "noite",
    "olho", "orelha", "país", "palavra", "parede", "pessoa", "pedra",
    "porta", "rio", "cadeira", "sombra", "xícara", "teto", "loja",
    "janela", "vida", "voz"
  ])
};


function fail(message: string): never {
  throw new TypeError(message);
}

function validateInput(input: TextQualityInput): void {
  if (!input || typeof input !== "object") fail("La entrada del análisis de calidad textual es obligatoria.");
  if (typeof input.requestId !== "string" || !input.requestId.trim()) fail("requestId debe ser un texto no vacío.");
  if (typeof input.projectId !== "string" || !input.projectId.trim()) fail("projectId debe ser un texto no vacío.");
  if (typeof input.documentId !== "string" || !input.documentId.trim()) fail("documentId debe ser un texto no vacío.");
  if (!Number.isSafeInteger(input.revision) || input.revision < 0) fail("revision debe ser un entero no negativo.");
  if (!["es", "pt", "en", "und"].includes(input.language)) fail("language no está admitido.");
  if (!["txt", "md", "epub", "pdf", "docx", "html", "unknown"].includes(input.sourceFormat)) fail("sourceFormat no está admitido.");
  if (typeof input.text !== "string") fail("text debe ser una cadena.");
  if (input.text.length > MAX_TEXT_QUALITY_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  const base = input.baseOffset ?? 0;
  if (!Number.isSafeInteger(base) || base < 0 || base > Number.MAX_SAFE_INTEGER - input.text.length) {
    fail("baseOffset debe ser un offset UTF-16 absoluto válido.");
  }
  if (input.maxFindings !== undefined &&
      (!Number.isSafeInteger(input.maxFindings) || input.maxFindings < 1 ||
       input.maxFindings > MAX_TEXT_QUALITY_FINDINGS)) {
    fail("maxFindings debe estar entre 1 y 5.000.");
  }
}

function locale(language: EngineLanguage): string {
  return language === "und" ? "und" : language;
}

interface CandidateCollection {
  readonly candidates: Candidate[];
  readonly totalCandidates: number;
  readonly ruleCounts: Record<TextQualityRuleId, number>;
}

function collectCandidates(input: TextQualityInput, perRuleLimit: number): CandidateCollection {
  const text = input.text;
  const base = input.baseOffset ?? 0;
  const found: Candidate[] = [];
  const ruleCounts: Record<TextQualityRuleId, number> = {
    "repeated-word": 0,
    "space-before-punctuation": 0,
    "missing-space-after-punctuation": 0,
    "multiple-spaces": 0,
    "lowercase-sentence-start": 0,
    "es-article-number-agreement": 0,
    "pt-article-number-agreement": 0
  };
  let totalCandidates = 0;
  const storedCounts: Record<TextQualityRuleId, number> = {
    "repeated-word": 0,
    "space-before-punctuation": 0,
    "missing-space-after-punctuation": 0,
    "multiple-spaces": 0,
    "lowercase-sentence-start": 0,
    "es-article-number-agreement": 0,
    "pt-article-number-agreement": 0
  };
  const add = (
    ruleId: TextQualityRuleId,
    start: number,
    end: number,
    explanation: string,
    suggestedReplacement?: string,
    suggestedInsertion?: { readonly offset: number; readonly text: string }
  ): void => {
    if (start < 0 || end < start || end > text.length) return;
    totalCandidates += 1;
    ruleCounts[ruleId] += 1;
    // Cada regla recorre el texto de izquierda a derecha: basta conservar sus
    // primeros N candidatos para poder obtener los N más tempranos globales.
    if (storedCounts[ruleId] >= perRuleLimit) return;
    storedCounts[ruleId] += 1;
    found.push({
      ruleId,
      start: base + start,
      end: base + end,
      excerpt: text.slice(start, end),
      explanation,
      ...(suggestedReplacement === undefined ? {} : { suggestedReplacement }),
      ...(suggestedInsertion === undefined ? {} : { suggestedInsertion })
    });
  };

  let previousWord: RegExpMatchArray | undefined;
  for (const current of text.matchAll(WORD)) {
    if (previousWord?.index !== undefined && current.index !== undefined) {
      const previousEnd = previousWord.index + previousWord[0].length;
      const between = text.slice(previousEnd, current.index);
      if (/^[ \t,;:]+$/u.test(between) &&
          previousWord[0].toLocaleLowerCase(locale(input.language)) ===
          current[0].toLocaleLowerCase(locale(input.language))) {
        add("repeated-word", current.index, current.index + current[0].length,
          "La misma palabra aparece dos veces consecutivas separada por espacios o puntuación débil; puede ser una repetición involuntaria.",
          "");
      }
    }
    previousWord = current;
  }

  for (const match of text.matchAll(/[\t ]+([,.;:!?])/gu)) {
    if (match.index === undefined) continue;
    const sign = match[1] ?? "";
    add("space-before-punctuation", match.index, match.index + match[0].length,
      "Hay espacios horizontales inmediatamente antes de un signo de puntuación.",
      sign);
  }

  for (const match of text.matchAll(/([,;:])(?=\S)/gu)) {
    if (match.index === undefined) continue;
    const sign = match[1] ?? "";
    const after = match.index + sign.length;
    // No intervenir en separadores decimales o marcas de hora numéricas.
    const before = text[match.index - 1] ?? "";
    if (/\p{N}/u.test(before) && /\p{N}/u.test(text[after] ?? "")) continue;
    add("missing-space-after-punctuation", match.index, match.index + sign.length,
      "Puede faltar un espacio después del signo de puntuación.",
      undefined, { offset: base + after, text: " " });
  }

  for (const match of text.matchAll(/[^\S\r\n]{2,}/gu)) {
    if (match.index === undefined) continue;
    add("multiple-spaces", match.index, match.index + match[0].length,
      "Hay dos o más espacios horizontales consecutivos.",
      " ");
  }

  if (input.language === "es" || input.language === "pt") {
    const language = input.language;
    const pattern = language === "es"
      ? /\b(los|las|unos|unas)\s+([\p{L}\p{M}]+)\b/giu
      : /\b(os|as|uns|umas)\s+([\p{L}\p{M}]+)\b/giu;
    for (const match of text.matchAll(pattern)) {
      if (match.index === undefined) continue;
      const noun = (match[2] ?? "").toLocaleLowerCase(language);
      // Solo se consideran sustantivos singulares incluidos explícitamente en
      // el vocabulario de alta frecuencia; no se infiere la categoría por sufijo.
      if (!SINGULAR_NOUNS[language].has(noun)) continue;
      const start = match.index;
      add(language === "es" ? "es-article-number-agreement" : "pt-article-number-agreement",
        start, start + match[0].length,
        language === "es"
          ? "Un determinante plural precede a una forma nominal terminada en vocal, que podría estar en singular; comprueba la concordancia en contexto."
          : "Um determinante plural precede uma forma nominal terminada em vogal, que pode estar no singular; verifique a concordância no contexto.");
    }
  }

  const sentenceStart = /(?:^|[.!?…][\])}"'’»”]*\s+)([\p{Ll}])/gu;
  for (const match of text.matchAll(sentenceStart)) {
    if (match.index === undefined) continue;
    const letter = match[1] ?? "";
    const start = match.index + match[0].length - letter.length;
    const prefix = text.slice(Math.max(0, start - 12), start);
    // Evita señalar inicios que parecen continuar una abreviatura conocida.
    if (/(?:\b(?:sr|sra|dr|dra|etc|p\s*ej)\.)\s*$/iu.test(prefix)) continue;
    add("lowercase-sentence-start", start, start + letter.length,
      "La oración podría comenzar con mayúscula; la regla es heurística y debe respetar nombres, estilo y convenciones del idioma.",
      letter.toLocaleUpperCase(locale(input.language)));
  }

  found.sort((a, b) =>
    a.start - b.start || a.end - b.end || a.ruleId.localeCompare(b.ruleId));
  return { candidates: found, totalCandidates, ruleCounts };
}

/**
 * Analiza un snapshot únicamente cuando el llamador invoca esta función.
 * Produce candidatos con evidencia literal; nunca cambia ni devuelve una versión
 * modificada del manuscrito.
 */
export function analyzeTextQuality(input: TextQualityInput): OperationResult<TextQualityReport> {
  validateInput(input);
  const maxFindings = input.maxFindings ?? MAX_TEXT_QUALITY_FINDINGS;
  const collection = collectCandidates(input, maxFindings);
  const selected = collection.candidates.slice(0, maxFindings);
  const ruleCounts = collection.ruleCounts;

  const findings = selected.map(candidate => {
    const evidence: TextEvidence = {
      projectId: input.projectId,
      documentId: input.documentId,
      revision: input.revision,
      start: candidate.start,
      end: candidate.end,
      excerpt: candidate.excerpt
    };
    const id = [
      "text-quality", candidate.ruleId, input.documentId,
      input.revision, candidate.start, candidate.end
    ].join(":");
    return {
      id,
      kind: "text-quality/" + candidate.ruleId,
      status: "candidate" as const,
      value: {
        ruleId: candidate.ruleId,
        severity: candidate.ruleId === "repeated-word" || candidate.ruleId.endsWith("article-number-agreement") ? "warning" as const : "info" as const,
        ...(candidate.suggestedReplacement === undefined ? {} : {
          suggestedReplacement: candidate.suggestedReplacement
        }),
        ...(candidate.suggestedInsertion === undefined ? {} : {
          suggestedInsertion: candidate.suggestedInsertion
        })
      },
      evidence: [evidence],
      explanation: candidate.explanation,
      limitations: [
        "Es una señal heurística, no una corrección confirmada.",
        "El contexto literario, el diálogo, los nombres propios y las decisiones estilísticas pueden justificar la forma detectada.",
        "La sugerencia nunca se aplica al manuscrito."
      ],
      extractor: { name: "literary-quality-text-rules", version: LITERARY_QUALITY_VERSION }
    } satisfies EngineFinding<TextQualityValue>;
  });

  const truncated = collection.totalCandidates > selected.length;
  return {
    requestId: input.requestId,
    projectId: input.projectId,
    operation: "text-quality",
    status: truncated ? "partial" : "complete",
    data: {
      findings,
      inspectedTextUnits: input.text.length,
      totalCandidates: collection.totalCandidates,
      truncated,
      ruleCounts
    },
    warnings: [],
    omissions: truncated ? [String(collection.totalCandidates - selected.length) + " candidatos omitidos por maxFindings."] : [],
    engineVersion: LITERARY_QUALITY_VERSION,
    contractVersion: "1.0.0"
  };
}
