import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { color } from '@/theme';
import { Button, Copy, Page, RoundButton, common } from '@/ui/base';

export default function Support() {
  const [error, setError] = useState('');
  const url = process.env.EXPO_PUBLIC_ROAM_SUPPORT_URL;
  const contact = url && /^(https:\/\/|mailto:)/i.test(url) ? url : null;
  return (
    <Page>
      <View style={common.row}><RoundButton icon="chevron-back" label="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')} /><Copy kind="title" accessibilityRole="header">Help & support</Copy></View>
      <Copy>For check-in, pet, and cancellation details, open a stay and select Ask about policies.</Copy>
      {contact ? <Button label="Contact Roam" onPress={() => {
        void Linking.openURL(contact).catch(() => setError('Could not open the Roam support link.'));
      }} /> : <Copy tint={color.muted}>Roam support is not configured for this environment.</Copy>}
      {error ? <Copy tint={color.danger} accessibilityLiveRegion="polite">{error}</Copy> : null}
    </Page>
  );
}
