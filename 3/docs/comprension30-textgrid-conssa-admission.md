# COMPRENSIÓN-30 — CoNSSA / TextGrid private intake contract

This source adapter is source-specific and does not crawl or bulk-download TextGrid. Area 2's acquisition script fetches only exact revisions explicitly listed in a private DATA-148 manifest, after independent per-work and per-layer review. The Area 3 adapter only converts the resulting private records into the training package.

## Rights boundary

The CoNSSA project describes its literary texts as Public Domain Mark (PDM) and its TEI/XML markup and metadata as CC BY 4.0. The TextGrid project page says 219 of the original 358 prose texts are currently publishable because of copyright restrictions. Neither statement clears every object for COMPRENSIÓN-30 use. For each exact object, edition and revision, Area 2 must preserve the relevant source evidence and independently review:
- underlying work: public-domain status in Brazil, author, death date, applicable term and evidence;
- text/transcription: exact PDM declaration for the object;
- TEI/XML markup: CC BY 4.0 and complete attribution;
- metadata: CC BY 4.0 and complete attribution;
- project-generated annotations: project-owned internal weak labels, never human-gold labels.

Do not infer rights from the collection page alone. Reject missing or conflicting metadata, unreviewed layers, non-commercial restrictions, and objects that are not among the currently publishable records.

References:
- CoNSSA project and its layer-specific license statement: https://github.com/cligs/conssa
- TextGrid CoNSSA collection: https://textgridrep.org/project/TGPR-8b44ca41-6fa1-9b49-67b7-6374d97e29eb
- TextGrid TG-crud READ API (exact revision URI, data and metadata): https://doc.textgridlab.org/submodules/tg-crud/tgcrud-webapp/docs/

## Area 2 exact-object acquisition

The private acquisition command is `npm --prefix 2 run prepare:textgrid-conssa-training-corpus -- <manifest-path> <dataset-version>`. The rights manifest must already be inside `2/.private-training-corpus/textgrid-conssa/` and include one exact record per reviewed object:
- `sourceRecordId`, `documentId`, `canonicalWorkId`, the PID of the exact TEI data object (not the collection or edition PID), exact revision URI `textgridUri`, and numeric `revision`;
- `expectedTeiSha256` and `expectedMetadataSha256` for the exact revision bytes independently reviewed by Area 2;
- title, creator, Spanish language tag, source/object/metadata URLs;
- exact layer license IDs and the three independent rights-review attestations;
- sequence index, base offset and work-disjoint split;
- one privacy review per canonical work.

The acquisition script first validates the whole manifest and all rights reviews, then retrieves only the explicitly pinned `/metadata` and `/data` endpoints for each revision. It verifies both SHA-256 values, confirms the metadata contains the exact TextGrid URI, extracts text from the TEI body (excluding `teiHeader`), rejects DTD/external entities and email/phone patterns, and writes the raw TEI plus prepared records only to the gitignored private Area 2 workspace. It does not enumerate or bulk-download the 219 publishable objects.

The private workflow then converts those records into the eight-task package and invokes the existing recurrent trainer. The exact metadata and TEI checksums must be prepared during the independent review; a collection-level license statement is not a substitute.

## Private records JSONL

Input: one JSON object per line, in `2/.private-training-corpus/textgrid-conssa/`. Each record must contain:

- `datasetId: "textgrid-conssa"`, `datasetVersion`, `textType: "document"`;
- `languageTagWasExplicit: true`, `speakerMetadataIncluded: false`, `audioIncluded: false`;
- `baseLanguage`, `languageTag`, `title`, `creator`;
- `sourceRecordId`, `documentId`, `sourceUrl`;
- `teiXml`: exact raw TEI/XML bytes decoded as UTF-8, retained only in private input;
- `text`: text extracted from that TEI object; adapter independently compares normalized TEI text content;
- `textSha256`: SHA-256 of `text`;
- `textgrid`:
  - `pid`, `textgridUri` (exact revision URI), `revision`;
  - `teiSha256` (SHA-256 of exact `teiXml`);
  - `objectUrl`, `metadataEvidenceUrl`;
  - `textLicenseId: "PDM-1.0"`, `teiLicenseId: "CC-BY-4.0"`, `metadataLicenseId: "CC-BY-4.0"`;
  - `workLicenseId: "PUBLIC-DOMAIN"`, `workRightsEvidenceUrl`;
  - separate `workRightsReview`, `textRightsReview`, `teiRightsReview`, `metadataRightsReview` attestations, each with `status: "approved"`, reviewer reference, real ISO date, method, evidence URL, and explicit permissions for download, storage, processing, training, evaluation, commercial use and redistribution. All must name the same `Brazil` jurisdiction;
  - `variantReview` when `languageTag !== baseLanguage`.

The adapter rejects DTD/external entity declarations, verifies the TEI and extracted-text hashes, screens email/phone patterns, and never puts raw TEI into the derived package or report.

## Sequence and privacy manifest JSON

- `schemaVersion: "1.0.0"`, `datasetId: "textgrid-conssa"`, exact `datasetVersion`;
- `provider: "CoNSSA / TextGrid Repository"`, `retrievedAt`, `jurisdiction: "Brazil"`, `projectEvidenceUrl`;
- `records`: exact coverage of all source records, with `sourceRecordId`, stable `canonicalWorkId`, `sequenceIndex`, `sequenceBaseOffset`, and `split` (`train`, `calibration`, or `test`);
- `privacyReviews`: exactly one approved human privacy review per canonical work.

A canonical work (including its editions/transcriptions) must occur in one split only. Do not split a single novel across train/calibration/test. The downstream trainer also requires at least eight distinct training works, two ordered fragments per work, all eight tasks in each split, and sufficient per-task work diversity.

## Private execution

Build Area 3, then run:

```sh
node 3/scripts/prepare-narrative-neural-textgrid-package.mjs \
  2/.private-training-corpus/textgrid-conssa/records.jsonl \
  2/.private-training-corpus/textgrid-conssa/sequence-manifest.json \
  /secure-private/comprension30-package.jsonl \
  /secure-private/comprension30-adapter-report.json
```

The private TextGrid workflow performs this preparation and then invokes the existing recurrent trainer. Both inputs must be inside the private Area 2 workspace; package, checkpoint and detailed reports must be outside the repository. Synthetic tests only validate adapter behavior and are never corpus/training data.
