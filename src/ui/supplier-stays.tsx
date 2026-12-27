import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { defaultTravel, destinations, nights, travelError, type Destination, type OfferCard, type Travel } from '@/domain/offers';
import { parseSearch, placeName, type Constraints, type Facet, type Filter, type Sort } from '@/domain/search';
import { money } from '@/domain/stays';
import { useApiResult } from '@/state/api-result';
import { color, radius, space } from '@/theme';
import { Button, Chip, Copy, common } from './base';
import { BookingForm } from './booking-form';
import { StayImage } from './listings';
import { Sheet } from './policy-sheet';

export function SupplierStays({ query = '', filters = [], ignored = [], sort = 'Best match' }: {
  query?: string; filters?: Filter[]; ignored?: Facet[]; sort?: Sort;
}) {
  const [chosen, setChosen] = useState<{ query: string; destination: Destination }>({ query: '', destination: 'Goa' });
  const [base] = useState(defaultTravel);
  const [selected, setSelected] = useState<{ offer: OfferCard; travel: Travel }>();
  const [booking, setBooking] = useState(false);
  let parsed: Constraints | undefined;
  let error = '';
  try { parsed = parseSearch(query, Object.keys(destinations), filters, ignored); }
  catch (problem) { error = problem instanceof Error ? problem.message : 'Check the search terms.'; }
  const inferred = (Object.keys(destinations) as Destination[]).find(key => parsed?.places.includes(placeName(key)));
  const destination = chosen.query === query ? chosen.destination : inferred ?? chosen.destination;
  const travel = { ...base, ...parsed?.dates, adults: parsed?.guests ?? base.adults };
  error ||= travelError(travel) ?? '';
  const response = useApiResult<{ offers: OfferCard[] }>(error ? null : 'offers', JSON.stringify({ destination, travel }));
  const matching = (response.data?.offers ?? []).filter(offer => {
    if (!parsed) return false;
    const nightly = offer.total / nights(travel);
    if (parsed.minPrice !== null && nightly < parsed.minPrice) return false;
    if (parsed.maxPrice !== null && (parsed.upperInclusive ? nightly > parsed.maxPrice : nightly >= parsed.maxPrice)) return false;
    const description = (offer.name + ' ' + offer.description).toLowerCase();
    const words = { Cabins: /cabin|chalet/, Beach: /beach/, City: /apartment|city|loft/, Villas: /villa/ };
    if (parsed.categories.length && !parsed.categories.some(category => words[category].test(description))) return false;
    const amenities = { hotTub: /hot tub/, wifi: /wi-?fi/, forest: /forest view/, ocean: /ocean view/, pool: /pool/, kitchen: /kitchen/, fireplace: /fireplace/ };
    if (parsed.amenities.some(key => !amenities[key].test(description)) || parsed.excludedAmenities.length) return false;
    return parsed.pets === null || offer.pets === (parsed.pets ? 'yes' : 'no');
  }).map(offer => {
    const text = (offer.name + ' ' + offer.description).toLowerCase();
    const score = parsed?.intent.split(/\s+/).filter(term => term && text.includes(term)).length || 0;
    return { offer, score };
  }).sort((a,b) => sort === 'Lowest price' ? a.offer.total - b.offer.total : sort === 'Top rated' ? (b.offer.score || 0) - (a.offer.score || 0) : b.score - a.score);

  return <View style={styles.section}>
    <Copy kind="title">Bookable stays</Copy>
    <View style={common.wrap}>{(Object.keys(destinations) as Destination[]).map(key => <Chip key={key} label={key} selected={destination === key} onPress={() => setChosen({ query, destination: key })} />)}</View>
    <Copy kind="caption">{destination} · {travel.start} to {travel.end} · {travel.adults} adults · USD</Copy>
    {response.loading && <ActivityIndicator accessibilityLabel="Checking supplier inventory" />}
    {Boolean(error || response.error) && <Copy accessibilityLiveRegion="polite">{error || response.error}</Copy>}
    {response.error && <Button secondary label="Retry supplier search" onPress={response.retry} />}
    {response.data && !matching.length && <Copy>No matches in the supplier results for this area and these dates. Try another destination or adjust your filters.</Copy>}
    {Boolean(matching.length) && <Copy kind="caption" accessibilityLiveRegion="polite">{matching.length} supplier {matching.length === 1 ? 'stay' : 'stays'} found</Copy>}
    {matching.map(({ offer }) => <Pressable key={offer.id} accessibilityRole="button" accessibilityLabel={offer.name} onPress={() => { setBooking(false); setSelected({ offer, travel }); }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.photo}><StayImage photo={offer.photos[0] ? { image: offer.photos[0], alt: offer.name } : undefined} /></View>
      <Copy kind="bold">{offer.name}</Copy><Copy>{offer.address}</Copy><Copy kind="bold">{money(offer.total)} total</Copy>
      <Copy kind="caption" tint={color.muted}>Booking.com</Copy>
    </Pressable>)}
    {selected && <Sheet title={booking ? 'Choose dates and guests' : selected.offer.name} onClose={() => setSelected(undefined)}>
      {booking ? <BookingForm id={selected.offer.id} initial={selected.travel} /> : <>
        {selected.offer.photos.slice(0, 8).map(url => <View key={url} style={styles.photo}><StayImage photo={{ image: url, alt: selected.offer.name }} /></View>)}
        <Copy>{selected.offer.address}</Copy><Copy>{selected.offer.description}</Copy>
        <Copy kind="caption">Photos and availability from Booking.com</Copy>
        <Button label="Book this stay" onPress={() => setBooking(true)} />
      </>}
    </Sheet>}
  </View>;
}
const styles = StyleSheet.create({
  section: { gap: space.md }, card: { gap: space.xs, paddingBottom: space.md },
  pressed: { opacity: 0.76 },
  photo: { height: 185, backgroundColor: color.surface, borderRadius: radius.card, overflow: 'hidden' },
});
