import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAccount } from '@/state/account';
import { useLocal } from '@/state/local';
import { color, radius, space } from '@/theme';
import { Brand, Button, Copy, Icon, Page, RoundButton, Row, common } from '@/ui/base';
import { Sheet } from '@/ui/policy-sheet';

export default function Profile() {
  const { saved } = useLocal();
  const account = useAccount();
  const [section, setSection] = useState<'Personal info' | 'Payment methods' | 'Notifications' | null>(null);
  const [error, setError] = useState('');

  return (
    <Page tabs>
      <View style={common.spread}><Brand /><RoundButton icon="settings-outline" label="Profile settings" onPress={() => setSection('Personal info')} /></View>
      <View style={styles.identity}>
        <View style={styles.avatar}>{account.user?.image ? <Image source={account.user.image} style={StyleSheet.absoluteFill} /> : <Icon name="person-outline" size={31} />}</View>
        <View style={common.grow}>
          <Copy kind="title" accessibilityRole="header">{account.user?.name || 'Guest traveler'}</Copy>
          <View style={styles.member}><Icon name="star" size={15} tint={color.amber} /><Copy kind="caption">Roam Explorer</Copy></View>
        </View>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}><Copy kind="title">0</Copy><Copy tint={color.muted}>Trips</Copy></View>
        <View style={styles.stat}><Copy kind="title">{saved.length}</Copy><Copy tint={color.muted}>Saved</Copy></View>
      </View>
      {!account.user && <Button label="Sign in" onPress={() => router.push('/auth/sign-in')} right="arrow-forward" />}
      <View style={styles.group}>
        <Copy kind="title" style={styles.heading}>Account</Copy>
        <Row title="Personal info" icon="person-outline" onPress={() => setSection('Personal info')} />
        <Row title="Payment methods" icon="card-outline" onPress={() => setSection('Payment methods')} />
        <Row title="Saved stays" icon="heart-outline" onPress={() => router.push('/saved')} />
        <Row title="Trips" icon="briefcase-outline" onPress={() => router.navigate('/trips')} />
      </View>
      <View style={styles.group}>
        <Copy kind="title" style={styles.heading}>Preferences</Copy>
        <Row title="Notifications" icon="notifications-outline" onPress={() => setSection('Notifications')} />
        <Row title="Help & support" icon="help-circle-outline" onPress={() => router.push('/support')} />
      </View>
      {account.user && <Button secondary label="Sign out" onPress={() => {
        void account.signOut().catch(() => setError('Could not sign out. Try again.'));
      }} />}
      {!!error && <Copy tint={color.danger} accessibilityLiveRegion="polite">{error}</Copy>}
      {section && <Sheet title={section} onClose={() => setSection(null)}>
        {section === 'Personal info' ? <Copy>{account.user ? [account.user.name, account.user.email].filter(Boolean).join('\n') : 'Sign in to see your account information.'}</Copy>
          : <Copy>{section === 'Notifications' ? 'Roam does not send notifications yet.' : 'Payment methods will be available when booking opens.'}</Copy>}
      </Sheet>}
    </Page>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', gap: space.md, alignItems: 'center', borderRadius: radius.card, padding: space.md, backgroundColor: color.surface },
  avatar: { width: 75, height: 75, borderRadius: radius.pill, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF1C4' },
  member: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: space.xs, backgroundColor: color.lavenderLight, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs, marginTop: space.sm },
  stats: { flexDirection: 'row', padding: space.md, borderWidth: 1, borderColor: color.border, borderRadius: radius.card },
  stat: { flex: 1, alignItems: 'center', gap: space.xs },
  group: { backgroundColor: color.surface, borderRadius: radius.card, padding: space.sm, gap: space.xs },
  heading: { fontSize: 23, lineHeight: 30, margin: space.sm },
});
