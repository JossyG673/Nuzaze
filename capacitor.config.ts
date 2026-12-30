import type { CapacitorConfig } from '@capacitor/cli';

/**
 * NUZAZE Android shell.
 *
 * The existing Vite build is packaged inside a Capacitor WebView. The app keeps
 * working fully offline; its encrypted vault stays inside the Android WebView's
 * IndexedDB, which is private to the app sandbox.
 *
 * Build: `npm run android:sync` then `cd android && ./gradlew assembleDebug`.
 * A ready-made CI workflow exists at `.github/workflows/android.yml`.
 */
const config: CapacitorConfig = {
  appId: 'et.nuzaze.app',
  appName: 'ኑዛዜ',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F0E2',
  },
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
  },
};

export default config;
