import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { amenityLabels, money } from '@/domain/stays';
import { defaultTravel } from '@/domain/offers';
import { capture } from '@/state/analytics';
import { useStay } from '@/state/catalog';
import { color, radius, space } from '@/theme';
import { Button, Copy, Icon, Page, RoundButton, Row, StateMessage, common } from '@/ui/base';
import { BookingForm } from '@/ui/booking-form';
import { SaveButton, StayImage, amenityIcon } from '@/ui/listings';
import { PolicySheet, Sheet } from '@/ui/policy-sheet';

type Panel = 'ask' | 'cancellation' | 'host' | 'booking' | 'share';

export default function StayDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stay, loading, error, sample, retry } = useStay(id);
  const { top, bottom } = useSafeAreaInsets();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [panel, setPanel] = useState<Panel | null>(null);
  const back = () => router.canGoBack() ? router.back() : router.replace('/home');
  const stayId = stay?.id;

  useEffect(() => {
    if (stayId) capture('stay_opened', { mode: sample ? 'sample' : 'live' });
  }, [sample, stayId]);

  if (loading) return <Page><ActivityIndicator accessibilityLabel="Loading stay" color={color.purple} /></Page>;
  if (error) return <Page><StateMessage icon="alert-circle-outline" title="Could not load this stay" message={error} action="Retry" onAction={retry} /></Page>;
  if (!stay) return <Page><StateMessage icon="home-outline" title="Stay unavailable" action="Explore stays" onAction={back} /></Page>;

  const photo = Math.min(photoIndex, Math.max(0, stay.photos.length - 1));
  const cancellation = stay.policies.find((policy) => policy.topic === 'cancellation');
  const shareLink = Linking.createURL('/stay/' + stay.id);
  const close = () => setPanel(null);

  return (
    <View style={common.grow}>
      <Page fullscreen>
        <View style={styles.hero}>
          <StayImage photo={stay.photos[photo]} />
          <View style={[styles.actions, common.spread, { top: top + space.md }]}>
            <RoundButton icon="chevron-back" label="Go back" solid onPress={back} />
            <View style={common.row}>
              <RoundButton icon="share-outline" label="Share this stay" solid onPress={() => {
                void Share.share({ message: stay.title + '\n' + shareLink }).catch(() => setPanel('share'));
              }} />
              <SaveButton stay={stay} />
            </View>
          </View>
          {stay.photos.length > 1 && (
            <View style={styles.gallery}>
              <RoundButton icon="chevron-back" label="Previous photo" solid onPress={() => setPhotoIndex((photo + stay.photos.length - 1) % stay.photos.length)} />
              <View style={styles.count}><Copy kind="caption" tint={color.white}>{photo + 1} / {stay.photos.length}</Copy></View>
              <RoundButton icon="chevron-forward" label="Next photo" solid onPress={() => setPhotoIndex((photo + 1) % stay.photos.length)} />
            </View>
          )}
        </View>
        <View style={styles.body}>
          <View style={common.spread}>
            <Copy accessibilityRole="header" kind="title" style={[styles.title, common.grow]}>{stay.title}</Copy>
            <View style={styles.rating}>
              <View style={common.row}><Icon name="star" size={19} tint={color.amber} /><Copy kind="bold">{stay.rating.toFixed(1)}</Copy></View>
              <Copy kind="caption" tint={color.muted}>({stay.reviewCount})</Copy>
            </View>
          </View>
          <View style={common.row}><Icon name="location" size={18} /><Copy kind="medium">{stay.location}</Copy></View>
          <View style={styles.amenities}>
            {stay.amenities.map((amenity) => <View key={amenity} style={styles.amenity}><Icon name={amenityIcon(amenity)} /><Copy kind="caption">{amenityLabels[amenity]}</Copy></View>)}
            {stay.allowsPets && <View style={styles.amenity}><Icon name="paw" /><Copy kind="caption">Pet Friendly</Copy></View>}
          </View>
          <Row title="Ask about policies" detail="Cancellation, house rules, pets, check-in and more." icon="chatbubble-ellipses-outline" lavender onPress={() => setPanel('ask')} />
          {cancellation && <Row title={cancellation.title} detail={cancellation.text} icon="document-text-outline" lavender onPress={() => setPanel('cancellation')} />}
          <Row title={'Hosted by ' + stay.host.name} detail={stay.host.superhost ? 'Superhost' : 'Roam host'} icon="person-outline" onPress={() => setPanel('host')} />
          <Copy kind="bold">About this stay</Copy>
          <Copy tint={color.muted}>{stay.description}</Copy>
          <Copy kind="caption" tint={color.muted}>Up to {stay.capacity} guests{sample ? ' · Sample stay with illustrative photography' : ''}</Copy>
        </View>
      </Page>
      <View style={[styles.footer, { paddingBottom: Math.max(bottom, space.md) }]}>
        <View>
          <View style={styles.priceLine}>
            <Copy kind="title">{money(stay.price)}</Copy>
            <Copy kind="caption" tint={color.muted}>/ night</Copy>
          </View>
          <Copy kind="caption" tint={color.muted}>USD</Copy>
        </View>
        <View style={{ flexGrow: 1, minWidth: 150 }}>
          {stay.serpApiPropertyToken && !sample
            ? <Button label="Book this stay" onPress={() => setPanel('booking')} />
            : <Button label="Find bookable stays" onPress={() => router.navigate(sample ? '/auth/sign-in' : '/search')} />}
        </View>
      </View>
      {panel === 'ask' && <PolicySheet stay={stay} sample={sample} onClose={close} onSupport={() => { close(); router.push('/support'); }} />}
      {panel === 'cancellation' && cancellation && <Sheet title={cancellation.title} onClose={close}><Copy selectable>{cancellation.text}</Copy><Copy kind="caption" tint={color.muted}>Source · {stay.title}</Copy></Sheet>}
      {panel === 'host' && <Sheet title={'Hosted by ' + stay.host.name} onClose={close}><Copy>{stay.host.superhost ? 'Superhost' : 'Roam host'} · {stay.location}</Copy></Sheet>}
      {panel === 'booking' && stay.serpApiPropertyToken && <Sheet title="Choose dates and guests" onClose={close}><BookingForm id={stay.serpApiPropertyToken} initial={defaultTravel()} /></Sheet>}
      {panel === 'share' && <Sheet title="Share this stay" onClose={close}><Copy selectable>{shareLink}</Copy></Sheet>}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { aspectRatio: 1.08, backgroundColor: color.surface },
  actions: { position: 'absolute', left: space.lg, right: space.lg },
  gallery: { position: 'absolute', bottom: space.lg, right: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  count: { backgroundColor: color.shade, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.sm },
  body: { gap: space.md, padding: space.edge },
  title: { fontSize: 31, lineHeight: 43 },
  rating: { alignItems: 'center', backgroundColor: color.surface, borderRadius: radius.input, padding: space.md },
  amenities: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderColor: color.border },
  amenity: { alignItems: 'center', gap: space.xs, minWidth: 66, flexGrow: 1 },
  priceLine: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: space.xs },
  footer: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingHorizontal: space.edge, paddingTop: space.md, backgroundColor: color.white, borderTopWidth: 1, borderColor: color.border },
});
