import { DurableObject } from 'cloudflare:workers';

/**
 * Přepojovací server. Obsah zpráv je šifrovaný mezi telefony, server vidí jen
 * kdo je připojený a kolik dat protéká.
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

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname !== '/ws') return new Response('Nenalezeno', { status: 404 });
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Očekávám WebSocket', { status: 426 });
    }
    const hub = env.HUB.get(env.HUB.idFromName('hub'), { locationHint: 'eeur' });
    return hub.fetch(request);
  },
};

export class Hub extends DurableObject {
  /** id → WebSocket; po probuzení z hibernace se skládá z uložených příloh */
  peers = new Map();

  constructor(ctx, env) {
    super(ctx, env);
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
      const key = await crypto.subtle.importKey(
        'spki', pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const signed = utf8(`servis-na-dalku/relay/${role}/${info.nonce}`);
      const ok = await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(unb64(m.sig)), signed);
      if (!ok) throw new Error('bad signature');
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
    const key = await crypto.subtle.importKey(
      'raw', utf8(this.env.TECH_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('HMAC', key, unb64(proof), utf8(nonce));
  }

  onlineClients() {
    const now = Date.now();
    const ids = [];
    for (const [id, ws] of this.peers) {
      if (ws.deserializeAttachment().role !== 'client') continue;
      const seen = this.ctx.getWebSocketAutoResponseTimestamp(ws);
      if (seen && now - seen.getTime() > STALE_MS) continue;
      ids.push(id);
    }
    return ids;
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
    if (info.role === 'client') this.tellTechnicians({ t: 'offline', id: info.id });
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

const utf8 = (s) => new TextEncoder().encode(s);
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Devítimístné ID odvozené z veřejného klíče; stejný výpočet je v aplikaci (Crypto.kt). */
async function deviceId(pub) {
  const hash = new DataView(await crypto.subtle.digest('SHA-256', pub));
  return Number(hash.getBigUint64(0) % 900_000_000n) + 100_000_000;
}

/** Java podepisuje v DER, WebCrypto chce r||s po 32 bajtech. */
function derToRaw(der) {
  if (der[0] !== 0x30) throw new Error('bad DER');
  const out = new Uint8Array(64);
  let at = 2;
  for (let part = 0; part < 2; part++) {
    if (der[at] !== 0x02) throw new Error('bad DER');
    const length = der[at + 1];
    let value = der.subarray(at + 2, at + 2 + length);
    while (value.length > 32 && value[0] === 0) value = value.subarray(1);
    if (value.length > 32) throw new Error('bad DER');
    out.set(value, 32 * part + 32 - value.length);
    at += 2 + length;
  }
  return out;
}
