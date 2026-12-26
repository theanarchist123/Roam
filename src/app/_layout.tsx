import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AccountProvider } from '@/state/account';
import { useAnalyticsIdentity } from '@/state/analytics';
import { CatalogProvider } from '@/state/catalog';
import { LocalProvider, useLocal } from '@/state/local';
import { color, font, layout } from '@/theme';
import { useReducedMotion } from '@/ui/use-motion';
import { StateMessage } from '@/ui/base';

function Navigation() {
  const { ready } = useLocal();
  const reduced = useReducedMotion();
  useAnalyticsIdentity();
  if (!ready) return <Loading />;
  return <Stack screenOptions={{ headerShown: false, animation: reduced ? 'none' : 'slide_from_right', contentStyle: styles.surface }} />;
}

function Loading() {
  return <View style={styles.loading}><ActivityIndicator size="large" color={color.purple} /></View>;
}

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    [font.regular]: require('../../assets/fonts/PlusJakartaSans-Regular.ttf'),
    [font.medium]: require('../../assets/fonts/PlusJakartaSans-Medium.ttf'),
    [font.semibold]: require('../../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
    [font.bold]: require('../../assets/fonts/PlusJakartaSans-Bold.ttf'),
  });

  if (!fontsReady && !fontError) return <Loading />;
  if (fontError) return <View style={styles.loading}><StateMessage icon="alert-circle-outline" title="Roam could not start" message="The app fonts could not load. Reopen Roam to try again." /></View>;

  return (
    <LocalProvider>
      <AccountProvider>
        <CatalogProvider>
          <StatusBar style="dark" />
          <View style={styles.frame}>
            <View style={styles.app}><Navigation /></View>
          </View>
        </CatalogProvider>
      </AccountProvider>
    </LocalProvider>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: '#E9EBF2', alignItems: 'center' },
  app: { flex: 1, width: '100%', maxWidth: layout.maxWidth, backgroundColor: color.white },
  surface: { backgroundColor: color.white },
  loading: { flex: 1, justifyContent: 'center', backgroundColor: color.white },
});
