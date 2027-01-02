import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { HDKey } from '@scure/bip32';
import { p2wpkh } from '@scure/btc-signer';
import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type { Net } from './network';

export { wordlist };
export type Chain = 0 | 1; // 0 = příjem, 1 = drobné zpět
export type SeedKind = 'bip39' | 'electrum';

export const normalizeWords = (s: string) => s.normalize('NFKD').toLowerCase().trim().split(/\s+/).join(' ');
export const newMnemonic = () => generateMnemonic(wordlist, 128);

/** Electrum má vlastní formát seedu: typ je zakódovaný v prefixu HMAC („100“ = segwit). */
const electrumPrefix = (m: string) => bytesToHex(hmac(sha512, utf8ToBytes('Seed version'), utf8ToBytes(m)));

export type SeedCheck = { ok: true; kind: SeedKind } | { ok: false; error: string };

export function checkMnemonic(input: string): SeedCheck {
  const m = normalizeWords(input);
  const words = m ? m.split(' ') : [];
  if (!words.length) return { ok: false, error: 'Zadejte slova zálohy.' };
  if (validateMnemonic(m, wordlist)) return { ok: true, kind: 'bip39' };
  const h = electrumPrefix(m);
  if (words.length >= 12 && h.startsWith('100')) return { ok: true, kind: 'electrum' };
  const bad = words.find(w => !wordlist.includes(w));
  if (bad) return { ok: false, error: `Slovo „${bad}“ není v seznamu. Zkontrolujte překlep.` };
  if (words.length >= 12 && (h.startsWith('01') || h.startsWith('101') || h.startsWith('102')))
    return { ok: false, error: 'Tohle je starší typ zálohy z Electrum nebo záloha s 2FA. Tu zatím neumíme obnovit.' };
  if (![12, 15, 18, 21, 24].includes(words.length))
    return { ok: false, error: `Záloha mívá 12 nebo 24 slov, zadáno je ${words.length}.` };
  return { ok: false, error: 'Slova k sobě nesedí. Zkontrolujte jejich pořadí a překlepy.' };
}

/** Privátní účet. Volat jen těsně před podpisem a výsledek hned zahodit přes wipePrivateData(). */
export function accountFromMnemonic(mnemonic: string, kind: SeedKind, net: Net): HDKey {
  const m = normalizeWords(mnemonic);
  const seed = kind === 'electrum'
    ? pbkdf2(sha512, utf8ToBytes(m), utf8ToBytes('electrum'), { c: 2048, dkLen: 64 })
    : mnemonicToSeedSync(m);
  const root = HDKey.fromMasterSeed(seed, net.versions);
  const acc = root.derive(kind === 'electrum' ? "m/0'" : `m/84'/${net.coin}'/0'`);
  seed.fill(0); root.wipePrivateData();
  return acc;
}

export const accountXpub = (acc: HDKey) => acc.publicExtendedKey;

/** Odvozuje adresy jen z veřejného klíče účtu. */
export class AddressBook {
  private chains: [HDKey, HDKey];
  private cache = new Map<string, { address: string; script: Uint8Array; pubkey: Uint8Array }>();
  constructor(xpub: string, private net: Net) {
    const a = HDKey.fromExtendedKey(xpub, net.versions);
    this.chains = [a.deriveChild(0), a.deriveChild(1)];
  }
  at(chain: Chain, index: number) {
    const k = `${chain}/${index}`;
    let v = this.cache.get(k);
    if (!v) {
      const pubkey = this.chains[chain].deriveChild(index).publicKey!;
      const p = p2wpkh(pubkey, this.net.btc);
      v = { address: p.address!, script: p.script, pubkey };
      this.cache.set(k, v);
    }
    return v;
  }
}
