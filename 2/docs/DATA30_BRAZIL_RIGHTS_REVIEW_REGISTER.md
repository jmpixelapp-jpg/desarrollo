# DATA-30 — Brazil rights review register

The multilingual-classics source declares per-book public-domain status in the United States and a repository-level CC0 dedication. Those declarations are not, by themselves, evidence that each underlying work and each transmitted editorial layer is reusable in Brazil.

The acquisition script therefore fails closed unless a private file exists at:

`2/.private-training-corpus/sources/multilingual-classics-cc0/BRAZIL-PD-REVIEWS.json`

The file is deliberately not committed. It must be prepared from independently reviewed, source-specific evidence; fixtures and placeholder evidence are not admissions.

## Register contract

- `schemaVersion`: `data30-brazil-public-domain-reviews-v1`
- `jurisdiction`: `Brazil`
- `reviews`: one review per exact `books/...` path in the pinned manifest.
- Each review must set `status: "approved"`, a stable `reviewId`, `reviewerReference`, ISO date `reviewedAt`, and a non-empty review `method`.
- Each of the six layers below must have an explicit review:
  - `underlying-work`
  - `edition`
  - `translation`
  - `transcription`
  - `dataset-compilation`
  - `annotations`

An approved layer must carry a license identifier, HTTPS evidence URL, approved Brazil-jurisdiction review record, and explicit true permissions for download, storage, processing, training, evaluation, and commercial use, plus an attribution flag. A genuinely absent layer (for example, translation for an original-language work) must be marked `not-applicable` with an HTTPS evidence URL and a reason; it cannot be silently omitted.

## Admission behavior

- Missing register: acquisition stops before downloading literary texts.
- Missing, mismatched, unapproved, non-Brazilian, or incomplete layer review: the corresponding book is excluded.
- The existing exclusions for CC-BY layers, disclosed unresolved editorial layers, sacred-text flags, and quality flags remain in force.
- Accepted records retain the review ID and register hash in the private acquisition manifest.
- The source text, review register, examples, and checkpoints remain outside the public repository.

This gate does not perform legal analysis automatically. It enforces the presence and completeness of an independent human rights review; it does not manufacture that review or convert a US public-domain declaration into a Brazilian one.
