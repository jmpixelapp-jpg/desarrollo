import type {
  DocumentSnapshot,
  EngineFinding,
  EngineLanguage,
  OperationResult,
  TextEvidence
} from "./contracts.js";

export const LITERARY_QUALITY_VERSION = "0.3.1";
export const MAX_TEXT_QUALITY_UNITS = 2_000_000;
export const MAX_TEXT_QUALITY_FINDINGS = 5_000;

export type TextQualityRuleId =
  | "repeated-word"
  | "repeated-phrase"
  | "space-before-punctuation"
  | "missing-space-after-punctuation"
  | "multiple-spaces"
  | "lowercase-sentence-start"
  | "es-article-number-agreement"
  | "pt-article-number-agreement"
  | "es-subject-verb-agreement"
  | "pt-subject-verb-agreement"
  | "unmatched-closing-delimiter"
  | "unclosed-opening-delimiter";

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

// Partículas e intensificadores cuya repetición con coma suele ser enfática.
// Lista intencionalmente pequeña: no se extrapola a cualquier repetición léxica.
const EMPHATIC_REPETITIONS: Readonly<Partial<Record<EngineLanguage, ReadonlySet<string>>>> = {
  es: new Set(["no", "sí", "muy"]),
  pt: new Set(["não", "sim", "muito", "tão"]),
  en: new Set(["no", "yes", "yeah", "very", "so"]),
  und: new Set()
};


type PersonNumber = "1s" | "2s" | "3s" | "1p" | "2p" | "3p";
const SUBJECT_PERSON: Readonly<Record<"es" | "pt", Readonly<Record<string, PersonNumber>>>> = {
  es: { yo:"1s", tú:"2s", él:"3s", ella:"3s", usted:"3s", nosotros:"1p", nosotras:"1p", vosotros:"2p", vosotras:"2p", ellos:"3p", ellas:"3p", ustedes:"3p" },
  pt: { eu:"1s", ele:"3s", ela:"3s", você:"3s", nós:"1p", vós:"2p", eles:"3p", elas:"3p", vocês:"3p" }
};
// Formas finitas frecuentes y no sincréticas seleccionadas; no es un conjugador completo.
const FINITE_VERB_PERSON: Readonly<Record<"es" | "pt", Readonly<Record<string, PersonNumber>>>> = {
  es: {
    soy:"1s", estoy:"1s", tengo:"1s", quiero:"1s", puedo:"1s", hago:"1s", digo:"1s", voy:"1s", veo:"1s", sé:"1s", vivo:"1s", como:"1s", hablo:"1s", escribo:"1s", llego:"1s",
    eres:"2s", estás:"2s", tienes:"2s", quieres:"2s", puedes:"2s", haces:"2s", dices:"2s", vas:"2s", ves:"2s", sabes:"2s", vives:"2s", comes:"2s", hablas:"2s", escribes:"2s", llegas:"2s",
    es:"3s", está:"3s", tiene:"3s", quiere:"3s", puede:"3s", hace:"3s", dice:"3s", va:"3s", ve:"3s", sabe:"3s", vive:"3s", come:"3s", habla:"3s", escribe:"3s", llega:"3s",
    somos:"1p", estamos:"1p", tenemos:"1p", queremos:"1p", podemos:"1p", hacemos:"1p", decimos:"1p", vamos:"1p", vemos:"1p", sabemos:"1p", vivimos:"1p", comemos:"1p", hablamos:"1p", escribimos:"1p", llegamos:"1p",
    sois:"2p", estáis:"2p", tenéis:"2p", queréis:"2p", podéis:"2p", hacéis:"2p", decís:"2p", vais:"2p", veis:"2p", sabéis:"2p", vivís:"2p", coméis:"2p", habláis:"2p", escribís:"2p", llegáis:"2p",
    son:"3p", están:"3p", tienen:"3p", quieren:"3p", pueden:"3p", hacen:"3p", dicen:"3p", van:"3p", ven:"3p", saben:"3p", viven:"3p", comen:"3p", hablan:"3p", escriben:"3p", llegan:"3p"
  },
  pt: {
    sou:"1s", estou:"1s", tenho:"1s", quero:"1s", posso:"1s", faço:"1s", digo:"1s", vou:"1s", vejo:"1s", sei:"1s", vivo:"1s", como:"1s", falo:"1s", escrevo:"1s", chego:"1s",
    és:"2s", estás:"2s", tens:"2s", queres:"2s", podes:"2s", fazes:"2s", dizes:"2s", vais:"2s", vês:"2s", sabes:"2s", vives:"2s", comes:"2s", falas:"2s", escreves:"2s", chegas:"2s",
    é:"3s", está:"3s", tem:"3s", quer:"3s", pode:"3s", faz:"3s", diz:"3s", vai:"3s", vê:"3s", sabe:"3s", vive:"3s", come:"3s", fala:"3s", escreve:"3s", chega:"3s",
    somos:"1p", estamos:"1p", temos:"1p", queremos:"1p", podemos:"1p", fazemos:"1p", dizemos:"1p", vamos:"1p", vemos:"1p", sabemos:"1p", vivemos:"1p", comemos:"1p", falamos:"1p", escrevemos:"1p", chegamos:"1p",
    sois:"2p", estais:"2p", tendes:"2p", quereis:"2p", podeis:"2p", fazeis:"2p", dizeis:"2p", ides:"2p", vedes:"2p", sabeis:"2p", viveis:"2p", comeis:"2p", falais:"2p", escreveis:"2p", chegais:"2p",
    são:"3p", estão:"3p", têm:"3p", querem:"3p", podem:"3p", fazem:"3p", dizem:"3p", vão:"3p", veem:"3p", sabem:"3p", vivem:"3p", comem:"3p", falam:"3p", escrevem:"3p", chegam:"3p"
  }
};

// Formas ambiguas que también funcionan como verbos finitos/clíticos en construcciones válidas.
// Ante ambigüedad léxica local se prefiere abstenerse a emitir un falso positivo.
const AMBIGUOUS_NOUN_VERB_FORMS: Readonly<Record<"es" | "pt", ReadonlySet<string>>> = {
  es: new Set(["casa", "camino"]),
  pt: new Set(["casa", "caminho"])
};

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
  if (typeof input.language !== "string" || !["en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar", "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta", "und"].includes(input.language)) fail("language no está admitido.");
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
    "repeated-phrase": 0,
    "space-before-punctuation": 0,
    "missing-space-after-punctuation": 0,
    "multiple-spaces": 0,
    "lowercase-sentence-start": 0,
    "es-article-number-agreement": 0,
    "pt-article-number-agreement": 0,
    "es-subject-verb-agreement": 0,
    "pt-subject-verb-agreement": 0,
    "unmatched-closing-delimiter": 0,
    "unclosed-opening-delimiter": 0
  };
  let totalCandidates = 0;
  const storedCounts: Record<TextQualityRuleId, number> = {
    "repeated-word": 0,
    "repeated-phrase": 0,
    "space-before-punctuation": 0,
    "missing-space-after-punctuation": 0,
    "multiple-spaces": 0,
    "lowercase-sentence-start": 0,
    "es-article-number-agreement": 0,
    "pt-article-number-agreement": 0,
    "es-subject-verb-agreement": 0,
    "pt-subject-verb-agreement": 0,
    "unmatched-closing-delimiter": 0,
    "unclosed-opening-delimiter": 0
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

  // Comprobación estructural conservadora de delimitadores emparejados.
  // No analiza comillas rectas ni signos angulares ASCII para evitar apóstrofos,
  // operadores y usos matemáticos. Los offsets permanecen en unidades UTF-16.
  const delimiterPairs: Readonly<Record<string, string>> = Object.freeze({
    "(": ")", "[": "]", "{": "}",
    "（": "）", "［": "］", "｛": "｝",
    "【": "】", "〔": "〕", "〖": "〗", "〘": "〙", "〚": "〛",
    "「": "」", "『": "』", "《": "》", "〈": "〉",
    "﴿": "﴾"
  });
  const closingToOpening = new Map(
    Object.entries(delimiterPairs).map(([opening, closing]) => [closing, opening] as const)
  );
  const delimiterStack: { readonly character: string; readonly offset: number }[] = [];
  for (let offset = 0; offset < text.length; ) {
    const character = String.fromCodePoint(text.codePointAt(offset)!);
    if (Object.hasOwn(delimiterPairs, character)) {
      delimiterStack.push({ character, offset });
    } else if (closingToOpening.has(character)) {
      const expectedOpening = closingToOpening.get(character);
      const current = delimiterStack[delimiterStack.length - 1];
      if (!current || current.character !== expectedOpening) {
        add("unmatched-closing-delimiter", offset, offset + character.length,
          "El delimitador de cierre no tiene una apertura compatible inmediatamente pendiente; revisar la estructura manualmente.");
      } else {
        delimiterStack.pop();
      }
    }
    offset += character.length;
  }
  for (const opening of delimiterStack) {
    add("unclosed-opening-delimiter", opening.offset,
      opening.offset + opening.character.length,
      "El delimitador de apertura no tiene un cierre compatible posterior; revisar la estructura manualmente.");
  }

  let previousWord: RegExpMatchArray | undefined;
  // Compara secuencias literales de 2–5 palabras dentro de una misma unidad
  // lineal: entre palabras solo admite espacios horizontales; entre frases,
  // una coma seguida de espacios horizontales. No cruza puntuación ni párrafos.
  // La intención retórica sigue siendo una decisión humana.
  const phraseTokens = [...text.matchAll(WORD)];
  for (let startIndex = 0; startIndex < phraseTokens.length; startIndex += 1) {
    for (let phraseLength = 2; phraseLength <= 5; phraseLength += 1) {
      const secondIndex = startIndex + phraseLength;
      const firstLast = phraseTokens[startIndex + phraseLength - 1];
      const secondFirst = phraseTokens[secondIndex];
      const secondLast = phraseTokens[secondIndex + phraseLength - 1];
      if (!firstLast || !secondFirst || !secondLast ||
          firstLast.index === undefined || secondFirst.index === undefined ||
          secondLast.index === undefined) continue;
      const separator = text.slice(firstLast.index + firstLast[0].length, secondFirst.index);
      const boundary = /^,[ \t]+$/u.test(separator)
        ? "comma"
        : /^[.!?]+[)"'’»”]*[ \t]+$/u.test(separator)
          ? "sentence"
          : undefined;
      if (!boundary) continue;

      let equal = true;
      for (let offset = 0; offset < phraseLength; offset += 1) {
        const left = phraseTokens[startIndex + offset];
        const right = phraseTokens[secondIndex + offset];
        const previousLeft = offset === 0 ? undefined : phraseTokens[startIndex + offset - 1];
        const previousRight = offset === 0 ? undefined : phraseTokens[secondIndex + offset - 1];
        if (!left || !right || left.index === undefined || right.index === undefined) {
          equal = false;
          break;
        }
        if (previousLeft && previousRight &&
            (!/^[ \t]+$/u.test(text.slice(previousLeft.index + previousLeft[0].length, left.index)) ||
             !/^[ \t]+$/u.test(text.slice(previousRight.index + previousRight[0].length, right.index)))) {
          equal = false;
          break;
        }
        if (left[0].toLocaleLowerCase(locale(input.language)) !==
            right[0].toLocaleLowerCase(locale(input.language))) {
          equal = false;
          break;
        }
      }
      if (!equal) continue;
      add("repeated-phrase", secondFirst.index, secondLast.index + secondLast[0].length,
        boundary === "sentence"
          ? "Una secuencia breve de palabras se repite literalmente al comienzo de una oración posterior; puede ser recapitulación, énfasis, anáfora o redundancia y requiere revisión contextual."
          : "Una secuencia breve de palabras, separadas solo por espacios, se repite literalmente después de una coma; puede ser redundancia, énfasis o repetición retórica y requiere revisión contextual.");
      break;
    }
  }

  for (const current of text.matchAll(WORD)) {
    if (previousWord?.index !== undefined && current.index !== undefined) {
      const previousEnd = previousWord.index + previousWord[0].length;
      const between = text.slice(previousEnd, current.index);
      const previousToken = previousWord[0].toLocaleLowerCase(locale(input.language));
      const currentToken = current[0].toLocaleLowerCase(locale(input.language));
      // Repeticiones enfáticas con coma son frecuentes en diálogo y prosa expresiva.
      // La lista acotada evita clasificar como error ciertos intensificadores duplicados.
      const likelyEmphaticRepetition = between.includes(",") &&
        previousToken === currentToken &&
        (EMPHATIC_REPETITIONS[input.language]?.has(currentToken) ?? false);
      if (/^[ \t,;:]+$/u.test(between) &&
          previousToken === currentToken &&
          !likelyEmphaticRepetition) {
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
    // En francés, el espacio previo a ; : ! ? es convención tipográfica
    // (idealmente espace fine insécable); no debe marcarse como error.
    // La regla sigue detectando espacios indebidos antes de coma y punto.
    if (input.language === "fr" && /^[;:!?]$/u.test(sign)) continue;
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
    // Los dos puntos de esquemas URI (https://, ftp://, etc.) no son
    // puntuación de prosa y no deben recibir una inserción de espacio.
    if (sign === ":" &&
        /(?:^|[\s([{'"\u00ab])\p{L}[\p{L}\p{N}+.-]*$/u.test(text.slice(0, match.index)) &&
        /^\/\//u.test(text.slice(after))) continue;
    // Tampoco tratar la unidad de una ruta Windows (C:\\) como puntuación.
    if (sign === ":" &&
        /(?:^|[\s([{'"\u00ab])\p{L}$/u.test(text.slice(0, match.index)) &&
        /^[\\/]/u.test(text.slice(after))) continue;
    // Tras dos puntos, una comilla ASCII abre normalmente una cita:
    // el espacio va antes de ella. Tras coma/punto y coma puede cerrar una cita.
    const opensAsciiQuote = sign === ":" && /^["']/u.test(text.slice(after));
    // Si el signo está antes de una comilla/cierre, el espacio va después
    // del cierre, nunca dentro del segmento entrecomillado.
    let closingMarks = "";
    if (!opensAsciiQuote) {
      const tail = text.slice(after);
      const preceding = text.slice(0, match.index);
      // Consume una secuencia completa de cierres, incluso cuando una comilla
      // ASCII aparece antes de un paréntesis o corchete de cierre.
      for (let cursor = 0; cursor < tail.length; cursor += 1) {
        const mark = tail[cursor] ?? "";
        if (/^[\])}’»”]$/u.test(mark)) {
          closingMarks += mark;
          continue;
        }
        if (mark === '"' &&
            ((preceding.match(/"/gu)?.length ?? 0) + (closingMarks.match(/"/gu)?.length ?? 0)) % 2 === 1) {
          closingMarks += mark;
          continue;
        }
        if (mark === "'") {
          const opened = preceding.match(/(?:^|[\s([{—–])'/gu)?.length ?? 0;
          const closed = preceding.match(/\p{L}'(?=[\s.,;:!?)}\]])/gu)?.length ?? 0;
          if (opened > closed) {
            closingMarks += mark;
            continue;
          }
        }
        break;
      }
    }
    const insertionAt = after + closingMarks.length;
    const nextCharacter = text[insertionAt] ?? "";
    // Si después de los cierres viene otro signo de puntuación, forma parte
    // de la secuencia de puntuación exterior (por ejemplo, «No,»).).
    // La coma interior no debe provocar una inserción antes del punto.
    if (/[.,;:!?]/u.test(nextCharacter)) continue;
    if (closingMarks.length > 0 &&
        (insertionAt >= text.length || /\s/u.test(nextCharacter))) continue;
    add("missing-space-after-punctuation", match.index, insertionAt,
      "Puede faltar un espacio después del signo de puntuación y sus signos de cierre.",
      undefined, { offset: base + insertionAt, text: " " });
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
      ? /(?<![\p{L}\p{M}\p{N}_])(los|las|unos|unas)[^\S\r\n\u2028\u2029\u000B\u000C]+([\p{L}\p{M}]+)(?![\p{L}\p{M}\p{N}_])/giu
      : /(?<![\p{L}\p{M}\p{N}_])(os|as|uns|umas)[^\S\r\n\u2028\u2029\u000B\u000C]+([\p{L}\p{M}]+)(?![\p{L}\p{M}\p{N}_])/giu;
    for (const match of text.matchAll(pattern)) {
      if (match.index === undefined) continue;
      const noun = (match[2] ?? "").normalize("NFC").toLocaleLowerCase(language);
      // Solo se consideran sustantivos singulares incluidos explícitamente en
      // el vocabulario de alta frecuencia; no se infiere la categoría por sufijo.
      if (!SINGULAR_NOUNS[language].has(noun) || AMBIGUOUS_NOUN_VERB_FORMS[language].has(noun)) continue;
      const start = match.index;
      add(language === "es" ? "es-article-number-agreement" : "pt-article-number-agreement",
        start, start + match[0].length,
        language === "es"
          ? "Un determinante plural precede a una palabra incluida en el vocabulario limitado de sustantivos singulares frecuentes; comprueba la concordancia en contexto."
          : "Um determinante plural precede uma palavra incluída no vocabulário limitado de substantivos singulares frequentes; verifique a concordância no contexto.");
    }
  }


  if (input.language === "es" || input.language === "pt") {
    const language = input.language;
    // Captura pares de tokens Unicode para admitir formas acentuadas tanto
    // precompuestas como descompuestas; la consulta léxica se normaliza a NFC.
    // La evidencia sigue apuntando al texto original, sin normalizarlo.
    const subjectVerb = /(?<![\p{L}\p{M}\p{N}_])([\p{L}\p{M}]+)[^\S\r\n\u2028\u2029\u000B\u000C]+([\p{L}\p{M}]+)(?![\p{L}\p{M}\p{N}_])/gu;
    for (const match of text.matchAll(subjectVerb)) {
      if (match.index === undefined) continue;
      const subject = (match[1] ?? "").normalize("NFC").toLocaleLowerCase(language);
      const verb = (match[2] ?? "").normalize("NFC").toLocaleLowerCase(language);
      const expected = SUBJECT_PERSON[language][subject];
      const actual = FINITE_VERB_PERSON[language][verb];
      if (!expected || !actual || expected === actual) continue;
      const ruleId = language === "es" ? "es-subject-verb-agreement" : "pt-subject-verb-agreement";
      add(ruleId, match.index, match.index + match[0].length,
        language === "es"
          ? "El pronombre sujeto explícito y la forma verbal reconocida parecen corresponder a persona o número diferentes; comprueba la concordancia y el contexto."
          : "O pronome sujeito explícito e a forma verbal reconhecida parecem corresponder a pessoa ou número diferentes; verifique a concordância e o contexto.");
    }
  }

  // Los puntos suspensivos expresan pausa o suspensión y no bastan, por sí solos, para declarar una oración nueva.
  const sentenceStart = /(?:^|(?<!\.)[!?]+|(?<!\.)\.(?!\.))[\])}"'’»”]*\s+(?:—\s*)?([\p{Ll}])/gu;
  for (const match of text.matchAll(sentenceStart)) {
    if (match.index === undefined) continue;
    const letter = match[1] ?? "";
    const start = match.index + match[0].length - letter.length;
    const prefix = text.slice(Math.max(0, start - 32), start);
    // Evita señalar inicios que parecen continuar una abreviatura conocida.
    if (/(?:\b(?:sr|sra|dr|dra|d|dña|dno|prof|profa|ing|lic|etc|p\s*ej|eng|arq|mr|mrs|ms|miss|rev|gen|sen|rep)\.|\b(?:ee\.\s*uu|u\.s|u\.k|e\.g|i\.e|a\.m|p\.m)\.)\s*$/iu.test(prefix)) continue;
    // Iniciales personales consecutivas no bastan para afirmar que comenzó una oración.
    if (/(?:^|\s)(?:\p{Lu}\.\s*)+$/u.test(prefix)) continue;
    // Una cita cerrada seguida de un verbo de habla suele ser una acotación, no una oración nueva.
    const followsClosedQuote = /[.!?][\])}"'’»”]+\s*$/u.test(prefix);
    const attributionVerbs: Readonly<Partial<Record<EngineLanguage, RegExp>>> = {
      es: /^(?:dijo|preguntó|respondió|contestó|susurró|murmuró|gritó|exclamó|añadió|replicó|comentó|ordenó|advirtió|intervino|repuso|interrumpió)(?=$|[^\p{L}\p{M}\p{N}_])/iu,
      pt: /^(?:disse|perguntou|respondeu|retrucou|sussurrou|murmurou|gritou|exclamou|acrescentou|comentou|ordenou|avisou|interveio|retomou|interrompeu)(?=$|[^\p{L}\p{M}\p{N}_])/iu,
      en: /^(?:(?:he|she|they|i|we)\s+)?(?:said|asked|replied|answered|whispered|murmured|shouted|exclaimed|added|remarked|ordered|warned|interjected|continued|interrupted)(?=$|[^\p{L}\p{M}\p{N}_])/iu,
      und: /^(?!)/
    };
    const followsDialogueDash = /[.!?][\])}"'’»”]*\s+—\s*$/u.test(prefix);
    if ((followsClosedQuote || followsDialogueDash) &&
        (attributionVerbs[input.language]?.test(text.slice(start)) ?? false)) continue;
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
      "text-quality", input.projectId, input.documentId,
      input.revision, candidate.ruleId, candidate.start, candidate.end
    ].join(":");
    return {
      id,
      kind: "text-quality/" + candidate.ruleId,
      status: "candidate" as const,
      value: {
        ruleId: candidate.ruleId,
        severity: candidate.ruleId === "repeated-word" || candidate.ruleId.endsWith("article-number-agreement") || candidate.ruleId.endsWith("subject-verb-agreement") ? "warning" as const : "info" as const,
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
