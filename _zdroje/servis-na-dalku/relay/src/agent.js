import {
  b64, channelKeys, concat, counterOf, deviceId, hash, newEphemeral, newIdentity, open, randomBytes, seal, shortCode,
  sign, text, unb64, utf8, verify,
} from './crypto.js';

const MSG = { PAIR_COMMIT: 1, PAIR_REPLY: 2, PAIR_REVEAL: 3, PAIR_RESULT: 4, REQUEST: 5, ACCEPT: 6, REJECT: 7, CANCEL: 8, DATA: 16 };
const INNER = { FRAME: 1, JSON: 2 };
const VIA = 'claude';

const PAIR_VALID_MS = 100_000;
const ASK_VALID_MS = 95_000; // telefon žádost zahodí po 90 s
const ASK_WAIT_MS = 45_000;
const REPLY_WAIT_MS = 15_000;
const ACTION_WAIT_MS = 25_000;

/** Chyba, kterou má Claude dostat jako srozumitelný výsledek nástroje. */
export class ToolError extends Error {}

/**
 * Technik, za kterým je Claude. Pro telefon klienta je to další spárovaný protějšek: má vlastní
 * identitu, páruje se šestimístným kódem a každé připojení musí klient potvrdit.
 * Vše důležité je v úložišti, hub mezi voláními usíná.
 */
export class Agent {
  #storage;
  #deliver;
  #isOnline;
  #identity;
  #queues = new Map();
  #waiting = new Map();
  #images = new Map();

  /** deliver(phoneId, bytes) → true, když je telefon připojený */
  constructor(storage, deliver, isOnline) {
    this.#storage = storage.kv;
    this.#deliver = deliver;
    this.#isOnline = isOnline;
    this.id = this.#storage.get('agent-id');
  }

  async ready() {
    if (this.#identity) return;
    let identity = this.#storage.get('agent-identity');
    if (!identity) {
      identity = await newIdentity();
      const id = await deviceId(unb64(identity.pub));
      identity = this.#storage.get('agent-identity') ?? identity;
      this.#storage.put('agent-identity', identity);
      if (!this.#storage.get('agent-id')) this.#storage.put('agent-id', id);
    }
    this.id = this.#storage.get('agent-id');
    this.#identity = identity;
  }

  // --- Nástroje --------------------------------------------------------------------------------

  phones() {
    return this.#phones().map(({ id, label }) => ({
      id, label, online: this.#isOnline(id), connected: this.#link(id)?.kind === 'live',
    }));
  }

  async pair(id, label, name) {
    if (!this.#isOnline(id)) throw new ToolError('Telefon s tímto číslem není připojený. Zkontroluj číslo a jestli má klient pomoc zapnutou.');
    const nonce = randomBytes(32);
    const pub = unb64(this.#identity.pub);
    const reply = this.#expect(id, 'pair', REPLY_WAIT_MS);
    this.#send(id, MSG.PAIR_COMMIT, await hash('pair-commit', pub, nonce, utf8(name), utf8(VIA)));
    const answer = await reply;
    if (answer.reason) throw new ToolError(this.#why(answer.reason));

    const clientKey = unb64(answer.json.pub);
    if ((await deviceId(clientKey)) !== id) throw new ToolError('Telefon se prokázal cizím klíčem, párování jsem zrušil.');
    const transcript = await hash('pair', pub, clientKey, nonce, unb64(answer.json.nonce), utf8(name), utf8(VIA));
    this.#setLink(id, { kind: 'pairing', label, key: answer.json.pub, transcript: b64(transcript), until: Date.now() + PAIR_VALID_MS });
    this.#send(id, MSG.PAIR_REVEAL, { pub: this.#identity.pub, nonce: b64(nonce), name, via: VIA });
    return { code: shortCode(transcript), model: String(answer.json.model ?? '').slice(0, 60) };
  }

  forget(id) {
    this.disconnect(id);
    this.#storage.put('agent-phones', this.#phones().filter((p) => p.id !== id));
  }

  /** Požádá klienta a chvíli počká na potvrzení. Vrací 'live', nebo 'waiting'. */
  async connect(id) {
    const phone = this.#phone(id);
    const link = this.#link(id);
    if (link?.kind === 'live') return 'live';
    if (!this.#isOnline(id)) throw new ToolError('Telefon teď není připojený k internetu nebo má klient pomoc vypnutou. Zkus to za chvíli.');

    const answered = this.#expect(id, 'accept', ASK_WAIT_MS, null);
    if (link?.kind !== 'asking' || link.until < Date.now()) {
      const ephemeral = await newEphemeral();
      const signature = await sign(this.#identity, await hash('request', unb64(phone.key), unb64(ephemeral.pub)));
      this.#setLink(id, { kind: 'asking', ephemeral, until: Date.now() + ASK_VALID_MS });
      this.#send(id, MSG.REQUEST, { eph: ephemeral.pub, sig: b64(signature) });
    }
    const answer = await answered;
    if (answer?.reason) throw new ToolError(this.#why(answer.reason));
    return answer ? 'live' : 'waiting';
  }

  disconnect(id) {
    const link = this.#link(id);
    if (link?.kind === 'live') this.#command(id, { k: 'end' }).catch(() => {});
    if (link?.kind === 'asking' || link?.kind === 'pairing') this.#send(id, MSG.CANCEL);
    this.#setLink(id, null);
  }

  /** Provede akci v telefonu a vrátí, co je potom na obrazovce. */
  async act(id, action) {
    this.#phone(id);
    if (this.#link(id)?.kind !== 'live') throw new ToolError('Telefon není připojený. Nejdřív zavolej connect.');
    const request = this.#storage.get('agent-seq') ?? 1;
    this.#storage.put('agent-seq', request + 1);
    this.#images.delete(id);
    const done = this.#expect(id, `done-${request}`, ACTION_WAIT_MS);
    await this.#command(id, { k: 'do', id: request, ...action });
    const answer = await done;
    if (answer.reason) throw new ToolError(this.#why(answer.reason));
    const image = this.#images.get(id);
    this.#images.delete(id);
    return { ...answer.json, image: image?.seq === request ? b64(image.jpeg) : undefined };
  }

  // --- Zprávy z telefonu -----------------------------------------------------------------------

  /** Zprávy jednoho telefonu se zpracují popořadě, i když šifrování běží asynchronně. */
  receive(id, bytes) {
    return this.#enqueue(id, async () => {
      try {
        await this.ready();
        await this.#handle(id, bytes);
      } catch (error) {
        console.warn('Neplatná zpráva z telefonu', String(error));
      }
    });
  }

  offline(id) {
    // Běžící spojení nechat být: po výpadku sítě pokračuje, po restartu telefon odpoví no-session.
    if (this.#link(id)?.kind !== 'live') this.#setLink(id, null);
    this.#fail(id, 'offline');
  }

  async #handle(id, bytes) {
    const link = this.#link(id);
    const body = bytes.subarray(1);
    switch (bytes[0]) {
      case MSG.PAIR_REPLY:
        return this.#settle(id, 'pair', { json: JSON.parse(text(body)) });

      case MSG.PAIR_RESULT: {
        if (link?.kind !== 'pairing' || link.until < Date.now()) return;
        const signature = unb64(JSON.parse(text(body)).sig);
        if (!(await verify(unb64(link.key), await hash('pair-ok', unb64(link.transcript)), signature))) return;
        const phone = { id, label: link.label, key: link.key };
        this.#storage.put('agent-phones', [...this.#phones().filter((p) => p.id !== id), phone]);
        return this.#setLink(id, null);
      }

      case MSG.ACCEPT: {
        if (link?.kind !== 'asking') return;
        const { eph, sig } = JSON.parse(text(body));
        const phone = this.#phone(id);
        const transcript = await hash(
          'accept', unb64(this.#identity.pub), unb64(phone.key), unb64(link.ephemeral.pub), unb64(eph));
        if (!(await verify(unb64(phone.key), transcript, unb64(sig)))) return;
        const keys = await channelKeys(link.ephemeral, unb64(eph), transcript);
        this.#setLink(id, { kind: 'live', ...keys, sent: 0, received: 0 });
        return this.#settle(id, 'accept', {});
      }

      case MSG.REJECT: {
        const { reason } = JSON.parse(text(body));
        if (link) this.#setLink(id, null);
        return this.#fail(id, reason);
      }

      case MSG.DATA: {
        if (link?.kind !== 'live' || body.length < 24 || counterOf(body) <= link.received) return;
        const plain = await open(link.receive, body);
        const current = this.#link(id);
        if (current?.receive !== link.receive) return; // mezitím skončilo
        this.#setLink(id, { ...current, received: counterOf(body) });
        if (plain[0] === INNER.FRAME) {
          const seq = new DataView(plain.buffer, plain.byteOffset).getUint32(1);
          this.#images.set(id, { seq, jpeg: plain.slice(5) });
        } else if (plain[0] === INNER.JSON) {
          const json = JSON.parse(text(plain.subarray(1)));
          if (json.k === 'done') this.#settle(id, `done-${json.id}`, { json });
          if (json.k === 'end') {
            this.#setLink(id, null);
            this.#fail(id, 'ended');
          }
        }
      }
    }
  }

  /** Ukončí všechno, co na telefon čeká. */
  #fail(id, reason) {
    for (const [key, settle] of this.#waiting) if (key.startsWith(`${id}/`)) settle({ reason });
  }

  // --- Pomocné ---------------------------------------------------------------------------------

  #phones() {
    return this.#storage.get('agent-phones') ?? [];
  }

  #phone(id) {
    const phone = this.#phones().find((p) => p.id === id);
    if (!phone) throw new ToolError('Tenhle telefon není spárovaný. Použij list_phones, případně pair_phone.');
    return phone;
  }

  #link(id) {
    return this.#storage.get(`agent-link-${id}`);
  }

  #setLink(id, link) {
    if (link) this.#storage.put(`agent-link-${id}`, link);
    else this.#storage.delete(`agent-link-${id}`);
  }

  #enqueue(id, task) {
    const next = (this.#queues.get(id) ?? Promise.resolve()).then(task);
    this.#queues.set(id, next.catch(() => {}));
    return next;
  }

  #command(id, json) {
    // Čítač se zvýší a uloží dřív, než zpráva odejde, takže se nonce nikdy neopakuje.
    const link = this.#link(id);
    const counter = link.sent + 1;
    this.#setLink(id, { ...link, sent: counter });
    return seal(link.send, counter, concat(new Uint8Array([INNER.JSON]), utf8(JSON.stringify(json))))
      .then((sealed) => this.#send(id, MSG.DATA, sealed));
  }

  #send(id, type, body = new Uint8Array()) {
    const bytes = body instanceof Uint8Array ? body : utf8(JSON.stringify(body));
    if (!this.#deliver(id, concat(new Uint8Array([type]), bytes))) this.#fail(id, 'offline');
  }

  /** Čeká na odpověď telefonu. Po vypršení vrátí `late`, pokud je zadané, jinak chybu. */
  #expect(id, kind, ms, late) {
    const key = `${id}/${kind}`;
    this.#waiting.get(key)?.({ reason: 'replaced' });
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#waiting.delete(key);
        if (late !== undefined) resolve(late);
        else reject(new ToolError('Telefon neodpověděl včas. Zkus to znovu, případně zavolej connect.'));
      }, ms);
      this.#waiting.set(key, (answer) => {
        clearTimeout(timer);
        this.#waiting.delete(key);
        resolve(answer);
      });
    });
  }

  #settle(id, kind, answer) {
    this.#waiting.get(`${id}/${kind}`)?.(answer);
  }

  #why(reason) {
    return {
      declined: 'Klient to odmítl. Neobcházej to, domluv se s technikem. Znovu to půjde za půl minuty.',
      ended: 'Klient spojení ukončil. Nepřipojuj se znovu sám, zeptej se technika.',
      busy: 'Klient právě vyřizuje jinou žádost nebo je připojený jiný technik.',
      'not-paired': 'Klient Claude odebral ze seznamu. Je potřeba nové spárování přes pair_phone.',
      'no-session': 'Spojení už neběží, telefon se nejspíš restartoval. Zavolej connect, klient ho znovu potvrdí.',
      offline: 'Telefon se odpojil. Pokud se restartuje, počkej a pak zavolej connect.',
      replaced: 'Tenhle požadavek nahradil novější.',
    }[reason] ?? 'Telefon požadavek odmítl.';
  }
}
