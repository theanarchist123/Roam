import { createContext, useContext, type PropsWithChildren } from 'react';

type Credentials = { email: string; password: string; name: string };
export type Account = {
  configured: boolean;
  ready: boolean;
  user: { id: string; name: string; email?: string; image?: string } | null;
  submit(mode: 'sign-in' | 'sign-up', fields: Credentials): Promise<'complete' | 'verify'>;
  verify(code: string): Promise<void>;
  resend(): Promise<void>;
  social(provider: 'google' | 'apple'): Promise<boolean>;
  signOut(): Promise<void>;
  getToken(): Promise<string | null>;
};

async function unavailable(): Promise<never> {
  throw new Error('Sign-in is unavailable in the sample catalog.');
}

const sampleAccount: Account = {
  configured: false, ready: true, user: null, submit: unavailable, verify: unavailable,
  resend: unavailable, social: unavailable, signOut: unavailable, getToken: async () => null,
};

export const AccountContext = createContext<Account>(sampleAccount);

export function AccountProvider({ children }: PropsWithChildren) {
  return <AccountContext.Provider value={sampleAccount}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  return useContext(AccountContext);
}
