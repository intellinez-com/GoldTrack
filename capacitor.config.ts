import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize } from '@capacitor/keyboard';

const config: CapacitorConfig = {
  appId: 'com.goldtrack.app',
  appName: 'GoldTrack',
  webDir: 'dist',
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0b1222',
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      resizeOnFullScreen: true,
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#0b1222',
      showSpinner: true,
      spinnerColor: '#f59e0b',
      androidScaleType: 'CENTER_CROP',
    },
    GoogleAuth: {
      scopes: ['profile', 'email'],
      serverClientId: '813856483122-u6vicf1it1ksnjlk67q8a7pu8b3d9j6l.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    },
  },
  // Uncomment below for live-reload during development:
  // server: {
  //   url: 'http://YOUR_LOCAL_IP:3001',
  //   cleartext: true,
  // },
};

export default config;
