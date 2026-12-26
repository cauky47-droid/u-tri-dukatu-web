import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, test } from 'node:test';
import { unstable_dev } from 'wrangler';

const TECH_KEY = 'test-key';
let worker, url;

before(async () => {
  worker = await unstable_dev('src/worker.js', {
    config: 'wrangler.jsonc', vars: { TECH_KEY }, logLevel: 'error',
    experimental: { disableExperimentalWarning: true },
  });
  url = `ws://${worker.address}:${worker.port}/ws`;
});
after(() => worker.stop());

class Phone {
  keys = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  inbox = [];
  waiting = [];

  constructor(role, techKey = TECH_KEY) {
    this.role = role;
    this.techKey = techKey;
  }

  async connect() {
    this.ws = new WebSocket(url);
    this.ws.binaryType = 'arraybuffer';
    this.closed = new Promise((r) => (this.ws.onclose = (e) => r(e.code)));
    this.ws.onmessage = ({ data }) => {
      const m = typeof data === 'string' ? (data === 'pong' ? data : JSON.parse(data)) : new Uint8Array(data);
      this.waiting.length ? this.waiting.shift()(m) : this.inbox.push(m);
    };
    const { nonce } = await this.next();
    const pub = this.keys.publicKey.export({ type: 'spki', format: 'der' });
    const sig = crypto.sign('sha256', Buffer.from(`servis-na-dalku/relay/${this.role}/${nonce}`), this.keys.privateKey);
    this.ws.send(JSON.stringify({
      t: 'auth', role: this.role, pub: pub.toString('base64'), sig: this.badSig ?? sig.toString('base64'),
      techProof: crypto.createHmac('sha256', this.techKey).update(nonce).digest('base64'),
    }));
    const ready = await this.next();
    this.id = ready.id;
    return ready;
  }

  next() {
    if (this.inbox.length) return Promise.resolve(this.inbox.shift());
    return Promise.race([
      new Promise((r) => this.waiting.push(r)),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000).unref()),
    ]);
  }

  sendTo(id, text) {
    const data = Buffer.concat([Buffer.alloc(4), Buffer.from(text)]);
    data.writeUInt32BE(id);
    this.ws.send(data);
  }
}

const parse = (m) => ({ from: Buffer.from(m).readUInt32BE(0), text: Buffer.from(m.slice(4)).toString() });

test('technik a klient si předají zprávu, server doplní odesílatele', async () => {
  const tech = new Phone('tech'), client = new Phone('client');
  await tech.connect();
  await client.connect();
  assert.deepEqual(await tech.next(), { t: 'online', id: client.id });
  tech.sendTo(client.id, 'ahoj');
  assert.deepEqual(parse(await client.next()), { from: tech.id, text: 'ahoj' });
  client.sendTo(tech.id, 'zpět');
  assert.deepEqual(parse(await tech.next()), { from: client.id, text: 'zpět' });
  client.ws.send('ping');
  assert.equal(await client.next(), 'pong');
  client.ws.close();
  assert.deepEqual(await tech.next(), { t: 'offline', id: client.id });
  tech.ws.close();
});

test('klient se nemůže spojit s jiným klientem', async () => {
  const a = new Phone('client'), b = new Phone('client');
  await a.connect();
  await b.connect();
  a.sendTo(b.id, 'x');
  assert.deepEqual(await a.next(), { t: 'offline', id: b.id });
  assert.equal(b.inbox.length, 0);
  a.ws.close();
  b.ws.close();
});

test('technik se špatným klíčem a telefon se špatným podpisem neprojdou', async () => {
  const wrongKey = new Phone('tech', 'jiny');
  assert.deepEqual(await wrongKey.connect(), { t: 'error', code: 'tech-key' });
  assert.equal(await wrongKey.closed, 4003);
  const forged = new Phone('client');
  forged.badSig = new Phone('client').keys && crypto.sign('sha256', Buffer.from('x'), forged.keys.privateKey).toString('base64');
  assert.deepEqual(await forged.connect(), { t: 'error', code: 'auth' });
});

test('po restartu telefonu nové spojení nahradí staré', async () => {
  const tech = new Phone('tech'), client = new Phone('client');
  await client.connect();
  const ready = await tech.connect();
  assert.ok(ready.online.includes(client.id));
  const old = client.closed;
  await client.connect();
  assert.equal(await old, 4000);
  assert.deepEqual(await tech.next(), { t: 'offline', id: client.id });
  assert.deepEqual(await tech.next(), { t: 'online', id: client.id });
  tech.ws.close();
  client.ws.close();
});
