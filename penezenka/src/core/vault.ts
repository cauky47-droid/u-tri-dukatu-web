import { scryptAsync } from '@noble/hashes/scrypt.js';
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { base64 } from '@scure/base';
import { randomBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import type { SeedKind } from './keys';

/** Seed zašifrovaný klíčem odvozeným z hesla/PINu (XChaCha20-Poly1305 + scrypt). */
export type Vault = { v: 1; N: number; salt: string; nonce: string; ct: string };
export type Secret = { mnemonic: string; kind: SeedKind };
export class WrongSecret extends Error { constructor(msg = 'Nesprávné heslo') { super(msg); } }
export const WrongPin = WrongSecret;

/** Na telefonu: krátký PIN stačí, protože přístup navíc hlídá Android Keystore a zpomalování pokusů.
 *  Na serveru (cloudová záloha) žádné zpomalení není, proto silnější scrypt a vynucené dlouhé heslo. */
export const DEVICE = { N: 2 ** 15, aad: 'truhla/vault/1' };
export const BACKUP = { N: 2 ** 17, aad: 'truhla/backup/1' };
type Params = typeof DEVICE;

const kdf = (pass: string, salt: Uint8Array, n: number) =>
  scryptAsync(utf8ToBytes(pass.normalize('NFKC')), salt, { N: n, r: 8, p: 1, dkLen: 32, asyncTick: 20 });

export async function seal(secret: Secret, pass: string, p: Params = DEVICE): Promise<Vault> {
  const salt = randomBytes(16), nonce = randomBytes(24);
  const key = await kdf(pass, salt, p.N);
  const ct = xchacha20poly1305(key, nonce, utf8ToBytes(p.aad)).encrypt(utf8ToBytes(JSON.stringify(secret)));
  key.fill(0);
  return { v: 1, N: p.N, salt: base64.encode(salt), nonce: base64.encode(nonce), ct: base64.encode(ct) };
}

export async function open(vault: Vault, pass: string, p: Params = DEVICE): Promise<Secret> {
  if (vault.v !== 1 || !Number.isInteger(vault.N) || vault.N < 2 ** 14 || vault.N > 2 ** 21) throw new WrongSecret('Neznámý formát zálohy.');
  const key = await kdf(pass, base64.decode(vault.salt), vault.N);
  let pt: Uint8Array;
  try { pt = xchacha20poly1305(key, base64.decode(vault.nonce), utf8ToBytes(p.aad)).decrypt(base64.decode(vault.ct)); }
  catch { throw new WrongSecret(); }
  finally { key.fill(0); }
  const s = JSON.parse(new TextDecoder().decode(pt)) as Secret;
  pt.fill(0);
  return s;
}

/** Čekání po chybných pokusech o PIN: 5 volných, pak 30 s, 1 min, 5 min, 15 min a dál hodina. */
export const lockDelay = (fails: number) => fails < 5 ? 0 : [30, 60, 300, 900][fails - 5] ?? 3600;

export function weakPin(pin: string): string | null {
  if (!/^\d{6}$/.test(pin)) return 'PIN musí mít 6 číslic.';
  const d = [...pin].map(Number), step = d[1] - d[0];
  if (Math.abs(step) <= 1 && d.every((x, i) => !i || x - d[i - 1] === step)) return 'Tenhle PIN jde snadno uhodnout. Zvolte jiný.';
  if (/^(\d\d)\1\1$|^(\d{3})\2$/.test(pin)) return 'Tenhle PIN jde snadno uhodnout. Zvolte jiný.';
  return null;
}

/** Heslo k cloudové záloze. Leží na serveru bez ochrany, takže musí vydržet offline útok. */
export function weakBackupPassword(p: string): string | null {
  if (p.normalize('NFKC').length < 10) return 'Heslo k záloze musí mít aspoň 10 znaků. Ideálně 4–5 náhodných slov.';
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].filter(r => r.test(p)).length;
  const words = p.trim().split(/\s+/).length;
  if (kinds < 2 && words < 4) return 'Heslo je slabé. Přidejte slova, čísla nebo velká písmena – nejlépe 4–5 náhodných slov.';
  if (/^(.)\1+$/.test(p)) return 'Heslo je slabé. Zvolte jiné.';
  return null;
}
