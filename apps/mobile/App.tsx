import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { t } from '@pawpulse/core';
import { PaywallModal } from './src/components/PaywallModal';
import { AppProvider, useApp } from './src/context/AppContext';
import { HealthScreen } from './src/screens/HealthScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { OnboardingFlow } from './src/screens/OnboardingFlow';
import { PackSettingsScreen } from './src/screens/PackSettingsScreen';
import { ToolkitScreen } from './src/screens/ToolkitScreen';
import { COLORS, RADII, SHADOWS } from './src/theme/tokens';

export type TabKey = 'home' | 'toolkit' | 'health' | 'pack';

const TAB_ITEMS: Array<{
  key: TabKey;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconActive: React.ComponentProps<typeof Ionicons>['name'];
  labelKey: 'nav.home' | 'nav.toolkit' | 'nav.health' | 'nav.pack';
}> = [
  { key: 'home', icon: 'paw-outline', iconActive: 'paw', labelKey: 'nav.home' },
  { key: 'toolkit', icon: 'walk-outline', iconActive: 'walk', labelKey: 'nav.toolkit' },
  { key: 'health', icon: 'heart-outline', iconActive: 'heart', labelKey: 'nav.health' },
  { key: 'pack', icon: 'people-outline', iconActive: 'people', labelKey: 'nav.pack' },
];

const RootShell: React.FC = () => {
  const {
    hydrated,
    state,
    toastMessage,
    showPaywallModal,
    setShowPaywallModal,
    buySubscriptionPlan,
    restoreUserPurchases,
    toggleSandboxPro,
  } = useApp();

  const [activeTab, setActiveTab] = useState<TabKey>('home');

  if (!hydrated) {
    return (
      <View style={styles.splash}>
        <Text style={styles.splashEmoji}>🐾</Text>
        <ActivityIndicator color={COLORS.pine} size="large" />
      </View>
    );
  }

  if (!state.onboardingCompleted) {
    return (
      <>
        <StatusBar style="dark" />
        <OnboardingFlow />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />

      <View style={styles.body}>
        {activeTab === 'home' && <HomeScreen onNavigateTab={setActiveTab} />}
        {activeTab === 'toolkit' && <ToolkitScreen />}
        {activeTab === 'health' && <HealthScreen />}
        {activeTab === 'pack' && <PackSettingsScreen />}
      </View>

      {/* Live Toast Pill */}
      {toastMessage && (
        <View style={[styles.toastWrap, SHADOWS.floating]} pointerEvents="none">
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Tactile Warm Editorial Bottom Tab Bar */}
      <SafeAreaView edges={['bottom']} style={styles.tabBarSafe}>
        <View style={[styles.tabBar, SHADOWS.card]}>
          {TAB_ITEMS.map((item) => {
            const focused = activeTab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setActiveTab(item.key)}
                style={[styles.tabBtn, focused && styles.tabBtnFocused]}
              >
                <Ionicons
                  name={focused ? item.iconActive : item.icon}
                  size={21}
                  color={focused ? COLORS.oatmeal : COLORS.pineMuted}
                />
                <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>
                  {t(state.locale, item.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>

      <PaywallModal
        visible={showPaywallModal}
        onClose={() => setShowPaywallModal(false)}
        locale={state.locale}
        isPro={state.isPro}
        onPurchase={buySubscriptionPlan}
        onRestore={restoreUserPurchases}
        onToggleSandbox={toggleSandboxPro}
      />
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.oatmeal,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  splashEmoji: {
    fontSize: 48,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.oatmeal,
  },
  body: {
    flex: 1,
  },
  toastWrap: {
    position: 'absolute',
    bottom: 88,
    alignSelf: 'center',
    backgroundColor: COLORS.pine,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    maxWidth: '90%',
  },
  toastText: {
    color: COLORS.oatmeal,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  tabBarSafe: {
    backgroundColor: COLORS.oatmeal,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 6,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: RADII.lg,
    gap: 3,
  },
  tabBtnFocused: {
    backgroundColor: COLORS.pine,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.pineMuted,
  },
  tabLabelFocused: {
    color: COLORS.oatmeal,
  },
});
