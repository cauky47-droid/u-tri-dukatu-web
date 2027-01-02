import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cz.truhla.penezenka',
  appName: 'Truhla',
  webDir: 'dist',
  android: { backgroundColor: '#0e1116' },
  server: { androidScheme: 'https' },
};
export default config;
