import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { Phone, startServer, TECH_KEY } from './helpers/phone.mjs';

let server, base;
before(async () => {
  server = await startServer();
  base = `http://${server.host}`;
});
after(() => server.stop());

// --- Telefon klienta podle Protocol.kt, nezávisle na src/crypto.js ------------------------------

const frame = (label, ...parts) => Buffer.concat([Buffer.from(label), ...parts].flatMap((p) => {
  const n = Buffer.alloc(4);
  n.writeUInt32BE(p.length);
  return [n, p];
}));
const hash = (...args) => crypto.createHash('sha256').update(frame(...args)).digest();
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();
const spki = (der) => crypto.createPublicKey({ key: der, format: 'der', type: 'spki' });
const un = (s) => Buffer.from(s, 'base64');

class ClientPhone extends Phone {
  constructor() { super(server.host, 'client'); }
  get pub() { return this.keys.publicKey.export({ type: 'spki', format: 'der' }); }
  sign(data) { return crypto.sign('sha256', data, this.keys.privateKey).toString('base64'); }

  reply(type, body) {
    const bytes = Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body));
    const packet = Buffer.alloc(5);
    packet.writeUInt32BE(this.agentId);
    packet[4] = type;
    this.ws.send(Buffer.concat([packet, bytes]));
  }

  async expect(type) {
    const m = Buffer.from(await this.next());
    this.agentId = m.readUInt32BE(0);
    assert.equal(m[4], type);
    return m.subarray(5);
  }

  async answerPairing() {
    const commitment = await this.expect(1);
    const nonce = crypto.randomBytes(32);
    this.reply(2, { pub: this.pub.toString('base64'), nonce: nonce.toString('base64'), model: 'Pixel' });
    const reveal = JSON.parse(await this.expect(3));
    this.techPub = un(reveal.pub);
    const name = Buffer.from(reveal.name), via = Buffer.from(reveal.via);
    assert.deepEqual(hash('pair-commit', this.techPub, un(reveal.nonce), name, via), commitment);
    const transcript = hash('pair', this.techPub, this.pub, un(reveal.nonce), nonce, name, via);
    this.confirm = () => this.reply(4, { sig: this.sign(hash('pair-ok', transcript)) });
    return { name: reveal.name, via: reveal.via, code: String(transcript.readBigUInt64BE() % 1000000n).padStart(6, '0') };
  }

  async allow() {
    const { eph, sig } = JSON.parse(await this.expect(5));
    assert.ok(crypto.verify('sha256', hash('request', this.pub, un(eph)), spki(this.techPub), un(sig)));
    const mine = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const minePub = mine.publicKey.export({ type: 'spki', format: 'der' });
    const transcript = hash('accept', this.techPub, this.pub, un(eph), minePub);
    const prk = hmac(transcript, crypto.diffieHellman({ privateKey: mine.privateKey, publicKey: spki(un(eph)) }));
    this.sendKey = hmac(prk, Buffer.from('client\x01'));
    this.receiveKey = hmac(prk, Buffer.from('tech\x01'));
    this.counter = 0;
    this.reply(6, { eph: minePub.toString('base64'), sig: this.sign(transcript) });
  }

  sendSealed(plain) {
    const iv = Buffer.alloc(12);
    iv.writeBigUInt64BE(BigInt(++this.counter), 4);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.sendKey, iv);
    this.reply(16, Buffer.concat([iv.subarray(4), cipher.update(plain), cipher.final(), cipher.getAuthTag()]));
  }

  async command() {
    const sealed = await this.expect(16);
    const iv = Buffer.concat([Buffer.alloc(4), sealed.subarray(0, 8)]);
    const plain = crypto.createDecipheriv('aes-256-gcm', this.receiveKey, iv);
    plain.setAuthTag(sealed.subarray(-16));
    const out = Buffer.concat([plain.update(sealed.subarray(8, -16)), plain.final()]);
    assert.equal(out[0], 2);
    return JSON.parse(out.subarray(1));
  }

  screen(id, lines, jpeg) {
    if (jpeg) {
      const head = Buffer.alloc(5);
      head[0] = 1;
      head.writeUInt32BE(id, 1);
      this.sendSealed(Buffer.concat([head, jpeg]));
    }
    this.sendSealed(Buffer.concat([Buffer.from([2]), Buffer.from(JSON.stringify({ k: 'done', id, app: 'Nastavení', lines }))]));
  }
}

// --- Přihlášení jako Claude: registrace, stránka s klíčem, PKCE ----------------------------------

async function login(key) {
  const redirect = 'https://claude.ai/api/mcp/auth_callback';
  const registered = await (await fetch(`${base}/oauth/register`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ client_name: 'Claude <b>', redirect_uris: [redirect], token_endpoint_auth_method: 'none' }),
  })).json();
  const verifier = crypto.randomBytes(32).toString('base64url');
  const query = new URLSearchParams({
    response_type: 'code', client_id: registered.client_id, redirect_uri: redirect, scope: 'phones', state: 's',
    code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
    resource: `${base}/mcp`,
  });
  const page = await fetch(`${base}/authorize?${query}`);
  const html = await page.text();
  assert.equal(page.status, 200, html);
  assert.ok(!html.includes('Claude <b>'), 'název klienta musí být escapovaný');
  const answer = await fetch(`${base}/authorize?${query}`, {
    method: 'POST', redirect: 'manual',
    headers: { cookie: page.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '), origin: base },
    body: new URLSearchParams({ handle: html.match(/name="handle" value="([^"]+)"/)[1], key, name: 'Jan', decision: 'approve' }),
  });
  if (answer.status !== 302) return { status: answer.status };
  const code = new URL(answer.headers.get('location')).searchParams.get('code');
  const token = await (await fetch(`${base}/oauth/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: redirect, client_id: registered.client_id,
      code_verifier: verifier, resource: `${base}/mcp`,
    }),
  })).json();
  return { status: 302, token: token.access_token };
}

async function connectClaude() {
  const { token } = await login(TECH_KEY);
  const claude = new Client({ name: 'test', version: '1' });
  await claude.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${token}` } },
  }));
  const call = async (name, args = {}) => {
    const { content, isError } = await claude.callTool({ name, arguments: args });
    return { text: content[0].text, image: content[1], isError };
  };
  return { claude, call };
}

test('bez přihlášení se na konektor nikdo nedostane', async () => {
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  const headers = { 'content-type': 'application/json' };
  assert.equal((await fetch(`${base}/mcp`, { method: 'POST', headers, body })).status, 401);
  assert.equal((await fetch(`${base}/mcp`, { method: 'POST', headers: { ...headers, authorization: 'Bearer x' }, body })).status, 401);
  assert.equal((await login('spatny-klic')).status, 403);
});

test('Claude telefon spáruje, připojí se až po potvrzení a ovládá ho', async () => {
  const phone = new ClientPhone();
  await phone.connect();
  const { claude, call } = await connectClaude();
  assert.equal((await claude.listTools()).tools.length, 12);
  assert.match((await call('list_phones')).text, /Zatím není spárovaný/);
  assert.match((await call('connect', { phone: phone.id })).text, /není spárovaný/);

  const pairing = call('pair_phone', { phone: phone.id, label: 'Testovací' });
  const seen = await phone.answerPairing();
  assert.equal(seen.name, 'Jan přes Claude');
  assert.equal(seen.via, 'claude');
  assert.ok((await pairing).text.includes(`${seen.code.slice(0, 3)} ${seen.code.slice(3)}`), 'kód je na obou stranách stejný');
  assert.match((await call('list_phones')).text, /Zatím není spárovaný/, 'bez potvrzení klienta spárováno není');
  phone.confirm();
  await new Promise((r) => setTimeout(r, 200));
  assert.match((await call('list_phones')).text, /Testovací, zapnutý, nepřipojený/);
  assert.equal((await call('read_screen', { phone: phone.id })).isError, true, 'bez spojení nic nevidí');

  const connecting = call('connect', { phone: phone.id });
  await phone.allow();
  const look = await phone.command();
  assert.equal(look.a, 'look');
  const jpeg = crypto.randomBytes(150_000);
  phone.screen(look.id, ['[1] položka „Wi-Fi“'], jpeg);
  const first = await connecting;
  assert.match(first.text, /\[1\] položka „Wi-Fi“/);
  assert.equal(first.image.data, jpeg.toString('base64'));

  const tapping = call('tap', { phone: phone.id, element: 1 });
  const tap = await phone.command();
  assert.deepEqual([tap.a, tap.n], ['tap', 1]);
  phone.screen(tap.id, ['[1] přepínač „Wi-Fi“ (zapnuto)']);
  assert.match((await tapping).text, /zapnuto/);

  assert.equal((await call('tap', { phone: phone.id })).isError, true);
  assert.equal((await call('press', { phone: phone.id, key: 'volume' })).isError, true);

  // Klient spojení ukončí: Claude už nic nezmůže a dozví se proč.
  const late = call('read_screen', { phone: phone.id });
  await phone.command();
  phone.sendSealed(Buffer.concat([Buffer.from([2]), Buffer.from('{"k":"end"}')]));
  assert.match((await late).text, /Klient spojení ukončil/);
  assert.match((await call('read_screen', { phone: phone.id })).text, /Nejdřív zavolej connect/);

  const refused = call('connect', { phone: phone.id });
  await phone.expect(5);
  phone.reply(7, { reason: 'declined' });
  assert.match((await refused).text, /Klient to odmítl/);
  phone.ws.close();
  await claude.close();
});

test('po restartu telefonu je potřeba nové potvrzení', async () => {
  const phone = new ClientPhone();
  await phone.connect();
  const { claude, call } = await connectClaude();
  const pairing = call('pair_phone', { phone: phone.id, label: 'Restart' });
  await phone.answerPairing();
  await pairing;
  phone.confirm();
  await new Promise((r) => setTimeout(r, 200));
  const connecting = call('connect', { phone: phone.id });
  await phone.allow();
  phone.screen((await phone.command()).id, ['A']);
  await connecting;

  await phone.connect(); // nové spojení, relace v telefonu už neexistuje
  const tapping = call('press', { phone: phone.id, key: 'home' });
  await phone.expect(16);
  phone.reply(7, { reason: 'no-session' });
  assert.match((await tapping).text, /Zavolej connect/);
  const again = call('connect', { phone: phone.id });
  await phone.allow();
  phone.screen((await phone.command()).id, ['Po restartu']);
  assert.match((await again).text, /Po restartu/);
  phone.ws.close();
  await claude.close();
});
