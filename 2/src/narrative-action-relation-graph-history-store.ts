import {
  appendNarrativeActionRelationGraphHistory,
  createEmptyNarrativeActionRelationGraphHistory,
  validateNarrativeActionRelationGraphHistoryState,
  type AppendNarrativeActionRelationGraphHistoryInput,
  type NarrativeActionRelationGraphHistoryState
} from "./narrative-action-relation-graph-history.js";
import type { NarrativeActionRelationGraph } from "./narrative-action-relation-graph.js";

export const NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_ADAPTER_VERSION = "0.1.0" as const;
export const NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_CONTRACT_VERSION = "1.0.0" as const;

export const DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_MAX_ATTEMPTS = 8;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_MAX_ATTEMPTS = 32;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_VERSION_TOKEN_UNITS = 512;

export type NarrativeActionRelationGraphHistoryStorageReadResult =
  | {
      readonly status: "not-found";
      readonly versionToken: null;
    }
  | {
      readonly status: "found";
      readonly versionToken: string;
      readonly state: unknown;
    };

export interface NarrativeActionRelationGraphHistoryStorageCompareAndSwapInput {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_CONTRACT_VERSION;
  readonly projectId: string;
  readonly expectedVersionToken: string | null;
  readonly nextState: NarrativeActionRelationGraphHistoryState;
}

export type NarrativeActionRelationGraphHistoryStorageCompareAndSwapResult =
  | { readonly status: "conflict" }
  | { readonly status: "committed"; readonly versionToken: string };

/**
 * Host-owned storage port.
 *
 * read() must return a project-scoped token and the serializable stored state;
 * this adapter validates and detaches that state. compareAndSwap() must
 * atomically compare the opaque token and durably replace
 * the complete state. A successful commit must return a new token. The host
 * owns transactions, durability, authorization, encryption, quotas and backup.
 */
export interface NarrativeActionRelationGraphHistoryStoragePort {
  read(projectId: string): Promise<NarrativeActionRelationGraphHistoryStorageReadResult>;
  compareAndSwap(
    input: NarrativeActionRelationGraphHistoryStorageCompareAndSwapInput
  ): Promise<NarrativeActionRelationGraphHistoryStorageCompareAndSwapResult>;
}

export interface LoadNarrativeActionRelationGraphHistoryFromStoreInput {
  readonly projectId: string;
  readonly store: NarrativeActionRelationGraphHistoryStoragePort;
}

export interface LoadedNarrativeActionRelationGraphHistory {
  readonly found: boolean;
  readonly projectId: string;
  readonly versionToken: string | null;
  readonly history: NarrativeActionRelationGraphHistoryState;
}

export interface AppendNarrativeActionRelationGraphHistoryToStoreInput {
  readonly projectId: string;
  readonly graph: NarrativeActionRelationGraph;
  readonly store: NarrativeActionRelationGraphHistoryStoragePort;
  readonly maxAttempts?: number;
  readonly maxSnapshots?: number;
  readonly maxTotalEdges?: number;
  readonly maxTotalNodes?: number;
  readonly maxTotalDocuments?: number;
}

export type AppendNarrativeActionRelationGraphHistoryToStoreResult =
  | {
      readonly status: "committed";
      readonly appended: true;
      readonly history: NarrativeActionRelationGraphHistoryState;
      readonly snapshotId: string;
      readonly duplicateOfSnapshotId: null;
      readonly attempts: number;
      readonly versionToken: string;
    }
  | {
      readonly status: "already-present";
      readonly appended: false;
      readonly history: NarrativeActionRelationGraphHistoryState;
      readonly snapshotId: string;
      readonly duplicateOfSnapshotId: string;
      readonly attempts: number;
      readonly versionToken: string | null;
    };

export class NarrativeActionRelationGraphHistoryStorageProtocolError extends TypeError {
  constructor(message: string) {
    super(message);
    this.name = "NarrativeActionRelationGraphHistoryStorageProtocolError";
  }
}

export class NarrativeActionRelationGraphHistoryStorageConflictError extends Error {
  readonly attempts: number;

  constructor(attempts: number) {
    super("No se pudo guardar el historial tras " + attempts +
      " intentos CAS; el caller debe volver a leer el estado antes de reintentar.");
    this.name = "NarrativeActionRelationGraphHistoryStorageConflictError";
    this.attempts = attempts;
  }
}

type PlainRecord = Record<string, unknown>;

function isPlainRecord(value: unknown): value is PlainRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function strictRecord(
  value: unknown,
  label: string,
  allowedKeys: readonly string[]
): PlainRecord {
  if (!isPlainRecord(value)) {
    throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
      label + " debe ser un objeto plano."
    );
  }
  const allowed = new Set(allowedKeys);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || !allowed.has(key)) {
      throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
        label + " contiene una propiedad no admitida."
      );
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
        label + " no admite getters, setters ni propiedades no enumerables."
      );
    }
  }
  return value;
}

function requireOwn(record: PlainRecord, key: string, label: string): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(record, key);
  if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
    throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
      label + " debe contener la propiedad de datos " + key + "."
    );
  }
  return descriptor.value;
}

function versionToken(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0 ||
      value.length > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_VERSION_TOKEN_UNITS ||
      value.trim() !== value) {
    throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
      label + " debe ser un token opaco no vacío y acotado."
    );
  }
  return value;
}

function validateReadResult(value: unknown): NarrativeActionRelationGraphHistoryStorageReadResult {
  if (!isPlainRecord(value)) {
    throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
      "store.read() debe devolver un objeto plano."
    );
  }
  const status = requireOwn(value, "status", "store.read()");
  if (status === "not-found") {
    const result = strictRecord(value, "store.read() not-found", ["status", "versionToken"]);
    if (requireOwn(result, "versionToken", "store.read() not-found") !== null) {
      throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
        "Un estado not-found debe usar versionToken null."
      );
    }
    return Object.freeze({ status: "not-found", versionToken: null });
  }
  if (status === "found") {
    const result = strictRecord(value, "store.read() found", ["status", "versionToken", "state"]);
    const token = versionToken(
      requireOwn(result, "versionToken", "store.read() found"),
      "store.read().versionToken"
    );
    const state = requireOwn(result, "state", "store.read() found");
    return Object.freeze({ status: "found", versionToken: token, state });
  }
  throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
    "store.read() devolvió un status desconocido."
  );
}

function validateCompareAndSwapResult(
  value: unknown
): NarrativeActionRelationGraphHistoryStorageCompareAndSwapResult {
  if (!isPlainRecord(value)) {
    throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
      "store.compareAndSwap() debe devolver un objeto plano."
    );
  }
  const status = requireOwn(value, "status", "store.compareAndSwap()");
  if (status === "conflict") {
    const result = strictRecord(value, "store.compareAndSwap() conflict", ["status"]);
    void result;
    return Object.freeze({ status: "conflict" });
  }
  if (status === "committed") {
    const result = strictRecord(value, "store.compareAndSwap() committed", ["status", "versionToken"]);
    const token = versionToken(
      requireOwn(result, "versionToken", "store.compareAndSwap() committed"),
      "store.compareAndSwap().versionToken"
    );
    return Object.freeze({ status: "committed", versionToken: token });
  }
  throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
    "store.compareAndSwap() devolvió un status desconocido."
  );
}

function validateInput(
  input: LoadNarrativeActionRelationGraphHistoryFromStoreInput |
    AppendNarrativeActionRelationGraphHistoryToStoreInput
): { projectId: string; store: NarrativeActionRelationGraphHistoryStoragePort } {
  const record = strictRecord(input, "input", [
    "projectId", "store", "graph", "maxAttempts",
    "maxSnapshots", "maxTotalEdges", "maxTotalNodes", "maxTotalDocuments"
  ]);
  const projectId = requireOwn(record, "projectId", "input");
  const store = requireOwn(record, "store", "input");
  if (typeof projectId !== "string" || projectId.length === 0 ||
      projectId.length > 256 || projectId.trim() !== projectId) {
    throw new TypeError("projectId debe ser una cadena no vacía de hasta 256 unidades UTF-16.");
  }
  if (!store || typeof store !== "object" ||
      typeof (store as NarrativeActionRelationGraphHistoryStoragePort).read !== "function" ||
      typeof (store as NarrativeActionRelationGraphHistoryStoragePort).compareAndSwap !== "function") {
    throw new TypeError("store debe implementar read() y compareAndSwap().");
  }
  return {
    projectId,
    store: store as NarrativeActionRelationGraphHistoryStoragePort
  };
}

async function readValidated(
  projectId: string,
  store: NarrativeActionRelationGraphHistoryStoragePort
): Promise<LoadedNarrativeActionRelationGraphHistory> {
  const raw = await store.read(projectId);
  const result = validateReadResult(raw);
  if (result.status === "not-found") {
    return Object.freeze({
      found: false,
      projectId,
      versionToken: null,
      history: createEmptyNarrativeActionRelationGraphHistory({ projectId })
    });
  }
  const history = validateNarrativeActionRelationGraphHistoryState({
    history: result.state,
    projectId
  });
  return Object.freeze({
    found: true,
    projectId,
    versionToken: result.versionToken,
    history
  });
}

/**
 * Loads and validates a persisted project history after process restart.
 * A missing record is represented as an immutable empty state, not written.
 */
export async function loadNarrativeActionRelationGraphHistoryFromStore(
  input: LoadNarrativeActionRelationGraphHistoryFromStoreInput
): Promise<LoadedNarrativeActionRelationGraphHistory> {
  const { projectId, store } = validateInput(input);
  return readValidated(projectId, store);
}

function attemptsBudget(value: number | undefined): number {
  const resolved = value ?? DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_MAX_ATTEMPTS;
  if (!Number.isSafeInteger(resolved) || resolved < 1 ||
      resolved > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_MAX_ATTEMPTS) {
    throw new RangeError("maxAttempts debe estar entre 1 y " +
      MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_MAX_ATTEMPTS + ".");
  }
  return resolved;
}

function buildAppendInput(
  input: AppendNarrativeActionRelationGraphHistoryToStoreInput,
  history: NarrativeActionRelationGraphHistoryState
): AppendNarrativeActionRelationGraphHistoryInput {
  return {
    history,
    graph: input.graph,
    ...(input.maxSnapshots === undefined ? {} : { maxSnapshots: input.maxSnapshots }),
    ...(input.maxTotalEdges === undefined ? {} : { maxTotalEdges: input.maxTotalEdges }),
    ...(input.maxTotalNodes === undefined ? {} : { maxTotalNodes: input.maxTotalNodes }),
    ...(input.maxTotalDocuments === undefined ? {} : { maxTotalDocuments: input.maxTotalDocuments })
  };
}

/**
 * Appends one graph using optimistic concurrency against the host store.
 *
 * A CAS conflict is retried from a fresh read. This makes same-graph concurrent
 * writers idempotent and different-graph writers lossless, subject to the
 * host's atomic compare-and-swap and durability guarantees. Store errors are
 * propagated: after an ambiguous write error the caller must reload before
 * retrying, because the host may have committed before its acknowledgement
 * was lost.
 */
export async function appendNarrativeActionRelationGraphHistoryToStore(
  input: AppendNarrativeActionRelationGraphHistoryToStoreInput
): Promise<AppendNarrativeActionRelationGraphHistoryToStoreResult> {
  const { projectId, store } = validateInput(input);
  const maxAttempts = attemptsBudget(input.maxAttempts);

  // Reject invalid graph payloads and budgets before touching the host store.
  appendNarrativeActionRelationGraphHistory(
    buildAppendInput(input, createEmptyNarrativeActionRelationGraphHistory({ projectId }))
  );

  let attempts = 0;

  while (attempts < maxAttempts) {
    const loaded = await readValidated(projectId, store);
    const appended = appendNarrativeActionRelationGraphHistory(
      buildAppendInput(input, loaded.history)
    );
    if (!appended.appended) {
      return Object.freeze({
        status: "already-present",
        appended: false,
        history: appended.history,
        snapshotId: appended.snapshotId,
        duplicateOfSnapshotId: appended.duplicateOfSnapshotId!,
        attempts,
        versionToken: loaded.versionToken
      });
    }

    attempts += 1;
    const rawResult = await store.compareAndSwap({
      contractVersion: NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_CONTRACT_VERSION,
      projectId,
      expectedVersionToken: loaded.versionToken,
      nextState: appended.history
    });
    const result = validateCompareAndSwapResult(rawResult);
    if (result.status === "conflict") continue;
    if (result.versionToken === loaded.versionToken) {
      throw new NarrativeActionRelationGraphHistoryStorageProtocolError(
        "Un commit exitoso debe devolver un versionToken diferente del esperado."
      );
    }
    return Object.freeze({
      status: "committed",
      appended: true,
      history: appended.history,
      snapshotId: appended.snapshotId,
      duplicateOfSnapshotId: null,
      attempts,
      versionToken: result.versionToken
    });
  }

  throw new NarrativeActionRelationGraphHistoryStorageConflictError(attempts);
}
