import Constants from 'expo-constants';
import { Platform } from 'react-native';

function apiOrigin() {
  const configured = process.env.EXPO_PUBLIC_ROAM_API_ORIGIN;
  if (configured) return configured.replace(/\/$/, '');
  if (Platform.OS === 'web') return '';
  const host = Constants.expoConfig?.hostUri;
  if (__DEV__ && host) return 'http://' + host;
  throw new Error('This Android or iOS build needs the URL of the Roam API server.');
}

export async function requestApi<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  const origin = apiOrigin();
  const headers = new Headers(options.headers);
  headers.set('Authorization', 'Bearer ' + token);
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(origin + '/api/' + path, { ...options, headers });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error ?? 'Roam could not connect. Try again.');
  return result as T;
}
