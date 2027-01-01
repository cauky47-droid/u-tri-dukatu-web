export type Unit = 'BTC' | 'sat';
const COIN = 100_000_000n;
export const MAX_SATS = 21_000_000n * COIN;

/** „0,001“, „0.001“ nebo celé satoshi. Nečitelný vstup vrací null, nikdy neodhaduje. */
export function parseAmount(input: string, unit: Unit): bigint | null {
  const s = input.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  let v: bigint;
  if (unit === 'sat') {
    if (!/^\d{1,16}$/.test(s)) return null;
    v = BigInt(s);
  } else {
    const m = /^(\d{1,8})(?:\.(\d{0,8}))?$/.exec(s);
    if (!m) return null;
    v = BigInt(m[1]) * COIN + BigInt((m[2] ?? '').padEnd(8, '0'));
  }
  return v <= MAX_SATS ? v : null;
}

const group = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

/** BTC s dělením po satoshi: 0,00 123 456 */
export function formatAmount(sats: bigint, unit: Unit): string {
  const neg = sats < 0n, a = neg ? -sats : sats, sign = neg ? '−' : '';
  if (unit === 'sat') return sign + group(a.toString());
  const f = (a % COIN).toString().padStart(8, '0');
  return `${sign}${group((a / COIN).toString())},${f.slice(0, 2)}\u00a0${f.slice(2, 5)}\u00a0${f.slice(5)}`;
}

/** Pro vstupní pole a BIP21: bez skupin a koncových nul. */
export function plainAmount(sats: bigint, unit: Unit, sep = ','): string {
  if (unit === 'sat') return sats.toString();
  const f = (sats % COIN).toString().padStart(8, '0').replace(/0+$/, '');
  return (sats / COIN).toString() + (f ? sep + f : '');
}
