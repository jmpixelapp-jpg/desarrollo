import { DOCUMENT_LANGUAGE_CODES, type DocumentLanguageCode, type EngineLanguage } from "./contracts.js";
import {
  SOURCE_SURFACE_ACQUISITION_HANDLER_VERSION,
  DEFAULT_SOURCE_SURFACE_ACQUISITION_DOCUMENTS,
  MAX_SOURCE_SURFACE_ACQUISITION_DOCUMENTS,
  DEFAULT_SOURCE_SURFACE_ACQUISITION_TEXT_UNITS,
  MAX_SOURCE_SURFACE_ACQUISITION_TEXT_UNITS,
  DEFAULT_SOURCE_SURFACE_ACQUISITION_CODE_POINTS,
  MAX_SOURCE_SURFACE_ACQUISITION_CODE_POINTS,
  DEFAULT_SOURCE_SURFACE_ACQUISITION_NUMERIC_CANDIDATES,
  MAX_SOURCE_SURFACE_ACQUISITION_NUMERIC_CANDIDATES,
  DEFAULT_SOURCE_SURFACE_ACQUISITION_PUNCTUATION_MARKS,
  MAX_SOURCE_SURFACE_ACQUISITION_PUNCTUATION_MARKS,
  SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION
} from "./source-surface-acquisition-handler.js";
import {
  NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ADAPTER_VERSION,
  NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT,
  DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_DOCUMENTS,
  MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_DOCUMENTS,
  DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_TEXT_UNITS,
  MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_TEXT_UNITS,
  DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_EVIDENCE_ITEMS,
  MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_EVIDENCE_ITEMS,
  DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_GAPS,
  MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_GAPS
} from "./domain-extraction-audit-adapter.js";
import {
  ENTITY_MENTION_EXTRACTOR_VERSION,
  MAX_ENTITY_ALIASES_PER_ENTITY,
  MAX_ENTITY_CATALOG_ITEMS,
  MAX_ENTITY_MENTIONS,
  MAX_ENTITY_NAME_FORMS,
  MAX_ENTITY_NAME_UNITS,
  MAX_ENTITY_PATTERN_UNITS
} from "./entity-mentions.js";
import {
  DESCRIPTIVE_MENTION_EXTRACTOR_VERSION,
  DEFAULT_DESCRIPTIVE_MENTION_CANDIDATES,
  MAX_DESCRIPTIVE_MENTION_CANDIDATES
} from "./descriptive-mentions.js";
import {
  DESCRIPTIVE_PROFILE_LINKER_VERSION,
  DEFAULT_DESCRIPTIVE_REFERENCE_MATCHES,
  MAX_DESCRIPTIVE_REFERENCE_MATCHES,
  MAX_DESCRIPTIVE_LABELS_PER_PROFILE,
  MAX_DESCRIPTIVE_PROFILE_LABELS,
  MAX_DESCRIPTIVE_VARIANTS_PER_LABEL,
  MAX_DESCRIPTIVE_PROFILE_SOURCE_SNAPSHOTS,
  MAX_DESCRIPTIVE_PROFILE_SOURCE_TEXT_UNITS,
  MAX_DESCRIPTIVE_PROFILE_LABEL_UNITS,
  MAX_DESCRIPTIVE_PROFILE_PATTERN_UNITS
} from "./reviewed-descriptive-references.js";
import {
  PRONOUN_ANTECEDENT_EXTRACTOR_VERSION,
  DEFAULT_PRONOUN_ANTECEDENT_LOOKBACK,
  MAX_PRONOUN_ANTECEDENT_LOOKBACK,
  MAX_PRONOUN_REFERENCES,
  MAX_PRONOUN_ANTECEDENT_ASSESSMENTS
} from "./pronoun-antecedents.js";
import {
  RELATIVE_CLAUSE_EXTRACTOR_VERSION,
  DEFAULT_RELATIVE_CLAUSE_CANDIDATES,
  MAX_RELATIVE_CLAUSE_CANDIDATES,
  DEFAULT_RELATIVE_CLAUSE_LENGTH,
  MAX_RELATIVE_CLAUSE_LENGTH
} from "./relative-clause-candidates.js";
import {
  SHARED_SUBJECT_EXTRACTOR_VERSION,
  DEFAULT_SHARED_SUBJECT_CANDIDATES,
  MAX_SHARED_SUBJECT_CANDIDATES,
  DEFAULT_SHARED_SUBJECT_SENTENCE_LENGTH,
  MAX_SHARED_SUBJECT_SENTENCE_LENGTH,
  NARRATIVE_SHARED_SUBJECT_DISCOVERIES_CONTRACT_VERSION
} from "./shared-subject-candidates.js";
import {
  NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION,
  DEFAULT_NARRATIVE_ACTION_RELATION_CANDIDATES,
  MAX_NARRATIVE_ACTION_RELATION_CANDIDATES,
  NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION
} from "./narrative-action-relation-candidates.js";
import {
  NARRATIVE_ACTION_RELATION_REVIEW_MODULE_VERSION,
  DEFAULT_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS,
  MAX_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS,
  NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION,
  NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION
} from "./narrative-action-relation-review.js";
import {
  NARRATIVE_ACTION_RELATION_GRAPH_MODULE_VERSION,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_EDGES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES,
  NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION,
  NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_MODULE_VERSION,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_NODES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
  NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_CONTRACT_VERSION
} from "./narrative-action-relation-graph.js";
import {
  NARRATIVE_OBJECT_EVENT_GRAPH_MODULE_VERSION,
  NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
  NARRATIVE_OBJECT_EVENT_GRAPH_AGGREGATION_CONTRACT_VERSION,
  DEFAULT_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES
} from "./narrative-object-event-graph.js";
import {
  NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_MODULE_VERSION,
  NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES,
  DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS
} from "./narrative-action-relation-graph-history.js";
import {
  VERBAL_ELLIPSIS_EXTRACTOR_VERSION,
  DEFAULT_VERBAL_ELLIPSIS_CANDIDATES,
  MAX_VERBAL_ELLIPSIS_CANDIDATES,
  DEFAULT_VERBAL_ELLIPSIS_SENTENCE_LENGTH,
  MAX_VERBAL_ELLIPSIS_SENTENCE_LENGTH
} from "./verbal-ellipsis-candidates.js";
import {
  ASSERTION_RECURRENCE_PRODUCER_VERSION,
  DEFAULT_ASSERTION_RECURRENCE_REFERENCE_BUDGET,
  MAX_ASSERTION_RECURRENCE_REFERENCE_BUDGET
} from "./entity-mentions.js";
import {
  NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION,
  NARRATIVE_OBJECT_EVENT_REVIEW_MODULE_VERSION,
  MAX_OBJECT_EVENT_REVIEW_DECISIONS,
  MAX_OBJECT_EVENT_REVIEW_METADATA_UNITS,
  MAX_OBJECT_CATALOG_ITEMS,
  MAX_OBJECT_NAME_FORMS,
  MAX_OBJECT_NAME_UNITS,
  MAX_OBJECT_ACTION_LEXICON_ITEMS,
  MAX_OBJECT_ACTION_PHRASE_UNITS,
  MAX_OBJECT_EVENT_CONTEXT_MARKERS,
  MAX_OBJECT_EVENT_MENTION_CANDIDATES
} from "./narrative-object-event-mentions.js";
import {
  IMPLICIT_SUBJECT_EXTRACTOR_VERSION,
  DEFAULT_IMPLICIT_SUBJECT_CANDIDATES,
  MAX_IMPLICIT_SUBJECT_CANDIDATES,
  DEFAULT_IMPLICIT_SUBJECT_SENTENCE_LENGTH,
  MAX_IMPLICIT_SUBJECT_SENTENCE_LENGTH
} from "./implicit-subject-candidates.js";
import {
  CANONICAL_INPUT_ADAPTER_VERSION,
  CANONICAL_INPUT_CONTRACT_VERSION,
  DEFAULT_CANONICAL_NODE_BUDGET,
  MAX_CANONICAL_NODE_BUDGET,
  MAX_CANONICAL_ISSUES,
  MAX_CANONICAL_OFFSET_CHECKPOINTS
} from "./canonical-document-adapter.js";
import {
  CANONICAL_BOOK_ADAPTER_VERSION,
  CANONICAL_BOOK_INPUT_CONTRACT_VERSION,
  DEFAULT_CANONICAL_BOOK_DOCUMENT_BUDGET,
  MAX_CANONICAL_BOOK_DOCUMENT_BUDGET,
  DEFAULT_CANONICAL_BOOK_CONTAINER_BUDGET,
  MAX_CANONICAL_BOOK_CONTAINER_BUDGET,
  DEFAULT_CANONICAL_BOOK_NODE_BUDGET,
  MAX_CANONICAL_BOOK_NODE_BUDGET,
  DEFAULT_CANONICAL_BOOK_TEXT_BUDGET,
  MAX_CANONICAL_BOOK_TEXT_BUDGET
} from "./canonical-book-adapter.js";
import {
  CANONICAL_EPUB_IMPORT_ADAPTER_VERSION,
  CANONICAL_EPUB_IMPORT_SCHEMA_VERSION,
  DEFAULT_CANONICAL_EPUB_DOCUMENT_BUDGET,
  MAX_CANONICAL_EPUB_DOCUMENT_BUDGET,
  DEFAULT_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET,
  MAX_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET,
  DEFAULT_CANONICAL_EPUB_PAGE_BREAK_BUDGET,
  MAX_CANONICAL_EPUB_PAGE_BREAK_BUDGET,
  DEFAULT_CANONICAL_EPUB_SEPARATOR_BUDGET,
  MAX_CANONICAL_EPUB_SEPARATOR_BUDGET,
  DEFAULT_CANONICAL_EPUB_TEXT_BUDGET,
  MAX_CANONICAL_EPUB_TEXT_BUDGET
} from "./canonical-epub-import-adapter.js";

export const NARRATIVE_MODULE_REGISTRY_VERSION = "0.7.0";

export type NarrativeModuleRole = "extractor" | "input-adapter";

export type NarrativeLanguageSupport =
  | { readonly mode: "catalog-driven" }
  | { readonly mode: "reviewed-profile-driven" }
  | { readonly mode: "caller-declared-document-language"; readonly codes: readonly EngineLanguage[] }
  | { readonly mode: "caller-declared-source-language"; readonly codes: readonly DocumentLanguageCode[] }
  | { readonly mode: "closed-lexical-inventory"; readonly codes: readonly EngineLanguage[] };

export interface NarrativeModuleDescriptor {
  readonly id: string;
  readonly role: NarrativeModuleRole;
  readonly modulePath: string;
  readonly version: string;
  readonly operation?: string;
  readonly capabilities: readonly string[];
  readonly inputContracts: readonly string[];
  readonly languageSupport: NarrativeLanguageSupport;
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
  /** Imports/helpers reused during one module call; never imply a separate execution stage. */
  readonly implementationDependencies: readonly string[];
  /** Modules whose output must exist before this module can run. */
  readonly executionPrerequisites: readonly string[];
  /** Stable artifact IDs required from the caller or a prerequisite stage. */
  readonly requiredArtifacts: readonly string[];
  /** Stable artifact IDs produced if the module completes. */
  readonly producedArtifacts: readonly string[];
  readonly externalDependencies: readonly string[];
  readonly defaultBudgets: Readonly<Record<string, number>>;
  readonly maximumBudgets: Readonly<Record<string, number>>;
  readonly testFile: string;
  readonly definedTestCases: number;
  readonly validationStatus: "tests-defined-not-executed";
  readonly limitations: readonly string[];
}

function freezeLanguageSupport(
  value: NarrativeLanguageSupport
): NarrativeLanguageSupport {
  if (value.mode === "caller-declared-document-language") {
    return Object.freeze({
      mode: value.mode,
      codes: Object.freeze([...value.codes])
    });
  }
  if (value.mode === "caller-declared-source-language") {
    return Object.freeze({
      mode: value.mode,
      codes: Object.freeze([...value.codes])
    });
  }
  if (value.mode === "closed-lexical-inventory") {
    return Object.freeze({
      mode: value.mode,
      codes: Object.freeze([...value.codes])
    });
  }
  return Object.freeze({ ...value });
}

function descriptor(value: NarrativeModuleDescriptor): NarrativeModuleDescriptor {
  return Object.freeze({
    ...value,
    capabilities: Object.freeze([...value.capabilities]),
    inputContracts: Object.freeze([...value.inputContracts]),
    inputs: Object.freeze([...value.inputs]),
    outputs: Object.freeze([...value.outputs]),
    implementationDependencies: Object.freeze([...value.implementationDependencies]),
    executionPrerequisites: Object.freeze([...value.executionPrerequisites]),
    requiredArtifacts: Object.freeze([...value.requiredArtifacts]),
    producedArtifacts: Object.freeze([...value.producedArtifacts]),
    externalDependencies: Object.freeze([...value.externalDependencies]),
    languageSupport: freezeLanguageSupport(value.languageSupport),
    defaultBudgets: Object.freeze({ ...value.defaultBudgets }),
    maximumBudgets: Object.freeze({ ...value.maximumBudgets }),
    limitations: Object.freeze([...value.limitations])
  });
}

/**
 * Snapshot of the modules currently exported by the package.
 *
 * This is descriptive metadata for planning and audit purposes. Implementation
 * dependencies reuse code inside a call; execution prerequisites are separate
 * DAG edges and must never be inferred from imports alone. The registry does not
 * execute modules or claim runtime validation.
 */
export const NARRATIVE_MODULE_REGISTRY: readonly NarrativeModuleDescriptor[] = Object.freeze([
  descriptor({
    id: "assertion-recurrence",
    role: "extractor",
    modulePath: "src/entity-mentions.ts",
    version: ASSERTION_RECURRENCE_PRODUCER_VERSION,
    operation: "verbatim-assertion-recurrence",
    capabilities: ["assertion-recurrence.verbatim-sentence"],
    inputContracts: [],
    languageSupport: { mode: "catalog-driven" },
    inputs: ["DocumentSnapshot"],
    outputs: ["assertionDiscovery DTO 1.0.0", "exact repeated sentence references"],
    implementationDependencies: [],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set"],
    producedArtifacts: ["narrative.assertion-recurrence-candidates"],
    externalDependencies: [],
    defaultBudgets: { references: DEFAULT_ASSERTION_RECURRENCE_REFERENCE_BUDGET },
    maximumBudgets: { references: MAX_ASSERTION_RECURRENCE_REFERENCE_BUDGET },
    testFile: "tests/built-in-handlers.test.mjs",
    definedTestCases: 3,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Detects only repeated sentences with exact normalized wording; it does not infer paraphrases or semantic equivalence.",
      "The assertion kind is other because semantic classification is not performed.",
      "Sentence segmentation is punctuation-based and language-independent; abbreviations may affect boundaries."
    ]
  }),
  descriptor({
    id: "object-event-mentions",
    role: "extractor",
    modulePath: "src/narrative-object-event-mentions.ts",
    version: NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION,
    operation: "narrative-object-event-mentions",
    capabilities: ["narrative-object-event-mentions.object-action-cooccurrence"],
    inputContracts: [
      "narrative-object-catalog.v1.0.0",
      "narrative-object-action-lexicon.v1.0.0",
      "narrative-object-context-markers.v1.0.0"
    ],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeObjectCatalogArtifactPayload 1.0.0",
      "NarrativeObjectActionLexiconArtifactPayload 1.0.0",
      "NarrativeObjectContextMarkersArtifactPayload 1.0.0"
    ],
    outputs: ["NarrativeObjectEventMentionDiscoveriesArtifactPayload 1.0.0", "review-required/ambiguous object-action candidates"],
    implementationDependencies: [],
    executionPrerequisites: [],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.object-catalog",
      "narrative.object-action-lexicon",
      "narrative.object-event-context-markers"
    ],
    producedArtifacts: ["narrative.object-event-mention-discoveries"],
    externalDependencies: [],
    defaultBudgets: { candidates: MAX_OBJECT_EVENT_MENTION_CANDIDATES },
    maximumBudgets: {
      catalogItems: MAX_OBJECT_CATALOG_ITEMS,
      nameForms: MAX_OBJECT_NAME_FORMS,
      nameUnits: MAX_OBJECT_NAME_UNITS,
      actionLexiconItems: MAX_OBJECT_ACTION_LEXICON_ITEMS,
      actionPhraseUnits: MAX_OBJECT_ACTION_PHRASE_UNITS,
      contextMarkers: MAX_OBJECT_EVENT_CONTEXT_MARKERS,
      candidates: MAX_OBJECT_EVENT_MENTION_CANDIDATES
    },
    testFile: "tests/built-in-handlers.test.mjs",
    definedTestCases: 5,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Detects literal object/action co-occurrence inside a sentence; it does not establish a syntactic or semantic relation.",
      "Object names, action phrases and context markers must be supplied explicitly; no open entity or verb discovery is performed.",
      "All discovered items remain review-required or ambiguous; this module never confirms an object event.",
      "The candidate budget is cumulative across documents in one handler invocation; a truncated batch is not published as complete."
    ]
  }),
  descriptor({
    id: "object-event-review",
    role: "extractor",
    modulePath: "src/narrative-object-event-mentions.ts",
    version: NARRATIVE_OBJECT_EVENT_REVIEW_MODULE_VERSION,
    operation: "narrative-object-event-review",
    capabilities: ["narrative-object-event-review.versioned-dag-decisions"],
    inputContracts: ["narrative-object-event-review-decisions.v1.0.0"],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeObjectEventMentionDiscoveriesArtifactPayload 1.0.0",
      "NarrativeObjectEventReviewDecisionsArtifactPayload 1.0.0"
    ],
    outputs: ["NarrativeObjectEventReviewResultsArtifactPayload 1.0.0", "explicitly reviewed NarrativeObjectEventBatch 0.1.0"],
    implementationDependencies: [],
    executionPrerequisites: ["object-event-mentions"],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.object-event-mention-discoveries",
      "narrative.object-event-review-decisions"
    ],
    producedArtifacts: ["narrative.object-event-reviews"],
    externalDependencies: [],
    defaultBudgets: { decisions: MAX_OBJECT_EVENT_REVIEW_DECISIONS },
    maximumBudgets: {
      documents: 1_000,
      decisions: MAX_OBJECT_EVENT_REVIEW_DECISIONS
    },
    testFile: "tests/built-in-handlers.test.mjs",
    definedTestCases: 7,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "The discovery must be produced by the object-event-mentions stage during the same run; caller-supplied discovery artifacts are rejected.",
      "Review decisions are supplied by the caller as a versioned document/revision-scoped artifact; reviewer metadata is caller-attested and not identity-authenticated.",
      "Only non-ambiguous review-required candidates can be confirmed; timeline order and required transfer/movement roles remain mandatory.",
      "Candidate discovery is lexical and does not establish syntax, causality or truth; explicit review does not authenticate the factual correctness of the reviewer."
    ]
  }),
  descriptor({
    id: "object-event-graph-projection",
    role: "extractor",
    modulePath: "src/narrative-object-event-graph.ts",
    version: NARRATIVE_OBJECT_EVENT_GRAPH_MODULE_VERSION,
    operation: "narrative-object-event-graph-projection",
    capabilities: [
      "narrative-graph.reviewed-object-events",
      "narrative-graph.object-event-evidence-and-provenance"
    ],
    inputContracts: ["narrative.object-event-reviews.v1.0.0"],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeObjectEventReviewResultsArtifactPayload 1.0.0"
    ],
    outputs: [
      "NarrativeObjectEventGraphProjectionArtifactPayload " +
        NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
      "event nodes and typed object/character/location participant edges"
    ],
    implementationDependencies: [],
    executionPrerequisites: ["object-event-review"],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.object-event-reviews"
    ],
    producedArtifacts: ["narrative.object-event-graph-projections"],
    externalDependencies: [],
    defaultBudgets: { events: DEFAULT_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS },
    maximumBudgets: {
      documents: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS,
      events: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS
    },
    testFile: "tests/object-event-graph-handler.test.mjs",
    definedTestCases: 5,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Only explicitly confirmed object events from object-event-review in the same execution are projected.",
      "Discovery must be complete and event evidence must match the exact document revision and UTF-16 span.",
      "Reviewer metadata is caller-attested; this package does not authenticate identities or signatures.",
      "Ambiguous, rejected and pending candidates do not become event nodes; rejected/pending counts remain in the document summary.",
      "Timeline order is stored as a per-event sequence value; cross-document chronology is not inferred.",
      "This is a separate event-family graph; it does not yet merge into the agent-action relation history or prove physical persistence."
    ]
  }),
  descriptor({
    id: "object-event-graph-aggregation",
    role: "extractor",
    modulePath: "src/narrative-object-event-graph.ts",
    version: NARRATIVE_OBJECT_EVENT_GRAPH_MODULE_VERSION,
    operation: "narrative-object-event-graph-aggregation",
    capabilities: [
      "narrative-graph.multi-document-object-event-aggregation",
      "narrative-graph.project-scoped-reference-deduplication"
    ],
    inputContracts: [
      "narrative.object-event-graph-projections.v" +
        NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION
    ],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeObjectEventGraphProjectionArtifactPayload " +
        NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION
    ],
    outputs: [
      "NarrativeObjectEventGraph " + NARRATIVE_OBJECT_EVENT_GRAPH_AGGREGATION_CONTRACT_VERSION,
      "project-isolated reviewed object-event graph for exact document revisions"
    ],
    implementationDependencies: [],
    executionPrerequisites: ["object-event-graph-projection"],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.object-event-graph-projections"
    ],
    producedArtifacts: ["narrative.object-event-graphs"],
    externalDependencies: [],
    defaultBudgets: {
      documents: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS,
      events: DEFAULT_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
      nodes: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES,
      edges: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES
    },
    maximumBudgets: {
      documents: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS,
      events: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
      nodes: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES,
      edges: MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES
    },
    testFile: "tests/object-event-graph-handler.test.mjs",
    definedTestCases: 5,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Consumes only document projections produced by object-event-graph-projection in the same execution.",
      "Reference nodes deduplicate by project, kind and opaque referenceId; this does not infer aliases or semantic identity.",
      "Event nodes preserve evidence, document revision, timelineId, chronologyOrder and caller-attested review metadata.",
      "Chronology order is not compared across separate documents, and no interval or causal relation is inferred.",
      "This event graph remains separate from action-relation graph history until a future versioned cross-family envelope is designed."
    ]
  }),
  descriptor({
    id: "action-relation-candidates",
    role: "extractor",
    modulePath: "src/narrative-action-relation-candidates.ts",
    version: NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION,
    operation: "narrative-action-relations",
    capabilities: [
      "narrative-action-relations.explicit-shared-predicate-alignment",
      "narrative-action-relations.candidate-only"
    ],
    inputContracts: [],
    languageSupport: { mode: "closed-lexical-inventory", codes: ["es", "pt", "en"] },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeObjectEventMentionDiscoveriesArtifactPayload 1.0.0",
      "NarrativeSharedSubjectDiscoveriesArtifactPayload 1.0.0"
    ],
    outputs: [
      "NarrativeActionRelationDiscoveriesArtifactPayload " + NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION,
      "agent–action–object relation candidates (review-required/ambiguous)"
    ],
    implementationDependencies: [],
    executionPrerequisites: ["object-event-mentions", "shared-subject-candidates"],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.object-event-mention-discoveries",
      "narrative.shared-subject-discoveries"
    ],
    producedArtifacts: ["narrative.action-relation-candidates"],
    externalDependencies: [],
    defaultBudgets: { candidates: DEFAULT_NARRATIVE_ACTION_RELATION_CANDIDATES },
    maximumBudgets: {
      documents: 1_000,
      candidates: MAX_NARRATIVE_ACTION_RELATION_CANDIDATES
    },
    testFile: "tests/built-in-handlers.test.mjs",
    definedTestCases: 5,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Requires an exact-span match between an explicit shared-subject predicate and an object-action candidate; it never attributes an agent by proximity.",
      "The exact predicate match does not prove that the object is a syntactic direct or indirect argument of the verb.",
      "Ambiguous upstream object or subject proposals remain ambiguous; the output is never a supported event or canon decision.",
      "The shared-subject producer uses a closed Spanish, Portuguese and English lexical inventory; this relation stage does not provide 30-language coverage.",
      "If either upstream discovery or the relation candidate budget is partial, no apparently complete relation artifact is published."
    ]
  }),
  descriptor({
    id: "action-relation-review",
    role: "extractor",
    modulePath: "src/narrative-action-relation-review.ts",
    version: NARRATIVE_ACTION_RELATION_REVIEW_MODULE_VERSION,
    operation: "narrative-action-relation-review",
    capabilities: [
      "narrative-action-relations.explicit-human-review",
      "narrative-action-relations.reviewed-accept-reject-pending"
    ],
    inputContracts: [
      "narrative.action-relation-review-decisions.v" + NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION
    ],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeActionRelationDiscoveriesArtifactPayload " + NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION,
      "NarrativeActionRelationReviewDecisionsArtifactPayload " + NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION
    ],
    outputs: [
      "NarrativeActionRelationReviewResultsArtifactPayload " + NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION,
      "accepted/rejected/pending human review records"
    ],
    implementationDependencies: [],
    executionPrerequisites: ["action-relation-candidates"],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.action-relation-candidates",
      "narrative.action-relation-review-decisions"
    ],
    producedArtifacts: ["narrative.action-relation-reviews"],
    externalDependencies: [],
    defaultBudgets: { decisions: DEFAULT_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS },
    maximumBudgets: {
      documents: 1_000,
      decisions: MAX_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS
    },
    testFile: "tests/action-relation-review-handler.test.mjs",
    definedTestCases: 4,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "The relation discovery must be produced by action-relation-candidates during the same run; caller-supplied discovery is not trusted.",
      "Reviewer metadata is caller-attested; this package does not authenticate the human identity or signature.",
      "An accepted proposal remains an author-reviewed narrative relation; it does not assign syntactic agent/patient roles, causal direction or canon automatically.",
      "Ambiguous findings cannot be accepted; they may remain pending or be rejected. The upstream lexical/syntax and language limitations remain unchanged.",
      "If relation discovery is partial or the decision budget is exceeded, no complete review artifact is published."
    ]
  }),
  descriptor({
    id: "action-relation-graph-projection",
    role: "extractor",
    modulePath: "src/narrative-action-relation-graph.ts",
    version: NARRATIVE_ACTION_RELATION_GRAPH_MODULE_VERSION,
    operation: "narrative-action-relation-graph-projection",
    capabilities: [
      "narrative-graph.reviewed-action-object-associations",
      "narrative-graph.evidence-preserving-document-projection"
    ],
    inputContracts: [
      "narrative.action-relation-reviews.v" + NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION
    ],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeActionRelationReviewResultsArtifactPayload " + NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION
    ],
    outputs: [
      "NarrativeActionRelationGraphProjectionArtifactPayload " + NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION,
      "person/object reference nodes and human-reviewed action-object association edges"
    ],
    implementationDependencies: [],
    executionPrerequisites: ["action-relation-review"],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.action-relation-reviews"
    ],
    producedArtifacts: ["narrative.action-relation-graph-projections"],
    externalDependencies: [],
    defaultBudgets: { edges: DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_EDGES },
    maximumBudgets: {
      documents: 1_000,
      edges: MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES
    },
    testFile: "tests/action-relation-graph-handler.test.mjs",
    definedTestCases: 4,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "This is a document-scoped projection of human-accepted associations, not the unified or persistent narrative knowledge graph.",
      "Only accepted review items produce edges; rejected and pending items are counted but excluded.",
      "A projected edge does not establish syntactic agent/patient roles, direct-object status, causal direction, factual truth or canon.",
      "Person and object nodes are opaque project-scoped references without catalog labels or merged identity resolution.",
      "Reviewer metadata remains caller-attested and is not authenticated by this package.",
      "If the accepted-edge budget is exceeded, no graph artifact is published."
    ]
  }),
  descriptor({
    id: "action-relation-graph-aggregation",
    role: "extractor",
    modulePath: "src/narrative-action-relation-graph.ts",
    version: NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_MODULE_VERSION,
    operation: "narrative-action-relation-graph-aggregation",
    capabilities: [
      "narrative-graph.project-scoped-multi-document-aggregation",
      "narrative-graph.reference-deduplication-by-project-and-kind"
    ],
    inputContracts: [
      "narrative.action-relation-graph-projections.v" +
        NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION
    ],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "DocumentSnapshot[]",
      "NarrativeActionRelationGraphProjectionArtifactPayload " +
        NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION
    ],
    outputs: [
      "NarrativeActionRelationGraph " + NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_CONTRACT_VERSION,
      "project-isolated graph view for exact selected document revisions"
    ],
    implementationDependencies: [],
    executionPrerequisites: ["action-relation-graph-projection"],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.action-relation-graph-projections"
    ],
    producedArtifacts: ["narrative.action-relation-graphs"],
    externalDependencies: [],
    defaultBudgets: {
      documents: MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
      edges: DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_EDGES,
      nodes: DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_NODES
    },
    maximumBudgets: {
      documents: MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
      edges: MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES,
      nodes: MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES
    },
    testFile: "tests/action-relation-graph-aggregation-handler.test.mjs",
    definedTestCases: 14,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "The graph is an in-memory aggregate for the exact selected document revisions, not persistent project history.",
      "Nodes deduplicate only by project, node kind and opaque reference ID; this does not infer semantic identity or merge aliases.",
      "Every edge retains its document, revision, evidence spans, source candidate IDs and caller-attested review metadata.",
      "Only document projections from action-relation-graph-projection in the same execution are consumed.",
      "The graph contains only the accepted agent-action-object association type and does not establish syntactic roles, causal direction, factual truth or canon.",
      "If document, edge or node budgets are exceeded, no incomplete aggregate artifact is published."
    ]
  }),
  descriptor({
    id: "entity-mentions",
    role: "extractor",
    modulePath: "src/entity-mentions.ts",
    version: ENTITY_MENTION_EXTRACTOR_VERSION,
    operation: "entity-mention-linking",
    capabilities: ["entity-mention-linking.exact-catalog"],
    inputContracts: [],
    languageSupport: { mode: "catalog-driven" },
    inputs: ["DocumentSnapshot", "same-project NarrativeEntityCatalogEntry[]"],
    outputs: ["EngineFinding<EntityMentionValue>", "entity-mention candidates"],
    implementationDependencies: [],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set", "narrative.entity-catalog"],
    producedArtifacts: ["narrative.entity-mention-candidates"],
    externalDependencies: [],
    defaultBudgets: { mentions: MAX_ENTITY_MENTIONS },
    maximumBudgets: {
      catalogItems: MAX_ENTITY_CATALOG_ITEMS,
      aliasesPerEntity: MAX_ENTITY_ALIASES_PER_ENTITY,
      nameUnits: MAX_ENTITY_NAME_UNITS,
      distinctNameForms: MAX_ENTITY_NAME_FORMS,
      patternUnits: MAX_ENTITY_PATTERN_UNITS,
      mentions: MAX_ENTITY_MENTIONS
    },
    testFile: "tests/entity-mentions.test.mjs",
    definedTestCases: 9,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Matches only canonical names and aliases supplied by the caller; it does not discover unknown entities.",
      "Homonyms remain ambiguous and are not merged.",
      "Language behavior is driven by supplied forms; this module is not a language detector."
    ]
  }),
  descriptor({
    id: "descriptive-mentions",
    role: "extractor",
    modulePath: "src/descriptive-mentions.ts",
    version: DESCRIPTIVE_MENTION_EXTRACTOR_VERSION,
    operation: "descriptive-mention-candidates",
    capabilities: ["descriptive-mention-candidates.apposition"],
    inputContracts: [],
    languageSupport: { mode: "closed-lexical-inventory", codes: ["es", "pt", "en"] },
    inputs: ["DocumentSnapshot", "same-project entity catalog"],
    outputs: ["EngineFinding<DescriptiveMentionCandidateValue>", "appositive description candidates"],
    implementationDependencies: ["entity-mentions"],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set", "narrative.entity-catalog"],
    producedArtifacts: ["narrative.descriptive-mention-candidates"],
    externalDependencies: [],
    defaultBudgets: {
      candidates: DEFAULT_DESCRIPTIVE_MENTION_CANDIDATES,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    maximumBudgets: {
      candidates: MAX_DESCRIPTIVE_MENTION_CANDIDATES,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    testFile: "tests/descriptive-mentions.test.mjs",
    definedTestCases: 11,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Recognizes a narrow apposition pattern after a catalogued mention.",
      "Its article, connector and nominal-label inventory is closed; it is not open-ended noun phrase parsing.",
      "Descriptions remain candidates and are not added to the entity catalog."
    ]
  }),
  descriptor({
    id: "reviewed-descriptive-references",
    role: "extractor",
    modulePath: "src/reviewed-descriptive-references.ts",
    version: DESCRIPTIVE_PROFILE_LINKER_VERSION,
    operation: "descriptive-reference-linking",
    capabilities: ["descriptive-reference-linking.approved-profiles"],
    inputContracts: [],
    languageSupport: { mode: "reviewed-profile-driven" },
    inputs: [
      "DocumentSnapshot",
      "same-project entity catalog",
      "human-approved ReviewedDescriptiveProfile[]",
      "sourceSnapshots[] for historical evidence validation"
    ],
    outputs: ["EngineFinding<DescriptiveReferenceValue>", "descriptive-reference candidates"],
    implementationDependencies: ["entity-mentions"],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set", "narrative.entity-catalog", "review.reviewed-descriptive-profiles", "narrative.source-snapshots"],
    producedArtifacts: ["narrative.reviewed-descriptive-reference-candidates"],
    externalDependencies: ["human-review-records-and-source-snapshots"],
    defaultBudgets: {
      matches: DEFAULT_DESCRIPTIVE_REFERENCE_MATCHES,
      profiles: MAX_ENTITY_CATALOG_ITEMS,
      labelsPerProfile: MAX_DESCRIPTIVE_LABELS_PER_PROFILE,
      totalLabels: MAX_DESCRIPTIVE_PROFILE_LABELS,
      variantsPerLabel: MAX_DESCRIPTIVE_VARIANTS_PER_LABEL,
      sourceSnapshots: MAX_DESCRIPTIVE_PROFILE_SOURCE_SNAPSHOTS,
      sourceTextUnits: MAX_DESCRIPTIVE_PROFILE_SOURCE_TEXT_UNITS,
      labelUnits: MAX_DESCRIPTIVE_PROFILE_LABEL_UNITS,
      patternUnits: MAX_DESCRIPTIVE_PROFILE_PATTERN_UNITS
    },
    maximumBudgets: {
      matches: MAX_DESCRIPTIVE_REFERENCE_MATCHES,
      profiles: MAX_ENTITY_CATALOG_ITEMS,
      labelsPerProfile: MAX_DESCRIPTIVE_LABELS_PER_PROFILE,
      totalLabels: MAX_DESCRIPTIVE_PROFILE_LABELS,
      variantsPerLabel: MAX_DESCRIPTIVE_VARIANTS_PER_LABEL,
      sourceSnapshots: MAX_DESCRIPTIVE_PROFILE_SOURCE_SNAPSHOTS,
      sourceTextUnits: MAX_DESCRIPTIVE_PROFILE_SOURCE_TEXT_UNITS,
      labelUnits: MAX_DESCRIPTIVE_PROFILE_LABEL_UNITS,
      patternUnits: MAX_DESCRIPTIVE_PROFILE_PATTERN_UNITS
    },
    testFile: "tests/reviewed-descriptive-references.test.mjs",
    definedTestCases: 23,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Only labels and inflectional variants explicitly approved by a human reviewer are matched.",
      "A match in the target document remains a candidate; historical approval does not confirm a current referent.",
      "The caller must supply source snapshots to verify the provenance of approved profiles."
    ]
  }),
  descriptor({
    id: "pronoun-antecedents",
    role: "extractor",
    modulePath: "src/pronoun-antecedents.ts",
    version: PRONOUN_ANTECEDENT_EXTRACTOR_VERSION,
    operation: "pronoun-antecedent-candidates",
    capabilities: [
      "pronoun-antecedent-candidates.explicit-references",
      "pronoun-antecedent-candidates.dialogue-participant-assignments"
    ],
    inputContracts: [],
    languageSupport: { mode: "closed-lexical-inventory", codes: ["es", "pt", "en"] },
    inputs: [
      "DocumentSnapshot",
      "same-project entity catalog",
      "NarrativeDialogueParticipantAssignmentsPayload 1.0.0"
    ],
    outputs: ["EngineFinding<PronounAntecedentValue>", "candidate antecedents with distance"],
    implementationDependencies: ["entity-mentions"],
    executionPrerequisites: [],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.entity-catalog",
      "narrative.dialogue-participant-assignments"
    ],
    producedArtifacts: ["narrative.pronoun-antecedent-candidates"],
    externalDependencies: ["narrative-dialogue-participant-resolution"],
    defaultBudgets: {
      lookbackUtf16: DEFAULT_PRONOUN_ANTECEDENT_LOOKBACK,
      references: MAX_PRONOUN_REFERENCES,
      assessments: MAX_PRONOUN_ANTECEDENT_ASSESSMENTS
    },
    maximumBudgets: {
      lookbackUtf16: MAX_PRONOUN_ANTECEDENT_LOOKBACK,
      references: MAX_PRONOUN_REFERENCES,
      assessments: MAX_PRONOUN_ANTECEDENT_ASSESSMENTS
    },
    testFile: "tests/pronoun-antecedents.test.mjs",
    definedTestCases: 21,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Consumes unresolved pronoun roles from narrative dialogue-participant assignments; it does not independently detect pronouns in raw text.",
      "Only narrator-reported assignments are accepted as a source of speaker/addressee pronoun roles.",
      "The assignment envelope is caller-supplied serializable data; the current runner does not cryptographically authenticate the upstream producer.",
      "Grammatical agreement is explicitly not assessed.",
      "Proximity and entity type filtering create candidates only, never confirmed coreference."
    ]
  }),
  descriptor({
    id: "relative-clause-candidates",
    role: "extractor",
    modulePath: "src/relative-clause-candidates.ts",
    version: RELATIVE_CLAUSE_EXTRACTOR_VERSION,
    operation: "relative-clause-candidates",
    capabilities: [
      "relative-clause-candidates.explicit-incises",
      "relative-clause-candidates.parenthetical-and-restrictive"
    ],
    inputContracts: [],
    languageSupport: { mode: "closed-lexical-inventory", codes: ["es", "pt", "en"] },
    inputs: ["DocumentSnapshot", "same-project entity catalog"],
    outputs: ["EngineFinding<RelativeClauseCandidate>", "parenthetical/restrictive clause candidates"],
    implementationDependencies: ["entity-mentions"],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set", "narrative.entity-catalog"],
    producedArtifacts: ["narrative.relative-clause-candidates"],
    externalDependencies: [],
    defaultBudgets: {
      candidates: DEFAULT_RELATIVE_CLAUSE_CANDIDATES,
      clauseLengthUtf16: DEFAULT_RELATIVE_CLAUSE_LENGTH,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    maximumBudgets: {
      candidates: MAX_RELATIVE_CLAUSE_CANDIDATES,
      clauseLengthUtf16: MAX_RELATIVE_CLAUSE_LENGTH,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    testFile: "tests/relative-clause-candidates.test.mjs",
    definedTestCases: 31,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Uses closed connector and finite-verb inventories for Spanish, Portuguese and English.",
      "Clause boundaries are heuristic and do not replace a dependency parser.",
      "A detected relative clause remains candidate evidence and does not confirm the anchor's semantic role."
    ]
  }),
  descriptor({
    id: "shared-subject-candidates",
    role: "extractor",
    modulePath: "src/shared-subject-candidates.ts",
    version: SHARED_SUBJECT_EXTRACTOR_VERSION,
    operation: "shared-subject-candidates",
    capabilities: ["shared-subject-candidates.coordinated-predicates"],
    inputContracts: [],
    languageSupport: { mode: "closed-lexical-inventory", codes: ["es", "pt", "en"] },
    inputs: ["DocumentSnapshot", "same-project person/character entity catalog"],
    outputs: [
      "EngineFinding<SharedSubjectCandidate>",
      "coordinated predicate candidates",
      "NarrativeSharedSubjectDiscoveriesArtifactPayload " + NARRATIVE_SHARED_SUBJECT_DISCOVERIES_CONTRACT_VERSION
    ],
    implementationDependencies: ["entity-mentions"],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set", "narrative.entity-catalog"],
    producedArtifacts: [
      "narrative.shared-subject-candidates",
      "narrative.shared-subject-discoveries"
    ],
    externalDependencies: [],
    defaultBudgets: {
      candidates: DEFAULT_SHARED_SUBJECT_CANDIDATES,
      sentenceLengthUtf16: DEFAULT_SHARED_SUBJECT_SENTENCE_LENGTH,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    maximumBudgets: {
      candidates: MAX_SHARED_SUBJECT_CANDIDATES,
      sentenceLengthUtf16: MAX_SHARED_SUBJECT_SENTENCE_LENGTH,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    testFile: "tests/shared-subject-candidates.test.mjs",
    definedTestCases: 22,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Requires a catalogued person anchor at sentence onset and immediate coordinator-to-verb adjacency.",
      "No full dependency analysis is performed and shared-subject links are never confirmed coreference.",
      "Lexical coverage is limited to a closed Spanish, Portuguese and English inventory."
    ]
  }),
  descriptor({
    id: "verbal-ellipsis-candidates",
    role: "extractor",
    modulePath: "src/verbal-ellipsis-candidates.ts",
    version: VERBAL_ELLIPSIS_EXTRACTOR_VERSION,
    operation: "verbal-ellipsis-candidates",
    capabilities: ["verbal-ellipsis-candidates.prepositional-gapping"],
    inputContracts: [],
    languageSupport: { mode: "closed-lexical-inventory", codes: ["es", "pt", "en"] },
    inputs: ["DocumentSnapshot", "same-project person/character entity catalog"],
    outputs: ["EngineFinding<VerbalEllipsisCandidate>", "prepositional gapping candidates"],
    implementationDependencies: ["entity-mentions"],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set", "narrative.entity-catalog"],
    producedArtifacts: ["narrative.verbal-ellipsis-candidates"],
    externalDependencies: [],
    defaultBudgets: {
      candidates: DEFAULT_VERBAL_ELLIPSIS_CANDIDATES,
      sentenceLengthUtf16: DEFAULT_VERBAL_ELLIPSIS_SENTENCE_LENGTH,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    maximumBudgets: {
      candidates: MAX_VERBAL_ELLIPSIS_CANDIDATES,
      sentenceLengthUtf16: MAX_VERBAL_ELLIPSIS_SENTENCE_LENGTH,
      anchorMentions: MAX_ENTITY_MENTIONS
    },
    testFile: "tests/verbal-ellipsis-candidates.test.mjs",
    definedTestCases: 30,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Detects only parallel prepositional complement gapping with catalogued person anchors.",
      "The omitted predicate is deliberately not reconstructed.",
      "A narrow finite-verb inventory is used to reject patterns with an overt second predicate."
    ]
  }),
  descriptor({
    id: "implicit-subject-candidates",
    role: "extractor",
    modulePath: "src/implicit-subject-candidates.ts",
    version: IMPLICIT_SUBJECT_EXTRACTOR_VERSION,
    operation: "implicit-subject-candidates",
    capabilities: [
      "implicit-subject-candidates.first-person-onset",
      "implicit-subject-candidates.coordinated-first-person",
      "implicit-subject-candidates.subordinate-first-person",
      "implicit-subject-candidates.principal-subordinate-feature-relations"
    ],
    inputContracts: [],
    languageSupport: { mode: "closed-lexical-inventory", codes: ["es", "pt"] },
    inputs: ["DocumentSnapshot"],
    outputs: [
      "EngineFinding<ImplicitGrammaticalSubjectCandidate>",
      "EngineFinding<ImplicitClauseRelationCandidate>"
    ],
    implementationDependencies: [],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.document-snapshot-set"],
    producedArtifacts: ["narrative.implicit-subject-candidates", "narrative.implicit-subject-clause-relations"],
    externalDependencies: [],
    defaultBudgets: {
      candidates: DEFAULT_IMPLICIT_SUBJECT_CANDIDATES,
      sentenceLengthUtf16: DEFAULT_IMPLICIT_SUBJECT_SENTENCE_LENGTH
    },
    maximumBudgets: {
      candidates: MAX_IMPLICIT_SUBJECT_CANDIDATES,
      sentenceLengthUtf16: MAX_IMPLICIT_SUBJECT_SENTENCE_LENGTH
    },
    testFile: "tests/implicit-subject-candidates.test.mjs",
    definedTestCases: 63,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Recognizes only enumerated first-person singular/plural forms in Spanish and Portuguese.",
      "Clause segmentation is based on first comma or sentence end; no dependency tree is built.",
      "Principal/subordinate number compatibility does not prove identity, continuity or a change of referent."
    ]
  }),
  descriptor({
    id: "canonical-document-adapter",
    role: "input-adapter",
    modulePath: "src/canonical-document-adapter.ts",
    version: CANONICAL_INPUT_ADAPTER_VERSION,
    inputContracts: ["canonical-text-document.v" + CANONICAL_INPUT_CONTRACT_VERSION],
    capabilities: [],
    languageSupport: {
      mode: "caller-declared-document-language",
      codes: ["es", "pt", "en", "und"]
    },
    inputs: ["CanonicalTextDocumentModel 1.0.0"],
    outputs: ["CanonicalDocumentAdapterResult", "DocumentSnapshot", "structure/provenance/issues/offset maps"],
    implementationDependencies: [],
    executionPrerequisites: [],
    requiredArtifacts: ["canonical.text-document-model"],
    producedArtifacts: ["narrative.document-snapshot-set", "narrative.canonical-document-structure"],
    externalDependencies: ["Area-1 canonical document producer"],
    defaultBudgets: { nodes: DEFAULT_CANONICAL_NODE_BUDGET },
    maximumBudgets: {
      nodes: MAX_CANONICAL_NODE_BUDGET,
      issues: MAX_CANONICAL_ISSUES,
      offsetCheckpoints: MAX_CANONICAL_OFFSET_CHECKPOINTS
    },
    testFile: "tests/canonical-document-adapter.test.mjs",
    definedTestCases: 42,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Adapts a supplied canonical model; it does not parse TXT or Markdown itself.",
      "Language is caller-declared or undetermined; it is not inferred from text or filename.",
      "Runtime interoperability with the producer package has not been executed."
    ]
  }),
  descriptor({
    id: "canonical-book-adapter",
    role: "input-adapter",
    modulePath: "src/canonical-book-adapter.ts",
    version: CANONICAL_BOOK_ADAPTER_VERSION,
    inputContracts: ["canonical-book.v" + CANONICAL_BOOK_INPUT_CONTRACT_VERSION],
    capabilities: [],
    languageSupport: {
      mode: "caller-declared-document-language",
      codes: ["es", "pt", "en", "und"]
    },
    inputs: ["CanonicalBookModel 1.0.0", "one CanonicalTextDocumentModel per documentRef"],
    outputs: ["CanonicalBookAdapterResult", "ordered adapted documents", "editorial hierarchy/provenance"],
    implementationDependencies: ["canonical-document-adapter"],
    executionPrerequisites: [],
    requiredArtifacts: ["canonical.book-model", "canonical.text-document-models-by-reference"],
    producedArtifacts: ["narrative.document-snapshot-set", "narrative.ordered-document-snapshots", "narrative.canonical-book-structure"],
    externalDependencies: ["Area-1 canonical book and document producers"],
    defaultBudgets: {
      documents: DEFAULT_CANONICAL_BOOK_DOCUMENT_BUDGET,
      containers: DEFAULT_CANONICAL_BOOK_CONTAINER_BUDGET,
      nodes: DEFAULT_CANONICAL_BOOK_NODE_BUDGET,
      textUnits: DEFAULT_CANONICAL_BOOK_TEXT_BUDGET
    },
    maximumBudgets: {
      documents: MAX_CANONICAL_BOOK_DOCUMENT_BUDGET,
      containers: MAX_CANONICAL_BOOK_CONTAINER_BUDGET,
      nodes: MAX_CANONICAL_BOOK_NODE_BUDGET,
      textUnits: MAX_CANONICAL_BOOK_TEXT_BUDGET
    },
    testFile: "tests/canonical-book-adapter.test.mjs",
    definedTestCases: 42,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Consumes serializable book/document models; it does not open files or concatenate documents.",
      "Requires exactly matching document references and supplied document models.",
      "Runtime interoperability with the producer package has not been executed."
    ]
  }),
  descriptor({
    id: "canonical-epub-import-adapter",
    role: "input-adapter",
    modulePath: "src/canonical-epub-import-adapter.ts",
    version: CANONICAL_EPUB_IMPORT_ADAPTER_VERSION,
    inputContracts: ["canonical-epub-import.v" + CANONICAL_EPUB_IMPORT_SCHEMA_VERSION],
    capabilities: [],
    languageSupport: {
      mode: "caller-declared-document-language",
      codes: ["es", "pt", "en", "und"]
    },
    inputs: ["CanonicalEpubImportResult 1.0.0"],
    outputs: ["CanonicalEpubImportAdapterResult", "spine-ordered documents", "source references/page breaks/inter-chapter separators"],
    implementationDependencies: ["canonical-document-adapter", "canonical-book-adapter"],
    executionPrerequisites: [],
    requiredArtifacts: ["canonical.epub-import-result"],
    producedArtifacts: ["narrative.document-snapshot-set", "narrative.epub-spine-document-snapshots", "narrative.epub-source-references", "narrative.epub-page-breaks"],
    externalDependencies: ["Area-1 canonical EPUB import producer"],
    defaultBudgets: {
      documents: DEFAULT_CANONICAL_EPUB_DOCUMENT_BUDGET,
      sourceReferences: DEFAULT_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET,
      pageBreaks: DEFAULT_CANONICAL_EPUB_PAGE_BREAK_BUDGET,
      separators: DEFAULT_CANONICAL_EPUB_SEPARATOR_BUDGET,
      textUnits: DEFAULT_CANONICAL_EPUB_TEXT_BUDGET
    },
    maximumBudgets: {
      documents: MAX_CANONICAL_EPUB_DOCUMENT_BUDGET,
      sourceReferences: MAX_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET,
      pageBreaks: MAX_CANONICAL_EPUB_PAGE_BREAK_BUDGET,
      separators: MAX_CANONICAL_EPUB_SEPARATOR_BUDGET,
      textUnits: MAX_CANONICAL_EPUB_TEXT_BUDGET
    },
    testFile: "tests/canonical-epub-import-adapter.test.mjs",
    definedTestCases: 26,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Consumes a structured EPUB import result; it does not open ZIP, XHTML or image binaries.",
      "Preserves spine/source references but delegates byte acquisition and XHTML parsing to Area 1.",
      "Runtime interoperability with the producer package has not been executed."
    ]
  }),
  descriptor({
    id: "domain-extraction-audit",
    role: "input-adapter",
    modulePath: "src/domain-extraction-audit-adapter.ts",
    version: NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ADAPTER_VERSION,
    operation: "narrative-domain-extraction-audit",
    capabilities: [
      "narrative-domain-extraction-audit.host-invocation",
      "narrative-domain-extraction-audit.evidence-coverage-not-semantic-completeness"
    ],
    inputContracts: [NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT],
    languageSupport: {
      mode: "caller-declared-document-language",
      codes: ["es", "pt", "en", "und"]
    },
    inputs: [
      "narrative.document-snapshot-set",
      "NarrativeDomainExtractionAuditEvidencePayload 1.0.0",
      "auditNarrativeExtractionByDomain injected host function"
    ],
    outputs: ["NarrativeDomainExtractionAuditPayload 1.0.0"],
    implementationDependencies: [],
    executionPrerequisites: [],
    requiredArtifacts: [
      "narrative.document-snapshot-set",
      "narrative.domain-extraction-audit-evidence"
    ],
    producedArtifacts: ["narrative.domain-extraction-audit"],
    externalDependencies: ["narrative-domain-extraction-audit.host-function"],
    defaultBudgets: {
      documents: DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_DOCUMENTS,
      textUnits: DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_TEXT_UNITS,
      evidenceItems: DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_EVIDENCE_ITEMS,
      gaps: DEFAULT_NARRATIVE_DOMAIN_AUDIT_HANDLER_GAPS
    },
    maximumBudgets: {
      documents: MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_DOCUMENTS,
      textUnits: MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_TEXT_UNITS,
      evidenceItems: MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_EVIDENCE_ITEMS,
      gaps: MAX_NARRATIVE_DOMAIN_AUDIT_HANDLER_GAPS
    },
    testFile: "tests/domain-extraction-audit-handler.test.mjs",
    definedTestCases: 9,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Requires the caller to inject the real host function and reconfirm its external dependency at runtime.",
      "The default first-party handler map does not include this host-bound module; compose createNarrativeDomainExtractionAuditHandler with the runner explicitly.",
      "The evidence artifact is caller-supplied; the adapter verifies project/document/revision/text spans but cannot authenticate the upstream producer.",
      "A completed stage means the report was fully generated; individual documents can remain partial when the host truncates gap details.",
      "Coverage gaps identify missing overlap in supplied evidence, not semantic absence or extractor exhaustiveness."
    ]
  }),
  descriptor({
    id: "action-relation-graph-history",
    role: "extractor",
    modulePath: "src/narrative-action-relation-graph-history.ts",
    version: NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_MODULE_VERSION,
    operation: "narrative-action-relation-graph-history",
    capabilities: [
      "narrative-graph.append-only-versioned-history",
      "narrative-graph.document-revision-deltas",
      "narrative-graph.idempotent-history-append"
    ],
    inputContracts: [
      "narrative.action-relation-graphs.v" + NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_CONTRACT_VERSION,
      "narrative.action-relation-graph-history-state.v" + NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION
    ],
    languageSupport: { mode: "catalog-driven" },
    inputs: [
      "NarrativeActionRelationGraph " + NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_CONTRACT_VERSION,
      "NarrativeActionRelationGraphHistoryState " + NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION
    ],
    outputs: [
      "NarrativeActionRelationGraphHistoryState " + NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION,
      "append-only sequence with per-document revision and review deltas"
    ],
    implementationDependencies: [],
    executionPrerequisites: ["action-relation-graph-aggregation"],
    requiredArtifacts: [
      "narrative.action-relation-graphs",
      "narrative.action-relation-graph-history-state"
    ],
    producedArtifacts: ["narrative.action-relation-graph-history"],
    externalDependencies: [],
    defaultBudgets: {
      snapshots: DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS,
      edges: DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES,
      nodes: DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES,
      documents: DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS
    },
    maximumBudgets: {
      snapshots: MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS,
      edges: MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES,
      nodes: MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES,
      documents: MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS
    },
    testFile: "tests/action-relation-graph-history-handler.test.mjs",
    definedTestCases: 3,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "The host must supply the current project history state and persist the returned state atomically using lastSequence as a compare-and-swap precondition.",
      "This module performs no filesystem, database, network or background persistence; it returns a serializable immutable state.",
      "History entries retain full graph snapshots and are append-only; no automatic pruning or destructive compaction is performed.",
      "Revision regression is rejected; a same-revision review change is recorded separately from a text revision change.",
      "Prior stored evidence is structurally checked but cannot be revalidated against manuscript text unless the corresponding historical snapshot is supplied by the host.",
      "Opaque reference equality is not semantic identity; this stage does not infer aliases, syntax, causality, truth or canon.",
      "If a cumulative history budget is exceeded, no new history artifact is published."
    ]
  }),
  descriptor({
    id: "source-surface-acquisition",
    role: "extractor",
    modulePath: "src/source-surface-acquisition-handler.ts",
    version: SOURCE_SURFACE_ACQUISITION_HANDLER_VERSION,
    operation: "source-surface-acquisition",
    capabilities: [
      "source-surface.scalar-script-and-direction-signals",
      "source-surface.grapheme-spans-utf16",
      "source-surface.document-structure",
      "source-surface.orthographic-unit-candidates",
      "source-surface.quote-boundaries",
      "source-surface.numeric-sequences",
      "source-surface.punctuation-spans"
    ],
    inputContracts: [
      "narrative.source-document-snapshot-set.v" + SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION
    ],
    languageSupport: {
      mode: "caller-declared-source-language",
      codes: DOCUMENT_LANGUAGE_CODES
    },
    inputs: [
      "SourceDocumentSnapshotSet 1.0.0 with caller-declared base language and BCP 47 languageTag"
    ],
    outputs: [
      "SourceSurfaceAcquisitionArtifactPayload " + SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION,
      "per-document script runs, grapheme spans, structure, unit candidates, quotes, numbers, punctuation and omissions"
    ],
    implementationDependencies: [],
    executionPrerequisites: [],
    requiredArtifacts: ["narrative.source-document-snapshot-set"],
    producedArtifacts: ["narrative.source-surface-observations"],
    externalDependencies: [],
    defaultBudgets: {
      documents: DEFAULT_SOURCE_SURFACE_ACQUISITION_DOCUMENTS,
      textUnits: DEFAULT_SOURCE_SURFACE_ACQUISITION_TEXT_UNITS,
      codePoints: DEFAULT_SOURCE_SURFACE_ACQUISITION_CODE_POINTS,
      numericCandidates: DEFAULT_SOURCE_SURFACE_ACQUISITION_NUMERIC_CANDIDATES,
      punctuationMarks: DEFAULT_SOURCE_SURFACE_ACQUISITION_PUNCTUATION_MARKS
    },
    maximumBudgets: {
      documents: MAX_SOURCE_SURFACE_ACQUISITION_DOCUMENTS,
      textUnits: MAX_SOURCE_SURFACE_ACQUISITION_TEXT_UNITS,
      codePoints: MAX_SOURCE_SURFACE_ACQUISITION_CODE_POINTS,
      numericCandidates: MAX_SOURCE_SURFACE_ACQUISITION_NUMERIC_CANDIDATES,
      punctuationMarks: MAX_SOURCE_SURFACE_ACQUISITION_PUNCTUATION_MARKS
    },
    testFile: "tests/source-surface-acquisition-handler.test.mjs",
    definedTestCases: 5,
    validationStatus: "tests-defined-not-executed",
    limitations: [
      "Uses a dedicated source-snapshot artifact with declared language and BCP 47 tag; it does not widen the legacy EngineLanguage type or enable legacy narrative extractors.",
      "Variant-specific rules remain limited: the current Chinese script/region contrast is a small project-authored signal set; other variants explicitly fall back to base-language rules.",
      "The observer uses limited internal Unicode ranges and selected grapheme-break rules, not complete Unicode or bidi conformance.",
      "Orthographic spans are candidates, syllables, eojeol or unresolved runs; they are not validated lexical words, morphology or syntax.",
      "A completed handler can include partial per-document observations; exact status, warnings and unprocessed UTF-16 range remain in the artifact."
    ]
  })
]);

export function getNarrativeModuleRegistry(): readonly NarrativeModuleDescriptor[] {
  return NARRATIVE_MODULE_REGISTRY;
}

export function getNarrativeModuleById(
  id: string
): NarrativeModuleDescriptor | undefined {
  if (typeof id !== "string" || id.length === 0) return undefined;
  return NARRATIVE_MODULE_REGISTRY.find(module => module.id === id);
}
