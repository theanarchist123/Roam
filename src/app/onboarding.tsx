import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { samplePhotos } from '@/domain/sample';
import { useAccount } from '@/state/account';
import { useLocal } from '@/state/local';
import { color, radius, space } from '@/theme';
import { Brand, Button, Copy, Icon, Page, common } from '@/ui/base';
import { StayImage } from '@/ui/listings';

const slides = [
  { title: 'Find a stay that fits your story', copy: 'From mountain cabins to oceanfront villas, roam helps you find unforgettable stays for every kind of trip.', photo: samplePhotos.onboarding, location: 'Mountain escapes' },
  { title: 'Picture your perfect getaway', copy: 'Describe the stay you have in mind. Roam brings together places that fit your plans.', photo: samplePhotos.villa, location: 'Coastal retreats' },
  { title: 'Know before you go', copy: 'Ask about pets, check-in, or house rules and read the policy right from the source.', photo: samplePhotos.cabin, location: 'Weekend hideaways' },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState('');
  const slide = slides[step];
  const last = step === slides.length - 1;
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { finishOnboarding } = useLocal();
  const account = useAccount();

  function skip() {
    finishOnboarding();
    router.replace('/home');
  }

  function start() {
    if (!last) {
      setStep(step + 1);
      return;
    }
    finishOnboarding();
    router.replace('/auth/sign-up');
  }

  async function google() {
    if (!account.configured) {
      finishOnboarding();
      router.replace('/auth/sign-up');
      return;
    }
    setSigningIn(true);
    setSignInError('');
    try {
      if (await account.social('google')) skip();
    } catch (error) {
      setSignInError(error instanceof Error ? error.message : 'Google sign-in could not start.');
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <Page fullscreen>
      <View style={[styles.hero, { height: Math.max(390, height * 0.59) }]}>
        <StayImage photo={slide.photo} />
        <LinearGradient colors={['rgba(255,255,255,0.85)', 'transparent']} style={styles.light} />
        <View style={[styles.top, common.spread, { top: top + space.lg }]}>
          <Brand />
          <Pressable onPress={skip} accessibilityRole="button" style={styles.skip}><Copy kind="bold">Skip</Copy></Pressable>
        </View>
        <View style={styles.location}><Icon name="location" size={15} tint={color.white} /><Copy kind="caption" tint={color.white}>{slide.location}</Copy></View>
      </View>
      <View style={[styles.sheet, { paddingBottom: Math.max(bottom, space.edge) }]}>
        <View style={common.row} accessibilityLabel={'Step ' + (step + 1) + ' of ' + slides.length}>
          {slides.map((item, index) => <View key={item.title} style={[styles.dot, index === step && styles.active]} />)}
        </View>
        <View>
          <Copy kind="title" accessibilityRole="header" style={styles.title}>{slide.title}</Copy>
          <Copy tint={color.muted} style={styles.description}>{slide.copy}</Copy>
        </View>
        <Button label={step === 0 || last ? 'Get started' : 'Continue'} right="arrow-forward" onPress={start} />
        <Button label="Continue with Google" left="logo-google" secondary disabled={!account.ready} busy={signingIn} onPress={() => void google()} />
        {!!signInError && <Copy tint={color.danger} accessibilityLiveRegion="polite">{signInError}</Copy>}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: color.surface },
  light: { position: 'absolute', left: 0, right: 0, top: 0, height: 150 },
  top: { position: 'absolute', left: space.edge, right: space.edge },
  skip: { minHeight: 44, justifyContent: 'center', borderRadius: radius.pill, paddingHorizontal: space.lg, backgroundColor: color.glass },
  location: { position: 'absolute', left: space.edge, bottom: space.section, backgroundColor: color.shade, borderRadius: radius.pill, paddingVertical: space.sm, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  sheet: { marginTop: -space.xl, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: color.white, padding: space.edge, gap: space.md },
  dot: { height: 5, width: 27, borderRadius: radius.pill, backgroundColor: color.surface },
  active: { backgroundColor: color.lavender },
  title: { fontSize: 38, lineHeight: 40, letterSpacing: -1.8 },
  description: { marginTop: space.sm },
});
