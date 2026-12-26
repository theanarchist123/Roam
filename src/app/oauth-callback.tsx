import { Redirect } from 'expo-router';
import { useAccount } from '@/state/account';
import { Page, StateMessage } from '@/ui/base';

export default function OAuthCallback() {
  const { ready, user } = useAccount();
  if (!ready) return <Page><StateMessage icon="time-outline" title="Finishing sign-in" /></Page>;
  return <Redirect href={user ? '/home' : '/auth/sign-in'} />;
}
