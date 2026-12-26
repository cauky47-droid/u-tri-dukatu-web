import crypto from 'node:crypto';
import { unstable_dev } from 'wrangler';

export const TECH_KEY = 'test-key';

export async function startServer() {
  const worker = await unstable_dev('src/worker.js', {
    config: 'wrangler.jsonc', vars: { TECH_KEY }, logLevel: 'error', persist: false,
    experimental: { disableExperimentalWarning: true },
  });
  return { host: `${worker.address}:${worker.port}`, stop: () => worker.stop() };
}

/** Náhrada telefonu: připojí se a přihlásí stejně jako aplikace. */
export class Phone {
  keys = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  inbox = [];
  waiting = [];

  constructor(host, role, techKey = TECH_KEY) {
    this.url = `ws://${host}/ws`;
    this.role = role;
    this.techKey = techKey;
  }

  async connect() {
    this.ws = new WebSocket(this.url);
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
