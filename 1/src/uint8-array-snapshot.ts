/**
 * Captures a stable, first-party Uint8Array snapshot from an untrusted caller.
 *
 * The source view is inspected only through captured TypedArray intrinsics:
 * caller-owned byteLength/buffer/byteOffset properties and slice/subarray
 * methods are never invoked. Shared and resizable buffers are rejected because
 * their contents cannot be guaranteed stable while the snapshot is copied.
 */
export type Uint8ArraySnapshotFailureCode =
  | "invalid-byte-buffer"
  | "shared-byte-buffer-not-supported"
  | "resizable-byte-buffer-not-supported"
  | "source-byte-budget-exceeded";

export type Uint8ArraySnapshotResult =
  | {
      readonly status: "complete";
      readonly byteLength: number;
      readonly bytes: Uint8Array;
    }
  | {
      readonly status: "rejected";
      readonly error: {
        readonly code: Uint8ArraySnapshotFailureCode;
        readonly message: string;
      };
    };

const TYPED_ARRAY_PROTOTYPE = Object.getPrototypeOf(Uint8Array.prototype);
const GET_TYPED_ARRAY_TAG = Object.getOwnPropertyDescriptor(
  TYPED_ARRAY_PROTOTYPE,
  Symbol.toStringTag
)?.get;
const GET_TYPED_ARRAY_BUFFER = Object.getOwnPropertyDescriptor(
  TYPED_ARRAY_PROTOTYPE,
  "buffer"
)?.get;
const GET_TYPED_ARRAY_BYTE_OFFSET = Object.getOwnPropertyDescriptor(
  TYPED_ARRAY_PROTOTYPE,
  "byteOffset"
)?.get;
const GET_TYPED_ARRAY_BYTE_LENGTH = Object.getOwnPropertyDescriptor(
  TYPED_ARRAY_PROTOTYPE,
  "byteLength"
)?.get;
const SET_TYPED_ARRAY = Uint8Array.prototype.set;
const GET_SHARED_ARRAY_BUFFER_BYTE_LENGTH = typeof SharedArrayBuffer === "undefined"
  ? undefined
  : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")?.get;
const GET_ARRAY_BUFFER_RESIZABLE = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "resizable"
)?.get;

function rejected(
  code: Uint8ArraySnapshotFailureCode,
  message: string
): Uint8ArraySnapshotResult {
  return Object.freeze({
    status: "rejected",
    error: Object.freeze({ code, message })
  });
}

/**
 * Reads the actual Uint8Array view, rejects unstable backing buffers, checks
 * the byte budget before allocation, and copies precisely its byteOffset range.
 * Cross-realm Uint8Array and Buffer views are accepted by their intrinsic brand.
 */
export function snapshotUint8Array(
  value: unknown,
  maxByteLength = Number.MAX_SAFE_INTEGER
): Uint8ArraySnapshotResult {
  if (!Number.isSafeInteger(maxByteLength) || maxByteLength < 0) {
    return rejected("invalid-byte-buffer", "El presupuesto de bytes para la captura no es válido.");
  }
  if (GET_TYPED_ARRAY_TAG === undefined || GET_TYPED_ARRAY_BUFFER === undefined ||
      GET_TYPED_ARRAY_BYTE_OFFSET === undefined || GET_TYPED_ARRAY_BYTE_LENGTH === undefined) {
    return rejected("invalid-byte-buffer", "No están disponibles los lectores intrínsecos de Uint8Array.");
  }

  let tag: unknown;
  let buffer: ArrayBufferLike;
  let byteOffset: number;
  let byteLength: number;
  try {
    tag = Reflect.apply(GET_TYPED_ARRAY_TAG, value, []);
    if (tag !== "Uint8Array") {
      return rejected("invalid-byte-buffer", "El contenido debe entregarse como Uint8Array.");
    }
    buffer = Reflect.apply(GET_TYPED_ARRAY_BUFFER, value, []) as ArrayBufferLike;
    byteOffset = Reflect.apply(GET_TYPED_ARRAY_BYTE_OFFSET, value, []) as number;
    byteLength = Reflect.apply(GET_TYPED_ARRAY_BYTE_LENGTH, value, []) as number;
  } catch {
    return rejected("invalid-byte-buffer", "La vista Uint8Array no tiene un búfer accesible.");
  }

  if (GET_SHARED_ARRAY_BUFFER_BYTE_LENGTH !== undefined) {
    try {
      Reflect.apply(GET_SHARED_ARRAY_BUFFER_BYTE_LENGTH, buffer, []);
      return rejected(
        "shared-byte-buffer-not-supported",
        "SharedArrayBuffer no permite garantizar una captura coherente de los bytes."
      );
    } catch {
      // The intrinsic getter throws for ordinary ArrayBuffer instances.
    }
  }

  if (GET_ARRAY_BUFFER_RESIZABLE !== undefined) {
    try {
      if (Reflect.apply(GET_ARRAY_BUFFER_RESIZABLE, buffer, []) === true) {
        return rejected(
          "resizable-byte-buffer-not-supported",
          "Los ArrayBuffer redimensionables no ofrecen una vista estable durante la captura."
        );
      }
    } catch {
      return rejected("invalid-byte-buffer", "El búfer de la vista no es un ArrayBuffer ordinario.");
    }
  }

  if (byteLength > maxByteLength) {
    return rejected(
      "source-byte-budget-exceeded",
      "El archivo supera el presupuesto de bytes antes de reservar la copia segura."
    );
  }

  try {
    // Constructing a fixed-length view also rejects detached or out-of-range buffers.
    const source = new Uint8Array(buffer, byteOffset, byteLength);
    const snapshot = new Uint8Array(byteLength);
    Reflect.apply(SET_TYPED_ARRAY, snapshot, [source]);
    return Object.freeze({ status: "complete", byteLength, bytes: snapshot });
  } catch {
    return rejected("invalid-byte-buffer", "No se pudo capturar una copia estable del búfer Uint8Array.");
  }
}
