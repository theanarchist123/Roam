import { useContext, type PropsWithChildren } from 'react';

import { AccountContext, sampleAccount } from './account-context';
import { ClerkAccountProvider } from './clerk-account';

export function AccountProvider({ children }: PropsWithChildren) {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  if (publishableKey && /^pk_(test|live)_/.test(publishableKey)) {
    return <ClerkAccountProvider publishableKey={publishableKey}>{children}</ClerkAccountProvider>;
  }
  return <AccountContext.Provider value={sampleAccount}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  return useContext(AccountContext);
}
