import { createRef, useEffect, useMemo, useState, type ComponentProps, type ComponentRef } from 'react';
import { useReducedMotion } from '@/ui/use-motion';
import { BlurTargetView, BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { Animated, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font, radius, space } from '@/theme';
import { Icon, type IconName } from '@/ui/base';

const tabs: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'home', title: 'Home', icon: 'home-outline', active: 'home' },
  { name: 'search', title: 'Search', icon: 'search-outline', active: 'search' },
  { name: 'trips', title: 'Trips', icon: 'calendar-outline', active: 'calendar' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', active: 'person' },
];

function TabButton({ reduced, children, ...props }: ComponentProps<typeof PlatformPressable> & { reduced: boolean }) {
  const selected = Boolean(props['aria-selected'] ?? props.accessibilityState?.selected);
  const [selection] = useState(() => new Animated.Value(selected ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      selection.setValue(selected ? 1 : 0);
      return;
    }
    const transition = Animated.timing(selection, {
      toValue: selected ? 1 : 0,
      duration: 180,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    transition.start();
    return () => transition.stop();
  }, [reduced, selected, selection]);

  return <PlatformPressable {...props} hoverEffect={{ color: color.white, hoverOpacity: 0.45, activeOpacity: 0.6 }}>
    <Animated.View pointerEvents="none" style={[styles.highlight, { opacity: selection }]} />
    {children}
  </PlatformPressable>;
}

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  const targets = useMemo(() => Object.fromEntries(tabs.map(tab => [tab.name, createRef<ComponentRef<typeof View>>()])), []);
  return (
    <Tabs safeAreaInsets={{ bottom: 0 }} screenLayout={({ route, children }) => (
      <BlurTargetView ref={targets[route.name]} style={{ flex: 1 }}>{children}</BlurTargetView>
    )} screenOptions={({ route }) => ({
      animation: reduced ? 'none' : 'fade',
      headerShown: false,
      tabBarHideOnKeyboard: true,
      tabBarActiveTintColor: color.ink,
      tabBarInactiveTintColor: color.ink,
      tabBarLabelPosition: 'below-icon',
      tabBarLabelStyle: styles.label,
      tabBarItemStyle: styles.item,
      tabBarButton: (props) => <TabButton {...props} reduced={reduced} />,
      tabBarStyle: [styles.bar, { bottom: Math.max(bottom, space.sm), height: 55 + 19 * fontScale }],
      tabBarBackground: () => <View style={styles.glass}><BlurView blurTarget={targets[route.name]} blurMethod="dimezisBlurViewSdk31Plus" intensity={72} tint="light" style={StyleSheet.absoluteFill} /></View>,
    })}>
      {tabs.map(({ name, title, icon, active }) => (
        <Tabs.Screen key={name} name={name} options={{
          title,
          tabBarIcon: ({ focused }) => <Icon name={focused ? active : icon} size={23} />,
        }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: space.md, right: space.md, height: 70, borderRadius: radius.pill,
    borderTopWidth: 0, backgroundColor: 'transparent', padding: space.xs,
    boxShadow: '0px 6px 26px rgba(12,15,35,0.16)',
  },
  glass: { ...StyleSheet.absoluteFill, borderWidth: 1, borderColor: color.white, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.52)' },
  item: { borderRadius: radius.pill, overflow: 'hidden', paddingTop: space.xs, paddingBottom: space.xs },
  highlight: { ...StyleSheet.absoluteFill, borderRadius: radius.pill, backgroundColor: 'rgba(255,198,41,0.68)' },
  label: { fontFamily: font.semibold, fontSize: 11, lineHeight: 15 },
});
