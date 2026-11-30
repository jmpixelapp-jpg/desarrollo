import type { OperationRequest } from "./contracts.js";
import {
  resolveLiteraryDocumentSnapshots,
  type LiteraryDocumentSnapshotProvider
} from "./literary-document-resolver.js";
import {
  createLiteraryHandlerContext,
  type LiteraryNarrativeInput
} from "./literary-handler-context.js";
import type { DocumentSnapshot } from "./contracts.js";
import {
  dispatchLiteraryOperation,
  type CompleteLiteraryOperationHandlerRegistry,
  type LiteraryOperationExecutionContext,
  prepareLiteraryOperationRequest
} from "./literary-operation-dispatcher.js";

export type LiteraryExecutionStatus =
  | "completed"
  | "partial"
  | "cancelled"
  | "timed-out"
  | "failed"
  | "rejected";

export interface LiteraryPartialValue<T = unknown> {
  executionStatus: "partial";
  data: T;
  warnings: string[];
  omissions: string[];
}

export interface LiteraryExecutionResult<T = unknown> {
  requestId: string;
  projectId: string;
  operation: string;
  status: LiteraryExecutionStatus;
  data?: T;
  warnings: string[];
  omissions: string[];
  error?: { code: "CANCELLED" | "TIMEOUT" | "HANDLER_FAILED" | "QUEUE_FULL" | "REQUEST_REJECTED"; message: string };
  startedAt: number;
  finishedAt: number;
  durationMs: number;
}

export interface LiteraryExecutionContext {
  readonly requestId: string;
  readonly deadlineAt: number;
  readonly signal: LiteraryCancellationToken;
  remainingMs(): number;
  throwIfCancelled(): void;
}

export interface LiteraryExecutorOptions {
  maxConcurrent?: number;
  maxQueued?: number;
  now?: () => number;
  setTimer?: (callback: () => void, delayMs: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export type LiteraryNarrativeProvider = (
  request: OperationRequest,
  documents: readonly DocumentSnapshot[]
) => LiteraryNarrativeInput | undefined | Promise<LiteraryNarrativeInput | undefined>;

export interface LiteraryExecuteOptions {
  cancellationToken?: LiteraryCancellationToken;
  /** Si se proporciona, resuelve los documentIds antes de invocar el handler. */
  documentProvider?: LiteraryDocumentSnapshotProvider;
  /** Puente opcional hacia Carpeta 2; solo se consulta para esta solicitud explícita. */
  narrativeProvider?: LiteraryNarrativeProvider;
}

export class LiteraryCancellationToken {
  #cancelled = false;
  #reason = "La operación fue cancelada.";
  #listeners = new Set<() => void>();

  get cancelled(): boolean { return this.#cancelled; }
  get reason(): string { return this.#reason; }

  cancel(reason = "La operación fue cancelada."): void {
    if (this.#cancelled) return;
    this.#cancelled = true;
    this.#reason = reason;
    for (const listener of this.#listeners) listener();
    this.#listeners.clear();
  }

  throwIfCancelled(): void {
    if (this.#cancelled) throw new Error(this.#reason);
  }

  onCancel(listener: () => void): () => void {
    if (this.#cancelled) {
      listener();
      return () => undefined;
    }
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
}

export function createLiteraryCancellationToken(): LiteraryCancellationToken {
  return new LiteraryCancellationToken();
}

interface QueueItem {
  request: OperationRequest;
  registry: CompleteLiteraryOperationHandlerRegistry;
  token: LiteraryCancellationToken;
  options: LiteraryExecuteOptions;
  resolve: (result: LiteraryExecutionResult) => void;
  enqueuedAt: number;
  removeExternalListener?: () => void;
  started: boolean;
}

const runtimeTimers = globalThis as unknown as {
  setTimeout: (callback: () => void, delayMs: number) => unknown;
  clearTimeout: (handle: unknown) => void;
};

function isPartialValue(value: unknown): value is LiteraryPartialValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return record.executionStatus === "partial" &&
    Array.isArray(record.warnings) && record.warnings.every(item => typeof item === "string") &&
    Array.isArray(record.omissions) && record.omissions.every(item => typeof item === "string") &&
    Object.prototype.hasOwnProperty.call(record, "data");
}

/**
 * Explicit, bounded executor. It never schedules work until execute() is called.
 * Handlers receive a cooperative cancellation token and a deadline context.
 */
export class LiteraryOperationExecutor {
  readonly maxConcurrent: number;
  readonly maxQueued: number;
  readonly #now: () => number;
  readonly #setTimer: (callback: () => void, delayMs: number) => unknown;
  readonly #clearTimer: (handle: unknown) => void;
  readonly #queue: QueueItem[] = [];
  #active = 0;

  constructor(options: LiteraryExecutorOptions = {}) {
    this.maxConcurrent = options.maxConcurrent ?? 2;
    this.maxQueued = options.maxQueued ?? 32;
    if (!Number.isSafeInteger(this.maxConcurrent) || this.maxConcurrent < 1 || this.maxConcurrent > 32) {
      throw new RangeError("maxConcurrent debe ser un entero entre 1 y 32.");
    }
    if (!Number.isSafeInteger(this.maxQueued) || this.maxQueued < 0 || this.maxQueued > 1_000) {
      throw new RangeError("maxQueued debe ser un entero entre 0 y 1.000.");
    }
    this.#now = options.now ?? Date.now;
    this.#setTimer = options.setTimer ?? runtimeTimers.setTimeout;
    this.#clearTimer = options.clearTimer ?? runtimeTimers.clearTimeout;
  }

  get activeCount(): number { return this.#active; }
  get queuedCount(): number { return this.#queue.length; }

  execute(
    request: OperationRequest,
    registry: CompleteLiteraryOperationHandlerRegistry,
    options: LiteraryExecuteOptions = {}
  ): Promise<LiteraryExecutionResult> {
    const token = options.cancellationToken ?? createLiteraryCancellationToken();
    const enqueuedAt = this.#now();
    let preparedRequest: OperationRequest;
    try {
      preparedRequest = prepareLiteraryOperationRequest(request);
    } catch (error) {
      const finishedAt = this.#now();
      return Promise.resolve({
        requestId: typeof request?.requestId === "string" ? request.requestId : "",
        projectId: typeof request?.projectId === "string" ? request.projectId : "",
        operation: typeof request?.operation === "string" ? request.operation : "",
        status: "rejected",
        warnings: [],
        omissions: ["La solicitud fue rechazada durante la validación; el handler no fue ejecutado."],
        error: { code: "REQUEST_REJECTED", message: error instanceof Error ? error.message : "Solicitud inválida." },
        startedAt: enqueuedAt,
        finishedAt,
        durationMs: Math.max(0, finishedAt - enqueuedAt)
      });
    }
    return new Promise(resolve => {
      const item: QueueItem = { request: preparedRequest, registry, token, options, resolve, enqueuedAt, started: false };
      item.removeExternalListener = token.onCancel(() => {
        if (item.started) return;
        const index = this.#queue.indexOf(item);
        if (index >= 0) {
          this.#queue.splice(index, 1);
          const finishedAt = this.#now();
          resolve({
            requestId: request.requestId,
            projectId: request.projectId,
            operation: request.operation,
            status: "cancelled",
            warnings: [],
            omissions: ["La solicitud se canceló antes de iniciar; el handler no fue ejecutado."],
            error: { code: "CANCELLED", message: token.reason },
            startedAt: enqueuedAt,
            finishedAt,
            durationMs: Math.max(0, finishedAt - enqueuedAt)
          });
          this.#pump();
        }
      });

      if (token.cancelled) {
        const finishedAt = this.#now();
        resolve({
          requestId: request.requestId,
          projectId: request.projectId,
          operation: request.operation,
          status: "cancelled",
          warnings: [],
          omissions: ["La solicitud se canceló antes de iniciar; el handler no fue ejecutado."],
          error: { code: "CANCELLED", message: token.reason },
          startedAt: enqueuedAt,
          finishedAt,
          durationMs: Math.max(0, finishedAt - enqueuedAt)
        });
        return;
      }
      if (this.#active < this.maxConcurrent) {
        item.started = true;
        this.#active += 1;
        void this.#run(item);
        return;
      }
      if (this.#queue.length >= this.maxQueued) {
        item.removeExternalListener?.();
        const finishedAt = this.#now();
        resolve({
          requestId: request.requestId,
          projectId: request.projectId,
          operation: request.operation,
          status: "rejected",
          warnings: [],
          omissions: ["La cola alcanzó su capacidad máxima; no se ejecutó el handler."],
          error: { code: "QUEUE_FULL", message: "La cola del ejecutor está llena." },
          startedAt: enqueuedAt,
          finishedAt,
          durationMs: Math.max(0, finishedAt - enqueuedAt)
        });
        return;
      }
      this.#queue.push(item);
    });
  }

  #pump(): void {
    while (this.#active < this.maxConcurrent && this.#queue.length > 0) {
      const item = this.#queue.shift();
      if (!item) return;
      if (item.token.cancelled) {
        item.removeExternalListener?.();
        const finishedAt = this.#now();
        item.resolve({
          requestId: item.request.requestId,
          projectId: item.request.projectId,
          operation: item.request.operation,
          status: "cancelled",
          warnings: [],
          omissions: ["La solicitud se canceló antes de iniciar; el handler no fue ejecutado."],
          error: { code: "CANCELLED", message: item.token.reason },
          startedAt: item.enqueuedAt,
          finishedAt,
          durationMs: Math.max(0, finishedAt - item.enqueuedAt)
        });
        continue;
      }
      item.started = true;
      this.#active += 1;
      void this.#run(item);
    }
  }

  async #run(item: QueueItem): Promise<void> {
    const startedAt = this.#now();
    const maxDurationMs = item.request.budgets?.maxDurationMs ?? 300_000;
    const deadlineAt = startedAt + maxDurationMs;
    let timedOut = false;
    let timer: unknown;
    let handlerPromise: Promise<unknown> | undefined;
    let deferRelease = false;
    const context: LiteraryOperationExecutionContext = Object.freeze({
      requestId: item.request.requestId,
      deadlineAt,
      signal: item.token,
      remainingMs: () => Math.max(0, deadlineAt - this.#now()),
      throwIfCancelled: () => {
        item.token.throwIfCancelled();
        if (this.#now() >= deadlineAt) throw new Error("Se agotó el tiempo de ejecución.");
      }
    });

    const timeout = new Promise<never>((_, reject) => {
      timer = this.#setTimer(() => {
        timedOut = true;
        item.token.cancel("Se agotó el tiempo máximo de ejecución.");
        reject(new Error("Se agotó el tiempo máximo de ejecución."));
      }, maxDurationMs);
    });

    let removeCancelListener: () => void = () => undefined;
    const cancellation = new Promise<never>((_, reject) => {
      removeCancelListener = item.token.onCancel(() => reject(new Error(item.token.reason)));
    });

    try {
      const operation = item.request.operation;
      const handler = item.registry[operation as keyof typeof item.registry];
      if (typeof handler !== "function") throw new Error("No existe un handler para la operación solicitada.");
      handlerPromise = Promise.resolve().then(async () => {
        if (!item.options.documentProvider) {
          // Compatibilidad para consumidores existentes que todavía no conectan
          // el proveedor documental del anfitrión.
          return dispatchLiteraryOperation(item.request, {
            [operation]: (request: OperationRequest) => handler(request, context)
          });
        }
        const documents = await resolveLiteraryDocumentSnapshots(
          item.request,
          item.options.documentProvider
        );
        item.token.throwIfCancelled();
        const narrative = item.options.narrativeProvider
          ? await item.options.narrativeProvider(item.request, documents)
          : undefined;
        item.token.throwIfCancelled();
        const handlerContext = createLiteraryHandlerContext(
          context,
          item.request.projectId,
          documents,
          narrative
        );
        return dispatchLiteraryOperation(item.request, {
          [operation]: (request: OperationRequest) => handler(request, handlerContext)
        });
      });
      const value = await Promise.race([
        handlerPromise,
        timeout,
        cancellation
      ]);
      const finishedAt = this.#now();
      if (item.token.cancelled) {
        item.resolve({
          requestId: item.request.requestId,
          projectId: item.request.projectId,
          operation,
          status: timedOut ? "timed-out" : "cancelled",
          warnings: [],
          omissions: ["La ejecución se detuvo sin un resultado completo."],
          error: {
            code: timedOut ? "TIMEOUT" : "CANCELLED",
            message: item.token.reason
          },
          startedAt,
          finishedAt,
          durationMs: Math.max(0, finishedAt - startedAt)
        });
      } else if (isPartialValue(value)) {
        item.resolve({
          requestId: item.request.requestId,
          projectId: item.request.projectId,
          operation,
          status: "partial",
          data: value.data,
          warnings: [...value.warnings],
          omissions: [...value.omissions],
          startedAt,
          finishedAt,
          durationMs: Math.max(0, finishedAt - startedAt)
        });
      } else {
        item.resolve({
          requestId: item.request.requestId,
          projectId: item.request.projectId,
          operation,
          status: "completed",
          data: value,
          warnings: [],
          omissions: [],
          startedAt,
          finishedAt,
          durationMs: Math.max(0, finishedAt - startedAt)
        });
      }
    } catch (error) {
      if (handlerPromise && (timedOut || item.token.cancelled)) {
        deferRelease = true;
        void handlerPromise.then(
          () => this.#releaseSlot(),
          () => this.#releaseSlot()
        );
      }
      const finishedAt = this.#now();
      const message = error instanceof Error ? error.message : "Error no reconocido del handler.";
      item.resolve({
        requestId: item.request.requestId,
        projectId: item.request.projectId,
        operation: item.request.operation,
        status: timedOut ? "timed-out" : item.token.cancelled ? "cancelled" : "failed",
        warnings: [],
        omissions: ["No se dispone de un resultado completo verificable."],
        error: {
          code: timedOut ? "TIMEOUT" : item.token.cancelled ? "CANCELLED" : "HANDLER_FAILED",
          message
        },
        startedAt,
        finishedAt,
        durationMs: Math.max(0, finishedAt - startedAt)
      });
    } finally {
      if (timer !== undefined) this.#clearTimer(timer);
      removeCancelListener();
      item.removeExternalListener?.();
      if (!deferRelease) this.#releaseSlot();
    }
  }

  #releaseSlot(): void {
    this.#active -= 1;
    this.#pump();
  }
}

export function createLiteraryOperationExecutor(options: LiteraryExecutorOptions = {}): LiteraryOperationExecutor {
  return new LiteraryOperationExecutor(options);
}
