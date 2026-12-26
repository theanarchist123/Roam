import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { amenityLabels, money, type Amenity, type Stay, type StayPhoto } from '@/domain/stays';
import { useLocal } from '@/state/local';
import { color, radius, space } from '@/theme';
import { common, Copy, Icon, RoundButton, type IconName } from '@/ui/base';

const icons: Record<Amenity, IconName> = {
  hotTub: 'water-outline', wifi: 'wifi-outline', forest: 'leaf-outline', pool: 'water-outline',
  ocean: 'boat-outline', fireplace: 'flame-outline', kitchen: 'restaurant-outline',
};

export function amenityIcon(amenity: Amenity) { return icons[amenity]; }

export function StayImage({ photo }: { photo?: StayPhoto }) {
  if (!photo) return <View style={styles.placeholder}><Icon name="image-outline" size={34} tint={color.muted} /></View>;
  return <Image source={photo.image} accessibilityLabel={photo.alt} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />;
}

export function SaveButton({ stay }: { stay: Stay }) {
  const { saved, toggleSaved } = useLocal();
  const active = saved.includes(stay.id);
  return <RoundButton icon={active ? 'heart' : 'heart-outline'} label={active ? 'Remove saved stay' : 'Save stay'}
    tint={active ? color.purple : color.ink} selected={active} onPress={() => toggleSaved(stay.id)} />;
}

export function HeroCard({ stay, onPress }: { stay: Stay; onPress(): void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={stay.title} onPress={onPress}
      style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
      <StayImage photo={stay.photos[0]} />
      <LinearGradient colors={['transparent', color.shade]} style={styles.heroShade} />
      <View style={styles.rating}><Icon name="star" size={15} /><Copy kind="bold">{stay.rating.toFixed(1)}</Copy></View>
      <View style={styles.heroFooter}>
        <View style={common.grow}>
          <View style={common.row}><Icon name="location" size={15} tint={color.white} /><Copy kind="caption" tint={color.white}>{stay.location}</Copy></View>
          <Copy kind="title" tint={color.white} style={styles.heroTitle}>{stay.title}</Copy>
        </View>
        <View style={styles.heroArrow}><Icon name="chevron-forward" /></View>
      </View>
    </Pressable>
  );
}

export function ListingRow({ stay, onPress }: { stay: Stay; onPress(): void }) {
  return (
    <View style={styles.listing}>
      <Pressable accessibilityRole="link" accessibilityLabel={stay.title} onPress={onPress}
        style={({ pressed }) => [styles.listingLink, pressed && styles.pressed]}>
        <View style={styles.thumbnail}><StayImage photo={stay.photos[0]} /></View>
        <View style={styles.detail}>
          <Copy kind="bold" numberOfLines={2} style={styles.listTitle}>{stay.title}</Copy>
          <View style={common.row}><Icon name="location" size={13} tint={color.muted} /><Copy kind="caption" tint={color.muted} numberOfLines={1} style={common.grow}>{stay.location}</Copy></View>
          <View style={common.row}>
            <Icon name="star" size={16} tint={color.amber} />
            <Copy kind="caption">{stay.rating.toFixed(1)} <Copy kind="caption" tint={color.muted}>({stay.reviewCount})</Copy></Copy>
          </View>
          <View style={styles.tags}>
            {stay.amenities.slice(0, stay.allowsPets ? 1 : 2).map((amenity) => (
              <View key={amenity} style={styles.tag}><Icon name={amenityIcon(amenity)} size={12} /><Copy kind="caption" style={styles.tagText}>{amenityLabels[amenity]}</Copy></View>
            ))}
            {stay.allowsPets && <View style={styles.tag}><Icon name="paw" size={12} /><Copy kind="caption" style={styles.tagText}>Pets</Copy></View>}
          </View>
          <Copy kind="bold" style={styles.price}>{money(stay.price)} <Copy kind="caption" tint={color.muted}>/ night</Copy></Copy>
        </View>
      </Pressable>
      <View style={styles.save}><SaveButton stay={stay} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  hero: { aspectRatio: 1.26, minHeight: 220, borderRadius: radius.card, overflow: 'hidden', backgroundColor: color.surface },
  heroShade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '65%' },
  rating: { position: 'absolute', top: space.md, right: space.md, borderRadius: radius.pill, backgroundColor: color.white,
    paddingVertical: space.sm, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  heroFooter: { position: 'absolute', bottom: space.lg, left: space.lg, right: space.lg, flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' },
  heroTitle: { marginTop: space.xs, fontSize: 27, lineHeight: 36, maxWidth: 275 },
  heroArrow: { width: 54, height: 54, borderRadius: radius.pill, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  listing: { borderBottomWidth: 1, borderColor: color.border, paddingBottom: space.md },
  listingLink: { flexDirection: 'row', gap: space.md },
  thumbnail: { width: '38%', minHeight: 139, borderRadius: radius.input, overflow: 'hidden', backgroundColor: color.surface },
  detail: { flex: 1, gap: space.xs, paddingVertical: space.xs },
  listTitle: { fontSize: 17, lineHeight: 25, letterSpacing: -0.45,  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  tag: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm, paddingVertical: space.xs, backgroundColor: color.surface, borderRadius: radius.pill },
  tagText: { fontSize: 10, lineHeight: 16 },
  price: { fontSize: 19, lineHeight: 29 },
  save: { position: 'absolute', left: space.xs, top: space.xs },
});
