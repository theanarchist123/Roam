import { PostHog } from 'posthog-react-native';
import { useEffect } from 'react';

import { useAccount } from './account';

type Event = 'search_submitted' | 'stay_opened' | 'policy_question_submitted' | 'policy_answered';
type EventProperties = { mode: 'sample' | 'live'; has_answer?: boolean };

let client: PostHog | null | undefined;
let identity: string | undefined;

function analytics() {
  if (client !== undefined) return client;
  const key = process.env.EXPO_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!key?.startsWith('phc_')) return null;
  const host = process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com';
  try {
    const endpoint = new URL(host);
    if (!['http:', 'https:'].includes(endpoint.protocol) || !endpoint.hostname || /\s/.test(host)) throw new Error('Invalid ingestion URL');
  } catch {
    client = null;
    console.warn('Roam analytics needs an HTTP or HTTPS URL in EXPO_PUBLIC_POSTHOG_HOST.');
    return null;
  }
  client = new PostHog(key, {
    host: host.replace(/\/+$/, ''),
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
