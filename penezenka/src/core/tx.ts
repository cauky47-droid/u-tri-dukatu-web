import { selectUTXO, Transaction } from '@scure/btc-signer';
import { hex } from '@scure/base';
import type { HDKey } from '@scure/bip32';
import type { Net } from './network';
import type { AddressBook, Chain } from './keys';
import { isSpendable, type HistoryTx, type Snapshot, type Utxo } from './wallet';
import { scriptFor } from './address';

const RBF = 0xfffffffd;
export class SpendError extends Error {}

type Coin = Pick<Utxo, 'txid' | 'vout' | 'value' | 'chain' | 'index'>;
type Out = { address: string; amount: bigint; change: boolean };
/** Neutajený návrh platby. Ukazuje se ke kontrole a podepisuje se přesně to, co uživatel viděl. */
export type Plan = { coins: Coin[]; outputs: Out[]; to: string; amount: bigint; fee: bigint; vsize: number; total: bigint; replaces?: string };

/** Nejmenší smysluplný výstup podle typu adresy (pravidlo dust relay, 3 sat/vB). */
export function dustLimit(script: Uint8Array): bigint {
  const witness = script.length >= 4 && script.length <= 42 && (script[0] === 0 || (script[0] >= 0x51 && script[0] <= 0x60)) && script[1] === script.length - 2;
  return BigInt((8 + 1 + script.length + (witness ? 67 : 148)) * 3);
}

export function planPayment(o: { coins: Utxo[]; to: string; amount: bigint | 'max'; feeRate: number; changeIndex: number; book: AddressBook; net: Net }): Plan {
  const { book, net } = o;
  if (!Number.isInteger(o.feeRate) || o.feeRate < 1 || o.feeRate > 1000) throw new SpendError('Poplatek musí být 1 až 1000 sat/vB.');
  const coins = o.coins.filter(isSpendable);
  if (!coins.length) throw new SpendError('V peněžence nejsou žádné potvrzené peníze.');
  const dust = dustLimit(scriptFor(o.to, net));
  if (o.amount !== 'max' && o.amount < dust) throw new SpendError(`Nejmenší částka na tuto adresu je ${dust} sat.`);
  const change = book.at(1, o.changeIndex).address, max = o.amount === 'max';
  const sum = coins.reduce((a, c) => a + BigInt(c.value), 0n);
  if (!max && (o.amount as bigint) > sum) throw new SpendError('Na tolik v peněžence není dost peněz.');

  const inputs = coins.map(c => ({ txid: hex.decode(c.txid), index: c.vout, sequence: RBF, witnessUtxo: { amount: BigInt(c.value), script: book.at(c.chain, c.index).script } }));
  let sel: ReturnType<typeof selectUTXO>;
  try {
    sel = selectUTXO(inputs, max ? [] : [{ address: o.to, amount: o.amount as bigint }], max ? 'all' : 'default',
      { feePerByte: BigInt(o.feeRate), changeAddress: max ? o.to : change, network: net.btc, createTx: true, bip69: true, allowLegacyWitnessUtxo: true });
  } catch { sel = undefined; }
  if (!sel?.tx || (max && !sel.change)) throw new SpendError('Na částku i s poplatkem v peněžence není dost peněz.');

  const tx = sel.tx, picked: Coin[] = [], outputs: Out[] = [];
  for (let i = 0; i < tx.inputsLength; i++) {
    const inp = tx.getInput(i), id = hex.encode(inp.txid!);
    picked.push(coins.find(c => c.txid === id && c.vout === inp.index)!);
  }
  for (let i = 0; i < tx.outputsLength; i++) {
    const address = tx.getOutputAddress(i, net.btc)!;
    outputs.push({ address, amount: tx.getOutput(i).amount!, change: !max && address === change });
  }
  return finish(picked, outputs, o.to, Math.ceil(sel.weight / 4));
}

function finish(coins: Coin[], outputs: Out[], to: string, vsize: number, replaces?: string): Plan {
  const inSum = coins.reduce((a, c) => a + BigInt(c.value), 0n), outSum = outputs.reduce((a, x) => a + x.amount, 0n);
  const amount = outputs.filter(x => !x.change).reduce((a, x) => a + x.amount, 0n), fee = inSum - outSum;
  if (fee <= 0n) throw new SpendError('Poplatek nevyšel správně, platba nebyla vytvořena.');
  return { coins, outputs, to, amount, fee, vsize, total: amount + fee, replaces };
}

/** Zrychlení (RBF): stejné vstupy i příjemce, vyšší poplatek se vezme z drobných. */
export function planBump(t: HistoryTx, feeRate: number, snap: Snapshot): Plan {
  if (!t.replaceable) throw new SpendError('Tuhle platbu už nejde zrychlit.');
  const coins: Coin[] = t.raw.vin.map(i => {
    const a = snap.addrs[i.prevout!.scriptpubkey_address!];
    return { txid: i.txid, vout: i.vout, value: i.prevout!.value, chain: a.chain, index: a.index };
  });
  const outputs: Out[] = t.raw.vout.map(o => {
    if (!o.scriptpubkey_address) throw new SpendError('Tuhle platbu nejde zrychlit.');
    return { address: o.scriptpubkey_address, amount: BigInt(o.value), change: snap.addrs[o.scriptpubkey_address]?.chain === 1 };
  });
  const change = outputs.find(o => o.change);
  if (!change) throw new SpendError('Platba nemá drobné zpět, ze kterých by šel vyšší poplatek zaplatit.');
  const fee = BigInt(Math.ceil(feeRate * t.vsize)), min = BigInt(t.fee + t.vsize);
  if (fee < min) throw new SpendError(`Nový poplatek musí být aspoň ${Math.ceil(Number(min) / t.vsize)} sat/vB.`);
  change.amount -= fee - BigInt(t.fee);
  if (change.amount < 294n) throw new SpendError('Na vyšší poplatek nezbývá dost drobných.');
  return finish(coins, outputs, outputs.find(o => !o.change)?.address ?? change.address, t.vsize, t.txid);
}

/**
 * Podepíše schválený návrh. Předchozí transakce se stahují celé a knihovna ověří jejich hash,
 * takže server nemůže nalhat hodnotu vstupu a vylákat přemrštěný poplatek.
 */
export async function signPlan(plan: Plan, acc: HDKey, book: AddressBook, net: Net, fetchHex: (txid: string) => Promise<string>) {
  const ids = [...new Set(plan.coins.map(c => c.txid))];
  const prev = new Map(await Promise.all(ids.map(async id => {
    const raw = hex.decode((await fetchHex(id)).trim());
    const t = Transaction.fromRaw(raw, { allowUnknownOutputs: true, allowUnknownInputs: true, disableScriptCheck: true });
    if (t.id !== id) throw new SpendError('Server poslal nesprávná data. Platba nebyla podepsána.');
    return [id, { raw, t }] as const;
  })));

  const tx = new Transaction();
  for (const c of plan.coins) {
    const own = book.at(c.chain, c.index), p = prev.get(c.txid)!, out = c.vout < p.t.outputsLength ? p.t.getOutput(c.vout) : undefined;
    if (!out || out.amount !== BigInt(c.value) || !out.script || hex.encode(out.script) !== hex.encode(own.script))
      throw new SpendError('Server poslal nesprávná data. Platba nebyla podepsána.');
    tx.addInput({ txid: c.txid, index: c.vout, sequence: RBF, nonWitnessUtxo: p.raw, witnessUtxo: { amount: out.amount, script: own.script } });
  }
  for (const o of plan.outputs) tx.addOutputAddress(o.address, o.amount, net.btc);
  plan.coins.forEach((c, i) => {
    const k = acc.deriveChild(c.chain as Chain).deriveChild(c.index);
    try { if (!tx.signIdx(k.privateKey!, i)) throw new SpendError('Podpis se nezdařil.'); } finally { k.wipePrivateData(); }
  });
  tx.finalize();
  if (tx.fee !== plan.fee) throw new SpendError('Poplatek nesouhlasí s náhledem. Platba nebyla podepsána.');
  return { hex: tx.hex, txid: tx.id, vsize: tx.vsize };
}
