/** Common Voice/Mozilla is explicitly excluded by owner policy. */
export const DEFAULT_REPORT = null;
export async function auditCommonVoiceLocaleIntake() {
  throw Object.assign(new Error("Common Voice/Mozilla is explicitly excluded by owner policy."), {code:"SOURCE_NOT_ALLOWLISTED"});
}
export async function runCommonVoiceLocaleIntakeCli() {
  throw Object.assign(new Error("Common Voice/Mozilla is explicitly excluded by owner policy."), {code:"SOURCE_NOT_ALLOWLISTED"});
}
