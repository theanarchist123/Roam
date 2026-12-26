export async function requestApi<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  const origin = process.env.EXPO_PUBLIC_ROAM_API_ORIGIN?.replace(/\/$/, '') ?? '';
  const headers = new Headers(options.headers);
  headers.set('Authorization', 'Bearer ' + token);
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(origin + '/api/' + path, { ...options, headers });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error ?? 'Roam could not connect. Try again.');
  return result as T;
}
