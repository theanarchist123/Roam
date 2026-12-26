import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useCatalog } from '@/state/catalog';
import { useLocal } from '@/state/local';
import { color } from '@/theme';
import { Copy, Page, RoundButton, StateMessage, common } from '@/ui/base';
import { ListingRow } from '@/ui/listings';

export default function Saved() {
  const { saved } = useLocal();
  const { stays, loading, error, retry } = useCatalog();
  const selected = stays.filter((stay) => saved.includes(stay.id));
  return (
    <Page>
      <View style={common.row}><RoundButton icon="chevron-back" label="Back to profile" onPress={() => router.replace('/profile')} /><Copy kind="title" accessibilityRole="header">Saved stays</Copy></View>
      <Copy kind="caption" tint={color.muted}>Saved on this device</Copy>
      {loading && <ActivityIndicator color={color.purple} accessibilityLabel="Loading saved stays" />}
      {error && <StateMessage icon="alert-circle-outline" title="Could not load stays" message={error} action="Retry" onAction={retry} />}
      {!loading && !error && !selected.length && <StateMessage icon="heart-outline" title="No saved stays yet" message="Tap the heart on a stay to find it here later." action="Find stays" onAction={() => router.navigate('/search')} />}
      {selected.map((stay) => <ListingRow key={stay.id} stay={stay} onPress={() => router.push({ pathname: '/stay/[id]', params: { id: stay.id } })} />)}
    </Page>
  );
}
