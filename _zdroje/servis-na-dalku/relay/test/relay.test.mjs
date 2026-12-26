import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, test } from 'node:test';
import { Phone as AnyPhone, startServer } from './helpers/phone.mjs';

let server;
before(async () => { server = await startServer(); });
after(() => server.stop());

class Phone extends AnyPhone {
  constructor(...args) { super(server.host, ...args); }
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
  forged.badSig = crypto.sign('sha256', Buffer.from('x'), forged.keys.privateKey).toString('base64');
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
