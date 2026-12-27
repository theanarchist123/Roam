import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { demoRank, describeConstraints, parseSearch, quickFilters, sortResults, sorts, stayPlaces, type Constraints, type Facet, type Filter, type Sort } from '@/domain/search';
import type { Stay } from '@/domain/stays';
import { capture } from '@/state/analytics';
import { useApiResult } from '@/state/api-result';
import { useCatalog } from '@/state/catalog';
import { color, layout, radius, space } from '@/theme';
import { Button, Chip, Copy, Icon, Page, RoundButton, StateMessage, common } from '@/ui/base';
import { ListingRow } from '@/ui/listings';
import { SupplierStays } from '@/ui/supplier-stays';
import { VoiceSearch } from '@/ui/voice-search';

const quickFacets: Record<Filter, Facet> = { Cabins: 'category', 'Under $300': 'price', 'Pet Friendly': 'pets', Quiet: 'intent' };

export default function SearchScreen() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return <Search key={q ?? ''} initialQuery={q ?? ''} />;
}

function Search({ initialQuery }: { initialQuery: string }) {
  const catalog = useCatalog();
  const { width, fontScale } = useWindowDimensions();
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery);
  const [active, setActive] = useState<Filter[]>([]);
  const [ignored, setIgnored] = useState<Facet[]>([]);
  const [sort, setSort] = useState<Sort>('Best match');
  const [panel, setPanel] = useState<'sort' | 'filters' | null>(null);
  const hasSearch = Boolean(submitted || active.length);
  useEffect(() => {
    const timer = setTimeout(() => setSubmitted(query.trim()), 550);
    return () => clearTimeout(timer);
  }, [query]);
  const useLive = !catalog.sample && hasSearch;
  const live = useApiResult<{ stays: Stay[]; constraints: Constraints }>(
    useLive ? 'search' : null,
    useLive ? JSON.stringify({ query: submitted, filters: active, ignored }) : undefined,
  );

  const loading = useLive ? live.loading : catalog.loading;
  let error = useLive ? live.error : catalog.error;
  let constraints = live.data?.constraints;
  let stays = useLive ? live.data?.stays ?? [] : catalog.stays;
  if (catalog.sample && hasSearch) {
    try {
      constraints = parseSearch(submitted, catalog.stays.flatMap(stayPlaces), active, ignored);
      stays = demoRank(catalog.stays, constraints);
    } catch (problem) {
      error = problem instanceof Error ? problem.message : 'The search could not be read.';
      stays = [];
    }
  }
  const results = sortResults(stays, sort);
  const applied = constraints ? describeConstraints(constraints).filter(({ facet }) => !active.some((item) => quickFacets[item] === facet)) : [];

  function toggle(filter: Filter) {
    const turnedOff = active.includes(filter);
    const facet = quickFacets[filter];
    setIgnored((current) => turnedOff ? [...new Set([...current, facet])] : current.filter((item) => item !== facet));
    setActive((current) => turnedOff ? current.filter((value) => value !== filter) : [...current, filter]);
  }

  function remove(facet: Facet) {
    setIgnored((current) => [...new Set([...current, facet])]);
    setActive((current) => current.filter((filter) => quickFacets[filter] !== facet));
  }

  function submit() {
    if (query.trim()) capture('search_submitted', { mode: catalog.sample ? 'sample' : 'live' });
    setSubmitted(query.trim());
    setIgnored([]);
  }

  function clear() {
    setQuery('');
    setSubmitted('');
    setActive([]);
    setIgnored([]);
  }

  return (
    <Page tabs>
      <View style={[common.row, styles.searchControls]}>
        <RoundButton icon="chevron-back" label="Back to home" onPress={() => router.navigate('/home')} />
        <View style={styles.search}>
          <Pressable accessibilityRole="button" accessibilityLabel="Search stays" onPress={submit}><Icon name="search-outline" /></Pressable>
          <TextInput accessibilityLabel="Describe your stay" value={query} onChangeText={(value) => { setQuery(value); setIgnored([]); }} placeholder={width < 360 || fontScale > 1.2 ? 'Search' : 'Describe your stay'}
            placeholderTextColor={color.muted} returnKeyType="search" onSubmitEditing={submit}
            style={[common.input, styles.searchInput]} maxLength={280} />
          <Pressable accessibilityRole="button" accessibilityLabel="Show filters" onPress={() => setPanel('filters')} hitSlop={8}><Icon name="options-outline" /></Pressable>
        </View>
        <VoiceSearch onQuery={(value) => { setQuery(value); setIgnored([]); }} onFinal={setSubmitted} />
      </View>
      <View style={common.wrap}>{quickFilters.map((filter) => <Chip key={filter} label={filter} selected={active.includes(filter)} onPress={() => toggle(filter)} />)}</View>
      {applied.length > 0 && (
        <View style={common.wrap}>{applied.map(({ facet, label }) => (
          <Pressable key={facet} accessibilityRole="button" accessibilityLabel={'Remove ' + label + ' from search'} onPress={() => remove(facet)} style={styles.applied}>
            <Copy kind="caption" numberOfLines={1} style={styles.appliedLabel}>{label}</Copy>
            <Icon name="close" size={14} />
          </Pressable>
        ))}</View>
      )}
      {catalog.sample && <Copy kind="caption" tint={color.muted}>Sample search · Illustrative photography</Copy>}
      {!loading && !error && <View style={[common.spread, styles.resultsHeader]}>
        <Copy kind="bold" accessibilityLiveRegion="polite">{results.length} {catalog.sample ? 'sample' : 'featured'} {results.length === 1 ? 'stay' : 'stays'}</Copy>
        <Pressable accessibilityRole="button" accessibilityLabel={'Sort by ' + sort} style={styles.sort} onPress={() => setPanel('sort')}>
          <Copy kind="caption">Sort by <Copy kind="semibold">{sort}</Copy></Copy><Icon name="chevron-down" size={16} />
        </Pressable>
      </View>}
      {loading && <ActivityIndicator color={color.purple} accessibilityLabel="Loading search results" />}
      {error && <StateMessage icon="alert-circle-outline" title="Could not search stays" message={error} action={catalog.sample ? 'Clear search' : 'Retry'} onAction={catalog.sample ? clear : useLive ? live.retry : catalog.retry} />}
      {!loading && !error && results.length === 0 && catalog.sample && <StateMessage icon="search-outline" title="No matching stays" message="Try a different search or remove a filter." action="Clear search" onAction={clear} />}
      {!loading && !error && results.map((stay) => <ListingRow key={stay.id} stay={stay} onPress={() => router.push({ pathname: '/stay/[id]', params: { id: stay.id } })} />)}
      {!catalog.sample && <SupplierStays query={submitted} filters={active} ignored={ignored} sort={sort} />}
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
                : quickFilters.map((filter) => <Chip key={filter} label={filter} selected={active.includes(filter)} onPress={() => toggle(filter)} />)}
            </View>
            {panel === 'filters' && <Button label="Show stays" onPress={() => setPanel(null)} />}
          </View>
        </View>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  searchControls: { flexWrap: 'wrap' },
  resultsHeader: { flexWrap: 'wrap', rowGap: 0 },
  search: { flex: 1, minWidth: 0, minHeight: 53, borderRadius: radius.pill, backgroundColor: color.surface, alignItems: 'center', flexDirection: 'row', gap: space.sm, paddingHorizontal: space.md },
  searchInput: { flex: 1, minWidth: 0 },
  sort: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 44 },
  applied: { minHeight: 44, maxWidth: '100%', flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: color.lavenderLight },
  appliedLabel: { flexShrink: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: color.shade },
  sheet: { width: '100%', maxWidth: layout.maxWidth, backgroundColor: color.white, padding: space.xl, gap: space.lg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
});
