const RETRYABLE_TRANSPORT_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "ESOCKETTIMEDOUT",
  "ECONNABORTED",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET"
]);

/**
 * Return true only for errors that indicate temporary transport availability.
 * Content, license, hash, manifest, schema and archive failures deliberately
 * return false so an alternate source cannot hide an integrity violation.
 */
export function isRetryableData30TransportFailure(error) {
  const pending = [error];
  const visited = new Set();
  while (pending.length > 0) {
    const current = pending.shift();
    if (!current || typeof current !== "object" || visited.has(current)) continue;
    visited.add(current);

    const name = typeof current.name === "string" ? current.name : "";
    const message = typeof current.message === "string" ? current.message : "";
    const code = typeof current.code === "string" ? current.code.toUpperCase() : "";
    const explicitStatus = Number(current.status ?? current.statusCode ?? current.response?.status);
    const messageStatus = message.match(/\\bHTTP\\s+(\\d{3})\\b/iu);
    const status = Number.isInteger(explicitStatus) && explicitStatus > 0
      ? explicitStatus : messageStatus ? Number(messageStatus[1]) : null;

    if (name === "TimeoutError" || name === "AbortError" ||
        /timed?\\s*out|timeout|aborted by signal/iu.test(message)) return true;
    if (RETRYABLE_TRANSPORT_CODES.has(code)) return true;
    if (status !== null &&
        (status === 408 || status === 425 || status === 429 || (status >= 500 && status <= 599))) {
      return true;
    }
    if (current.cause && typeof current.cause === "object") pending.push(current.cause);
  }
  return false;
}

/** Reserved process code used by private acquisition subprocesses for transport-only fallback. */
export const DATA30_RETRYABLE_TRANSPORT_EXIT_CODE = 75;

export function data30AcquisitionExitCode(error) {
  return isRetryableData30TransportFailure(error)
    ? DATA30_RETRYABLE_TRANSPORT_EXIT_CODE
    : 1;
}
