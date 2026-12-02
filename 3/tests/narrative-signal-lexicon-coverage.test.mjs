import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeNarrativeSignals,
  NARRATIVE_SIGNAL_LEXICONS
} from "../dist/narrative-signal-analysis.js";

test("ejecuta las cinco familias de señales léxicas declaradas en cada uno de los 30 idiomas", () => {
  const entries = Object.entries(NARRATIVE_SIGNAL_LEXICONS);
  assert.equal(entries.length, 30);

  for (const [language, lexicon] of entries) {
    const selected = {
      action: lexicon.action[0],
      speech: lexicon.speech[0],
      temporal: lexicon.temporal[0],
      negation: lexicon.negation[0],
      pronoun: lexicon.pronouns[0]
    };
    for (const [kind, value] of Object.entries(selected)) {
      assert.equal(typeof value, "string", language + ": falta señal " + kind);
      assert.ok(value.length > 0, language + ": señal vacía " + kind);
    }

    const text = Object.values(selected).join(" ") + ".";
    const snapshot = {
      projectId: "original-30-language-fixture",
      documentId: "signals-" + language,
      revision: 1,
      language,
      sourceFormat: "txt",
      text
    };
    const report = analyzeNarrativeSignals({
      requestId: "five-signals-" + language,
      snapshot
    });

    for (const [kind, value] of Object.entries(selected)) {
      const signal = report.signals.find(item => item.kind === kind);
      assert.ok(signal, language + ": no se detectó " + kind);
      assert.equal(signal.value, value, language + ": valor incorrecto para " + kind);
      assert.equal(
        text.slice(signal.evidence.start, signal.evidence.end),
        value,
        language + ": evidencia UTF-16 incorrecta para " + kind
      );
      assert.equal(signal.evidence.projectId, snapshot.projectId);
      assert.equal(signal.evidence.documentId, snapshot.documentId);
      assert.equal(signal.evidence.revision, snapshot.revision);
    }
  }
});
