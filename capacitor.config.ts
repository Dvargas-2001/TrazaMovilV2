import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.trazamovil.v2',
  appName: 'TrazaMovilV2',
  webDir: 'www/browser',
  plugins: {
    CapacitorHttp: {
      enabled: true
    },
    Geolocation: {
      androidExtraPermissions: ['ACCESS_BACKGROUND_LOCATION']
    }
  }
};

export default config;