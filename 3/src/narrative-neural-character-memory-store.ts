import type { DocumentSnapshot } from "./contracts.js";
import {
  advanceNarrativeNeuralCharacterMemory,
  createNarrativeNeuralCharacterMemorySnapshot,
  deserializeNarrativeNeuralCharacterMemorySnapshot,
  serializeNarrativeNeuralCharacterMemorySnapshot,
  type AdvanceNarrativeNeuralCharacterMemoryInput,
  type NarrativeNeuralCharacterMemoryModel,
  type NarrativeNeuralCharacterMemorySnapshot
} from "./narrative-neural-character-memory-bridge.js";

/**
 * Durable storage contract for the invoking application.
 * compareAndSwap must be atomic across all writers for a project.
 * Implementations may use a database row version, transactional document store,
 * or another durable backend; this module deliberately owns no storage vendor.
 */
export interface NarrativeNeuralCharacterMemoryStore {
  read(projectId: string): Promise<string | null>;
  compareAndSwap(
    projectId: string,
    expectedGeneration: number,
    serializedNextState: string
  ): Promise<boolean>;
}

export interface AdvancePersistedNarrativeNeuralCharacterMemoryInput
  extends Omit<AdvanceNarrativeNeuralCharacterMemoryInput, "previousState" | "expectedGeneration"> {}

export interface PersistedNarrativeNeuralCharacterMemoryResult {
  readonly state: NarrativeNeuralCharacterMemorySnapshot;
  readonly diagnostics: ReturnType<typeof advanceNarrativeNeuralCharacterMemory>["diagnostics"];
  readonly persisted: boolean;
}

/** Load and checksum-validate a project's durable character-memory snapshot. */
export async function loadNarrativeNeuralCharacterMemory(
  model: NarrativeNeuralCharacterMemoryModel,
  store: NarrativeNeuralCharacterMemoryStore,
  projectId: string
): Promise<NarrativeNeuralCharacterMemorySnapshot> {
  if (!store || typeof store.read !== "function" ||
      typeof store.compareAndSwap !== "function" ||
      typeof projectId !== "string" || !projectId.trim()) {
    throw new TypeError("Se requiere un almacén CAS y un projectId válido.");
  }
  const serialized = await store.read(projectId);
  if (serialized === null) return createNarrativeNeuralCharacterMemorySnapshot(projectId, model);
  const state = deserializeNarrativeNeuralCharacterMemorySnapshot(serialized, model);
  if (state.projectId !== projectId) {
    throw new TypeError("El snapshot persistido pertenece a otro proyecto.");
  }
  return state;
}

/**
 * Advances character memory and commits it with compare-and-swap.
 * Concurrent writers cannot silently overwrite a newer chapter generation.
 * The caller must retry from a fresh read after a conflict.
 */
export async function advanceAndPersistNarrativeNeuralCharacterMemory(
  model: NarrativeNeuralCharacterMemoryModel,
  store: NarrativeNeuralCharacterMemoryStore,
  input: AdvancePersistedNarrativeNeuralCharacterMemoryInput
): Promise<PersistedNarrativeNeuralCharacterMemoryResult> {
  const previousState = await loadNarrativeNeuralCharacterMemory(model, store, input.report.projectId);
  const expectedGeneration = previousState.generation;
  const advanced = advanceNarrativeNeuralCharacterMemory(model, {
    ...input, previousState, expectedGeneration
  });
  const changed = advanced.state.generation !== previousState.generation;
  if (!changed) {
    return Object.freeze({ ...advanced, persisted: false });
  }
  const serialized = serializeNarrativeNeuralCharacterMemorySnapshot(advanced.state);
  const committed = await store.compareAndSwap(
    input.report.projectId, expectedGeneration, serialized
  );
  if (!committed) {
    throw new Error("Conflicto CAS de memoria narrativa: otro proceso guardó una generación más reciente; vuelve a leer y reintenta.");
  }
  return Object.freeze({ ...advanced, persisted: true });
}
