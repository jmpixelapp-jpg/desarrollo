import test from "node:test";
import assert from "node:assert/strict";
import { collectLanguageEvidenceCandidates } from "../dist/language-evidence-candidates.js";
import {
  selectProvisionalLanguageCandidate,
  DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS,
  DEFAULT_MIN_LANGUAGE_EVIDENCE_TEXT_UNITS,
  DEFAULT_MIN_LANGUAGE_MARKER_LEAD
} from "../dist/language-candidate-selection.js";

const makeInput = (text, overrides = {}) => ({
  projectId: "candidate-selection-project",
  documentId: "chapter-1",
  revision: 1,
  blockId: "paragraph-1",
  startUtf16: 120,
  text,
  ...overrides
});

function collect(text, overrides = {}) {
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text, overrides));
  return { evidenceResult, selection: selectProvisionalLanguageCandidate({ evidenceResult }) };
}

test("suggests English only as a provisional candidate with several distinct markers", () => {
  const { evidenceResult, selection } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  );
  assert.equal(evidenceResult.language.tag, "und");
  assert.equal(selection.status, "candidate");
  assert.equal(selection.language.tag, "und");
  assert.equal(selection.provisionalCandidate?.baseLanguage, "en");
  assert.ok((selection.provisionalCandidate?.distinctMarkerCount ?? 0) >= DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS);
  assert.ok((selection.provisionalCandidate?.markerLead ?? 0) >= DEFAULT_MIN_LANGUAGE_MARKER_LEAD);
  assert.equal(selection.provisionalCandidate?.requiresIndependentReview, true);
});

test("suggests Spanish provisionally and preserves absolute UTF-16 spans", () => {
  const text = "Aunque la puerta estaba cerrada, la llave seguía dentro. Sin embargo, nadie quiso entrar porque la luz parecía apagada.";
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text));
  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(selection.status, "candidate");
  assert.equal(selection.provisionalCandidate?.baseLanguage, "es");
  for (const span of selection.provisionalCandidate?.evidenceSpans ?? []) {
    assert.equal(text.slice(span.startUtf16 - 120, span.endUtf16 - 120), span.text);
  }
});

test("abstains on a one-word and short text even when a marker exists", () => {
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput("the"));
  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "insufficient-text");
  assert.equal(selection.language.tag, "und");
});

test("abstains when the evidence scan is partial", () => {
  const text = "The and with from have this text. ".repeat(10);
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text, { limits: { maxTokens: 2 } }));
  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(evidenceResult.status, "partial");
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "partial-evidence");
});

test("abstains when two languages have insufficient marker separation", () => {
  const { evidenceResult } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  );
  // Remove any naturally detected German candidate before injecting the
  // controlled tie; otherwise the fixture itself creates a duplicate code.
  const candidates = evidenceResult.candidates
    .filter((candidate) => candidate.baseLanguage !== "de")
    .map((candidate) => ({ ...candidate }));
  const english = candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(english);
  const clone = {
    ...english,
    baseLanguage: "de",
    nameEs: "Alemán",
    evidence: english.evidence.map((span) => ({ ...span })),
    evidenceKinds: [...english.evidenceKinds]
  };
  candidates.push(clone);
  const tied = { ...evidenceResult, candidates };
  const selection = selectProvisionalLanguageCandidate({ evidenceResult: tied });
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "insufficient-separation");
});

test("rejects malformed source ranges and duplicate candidate codes", () => {
  const { evidenceResult } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped."
  );
  const first = evidenceResult.candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(first);
  const malformed = {
    ...evidenceResult,
    candidates: [{ ...first, evidence: [{ ...first.evidence[0], endUtf16: first.evidence[0].endUtf16 + 1 }] }]
  };
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: malformed }).status, "rejected");

  const duplicate = { ...evidenceResult, candidates: [first, first] };
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: duplicate }).status, "rejected");
});

test("validates threshold limits and preserves immutable result", () => {
  const { evidenceResult } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  );
  const invalid = selectProvisionalLanguageCandidate({ evidenceResult, limits: { minimumMarkerLead: 33 } });
  assert.equal(invalid.status, "rejected");
  const result = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.ok(Object.isFrozen(result));
  if (result.status !== "rejected") {
    assert.ok(Object.isFrozen(result.thresholds));
    assert.ok(Object.isFrozen(result.warnings));
  }
});


test("selects reviewable provisional candidates in controlled lexical fixtures for all 30 base languages", () => {
  const fixtures = [
    ["en", ["although", "because", "however", "therefore"]],
    ["zh", ["因为", "但是", "我们", "他们"], ""],
    ["es", ["aunque", "mientras", "siempre", "nunca"]],
    ["fr", ["toujours", "jamais", "cependant", "pourtant"]],
    ["de", ["während", "obwohl", "deshalb", "trotzdem"]],
    ["ru", ["потому", "чтобы", "никогда", "возможно"]],
    ["ja", ["です", "ます", "しかし", "それ"], ""],
    ["pt", ["sempre", "nunca", "embora", "portanto"]],
    ["it", ["perché", "sebbene", "tuttavia", "qualcuno"]],
    ["ar", ["لأن", "الكتاب", "جديد", "المنزل"]],
    ["ko", ["왜냐하면", "그래서", "그러나", "그동안"]],
    ["nl", ["terwijl", "hoewel", "daarom", "misschien"]],
    ["hi", ["क्योंकि", "लेकिन", "हालाँकि", "इसलिए"]],
    ["bn", ["কারণ", "কিন্তু", "যখন", "তখন"]],
    ["ur", ["کیونکہ", "نہیں", "کہانی", "وقت"]],
    ["tr", ["çünkü", "ancak", "rağmen", "birlikte"]],
    ["pl", ["ponieważ", "chociaż", "jednak", "zawsze"]],
    ["sv", ["eftersom", "medan", "därför", "fortfarande"]],
    ["fa", ["زیرا", "خوب", "داستان", "دوباره"]],
    ["id", ["karena", "tetapi", "namun", "selalu"]],
    ["vi", ["vì", "nhưng", "luôn", "chưa"]],
    ["el", ["επειδή", "αλλά", "πάντα", "ποτέ"]],
    ["he", ["מפני", "שלום", "אבל", "כאשר"]],
    ["uk", ["але", "завжди", "ніколи", "між"]],
    ["ro", ["deoarece", "întotdeauna", "niciodată", "poate"]],
    ["cs", ["protože", "ačkoli", "vždy", "nikdy"]],
    ["th", ["และ", "เป็น", "ใน", "ของ"], ""],
    ["da", ["selvom", "aldrig", "måske", "historie"]],
    ["no", ["alltid", "fortsatt", "sammen", "mennesker"]],
    ["ta", ["மற்றும்", "இது", "அது", "ஒரு"], ""]
  ];

  assert.equal(fixtures.length, 30);
  for (const [language, markers, separator = " "] of fixtures) {
    const phrase = markers.join(separator);
    const text = Array.from({ length: 7 }, () => phrase).join(separator + " ");
    const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text, { startUtf16: 120 }));
    assert.equal(evidenceResult.status, "complete", language + ": complete evidence");
    const selection = selectProvisionalLanguageCandidate({ evidenceResult });

    assert.equal(selection.status, "candidate", language + ": candidate status; " + (selection.status === "abstained" ? selection.abstentionReason : ""));
    assert.equal(selection.provisionalCandidate?.baseLanguage, language, language + ": leading candidate");
    assert.ok((selection.provisionalCandidate?.distinctMarkerCount ?? 0) >= DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS,
      language + ": distinct marker threshold");
    assert.ok((selection.provisionalCandidate?.markerLead ?? 0) >= DEFAULT_MIN_LANGUAGE_MARKER_LEAD,
      language + ": separation threshold");
    assert.equal(selection.language.tag, "und", language + ": official language remains unassigned");
    assert.equal(selection.language.status, "undetermined", language + ": official language remains undetermined");
    assert.equal(selection.provisionalCandidate?.requiresIndependentReview, true, language + ": review remains mandatory");
    assert.equal(selection.variantAnalysis.status, "not-evaluated", language + ": variants remain uncalibrated");

    for (const span of selection.provisionalCandidate?.evidenceSpans ?? []) {
      assert.equal(text.slice(span.startUtf16 - 120, span.endUtf16 - 120), span.text,
        language + ": literal UTF-16 evidence span");
    }
  }
});


test("abstains on a mixed English-Spanish block with balanced lexical markers", () => {
  const english = "although because however therefore";
  const spanish = "aunque mientras siempre nunca";
  const text = Array.from({ length: 7 }, () => english + " " + spanish).join(". ");
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text));
  assert.equal(evidenceResult.status, "complete");
  assert.ok(evidenceResult.candidates.some(item => item.baseLanguage === "en"));
  assert.ok(evidenceResult.candidates.some(item => item.baseLanguage === "es"));

  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "insufficient-separation");
  assert.equal(selection.provisionalCandidate, null);
  assert.equal(selection.language.tag, "und");
  assert.equal(selection.language.status, "undetermined");
});

test("abstains on Arabic-script text with shared Arabic-Persian-Urdu compatibility and weak lexical evidence", () => {
  const phrase = "هذا النص واضح في المنزل";
  const text = Array.from({ length: 7 }, () => phrase).join(" ");
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text));
  assert.equal(evidenceResult.status, "complete");
  const compatible = evidenceResult.candidates
    .filter(item => item.scriptCompatible)
    .map(item => item.baseLanguage);
  assert.ok(compatible.includes("ar"));
  assert.ok(compatible.includes("fa"));
  assert.ok(compatible.includes("ur"));

  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "insufficient-marker-evidence");
  assert.equal(selection.provisionalCandidate, null);
  assert.equal(selection.language.tag, "und");
});


test("rejects negative or internally inconsistent evidence omission counters", () => {
  const valid = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  ).evidenceResult;
  const mutations = [
    (value) => { value.metrics.omittedCandidates = -1; },
    (value) => { value.metrics.omittedEvidenceSpans = -1; },
    (value) => { value.metrics.candidateCountBeforeLimit += 1; },
    (value) => { value.metrics.omittedEvidenceSpans += 1; }
  ];

  for (const mutate of mutations) {
    const forged = JSON.parse(JSON.stringify(valid));
    mutate(forged);
    assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: forged }).status, "rejected");
  }
});

test("rejects unknown evidence kinds and altered writing-system compatibility", () => {
  const valid = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  ).evidenceResult;

  const unknownKind = JSON.parse(JSON.stringify(valid));
  const english = unknownKind.candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(english);
  english.evidenceKinds.push("invented-confidence");
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: unknownKind }).status, "rejected");

  const alteredScripts = JSON.parse(JSON.stringify(valid));
  const alteredEnglish = alteredScripts.candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(alteredEnglish);
  alteredEnglish.observedScripts = [];
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: alteredScripts }).status, "rejected");

  const alteredCompatibility = JSON.parse(JSON.stringify(valid));
  const incompatibleEnglish = alteredCompatibility.candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(incompatibleEnglish);
  incompatibleEnglish.scriptCompatible = false;
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: alteredCompatibility }).status, "rejected");
});

test("rejects unsupported writing-system status and malformed script counts", () => {
  const valid = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  ).evidenceResult;

  const unknownStatus = JSON.parse(JSON.stringify(valid));
  unknownStatus.writingSystem.status = "automatic-language-detected";
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: unknownStatus }).status, "rejected");

  const invalidCount = JSON.parse(JSON.stringify(valid));
  invalidCount.writingSystem.scripts[0].count = -1;
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: invalidCount }).status, "rejected");
});


test("rejects candidate labels that do not match the project language catalog", () => {
  const valid = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  ).evidenceResult;
  const forged = JSON.parse(JSON.stringify(valid));
  const english = forged.candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(english);
  english.nameEs = "Idioma inventado";
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: forged }).status, "rejected");
});

test("rejects writing-system totals and status that contradict the script counts", () => {
  const valid = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  ).evidenceResult;

  const mismatchedTotal = JSON.parse(JSON.stringify(valid));
  mismatchedTotal.writingSystem.letterCount += 1;
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: mismatchedTotal }).status, "rejected");

  const mismatchedStatus = JSON.parse(JSON.stringify(valid));
  mismatchedStatus.writingSystem.status = "mixed-script";
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: mismatchedStatus }).status, "rejected");

  const unclassifiedMismatch = JSON.parse(JSON.stringify(valid));
  unclassifiedMismatch.writingSystem.unclassifiedLetterCount = 1;
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: unclassifiedMismatch }).status, "rejected");
});
