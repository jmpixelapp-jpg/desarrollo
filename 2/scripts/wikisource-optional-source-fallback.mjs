const OPTIONAL_EXTERNAL_TRANSPORT_CODES = new Set([
  "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "ABORT_ERR",
  "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_ABORTED"
]);

// Only transient HTTP statuses justify skipping an optional source. In
// particular, 401/403 indicate access/configuration problems and 404 may mean
// that a pinned page or revision disappeared; those must remain fatal.
const OPTIONAL_EXTERNAL_HTTP_STATUSES = new Set([408, 425, 429]);

/**
 * Return true only when an optional source could not be reached.
 * Callers must keep manifest, pin, rights, decoding, hash and quality errors fatal.
 */
export function isOptionalExternalSourceAvailabilityFailure(error) {
  const status = Number(error?.status);
  if (Number.isSafeInteger(status) &&
      (OPTIONAL_EXTERNAL_HTTP_STATUSES.has(status) || (status >= 500 && status <= 599))) {
    return true;
  }
  const cause = error?.cause;
  const code = cause?.code ?? error?.code;
  return OPTIONAL_EXTERNAL_TRANSPORT_CODES.has(code) ||
    error?.name === "TimeoutError" || error?.name === "AbortError" ||
    cause?.name === "TimeoutError" || cause?.name === "AbortError";
}

// Backward-compatible export for the Wikisource caller.
export const isOptionalWikisourceAvailabilityFailure = isOptionalExternalSourceAvailabilityFailure;
