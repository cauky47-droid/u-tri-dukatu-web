/**
 * Ruka – most mezi chatem Claude a telefonem (Cloudflare Worker + Durable Object).
 * Telefon si pro příkazy chodí sám. První telefon, který se připojí, si most zamkne pro sebe.
 */
import { DurableObject } from 'cloudflare:workers';
import { INSTRUCTIONS, TOOLS } from './tools.js';

const WAIT = 100_000;   // jak dlouho čeká Claude na jeden krok (jeho limit je 240 s)
const POLL = 20_000;    // jak dlouho čeká telefon na příkaz
const ONLINE = 45_000;  // od posledního ozvání telefonu
const PICKUP = 45_000;  // do kdy si telefon musí příkaz vyzvednout
const MAX_BODY = 400_000;
const VERSIONS = ['2025-03-26', '2025-06-18', '2025-11-25'];

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const content = (text, isError = false) => ({ content: [{ type: 'text', text }], isError });
const isToken = (s) => typeof s === 'string' && /^[a-f0-9]{48}$/.test(s);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.searchParams.has('a') && !url.searchParams.has('k')) {
      return new Response(`Ruka běží.\n\nDo aplikace Ruka vlož tuto adresu:\n${url.origin}/ruka.php\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    return env.BRIDGE.get(env.BRIDGE.idFromName(`most-${env.PAIRING || '1'}`)).fetch(req);
  },
};

export class Bridge extends DurableObject {
  seen = 0;
  job = null;            // { id, tool, args, t }
  running = null;        // { id, t }
  results = new Map();   // id -> { text, error, t }
  waiters = new Set();

  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { this.pair = (await ctx.storage.get('pair')) ?? null; });
  }

  wake() { for (const w of [...this.waiters]) w(); }

  /** Počká na změnu stavu, nejdéle do daného času. */
  next(deadline) {
    return new Promise((resolve) => {
      const done = () => { clearTimeout(t); this.waiters.delete(done); resolve(); };
      const t = setTimeout(done, Math.max(0, deadline - Date.now()));
      this.waiters.add(done);
    });
  }

  online() { return Date.now() - this.seen < ONLINE; }

  async fetch(req) {
    const url = new URL(req.url);
    const isPost = req.method === 'POST';
    let body = null;
    if (isPost) {
      const raw = await req.text();
      if (raw.length > MAX_BODY) return json({ error: 'Příliš velký požadavek.' }, 413);
      try { body = JSON.parse(raw); } catch { /* zůstane null */ }
    }
    const action = url.searchParams.get('a');
    if (action) return this.phone(req, action, isPost && body && typeof body === 'object' ? body : null);
    return this.claude(url.searchParams.get('k') ?? '', isPost, body);
  }

  // ---------- telefon ----------

  async phone(req, action, body) {
    if (!body) return json({ error: 'Neplatný požadavek.' }, 400);
    const device = req.headers.get('x-ruka-device') ?? '';
    if (action === 'pair') {
      if (!isToken(device) || !isToken(body.claude)) return json({ error: 'Neplatné párování.' }, 400);
      const pair = { device: await sha(device), claude: await sha(body.claude) };
      if (this.pair && this.pair.device !== pair.device) return json({ error: 'Most už patří jinému telefonu. V Cloudflare změň u Workeru proměnnou PAIRING na jiné číslo a zkus to znovu.' }, 409);
      this.pair = pair;
      await this.ctx.storage.put('pair', pair);
      return json({ ok: true, version: 1 });
    }
    if (!isToken(device) || !this.pair || (await sha(device)) !== this.pair.device) return json({ error: 'Telefon není s mostem spárovaný. Propoj ho znovu.' }, 403);

    if (action === 'bye') { this.seen = 0; this.job = null; this.running = null; this.wake(); return json({ ok: true }); }
    if (action === 'result') {
      if (!this.running || this.running.id !== body.id) return json({ ok: false });
      this.results.set(body.id, { text: String(body.text ?? ''), error: !!body.error, t: Date.now() });
      this.running = null;
      this.seen = Date.now();
      this.wake();
      return json({ ok: true });
    }
    if (action === 'poll') {
      this.seen = Date.now();
      if (this.running) { this.running = null; this.wake(); } // telefon je volný, nic nedokončeného už neběží
      for (const [id, r] of this.results) if (Date.now() - r.t > 900_000) this.results.delete(id);
      if (body.hello) return json({});
      for (const end = Date.now() + POLL; ;) {
        if (this.job && Date.now() - this.job.t > PICKUP) this.job = null; // starý příkaz se nikdy neprovede
        if (this.job && !req.signal?.aborted) {
          const { id, tool, args } = this.job;
          this.job = null;
          this.running = { id, t: Date.now() };
          return json({ id, tool, args });
        }
        if (Date.now() >= end) return json({});
        await this.next(end);
      }
    }
    return json({ error: 'Neznámá akce.' }, 404);
  }

  // ---------- Claude (MCP) ----------

  async claude(key, isPost, body) {
    if (!isToken(key) || !this.pair || (await sha(key)) !== this.pair.claude) return json({ error: 'not found' }, 404);
    if (!isPost) return json({ error: 'method not allowed' }, 405, { allow: 'POST' });
    if (!body || typeof body !== 'object') return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
    if (Array.isArray(body)) {
      const out = [];
      for (const m of body.slice(0, 10)) { const r = await this.rpc(m); if (r) out.push(r); }
      return out.length ? json(out) : new Response(null, { status: 202 });
    }
    const r = await this.rpc(body);
    return r ? json(r) : new Response(null, { status: 202 });
  }

  async rpc(m) {
    const ok = (result) => ({ jsonrpc: '2.0', id: m.id, result });
    if (!m || typeof m.method !== 'string') return m && ('result' in m || 'error' in m) ? null : { jsonrpc: '2.0', id: m?.id ?? null, error: { code: -32600, message: 'Invalid Request' } };
    if (!('id' in m)) return null; // oznámení
    switch (m.method) {
      case 'initialize': return ok({
        protocolVersion: VERSIONS.includes(m.params?.protocolVersion) ? m.params.protocolVersion : '2025-06-18',
        capabilities: { tools: {} }, serverInfo: { name: 'ruka', title: 'Ruka – ovládání telefonu', version: '1.0.0' }, instructions: INSTRUCTIONS,
      });
      case 'ping': return ok({});
      case 'tools/list': return ok({ tools: TOOLS });
      case 'tools/call': return ok(await this.call(m.params?.name, m.params?.arguments ?? {}));
      default: return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Method not found' } };
    }
  }

  async call(name, args) {
    if (!TOOLS.some((t) => t.name === name)) return content('Neznámý nástroj.', true);
    if (name === 'check_result') return this.result(String(args.job ?? ''));
    if (this.running) return content(`Předchozí krok ještě běží. Zavolej check_result s job="${this.running.id}".`, true);
    if (!this.online()) return content('Telefon není připojený. Požádej uživatele, ať v telefonu otevře Ruku a klepne na Připojit.', true);
    if (this.job) return content('Jiný krok právě čeká na telefon. Volej nástroje po jednom.', true);
    const id = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
    this.job = { id, tool: name, args, t: Date.now() };
    this.wake();
    return this.result(id);
  }

  async result(id) {
    for (const end = Date.now() + WAIT; ;) {
      const r = this.results.get(id);
      if (r) { this.results.delete(id); return content(r.text, r.error); }
      if (this.job?.id === id) {
        if (Date.now() - this.job.t >= PICKUP) { this.job = null; return content('Telefon se odpojil, krok se neprovedl. Požádej uživatele, ať v Ruce klepne na Připojit.', true); }
      } else if (this.running?.id !== id) return content('Krok už neběží a výsledek není k dispozici. Zavolej read_screen.', true);
      if (Date.now() >= end) return content(`Krok v telefonu ještě běží, nejspíš čeká na schválení uživatelem. Zavolej check_result s job="${id}".`);
      await this.next(this.job?.id === id ? Math.min(end, this.job.t + PICKUP) : end);
    }
  }
}
