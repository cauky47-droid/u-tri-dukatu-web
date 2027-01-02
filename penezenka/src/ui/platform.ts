import { Capacitor } from '@capacitor/core';

const native = Capacitor.isNativePlatform();

/** Trvalé úložiště. Citlivé (šifra seedu) jde na Androidu do Keystore (SecureStorage), jinak do localStorage. */
export const store = {
  async get(key: string): Promise<string | null> {
    if (!native) return localStorage.getItem(key);
    const { Preferences } = await import('@capacitor/preferences');
    return (await Preferences.get({ key })).value;
  },
  async set(key: string, value: string) {
    if (!native) { localStorage.setItem(key, value); return; }
    const { Preferences } = await import('@capacitor/preferences');
    await Preferences.set({ key, value });
  },
  async del(key: string) {
    if (!native) { localStorage.removeItem(key); return; }
    const { Preferences } = await import('@capacitor/preferences');
    await Preferences.remove({ key });
  },
};

export const secureStore = {
  async get(key: string): Promise<string | null> {
    if (!native) return localStorage.getItem('sec:' + key);
    const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
    return (await SecureStorage.getItem(key)) as string | null;
  },
  async set(key: string, value: string) {
    if (!native) { localStorage.setItem('sec:' + key, value); return; }
    const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
    await SecureStorage.setItem(key, value);
  },
  async del(key: string) {
    if (!native) { localStorage.removeItem('sec:' + key); return; }
    const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
    await SecureStorage.removeItem(key);
  },
};

export async function copy(text: string) {
  if (native) { const { Clipboard } = await import('@capacitor/clipboard'); await Clipboard.write({ string: text }); return; }
  await navigator.clipboard?.writeText(text);
}

export async function openUrl(url: string) {
  if (native) { const { App } = await import('@capacitor/app'); await App.exitApp; }
  window.open(url, '_blank', 'noopener');
}

/** Biometrické odemčení, pokud je na zařízení k dispozici. Na webu se tváří jako nedostupné. */
export const biometry = {
  async available(): Promise<boolean> {
    if (!native) return false;
    try { const { BiometricAuth } = await import('@aparajita/capacitor-biometric-auth'); return (await BiometricAuth.checkBiometry()).isAvailable; }
    catch { return false; }
  },
  async verify(reason: string): Promise<boolean> {
    if (!native) return false;
    try { const { BiometricAuth } = await import('@aparajita/capacitor-biometric-auth'); await BiometricAuth.authenticate({ reason, androidTitle: 'Odemknout peněženku', allowDeviceCredential: true }); return true; }
    catch { return false; }
  },
};

export const isNative = native;
