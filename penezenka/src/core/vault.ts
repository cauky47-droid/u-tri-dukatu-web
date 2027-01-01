import { scryptAsync } from '@noble/hashes/scrypt.js';
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { base64 } from '@scure/base';
import { randomBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import type { SeedKind } from './keys';

/** Seed zašifrovaný klíčem odvozeným z PINu. Na Androidu ho navíc obaluje Keystore (viz platform.ts). */
export type Vault = { v: 1; N: number; salt: string; nonce: string; ct: string };
export type Secret = { mnemonic: string; kind: SeedKind };
export class WrongPin extends Error { constructor() { super('Nesprávný PIN'); } }

const N = 2 ** 15;
const AAD = utf8ToBytes('truhla/vault/1');
const kdf = (pin: string, salt: Uint8Array, n: number) => scryptAsync(utf8ToBytes(pin), salt, { N: n, r: 8, p: 1, dkLen: 32, asyncTick: 20 });

export async function seal(secret: Secret, pin: string): Promise<Vault> {
  const salt = randomBytes(16), nonce = randomBytes(24);
  const key = await kdf(pin, salt, N);
  const ct = xchacha20poly1305(key, nonce, AAD).encrypt(utf8ToBytes(JSON.stringify(secret)));
  key.fill(0);
  return { v: 1, N, salt: base64.encode(salt), nonce: base64.encode(nonce), ct: base64.encode(ct) };
}

export async function open(vault: Vault, pin: string): Promise<Secret> {
  const key = await kdf(pin, base64.decode(vault.salt), vault.N);
  let pt: Uint8Array;
  try { pt = xchacha20poly1305(key, base64.decode(vault.nonce), AAD).decrypt(base64.decode(vault.ct)); }
  catch { throw new WrongPin(); }
  finally { key.fill(0); }
  const s = JSON.parse(new TextDecoder().decode(pt)) as Secret;
  pt.fill(0);
  return s;
}

/** Čekání po chybných pokusech: 5 volných, pak 30 s, 1 min, 5 min, 15 min a dál hodina. */
export const lockDelay = (fails: number) => fails < 5 ? 0 : [30, 60, 300, 900][fails - 5] ?? 3600;

export function weakPin(pin: string): string | null {
  if (!/^\d{6}$/.test(pin)) return 'PIN musí mít 6 číslic.';
  const d = [...pin].map(Number), step = d[1] - d[0];
  if (Math.abs(step) <= 1 && d.every((x, i) => !i || x - d[i - 1] === step)) return 'Tenhle PIN jde snadno uhodnout. Zvolte jiný.';
  if (/^(\d\d)\1\1$|^(\d{3})\2$/.test(pin)) return 'Tenhle PIN jde snadno uhodnout. Zvolte jiný.';
  return null;
}
