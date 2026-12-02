import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-character-goal-decision-60-v0.1.0.jsonl", import.meta.url);
export const CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
export const SCRIPTS = {
  en:"Latn",zh:"Hans",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",pt:"Latn",it:"Latn",
  ar:"Arab",ko:"Hang",nl:"Latn",hi:"Deva",bn:"Beng",ur:"Arab",tr:"Latn",pl:"Latn",sv:"Latn",
  fa:"Arab",id:"Latn",vi:"Latn",el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",cs:"Latn",th:"Thai",da:"Latn",no:"Latn",ta:"Taml"
};
const RTL = new Set(["ar","ur","fa","he"]);

function assertSpan(text, span, label) {
  assert.ok(span && typeof span.text === "string" && span.text.length > 0, label + ": missing text");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), label + ": invalid offsets");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 > span.startUtf16, label + ": invalid range");
  assert.equal(text.slice(span.startUtf16, span.endUtf16), span.text, label + ": UTF-16 span does not match");
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string");
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line, i) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("invalid JSONL line " + (i + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "expected 60 records");
  const ids = rows.map(row => row.entryId);
  const sentences = rows.map(row => row.sentence);
  assert.equal(new Set(ids).size, 60, "duplicate IDs");
  assert.equal(new Set(sentences).size, 60, "duplicate example texts");
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...CODES].sort(), "missing language");

  const perLanguage = new Map();
  const perKind = new Map();
  const byPair = new Map();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-CHARACTER-GOAL-DECISION-60-2026-12-02");
    assert.equal(row.family, "narrative-goals-decisions");
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.languageTag, row.languageCode);
    assert.equal(row.variantTag, row.languageCode);
    assert.ok(CODES.includes(row.languageCode), "unknown language " + row.languageCode);
    assert.deepEqual(row.scriptCodes, [SCRIPTS[row.languageCode]]);
    assert.equal(row.direction, RTL.has(row.languageCode) ? "rtl" : "ltr");
    assert.equal(row.offsetUnit, "utf16");
    assert.equal(row.packageIntegration, false);
    assert.equal(row.authorship?.status, "assistant-authored-original-draft");
    assert.equal(row.authorship?.writtenDirectlyInTargetLanguage, true);
    assert.equal(row.authorship?.translatedFrom, null);
    assert.equal(row.authorship?.externalTextCopied, false);
    assert.equal(row.sourcePolicy, "no-third-party-dataset-used");
    assert.equal(row.review?.nativeSpeakerStatus, "pending");
    assert.equal(row.review?.rightsStatus, "pending-human-review");
    assert.equal(row.review?.privacyStatus, "pending");
    assert.equal(row.review?.goldStatus, "not-gold");
    assert.equal(row.review?.empiricalCorpusStatus, "not-empirical-corpus");
    assert.equal(row.characterId, "niko-" + row.languageCode);
    assert.ok(typeof row.characterName === "string" && row.characterName.length > 0);
    assert.equal(row.timelineId, "village-library-repair-" + row.languageCode);
    assert.equal(row.goalId, "reopen-reading-room-" + row.languageCode);
    assert.ok(typeof row.sentence === "string" && row.sentence.length > 0);
    assertSpan(row.sentence, row.sentenceSpan, "sentenceSpan");
    assertSpan(row.sentence, row.characterSpan, "characterSpan");
    assert.equal(row.characterSpan.text, row.characterName);

    if (row.sampleKind === "stated-character-goal") {
      assert.equal(row.phase, "established");
      assert.equal(row.alignmentCandidate, "goal-stated");
      assert.equal(row.goalStatus, "explicitly-stated");
      assert.equal(row.decisionId, null);
      assert.equal(row.chronologyOrder, 100);
      assertSpan(row.sentence, row.goalExpressionSpan, "goalExpressionSpan");
      assert.equal(row.decisionExpressionSpan, undefined);
      assert.equal(row.reallocatedResourceSpan, undefined);
    } else if (row.sampleKind === "goal-challenging-decision") {
      assert.equal(row.phase, "challenged");
      assert.equal(row.alignmentCandidate, "challenges-stated-goal");
      assert.equal(row.goalStatus, "previously-established");
      assert.equal(row.decisionId, "repair-bridge-with-reserved-boards-" + row.languageCode);
      assert.equal(row.chronologyOrder, 200);
      assert.equal(row.decisionEffectCandidate, "uses-resource-reserved-for-stated-goal-on-urgent-alternative");
      assert.deepEqual(row.alternativeReadings, ["urgent-short-term-tradeoff","deliberate-sacrifice","changed-priority"]);
      assertSpan(row.sentence, row.decisionExpressionSpan, "decisionExpressionSpan");
      assertSpan(row.sentence, row.reallocatedResourceSpan, "reallocatedResourceSpan");
      assert.ok(row.decisionExpressionSpan.startUtf16 <= row.reallocatedResourceSpan.startUtf16);
      assert.ok(row.decisionExpressionSpan.endUtf16 >= row.reallocatedResourceSpan.endUtf16);
      assert.ok(typeof row.analysisNoteEs === "string" && row.analysisNoteEs.includes("no una contradicción confirmada"));
      assert.equal(row.goalExpressionSpan, undefined);
    } else {
      assert.fail("unexpected sample kind: " + row.sampleKind);
    }

    perLanguage.set(row.languageCode, (perLanguage.get(row.languageCode) ?? 0) + 1);
    perKind.set(row.sampleKind, (perKind.get(row.sampleKind) ?? 0) + 1);
    const pair = byPair.get(row.languageCode) ?? [];
    pair.push(row);
    byPair.set(row.languageCode, pair);
  }

  for (const code of CODES) {
    assert.equal(perLanguage.get(code), 2, "expected two records for " + code);
    const pair = byPair.get(code);
    assert.equal(pair.length, 2);
    const goal = pair.find(row => row.sampleKind === "stated-character-goal");
    const decision = pair.find(row => row.sampleKind === "goal-challenging-decision");
    assert.ok(goal && decision, "missing goal-decision pair for " + code);
    assert.equal(goal.characterId, decision.characterId);
    assert.equal(goal.timelineId, decision.timelineId);
    assert.equal(goal.goalId, decision.goalId);
    assert.ok(goal.chronologyOrder < decision.chronologyOrder, "goal must precede the challenging decision");
  }
  assert.equal(perKind.get("stated-character-goal"), 30);
  assert.equal(perKind.get("goal-challenging-decision"), 30);
  assert.equal(perKind.size, 2);

  return {
    records: rows.length,
    languages: perLanguage.size,
    statedGoals: perKind.get("stated-character-goal"),
    challengingDecisions: perKind.get("goal-challenging-decision"),
    linkedCharacterGoalPairs: byPair.size,
    uniqueIds: new Set(ids).size,
    uniqueExamples: new Set(sentences).size,
    verifiedUtf16Spans: rows.reduce((sum, row) => sum + (row.sampleKind === "stated-character-goal" ? 3 : 4), 0)
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log("OWN-BASE-CHARACTER-GOAL-DECISION-60: " + result.records + " records across " + result.languages + "/30 languages; valid.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
