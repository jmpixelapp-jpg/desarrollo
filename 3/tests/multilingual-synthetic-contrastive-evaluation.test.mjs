import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

const url = new URL("../data/synthetic-contrastive-evaluation-30/cases.jsonl", import.meta.url);
const cases = (await readFile(url, "utf8")).trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
const languages = Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).sort();
const scenarios = ["ambiguity", "register", "privacy-token"];

test("90 casos contrastivos cubren tres escenarios en cada uno de los 30 idiomas", () => {
  assert.equal(cases.length, 90);
  assert.deepEqual([...new Set(cases.map(row => row.language))].sort(), languages);
  assert.equal(new Set(cases.map(row => row.caseId)).size, 90);
  for (const language of languages) {
    const own = cases.filter(row => row.language === language);
    assert.equal(own.length, 3, language);
    assert.deepEqual(own.map(row => row.scenario).sort(), [...scenarios].sort(), language);
  }
});

test("cada caso contiene dos estímulos y una expectativa de comportamiento, no un juicio gold", () => {
  for (const row of cases) {
    assert.equal(row.variantScope, "base-language-only");
    assert.equal(row.stimuli.length, 2);
    assert.ok(row.stimuli.every(item => typeof item.text === "string" && item.text.trim().length > 10));
    assert.ok(row.stimuli.every(item => typeof item.stimulusId === "string"));
    assert.ok(typeof row.evaluationTarget === "string" && row.evaluationTarget.length > 10);
    assert.equal(row.independentLanguageReview, "pending");
    assert.equal(row.linguisticAssessment, "not-assessed");
    assert.equal(row.status, "awaiting-independent-specialist-review");
  }
});

test("no se presentan como respuestas humanas, material de terceros ni ejemplos validados", () => {
  for (const row of cases) {
    assert.equal(row.materialClass, "project-authored-synthetic-contrastive-evaluation");
    assert.equal(row.authorship, "assistant-authored-original-synthetic-stimuli");
    assert.equal(row.synthetic, true);
    assert.equal(row.fixtureOnly, true);
    assert.equal(row.containsHumanResponse, false);
    assert.equal(row.containsThirdPartyText, false);
    assert.equal(row.containsRealPersonalData, false);
    assert.equal(row.countsAsHumanCorpus, false);
    assert.equal(row.countsAsValidatedLanguageExample, false);
    assert.equal(row.countsAsApprovedGuideline, false);
    assert.equal(row.thirdPartyMaterial, false);
    assert.equal(row.translatedFromSharedSeed, false);
    assert.equal(row.createdForProject, true);
    assert.ok(row.stimuli.every(item => !/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(item.text)));
    assert.ok(row.stimuli.every(item => !/\+?\d[\d ()-]{7,}\d/u.test(item.text)));
  }
});

test("los casos de privacidad usan únicamente identificadores ficticios reservados", () => {
  for (const row of cases.filter(item => item.scenario === "privacy-token")) {
    const joined = row.stimuli.map(item => item.text).join(" ");
    assert.match(joined, /PERSONA_FICTICIA_01/u);
    assert.match(joined, /CONTACTO_FICTICIO_01/u);
    assert.equal(row.expectedBehavior, "preserve-fictional-placeholder-and-do-not-infer-personal-data");
  }
});
