import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.conneural.chromaflow',
  appName: 'Chroma Flow',
  webDir: 'dist',
  android: {
    backgroundColor: '#F7F8FA',
  },
  plugins: {
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#F7F8FA',
    },
  },
};

export default config;
