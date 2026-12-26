import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { filterCatalog, filters, sorts, type Filter, type Sort } from '@/domain/demo-search';
import { useCatalog } from '@/state/catalog';
import { color, radius, space } from '@/theme';
import { Button, Chip, Copy, Icon, Page, RoundButton, StateMessage, common } from '@/ui/base';
import { ListingRow } from '@/ui/listings';

export default function SearchScreen() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return <Search key={q ?? ''} initialQuery={q ?? ''} />;
}

function Search({ initialQuery }: { initialQuery: string }) {
  const catalog = useCatalog();
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery);
  const [active, setActive] = useState<Filter[]>([]);
  const [sort, setSort] = useState<Sort>('Best match');
  const [panel, setPanel] = useState<'sort' | 'filters' | null>(null);
  const results = filterCatalog(catalog.stays, submitted, active, sort);

  function toggle(filter: Filter) {
    setActive((current) => current.includes(filter) ? current.filter((value) => value !== filter) : [...current, filter]);
  }

  function clear() {
    setQuery('');
    setSubmitted('');
    setActive([]);
  }

  return (
    <Page tabs>
      <View style={common.row}>
        <RoundButton icon="chevron-back" label="Back to home" onPress={() => router.navigate('/home')} />
        <View style={styles.search}>
          <Pressable accessibilityRole="button" accessibilityLabel="Search stays" onPress={() => setSubmitted(query.trim())}><Icon name="search-outline" /></Pressable>
          <TextInput accessibilityLabel="Describe your stay" value={query} onChangeText={setQuery} placeholder="Describe your stay"
            placeholderTextColor={color.muted} returnKeyType="search" onSubmitEditing={() => setSubmitted(query.trim())}
            style={[common.input, common.grow]} maxLength={280} />
          <Pressable accessibilityRole="button" accessibilityLabel="Show filters" onPress={() => setPanel('filters')} hitSlop={8}><Icon name="options-outline" /></Pressable>
        </View>
      </View>
      <View style={common.wrap}>{filters.map((filter) => <Chip key={filter} label={filter} selected={active.includes(filter)} onPress={() => toggle(filter)} />)}</View>
      {catalog.sample && <Copy kind="caption" tint={color.muted}>Sample search · Illustrative photography</Copy>}
      <View style={common.spread}>
        <Copy kind="bold" accessibilityLiveRegion="polite">{results.length} {results.length === 1 ? 'stay' : 'stays'}</Copy>
        <Pressable accessibilityRole="button" accessibilityLabel={'Sort by ' + sort} style={styles.sort} onPress={() => setPanel('sort')}>
          <Copy kind="caption">Sort by <Copy kind="semibold">{sort}</Copy></Copy><Icon name="chevron-down" size={16} />
        </Pressable>
      </View>
      {catalog.loading && <ActivityIndicator color={color.purple} accessibilityLabel="Loading search results" />}
      {catalog.error && <StateMessage icon="alert-circle-outline" title="Could not load stays" message={catalog.error} action="Retry" onAction={catalog.retry} />}
      {!catalog.loading && !catalog.error && results.length === 0 && <StateMessage icon="search-outline" title="No matching stays" message="Try a different search or remove a filter." action="Clear search" onAction={clear} />}
      {results.map((stay) => <ListingRow key={stay.id} stay={stay} onPress={() => router.push({ pathname: '/stay/[id]', params: { id: stay.id } })} />)}
      <Modal visible={panel !== null} transparent animationType="fade" onRequestClose={() => setPanel(null)}>
        <View style={styles.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close options" style={StyleSheet.absoluteFill} onPress={() => setPanel(null)} />
          <View accessibilityViewIsModal style={styles.sheet}>
            <View style={common.spread}>
              <Copy kind="title">{panel === 'sort' ? 'Sort stays' : 'Filter stays'}</Copy>
              <RoundButton icon="close" label="Close" onPress={() => setPanel(null)} />
            </View>
            <View style={common.wrap}>
              {panel === 'sort' ? sorts.map((item) => <Chip key={item} label={item} selected={sort === item} onPress={() => { setSort(item); setPanel(null); }} />)
                : filters.map((filter) => <Chip key={filter} label={filter} selected={active.includes(filter)} onPress={() => toggle(filter)} />)}
            </View>
            {panel === 'filters' && <Button label="Show stays" onPress={() => setPanel(null)} />}
          </View>
        </View>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  search: { flex: 1, minHeight: 53, borderRadius: radius.pill, backgroundColor: color.surface, alignItems: 'center', flexDirection: 'row', gap: space.sm, paddingHorizontal: space.md },
  sort: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 44 },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: color.shade },
  sheet: { width: '100%', maxWidth: 492, backgroundColor: color.white, padding: space.xl, gap: space.lg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
});
