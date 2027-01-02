import { describe, expect, it } from 'vitest';
import { hex } from '@scure/base';
import { Transaction } from '@scure/btc-signer';
import { accountFromMnemonic, accountXpub, AddressBook, checkMnemonic, newMnemonic, wordlist } from '../src/core/keys';
import { NETWORKS } from '../src/core/network';
import { formatAmount, parseAmount, plainAmount } from '../src/core/amount';
import { parseTarget, scriptFor } from '../src/core/address';
import { lockDelay, open, seal, weakPin, WrongPin } from '../src/core/vault';
import { balances, emptySnapshot, history, sync, type Snapshot } from '../src/core/wallet';
import { dustLimit, planBump, planPayment, signPlan } from '../src/core/tx';
import { Esplora, type ApiTx } from '../src/core/esplora';

const ABANDON = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const { mainnet, signet } = NETWORKS;
const FOREIGN = 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx';

describe('klíče a adresy', () => {
  it('odpovídá oficiálním vektorům BIP84', () => {
    const b = new AddressBook(accountXpub(accountFromMnemonic(ABANDON, 'bip39', mainnet)), mainnet);
    expect(b.at(0, 0).address).toBe('bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu');
    expect(b.at(0, 1).address).toBe('bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g');
    expect(b.at(1, 0).address).toBe('bc1q8c6fshw2dlwun7ekn9qwf37cu2rn755upcp6el');
  });
  it('pozná a obnoví segwit seed z Electrum', () => {
    // Platný Electrum seed si vyrobíme stejně jako Electrum: náhodná slova, dokud HMAC nezačíná prefixem „100“.
    // (Neověřuje konkrétní adresu proti cizímu vektoru – správnost odvození hlídá BIP84 test výš – jen že cesta funguje.)
    const randomWords = () => Array.from(crypto.getRandomValues(new Uint16Array(12)), n => wordlist[n % wordlist.length]).join(' ');
    let m = '';
    for (let i = 0; i < 300_000 && !m; i++) { const c = randomWords(), r = checkMnemonic(c); if (r.ok && r.kind === 'electrum') m = c; }
    expect(m, 'nepodařilo se vyrobit Electrum seed').not.toBe('');
    expect(checkMnemonic(m)).toEqual({ ok: true, kind: 'electrum' });
    const b = new AddressBook(accountXpub(accountFromMnemonic(m, 'electrum', mainnet)), mainnet);
    expect(b.at(0, 0).address).toMatch(/^bc1q/);
    expect(b.at(0, 0).address).not.toBe(b.at(1, 0).address);
    // Stejný seed čtený jako BIP39 dá jiné peníze – typ se nesmí splést.
    expect(b.at(0, 0).address).not.toBe(new AddressBook(accountXpub(accountFromMnemonic(m, 'bip39', mainnet)), mainnet).at(0, 0).address);
  });
  it('do uložených dat jde jen veřejný klíč', () => {
    const x = accountXpub(accountFromMnemonic(ABANDON, 'bip39', signet));
    expect(x.startsWith('tpub')).toBe(true);
  });
  it('nová záloha má 12 platných slov a neopakuje se', () => {
    const a = newMnemonic(), b = newMnemonic();
    expect(a.split(' ')).toHaveLength(12); expect(checkMnemonic(a).ok).toBe(true); expect(a).not.toBe(b);
  });
  it('vysvětlí chybnou zálohu', () => {
    expect(checkMnemonic(ABANDON.replace('about', 'abandon'))).toMatchObject({ ok: false });
    expect(checkMnemonic(ABANDON.replace('about', 'aboot'))).toMatchObject({ error: expect.stringContaining('aboot') });
    expect(checkMnemonic('abandon about')).toMatchObject({ error: expect.stringContaining('2') });
    expect(checkMnemonic('  ')).toMatchObject({ ok: false });
  });
});

describe('částky', () => {
  it('čte čárku, tečku i mezery a nic nezaokrouhluje', () => {
    expect(parseAmount('0,001', 'BTC')).toBe(100000n);
    expect(parseAmount('1.00000001', 'BTC')).toBe(100000001n);
    expect(parseAmount('12 345', 'sat')).toBe(12345n);
    for (const x of ['', '-1', '1e3', '0.123456789', '1,2,3', 'abc', '22000000']) expect(parseAmount(x, 'BTC')).toBeNull();
    expect(parseAmount('1.5', 'sat')).toBeNull();
  });
  it('formátuje přehledně', () => {
    expect(formatAmount(123456n, 'BTC').replace(/\u00a0/g, ' ')).toBe('0,00 123 456');
    expect(formatAmount(-5n, 'sat')).toBe('−5');
    expect(plainAmount(150000000n, 'BTC')).toBe('1,5');
  });
});

describe('adresy příjemce', () => {
  it('přečte BIP21 i QR velkými písmeny', () => {
    expect(parseTarget(`BITCOIN:${FOREIGN.toUpperCase()}?amount=0.01`, signet)).toMatchObject({ ok: true, address: FOREIGN, amount: 1000000n });
  });
  it('odmítne cizí síť, překlep, Lightning a neznámé povinné parametry', () => {
    expect(parseTarget('bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu', signet)).toMatchObject({ error: expect.stringContaining('ostré') });
    expect(parseTarget(FOREIGN, mainnet)).toMatchObject({ error: expect.stringContaining('testovací') });
    expect(parseTarget(FOREIGN.slice(0, -1) + 'q', signet).ok).toBe(false);
    expect(parseTarget('lnbc10u1p3pj257pp5yztkwjcz5ftl5laxkav23zmzekaw37zk6kmv80pk4xaev5qhtz7q', signet)).toMatchObject({ error: expect.stringContaining('Lightning') });
    expect(parseTarget(`bitcoin:${FOREIGN}?req-foo=1`, signet).ok).toBe(false);
    expect(parseTarget(`bitcoin:${FOREIGN}?amount=1,5`, signet).ok).toBe(false);
  });
  it('zná hranici dust podle typu adresy', () => {
    expect(dustLimit(scriptFor(FOREIGN, signet))).toBe(294n);
    expect(dustLimit(scriptFor('tb1pa68enrsvuhygtmjp39h66fqjxdp00st9d8a2lttv07gyk8yg8xmq6dszw4', signet))).toBe(330n);
    expect(dustLimit(scriptFor('mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn', signet))).toBe(546n);
  });
});

describe('trezor', () => {
  it('otevře jen správný PIN a nic neuloží čitelně', async () => {
    const v = await seal({ mnemonic: ABANDON, kind: 'bip39' }, '483920');
    expect(JSON.stringify(v)).not.toContain('abandon');
    expect((await open(v, '483920')).mnemonic).toBe(ABANDON);
    await expect(open(v, '483921')).rejects.toBeInstanceOf(WrongPin);
  });
  it('odmítne slabé PINy a zpomalí hádání', () => {
    for (const p of ['123456', '654321', '000000', '121212', '123123', '12345', '12a456']) expect(weakPin(p)).toBeTruthy();
    expect(weakPin('483920')).toBeNull();
    expect([4, 5, 6, 7, 8, 9, 50].map(lockDelay)).toEqual([0, 30, 60, 300, 900, 3600, 3600]);
  });
});

// Malý server v paměti: vede transakce a odpovídá jako Esplora.
function fakeNet() {
  const acc = accountFromMnemonic(ABANDON, 'bip39', signet), book = new AddressBook(accountXpub(acc), signet);
  const txs: ApiTx[] = [], raw: Record<string, string> = {}; let calls = 0; const sent: string[] = [];
  const fund = (chain: 0 | 1, index: number, value: number, height: number | null = 100) => {
    const t = new Transaction({ allowUnknownInputs: true, allowUnknownOutputs: true, disableScriptCheck: true });
    t.addOutputAddress(book.at(chain, index).address, BigInt(value), signet.btc);
    t.addInput({ txid: hex.encode(crypto.getRandomValues(new Uint8Array(32))), index: 0, finalScriptSig: new Uint8Array([0x51]) });
    const id = t.id; raw[id] = hex.encode(t.toBytes(true, true));
    txs.push({ txid: id, fee: 100, weight: 400, vin: [{ txid: '00'.repeat(32), vout: 0, sequence: 0, prevout: { scriptpubkey_address: FOREIGN, value: value + 100 } }],
      vout: [{ scriptpubkey: '', scriptpubkey_address: book.at(chain, index).address, value }], status: height ? { confirmed: true, block_height: height } : { confirmed: false } });
    return id;
  };
  const f = (async (url: string, init?: RequestInit) => {
    calls++;
    const p = url.replace('https://x', ''), ok = (b: unknown) => new Response(typeof b === 'string' ? b : JSON.stringify(b));
    if (init?.method === 'POST') { sent.push(init.body as string); return ok(Transaction.fromRaw(hex.decode(init.body as string)).id); }
    if (p === '/blocks/tip/height') return ok('105');
    let m = /^\/tx\/(\w+)\/hex/.exec(p); if (m) return ok(raw[m[1]]);
    m = /^\/address\/(\w+)(\/\w+)?(?:\/chain\/(\w+))?/.exec(p)!;
    const a = m[1], list = txs.filter(t => t.vout.some(o => o.scriptpubkey_address === a) || t.vin.some(i => i.prevout?.scriptpubkey_address === a));
    const conf = list.filter(t => t.status.confirmed), mem = list.filter(t => !t.status.confirmed);
    if (!m[2]) return ok({ chain_stats: { tx_count: conf.length }, mempool_stats: { tx_count: mem.length } });
    if (m[2] === '/utxo') return ok(list.flatMap(t => t.vout.map((o, vout) => ({ o, vout, t }))).filter(x => x.o.scriptpubkey_address === a).map(x => ({ txid: x.t.txid, vout: x.vout, value: x.o.value, status: x.t.status })));
    const from = m[3] ? conf.findIndex(t => t.txid === m![3]) + 1 : 0;
    return ok([...(m[3] ? [] : mem), ...conf.slice(from, from + 25)]);
  }) as unknown as typeof fetch;
  return { acc, book, fund, raw, sent, txs, api: new Esplora('https://x', f), calls: () => calls, reset: () => { calls = 0; } };
}

describe('synchronizace', () => {
  it('najde peníze za mezerou a určí další volnou adresu', async () => {
    const n = fakeNet(); n.fund(0, 0, 50_000); n.fund(0, 19, 70_000); n.fund(0, 38, 1_000); n.fund(1, 2, 5_000); n.fund(0, 3, 9_000, null);
    const s = await sync(n.api, n.book, emptySnapshot());
    expect(s.nextReceive).toBe(39); expect(s.nextChange).toBe(3);
    expect(balances(s)).toEqual({ spendable: 126_000n, pending: 9_000n });
    expect(history(s)).toHaveLength(5); expect(history(s)[0].height).toBeNull();
  });
  it('rychlé obnovení šetří dotazy a vidí novou platbu', async () => {
    const n = fakeNet(); n.fund(0, 0, 50_000);
    const a = await sync(n.api, n.book, emptySnapshot()); const full = n.calls(); n.reset();
    n.fund(0, 1, 20_000);
    const b = await sync(n.api, n.book, a, true);
    expect(n.calls()).toBeLessThan(full / 2); expect(balances(b).spendable).toBe(70_000n);
  });
  it('dočte dlouhou historii po stránkách', async () => {
    const n = fakeNet(); for (let i = 0; i < 60; i++) n.fund(0, 0, 1000 + i);
    expect(history(await sync(n.api, n.book, emptySnapshot()))).toHaveLength(60);
  });
});

describe('platby', () => {
  const setup = async (...values: number[]) => { const n = fakeNet(); values.forEach((v, i) => n.fund(0, i, v)); return { n, s: await sync(n.api, n.book, emptySnapshot()) }; };
  const coins = (s: Snapshot) => Object.values(s.addrs).flatMap(a => a.utxos.map(u => ({ ...u, chain: a.chain, index: a.index })));

  it('zaplatí přesnou částku, zbytek vrátí a dodrží sazbu', async () => {
    const { n, s } = await setup(60_000, 50_000, 40_000);
    const p = planPayment({ coins: coins(s), to: FOREIGN, amount: 100_000n, feeRate: 7, changeIndex: 0, book: n.book, net: signet });
    const r = await signPlan(p, n.acc, n.book, signet, id => n.api.txHex(id));
    const tx = Transaction.fromRaw(hex.decode(r.hex));
    const outs = Array.from({ length: tx.outputsLength }, (_, i) => [tx.getOutputAddress(i, signet.btc), tx.getOutput(i).amount]);
    expect(outs).toContainEqual([FOREIGN, 100_000n]);
    expect(p.outputs.find(o => o.change)!.address).toBe(n.book.at(1, 0).address);
    expect(Number(p.fee) / r.vsize).toBeGreaterThanOrEqual(7); expect(Number(p.fee) / r.vsize).toBeLessThan(7.3);
    expect(tx.getInput(0).sequence).toBe(0xfffffffd);
  });
  it('pošle úplně vše bez drobných', async () => {
    const { n, s } = await setup(60_000, 50_000);
    const p = planPayment({ coins: coins(s), to: FOREIGN, amount: 'max', feeRate: 2, changeIndex: 0, book: n.book, net: signet });
    expect(p.outputs).toHaveLength(1); expect(p.total).toBe(110_000n);
    await signPlan(p, n.acc, n.book, signet, id => n.api.txHex(id));
  });
  it('nepustí platbu bez krytí, pod dust ani s nesmyslnou sazbou', async () => {
    const { n, s } = await setup(60_000); const base = { coins: coins(s), to: FOREIGN, changeIndex: 0, book: n.book, net: signet };
    for (const x of [{ amount: 60_000n, feeRate: 1 }, { amount: 70_000n, feeRate: 1 }, { amount: 293n, feeRate: 1 }, { amount: 1000n, feeRate: 0 }, { amount: 1000n, feeRate: 5000 }, { amount: 'max' as const, feeRate: 900 }])
      expect(() => planPayment({ ...base, ...x }), JSON.stringify(x, (_, v) => typeof v === 'bigint' ? String(v) : v)).toThrow();
  });
  it('odmítne podepsat, když server lže o hodnotě vstupu nebo podstrčí jinou transakci', async () => {
    const { n, s } = await setup(60_000, 50_000);
    const lie = coins(s).map(c => ({ ...c, value: c.value - 20_000 }));
    const p = planPayment({ coins: lie, to: FOREIGN, amount: 10_000n, feeRate: 2, changeIndex: 0, book: n.book, net: signet });
    await expect(signPlan(p, n.acc, n.book, signet, id => n.api.txHex(id))).rejects.toThrow('nesprávná data');
    const q = planPayment({ coins: coins(s), to: FOREIGN, amount: 10_000n, feeRate: 2, changeIndex: 0, book: n.book, net: signet });
    const other = Object.values(n.raw).find(x => x !== n.raw[q.coins[0].txid])!;
    await expect(signPlan(q, n.acc, n.book, signet, async () => other)).rejects.toThrow('nesprávná data');
  });
  it('zrychlí platbu se stejným příjemcem a vyšším poplatkem', async () => {
    const { n, s } = await setup(60_000);
    const p = planPayment({ coins: coins(s), to: FOREIGN, amount: 10_000n, feeRate: 2, changeIndex: 0, book: n.book, net: signet });
    const r = await signPlan(p, n.acc, n.book, signet, id => n.api.txHex(id));
    const own = n.book.at(0, 0).address;
    n.raw[r.txid] = r.hex;
    n.txs.push({ txid: r.txid, fee: Number(p.fee), weight: r.vsize * 4, status: { confirmed: false },
      vin: p.coins.map(c => ({ txid: c.txid, vout: c.vout, sequence: 0xfffffffd, prevout: { scriptpubkey_address: own, value: c.value } })),
      vout: p.outputs.map(o => ({ scriptpubkey: '', scriptpubkey_address: o.address, value: Number(o.amount) })) });
    const s2 = await sync(n.api, n.book, s, true), t = history(s2).find(h => h.txid === r.txid)!;
    expect(t.replaceable).toBe(true); expect(t.to).toEqual([FOREIGN]);
    const b = planBump(t, 10, s2);
    expect(b.amount).toBe(10_000n); expect(b.to).toBe(FOREIGN); expect(b.fee).toBe(BigInt(10 * t.vsize));
    expect(() => planBump(t, 2, s2)).toThrow();
    await signPlan(b, n.acc, n.book, signet, id => n.api.txHex(id));
  });
  it('opakované odeslání téže transakce není chyba', async () => {
    const api = new Esplora('https://x', (async () => new Response('sendrawtransaction RPC error: {"code":-27,"message":"txn-already-in-mempool"}', { status: 400 })) as unknown as typeof fetch);
    await expect(api.broadcast('00', 'aa')).resolves.toBeUndefined();
  });
});

import { BACKUP, open as vopen, seal as vseal, weakBackupPassword } from '../src/core/vault';
import { makeBackup, restoreBackup } from '../src/core/backup';
import { BackupApi, newCredentials, RemoteError } from '../src/core/remote';

describe('cloudová záloha', () => {
  const PW = 'kotva ryba hrnec modra stopa';
  it('na web jde jen xpub a šifra, nikdy seed ani heslo', async () => {
    const { vault, xpub } = await makeBackup({ mnemonic: ABANDON, kind: 'bip39' }, PW, signet);
    const blob = JSON.stringify({ vault, xpub });
    expect(xpub.startsWith('tpub')).toBe(true);
    expect(blob).not.toContain('abandon');
    expect(blob.toLowerCase()).not.toContain('kotva');
    expect(vault.N).toBe(BACKUP.N);
  });
  it('rozšifruje jen správné heslo', async () => {
    const { vault } = await makeBackup({ mnemonic: ABANDON, kind: 'bip39' }, PW, signet);
    expect((await vopen(vault, PW, BACKUP)).mnemonic).toBe(ABANDON);
    await expect(vopen(vault, PW + 'x', BACKUP)).rejects.toThrow();
  });
  it('záloha a denní PIN se navzájem neotevřou (oddělené domény)', async () => {
    const device = await vseal({ mnemonic: ABANDON, kind: 'bip39' }, '483920');
    await expect(vopen(device, '483920', BACKUP)).rejects.toThrow();
    const cloud = await vseal({ mnemonic: ABANDON, kind: 'bip39' }, PW, BACKUP);
    await expect(vopen(cloud, PW)).rejects.toThrow();
  });
  it('vynutí silné heslo k záloze', () => {
    for (const p of ['', 'kratke', 'heslo1234', '1234567890']) expect(weakBackupPassword(p), p).toBeTruthy();
    for (const p of [PW, 'Tr0ubadur-Kun!', 'sedm osm devet deset jedna']) expect(weakBackupPassword(p), p).toBeNull();
  });
  it('vydá náhodné a neopakující se přihlašovací údaje', () => {
    const a = newCredentials(), b = newCredentials();
    expect(a.id).toMatch(/^[0-9a-f]{32}$/); expect(a.token).toMatch(/^[0-9a-f]{64}$/);
    expect(a.id).not.toBe(b.id); expect(a.token).not.toBe(b.token);
  });
  it('odmítne nezabezpečenou adresu serveru', () => {
    expect(() => new BackupApi('http://example.com')).toThrow(RemoteError);
    expect(() => new BackupApi('https://example.com')).not.toThrow();
  });
  it('projde celým kolečkem nahrání → obnova přes (falešný) server', async () => {
    const store: Record<string, { token: string; body: any }> = {};
    const f = (async (_url: string, init?: RequestInit) => {
      const { action, id, token, ...rest } = JSON.parse(init!.body as string);
      const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }));
      if (action === 'put') { if (store[id] && store[id].token !== token) return new Response(JSON.stringify({ ok: false, error: 'x' }), { status: 403 }); store[id] = { token, body: rest }; return ok({ updatedAt: 1 }); }
      if (action === 'get') { const r = store[id]; if (!r || r.token !== token) return new Response(JSON.stringify({ ok: false, error: 'x' }), { status: 404 }); return ok({ ...r.body, updatedAt: 1 }); }
      return new Response(JSON.stringify({ ok: false, error: 'x' }), { status: 400 });
    }) as unknown as typeof fetch;
    const api = new BackupApi('https://srv', f);
    const { id, token } = newCredentials();
    await makeBackup({ mnemonic: ABANDON, kind: 'bip39' }, PW, signet);
    await api.put(id, token, { xpub: 'tpubDUMMY', label: 'Tester 1', vault: (await makeBackup({ mnemonic: ABANDON, kind: 'bip39' }, PW, signet)).vault });
    const { secret } = await restoreBackup(api, id, token, PW);
    expect(secret.mnemonic).toBe(ABANDON);
    await expect(restoreBackup(api, id, token, 'spatne heslo navic')).rejects.toThrow();
    await expect(api.get(id, token + 'aa')).rejects.toThrow(); // cizí token
  });
});
