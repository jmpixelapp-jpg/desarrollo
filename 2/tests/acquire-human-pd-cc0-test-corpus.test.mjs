import assert from "node:assert/strict";
import test from "node:test";
import {
  assertExplicitCc0Evidence,
  assertExplicitLicenseEvidence,
  assertWikisourcePageUrlMatchesTitle,
  wikisourceHtmlToText
} from "../scripts/acquire-human-pd-cc0-test-corpus.mjs";

test("DATA-163 extracts literal Tamil text and preserves line boundaries", () => {
  const html = [
    '<div class="mw-parser-output">',
    "<h2>அறிஞன்</h2>",
    "<p>தமிழ் மொழியில் மனிதர் எழுதிய வரிகள்.</p>",
    "<p>நீரினில் கமழப் பூத்த நிகரிலாக் கமலம்.</p>",
    "</div>"
  ].join("");
  const text = wikisourceHtmlToText(html);
  assert.match(text, /அறிஞன்/u);
  assert.match(text, /தமிழ் மொழியில்/u);
  assert.match(text, /நீரினில்/u);
  assert.match(text, /\n/u);
  assert.equal(text.includes("<p>"), false);
});

test("DATA-163 decodes entities but removes scripts and references", () => {
  const text = wikisourceHtmlToText(
    '<p>CC0&nbsp;1.0 &amp; No Copyright</p><script>secret text</script>' +
    '<sup class="reference">[1]</sup><p>இது உரை.</p>'
  );
  assert.match(text, /CC0 1\.0 & No Copyright/u);
  assert.match(text, /இது உரை/u);
  assert.equal(text.includes("secret text"), false);
  assert.equal(text.includes("[1]"), false);
});

test("DATA-163 accepts only the complete source-specific CC0 evidence set", () => {
  assert.equal(assertExplicitCc0Evidence(
    "Universal (CC0 1.0) Public Domain Dedication. No Copyright. Tamil Virtual Academy collaboration.",
    ["CC0 1.0", "No Copyright", "Tamil Virtual Academy"]
  ), true);
  assert.throws(
    () => assertExplicitCc0Evidence(
      "Public Domain. Free to read. No Copyright.",
      ["CC0 1.0", "No Copyright", "Tamil Virtual Academy"]
    ),
    /evidencia CC0 está incompleta/u
  );
});

test("DATA-163 verifies the official CC0 legal-code URL in the rendered source HTML", () => {
  const evidenceText = "No Copyright. Tamil Virtual Academy collaboration.";
  const evidenceHtml =
    '<a href="https://creativecommons.org/publicdomain/zero/1.0/legalcode">Legal code</a>';
  assert.equal(assertExplicitCc0Evidence(
    evidenceText,
    ["No Copyright", "Tamil Virtual Academy"],
    evidenceHtml,
    ["creativecommons.org/publicdomain/zero/1.0/legalcode"]
  ), true);
  assert.throws(
    () => assertExplicitCc0Evidence(
      evidenceText,
      ["No Copyright", "Tamil Virtual Academy"],
      "<a href=\"https://creativecommons.org/licenses/by/4.0/\">CC BY</a>",
      ["creativecommons.org/publicdomain/zero/1.0/legalcode"]
    ),
    /evidencia CC0 está incompleta/u
  );
});

test("DATA-163 refuses empty or unbounded HTML responses", () => {
  assert.throws(() => wikisourceHtmlToText(""), /vacío/u);
  assert.throws(() => wikisourceHtmlToText("<p>x</p>".repeat(3_000_000)), /supera el límite/u);
});


test("DATA-164 pins source URLs to the exact reviewed Wikisource page titles", () => {
  assert.equal(
    assertWikisourcePageUrlMatchesTitle(
      "https://ta.wikisource.org/wiki/%E0%AE%85%E0%AE%B1%E0%AE%BF%E0%AE%9E%E0%AE%A9%E0%AF%8D",
      "அறிஞன்"
    ),
    true
  );
  assert.equal(
    assertWikisourcePageUrlMatchesTitle(
      "https://ta.wikisource.org/wiki/அறிஞன்/அறிஞன்",
      "அறிஞன்/அறிஞன்"
    ),
    true
  );
  assert.throws(
    () => assertWikisourcePageUrlMatchesTitle(
      "https://ta.wikisource.org/wiki/மற்றொரு_நூல்",
      "அறிஞன்"
    ),
    /título exacto revisado/u
  );
  assert.throws(
    () => assertWikisourcePageUrlMatchesTitle(
      "http://ta.wikisource.org/wiki/அறிஞன்",
      "அறிஞன்"
    ),
    /HTTPS canónica/u
  );
});

test("DATA-164 rejects source URLs with unreviewed revision/query overrides", () => {
  assert.throws(
    () => assertWikisourcePageUrlMatchesTitle(
      "https://ta.wikisource.org/wiki/அறிஞன்?oldid=1",
      "அறிஞன்"
    ),
    /sin parámetros/u
  );
});

test("DATA-163 verifies CC BY-SA attribution evidence without relabeling the transcription as CC0", () => {
  const html = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
  assert.equal(assertExplicitLicenseEvidence(
    "Student Hidjo. Lisensi Atribusi-BerbagiSerupa Creative Commons.",
    ["Student Hidjo","Lisensi Atribusi-BerbagiSerupa Creative Commons"],
    html,
    ["creativecommons.org/licenses/by-sa/4.0/"],
    "CC-BY-SA-4.0"
  ),true);
  assert.throws(() => assertExplicitLicenseEvidence(
    "Student Hidjo. Lisensi Atribusi-BerbagiSerupa Creative Commons.",
    ["Student Hidjo","Lisensi Atribusi-BerbagiSerupa Creative Commons"],
    '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>',
    ["creativecommons.org/licenses/by-sa/4.0/"],
    "CC-BY-SA-4.0"
  ),/evidencia de CC-BY-SA-4.0 está incompleta/u);
});
