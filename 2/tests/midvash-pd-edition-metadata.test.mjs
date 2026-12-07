import test from "node:test";
import assert from "node:assert/strict";
import { isVerifiedPinnedPublicDomainEditionMetadata } from "../scripts/acquire-midvash-bible-data.mjs";

const allowedTags = new Set(["ar", "en"]);
const spec = {
  language: "ar",
  slug: "svd",
  languageTag: "ar",
  name: "Smith–Van Dyck Arabic Bible 1865",
  license: "public-domain",
  sourceVerified: true
};

test("Midvash accepts display-name differences while preserving pinned identity and per-version PD attestation", () => {
  const upstreamMetadata = {
    slug: "svd",
    language: "ar",
    name: "الكتاب المقدس فان دايك (Smith-Van Dyck)",
    license: "public-domain",
    sourceVerified: true
  };
  assert.notEqual(upstreamMetadata.name, spec.name);
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata(upstreamMetadata, spec, allowedTags), true);
});

test("Midvash verifier rejects changed version, language, rights, attestation, and unsupported tag", () => {
  const metadata = { slug: "svd", language: "ar", name: "Arabic Bible", license: "public-domain", sourceVerified: true };
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata({ ...metadata, slug: "other" }, spec, allowedTags), false);
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata({ ...metadata, language: "en" }, spec, allowedTags), false);
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata({ ...metadata, license: "CC-BY-4.0" }, spec, allowedTags), false);
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata({ ...metadata, sourceVerified: false }, spec, allowedTags), false);
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata(metadata, { ...spec, license: "CC-BY-4.0" }, allowedTags), false);
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata(metadata, { ...spec, sourceVerified: false }, allowedTags), false);
  assert.equal(isVerifiedPinnedPublicDomainEditionMetadata(metadata, { ...spec, languageTag: "fa" }, allowedTags), false);
});
