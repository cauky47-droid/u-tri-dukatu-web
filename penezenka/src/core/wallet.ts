import type { AddressBook, Chain } from './keys';
import type { ApiTx, Esplora } from './esplora';

export const GAP = 20;
const PARALLEL = 4;

export type Utxo = { txid: string; vout: number; value: number; confirmed: boolean; chain: Chain; index: number };
export type HistoryTx = {
  txid: string; net: number; fee: number; vsize: number; height: number | null; time: number | null;
  outgoing: boolean; replaceable: boolean; to: string[]; raw: Pick<ApiTx, 'vin' | 'vout'>;
};
type AddrState = { chain: Chain; index: number; count: string; utxos: Omit<Utxo, 'chain' | 'index'>[]; txids: string[] };
export type Snapshot = {
  addrs: Record<string, AddrState>; txs: Record<string, ApiTx>; tip: number; syncedAt: number;
  nextReceive: number; nextChange: number;
};
export const emptySnapshot = (): Snapshot => ({ addrs: {}, txs: {}, tip: 0, syncedAt: 0, nextReceive: 0, nextChange: 0 });

async function pool<T, R>(items: T[], fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []; let i = 0;
  await Promise.all(Array.from({ length: Math.min(PARALLEL, items.length) }, async () => { while (i < items.length) { const n = i++; out[n] = await fn(items[n]); } }));
  return out;
}

/**
 * Projde obě větve adres až po 20 nepoužitých za sebou.
 * `quick` zkontroluje jen adresy, kde se dá čekat pohyb; zbytek převezme z minula.
 */
export async function sync(api: Esplora, book: AddressBook, prev: Snapshot, quick = false): Promise<Snapshot> {
  const tip = await api.tip();
  const addrs: Snapshot['addrs'] = {}, txs: Snapshot['txs'] = {};

  const load = async (chain: Chain, index: number): Promise<AddrState> => {
    const { address } = book.at(chain, index), old = prev.addrs[address];
    const c = await api.txCount(address), count = `${c.chain}+${c.mempool}`;
    // Nepotvrzené se načítají vždy: náhrada RBF nemění počet transakcí.
    if (old && old.count === count && !c.mempool) return old;
    if (!c.chain && !c.mempool) return { chain, index, count, utxos: [], txids: [] };
    const [list, utxos] = await Promise.all([api.txs(address), api.utxos(address)]);
    for (const t of list) txs[t.txid] = t;
    return { chain, index, count, txids: list.map(t => t.txid), utxos: utxos.map(u => ({ txid: u.txid, vout: u.vout, value: u.value, confirmed: u.status.confirmed })) };
  };

  const scan = async (chain: Chain) => {
    let lastUsed = -1;
    const known = Object.values(prev.addrs).filter(a => a.chain === chain);
    const next = chain ? prev.nextChange : prev.nextReceive;
    for (let from = 0; from <= lastUsed + GAP; ) {
      const to = Math.min(from + 10, lastUsed + GAP + 1);
      const batch = Array.from({ length: to - from }, (_, k) => from + k);
      const states = await pool(batch, async i => {
        const old = known.find(a => a.index === i);
        const hot = i >= next - 3 && i < next + 3 || !!old && (old.utxos.length > 0 || /\+[1-9]/.test(old.count));
        return quick && old && !hot ? old : load(chain, i);
      });
      for (const s of states) { addrs[book.at(chain, s.index).address] = s; if (s.txids.length) lastUsed = Math.max(lastUsed, s.index); }
      from = to;
    }
    return lastUsed + 1;
  };

  const nextReceive = await scan(0), nextChange = await scan(1);
  for (const a of Object.values(addrs)) for (const id of a.txids) txs[id] ??= prev.txs[id];
  return { addrs, txs, tip, syncedAt: Date.now(), nextReceive, nextChange };
}

export function utxosOf(s: Snapshot): Utxo[] {
  return Object.values(s.addrs).flatMap(a => a.utxos.map(u => ({ ...u, chain: a.chain, index: a.index })));
}
/** Nepotvrzené příchozí platby může odesílatel ještě nahradit, proto se neutrácejí. Vlastní drobné ano. */
export const isSpendable = (u: Utxo) => u.confirmed || u.chain === 1;

export function balances(s: Snapshot) {
  let spendable = 0n, pending = 0n;
  for (const u of utxosOf(s)) if (isSpendable(u)) spendable += BigInt(u.value); else pending += BigInt(u.value);
  return { spendable, pending };
}

export function history(s: Snapshot): HistoryTx[] {
  const mine = s.addrs;
  return Object.values(s.txs).map(t => {
    let inSum = 0, outSum = 0;
    for (const i of t.vin) if (i.prevout?.scriptpubkey_address && mine[i.prevout.scriptpubkey_address]) inSum += i.prevout.value;
    for (const o of t.vout) if (o.scriptpubkey_address && mine[o.scriptpubkey_address]) outSum += o.value;
    const outgoing = inSum > 0;
    const to = t.vout.map(o => o.scriptpubkey_address ?? '').filter(a => a && (outgoing ? mine[a]?.chain !== 1 : !!mine[a]));
    return {
      txid: t.txid, net: outSum - inSum, fee: t.fee, vsize: Math.ceil(t.weight / 4), outgoing, to,
      height: t.status.confirmed ? t.status.block_height ?? null : null, time: t.status.block_time ?? null,
      replaceable: !t.status.confirmed && outgoing && t.vin.every(i => i.prevout?.scriptpubkey_address && mine[i.prevout.scriptpubkey_address]) && t.vin.some(i => i.sequence < 0xfffffffe),
      raw: { vin: t.vin, vout: t.vout },
    };
  }).sort((a, b) => (b.height ?? Infinity) === (a.height ?? Infinity) ? 0 : (b.height ?? Infinity) - (a.height ?? Infinity));
}
export const confirmations = (h: number | null, tip: number) => h === null ? 0 : Math.max(0, tip - h + 1);
