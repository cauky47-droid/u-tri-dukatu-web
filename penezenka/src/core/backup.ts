import { accountFromMnemonic, accountXpub } from './keys';
import { BACKUP, open, seal, type Secret, type Vault } from './vault';
import type { Net } from './network';
import { BackupApi, type BackupRecord } from './remote';

/** Z tajného seedu připraví to, co smí na web: šifru (vault) + veřejný xpub. Heslo nikdy neodchází. */
export async function makeBackup(secret: Secret, password: string, net: Net): Promise<{ vault: Vault; xpub: string }> {
  const acc = accountFromMnemonic(secret.mnemonic, secret.kind, net);
  const xpub = accountXpub(acc);
  acc.wipePrivateData();
  return { vault: await seal(secret, password, BACKUP), xpub };
}

export async function uploadBackup(api: BackupApi, id: string, token: string, secret: Secret, password: string, label: string, net: Net) {
  const { vault, xpub } = await makeBackup(secret, password, net);
  return api.put(id, token, { xpub, label, vault });
}

/** Stáhne a rozšifruje zálohu. Bez správného hesla vrací chybu, server o heslu nic neví. */
export async function restoreBackup(api: BackupApi, id: string, token: string, password: string): Promise<{ secret: Secret; record: BackupRecord }> {
  const record = await api.get(id, token);
  const secret = await open(record.vault, password, BACKUP);
  return { secret, record };
}
