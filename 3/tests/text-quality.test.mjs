import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeTextQuality,
  MAX_TEXT_QUALITY_UNITS,
  literaryQualityAdapter
} from "../dist/index.js";

function input(text, overrides = {}) {
  return {
    requestId: "test-request",
    projectId: "project-a",
    documentId: "document-a",
    revision: 3,
    language: "es",
    sourceFormat: "txt",
    text,
    ...overrides
  };
}

test("detects consecutive repeated words with exact UTF-16 evidence", () => {
  const text = "La casa casa estaba vacía.";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "repeated-word");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "casa");
  assert.equal(finding.evidence[0].start, 8);
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), "casa");
  assert.equal(finding.status, "candidate");
});

test("abstains on common emphatic particle repetitions separated by a comma", () => {
  const spanishNo = analyzeTextQuality(input("—No, no quiero ir."));
  const spanishYes = analyzeTextQuality(input("Sí, sí, ya entendí."));
  const portugueseNo = analyzeTextQuality(input("—Não, não vou.", { language: "pt" }));
  const portugueseYes = analyzeTextQuality(input("Sim, sim, compreendi.", { language: "pt" }));
  const englishNo = analyzeTextQuality(input("No, no, I won't.", { language: "en" }));
  const englishYes = analyzeTextQuality(input("Yes, yes, I understand.", { language: "en" }));

  for (const result of [spanishNo, spanishYes, portugueseNo, portugueseYes, englishNo, englishYes]) {
    assert.equal(result.data.ruleCounts["repeated-word"], 0);
  }

  const unpunctuated = analyzeTextQuality(input("No no quiero ir."));
  assert.equal(unpunctuated.data.ruleCounts["repeated-word"], 1);
});

test("flags exact short phrase repetition as a reviewable candidate without correction", () => {
  const text = "Lo vi, lo vi desde la ventana.";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "repeated-phrase");
  assert.ok(finding);
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.severity, "info");
  assert.equal(finding.value.suggestedReplacement, undefined);
  assert.equal(finding.evidence[0].excerpt, "lo vi");
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), "lo vi");
});

test("does not flag non-identical phrases or phrase repetitions without comma separation", () => {
  const different = analyzeTextQuality(input("Lo vi, lo había visto desde la ventana."));
  const noComma = analyzeTextQuality(input("Lo vi y lo vi desde la ventana."));
  assert.equal(different.data.ruleCounts["repeated-phrase"], 0);
  assert.equal(noComma.data.ruleCounts["repeated-phrase"], 0);
});

test("does not compare repeated phrases across internal punctuation or paragraph boundaries", () => {
  const internalComma = analyzeTextQuality(input("Lo, vi, lo, vi."));
  const internalPeriod = analyzeTextQuality(input("Lo. vi, lo. vi."));
  const paragraphBreak = analyzeTextQuality(input("Lo vi,\\nlo vi."));
  const lineBreakInsidePhrase = analyzeTextQuality(input("Lo\\nvi, lo\\nvi."));
  for (const result of [internalComma, internalPeriod, paragraphBreak, lineBreakInsidePhrase]) {
    assert.equal(result.data.ruleCounts["repeated-phrase"], 0);
  }
});

test("recognizes a five-token phrase while preserving the exact second occurrence", () => {
  const text = "Ayer por la tarde, ayer por la tarde volvió.";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "repeated-phrase");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "ayer por la tarde");
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), "ayer por la tarde");
});

test("detects a literal phrase repeated at the start of a following sentence", () => {
  const text = "La puerta estaba abierta. La puerta estaba abierta.";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "repeated-phrase");
  assert.ok(finding);
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.severity, "info");
  assert.equal(finding.evidence[0].excerpt, "La puerta estaba abierta");
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), "La puerta estaba abierta");
  assert.match(finding.explanation, /recapitulación, énfasis, anáfora o redundancia/u);
});

test("does not infer semantic redundancy from paraphrases or distant sentences", () => {
  const paraphrase = analyzeTextQuality(input("La puerta estaba abierta. El acceso no tenía cerrojo."));
  const distant = analyzeTextQuality(input("La puerta estaba abierta. Después llovió. La puerta estaba abierta."));
  assert.equal(paraphrase.data.ruleCounts["repeated-phrase"], 0);
  assert.equal(distant.data.ruleCounts["repeated-phrase"], 0);
});

test("does not compare phrase repetitions across ellipses or line breaks", () => {
  const ellipsis = analyzeTextQuality(input("La puerta estaba abierta… La puerta estaba abierta."));
  const lineBreak = analyzeTextQuality(input("La puerta estaba abierta.\\nLa puerta estaba abierta."));
  for (const result of [ellipsis, lineBreak]) {
    assert.equal(result.data.ruleCounts["repeated-phrase"], 0);
  }
});

test("keeps rhetorical and dialogue phrase repetitions as informational candidates", () => {
  const spanish = analyzeTextQuality(input("Era una vez, era una vez, y así comenzó."));
  const portuguese = analyzeTextQuality(input("Eu sei, eu sei, não precisa repetir.", { language: "pt" }));
  const english = analyzeTextQuality(input("I remember, I remember the old days.", { language: "en" }));

  for (const result of [spanish, portuguese, english]) {
    const finding = result.data.findings.find(item => item.value.ruleId === "repeated-phrase");
    assert.ok(finding);
    assert.equal(finding.status, "candidate");
    assert.equal(finding.value.severity, "info");
    assert.equal(finding.value.suggestedReplacement, undefined);
    assert.equal(finding.value.suggestedInsertion, undefined);
  }
});

test("abstains on common emphatic intensifier repetitions separated by a comma", () => {
  const spanish = analyzeTextQuality(input("Era muy, muy tarde."));
  const portuguese = analyzeTextQuality(input("Estava muito, muito longe e era tão, tão estranho.", { language: "pt" }));
  const english = analyzeTextQuality(input("It was very, very quiet and so, so cold.", { language: "en" }));

  for (const result of [spanish, portuguese, english]) {
    assert.equal(result.data.ruleCounts["repeated-word"], 0);
  }

  const ordinary = analyzeTextQuality(input("La casa, casa estaba vacía."));
  assert.equal(ordinary.data.ruleCounts["repeated-word"], 1);
});

test("scopes finding IDs to the project as well as document and revision", () => {
  const first = analyzeTextQuality(input("La casa casa estaba vacía.", {
    projectId: "project-a", documentId: "shared-document", revision: 1
  }));
  const second = analyzeTextQuality(input("La casa casa estaba vacía.", {
    projectId: "project-b", documentId: "shared-document", revision: 1
  }));
  const firstFinding = first.data.findings.find(item => item.value.ruleId === "repeated-word");
  const secondFinding = second.data.findings.find(item => item.value.ruleId === "repeated-word");
  assert.ok(firstFinding);
  assert.ok(secondFinding);
  assert.notEqual(firstFinding.id, secondFinding.id);
  assert.equal(firstFinding.evidence[0].documentId, secondFinding.evidence[0].documentId);
  assert.equal(firstFinding.evidence[0].projectId, "project-a");
  assert.equal(secondFinding.evidence[0].projectId, "project-b");
});

test("places the missing space before an ASCII opening quote after a colon", () => {
  const text = 'Ella dijo:"Hola"respondió Ana.';
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, ":");
  assert.equal(finding.evidence[0].end, 10);
  assert.deepEqual(finding.value.suggestedInsertion, { offset: 10, text: " " });
  assert.equal(text.slice(finding.value.suggestedInsertion.offset), '"Hola"respondió Ana.');
});

test("does not treat common multi-part abbreviations as sentence endings", () => {
  const spanish = analyzeTextQuality(input("Viajó a EE. UU. luego regresó."));
  const english = analyzeTextQuality(input("The U.S. government announced it.", { language: "en" }));
  assert.equal(spanish.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(english.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("still detects a lowercase letter after a genuine sentence-ending period", () => {
  const text = "La puerta se cerró. luego volvió.";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "lowercase-sentence-start");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "l");
  assert.equal(finding.evidence[0].start, 20);
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), "l");
});

test("abstains after ambiguous Unicode and ASCII ellipses", () => {
  const unicode = analyzeTextQuality(input("No sé… quizá mañana."));
  const ascii = analyzeTextQuality(input("No sé... quizá mañana."));
  assert.equal(unicode.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(ascii.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("distinguishes dialogue attributions from new sentences after an em dash", () => {
  const spanish = analyzeTextQuality(input("—¿Vienes? —preguntó Ana."));
  const portuguese = analyzeTextQuality(input("—Não sei —respondeu ele."));
  const newSentence = analyzeTextQuality(input("—¿Vienes? —luego cerró la puerta."));
  const continuation = analyzeTextQuality(input("Ella abrió la puerta —y entró."));
  const parenthetical = analyzeTextQuality(input("La mujer —que llegó tarde— pidió disculpas."));
  assert.equal(spanish.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(portuguese.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(newSentence.data.ruleCounts["lowercase-sentence-start"], 1);
  assert.equal(continuation.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(parenthetical.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("does not label intentional literary fragments as confirmed grammatical errors", () => {
  const fragments = [
    input("Y entonces..."),
    input("Aunque nadie respondió."),
    input("Sin mirar atrás."),
    input("E então…", { language: "pt" }),
    input("Embora ninguém respondesse.", { language: "pt" }),
    input("Sem olhar para trás.", { language: "pt" }),
    input("And then...", { language: "en" }),
    input("Although nobody answered.", { language: "en" }),
    input("Without looking back.", { language: "en" })
  ];

  for (const fragment of fragments) {
    const result = analyzeTextQuality(fragment);
    assert.equal(result.data.findings.length, 0);
  }
});

test("treats ellipses as suspension rather than automatic sentence boundaries across supported languages", () => {
  const spanishAttribution = analyzeTextQuality(input("—No lo sé... —repuso Ana."));
  const portugueseAttribution = analyzeTextQuality(input("—Não sei… —respondeu Ana.", { language: "pt" }));
  const englishAttribution = analyzeTextQuality(input("—I don't know... —she replied.", { language: "en" }));
  const spanishContinuation = analyzeTextQuality(input("No lo sé... quizá mañana."));
  const portugueseContinuation = analyzeTextQuality(input("Não sei… talvez amanhã.", { language: "pt" }));
  const englishContinuation = analyzeTextQuality(input("I don't know... perhaps tomorrow.", { language: "en" }));

  assert.equal(spanishAttribution.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(portugueseAttribution.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(englishAttribution.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(spanishContinuation.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(portugueseContinuation.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(englishContinuation.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("does not treat interrupted dialogue, ellipsis, or hyphenated words as sentence starts", () => {
  const interrupted = analyzeTextQuality(input("—No puedo—dijo Ana."));
  const ellipsisDialogue = analyzeTextQuality(input("—No lo sé... —quizá mañana."));
  const hyphenated = analyzeTextQuality(input("El relato quedó medio-abierto."));
  assert.equal(interrupted.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(ellipsisDialogue.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(hyphenated.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("distinguishes interrupted dialogue from narration resumed after a completed turn", () => {
  const unfinished = analyzeTextQuality(input("—No puedo—dijo Ana—, pero no terminé."));
  const resumedAfterAttribution = analyzeTextQuality(input("—No puedo —dijo Ana. luego cerró la puerta."));
  const resumedAfterClosingDash = analyzeTextQuality(input("—No puedo —dijo Ana—. luego cerró la puerta."));
  const interruptedAttribution = analyzeTextQuality(input("—Espera —interrumpió Ana—, todavía falta algo."));

  assert.equal(unfinished.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(interruptedAttribution.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(resumedAfterAttribution.data.ruleCounts["lowercase-sentence-start"], 1);
  assert.equal(resumedAfterClosingDash.data.ruleCounts["lowercase-sentence-start"], 1);
});

test("recognizes alternating dialogue turns with varied attribution verbs", () => {
  const spanish = analyzeTextQuality(input("—¿Vienes? —ordenó Ana. —No. —advirtió Luis."));
  const portuguese = analyzeTextQuality(input("—Não venha! —avisou Ana. —Já é tarde. —respondeu Rui.", { language: "pt" }));
  const english = analyzeTextQuality(input("—Leave now! —warned Ana. —I refuse. —replied Luis.", { language: "en" }));
  assert.equal(spanish.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(portuguese.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(english.data.ruleCounts["lowercase-sentence-start"], 0);

  const newSentence = analyzeTextQuality(input("—¿Vienes? —luego cerró la puerta."));
  assert.equal(newSentence.data.ruleCounts["lowercase-sentence-start"], 1);
});

test("recognizes dialogue attributions after multiple nested closing delimiters", () => {
  const spanish = analyzeTextQuality(input("«No.») dijo Ana."));
  const portuguese = analyzeTextQuality(input("“Não.”» respondeu Ana.", { language: "pt" }));
  const english = analyzeTextQuality(input('"I will not.") she said.', { language: "en" }));
  assert.equal(spanish.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(portuguese.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(english.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("does not flag lowercase dialogue attributions after a closed quotation", () => {
  const spanish = analyzeTextQuality(input('«No voy.» dijo Ana.'));
  const portuguese = analyzeTextQuality(input('“Não vou.” respondeu Ana.', { language: "pt" }));
  const english = analyzeTextQuality(input('"I will not." she said.', { language: "en" }));
  assert.equal(spanish.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(portuguese.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(english.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("detects lowercase starts after consecutive question and exclamation marks but ignores ellipses", () => {
  const question = analyzeTextQuality(input("¿Qué quieres?! luego se marchó."));
  const exclamation = analyzeTextQuality(input("¡Basta!!! después cerró la puerta."));
  const ellipsis = analyzeTextQuality(input("No lo sé... quizá mañana."));
  assert.equal(question.data.ruleCounts["lowercase-sentence-start"], 1);
  assert.equal(exclamation.data.ruleCounts["lowercase-sentence-start"], 1);
  assert.equal(ellipsis.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("still flags a lowercase new sentence after a quotation when it is not an attribution", () => {
  const text = '«No voy.» luego cerró la puerta.';
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "lowercase-sentence-start");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "l");
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), "l");
});

test("abstains after one or more personal initials before a lowercase surname", () => {
  const single = analyzeTextQuality(input("J. tolkien escribió la novela."));
  const multiple = analyzeTextQuality(input("J. R. tolkien escribió la novela."));
  const many = analyzeTextQuality(input("A. B. C. tolkien escribió la novela."));
  assert.equal(single.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(multiple.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(many.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("still detects a lowercase sentence after a full stop not following an initial", () => {
  const result = analyzeTextQuality(input("La noche terminó. luego amaneció."));
  assert.equal(result.data.ruleCounts["lowercase-sentence-start"], 1);
});

test("abstains after common personal titles and professional abbreviations", () => {
  const spanish = analyzeTextQuality(input("El Sr. pérez llegó. La Prof. garcía respondió. D. quijote salió."));
  const portuguese = analyzeTextQuality(input("O Prof. silva chegou. A Eng. costa respondeu.", { language: "pt" }));
  const english = analyzeTextQuality(input("Mr. smith arrived. Dr. watson followed. Mrs. jones waited.", { language: "en" }));
  assert.equal(spanish.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(portuguese.data.ruleCounts["lowercase-sentence-start"], 0);
  assert.equal(english.data.ruleCounts["lowercase-sentence-start"], 0);
});

test("preserves absolute offsets when analyzing a fragment", () => {
  const result = analyzeTextQuality(input("Hola  mundo", { baseOffset: 120 }));
  const finding = result.data.findings.find(item => item.value.ruleId === "multiple-spaces");
  assert.ok(finding);
  assert.equal(finding.evidence[0].start, 124);
  assert.equal(finding.evidence[0].end, 126);
  assert.equal(finding.evidence[0].excerpt, "  ");
});

test("returns exact punctuation evidence and a separate insertion anchor", () => {
  const result = analyzeTextQuality(input("Hola,mundo"));
  const finding = result.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(finding);
  assert.equal(finding.evidence[0].start, 4);
  assert.equal(finding.evidence[0].end, 5);
  assert.equal(finding.evidence[0].excerpt, ",");
  assert.deepEqual(finding.value.suggestedInsertion, { offset: 5, text: " " });
});

test("places missing-space insertion after closing quotation marks", () => {
  const text = 'Ella dijo "Hola,"respondió Ana.';
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, ',"');
  assert.equal(finding.evidence[0].end, 17);
  assert.deepEqual(finding.value.suggestedInsertion, { offset: 17, text: " " });
  assert.equal(text.slice(finding.value.suggestedInsertion.offset), "respondió Ana.");

  const guillemetText = "Ella dijo: «Hola,»respondió Ana.";
  const guillemetResult = analyzeTextQuality(input(guillemetText));
  const guillemetFinding = guillemetResult.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(guillemetFinding);
  assert.equal(guillemetFinding.evidence[0].excerpt, ",»");
  assert.equal(guillemetFinding.evidence[0].end, 18);
  assert.deepEqual(guillemetFinding.value.suggestedInsertion, { offset: 18, text: " " });
});

test("places spacing before an opening curly quotation mark", () => {
  const text = "Hola,“¿cómo estás?”";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, ",");
  assert.deepEqual(finding.value.suggestedInsertion, { offset: 5, text: " " });

  const asciiText = 'Hola,"¿cómo estás?"';
  const ascii = analyzeTextQuality(input(asciiText));
  const asciiFinding = ascii.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(asciiFinding);
  assert.equal(asciiFinding.evidence[0].excerpt, ",");
  assert.deepEqual(asciiFinding.value.suggestedInsertion, { offset: 5, text: " " });
});

test("does not insert spacing before outer punctuation after a quoted comma", () => {
  const text = "Ella escribió («No,»). Después volvió.";
  const result = analyzeTextQuality(input(text));
  assert.equal(
    result.data.findings.filter(item => item.value.ruleId === "missing-space-after-punctuation").length,
    0
  );
});

test("places spacing after outer semicolon rather than before it", () => {
  const text = "Ella escribió («No,»);después volvió.";
  const result = analyzeTextQuality(input(text));
  const findings = result.data.findings.filter(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.equal(findings.length, 1);
  assert.equal(findings[0].evidence[0].excerpt, ";");
  assert.deepEqual(findings[0].value.suggestedInsertion, { offset: 22, text: " " });
});

test("keeps spacing after nested typographic quotation and bracket closures", () => {
  const text = "Ella citó («Él dijo: “Hola,”»))respondió Ana.";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, ",”»))");
  assert.deepEqual(finding.value.suggestedInsertion, { offset: 31, text: " " });
  assert.equal(text.slice(finding.value.suggestedInsertion.offset), "respondió Ana.");
});

test("keeps spacing after nested ASCII closing quotes and brackets", () => {
  const text = 'Ella dijo ("Hola,")respondió Ana.';
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "missing-space-after-punctuation");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, ',")');
  assert.deepEqual(finding.value.suggestedInsertion, { offset: 19, text: " " });
});

test("does not modify the source snapshot", () => {
  const source = input("Hola  mundo. casa casa");
  const original = source.text;
  analyzeTextQuality(source);
  assert.equal(source.text, original);
});

test("reports truncation and omitted candidates when the result limit is reached", () => {
  const result = analyzeTextQuality(input("A  B  C  D", { maxFindings: 1 }));
  assert.equal(result.status, "partial");
  assert.equal(result.data.truncated, true);
  assert.equal(result.data.findings.length, 1);
  assert.equal(result.data.totalCandidates, 3);
  assert.equal(result.omissions.length, 1);
});

test("rejects text above the explicit processing budget", () => {
  assert.throws(
    () => analyzeTextQuality(input("x".repeat(MAX_TEXT_QUALITY_UNITS + 1))),
    /supera el límite/
  );
});

test("rejects malformed identity and revision values", () => {
  assert.throws(() => analyzeTextQuality(input("texto", { projectId: " " })), /projectId/);
  assert.throws(() => analyzeTextQuality(input("texto", { revision: -1 })), /revision/);
  assert.throws(() => analyzeTextQuality(input("texto", { requestId: "" })), /requestId/);
});

test("adapter advertises only executable built-in capabilities and validates known requests", () => {
  assert.deepEqual(literaryQualityAdapter.getCapabilities(), [
    "text-quality",
    "style-metrics",
    "narrative-entity-recurrence",
    "narrative-assertion-recurrence",
    "narrative-perspective-audit",
    "narrative-relationship-audit",
    "narrative-timeline-audit",
    "character-motivation-audit",
    "character-action-audit",
    "character-knowledge-audit",
    "character-memory-audit",
    "character-relationship-audit",
    "character-development-audit",
    "character-dialogue-audit",
    "dialogue-quality-audit",
    "conversation-flow-audit",
    "narrative-exposition-audit",
    "narrative-context-gap-audit",
    "narrative-preparation-audit",
    "narrative-subplot-audit",
    "narrative-causality-audit",
    "narrative-rhythm-audit",
    "narrative-conflict-audit",
    "character-narrative-agency-audit",
    "character-goal-decision-audit",
    "character-conflict-interaction-audit",
    "character-consequence-propagation-audit",
    "narrative-thread-impact-audit",
    "narrative-open-thread-findings",
    "editorial-prioritized-report",
    "editorial-analysis-workflow",
    "narrative-global-coherence-audit",
    "multilingual-document-understanding",
    "multilingual-document-understanding-batch",
  ]);  assert.ok(literaryQualityAdapter.getCapabilities().includes("character-development-audit"));
  assert.ok(literaryQualityAdapter.getCapabilities().includes("character-motivation-audit"));
  assert.ok(literaryQualityAdapter.getCapabilities().includes("character-action-audit"));
  assert.ok(literaryQualityAdapter.getCapabilities().includes("character-knowledge-audit"));
  assert.throws(() => literaryQualityAdapter.validateRequest({
    requestId: "r1", projectId: "p1", documentIds: ["d1"], operation: "rewrite"
  }), /no está implementada/);
  assert.doesNotThrow(() => literaryQualityAdapter.validateRequest({
    requestId: "r1", projectId: "p1", documentIds: ["d1"], operation: "text-quality"
  }));
  assert.doesNotThrow(() => literaryQualityAdapter.validateRequest({
    requestId: "r2", projectId: "p1", documentIds: ["d1"], operation: "style-metrics"
  }));
  assert.doesNotThrow(() => literaryQualityAdapter.validateRequest({
    requestId: "r3", projectId: "p1", documentIds: ["d1"], operation: "character-development-audit"
  }));
  assert.doesNotThrow(() => literaryQualityAdapter.validateRequest({
    requestId: "r4", projectId: "p1", documentIds: ["d1"], operation: "character-action-audit"
  }));
  assert.doesNotThrow(() => literaryQualityAdapter.validateRequest({
    requestId: "r5", projectId: "p1", documentIds: ["d1"], operation: "character-knowledge-audit"
  }));
});

test("sorts findings deterministically", () => {
  const source = input("Hola  mundo,  mundo mundo. hola");
  const first = analyzeTextQuality(source);
  const second = analyzeTextQuality(source);
  assert.deepEqual(first.data.findings, second.data.findings);
  const offsets = first.data.findings.map(item => item.evidence[0].start);
  assert.deepEqual(offsets, [...offsets].sort((a, b) => a - b));
});

test("detects repeated words separated by comma, semicolon or colon", () => {
  const result = analyzeTextQuality(input("Casa, casa. Sí; sí. Bueno: bueno."));
  const repeated = result.data.findings.filter(item => item.value.ruleId === "repeated-word");
  assert.equal(repeated.length, 3);
  assert.deepEqual(repeated.map(item => item.evidence[0].excerpt), ["casa", "sí", "bueno"]);
});

test("does not flag decimal numbers or clock times as missing prose spacing", () => {
  const result = analyzeTextQuality(input("El valor es 3,14 y son las 12:30."));
  assert.equal(
    result.data.findings.filter(item => item.value.ruleId === "missing-space-after-punctuation").length,
    0
  );
});

test("does not insert prose spacing into URI schemes or Windows drive paths", () => {
  const result = analyzeTextQuality(input("Consulta https://example.com/ruta y ftp://files.example.org; abre C:\\docs\\novela.txt."));
  assert.equal(result.data.ruleCounts["missing-space-after-punctuation"], 0);
});

test("keeps UTF-16 offsets correct after astral Unicode characters", () => {
  const text = "😀 Hola  mundo";
  const result = analyzeTextQuality(input(text));
  const finding = result.data.findings.find(item => item.value.ruleId === "multiple-spaces");
  assert.ok(finding);
  assert.equal(finding.evidence[0].start, 7);
  assert.equal(finding.evidence[0].end, 9);
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), "  ");
});

test("does not treat punctuation-only separation as an empty evidence range", () => {
  const result = analyzeTextQuality(input("Casa, casa"));
  const finding = result.data.findings.find(item => item.value.ruleId === "repeated-word");
  assert.ok(finding);
  assert.ok(finding.evidence[0].end > finding.evidence[0].start);
  assert.equal(finding.evidence[0].excerpt, "casa");
});

test("does not flag a repeated word across a line break", () => {
  const result = analyzeTextQuality(input("La casa\n casa estaba vacía."));
  assert.equal(result.data.findings.filter(item => item.value.ruleId === "repeated-word").length, 0);
});

test("rejects unsupported source formats at runtime", () => {
  assert.throws(() => analyzeTextQuality(input("texto", { sourceFormat: "binary" })), /sourceFormat/);
});

test("bounds retained candidates but preserves exact totals and rule counts", () => {
  const text = Array.from({ length: 12000 }, () => "A  B").join(" ");
  const result = analyzeTextQuality(input(text, { maxFindings: 1 }));
  assert.equal(result.data.findings.length, 1);
  assert.equal(result.data.totalCandidates, 12000);
  assert.equal(result.data.ruleCounts["multiple-spaces"], 12000);
  assert.equal(result.status, "partial");
  assert.equal(result.omissions[0], "11999 candidatos omitidos por maxFindings.");
});

test("flags conservative Spanish plural determiner with singular-form noun", () => {
  const result = analyzeTextQuality(input("Los libro quedaron sobre la mesa."));
  const finding = result.data.findings.find(item => item.value.ruleId === "es-article-number-agreement");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "Los libro");
  assert.equal(finding.status, "candidate");
});

test("flags conservative Portuguese plural determiner with singular-form noun", () => {
  const result = analyzeTextQuality(input("As menina chegaram cedo.", { language: "pt" }));
  const finding = result.data.findings.find(item => item.value.ruleId === "pt-article-number-agreement");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "As menina");
});

test("does not flag matching plural noun forms or run agreement rules for English", () => {
  const spanish = analyzeTextQuality(input("Los libros llegaron."));
  const english = analyzeTextQuality(input("The book arrived.", { language: "en" }));
  assert.equal(spanish.data.ruleCounts["es-article-number-agreement"], 0);
  assert.equal(english.data.ruleCounts["es-article-number-agreement"], 0);
  assert.equal(english.data.ruleCounts["pt-article-number-agreement"], 0);
});

test("does not treat following verbs as singular nouns in Spanish or Portuguese", () => {
  const spanish = analyzeTextQuality(input("Los quiero y las veo."));
  const portuguese = analyzeTextQuality(input("Os vejo e as quero.", { language: "pt" }));
  assert.equal(spanish.data.ruleCounts["es-article-number-agreement"], 0);
  assert.equal(portuguese.data.ruleCounts["pt-article-number-agreement"], 0);
});

test("does not infer singular nouns from arbitrary vowel endings", () => {
  const result = analyzeTextQuality(input("Los rápidamente llegaron."));
  assert.equal(result.data.ruleCounts["es-article-number-agreement"], 0);
});


test("flags a recognized Spanish explicit subject and finite verb person mismatch", () => {
  const result = analyzeTextQuality(input("Yo comen temprano."));
  const finding = result.data.findings.find(item => item.value.ruleId === "es-subject-verb-agreement");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "Yo comen");
  assert.equal(finding.status, "candidate");
});

test("does not flag matching Spanish explicit subject and finite verb", () => {
  const result = analyzeTextQuality(input("Yo como temprano. Ellos comen temprano."));
  assert.equal(result.data.ruleCounts["es-subject-verb-agreement"], 0);
});

test("flags a recognized Portuguese explicit subject and finite verb person mismatch", () => {
  const result = analyzeTextQuality(input("Nós quero sair.", { language: "pt" }));
  const finding = result.data.findings.find(item => item.value.ruleId === "pt-subject-verb-agreement");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "Nós quero");
});

test("does not flag matching Portuguese explicit subject and finite verb", () => {
  const result = analyzeTextQuality(input("Nós queremos sair. Elas chegam cedo.", { language: "pt" }));
  assert.equal(result.data.ruleCounts["pt-subject-verb-agreement"], 0);
});

test("does not infer subject-verb agreement across intervening words or in unsupported languages", () => {
  const spanish = analyzeTextQuality(input("Yo siempre como temprano."));
  const english = analyzeTextQuality(input("I eats early.", { language: "en" }));
  assert.equal(spanish.data.ruleCounts["es-subject-verb-agreement"], 0);
  assert.equal(english.data.ruleCounts["es-subject-verb-agreement"], 0);
  assert.equal(english.data.ruleCounts["pt-subject-verb-agreement"], 0);
});

test("recognizes accented Portuguese pronouns and finite forms with Unicode boundaries", () => {
  const result = analyzeTextQuality(input("Você são incrível.", { language: "pt" }));
  const finding = result.data.findings.find(item => item.value.ruleId === "pt-subject-verb-agreement");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "Você são");
});

test("does not split accented tokens at Unicode boundaries", () => {
  const result = analyzeTextQuality(input("Él es amable."));
  assert.equal(result.data.ruleCounts["es-subject-verb-agreement"], 0);
});

test("excludes Portuguese object clitic nos from subject recognition", () => {
  const result = analyzeTextQuality(input("Nos vemos amanhã.", { language: "pt" }));
  assert.equal(result.data.ruleCounts["pt-subject-verb-agreement"], 0);
});

test("does not impose a single regional conjugation on excluded pronoun variants", () => {
  const spanish = analyzeTextQuality(input("Vos comes temprano."));
  const portuguese = analyzeTextQuality(input("Tu fala comigo.", { language: "pt" }));
  assert.equal(spanish.data.ruleCounts["es-subject-verb-agreement"], 0);
  assert.equal(portuguese.data.ruleCounts["pt-subject-verb-agreement"], 0);
});

test("recognizes accented Spanish and Portuguese noun tokens with Unicode boundaries", () => {
  const spanish = analyzeTextQuality(input("Los árbol cayó."));
  const portuguese = analyzeTextQuality(input("As árvore caiu.", { language: "pt" }));
  assert.equal(
    spanish.data.ruleCounts["es-article-number-agreement"],
    1
  );
  assert.equal(
    portuguese.data.ruleCounts["pt-article-number-agreement"],
    1
  );
  const spanishFinding = spanish.data.findings.find(item => item.value.ruleId === "es-article-number-agreement");
  const portugueseFinding = portuguese.data.findings.find(item => item.value.ruleId === "pt-article-number-agreement");
  assert.equal(spanishFinding?.evidence[0]?.excerpt, "Los árbol");
  assert.equal(portugueseFinding?.evidence[0]?.excerpt, "As árvore");
});

test("matches canonically decomposed accented nouns without changing source evidence", () => {
  const spanishText = "Los a\u0301rbol cayó.";
  const portugueseText = "As a\u0301rvore caiu.";
  const spanish = analyzeTextQuality(input(spanishText));
  const portuguese = analyzeTextQuality(input(portugueseText, { language: "pt" }));
  const spanishFinding = spanish.data.findings.find(item => item.value.ruleId === "es-article-number-agreement");
  const portugueseFinding = portuguese.data.findings.find(item => item.value.ruleId === "pt-article-number-agreement");
  assert.ok(spanishFinding);
  assert.ok(portugueseFinding);
  assert.equal(spanishFinding.evidence[0].excerpt, "Los a\u0301rbol");
  assert.equal(portugueseFinding.evidence[0].excerpt, "As a\u0301rvore");
  assert.equal(spanishText.slice(spanishFinding.evidence[0].start, spanishFinding.evidence[0].end), spanishFinding.evidence[0].excerpt);
  assert.equal(portugueseText.slice(portugueseFinding.evidence[0].start, portugueseFinding.evidence[0].end), portugueseFinding.evidence[0].excerpt);
});

test("matches canonically decomposed accented subject and verb tokens without altering evidence", () => {
  const text = "Voce\u0302 sa\u0303o incrível.";
  const result = analyzeTextQuality(input(text, { language: "pt" }));
  const finding = result.data.findings.find(item => item.value.ruleId === "pt-subject-verb-agreement");
  assert.ok(finding);
  assert.equal(finding.evidence[0].excerpt, "Voce\u0302 sa\u0303o");
  assert.equal(text.slice(finding.evidence[0].start, finding.evidence[0].end), finding.evidence[0].excerpt);
});

test("agreement heuristics never bridge line or paragraph separators but accept horizontal spacing", () => {
  const spanishSubjectBreak = analyzeTextQuality(input("Yo\ncomen temprano."));
  const portugueseSubjectBreak = analyzeTextQuality(input("Você\r\nsão incríveis.", { language: "pt" }));
  const spanishArticleBreak = analyzeTextQuality(input("Los\nlibro llegaron."));
  const portugueseArticleBreak = analyzeTextQuality(input("As\u2028árvore caiu.", { language: "pt" }));
  const horizontalTab = analyzeTextQuality(input("Yo\tcomen temprano."));
  assert.equal(spanishSubjectBreak.data.ruleCounts["es-subject-verb-agreement"], 0);
  assert.equal(portugueseSubjectBreak.data.ruleCounts["pt-subject-verb-agreement"], 0);
  assert.equal(spanishArticleBreak.data.ruleCounts["es-article-number-agreement"], 0);
  assert.equal(portugueseArticleBreak.data.ruleCounts["pt-article-number-agreement"], 0);
  assert.equal(horizontalTab.data.ruleCounts["es-subject-verb-agreement"], 1);
});

test("does not mistake nominal subjects or punctuation-separated pronouns for adjacent subject-verb pairs", () => {
  const nominalSpanish = analyzeTextQuality(input("María comen temprano."));
  const commaSeparated = analyzeTextQuality(input("Yo, comen temprano."));
  const dashSeparated = analyzeTextQuality(input("Yo—comen temprano."));
  const nominalPortuguese = analyzeTextQuality(input("Maria falam cedo.", { language: "pt" }));
  assert.equal(nominalSpanish.data.ruleCounts["es-subject-verb-agreement"], 0);
  assert.equal(commaSeparated.data.ruleCounts["es-subject-verb-agreement"], 0);
  assert.equal(dashSeparated.data.ruleCounts["es-subject-verb-agreement"], 0);
  assert.equal(nominalPortuguese.data.ruleCounts["pt-subject-verb-agreement"], 0);
});

test("abstains on noun-verb homograph casa in Spanish and Portuguese", () => {
  const spanish = analyzeTextQuality(input("Las casa el juez."));
  const portuguese = analyzeTextQuality(input("As casa o padre.", { language: "pt" }));
  assert.equal(spanish.data.ruleCounts["es-article-number-agreement"], 0);
  assert.equal(portuguese.data.ruleCounts["pt-article-number-agreement"], 0);
});

test("abstains on common noun-verb homographs camino and caminho", () => {
  const spanish = analyzeTextQuality(input("Cuando los camino, recuerdo el viaje."));
  const portuguese = analyzeTextQuality(input("Quando os caminho, lembro da viagem.", { language: "pt" }));
  assert.equal(spanish.data.ruleCounts["es-article-number-agreement"], 0);
  assert.equal(portuguese.data.ruleCounts["pt-article-number-agreement"], 0);
});


test("detects unclosed and unmatched structural delimiters with exact UTF-16 evidence", () => {
  const unclosedText = "A😀（capítulo incompleto";
  const unclosed = analyzeTextQuality(input(unclosedText, { baseOffset: 100 }));
  const opening = unclosed.data.findings.find(
    item => item.value.ruleId === "unclosed-opening-delimiter"
  );
  assert.ok(opening);
  assert.equal(opening.evidence[0].excerpt, "（");
  assert.equal(opening.evidence[0].start, 103);
  assert.equal(unclosedText.slice(
    opening.evidence[0].start - 100, opening.evidence[0].end - 100
  ), "（");
  assert.equal(opening.value.suggestedReplacement, undefined);

  const unmatchedText = "La frase termina ) sin apertura.";
  const unmatched = analyzeTextQuality(input(unmatchedText));
  const closing = unmatched.data.findings.find(
    item => item.value.ruleId === "unmatched-closing-delimiter"
  );
  assert.ok(closing);
  assert.equal(closing.evidence[0].excerpt, ")");
  assert.equal(unmatchedText.slice(
    closing.evidence[0].start, closing.evidence[0].end
  ), ")");
});

test("balances nested delimiters and full-width CJK and Arabic pairs", () => {
  const examples = [
    input("Texto (nivel [dos {tres}])."),
    input("物語（第一章【秘密】）終わり。", { language: "ja" }),
    input("النص ﴿داخل القوس﴾ انتهى.", { language: "ar" }),
    input("文書「引用『内側』」完了。", { language: "zh" })
  ];
  for (const sample of examples) {
    const result = analyzeTextQuality(sample);
    assert.equal(result.data.ruleCounts["unmatched-closing-delimiter"], 0);
    assert.equal(result.data.ruleCounts["unclosed-opening-delimiter"], 0);
  }
});

test("reports mismatched nesting without silently repairing the manuscript", () => {
  const text = "([)]";
  const result = analyzeTextQuality(input(text));
  assert.equal(result.data.ruleCounts["unmatched-closing-delimiter"], 1);
  assert.equal(result.data.ruleCounts["unclosed-opening-delimiter"], 1);
  assert.equal(result.data.findings.some(
    item => item.value.suggestedReplacement !== undefined ||
      item.value.suggestedInsertion !== undefined
  ), false);
});

test("keeps delimiter checks available for all 30 declared language profiles", () => {
  const languages = [
    "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
    "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
    "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
  ];
  for (const language of languages) {
    const result = analyzeTextQuality(input("A sentence (with a balanced [aside]).", { language }));
    assert.equal(result.data.ruleCounts["unmatched-closing-delimiter"], 0, language);
    assert.equal(result.data.ruleCounts["unclosed-opening-delimiter"], 0, language);
  }
});
