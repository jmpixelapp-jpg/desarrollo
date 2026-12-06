/** Strict source-rights classification for DATA-30: PD/CC0 only. */
export function classifyData30Rights(readme, license) {
  const readmeText = String(readme ?? "");
  const licenseText = String(license ?? "");
  const match = readmeText.match(/^\s*(?:\*\*)?License(?:\*\*)?\s*:\s*(.+?)\s*$/imu);
  const declared = (match?.[1] ?? "").trim().toLowerCase().replace(/\s+/gu, " ");
  const evidence = (readmeText + "\n" + licenseText).toLowerCase();
  const hasExcludedTerms = /(?:\bcc[- ]?by\b|creativecommons\.org\/licenses\/by(?:-sa)?\/|\bnon[ -]?commercial\b|\bno[ -]?derivatives\b|\bnd\b|\bnc\b|\bc-uda\b|\bgpl\b|\bapache\b)/iu.test(evidence);
  if (hasExcludedTerms) {
    return { readmeLicense: match?.[1]?.trim() ?? "", licenseFileExcerpt: licenseText.trim().slice(0, 12000), classification: "EXCLUDED_NON_PD_CC0_OR_RESTRICTIVE" };
  }
  const explicitPD = /^(?:public domain|public-domain|pd)$/iu.test(declared) ||
    (!declared && /^(?:public domain|public-domain|pd)(?:\s|[.,;]|$)/iu.test(licenseText.trim()));
  const explicitCC0 = /^(?:cc0(?:[- ]1\.0)?(?: universal)?|creative commons zero)$/iu.test(declared) ||
    (!declared && /(?:creativecommons\.org\/publicdomain\/zero\/1\.0|cc0[- ]1\.0(?: universal)?)/iu.test(licenseText));
  const classification = explicitPD || explicitCC0 ? "AUTO_ADMISSIBLE_PD_CC0" : "REVIEW_REQUIRED";
  return { readmeLicense: match?.[1]?.trim() ?? "", licenseFileExcerpt: licenseText.trim().slice(0, 12000), classification };
}
