import { ClerkProvider, useAuth, useSignIn, useSignUp, useSSO, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useRef, type PropsWithChildren } from 'react';

import { AccountContext } from './account-context';
import { withDeadline } from './deadline';

void WebBrowser.maybeCompleteAuthSession();

type ClerkError = { message: string; longMessage?: string };
function check(error: ClerkError | null | undefined) {
  if (error) throw new Error(error.longMessage || error.message);
}
function clerkRequest<T>(work: Promise<T>, timeout = 15000) {
  return withDeadline(work, timeout, 'Clerk is taking too long to respond. Check your connection and try again.');
}

export function ClerkAccountProvider({ publishableKey, children }: PropsWithChildren<{ publishableKey: string }>) {
  return <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}><ClerkAccount>{children}</ClerkAccount></ClerkProvider>;
}

function ClerkAccount({ children }: PropsWithChildren) {
  const auth = useAuth();
  const { user } = useUser();
  const { signUp } = useSignUp();
  const { signIn } = useSignIn();
  const { startSSOFlow } = useSSO();
  const verification = useRef<'sign-up' | 'sign-in' | null>(null);

  return (
    <AccountContext.Provider value={{
      configured: true,
      ready: auth.isLoaded,
      user: auth.isSignedIn && user ? {
        id: user.id,
        name: user.fullName || user.firstName || 'Roam traveler',
        email: user.primaryEmailAddress?.emailAddress,
        image: user.imageUrl,
      } : null,
      getToken: () => clerkRequest(auth.getToken()),
      signOut: async () => { await auth.signOut(); },
      submit: async (mode, { email, password, name }) => {
        verification.current = null;
        if (mode === 'sign-up') {
          const [firstName, ...rest] = name.trim().split(/\s+/);
          const result = await clerkRequest(signUp.password({
            emailAddress: email.trim(), password, firstName, lastName: rest.join(' ') || undefined,
          }));
          check(result.error);
          if (signUp.status === 'complete') {
            check((await clerkRequest(signUp.finalize())).error);
            return 'complete';
          }
          check((await clerkRequest(signUp.verifications.sendEmailCode())).error);
          verification.current = 'sign-up';
          return 'verify';
        }
        const result = await clerkRequest(signIn.password({ emailAddress: email.trim(), password }));
        check(result.error);
        if (signIn.status === 'complete') {
          check((await clerkRequest(signIn.finalize())).error);
          return 'complete';
        }
        if ((signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') &&
            signIn.supportedSecondFactors?.some(({ strategy }) => strategy === 'email_code')) {
          check((await clerkRequest(signIn.mfa.sendEmailCode())).error);
          verification.current = 'sign-in';
          return 'verify';
        }
        throw new Error('This account requires a verification method Roam cannot complete. Try a connected sign-in provider.');
      },
      verify: async (code) => {
        if (!code) throw new Error('Enter the verification code.');
        if (verification.current === 'sign-up') {
          check((await clerkRequest(signUp.verifications.verifyEmailCode({ code }))).error);
          if (signUp.status === 'complete') {
            check((await clerkRequest(signUp.finalize())).error);
            return;
          }
        }
        if (verification.current === 'sign-in') {
          check((await clerkRequest(signIn.mfa.verifyEmailCode({ code }))).error);
          if (signIn.status === 'complete') {
            check((await clerkRequest(signIn.finalize())).error);
            return;
          }
        }
        throw new Error('Verification is incomplete. Check the code and try again.');
      },
      resend: async () => {
        if (verification.current === 'sign-up') check((await clerkRequest(signUp.verifications.sendEmailCode())).error);
        else if (verification.current === 'sign-in') check((await clerkRequest(signIn.mfa.sendEmailCode())).error);
        else throw new Error('Start verification again to request a code.');
      },
      social: async (provider) => {
        const result = await clerkRequest(startSSOFlow({
          strategy: provider === 'google' ? 'oauth_google' : 'oauth_apple',
          redirectUrl: makeRedirectUri({ scheme: 'roam', path: 'oauth-callback' }),
        }), 90000);
        if (!result.createdSessionId || !result.setActive) return false;
        await clerkRequest(result.setActive({ session: result.createdSessionId }));
        return true;
      },
    }}>{children}</AccountContext.Provider>
  );
}
