import { OAuthProvider } from '@cloudflare/workers-oauth-provider';
import { DurableObject } from 'cloudflare:workers';
import { Agent, ToolError } from './agent.js';
import { b64, deviceId, hmac, unb64, utf8, verify } from './crypto.js';
import { authorize } from './login.js';
import { mcp } from './mcp.js';

/**
 * Přepojovací server. Obsah zpráv je šifrovaný mezi telefony, server vidí jen
 * kdo je připojený a kolik dat protéká. Výjimkou je konektor pro Claude (agent.js):
 * ten je sám jednou ze stran a obsah svých spojení číst musí.
 *
 * Text (JSON)  server → telefon: challenge, ready, online, offline, error
 *              telefon → server: auth, "ping" (odpovídá runtime, hub se nebudí)
 * Binárně      [4 B ID protistrany, big-endian][data]; server ID příjemce
 *              přepíše na ID odesílatele a zprávu předá.
 */

const AUTH_TIMEOUT_MS = 15_000;
const STALE_MS = 12 * 60_000; // telefon se hlásí nejpozději po ~9 min
const MAX_MESSAGE = 2 * 1024 * 1024;
const MAX_SOCKETS = 2000;

const hubOf = (env) => env.HUB.get(env.HUB.idFromName('hub'), { locationHint: 'eeur' });

const site = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/authorize') return authorize(request, env);
    if (pathname !== '/ws') return new Response('Nenalezeno', { status: 404 });
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Očekávám WebSocket', { status: 426 });
    }
    return hubOf(env).fetch(request);
  },
};

/** Konektor pro Claude. Přihlášení hlídá OAuth, sem se dostane jen platný token. */
const connector = {
  fetch: (request, env, ctx) => mcp(request, hubOf(env), ctx.props.name),
};

const providers = new Map();

/** Adresa serveru se pozná až z požadavku, proto se OAuth skládá pro každou zvlášť. */
function providerFor(origin) {
  if (!providers.has(origin)) {
    providers.set(origin, new OAuthProvider({
      apiRoute: '/mcp',
      apiHandler: connector,
      defaultHandler: site,
      authorizeEndpoint: '/authorize',
      tokenEndpoint: '/oauth/token',
      clientRegistrationEndpoint: '/oauth/register',
      clientIdMetadataDocumentEnabled: true,
      scopesSupported: ['phones'],
      requiredScopes: ['phones'],
      resourceMetadata: { resource: `${origin}/mcp`, authorization_servers: [origin], resource_name: 'Servis na dálku' },
    }));
  }
  return providers.get(origin);
}

export default {
  fetch: (request, env, ctx) => providerFor(new URL(request.url).origin).fetch(request, env, ctx),
};

export class Hub extends DurableObject {
  /** id → WebSocket; po probuzení z hibernace se skládá z uložených příloh */
  peers = new Map();
  /** Rozdělané nástroje konektoru podle telefonu, ať na jednom telefonu běží vždy jen jeden. */
  busy = new Map();

  constructor(ctx, env) {
    super(ctx, env);
    this.agent = new Agent(ctx.storage, (id, bytes) => this.fromAgent(id, bytes), (id) => this.isOnline(id));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const ws of ctx.getWebSockets()) {
      const info = ws.deserializeAttachment();
      if (info?.id) this.peers.set(info.id, ws);
    }
  }

  async fetch() {
    const sockets = this.ctx.getWebSockets();
    if (sockets.length >= MAX_SOCKETS) return new Response('Plno', { status: 503 });

    const now = Date.now();
    for (const ws of sockets) {
      const info = ws.deserializeAttachment();
      if (!info?.id && now - (info?.since ?? 0) > AUTH_TIMEOUT_MS) ws.close(4001, 'auth timeout');
    }

    const { 0: client, 1: server } = new WebSocketPair();
    const nonce = b64(crypto.getRandomValues(new Uint8Array(32)));
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ nonce, since: now });
    server.send(JSON.stringify({ t: 'challenge', nonce }));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    const info = ws.deserializeAttachment();
    if (typeof message === 'string') {
      if (info.id) return;
      return this.authenticate(ws, info, message);
    }
    if (!info.id) return ws.close(4001, 'not authenticated');
    if (message.byteLength < 5 || message.byteLength > MAX_MESSAGE) return;

    const view = new DataView(message);
    const targetId = view.getUint32(0);
    if (targetId === this.agent.id && info.role === 'client') {
      return this.agent.receive(info.id, new Uint8Array(message, 4));
    }
    const target = this.peers.get(targetId);
    // Klient smí mluvit jen s technikem a naopak, nikdy klient s klientem.
    if (!target || target.deserializeAttachment().role === info.role) {
      return send(ws, { t: 'offline', id: targetId });
    }
    view.setUint32(0, info.id);
    try {
      target.send(message);
    } catch {
      this.drop(target);
      send(ws, { t: 'offline', id: targetId });
    }
  }

  async authenticate(ws, info, text) {
    let id, role;
    try {
      const m = JSON.parse(text);
      if (m.t !== 'auth' || (m.role !== 'client' && m.role !== 'tech')) throw new Error('bad auth');
      role = m.role;
      const pub = unb64(m.pub);
      const signed = utf8(`servis-na-dalku/relay/${role}/${info.nonce}`);
      if (!(await verify(pub, signed, unb64(m.sig)))) throw new Error('bad signature');
      if (role === 'tech' && !(await this.techKeyOk(m.techProof, info.nonce))) {
        send(ws, { t: 'error', code: 'tech-key' });
        return ws.close(4003, 'tech key');
      }
      id = await deviceId(pub);
    } catch {
      send(ws, { t: 'error', code: 'auth' });
      return ws.close(4003, 'auth');
    }

    const previous = this.peers.get(id);
    if (previous) {
      this.drop(previous);
      previous.close(4000, 'replaced');
    }
    ws.serializeAttachment({ id, role });
    this.peers.set(id, ws);
    send(ws, { t: 'ready', id, online: role === 'tech' ? this.onlineClients() : undefined });
    if (role === 'client') this.tellTechnicians({ t: 'online', id });
  }

  async techKeyOk(proof, nonce) {
    if (!this.env.TECH_KEY || typeof proof !== 'string') return false;
    const expected = await hmac(utf8(this.env.TECH_KEY), utf8(nonce));
    const given = unb64(proof);
    return given.length === expected.length && crypto.subtle.timingSafeEqual(given, expected);
  }

  onlineClients() {
    return [...this.peers.keys()].filter((id) => this.isOnline(id));
  }

  isOnline(id) {
    const ws = this.peers.get(id);
    if (ws?.deserializeAttachment().role !== 'client') return false;
    const seen = this.ctx.getWebSocketAutoResponseTimestamp(ws);
    return !seen || Date.now() - seen.getTime() <= STALE_MS;
  }

  /** Volá ho konektor. Vrací { value }, nebo { error } s textem pro Claude. */
  async tool(name, phone, ...args) {
    await this.agent.ready();
    const run = async () => {
      try {
        return { value: await this.agent[name](...(phone === null ? [] : [phone]), ...args) };
      } catch (error) {
        if (error instanceof ToolError) return { error: error.message };
        throw error;
      }
    };
    if (phone === null || name === 'disconnect') return run();
    const result = (this.busy.get(phone) ?? Promise.resolve()).then(run);
    this.busy.set(phone, result.catch(() => {}));
    return result;
  }

  fromAgent(id, bytes) {
    const ws = this.peers.get(id);
    if (!ws) return false;
    const packet = new Uint8Array(4 + bytes.length);
    new DataView(packet.buffer).setUint32(0, this.agent.id);
    packet.set(bytes, 4);
    try {
      ws.send(packet);
      return true;
    } catch {
      this.drop(ws);
      return false;
    }
  }

  tellTechnicians(message) {
    for (const ws of this.peers.values()) {
      if (ws.deserializeAttachment().role === 'tech') send(ws, message);
    }
  }

  drop(ws) {
    const info = ws.deserializeAttachment();
    if (!info?.id || this.peers.get(info.id) !== ws) return;
    this.peers.delete(info.id);
    if (info.role !== 'client') return;
    this.tellTechnicians({ t: 'offline', id: info.id });
    this.agent.offline(info.id);
  }

  webSocketClose(ws) {
    this.drop(ws);
  }

  webSocketError(ws) {
    this.drop(ws);
  }
}

function send(ws, message) {
  try {
    ws.send(JSON.stringify(message));
  } catch {
    // spojení se mezitím zavřelo
  }
}
