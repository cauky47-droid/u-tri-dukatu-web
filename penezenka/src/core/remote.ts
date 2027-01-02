import type { Vault } from './vault';
import { OfflineError } from './esplora';

/** Klient zálohovacího serveru (PHP). Posílá jen šifru seedu a veřejný klíč účtu (xpub). */
export type BackupRecord = { xpub: string; label: string; vault: Vault; updatedAt: number };
export type AdminEntry = { id: string; label: string; xpub: string; backupUpdated: number | null; createdAt: number };

export class RemoteError extends Error {}
const ID_RE = /^[0-9a-f]{32}$/; // 16 bajtů

export function newCredentials() {
  const b = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2, '0')).join('');
  return { id: b(16), token: b(32) }; // id 128 b, token 256 b
}

export class BackupApi {
  constructor(public base: string, private f: typeof fetch = (...a) => fetch(...a)) {
    if (!/^https:\/\//.test(base) && !/^http:\/\/(localhost|127\.)/.test(base)) throw new RemoteError('Adresa serveru musí začínat https://');
  }

  private async call<T>(action: string, body: object): Promise<T> {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20_000);
    let r: Response, text: string;
    try { r = await this.f(this.base.replace(/\/$/, '') + '/api.php', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...body }), signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); text = await r.text(); }
    catch { throw new OfflineError(); }
    finally { clearTimeout(t); }
    let data: { ok?: boolean; error?: string; data?: T };
    try { data = JSON.parse(text); } catch { throw new RemoteError(`Server vrátil neočekávanou odpověď (${r.status}).`); }
    if (!r.ok || !data.ok) throw new RemoteError(data.error || `Server vrátil chybu ${r.status}.`);
    return data.data as T;
  }

  /** Nahraje/aktualizuje zálohu. Token zná jen majitel, na serveru je jen jeho otisk. */
  put(id: string, token: string, rec: { xpub: string; label: string; vault: Vault }) {
    if (!ID_RE.test(id) || token.length < 32) throw new RemoteError('Neplatné přihlašovací údaje zálohy.');
    return this.call<{ updatedAt: number }>('put', { id, token, xpub: rec.xpub, label: rec.label.slice(0, 80), vault: rec.vault });
  }
  get(id: string, token: string) { return this.call<BackupRecord>('get', { id, token }); }
  remove(id: string, token: string) { return this.call<{ removed: boolean }>('remove', { id, token }); }

  /** Jen pro správce. Vrací xpub a metadata testerů pro watch-only přehled – nikdy ne šifru seedu. */
  adminList(adminToken: string) { return this.call<AdminEntry[]>('adminList', { admin: adminToken }); }
}
