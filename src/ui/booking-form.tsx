import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, TextInput, View } from 'react-native';
import { formatOfferPrice, travelError, type Quote, type Travel } from '@/domain/offers';
import { useAccount } from '@/state/account';
import { requestApi } from '@/state/api';
import { color, radius, space } from '@/theme';
import { Button, Copy, common } from './base';

export function BookingForm({ id, initial }: { id: string; initial: Travel }) {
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
      if (continueToSupplier && next.total === quote?.total && next.seller === quote.seller) {
        if (Platform.OS === 'web') window.location.assign(next.url);
        else await Linking.openURL(next.url);
      } else if (continueToSupplier) setMessage('The offer changed. Review the updated seller and total before continuing.');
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
    {quote && <View style={styles.field} accessibilityLiveRegion="polite">
      <Copy kind="title">{formatOfferPrice(quote.total)} estimated total</Copy>
      <Copy>Seller: {quote.seller}</Copy>
    </View>}
    {!!message && <Copy accessibilityLiveRegion="polite">{message}</Copy>}
    <Button busy={busy} label={quote ? 'Continue to seller' : 'Check availability'} onPress={() => void check(Boolean(quote))} />
    <Copy kind="caption" tint={color.muted}>The seller confirms the final price and reservation.</Copy>
  </View>;
}

const styles = StyleSheet.create({
  form: { gap: space.md },
  field: { gap: space.xs },
  input: { minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.input, backgroundColor: color.surface },
});
