import { ClerkProvider, useAuth, useSignIn, useSignUp, useSSO, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useRef, type PropsWithChildren } from 'react';

import { AccountContext } from './account-context';

void WebBrowser.maybeCompleteAuthSession();

type ClerkError = { message: string; longMessage?: string };
function check(error: ClerkError | null | undefined) {
  if (error) throw new Error(error.longMessage || error.message);
}

export function ClerkAccountProvider({ publishableKey, children }: PropsWithChildren<{ publishableKey: string }>) {
  return <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}><ClerkAccount>{children}</ClerkAccount></ClerkProvider>;
}

function ClerkAccount({ children }: PropsWithChildren) {
  const auth = useAuth();
  const { user } = useUser();
  const { signUp, fetchStatus: signUpStatus } = useSignUp();
  const { signIn, fetchStatus: signInStatus } = useSignIn();
  const { startSSOFlow } = useSSO();
  const verification = useRef<'sign-up' | 'sign-in' | null>(null);

  return (
    <AccountContext.Provider value={{
      configured: true,
      ready: auth.isLoaded && signUpStatus !== 'fetching' && signInStatus !== 'fetching',
      user: auth.isSignedIn && user ? {
        id: user.id,
        name: user.fullName || user.firstName || 'Roam traveler',
        email: user.primaryEmailAddress?.emailAddress,
        image: user.imageUrl,
      } : null,
      getToken: () => auth.getToken(),
      signOut: async () => { await auth.signOut(); },
      submit: async (mode, { email, password, name }) => {
        verification.current = null;
        if (mode === 'sign-up') {
          const [firstName, ...rest] = name.trim().split(/\s+/);
          const result = await signUp.password({
            emailAddress: email.trim(), password, firstName, lastName: rest.join(' ') || undefined,
          });
          check(result.error);
          if (signUp.status === 'complete') {
            check((await signUp.finalize()).error);
            return 'complete';
          }
          check((await signUp.verifications.sendEmailCode()).error);
          verification.current = 'sign-up';
          return 'verify';
        }
        const result = await signIn.password({ emailAddress: email.trim(), password });
        check(result.error);
        if (signIn.status === 'complete') {
          check((await signIn.finalize()).error);
          return 'complete';
        }
        if (signIn.status === 'needs_client_trust' && signIn.supportedSecondFactors?.some(({ strategy }: { strategy: string }) => strategy === 'email_code')) {
          check((await signIn.mfa.sendEmailCode()).error);
          verification.current = 'sign-in';
          return 'verify';
        }
        throw new Error('This account requires a verification method Roam cannot complete. Try a connected sign-in provider.');
      },
      verify: async (code) => {
        if (!code) throw new Error('Enter the verification code.');
        if (verification.current === 'sign-up') {
          check((await signUp.verifications.verifyEmailCode({ code })).error);
          if (signUp.status === 'complete') {
            check((await signUp.finalize()).error);
            return;
          }
        }
        if (verification.current === 'sign-in') {
          check((await signIn.mfa.verifyEmailCode({ code })).error);
          if (signIn.status === 'complete') {
            check((await signIn.finalize()).error);
            return;
          }
        }
        throw new Error('Verification is incomplete. Check the code and try again.');
      },
      resend: async () => {
        if (verification.current === 'sign-up') check((await signUp.verifications.sendEmailCode()).error);
        else if (verification.current === 'sign-in') check((await signIn.mfa.sendEmailCode()).error);
        else throw new Error('Start verification again to request a code.');
      },
      social: async (provider) => {
        const result = await startSSOFlow({
          strategy: provider === 'google' ? 'oauth_google' : 'oauth_apple',
          redirectUrl: makeRedirectUri({ scheme: 'roam', path: 'oauth-callback' }),
        });
        if (!result.createdSessionId || !result.setActive) return false;
        await result.setActive({ session: result.createdSessionId });
        return true;
      },
    }}>{children}</AccountContext.Provider>
  );
}
