import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { orderArrivalClock, pillStatusLabel } from '@/src/domain';
import { useActiveCheckout } from '@/src/hooks/useActiveCheckout';
import { useTripSession } from '@/src/hooks/TripProvider';
import { colors, type } from '@/src/theme';

const hrefs: Record<string, Href> = {
  index: '/',
  browse: '/browse',
  flight: '/flight' as Href,
  orders: '/orders',
  account: '/account',
};

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'home',
  browse: 'search',
  flight: 'airplane-outline',
  orders: 'receipt',
  account: 'person-outline',
};

type AppTabBarProps = {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  descriptors: Record<string, { options: { title?: string; hidden?: boolean } }>;
};

export function AppTabBar({ state, descriptors }: AppTabBarProps) {
  const insets = useSafeAreaInsets();
  const { trip } = useTripSession();
  const { active, reload } = useActiveCheckout();
  const current = state.routes[state.index]?.name;
  useEffect(() => {
    reload();
  }, [current, reload]);
  // The Orders tab shows the order in full, so the pill stays off there.
  const pill = active && current !== 'orders' ? active.order : null;

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {pill ? (
        <View style={styles.pillDock} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Order ${pill.code}, ${pillStatusLabel(pill.status)}, ${orderArrivalClock(pill, trip?.departureAt)}. Open order`}
            onPress={() => router.push(`/order/${pill.id}` as Href)}
            style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
            <Ionicons name="chevron-up" size={14} color={colors.accent} />
            <Text style={styles.pillCode}>{pill.code}</Text>
            <Text style={styles.pillStatus}>{pillStatusLabel(pill.status)}</Text>
            <Text style={styles.pillCode}>{orderArrivalClock(pill, trip?.departureAt)}</Text>
          </Pressable>
        </View>
      ) : null}
      {state.routes.map((route, index) => {
        if (!hrefs[route.name] || descriptors[route.key]?.options.hidden) return null;
        const focused = state.index === index;
        const label = descriptors[route.key]?.options.title ?? route.name;
        const icon = icons[route.name] ?? 'ellipse';

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={() => {
              router.navigate(hrefs[route.name] ?? '/');
            }}
            style={styles.item}>
            <View style={[styles.indicator, focused && styles.indicatorOn]} />
            <Ionicons name={icon} size={22} color={focused ? colors.ink : colors.tabInactive} />
            <Text style={[styles.label, focused ? styles.labelOn : styles.labelOff]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingTop: 8,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: 'transparent',
  },
  indicatorOn: {
    backgroundColor: colors.accent,
  },
  label: {
    ...type.badge,
    fontSize: 11,
    letterSpacing: 0,
  },
  labelOn: {
    color: colors.ink,
  },
  labelOff: {
    color: colors.tabInactive,
  },
  pillDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '100%',
    alignItems: 'center',
    paddingBottom: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  pillCode: {
    ...type.badge,
    color: colors.accent,
  },
  pillStatus: {
    ...type.label,
    fontSize: 13,
    lineHeight: 16,
    color: colors.surface,
  },
  pressed: {
    opacity: 0.85,
  },
});
