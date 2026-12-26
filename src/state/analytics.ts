import { PostHog } from 'posthog-react-native';
import { useEffect } from 'react';

import { useAccount } from './account';

type Event = 'search_submitted' | 'stay_opened' | 'policy_question_submitted' | 'policy_answered';
type EventProperties = { mode: 'sample' | 'live'; has_answer?: boolean };

let client: PostHog | undefined;
let identity: string | undefined;

function analytics() {
  if (client) return client;
  const key = process.env.EXPO_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!key?.startsWith('phc_')) return undefined;
  client = new PostHog(key, {
    host: process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
    captureAppLifecycleEvents: false,
    enableSessionReplay: false,
    disableGeoip: true,
  });
  return client;
}

export function capture(event: Event, { mode, has_answer }: EventProperties) {
  try {
    analytics()?.capture(event, { mode, ...(has_answer === undefined ? {} : { has_answer }) });
  } catch {
    // Telemetry must never change the guest flow.
  }
}

export function useAnalyticsIdentity() {
  const { user, ready } = useAccount();
  const id = user?.id;
  useEffect(() => {
    if (!ready || id === identity) return;
    try {
      if (identity) analytics()?.reset();
      if (id) analytics()?.identify(id);
      identity = id;
    } catch {
      // Roam still works if analytics is unavailable.
    }
  }, [id, ready]);
}
