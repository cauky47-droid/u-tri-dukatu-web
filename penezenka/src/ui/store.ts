import { AddressBook } from '../core/keys';
import type { Secret } from '../core/vault';
import { lockDelay, open } from '../core/vault';
import { NET } from '../core/network';
import { Esplora, type Fees } from '../core/esplora';
import { balances, emptySnapshot, history, utxosOf, type Snapshot } from '../core/wallet';
import { planPayment, signPlan, type Plan } from '../core/tx';
import { makeBackup } from '../core/backup';
import { BackupApi } from '../core/remote';
import { secureStore, store } from './platform';

export type Status = 'loading' | 'onboarding' | 'locked' | 'ready';
type Persist = { xpub: string; backup?: { server: string; id: string; token: string } };

export type State = {
  status: Status;
  xpub: string;
  backup?: Persist['backup'];
  snap: Snapshot;
  secret: Secret | null;
  book: AddressBook | null;
  fails: number;
  lockedUntil: number;
  syncing: boolean;
  syncError: string | null;
  fees: Fees | null;
};

const api = new Esplora(NET.api);
let s: State = { status: 'loading', xpub: '', snap: emptySnapshot(), secret: null, book: null, fails: 0, lockedUntil: 0, syncing: false, syncError: null, fees: null };
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
const set = (p: Partial<State>) => { s = { ...s, ...p }; emit(); };

export const getState = () => s;
export const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

async function loadSnap(): Promise<Snapshot> { const raw = await store.get('snap'); if (!raw) return emptySnapshot(); try { return JSON.parse(raw); } catch { return emptySnapshot(); } }

export async function init() {
  const raw = await store.get('wallet');
  if (!raw) return set({ status: 'onboarding' });
  const p = JSON.parse(raw) as Persist;
  const snap = await loadSnap();
  set({ xpub: p.xpub, backup: p.backup, book: new AddressBook(p.xpub, NET), snap,
    fails: Number(await store.get('fails')) || 0, lockedUntil: Number(await store.get('lockedUntil')) || 0, status: 'locked' });
}

async function activate(secret: Secret, xpub: string, backup?: Persist['backup']) {
  await store.set('wallet', JSON.stringify({ xpub, backup }));
  set({ secret, xpub, backup, book: new AddressBook(xpub, NET), status: 'ready', fails: 0, lockedUntil: 0 });
  await store.set('fails', '0'); await store.set('lockedUntil', '0');
  refresh(false);
}

/** Z tajného seedu uloží na zařízení jen šifru (vault) chráněnou PINem; xpub je veřejný. */
export async function createWallet(secret: Secret, pin: string) {
  const { vault, xpub } = await makeBackup(secret, pin, NET);
  await secureStore.set('vault', JSON.stringify(vault));
  await activate(secret, xpub);
}
export const restoreWallet = createWallet;

export async function unlock(pin: string): Promise<void> {
  const wait = s.lockedUntil - Date.now();
  if (wait > 0) throw new Error(`Zkuste to za ${Math.ceil(wait / 1000)} s.`);
  const raw = await secureStore.get('vault');
  if (!raw) throw new Error('Záloha peněženky chybí.');
  try {
    const secret = await open(JSON.parse(raw), pin);
    const { xpub } = await makeBackup(secret, pin, NET);
    await activate(secret, xpub, s.backup);
  } catch {
    const fails = s.fails + 1, delay = lockDelay(fails);
    const lockedUntil = delay ? Date.now() + delay * 1000 : 0;
    set({ fails, lockedUntil });
    await store.set('fails', String(fails)); await store.set('lockedUntil', String(lockedUntil));
    throw new Error(delay ? `Nesprávný PIN. Další pokus za ${delay} s.` : 'Nesprávný PIN.');
  }
}

export function lock() { s.secret = null; set({ secret: null, status: 'locked' }); }

let timer = 0;
export async function refresh(quick = true) {
  if (s.syncing || !s.book) return;
  set({ syncing: true, syncError: null });
  try {
    const { sync } = await import('../core/wallet');
    const snap = await sync(api, s.book, s.snap, quick);
    set({ snap }); // zobrazit hned; uložení do cache je jen zrychlení příštího startu
    const json = JSON.stringify(snap);
    try { if (json.length < 2_000_000) await store.set('snap', json); else await store.del('snap'); } catch { /* plná kvóta – cache přeskočíme */ }
    api.fees().then(fees => set({ fees })).catch(() => {});
  } catch (e) { set({ syncError: (e as Error).message }); }
  finally { set({ syncing: false }); }
}
export function autoRefresh(on: boolean) { clearInterval(timer); if (on) timer = setInterval(() => refresh(true), 30_000) as unknown as number; }

export const view = () => ({
  balance: balances(s.snap),
  history: history(s.snap),
  tip: s.snap.tip,
  receiveAddress: s.book ? s.book.at(0, s.snap.nextReceive).address : '',
});

export function buildPlan(to: string, amount: bigint | 'max', feeRate: number): Plan {
  if (!s.book) throw new Error('Peněženka není připravená.');
  return planPayment({ coins: utxosOf(s.snap), to, amount, feeRate, changeIndex: s.snap.nextChange, book: s.book, net: NET });
}

/** Podepíše a odešle schválený návrh. Privátní klíč se odvodí až tady a hned se zahodí. */
export async function confirmSend(plan: Plan): Promise<string> {
  if (!s.secret || !s.book) throw new Error('Peněženka je zamčená.');
  const { accountFromMnemonic } = await import('../core/keys');
  const acc = accountFromMnemonic(s.secret.mnemonic, s.secret.kind, NET);
  try {
    const signed = await signPlan(plan, acc, s.book, NET, id => api.txHex(id));
    await api.broadcast(signed.hex, signed.txid);
    await refresh(true);
    return signed.txid;
  } finally { acc.wipePrivateData(); }
}

/** Zapne cloudovou zálohu: na server jde jen šifra pod heslem a xpub. */
export async function enableBackup(server: string, backupPassword: string, label: string) {
  if (!s.secret) throw new Error('Peněženka je zamčená.');
  const { newCredentials } = await import('../core/remote');
  const creds = s.backup ?? { server, ...newCredentials() };
  const { vault, xpub } = await makeBackup(s.secret, backupPassword, NET);
  await new BackupApi(server).put(creds.id, creds.token, { xpub, label, vault });
  const backup = { server, id: creds.id, token: creds.token };
  await store.set('wallet', JSON.stringify({ xpub: s.xpub, backup }));
  set({ backup });
}

export async function wipe() {
  await store.del('wallet'); await store.del('snap'); await secureStore.del('vault');
  await store.del('fails'); await store.del('lockedUntil');
  s = { status: 'onboarding', xpub: '', snap: emptySnapshot(), secret: null, book: null, fails: 0, lockedUntil: 0, syncing: false, syncError: null, fees: null };
  emit();
}
