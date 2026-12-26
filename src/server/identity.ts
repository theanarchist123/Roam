import { createClerkClient } from '@clerk/backend';

import { ApiError } from './http';

export async function requireSession(request: Request): Promise<string> {
  if (!/^Bearer \S+$/i.test(request.headers.get('authorization') ?? '')) {
    throw new ApiError(401, 'Sign in to continue.');
  }

  const secretKey = process.env.CLERK_SECRET_KEY;
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!secretKey || !publishableKey) throw new ApiError(503, 'Roam account services are unavailable.');

  const authorizedParties: string | undefined = process.env.CLERK_AUTHORIZED_PARTIES;
  const parties = authorizedParties?.split(',').map((party) => party.trim()).filter(Boolean);
  const clerk = createClerkClient({ secretKey, publishableKey });
  try {
    const state = await clerk.authenticateRequest(request, {
      acceptsToken: 'session_token',
      ...(parties?.length ? { authorizedParties: parties } : {}),
    });
    const auth = state.toAuth();
    if (auth?.userId) return auth.userId;
  } catch {
    throw new ApiError(401, 'Your session could not be verified.');
  }
  throw new ApiError(401, 'Your session has expired. Sign in again.');
}
