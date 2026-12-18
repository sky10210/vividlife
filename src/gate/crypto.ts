export const GATE_KDF_ITERATIONS = 100_000;
export const VERIFIER_TEXT = "vividlife-open";

export type SealedBox = {
  v: 1;
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  iv: string;
  data: string;
};

export function normalizeGatePassword(value: string): string {
  return value.normalize("NFKC").trim().toLocaleLowerCase("en-US");
}

function copyBytes(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 8192) {
    const slice = bytes.subarray(index, index + 8192);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function deriveKey(password: string, salt: Uint8Array, iterations: number, usages: KeyUsage[]): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(normalizeGatePassword(password)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: copyBytes(salt), iterations, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    usages,
  );
}

export async function encryptBytes(password: string, plain: Uint8Array, iterations = GATE_KDF_ITERATIONS): Promise<SealedBox> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, iterations, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: copyBytes(iv) }, key, copyBytes(plain)));
  return {
    v: 1,
    kdf: "PBKDF2-SHA256",
    iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(cipher),
  };
}

export async function decryptBytes(password: string, box: SealedBox): Promise<Uint8Array> {
  if (box.v !== 1 || box.kdf !== "PBKDF2-SHA256") throw new Error("Unrecognized sealed box");
  const salt = base64ToBytes(box.salt);
  const iv = base64ToBytes(box.iv);
  const key = await deriveKey(password, salt, box.iterations, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: copyBytes(iv) }, key, copyBytes(base64ToBytes(box.data)));
  return new Uint8Array(plain);
}

export async function acceptsPassword(password: string, box: SealedBox): Promise<boolean> {
  try {
    const plain = await decryptBytes(password, box);
    return new TextDecoder().decode(plain) === VERIFIER_TEXT;
  } catch {
    return false;
  }
}
