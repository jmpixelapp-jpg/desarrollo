/**
 * Per-block Unicode script and direction profile.
 *
 * This module identifies writing systems, never languages. Script evidence such
 * as Arab/Hebr/Hani is not enough to distinguish languages that share it.
 * All source offsets are absolute UTF-16 offsets in the canonical document.
 */
export const MAX_SCRIPT_PROFILE_TEXT_UNITS = 1024 * 1024;
export const MAX_SCRIPT_PROFILE_BLOCK_ID_UNITS = 2_048;

export type UnicodeScriptCode =
  | "Latn" | "Cyrl" | "Grek" | "Arab" | "Hebr" | "Hani"
  | "Hira" | "Kana" | "Hang" | "Deva" | "Beng" | "Thai" | "Taml";

export type ScriptDirection = "ltr" | "rtl";
export type ScriptProfileStatus = "single-script" | "mixed-script" | "unclassified" | "no-letters";
export type TextDirectionFlow = "ltr" | "rtl" | "mixed" | "neutral" | "partially-determined" | "unclassified";
export type FirstStrongDirection = "ltr" | "rtl" | "none";

export interface UnicodeScriptCount {
  readonly code: UnicodeScriptCode;
  readonly count: number;
  readonly direction: ScriptDirection;
}

export type UnicodeBidiControlIssueCode =
  | "unmatched-pdf"
  | "unmatched-pdi"
  | "unclosed-embedding"
  | "unclosed-isolate";

export interface UnicodeBidiControlIssue {
  readonly code: UnicodeBidiControlIssueCode;
  readonly startUtf16: number;
  readonly endUtf16: number;
}

export type UnicodeBidiOverrideKind = "left-to-right-override" | "right-to-left-override";

export interface UnicodeBidiOverrideControl {
  readonly kind: UnicodeBidiOverrideKind;
  readonly startUtf16: number;
  readonly endUtf16: number;
}

export const MAX_UNICODE_BIDI_OVERRIDE_OCCURRENCES = 256;
export const MAX_UNICODE_BIDI_CONTROL_ISSUES = 1_024;

export interface UnicodeBidiControlAudit {
  /** True means explicit embeddings/isolates are structurally balanced; it does not mean visually safe. */
  readonly balanced: boolean;
  readonly controlCount: number;
  readonly directionalMarkCount: number;
  readonly matchedPairCount: number;
  readonly unmatchedPdfCount: number;
  readonly unmatchedPdiCount: number;
  readonly unclosedEmbeddingCount: number;
  readonly unclosedIsolateCount: number;
  /** LRO/RLO occurrences are reported separately from structural pairing. */
  readonly overrideControlCount: number;
  readonly overrideControls: readonly UnicodeBidiOverrideControl[];
  readonly omittedOverrideControls: number;
  /** Total structural issues, including locations omitted by the output budget. */
  readonly issueCount: number;
  readonly omittedIssueCount: number;
  readonly issues: readonly UnicodeBidiControlIssue[];
}

export interface ScriptProfileInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly blockId: string;
  /** Absolute inclusive UTF-16 start in the canonical source document. */
  readonly startUtf16: number;
  /** Optional total length of the same canonical document, in UTF-16 units. */
  readonly documentTextLengthUtf16?: number;
  readonly text: string;
  readonly limits?: {
    readonly maxTextUnits?: number;
  };
}

export interface ScriptProfileComplete {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.2.1";
  readonly operation: "profile-unicode-script-and-direction";
  readonly status: "complete";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly blockId: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
    readonly documentTextLengthUtf16?: number;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "script-profile-is-not-language-detection";
  };
  readonly writingSystem: {
    readonly status: ScriptProfileStatus;
    readonly scripts: readonly UnicodeScriptCount[];
    readonly unclassifiedLetterCount: number;
    readonly letterCount: number;
    readonly codePointCount: number;
  };
  readonly direction: {
    readonly flow: TextDirectionFlow;
    readonly firstStrong: FirstStrongDirection;
    readonly ltrLetterCount: number;
    readonly rtlLetterCount: number;
    readonly bidiControlCount: number;
    readonly controlAudit: UnicodeBidiControlAudit;
    readonly method: "first-strong-script-heuristic";
    readonly limitation: "not-full-unicode-bidi-resolution";
  };
}

export interface ScriptProfileFailure {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.2.1";
  readonly operation: "profile-unicode-script-and-direction";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly offsetUtf16?: number;
  };
}

export type UnicodeScriptProfileResult = ScriptProfileComplete | ScriptProfileFailure;

interface ScriptRule {
  readonly code: UnicodeScriptCode;
  readonly direction: ScriptDirection;
  readonly matcher: RegExp;
}

const SCRIPT_RULES: readonly ScriptRule[] = Object.freeze([
  { code: "Latn", direction: "ltr", matcher: /\p{Script=Latin}/u },
  { code: "Cyrl", direction: "ltr", matcher: /\p{Script=Cyrillic}/u },
  { code: "Grek", direction: "ltr", matcher: /\p{Script=Greek}/u },
  { code: "Arab", direction: "rtl", matcher: /\p{Script=Arabic}/u },
  { code: "Hebr", direction: "rtl", matcher: /\p{Script=Hebrew}/u },
  { code: "Hani", direction: "ltr", matcher: /\p{Script=Han}/u },
  { code: "Hira", direction: "ltr", matcher: /\p{Script=Hiragana}/u },
  { code: "Kana", direction: "ltr", matcher: /\p{Script=Katakana}/u },
  { code: "Hang", direction: "ltr", matcher: /\p{Script=Hangul}/u },
  { code: "Deva", direction: "ltr", matcher: /\p{Script=Devanagari}/u },
  { code: "Beng", direction: "ltr", matcher: /\p{Script=Bengali}/u },
  { code: "Thai", direction: "ltr", matcher: /\p{Script=Thai}/u },
  { code: "Taml", direction: "ltr", matcher: /\p{Script=Tamil}/u }
]);

const LETTER = /\p{Letter}/u;
const BIDI_CONTROL = /\p{Bidi_Control}/u;
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validId = (value: unknown, maxUnits = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maxUnits;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  offsetUtf16?: number
): ScriptProfileFailure {
  return {
    contractVersion: "1.0.0",
    engineVersion: "0.2.1",
    operation: "profile-unicode-script-and-direction",
    status,
    source: null,
    error: {
      code,
      message,
      ...(offsetUtf16 === undefined ? {} : { offsetUtf16 })
    }
  };
}

function firstIllFormedUtf16(text: string): number | null {
  for (let offset = 0; offset < text.length; offset++) {
    const unit = text.charCodeAt(offset);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(offset + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return offset;
      offset++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return offset;
    }
  }
  return null;
}

interface OpenBidiControl {
  readonly kind: "embedding" | "isolate";
  readonly startUtf16: number;
  readonly endUtf16: number;
}

/**
 * Checks explicit bidi-control nesting only. It is not the Unicode
 * Bidirectional Algorithm and must never be used to reorder or render text.
 */
function auditBidiControls(text: string, absoluteStartUtf16: number): UnicodeBidiControlAudit {
  const stack: OpenBidiControl[] = [];
  // Keep isolate positions separately so an unmatched PDI never scans the
  // entire embedding stack; hostile embedding/PDI sequences stay linear-time.
  const isolateStack: number[] = [];
  const issues: UnicodeBidiControlIssue[] = [];
  let controlCount = 0;
  let directionalMarkCount = 0;
  let matchedPairCount = 0;
  let unmatchedPdfCount = 0;
  let unmatchedPdiCount = 0;
  let unclosedEmbeddingCount = 0;
  let unclosedIsolateCount = 0;
  let issueCount = 0;
  let overrideControlCount = 0;
  const overrideControls: UnicodeBidiOverrideControl[] = [];
  let offsetUtf16 = 0;

  const addIssue = (code: UnicodeBidiControlIssueCode, startUtf16: number, endUtf16: number): void => {
    issueCount++;
    if (issues.length < MAX_UNICODE_BIDI_CONTROL_ISSUES) {
      issues.push(Object.freeze({ code, startUtf16, endUtf16 }));
    }
  };

  for (const character of text) {
    const codePoint = character.codePointAt(0);
    const startUtf16 = absoluteStartUtf16 + offsetUtf16;
    const endUtf16 = startUtf16 + character.length;

    if (codePoint === 0x061c || codePoint === 0x200e || codePoint === 0x200f) {
      controlCount++;
      directionalMarkCount++;
    } else if (codePoint === 0x202a || codePoint === 0x202b ||
               codePoint === 0x202d || codePoint === 0x202e) {
      controlCount++;
      stack.push(Object.freeze({ kind: "embedding", startUtf16, endUtf16 }));
      if (codePoint === 0x202d || codePoint === 0x202e) {
        overrideControlCount++;
        if (overrideControls.length < MAX_UNICODE_BIDI_OVERRIDE_OCCURRENCES) {
          overrideControls.push(Object.freeze({
            kind: codePoint === 0x202d ? "left-to-right-override" : "right-to-left-override",
            startUtf16,
            endUtf16
          }));
        }
      }
    } else if (codePoint === 0x202c) {
      controlCount++;
      const last = stack.at(-1);
      if (last?.kind === "embedding") {
        stack.pop();
        matchedPairCount++;
      } else {
        unmatchedPdfCount++;
        addIssue("unmatched-pdf", startUtf16, endUtf16);
      }
    } else if (codePoint === 0x2066 || codePoint === 0x2067 || codePoint === 0x2068) {
      controlCount++;
      isolateStack.push(stack.length);
      stack.push(Object.freeze({ kind: "isolate", startUtf16, endUtf16 }));
    } else if (codePoint === 0x2069) {
      controlCount++;
      const isolateIndex = isolateStack.pop() ?? -1;
      if (isolateIndex < 0) {
        unmatchedPdiCount++;
        addIssue("unmatched-pdi", startUtf16, endUtf16);
      } else {
        // The most recent isolate is the matching one; splice closes its nested
        // embeddings in one pass and each stack entry is removed at most once.
        stack.splice(isolateIndex);
        matchedPairCount++;
      }
    }

    offsetUtf16 += character.length;
  }

  for (const open of stack) {
    if (open.kind === "embedding") {
      unclosedEmbeddingCount++;
      addIssue("unclosed-embedding", open.startUtf16, open.endUtf16);
    } else {
      unclosedIsolateCount++;
      addIssue("unclosed-isolate", open.startUtf16, open.endUtf16);
    }
  }

  return Object.freeze({
    balanced: issueCount === 0,
    controlCount,
    directionalMarkCount,
    matchedPairCount,
    unmatchedPdfCount,
    unmatchedPdiCount,
    unclosedEmbeddingCount,
    unclosedIsolateCount,
    overrideControlCount,
    overrideControls: Object.freeze(overrideControls),
    omittedOverrideControls: overrideControlCount - overrideControls.length,
    issueCount,
    omittedIssueCount: issueCount - issues.length,
    issues: Object.freeze(issues)
  });
}

/**
 * Profiles one already-isolated canonical text block. It does not split the
 * document or infer a language from its script.
 */
export function profileUnicodeScriptAndDirection(input: unknown): UnicodeScriptProfileResult {
  if (!isRecord(input)) {
    return failure("rejected", "invalid-input", "La solicitud debe ser un objeto.");
  }

  const {
    projectId, documentId, revision, blockId, startUtf16, text,
    documentTextLengthUtf16
  } = input;

  if (!validId(projectId) || !validId(documentId) || !validId(blockId, MAX_SCRIPT_PROFILE_BLOCK_ID_UNITS) ||
      !safeInteger(revision) || revision < 0 ||
      !safeInteger(startUtf16) || startUtf16 < 0 ||
      typeof text !== "string") {
    return failure("rejected", "invalid-source-block", "Se requiere identidad, revisión, blockId, offset UTF-16 absoluto y texto válidos.");
  }

  const maxTextUnits = isRecord(input.limits)
    ? input.limits.maxTextUnits ?? MAX_SCRIPT_PROFILE_TEXT_UNITS
    : input.limits === undefined ? MAX_SCRIPT_PROFILE_TEXT_UNITS : null;
  if (!safeInteger(maxTextUnits) || maxTextUnits < 0 ||
      maxTextUnits > MAX_SCRIPT_PROFILE_TEXT_UNITS) {
    return failure("rejected", "invalid-text-budget", "El límite de texto debe ser entero, no negativo y no superar el máximo del módulo.");
  }
  if (text.length > maxTextUnits) {
    return failure("rejected", "text-budget-exceeded", "El bloque supera el presupuesto UTF-16 de esta operación.");
  }

  const endUtf16 = startUtf16 + text.length;
  if (!Number.isSafeInteger(endUtf16)) {
    return failure("rejected", "source-offset-overflow", "El rango UTF-16 absoluto supera el entero seguro.");
  }
  if (documentTextLengthUtf16 !== undefined &&
      (!safeInteger(documentTextLengthUtf16) || documentTextLengthUtf16 < endUtf16)) {
    return failure("rejected", "source-range-out-of-document", "El bloque excede la longitud declarada del documento.");
  }

  const malformedOffset = firstIllFormedUtf16(text);
  if (malformedOffset !== null) {
    return failure("rejected", "ill-formed-utf16", "El bloque contiene una unidad sustituta UTF-16 aislada.", startUtf16 + malformedOffset);
  }

  const counts = new Map<UnicodeScriptCode, number>();
  for (const rule of SCRIPT_RULES) counts.set(rule.code, 0);
  let codePointCount = 0;
  let letterCount = 0;
  let unclassifiedLetterCount = 0;
  let ltrLetterCount = 0;
  let rtlLetterCount = 0;
  const controlAudit = auditBidiControls(text, startUtf16);
  const bidiControlCount = controlAudit.controlCount;
  let firstStrong: FirstStrongDirection = "none";

  try {
    for (const character of text) {
      codePointCount++;
      if (!LETTER.test(character)) continue;

      letterCount++;
      let matchedRule: ScriptRule | undefined;
      for (const rule of SCRIPT_RULES) {
        if (rule.matcher.test(character)) {
          matchedRule = rule;
          break;
        }
      }

      if (matchedRule === undefined) {
        unclassifiedLetterCount++;
        continue;
      }

      counts.set(matchedRule.code, (counts.get(matchedRule.code) ?? 0) + 1);
      if (matchedRule.direction === "rtl") rtlLetterCount++;
      else ltrLetterCount++;

      if (firstStrong === "none") firstStrong = matchedRule.direction;
    }
  } catch {
    return failure("unavailable", "unicode-property-unavailable", "El runtime no admite las propiedades Unicode requeridas por el perfil.");
  }

  const scripts: UnicodeScriptCount[] = [];
  for (const rule of SCRIPT_RULES) {
    const count = counts.get(rule.code) ?? 0;
    if (count > 0) scripts.push(Object.freeze({
      code: rule.code,
      count,
      direction: rule.direction
    }));
  }

  const scriptKinds = scripts.length + (unclassifiedLetterCount > 0 ? 1 : 0);
  const writingStatus: ScriptProfileStatus =
    letterCount === 0 ? "no-letters" :
    scriptKinds === 0 ? "unclassified" :
    scriptKinds === 1 && unclassifiedLetterCount === 0 ? "single-script" :
    scriptKinds === 1 ? "unclassified" : "mixed-script";

  const directionFlow: TextDirectionFlow =
    ltrLetterCount > 0 && rtlLetterCount > 0 ? "mixed" :
    unclassifiedLetterCount > 0 && (ltrLetterCount > 0 || rtlLetterCount > 0) ? "partially-determined" :
    rtlLetterCount > 0 ? "rtl" :
    ltrLetterCount > 0 ? "ltr" :
    unclassifiedLetterCount > 0 ? "unclassified" : "neutral";

  return Object.freeze({
    contractVersion: "1.0.0",
    engineVersion: "0.2.1",
    operation: "profile-unicode-script-and-direction",
    status: "complete",
    source: Object.freeze({
      projectId,
      documentId,
      revision,
      blockId,
      startUtf16,
      endUtf16,
      textLengthUtf16: text.length,
      ...(documentTextLengthUtf16 === undefined ? {} : { documentTextLengthUtf16 })
    }),
    language: Object.freeze({
      tag: "und",
      status: "undetermined",
      reason: "script-profile-is-not-language-detection"
    }),
    writingSystem: Object.freeze({
      status: writingStatus,
      scripts: Object.freeze(scripts),
      unclassifiedLetterCount,
      letterCount,
      codePointCount
    }),
    direction: Object.freeze({
      flow: directionFlow,
      firstStrong,
      ltrLetterCount,
      rtlLetterCount,
      bidiControlCount,
      controlAudit,
      method: "first-strong-script-heuristic",
      limitation: "not-full-unicode-bidi-resolution"
    })
  });
}
