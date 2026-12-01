declare module "node:crypto" {
  export interface KeyObject {
    readonly asymmetricKeyType?: string;
  }

  export function createPrivateKey(key: string): KeyObject;
  export function createPublicKey(key: string): KeyObject;
  export function sign(algorithm: null, data: Uint8Array, key: KeyObject): Uint8Array;
  export function verify(algorithm: null, data: Uint8Array, key: KeyObject, signature: Uint8Array): boolean;
}
