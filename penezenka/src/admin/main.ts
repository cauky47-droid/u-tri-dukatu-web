import { AddressBook } from '../core/keys';
import { NET } from '../core/network';
import { Esplora } from '../core/esplora';
import { balances, emptySnapshot, sync } from '../core/wallet';
import { formatAmount } from '../core/amount';
import { BackupApi, type AdminEntry } from '../core/remote';

/**
 * Watch-only přehled pro správce. Z uložených veřejných klíčů (xpub) spočítá zůstatky testerů.
 * Nikdy nepracuje se seedem ani privátním klíčem – jen čte z veřejného blockchainu.
 */
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const fmt = (s: bigint) => formatAmount(s, 'BTC') + ' ' + (NET.test ? 'tBTC' : 'BTC');
const when = (t: number | null) => t ? new Date(t * 1000).toLocaleString('cs-CZ') : '—';
const KEY = 'truhla-admin';

type Saved = { server: string; token: string };
const load = (): Saved | null => { try { return JSON.parse(sessionStorage.getItem(KEY) || ''); } catch { return null; } };

function row(e: AdminEntry) {
  const tr = document.createElement('tr');
  tr.innerHTML = `<td>${esc(e.label || '(bez názvu)')}</td>
    <td class="num" data-bal>…</td><td class="num" data-tx>…</td>
    <td class="mono">${esc(e.xpub.slice(0, 12))}…${esc(e.xpub.slice(-6))}</td>
    <td>${when(e.backupUpdated)}</td>`;
  return tr;
}
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

async function refresh(saved: Saved) {
  const status = $('#status'), tbody = $('#rows');
  status.textContent = 'Načítám seznam…'; tbody.innerHTML = '';
  let list: AdminEntry[];
  try { list = await new BackupApi(saved.server).adminList(saved.token); }
  catch (err) { status.textContent = '⚠ ' + (err as Error).message; return; }
  $('#count').textContent = String(list.length);
  const api = new Esplora(NET.api);
  let total = 0n, done = 0;
  status.textContent = `Počítám zůstatky (0/${list.length})…`;
  for (const e of list) {
    const tr = row(e); tbody.appendChild(tr);
    try {
      const book = new AddressBook(e.xpub, NET);
      const snap = await sync(api, book, emptySnapshot(), false);
      const b = balances(snap); total += b.spendable + b.pending;
      tr.querySelector('[data-bal]')!.textContent = fmt(b.spendable) + (b.pending ? ` (+${fmt(b.pending)} čeká)` : '');
      tr.querySelector('[data-tx]')!.textContent = String(Object.values(snap.txs).length);
    } catch (err) { tr.querySelector('[data-bal]')!.textContent = '⚠ ' + (err as Error).message; }
    status.textContent = `Počítám zůstatky (${++done}/${list.length})…`;
  }
  $('#total').textContent = fmt(total);
  status.textContent = `Hotovo · ${new Date().toLocaleTimeString('cs-CZ')}`;
}

function start() {
  $('#net').textContent = NET.label;
  const saved = load();
  if (saved) { $<HTMLInputElement>('#server').value = saved.server; $<HTMLInputElement>('#token').value = saved.token; }
  $('#login').addEventListener('submit', ev => {
    ev.preventDefault();
    const server = $<HTMLInputElement>('#server').value.trim(), token = $<HTMLInputElement>('#token').value.trim();
    if (!server || !token) return;
    const s = { server, token }; sessionStorage.setItem(KEY, JSON.stringify(s));
    $('#panel').hidden = false; refresh(s);
  });
  $('#logout').addEventListener('click', () => { sessionStorage.removeItem(KEY); location.reload(); });
  $('#reload').addEventListener('click', () => { const s = load(); if (s) refresh(s); });
  if (saved) { $('#panel').hidden = false; refresh(saved); }
}
start();
