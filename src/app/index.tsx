import { Redirect } from 'expo-router';
import { useLocal } from '@/state/local';

export default function Start() {
  const { onboardingComplete } = useLocal();
  return <Redirect href={onboardingComplete ? '/home' : '/onboarding'} />;
}
