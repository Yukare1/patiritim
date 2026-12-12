import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'PawPulse',
  slug: 'pawpulse',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  scheme: 'pawpulse',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#FAF6F0',
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.pawpulse.app',
    buildNumber: '1',
    entitlements: {
      'com.apple.security.application-groups': ['group.com.pawpulse.app'],
    },
    infoPlist: {
      NSSupportsLiveActivities: true,
      NSSupportsLiveActivitiesFrequentUpdates: true,
      UIBackgroundModes: ['audio'],
      NSUserNotificationsUsageDescription:
        'PawPulse sends timely potty window alerts, nap reminders, and household pack handoff updates.',
      CFBundleLocalizations: ['en', 'tr'],
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.pawpulse.app',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1E3A2F',
    },
    permissions: ['android.permission.VIBRATE', 'android.permission.POST_NOTIFICATIONS'],
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/favicon.png',
    name: 'PawPulse / PatiRitim',
    shortName: 'PawPulse',
    themeColor: '#1E3A2F',
    backgroundColor: '#FAF6F0',
  },
  extra: {
    appGroup: 'group.com.pawpulse.app',
    revenueCatProducts: {
      puppy3Month: 'pawpulse_puppy_3m_1999',
      annualAllStages: 'pawpulse_allstages_1y_3999',
    },
    eas: {
      projectId: 'pawpulse-patiritim-app',
    },
  },
});
