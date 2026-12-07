# DATA-194 — Tatoeba CC0-only acquisition and neural training

**Date:** 2026-12-05  
**Status:** implementation added; live export download and neural training have not yet been executed in this session.

## Authorized source

- Official weekly export: https://downloads.tatoeba.org/exports/sentences_CC0.csv
- License: CC0-1.0 only. Never substitute the general sentences.csv export, which Tatoeba releases under CC BY 2.0 FR.
- Tatoeba documents that the CC0 file is a separate subset of its sentence export. Sentence text is attributed to Tatoeba contributors and remains training-only.
- Exact language handling: ISO 639-3 aliases are mapped only to a target's exact base-language tag. No regional tag inference; e.g. a base no record cannot be relabeled nb-NO or nn-NO.
- No audio, usernames, contributor profiles, speaker identifiers or demographic data are imported.

## Acquisition

From 2/, use the date reported by the official export Last-Modified header (the current index reports 05-Dec-2026):

```powershell
npm run download:tatoeba-cc0-training:area2 -- --dataset-version 2026-12-05
```

The existing Area 2 importer downloads only the official CC0 export, checks HTTPS, the final host and the Last-Modified snapshot date, enforces the 512 MiB cap and UTF-8 validity, parses sentence IDs/language/text/modified date, filters to the 30-language base catalog, rejects likely personal data, deduplicates, hashes source text and writes raw/prepared files and an aggregate report to private staging.

## Neural training

```powershell
npm run train:neural-tatoeba-cc0 -- --input ./.private-training-corpus/tatoeba-cc0/2026-12-05/prepared-training.jsonl --run-id tatoeba-cc0-neural-2026-12-05
```

The shared trainer revalidates source approval, exact source IDs/URLs, CC0 license, one export version, text SHA-256, base-language-only tags and exclusion of audio/speaker metadata. It creates per-language BPE tokenizers, character-bigram baselines and vanilla RNN/BPTT checkpoints in private staging with deterministic train/holdout separation.

## Scope and limits

- Tatoeba data is auxiliary surface-language training only. It is not original writing, DATA-30-owned corpus, a gold evaluation set, or product-runtime data.
- Holdout metrics are internal deterministic source holdout results, not independent human evaluation.
- RNN next-token training is not proof of semantic comprehension or reasoning.
- Historical Tatoeba import receipts remain historical; the new flow downloads and revalidates a fresh current export before training.
- Live download and training remain **unexecuted** until the new branch CI and a local operator run complete. Do not report coverage or trained language counts until the private aggregate report exists.

## Validation added

- Current source registry approval is pinned to the official CC0-only URL, allowed operations and required evidence fields.
- Trainer boundary tests reject general/attribution licenses, invalid sentence URLs, text hash mismatches, audio/speaker flags, mixed export versions and regional-tag inference.
- Neural planner tests verify exact base-language train/holdout separation and source-specific rights references.
