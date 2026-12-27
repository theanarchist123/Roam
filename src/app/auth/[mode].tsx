import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useAccount } from '@/state/account';
import { color, radius, space } from '@/theme';
import { Brand, Button, Copy, Icon, Page, RoundButton, common, type IconName } from '@/ui/base';

function Field({ label, icon, password, ...props }: TextInputProps & { label: string; icon: IconName; password?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Icon name={icon} />
      <View style={common.grow}>
        <Copy kind="semibold">{label}</Copy>
        <TextInput {...props} accessibilityLabel={label} autoCapitalize={props.autoCapitalize ?? 'none'}
          placeholderTextColor={color.muted} secureTextEntry={password && !visible} style={common.input} />
      </View>
      {password && <RoundButton label={visible ? 'Hide password' : 'Show password'} icon={visible ? 'eye-outline' : 'eye-off-outline'} onPress={() => setVisible(!visible)} />}
    </View>
  );
}

export default function AuthScreen() {
  const { mode } = useLocalSearchParams<{ mode: string }>();
  const account = useAccount();
  const signUp = mode !== 'sign-in';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [slowStart, setSlowStart] = useState(false);

  useEffect(() => {
    if (account.ready || !account.configured) return;
    const timer = setTimeout(() => setSlowStart(true), 12000);
    return () => clearTimeout(timer);
  }, [account.ready, account.configured]);

  async function run(action: () => Promise<void>) {
    if (pending) return;
    setPending(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Try again.');
    } finally {
      setPending(false);
    }
  }

  function submit() {
    if (!email.trim() || !password || (signUp && !name.trim())) {
      setMessage('Fill in each field to continue.');
      return;
    }
    void run(async () => {
      const result = await account.submit(signUp ? 'sign-up' : 'sign-in', { name, email, password });
      if (result === 'verify') setVerifying(true);
      else router.replace('/home');
    });
  }

  function oauth(choice: 'google' | 'apple') {
    void run(async () => {
      if (await account.social(choice)) router.replace('/home');
    });
  }

  return (
    <Page>
      <View style={common.spread}>
        <RoundButton icon="chevron-back" label="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} />
        <Brand compact />
      </View>
      <View style={styles.intro}>
        <Copy accessibilityRole="header" kind="display" style={styles.title}>{verifying ? 'Check your inbox' : signUp ? 'Create your account' : 'Welcome back'}</Copy>
        <Copy tint={color.muted}>{verifying ? 'Enter the verification code sent to ' + email + '.' : signUp ? 'Join roam to save stays and find new places to go.' : 'Sign in to continue to Roam.'}</Copy>
        {!account.configured && <Copy kind="caption" tint={color.purple}>Sample mode · Account services are unavailable.</Copy>}
        {!account.ready && slowStart && <Copy tint={color.danger} accessibilityLiveRegion="polite">Clerk is taking longer than expected. Check your connection or reopen Roam.</Copy>}
      </View>
      {!!message && <Copy accessibilityLiveRegion="polite" tint={color.danger}>{message}</Copy>}
      {verifying ? (
        <>
          <Field label="Verification code" icon="key-outline" keyboardType="number-pad" autoComplete="one-time-code" value={code} onChangeText={setCode} />
          <Button label="Verify email" busy={pending} onPress={() => void run(async () => {
            await account.verify(code.trim());
            router.replace('/home');
          })} />
          <Button label="Resend code" secondary disabled={pending} onPress={() => void run(async () => {
            await account.resend();
            setMessage('A new verification code was sent.');
          })} />
        </>
      ) : (
        <>
          {signUp && <Field label="Full name" icon="person-outline" placeholder="e.g. Joanna Smith" autoCapitalize="words" autoComplete="name" value={name} onChangeText={setName} />}
          <Field label="Email address" icon="mail-outline" placeholder="you@example.com" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
          <Field label="Password" icon="lock-closed-outline" placeholder={signUp ? 'At least 8 characters' : 'Enter your password'} autoComplete={signUp ? 'new-password' : 'current-password'} password value={password} onChangeText={setPassword} />
          {signUp && Platform.OS === 'web' && <View nativeID="clerk-captcha" />}
          <Button label={signUp ? 'Create account' : 'Sign in'} right="arrow-forward" busy={pending} disabled={!account.ready} onPress={submit} />
          <View style={styles.divider}><View style={styles.line} /><Copy tint={color.muted}>or</Copy><View style={styles.line} /></View>
          <Button label="Continue with Google" left="logo-google" secondary disabled={pending || !account.ready} onPress={() => oauth('google')} />
          <Button label="Continue with Apple" left="logo-apple" secondary disabled={pending || !account.ready} onPress={() => oauth('apple')} />
          <Pressable accessibilityRole="link" style={styles.switch}
            onPress={() => router.replace(signUp ? '/auth/sign-in' : '/auth/sign-up')}>
            <Copy tint={color.muted}>{signUp ? 'Already have an account? ' : 'New to Roam? '}<Copy kind="bold">{signUp ? 'Sign in' : 'Create an account'}</Copy></Copy>
          </Pressable>
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.md, marginVertical: space.lg },
  title: { fontSize: 41, lineHeight: 52, letterSpacing: -2 },
  field: { minHeight: 68, padding: space.md, paddingLeft: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.surface, borderRadius: radius.input },
  divider: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  line: { flex: 1, height: 1, backgroundColor: color.border },
  switch: { alignSelf: 'center', justifyContent: 'center', minHeight: 44 },
});
