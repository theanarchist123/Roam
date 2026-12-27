import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, TextInput, View } from 'react-native';
import { travelError, type Quote, type Travel } from '@/domain/offers';
import { money } from '@/domain/stays';
import { useAccount } from '@/state/account';
import { requestApi } from '@/state/api';
import { color, radius, space } from '@/theme';
import { Button, Copy, common } from './base';

export function BookingForm({ id, initial }: { id: number; initial: Travel }) {
  const { getToken } = useAccount();
  const [travel, setTravel] = useState(initial);
  const [quote, setQuote] = useState<Quote>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function change(update: Partial<Travel>) {
    setTravel(current => ({ ...current, ...update }));
    setQuote(undefined);
    setMessage('');
  }

  async function check(continueToSupplier = false) {
    if (pending.current) return;
    const error = travelError(travel);
    if (error) { setMessage(error); return; }
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setMessage('');
    setQuote(undefined);
    try {
      const token = await getToken();
      if (!token) throw new Error('Sign in again to check availability.');
      const next = await requestApi<Quote>('availability', token, {
        method: 'POST', body: JSON.stringify({ id, travel }), signal: request.signal,
      });
      if (request.signal.aborted) return;
      setQuote(next);
      if (continueToSupplier && next.total === quote?.total) {
        if (Platform.OS === 'web') window.location.assign(next.url);
        else await Linking.openURL(next.url);
      } else if (continueToSupplier) setMessage('The price changed. Review the updated total before continuing.');
    } catch (problem) {
      if (!request.signal.aborted) setMessage(problem instanceof Error ? problem.message : 'Could not check availability.');
    } finally {
      pending.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }

  const fields = [
    { label: 'Arrival (YYYY-MM-DD)', value: travel.start, limit: 10, update: (value: string) => change({ start: value }) },
    { label: 'Departure (YYYY-MM-DD)', value: travel.end, limit: 10, update: (value: string) => change({ end: value }) },
    { label: 'Adults', value: travel.adults ? String(travel.adults) : '', limit: 2, update: (value: string) => change({ adults: Number(value) }) },
    { label: 'Your country code', value: travel.country, limit: 2, update: (value: string) => change({ country: value.toLowerCase() }) },
  ];

  return <View style={styles.form}>
    {fields.map(({ label, value, limit, update }) => <View key={label} style={styles.field}>
      <Copy kind="caption">{label}</Copy>
      <TextInput accessibilityLabel={label} value={value} onChangeText={update} editable={!busy} maxLength={limit}
        autoCapitalize="none" autoCorrect={false} keyboardType={label === 'Adults' ? 'number-pad' : 'default'} style={[common.input, styles.input]} />
    </View>)}
    {quote && <Copy kind="title" accessibilityLiveRegion="polite">{money(quote.total)} total</Copy>}
    {!!message && <Copy accessibilityLiveRegion="polite">{message}</Copy>}
    <Button busy={busy} label={quote ? 'Continue to Booking.com' : 'Check availability'} onPress={() => void check(Boolean(quote))} />
    <Copy kind="caption" tint={color.muted}>Review the final price and complete your reservation on Booking.com.</Copy>
  </View>;
}

const styles = StyleSheet.create({
  form: { gap: space.md },
  field: { gap: space.xs },
  input: { minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.input, backgroundColor: color.surface },
});
