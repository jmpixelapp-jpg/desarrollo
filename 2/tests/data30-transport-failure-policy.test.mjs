import test from "node:test";
import assert from "node:assert/strict";
import {
  DATA30_RETRYABLE_TRANSPORT_EXIT_CODE,
  data30AcquisitionExitCode,
  isRetryableData30TransportFailure
} from "../scripts/data30-transport-failure-policy.mjs";

test("DATA-30 retries connection resets and wrapped transport causes", () => {
  assert.equal(isRetryableData30TransportFailure(
    Object.assign(new Error("socket closed"), { code: "ECONNRESET" })
  ), true);
  assert.equal(isRetryableData30TransportFailure(
    new Error("request failed", {
      cause: Object.assign(new Error("connection reset"), { code: "UND_ERR_SOCKET" })
    })
  ), true);
  assert.equal(isRetryableData30TransportFailure(
    Object.assign(new Error("connect timeout"), { code: "ETIMEDOUT" })
  ), true);
});

test("DATA-30 retries timeouts and explicitly transient HTTP response statuses", () => {
  assert.equal(isRetryableData30TransportFailure(
    Object.assign(new Error("server busy"), { status: 503 })
  ), true);
  for (const status of [408, 425, 429, 500, 502, 503, 504, 599]) {
    assert.equal(isRetryableData30TransportFailure(
      new Error("upstream replied HTTP " + status + ".")
    ), true, "HTTP " + status);
  }
  assert.equal(isRetryableData30TransportFailure(
    Object.assign(new Error("request aborted"), { name: "TimeoutError" })
  ), true);
});

test("DATA-30 never treats rights, hash, schema, archive or nonretryable HTTP failures as transport", () => {
  for (const error of [
    new Error("SHA-256 del manifiesto no coincide con el pin."),
    new Error("licencia CC BY 4.0 no aprobada."),
    new Error("prepared JSONL schema is malformed."),
    new Error("archive contains path traversal."),
    new Error("HTTP 400 bad request."),
    Object.assign(new Error("not found"), { status: 404 }),
    Object.assign(new Error("forbidden"), { status: 403 })
  ]) {
    assert.equal(isRetryableData30TransportFailure(error), false, error.message);
  }
});

test("DATA-30 acquisition subprocess reserves exit 75 only for transient transport failures", () => {
  assert.equal(DATA30_RETRYABLE_TRANSPORT_EXIT_CODE, 75);
  assert.equal(data30AcquisitionExitCode(
    Object.assign(new Error("network reset"), { code: "ECONNRESET" })
  ), 75);
  assert.equal(data30AcquisitionExitCode(
    new Error("Tatoeba export respondió HTTP 503.")
  ), 75);
  assert.equal(data30AcquisitionExitCode(
    new Error("SHA-256 del export CC0 no coincide con el pin.")
  ), 1);
  assert.equal(data30AcquisitionExitCode(
    new Error("licencia del conjunto no válida.")
  ), 1);
});
