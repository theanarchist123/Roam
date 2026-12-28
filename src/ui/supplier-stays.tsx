import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { defaultTravel, destinations, formatOfferPrice, nights, travelError, type Destination, type OfferCard, type OfferResults, type Travel } from '@/domain/offers';
import { parseSearch, placeName, type Constraints, type Facet, type Filter, type Sort } from '@/domain/search';
import { amenityLabels } from '@/domain/stays';
import { useApiResult } from '@/state/api-result';
import { color, radius, space } from '@/theme';
import { Button, Chip, Copy, common } from './base';
import { BookingForm } from './booking-form';
import { StayImage } from './listings';
import { PolicySheet, Sheet } from './policy-sheet';

export function SupplierStays({ query = '', filters = [], ignored = [], sort = 'Best match' }: {
  query?: string; filters?: Filter[]; ignored?: Facet[]; sort?: Sort;
}) {
  const [chosen, setChosen] = useState<{ query: string; destination: Destination }>({ query: '', destination: 'Goa' });
  const [base] = useState(defaultTravel);
  const [selected, setSelected] = useState<{ offer: OfferCard; travel: Travel }>();
  const [panel, setPanel] = useState<'details' | 'booking' | 'policies'>('details');
  let parsed: Constraints | undefined;
  let error = '';
  try { parsed = parseSearch(query, Object.keys(destinations), filters, ignored); }
  catch (problem) { error = problem instanceof Error ? problem.message : 'Check the search terms.'; }
  const inferred = (Object.keys(destinations) as Destination[]).find(key => parsed?.places.includes(placeName(key)));
  const destination = chosen.query === query ? chosen.destination : inferred ?? chosen.destination;
  const travel = { ...base, ...parsed?.dates, adults: parsed?.guests ?? base.adults };
  error ||= travelError(travel) ?? '';
  const response = useApiResult<OfferResults>(error ? null : 'offers', JSON.stringify({ destination, travel }));
  const matching = (response.data?.offers ?? []).filter(offer => {
    if (!parsed) return false;
    const nightly = offer.nightly ?? (offer.total === undefined ? undefined : offer.total / nights(travel));
    if (parsed.minPrice !== null && (nightly === undefined || nightly < parsed.minPrice)) return false;
    if (parsed.maxPrice !== null && (nightly === undefined || (parsed.upperInclusive ? nightly > parsed.maxPrice : nightly >= parsed.maxPrice))) return false;
    const description = (offer.name + ' ' + offer.description).toLowerCase();
    const words = { Cabins: /cabin|chalet/, Beach: /beach/, City: /apartment|city|loft/, Villas: /villa/ };
    if (parsed.categories.length && !parsed.categories.some(category => category === offer.editorial?.category || words[category].test(description))) return false;
    const amenities = { hotTub: /hot tub/, wifi: /wi-?fi/, forest: /forest view/, ocean: /ocean view/, pool: /pool/, kitchen: /kitchen/, fireplace: /fireplace/ };
    const features = [description, ...offer.amenities].join(' ');
    if (parsed.amenities.some(key => !offer.editorial?.amenities.includes(key) && !amenities[key].test(features.toLowerCase())) || parsed.excludedAmenities.length) return false;
    return parsed.pets === null || offer.pets === (parsed.pets ? 'yes' : 'no');
  }).map(offer => {
    const text = [offer.name, offer.description, offer.editorial?.description].join(' ').toLowerCase();
    const score = parsed?.intent.split(/\s+/).filter(term => term && text.includes(term)).length || 0;
    return { offer, score };
  }).sort((a,b) => sort === 'Lowest price' ? sortableRate(a.offer, travel) - sortableRate(b.offer, travel) || 0
    : sort === 'Top rated' ? (b.offer.score || 0) - (a.offer.score || 0) : b.score - a.score);

  return <View style={styles.section}>
    <Copy kind="title">Live vacation rentals</Copy>
    <View style={common.wrap}>{(Object.keys(destinations) as Destination[]).map(key => <Chip key={key} label={key} selected={destination === key} onPress={() => setChosen({ query, destination: key })} />)}</View>
    <Copy kind="caption">{destination} · {travel.start} to {travel.end} · {travel.adults} adults · USD</Copy>
    {response.loading && <ActivityIndicator accessibilityLabel="Checking supplier inventory" />}
    {Boolean(error || response.error) && <Copy accessibilityLiveRegion="polite">{error || response.error}</Copy>}
    {response.error && <Button secondary label="Retry supplier search" onPress={response.retry} />}
    {response.data?.editorialUnavailable && <Copy kind="caption" tint={color.muted}>Roam’s property notes are temporarily unavailable.</Copy>}
    {response.data && !matching.length && <Copy>No matches in the supplier results for this area and these dates. Try another destination or adjust your filters.</Copy>}
    {Boolean(matching.length) && <Copy kind="caption" accessibilityLiveRegion="polite">{matching.length} supplier {matching.length === 1 ? 'stay' : 'stays'} found</Copy>}
    {matching.map(({ offer }) => <Pressable key={offer.id} accessibilityRole="button" accessibilityLabel={offer.name} onPress={() => { setPanel('details'); setSelected({ offer, travel }); }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.photo}><StayImage photo={offer.photos[0] ? { image: offer.photos[0], alt: offer.name } : undefined} /></View>
      <Copy kind="bold">{offer.name}</Copy><Copy>{offer.address}</Copy>
      <Copy kind="bold">{offer.nightly !== undefined ? formatOfferPrice(offer.nightly) + ' / night'
        : offer.total !== undefined ? formatOfferPrice(offer.total) + ' estimated total' : 'Check price for your dates'}</Copy>
      {offer.nightly !== undefined && offer.total !== undefined && <Copy kind="caption">{formatOfferPrice(offer.total)} estimated total</Copy>}
      {offer.editorial?.amenities.length ? <Copy kind="caption">{offer.editorial.amenities.map(amenity => amenityLabels[amenity]).join(' · ')}</Copy> : null}
    </Pressable>)}
    {selected && panel === 'policies' && selected.offer.editorial && <PolicySheet
      stay={selected.offer.editorial} sample={false} onClose={() => setPanel('details')}
      onSupport={() => { setSelected(undefined); router.navigate('/support'); }} />}
    {selected && panel !== 'policies' && <Sheet title={panel === 'booking' ? 'Choose dates and guests' : selected.offer.name} onClose={() => {
      if (panel === 'booking') setPanel('details');
      else setSelected(undefined);
    }}>
      {panel === 'booking' ? <BookingForm id={selected.offer.id} initial={selected.travel} /> : <>
        {selected.offer.photos.slice(0, 8).map(url => <View key={url} style={styles.photo}><StayImage photo={{ image: url, alt: selected.offer.name }} /></View>)}
        <Copy>{selected.offer.address}</Copy>
        {selected.offer.description ? <Copy>{selected.offer.description}</Copy> : null}
        {selected.offer.editorial?.description && selected.offer.editorial.description !== selected.offer.description && <>
          <Copy kind="bold">Roam’s property notes</Copy>
          <Copy>{selected.offer.editorial.description}</Copy>
        </>}
        <Copy kind="caption" tint={color.muted}>Listing data from Google Hotels</Copy>
        {selected.offer.editorial && <Button secondary label="Ask about policies" onPress={() => setPanel('policies')} />}
        <Button label="Book this stay" onPress={() => setPanel('booking')} />
      </>}
    </Sheet>}
  </View>;
}

function sortableRate(offer: OfferCard, travel: Travel) {
  return offer.nightly ?? (offer.total === undefined ? Infinity : offer.total / nights(travel));
}

const styles = StyleSheet.create({
  section: { gap: space.md }, card: { gap: space.xs, paddingBottom: space.md },
  pressed: { opacity: 0.76 },
  photo: { height: 185, backgroundColor: color.surface, borderRadius: radius.card, overflow: 'hidden' },
});
