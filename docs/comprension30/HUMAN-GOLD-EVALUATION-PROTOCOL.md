# COMPRENSIÓN-30 — Human-Gold Story Evaluation Protocol

**Status:** evaluation specification; not a claim that a human-gold corpus currently exists.  
**Purpose:** replace weak-label-only quality claims with independently adjudicated, story-level evidence while preserving the existing eight-head integrated model.

## 1. Non-negotiable separation

- Keep heuristic/lexical weak labels in their existing namespace and report them as weak-label metrics only.
- Human annotations use a separate immutable namespace and provenance record: annotator ID (pseudonymous), guideline version, timestamp, work/story ID, language/variant, evidence spans, adjudication state and label confidence.
- Never convert a model prediction, weak label, or unreviewed AI suggestion into a gold label.
- Gold evaluation works must be disjoint from training and calibration by **underlying work**, not merely by paragraph, chapter, URL, or document ID.
- No raw external text is required in the public report. Keep only approved evidence references and aggregate metrics; apply source-specific retention and attribution rules.

## 2. Annotation unit and workflow

Annotate a complete story (or a clearly bounded narrative arc) with paragraph/sentence offsets and stable segment IDs. Each claim must cite one or more exact evidence spans. Annotators first read the complete story, then annotate entities, events, temporal/causal links and global consistency. Do not label a sentence in isolation when its interpretation depends on earlier context.

Each story is independently annotated by two qualified annotators fluent in the story language/variant. A third adjudicator resolves disagreements without seeing model predictions. Record disagreements; do not silently overwrite them. If only one annotator is available, mark the item **single-reviewed**, exclude it from primary gold scores, and use it only for exploratory analysis.

## 3. Eight task rubrics

1. **Characters and identity:** stable entity IDs; canonical mention; aliases, titles and descriptions; explicit vs inferred identity; first/last mention; role/relationships; distinguish same-name entities. A character is not established by a name-like token alone.
2. **Evolution and memory/state:** time-indexed beliefs, goals, knowledge, possessions, relationships and physical/emotional state when text-supported. Record prior state, transition, evidence and whether the change persists. Distinguish a character remembering an event from the narrator merely repeating it.
3. **Events:** atomic event ID, participants/roles, action/state, location when explicit, polarity, modality, completion status and evidence. Separate planned, attempted, ongoing, completed, denied and hypothetical events.
4. **Dialogue and speakers:** utterance span, speaker entity or unknown, addressee when supported, quotation boundary, turn order, reported vs direct speech, and attribution confidence. Do not infer a speaker from proximity alone.
5. **References and coreference:** mention span, referent entity/event, antecedent evidence, relation type and ambiguity. Permit unresolved/ambiguous references; do not force a referent.
6. **Chronology:** event ordering constraints (before/after/overlap/during), explicit time expressions, narrative order vs story time, flashback/flashforward, duration and uncertainty. Preserve partial orders; do not invent exact timestamps.
7. **Causality:** directed cause/effect links with evidence and relation type (explicit cause, enabling condition, motivation, consequence, correlation/sequence only). Mark implicit links separately and require adjudication. Mere temporal succession is not causation.
8. **Global coherence:** contradictions and their scope, unresolved entity/event references, continuity breaks, state consistency, goal/motivation continuity, causal gaps, temporal conflicts and whether the story supports a coherent whole-story model. Score each dimension separately; avoid one subjective holistic label.

## 4. Required annotation record

Every annotation record must include:
- story/work ID, segment ID(s), task, label and normalized structured value;
- evidence span(s) with offsets in the exact approved source version;
- explicit / implicit / ambiguous / unresolved status;
- annotator pseudonym, guideline version and confidence;
- disagreement and adjudication fields;
- source rights/attribution package ID where external text is involved.

Missing evidence is not a negative label. Use **unknown**, **not applicable**, **ambiguous**, and **insufficient context** distinctly from negative.

## 5. Quality controls and metrics

- Train annotators on a separate pilot set; freeze the guideline version before scoring the blind test.
- Report per-task inter-annotator agreement before adjudication: span F1 for spans; entity/coreference cluster metrics (B³ or CEAF); event argument F1; speaker attribution accuracy/F1; temporal relation F1; causal edge precision/recall/F1; and dimension-wise coherence agreement.
- Report adjudicated model precision, recall, F1 and support per task, plus macro-by-language and exact language-variant results. Include confidence intervals and class prevalence.
- For structured story graphs, report entity linking, event/argument extraction, relation-edge F1, temporal-order consistency, causal-edge precision, and contradiction/continuity error rates.
- Include abstention/unknown handling and calibration. Never optimize thresholds on the final test set.
- Publish a per-task confusion matrix and representative error categories without disclosing protected source text.

## 6. Split policy

Create train, calibration and blind test partitions at the work level. All chapters, translations, editions, excerpts, retellings and near-duplicates from the same underlying work must remain in one partition. Deduplicate by normalized text hashes and work metadata before splitting. Keep the blind test manifest inaccessible to training, weak-label generation, threshold selection and prompt/rule tuning. Freeze and version the manifest.

## 7. Release gates

A task is **gold-validated** only when it has:
1. two independent annotations plus adjudication for the primary test set;
2. documented agreement and sufficient positive/negative support;
3. work-disjoint blind evaluation;
4. per-task and per-language/variant metrics with uncertainty;
5. no unresolved rights/privacy issue.

COMPRENSIÓN-30 is **not production-eligible** while any critical task lacks gold validation or while the full-story consistency checks fail. Coverage across languages is not evidence of competence in those languages. Passing weak-label tests is not a substitute for these gates.

## 8. Parallel implementation plan

Keep the shared story representation and integrated eight-task training path. In parallel:
- implement a versioned schema and validator for the records above;
- add work-level split/leakage checks;
- build story-graph consistency tests spanning character state, dialogue attribution, event identity, temporal order and causal links;
- create a blinded human-review interface/export and adjudication queue;
- add an evaluator that consumes only adjudicated gold records and emits privacy-safe task/language reports.

Do not acquire or reuse an external corpus for annotation/training unless the exact work has passed the repository's Area 2 rights, attribution, privacy and retention workflow. This specification itself contains no imported corpus content.
