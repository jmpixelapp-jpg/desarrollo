import test from "node:test";
import assert from "node:assert/strict";
import { isOptionalWikisourceAvailabilityFailure, isOptionalExternalSourceAvailabilityFailure } from "../scripts/wikisource-optional-source-fallback.mjs";

test("permits fallback only for transient HTTP availability failures", () => {
  for (const status of [408, 425, 429, 500, 502, 503, 504, 599]) {
    assert.equal(isOptionalWikisourceAvailabilityFailure(Object.assign(
      new Error("Wikisource HTTP failure"), { status }
    )), true, "HTTP " + status);
  }
});

test("does not skip pinned-page, access-control or malformed-request HTTP failures", () => {
  for (const status of [400, 401, 403, 404, 405, 410, 422]) {
    assert.equal(isOptionalWikisourceAvailabilityFailure(Object.assign(
      new Error("Wikisource HTTP failure"), { status }
    )), false, "HTTP " + status);
  }
});

test("permits fallback for known transient transport failures", () => {
  for (const code of ["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND",
    "ABORT_ERR", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET",
    "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_ABORTED"]) {
    assert.equal(isOptionalWikisourceAvailabilityFailure(
      new Error("request failed", { cause: Object.assign(new Error("network"), { code }) })
    ), true, code);
  }
  assert.equal(isOptionalWikisourceAvailabilityFailure(new Error("timed out", { cause: { name: "TimeoutError" } })), true);
});

test("does not convert integrity, pin, rights, decoding or quality failures into fallback", () => {
  for (const message of [
    "pinned SHA-256 mismatch",
    "revisionId differs from reviewed pin",
    "transcription license mismatch",
    "invalid UTF-8 input",
    "unknown text quality status",
    "manifest is malformed",
    "redirect target is outside the approved HTTPS source origin"
  ]) {
    assert.equal(isOptionalWikisourceAvailabilityFailure(new Error(message)), false, message);
  }
});

test("does not treat arbitrary error codes or local configuration failures as availability", () => {
  assert.equal(isOptionalWikisourceAvailabilityFailure(
    Object.assign(new Error("unsafe private output path"), { code: "ERR_INVALID_ARG_VALUE" })
  ), false);
  assert.equal(isOptionalWikisourceAvailabilityFailure(new Error("catalog schema mismatch")), false);
});

test("generic optional-source classifier is shared without weakening fail-closed policy", () => {
  for (const status of [408, 425, 429, 500, 502, 503, 504, 599]) {
    assert.equal(isOptionalExternalSourceAvailabilityFailure(Object.assign(
      new Error("external source HTTP failure"), { status }
    )), true);
  }
  for (const status of [400, 401, 403, 404, 410, 422]) {
    assert.equal(isOptionalExternalSourceAvailabilityFailure(Object.assign(
      new Error("external source HTTP failure"), { status }
    )), false);
  }
  assert.equal(isOptionalExternalSourceAvailabilityFailure(new Error("pinned SHA-256 mismatch")), false);
  assert.equal(isOptionalExternalSourceAvailabilityFailure(new Error("license mismatch")), false);
  assert.equal(isOptionalExternalSourceAvailabilityFailure(new Error("invalid UTF-8")), false);
});
