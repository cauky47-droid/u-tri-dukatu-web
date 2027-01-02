import { NETWORK, TEST_NETWORK } from '@scure/btc-signer';

export type NetworkId = 'signet' | 'mainnet';

export const NETWORKS = {
  signet: {
    id: 'signet' as NetworkId, label: 'Testovací síť (signet)', test: true, btc: TEST_NETWORK, coin: 1,
    versions: { private: 0x04358394, public: 0x043587cf },
    api: 'https://mempool.space/signet/api', explorer: 'https://mempool.space/signet/tx/',
  },
  mainnet: {
    id: 'mainnet' as NetworkId, label: 'Bitcoin', test: false, btc: NETWORK, coin: 0,
    versions: { private: 0x0488ade4, public: 0x0488b21e },
    api: 'https://mempool.space/api', explorer: 'https://mempool.space/tx/',
  },
};
export type Net = (typeof NETWORKS)[NetworkId];

/** Síť se volí při sestavení (VITE_NETWORK), ne v aplikaci – nejde ji omylem přepnout. */
export const NET: Net = NETWORKS[import.meta.env?.VITE_NETWORK === 'mainnet' ? 'mainnet' : 'signet'];
