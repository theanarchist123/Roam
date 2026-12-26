import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { color, font, layout, radius, space } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 22, tint = color.ink }: { name: IconName; size?: number; tint?: string }) {
  return <Ionicons name={name} size={size} color={tint} aria-hidden />;
}

const type = StyleSheet.create({
  regular: { fontFamily: font.regular, fontSize: 15, lineHeight: 23 },
  medium: { fontFamily: font.medium, fontSize: 15, lineHeight: 21 },
  semibold: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21 },
  bold: { fontFamily: font.bold, fontSize: 16, lineHeight: 22 },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 17 },
  title: { fontFamily: font.bold, fontSize: 29, lineHeight: 40, letterSpacing: -1.05 },
  display: { fontFamily: font.bold, fontSize: 49, lineHeight: 65, letterSpacing: -2.9 },
});

export function Copy({ kind = 'regular', tint = color.ink, style, ...props }: TextProps & {
  kind?: keyof typeof type;
  tint?: string;
}) {
  return <Text {...props} style={[type[kind], { color: tint }, style]} />;
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return <Copy accessibilityLabel="Roam" kind="display" style={[styles.brand, compact && styles.compactBrand]}>roam</Copy>;
}

export function RoundButton({ icon, label, onPress, solid = false, tint, selected, style }: {
  icon: IconName; label: string; onPress(): void; solid?: boolean; tint?: string; selected?: boolean; style?: ViewStyle;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
      onPress={onPress} style={({ pressed }) => [styles.round, solid && styles.white, style, pressed && styles.pressed]}>
      <Icon name={icon} tint={tint} />
    </Pressable>
  );
}

export function Button({ label, onPress, left, right, secondary = false, disabled = false, busy = false }: {
  label: string; onPress(): void; left?: IconName; right?: IconName; secondary?: boolean; disabled?: boolean; busy?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy}
      onPress={onPress} style={({ pressed }) => [styles.button, secondary && styles.secondary, (disabled || busy || pressed) && styles.pressed]}>
      {left && <Icon name={left} />}
      {busy ? <ActivityIndicator color={color.ink} /> : <Copy kind="bold" style={{ flexShrink: 1, textAlign: 'center' }}>{label}</Copy>}
      {right && <View style={styles.buttonRight}><Icon name={right} /></View>}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon, yellow = false }: {
  label: string; selected: boolean; onPress(): void; icon?: IconName; yellow?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
      style={({ pressed }) => [styles.chip, yellow && styles.categoryChip, selected && (yellow ? styles.yellow : styles.lavender), pressed && styles.pressed]}>
      {icon && <Icon name={icon} size={19} />}
      <Copy kind={selected ? 'bold' : 'medium'}>{label}</Copy>
    </Pressable>
  );
}

export function Page({ children, tabs = false, fullscreen = false }: PropsWithChildren<{ tabs?: boolean; fullscreen?: boolean }>) {
  return (
    <SafeAreaView style={styles.page} edges={fullscreen ? [] : ['top', 'left', 'right']}>
      <ScrollView style={styles.page} contentContainerStyle={[styles.content, fullscreen && styles.fullscreen, tabs && styles.tabSpace]}
        keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function StateMessage({ icon, title, message, action, onAction }: {
  icon: IconName; title: string; message?: string; action?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.state}>
      <View style={styles.stateIcon}><Icon name={icon} size={29} tint={color.purple} /></View>
      <Copy kind="title" style={styles.center}>{title}</Copy>
      {message && <Copy tint={color.muted} style={styles.center}>{message}</Copy>}
      {action && onAction && <Button label={action} onPress={onAction} />}
    </View>
  );
}

export function Row({ icon, title, detail, onPress, lavender = false }: {
  icon: IconName; title: string; detail?: string; onPress(): void; lavender?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => [styles.item, lavender && styles.itemLavender, pressed && styles.pressed]}>
      <View style={[styles.rowIcon, lavender && styles.rowIconLavender]}><Icon name={icon} tint={lavender ? color.purple : color.ink} /></View>
      <View style={styles.grow}>
        <Copy kind={lavender ? 'bold' : 'medium'}>{title}</Copy>
        {detail && <Copy kind="caption" tint={color.muted}>{detail}</Copy>}
      </View>
      <Icon name="chevron-forward" size={18} tint={lavender ? color.purple : color.ink} />
    </Pressable>
  );
}

export const common = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  grow: { flex: 1 },
  muted: { color: color.muted },
  input: { fontFamily: font.medium, fontSize: 15, lineHeight: 22, color: color.ink, padding: 0 },
});

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.white },
  content: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', padding: space.edge, paddingBottom: space.section, gap: space.lg },
  fullscreen: { maxWidth: undefined, padding: 0, gap: 0 },
  tabSpace: { paddingBottom: layout.tabHeight + space.xxl },
  brand: { fontSize: 52, lineHeight: 59, letterSpacing: -5 },
  compactBrand: { fontSize: 34, lineHeight: 38, letterSpacing: -3 },
  round: { width: layout.touch, height: layout.touch, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: color.surface },
  white: { backgroundColor: color.white },
  pressed: { opacity: 0.67 },
  button: { minHeight: 54, paddingVertical: space.md, paddingHorizontal: space.lg, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.md, backgroundColor: color.yellow },
  secondary: { backgroundColor: color.white, borderColor: color.border, borderWidth: 1 },
  buttonRight: { position: 'absolute', right: space.lg },
  chip: { minHeight: 44, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: color.surface, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  categoryChip: { paddingHorizontal: space.md },
  yellow: { backgroundColor: color.yellow },
  lavender: { backgroundColor: color.lavender },
  state: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl, paddingHorizontal: space.lg },
  center: { textAlign: 'center' },
  stateIcon: { borderRadius: radius.card, backgroundColor: color.lavenderLight, padding: space.lg },
  item: { minHeight: 58, padding: space.md, alignItems: 'center', flexDirection: 'row', gap: space.md, backgroundColor: color.white, borderRadius: radius.input },
  itemLavender: { backgroundColor: color.lavenderLight },
  rowIcon: { borderRadius: radius.input, backgroundColor: color.surface, padding: space.sm },
  rowIconLavender: { backgroundColor: color.white },
  grow: { flex: 1 },
});
