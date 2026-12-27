import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { categories, type Category } from '@/domain/stays';
import { useAccount } from '@/state/account';
import { capture } from '@/state/analytics';
import { useCatalog } from '@/state/catalog';
import { color, radius, space } from '@/theme';
import { Brand, Chip, Copy, Icon, Page, RoundButton, StateMessage, common, type IconName } from '@/ui/base';
import { HeroCard } from '@/ui/listings';
import { SupplierStays } from '@/ui/supplier-stays';

const categoryIcons: Record<Category, IconName> = { Cabins: 'leaf', Beach: 'water', City: 'business', Villas: 'sunny' };
const exampleQuery = 'quiet pet friendly cabin with a hot tub';

export default function Home() {
  const [category, setCategory] = useState<Category>();
  const { user } = useAccount();
  const catalog = useCatalog();
  const stays = catalog.stays.filter((stay) => !category || stay.category === category);

  return (
    <Page tabs>
      <View style={common.spread}>
        <Brand />
        {user?.image ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Open profile" style={styles.avatar} onPress={() => router.navigate('/profile')}>
            <Image source={user.image} style={StyleSheet.absoluteFill} />
          </Pressable>
        ) : <RoundButton icon="person-outline" label="Open profile" onPress={() => router.navigate('/profile')} style={styles.avatar} />}
      </View>
      <View style={common.spread}>
        <View style={common.grow}>
          <Copy kind="semibold" tint={color.muted}>Hey, {user?.name.split(' ')[0] ?? 'traveler'} 👋</Copy>
          <Copy accessibilityRole="header" kind="display" style={styles.headline}>Find your{'\n'}next stay</Copy>
        </View>
        <RoundButton icon="search-outline" label="Find stays" onPress={() => router.navigate('/search')} style={styles.search} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={'Search for a ' + exampleQuery} style={styles.prompt}
        onPress={() => {
          capture('search_submitted', { mode: catalog.sample ? 'sample' : 'live' });
          router.navigate({ pathname: '/search', params: { q: exampleQuery } });
        }}>
        <Icon name="sparkles" />
        <Copy kind="semibold" style={[common.grow, styles.promptText]}>{exampleQuery}</Copy>
        <View style={styles.promptArrow}><Icon name="arrow-up-outline" size={24} /></View>
      </Pressable>
      <View style={common.wrap}>
        <Chip label="All Stays" icon="home" selected={!category} yellow onPress={() => setCategory(undefined)} />
        {categories.map((item) => <Chip key={item} label={item} icon={categoryIcons[item]} selected={category === item} yellow onPress={() => setCategory(item)} />)}
      </View>
      {catalog.sample && <Copy kind="caption" tint={color.muted}>Sample stays · Illustrative photography</Copy>}
      {catalog.loading && <ActivityIndicator color={color.purple} accessibilityLabel="Loading stays" />}
      {catalog.error && <StateMessage icon="alert-circle-outline" title="Could not load stays" message={catalog.error} action="Retry" onAction={catalog.retry} />}
      {!catalog.error && !catalog.loading && stays.length === 0 && category && <StateMessage icon="home-outline" title="No featured stays in this category" action="View all stays" onAction={() => setCategory(undefined)} />}
      {stays.map((stay) => <HeroCard key={stay.id} stay={stay} onPress={() => router.push({ pathname: '/stay/[id]', params: { id: stay.id } })} />)}
      {!catalog.sample && <SupplierStays filters={category === 'Cabins' ? ['Cabins'] : []} query={category === 'Villas' ? 'villa' : category === 'City' ? 'apartment' : category === 'Beach' ? 'beach' : ''} />}
    </Page>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 55, height: 55, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: '#FFF1C4' },
  headline: { marginTop: space.sm },
  search: { width: 57, height: 74, borderRadius: radius.card },
  prompt: { minHeight: 60, borderRadius: radius.card, flexDirection: 'row', alignItems: 'center', padding: space.sm, paddingLeft: space.md, gap: space.md, backgroundColor: color.lavender },
  promptText: { fontSize: 13, lineHeight: 19 },
  promptArrow: { width: 42, height: 42, borderRadius: radius.pill, backgroundColor: color.white, justifyContent: 'center', alignItems: 'center', transform: [{ rotate: '44deg' }] },
});
