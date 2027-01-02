/** Klient pro Esplora API (mempool.space, blockstream.info nebo vlastní server). */
export type ApiTx = {
  txid: string; fee: number; weight: number;
  vin: { txid: string; vout: number; sequence: number; prevout: { scriptpubkey_address?: string; value: number } | null }[];
  vout: { scriptpubkey: string; scriptpubkey_address?: string; value: number }[];
  status: { confirmed: boolean; block_height?: number; block_time?: number };
};
export type ApiUtxo = { txid: string; vout: number; value: number; status: { confirmed: boolean } };
export type Fees = { fast: number; normal: number; slow: number };

export class OfflineError extends Error { constructor() { super('Server neodpovídá. Zkontrolujte připojení k internetu.'); } }
export class ApiError extends Error { constructor(public status: number, public body: string) { super(`Server vrátil chybu ${status}.`); } }

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const TXID = /^[0-9a-f]{64}$/;

export class Esplora {
  constructor(public base: string, private f: typeof fetch = (...a) => fetch(...a)) {}

  private async req(path: string, init?: RequestInit, retries = 3): Promise<string> {
    for (let n = 0; ; n++) {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20_000);
      let r: Response, body: string;
      try { r = await this.f(this.base + path, { ...init, signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); body = await r.text(); }
      catch { if (n < retries) { await sleep(600 * 2 ** n); continue; } throw new OfflineError(); }
      finally { clearTimeout(t); }
      if (r.ok) return body;
      if ((r.status === 429 || r.status >= 500) && n < retries) { await sleep(1000 * 2 ** n); continue; }
      throw new ApiError(r.status, body);
    }
  }
  private async json<T>(path: string) { return JSON.parse(await this.req(path)) as T; }

  async tip() { const h = Number(await this.req('/blocks/tip/height')); if (!Number.isInteger(h)) throw new ApiError(200, 'tip'); return h; }
  async txCount(a: string) {
    const r = await this.json<{ chain_stats: { tx_count: number }; mempool_stats: { tx_count: number } }>(`/address/${a}`);
    return { chain: r.chain_stats.tx_count, mempool: r.mempool_stats.tx_count };
  }
  utxos(a: string) { return this.json<ApiUtxo[]>(`/address/${a}/utxo`); }

  /** Celá historie adresy. Nepotvrzené přijdou jen na první stránce, další stránky jsou po 25 potvrzených. */
  async txs(a: string): Promise<ApiTx[]> {
    const out = await this.json<ApiTx[]>(`/address/${a}/txs`);
    let page = out.filter(t => t.status.confirmed);
    while (page.length && page.length % 25 === 0) {
      page = await this.json<ApiTx[]>(`/address/${a}/txs/chain/${page[page.length - 1].txid}`);
      out.push(...page);
    }
    return out;
  }
  txHex(id: string) { return this.req(`/tx/${id}/hex`); }

  async fees(): Promise<Fees> {
    const c = (x: unknown) => Math.min(Math.max(Math.ceil(Number(x) || 1), 1), 1000);
    try {
      const r = await this.json<Record<string, number>>('/v1/fees/recommended');
      return { fast: c(r.fastestFee), normal: c(r.halfHourFee), slow: c(r.economyFee) };
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      const r = await this.json<Record<string, number>>('/fee-estimates');
      return { fast: c(r['1']), normal: c(r['3'] ?? r['2']), slow: c(r['144'] ?? r['25']) };
    }
  }

  /** Stejnou transakci lze poslat opakovaně, proto je bezpečné zkusit to znovu. */
  async broadcast(hex: string, expectedTxid: string): Promise<void> {
    try {
      const id = (await this.req('/tx', { method: 'POST', body: hex }, 1)).trim();
      if (!TXID.test(id) || id !== expectedTxid) throw new ApiError(200, 'txid');
    } catch (e) {
      if (e instanceof ApiError && /already in (block chain|mempool|utxo set)|already-in-mempool|already-known|outputs already in utxo/i.test(e.body)) return;
      throw e;
    }
  }
}

export function explainBroadcast(e: unknown): string {
  if (!(e instanceof ApiError)) return e instanceof Error ? e.message : 'Odeslání se nezdařilo.';
  if (/min relay fee|mempool min fee|insufficient fee/i.test(e.body)) return 'Síť platbu odmítla, poplatek je příliš nízký. Zvolte vyšší.';
  if (/missingorspent|txn-mempool-conflict/i.test(e.body)) return 'Část peněz už mezitím odešla jinou platbou. Obnovte zůstatek a zkuste to znovu.';
  if (/dust/i.test(e.body)) return 'Částka je pro síť příliš malá.';
  return `Síť platbu odmítla (${e.status}). Peníze zůstaly v peněžence.`;
}
