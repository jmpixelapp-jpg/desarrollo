# Regional elicitation adaptation queue — 97 variants

## Purpose

This package tracks the work required to adapt the 30 original base-language elicitation prompts to the exact 97 target BCP-47 variants. It is a controlled backlog, not a set of completed regional prompts.

## Contents

- `regionalization-work-items.jsonl`: exactly 97 work items, one per target variant.
- Each item references the existing base prompt by ID and records its task.
- `variantPrompt` is deliberately `null`: no regional wording is represented as finished or validated.
- Each item requires two independent linguistic reviewers and a distinct adjudicator.

## Required workflow

1. Review the base prompt and the actual target variant with qualified language specialists.
2. Record evidence for lexical, orthographic, morphosyntactic, pragmatic, script and cultural decisions; do not infer norms from the locale tag.
3. Author a genuinely adapted prompt in the target variety. Do not merely copy the base prompt or machine-relabel it.
4. Obtain two independent reviews, preserve both judgments, and adjudicate disagreements with a third person.
5. Confirm privacy and consent wording for the collection context before deployment.
6. Only then publish a versioned variant prompt and move its workflow state through a separately tested approval process.

## Integrity and exclusions

Every row is project-authored metadata, not human response data. All rows have `countsAsHumanCorpus=false`, `countsAsReadyRegionalPrompt=false`, `thirdPartyMaterial=false`, `variantPrompt=null`, and an unstarted review state. No external corpus, text, translation memory or third-party prompt was used. The existing base prompts are themselves project-authored and remain unreviewed.

This queue does not create volunteers, responses, consent, reviewer identities, linguistic validation or empirical coverage. Never count these 97 records as acquired documents or completed prompts.
