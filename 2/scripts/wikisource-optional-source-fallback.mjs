const OPTIONAL_WIKISOURCE_TRANSPORT_CODES = new Set([
  "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "ABORT_ERR",
  "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_ABORTED"
]);

/**
 * Return true only when an optional source could not be reached.
 * Callers must keep manifest, pin, rights, decoding, hash and quality errors fatal.
 */
export function isOptionalWikisourceAvailabilityFailure(error) {
  const status = Number(error?.status);
  if (Number.isSafeInteger(status) && status >= 400 && status <= 599) return true;
  const cause = error?.cause;
  const code = cause?.code ?? error?.code;
  return OPTIONAL_WIKISOURCE_TRANSPORT_CODES.has(code) ||
    error?.name === "TimeoutError" || error?.name === "AbortError" ||
    cause?.name === "TimeoutError" || cause?.name === "AbortError";
}
