import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import * as S from './store';
import { NET } from '../core/network';
import { formatAmount, parseAmount, plainAmount, type Unit } from '../core/amount';
import { parseTarget, paymentUri } from '../core/address';
import { checkMnemonic, newMnemonic, type SeedKind } from '../core/keys';
import { weakPin, weakBackupPassword } from '../core/vault';
import { confirmations, type HistoryTx } from '../core/wallet';
import type { Plan } from '../core/tx';
import { restoreBackup } from '../core/backup';
import { BackupApi, newCredentials } from '../core/remote';
import { copy, openUrl } from './platform';
import { qrSvg } from './qr';

const COIN = NET.test ? 'tBTC' : 'BTC';
const fmt = (sats: bigint, u: Unit = 'BTC') => formatAmount(sats, u);
const useStore = () => { const [, f] = useState(0); useEffect(() => S.subscribe(() => f(x => x + 1)), []); return S.getState(); };

/* ---------- sdílené ---------- */
function Copyable({ text, children }: { text: string; children: ComponentChildren }) {
  const [done, setDone] = useState(false);
  return <button class="btn sec sm" onClick={async () => { await copy(text); setDone(true); setTimeout(() => setDone(false), 1400); }}>{done ? '✓ Zkopírováno' : children}</button>;
}

/* ---------- PIN ---------- */
function PinPad({ value, onKey }: { value: string; onKey: (d: string) => void }) {
  return <div>
    <div class="pins">{[0, 1, 2, 3, 4, 5].map(i => <i class={i < value.length ? 'f' : ''} key={i} />)}</div>
    <div class="keys">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => <button key={d} onClick={() => onKey(d)}>{d}</button>)}
      <button class="blank" />
      <button onClick={() => onKey('0')}>0</button>
      <button onClick={() => onKey('<')}>⌫</button>
    </div>
  </div>;
}

/* ---------- onboarding ---------- */
function Onboarding() {
  const [step, setStep] = useState<'welcome' | 'show' | 'confirm' | 'restore' | 'cloud' | 'pin'>('welcome');
  const [mnemonic, setMnemonic] = useState('');
  const [kind, setKind] = useState<SeedKind>('bip39');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const startCreate = () => { setMnemonic(newMnemonic()); setKind('bip39'); setSaved(false); setStep('show'); };
  const words = mnemonic ? mnemonic.split(' ') : [];

  if (step === 'welcome') return <div class="center col">
    <div style="text-align:center">
      <div class="chip acc" style="margin-bottom:14px">{NET.test ? 'testovací síť' : 'Bitcoin'}</div>
      <h1 style="font-size:30px">Truhla</h1>
      <p class="muted">Nekustodiální bitcoinová peněženka. Klíče zůstávají jen ve tvém telefonu.</p>
    </div>
    <div class="col" style="margin-top:20px">
      <button class="btn" onClick={startCreate}>Vytvořit novou peněženku</button>
      <button class="btn sec" onClick={() => { setMnemonic(''); setErr(''); setStep('restore'); }}>Obnovit ze zálohy</button>
      <button class="btn ghost" onClick={() => setStep('cloud')}>Obnovit z cloudu</button>
    </div>
  </div>;

  if (step === 'show') return <div class="scroll col">
    <h2>Záloha peněženky</h2>
    <div class="banner warn">Zapiš si těchto 12 slov na papír a ulož bezpečně. Kdo je má, má tvoje peníze. Nefoť je a neposílej nikam.</div>
    <div class="words">{words.map((w, i) => <div class="word" key={i}><i>{i + 1}</i>{w}</div>)}</div>
    <label class="row small" style="gap:10px; align-items:flex-start"><input type="checkbox" style="width:auto;margin-top:3px" checked={saved} onChange={e => setSaved((e.target as HTMLInputElement).checked)} />Slova jsem si opsal a uložil na bezpečné místo.</label>
    <button class="btn" disabled={!saved} onClick={() => setStep('confirm')}>Pokračovat</button>
    <button class="btn ghost" onClick={() => setStep('welcome')}>Zpět</button>
  </div>;

  if (step === 'confirm') return <ConfirmWords words={words} onOk={() => setStep('pin')} onBack={() => setStep('show')} />;

  if (step === 'restore') {
    const chk = checkMnemonic(mnemonic);
    return <div class="scroll col">
      <h2>Obnovit ze zálohy</h2>
      <p class="muted small">Zadej 12 nebo 24 slov oddělených mezerou. Rozeznáme zálohu z této peněženky i z Electrum.</p>
      <textarea rows={4} placeholder="slovo1 slovo2 …" value={mnemonic} onInput={e => setMnemonic((e.target as HTMLTextAreaElement).value)} />
      {mnemonic.trim() && (chk.ok
        ? <div class="small ok">✓ Platná záloha{chk.kind === 'electrum' ? ' (Electrum)' : ''}.</div>
        : <div class="err small">{chk.error}</div>)}
      <button class="btn" disabled={!chk.ok} onClick={() => { if (chk.ok) { setKind(chk.kind); setStep('pin'); } }}>Pokračovat</button>
      <button class="btn ghost" onClick={() => setStep('welcome')}>Zpět</button>
    </div>;
  }

  if (step === 'cloud') return <CloudRestore busy={busy} setBusy={setBusy} err={err} setErr={setErr}
    onRestored={(m, k) => { setMnemonic(m); setKind(k); setStep('pin'); }} onBack={() => setStep('welcome')} />;

  // pin
  return <SetPin busy={busy} err={err} onDone={async pin => {
    setBusy(true); setErr('');
    try { await S.createWallet({ mnemonic, kind }, pin); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }} onBack={() => setStep(mnemonic && kind ? 'welcome' : 'welcome')} />;
}

function ConfirmWords({ words, onOk, onBack }: { words: string[]; onOk: () => void; onBack: () => void }) {
  const picks = useMemo(() => { const idx = [...words.keys()].sort(() => Math.random() - 0.5).slice(0, 2).sort((a, b) => a - b); return idx; }, [words]);
  const [a, setA] = useState(''); const [b, setB] = useState('');
  const ok = a.trim().toLowerCase() === words[picks[0]] && b.trim().toLowerCase() === words[picks[1]];
  return <div class="scroll col">
    <h2>Kontrola zálohy</h2>
    <p class="muted small">Opiš prosím následující slova, ať víme, že je máš uložená.</p>
    <div><label class="label">Slovo č. {picks[0] + 1}</label><input value={a} onInput={e => setA((e.target as HTMLInputElement).value)} autocapitalize="none" /></div>
    <div><label class="label">Slovo č. {picks[1] + 1}</label><input value={b} onInput={e => setB((e.target as HTMLInputElement).value)} autocapitalize="none" /></div>
    <button class="btn" disabled={!ok} onClick={onOk}>Pokračovat</button>
    <button class="btn ghost" onClick={onBack}>Zpět na slova</button>
  </div>;
}

function SetPin({ onDone, onBack, busy, err }: { onDone: (pin: string) => void; onBack: () => void; busy: boolean; err: string }) {
  const [first, setFirst] = useState(''); const [pin, setPin] = useState(''); const [msg, setMsg] = useState('');
  const key = (d: string) => {
    if (busy) return;
    setPin(p => {
      let n = d === '<' ? p.slice(0, -1) : (p.length < 6 ? p + d : p);
      if (n.length === 6) {
        if (!first) { const w = weakPin(n); if (w) { setMsg(w); return ''; } setFirst(n); setMsg('Zadej PIN ještě jednou pro potvrzení.'); return ''; }
        if (n !== first) { setMsg('PINy se neshodují, zkus to znovu.'); setFirst(''); return ''; }
        onDone(n);
      }
      return n;
    });
  };
  return <div class="center">
    <h2 style="text-align:center">{first ? 'Potvrď PIN' : 'Zvol PIN'}</h2>
    <p class="muted small" style="text-align:center">Šestimístný PIN chrání peněženku v telefonu.</p>
    {busy ? <div class="spin" style="margin:30px auto" /> : <PinPad value={pin} onKey={key} />}
    {(msg || err) && <p class={'small ' + (err ? 'err' : 'muted')} style="text-align:center">{err || msg}</p>}
    {!busy && <button class="btn ghost" onClick={onBack}>Zpět</button>}
  </div>;
}

function CloudRestore({ onRestored, onBack, busy, setBusy, err, setErr }: { onRestored: (m: string, k: SeedKind) => void; onBack: () => void; busy: boolean; setBusy: (b: boolean) => void; err: string; setErr: (e: string) => void }) {
  const [server, setServer] = useState(''); const [id, setId] = useState(''); const [token, setToken] = useState(''); const [pw, setPw] = useState('');
  const go = async () => {
    setBusy(true); setErr('');
    try { const { secret } = await restoreBackup(new BackupApi(server.trim()), id.trim(), token.trim(), pw); onRestored(secret.mnemonic, secret.kind); }
    catch (e) { setErr((e as Error).message || 'Obnova se nezdařila.'); }
    finally { setBusy(false); }
  };
  return <div class="scroll col">
    <h2>Obnovit z cloudu</h2>
    <p class="muted small">Zadej údaje zálohy a heslo, kterým jsi ji zašifroval. Heslo se nikam neposílá, šifra se otevře až v telefonu.</p>
    <div><label class="label">Adresa serveru</label><input value={server} onInput={e => setServer((e.target as HTMLInputElement).value)} placeholder="https://…" /></div>
    <div><label class="label">ID zálohy</label><input value={id} onInput={e => setId((e.target as HTMLInputElement).value)} class="mono" /></div>
    <div><label class="label">Token</label><input value={token} onInput={e => setToken((e.target as HTMLInputElement).value)} type="password" /></div>
    <div><label class="label">Heslo k záloze</label><input value={pw} onInput={e => setPw((e.target as HTMLInputElement).value)} type="password" /></div>
    {err && <div class="err small">{err}</div>}
    <button class="btn" disabled={busy || !server || !id || !token || !pw} onClick={go}>{busy ? 'Obnovuji…' : 'Obnovit'}</button>
    <button class="btn ghost" onClick={onBack}>Zpět</button>
  </div>;
}

/* ---------- lock ---------- */
function Lock() {
  const st = useStore();
  const [pin, setPin] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((st.lockedUntil - Date.now()) / 1000))), 300);
    return () => clearInterval(t);
  }, [st.lockedUntil]);
  const key = (d: string) => {
    if (busy || left > 0) return;
    setErr('');
    setPin(p => {
      const n = d === '<' ? p.slice(0, -1) : (p.length < 6 ? p + d : p);
      if (n.length === 6) { setBusy(true); S.unlock(n).catch(e => { setErr((e as Error).message); }).finally(() => { setBusy(false); setPin(''); }); }
      return n;
    });
  };
  return <div class="center">
    <h2 style="text-align:center">Odemknout</h2>
    <p class="muted small" style="text-align:center">Zadej PIN peněženky.</p>
    {busy ? <div class="spin" style="margin:30px auto" /> : <PinPad value={pin} onKey={key} />}
    {left > 0 && <p class="err small" style="text-align:center">Zkuste to za {left} s.</p>}
    {err && left === 0 && <p class="err small" style="text-align:center">{err}</p>}
  </div>;
}

/* ---------- hlavní ---------- */
function Topbar({ title }: { title: string }) {
  const st = useStore();
  const cls = st.syncing ? 'sync' : st.syncError ? 'err' : '';
  return <div class="top"><h1>{title}</h1><span class="sp" /><span class={'dot ' + cls} />
    <button class="btn ghost sm" onClick={() => S.refresh(false)} disabled={st.syncing}>↻</button></div>;
}

function Home() {
  const st = useStore();
  const v = S.view();
  return <>
    <Topbar title="Truhla" />
    <div class="scroll">
      <div class="bal">
        <div><span class="amt num">{fmt(v.balance.spendable)}</span> <span class="unit">{COIN}</span></div>
        {v.balance.pending > 0n && <div class="sub">+ {fmt(v.balance.pending)} {COIN} čeká na potvrzení</div>}
      </div>
      {st.syncError && <div class="banner err" style="margin-bottom:14px">{st.syncError} <button class="btn ghost sm" onClick={() => S.refresh(false)}>Zkusit znovu</button></div>}
      <h3 style="margin:8px 0 4px">Pohyby</h3>
      {v.history.length === 0
        ? <div class="empty">{st.syncing ? 'Načítám…' : 'Zatím žádné transakce. Přijmi první platbu na záložce Přijmout.'}</div>
        : <div class="card" style="padding:4px 14px">{v.history.map(t => <TxRow key={t.txid} t={t} tip={v.tip} />)}</div>}
    </div>
  </>;
}

function TxRow({ t, tip }: { t: HistoryTx; tip: number }) {
  const c = confirmations(t.height, tip);
  const state = c === 0 ? 'čeká' : c < 6 ? `${c}/6 potvrzení` : 'potvrzeno';
  return <button class="tx" style="width:100%;background:0;text-align:left" onClick={() => openUrl(NET.explorer + t.txid)}>
    <span class={'ic ' + (t.outgoing ? 'out' : 'in')}>{t.outgoing ? '↑' : '↓'}</span>
    <div class="grow"><b>{t.outgoing ? 'Odesláno' : 'Přijato'}</b><div class="meta">{state}{t.replaceable ? ' · lze zrychlit' : ''}</div></div>
    <div class="val"><b class={t.outgoing ? '' : 'ok'}>{t.net > 0 ? '+' : ''}{fmt(BigInt(t.net))}</b><div class="meta">{COIN}</div></div>
  </button>;
}

function Receive() {
  const st = useStore();
  const addr = S.view().receiveAddress;
  const [amt, setAmt] = useState('');
  const sats = amt.trim() ? parseAmount(amt, 'BTC') : 0n;
  const uri = useMemo(() => addr ? paymentUri(addr, sats && sats > 0n ? sats : undefined) : '', [addr, amt]);
  if (!addr) return <><Topbar title="Přijmout" /><div class="center"><div class="spin" /></div></>;
  return <><Topbar title="Přijmout" /><div class="scroll col" style="align-items:center">
    <div class="qr" dangerouslySetInnerHTML={{ __html: qrSvg(uri) }} />
    <div class="addr" style="width:100%">{addr}</div>
    <div class="row" style="width:100%"><Copyable text={addr}>Kopírovat adresu</Copyable><Copyable text={uri}>Kopírovat odkaz</Copyable></div>
    <div style="width:100%"><label class="label">Volitelná částka ({COIN})</label>
      <input inputMode="decimal" placeholder="např. 0,001" value={amt} onInput={e => setAmt((e.target as HTMLInputElement).value)} />
      {amt.trim() && sats === null && <div class="err small" style="margin-top:6px">Neplatná částka.</div>}</div>
    <p class="muted small" style="text-align:center">Adresa se po přijetí platby sama změní. {st.syncing ? 'Aktualizuji…' : ''}</p>
  </div></>;
}

function Send() {
  const st = useStore();
  const [to, setTo] = useState(''); const [amt, setAmt] = useState(''); const [unit, setUnit] = useState<Unit>('BTC');
  const [max, setMax] = useState(false);
  const [feeRate, setFeeRate] = useState(0);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => { if (st.fees && !feeRate) setFeeRate(st.fees.normal); }, [st.fees]);
  const target = to.trim() ? parseTarget(to, NET) : null;
  const sats = max ? 'max' as const : (amt.trim() ? parseAmount(amt, unit) : null);
  const addrErr = target && !target.ok ? target.error : '';
  useEffect(() => { if (target?.ok && target.amount && !amt) { setAmt(plainAmount(target.amount, unit)); } }, [to]);

  const review = () => {
    setErr('');
    try {
      if (!target?.ok) throw new Error('Zadej platnou adresu.');
      if (sats !== 'max' && (sats === null || sats <= 0n)) throw new Error('Zadej platnou částku.');
      setPlan(S.buildPlan(target.address, sats, feeRate));
    } catch (e) { setErr((e as Error).message); }
  };
  const confirm = async () => {
    if (!plan) return; setBusy(true); setErr('');
    try { const id = await S.confirmSend(plan); setSent(id); setPlan(null); setTo(''); setAmt(''); setMax(false); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };

  if (sent) return <><Topbar title="Odeslat" /><div class="center col" style="text-align:center">
    <div style="font-size:48px">✓</div><h2>Odesláno</h2>
    <p class="muted small wrap mono">{sent}</p>
    <button class="btn sec" onClick={() => openUrl(NET.explorer + sent)}>Zobrazit v prohlížeči bloků</button>
    <button class="btn" onClick={() => setSent(null)}>Hotovo</button>
  </div></>;

  return <><Topbar title="Odeslat" /><div class="scroll col">
    <div><label class="label">Adresa příjemce</label>
      <textarea rows={2} value={to} onInput={e => setTo((e.target as HTMLTextAreaElement).value)} placeholder={(NET.test ? 'tb1…' : 'bc1…') + ' nebo bitcoin:…'} />
      {addrErr && <div class="err small" style="margin-top:6px">{addrErr}</div>}</div>
    <div><div class="row"><label class="label grow">Částka</label>
      <button class="chip" onClick={() => setUnit(unit === 'BTC' ? 'sat' : 'BTC')}>{unit === 'BTC' ? COIN : 'sat'}</button>
      <button class={'chip ' + (max ? 'acc' : '')} onClick={() => setMax(m => !m)}>Vše</button></div>
      <input inputMode="decimal" disabled={max} value={max ? 'vše, co v peněžence zbude' : amt} onInput={e => setAmt((e.target as HTMLInputElement).value)} placeholder={unit === 'BTC' ? '0,001' : '100000'} />
      {!max && amt.trim() && sats === null && <div class="err small" style="margin-top:6px">Neplatná částka.</div>}</div>
    <div><label class="label">Poplatek (rychlost potvrzení)</label>
      {st.fees ? <div class="fees">
        {([['slow', 'Pomalu', st.fees.slow], ['normal', 'Běžně', st.fees.normal], ['fast', 'Rychle', st.fees.fast]] as const).map(([, lbl, r]) =>
          <button class={'fee ' + (feeRate === r ? 'on' : '')} key={lbl} onClick={() => setFeeRate(r)}><b>{lbl}</b><span>{r} sat/vB</span></button>)}
      </div> : <div class="muted small">Načítám poplatky…</div>}</div>
    {err && <div class="err small">{err}</div>}
    <button class="btn" disabled={!target?.ok || busy} onClick={review}>Zkontrolovat platbu</button>
    {plan && <ReviewSheet plan={plan} busy={busy} onConfirm={confirm} onClose={() => setPlan(null)} />}
  </div></>;
}

function ReviewSheet({ plan, onConfirm, onClose, busy }: { plan: Plan; onConfirm: () => void; onClose: () => void; busy: boolean }) {
  return <div class="sheet" onClick={onClose}><div class="inner" onClick={e => e.stopPropagation()}>
    <h2 style="margin-bottom:8px">Zkontroluj platbu</h2>
    <p class="muted small">Podepíše se přesně to, co vidíš tady.</p>
    <div style="margin:14px 0">
      <div class="kv"><span class="k">Komu</span><span class="v mono small wrap">{plan.to}</span></div>
      <div class="kv"><span class="k">Částka</span><span class="v">{fmt(plan.amount)} {COIN}</span></div>
      <div class="kv"><span class="k">Poplatek</span><span class="v">{fmt(plan.fee)} {COIN} <span class="muted small">({plan.vsize} vB)</span></span></div>
      <div class="kv"><span class="k">Celkem z peněženky</span><span class="v"><b>{fmt(plan.total)} {COIN}</b></span></div>
    </div>
    <button class="btn" disabled={busy} onClick={onConfirm}>{busy ? 'Odesílám…' : 'Potvrdit a odeslat'}</button>
    <button class="btn ghost" disabled={busy} onClick={onClose}>Zrušit</button>
  </div></div>;
}

function Settings() {
  const st = useStore();
  const [sheet, setSheet] = useState<'backup' | 'wipe' | null>(null);
  return <><Topbar title="Nastavení" /><div class="scroll col">
    <div class="card col">
      <div class="row"><span class="grow muted">Síť</span><b>{NET.label}</b></div>
      <div class="row"><span class="grow muted">Cloudová záloha</span><b class={st.backup ? 'ok' : 'muted'}>{st.backup ? 'zapnutá' : 'vypnutá'}</b></div>
      <div class="row"><span class="grow muted">Veřejný klíč účtu</span></div>
      <div class="addr mono small">{st.xpub}</div>
      <Copyable text={st.xpub}>Kopírovat xpub (pro watch-only)</Copyable>
    </div>
    <button class="btn sec" onClick={() => setSheet('backup')}>{st.backup ? 'Aktualizovat cloudovou zálohu' : 'Zapnout cloudovou zálohu'}</button>
    <button class="btn sec" onClick={() => S.lock()}>Zamknout</button>
    <button class="btn danger" onClick={() => setSheet('wipe')}>Odstranit peněženku z telefonu</button>
    <p class="muted small">Seed ani heslo nikdy neopustí telefon v čitelné podobě. Na web jde jen šifra a veřejný klíč.</p>
    {sheet === 'backup' && <BackupSheet onClose={() => setSheet(null)} />}
    {sheet === 'wipe' && <WipeSheet onClose={() => setSheet(null)} />}
  </div></>;
}

function BackupSheet({ onClose }: { onClose: () => void }) {
  const st = useStore();
  const [server, setServer] = useState(st.backup?.server ?? ''); const [pw, setPw] = useState(''); const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  const [creds] = useState(() => st.backup ?? newCredentials());
  const weak = pw ? weakBackupPassword(pw) : '';
  const go = async () => {
    setBusy(true); setErr('');
    try { await S.enableBackup(server.trim(), pw, label.trim() || 'Moje peněženka'); setOk(true); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };
  return <div class="sheet" onClick={onClose}><div class="inner" onClick={e => e.stopPropagation()}>
    <h2>Cloudová záloha</h2>
    <p class="muted small">Na server se uloží jen šifra seedu a veřejný klíč. Heslo si zapiš — bez něj zálohu nikdo (ani ty) neotevře.</p>
    {ok ? <div class="col" style="margin-top:12px">
      <div class="banner warn">Záloha nahrána. Ulož si tyto údaje pro obnovu na jiném telefonu:</div>
      <div class="kv"><span class="k">ID</span><span class="v mono small wrap">{'id' in creds ? creds.id : ''}</span></div>
      <Copyable text={'token' in creds ? creds.token : ''}>Kopírovat token</Copyable>
      <button class="btn" onClick={onClose}>Hotovo</button>
    </div> : <div class="col" style="margin-top:12px">
      <div><label class="label">Adresa serveru</label><input value={server} onInput={e => setServer((e.target as HTMLInputElement).value)} placeholder="https://tvujweb.cz/penezenka" /></div>
      <div><label class="label">Název (pro přehled správce)</label><input value={label} onInput={e => setLabel((e.target as HTMLInputElement).value)} placeholder="např. Honza – telefon" /></div>
      <div><label class="label">Heslo k záloze (min. 10 znaků)</label><input type="password" value={pw} onInput={e => setPw((e.target as HTMLInputElement).value)} />
        {weak && <div class="err small" style="margin-top:6px">{weak}</div>}</div>
      {err && <div class="err small">{err}</div>}
      <button class="btn" disabled={busy || !server || !!weak || !pw} onClick={go}>{busy ? 'Nahrávám…' : 'Nahrát zálohu'}</button>
      <button class="btn ghost" onClick={onClose}>Zrušit</button>
    </div>}
  </div></div>;
}

function WipeSheet({ onClose }: { onClose: () => void }) {
  return <div class="sheet" onClick={onClose}><div class="inner" onClick={e => e.stopPropagation()}>
    <h2>Odstranit peněženku?</h2>
    <p class="muted small">Z telefonu se smaže šifra seedu. Bez zálohy (12 slov nebo cloud) se k penězům už nedostaneš. Pokračuj jen když máš zálohu.</p>
    <button class="btn danger" style="margin-top:12px" onClick={() => S.wipe()}>Ano, odstranit</button>
    <button class="btn ghost" onClick={onClose}>Zrušit</button>
  </div></div>;
}

function Main() {
  const [tab, setTab] = useState<'home' | 'receive' | 'send' | 'settings'>('home');
  useEffect(() => { S.autoRefresh(true); return () => S.autoRefresh(false); }, []);
  const Screen = { home: Home, receive: Receive, send: Send, settings: Settings }[tab];
  return <><Screen />
    <nav class="tabs">
      {([['home', '₿', 'Peníze'], ['receive', '↓', 'Přijmout'], ['send', '↑', 'Odeslat'], ['settings', '⚙', 'Nastavení']] as const).map(([k, g, l]) =>
        <button key={k} class={tab === k ? 'on' : ''} onClick={() => setTab(k as typeof tab)}><span class="gl">{g}</span>{l}</button>)}
    </nav>
  </>;
}

export function App() {
  const st = useStore();
  const started = useRef(false);
  useEffect(() => { if (!started.current) { started.current = true; S.init(); } }, []);
  if (st.status === 'loading') return <div class="center"><div class="spin" /></div>;
  if (st.status === 'onboarding') return <Onboarding />;
  if (st.status === 'locked') return <Lock />;
  return <Main />;
}
