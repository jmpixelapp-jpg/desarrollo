import test from "node:test";
import assert from "node:assert/strict";
import { verifyLexiconV030Drafts } from "../scripts/verify-lexicon-v0.3-drafts.mjs";
test("30 borradores v0.3.0 están íntegros y separados del intake funcional", async () => {
  const result = await verifyLexiconV030Drafts();
  assert.deepEqual(result, { status: "verified-unregistered-draft", languageCount: 30, draftFileCount: 30, draftEntryCount: 960, activeLexiconResourceCount: 60, activeLexiconEntryCount: 1440, packageManifestVersion: "0.0.3", packageIntegration: false });
});
