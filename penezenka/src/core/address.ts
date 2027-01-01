import { Address, OutScript } from '@scure/btc-signer';
import { NETWORKS, type Net } from './network';
import { parseAmount, plainAmount } from './amount';

const valid = (a: string, net: Net) => { try { Address(net.btc).decode(a); return true; } catch { return false; } };
const isBech = (a: string) => /^(bc1|tb1)/i.test(a);

export type Parsed = { ok: true; address: string; amount?: bigint; label?: string } | { ok: false; error: string };

/** Adresa nebo odkaz bitcoin: (BIP21), ručně i z QR kódu. */
export function parseTarget(input: string, net: Net): Parsed {
  let s = input.trim();
  if (!s) return { ok: false, error: 'Zadejte adresu příjemce.' };
  let amount: bigint | undefined, label: string | undefined;
  if (/^bitcoin:/i.test(s)) {
    const [path, query = ''] = s.slice(8).split('?');
    s = path;
    const q = new URLSearchParams(query);
    for (const k of q.keys()) if (k.toLowerCase().startsWith('req-')) return { ok: false, error: 'Platební odkaz vyžaduje funkci, kterou peněženka neumí.' };
    const a = q.get('amount') ?? q.get('AMOUNT');
    if (a !== null) {
      const v = a.includes(',') ? null : parseAmount(a, 'BTC');
      if (v === null) return { ok: false, error: 'Platební odkaz obsahuje neplatnou částku.' };
      if (v > 0n) amount = v;
    }
    label = q.get('label')?.slice(0, 80) || undefined;
  }
  if (isBech(s)) s = s === s.toUpperCase() ? s.toLowerCase() : s;
  if (valid(s, net)) return { ok: true, address: s, amount, label };
  if (/^ln(bc|tb|url)/i.test(s)) return { ok: false, error: 'Tohle je platba přes Lightning. Peněženka umí jen běžné bitcoinové adresy.' };
  const other = net.test ? NETWORKS.mainnet : NETWORKS.signet;
  if (valid(s, other)) return { ok: false, error: net.test
    ? 'Tahle adresa patří do ostré sítě. Peněženka běží na testovací.'
    : 'Tahle adresa patří do testovací sítě. Peníze by na ni nedorazily.' };
  return { ok: false, error: 'Adresa není platná. Zkontrolujte, jestli je celá.' };
}

export const scriptFor = (address: string, net: Net) => OutScript.encode(Address(net.btc).decode(address));
export const paymentUri = (address: string, amount?: bigint) => amount ? `bitcoin:${address}?amount=${plainAmount(amount, 'BTC', '.')}` : `bitcoin:${address}`;
export const chunk4 = (s: string) => s.match(/.{1,4}/g) ?? [];
