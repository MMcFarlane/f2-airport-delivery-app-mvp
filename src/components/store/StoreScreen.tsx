import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAddItem } from '@/src/components/browse/useAddItem';
import { CartBar } from '@/src/components/menu/CartBar';
import { useDiscountPercents } from '@/src/components/menu/RestaurantMenu';
import { LaterScreen } from '@/src/components/ui/LaterScreen';
import { Muted } from '@/src/components/ui/Screen';
import { WingsnackLogo } from '@/src/components/ui/WingsnackLogo';
import { createDataSource } from '@/src/data';
import {
  arrivalLine,
  cartArrival,
  cartFoodCents,
  cartItemCount,
  formatCents,
  formatClock,
  minutesRangeLabel,
  storeDepartments,
  storeDepartmentTitles,
  wingsnackRoute,
  type MenuItem,
  type StoreDepartment,
} from '@/src/domain';
import { useAsyncValue } from '@/src/hooks/useAsyncValue';
import { useCart } from '@/src/hooks/useCart';
import { useOrderingWindow } from '@/src/hooks/useOrderingWindow';
import { useTripSession } from '@/src/hooks/TripProvider';
import { colors, radii, space, type } from '@/src/theme';

import { ProductCard } from './ProductCard';

export const WINGSNACK_STORE_ID = 'wingsnack';

/** `/store/all` or `/store/candy`, optionally with a search. */
export function storeHref(department: StoreDepartment | null, query?: string): Href {
  const search = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  return `/store/${department ?? 'all'}${search}` as Href;
}

/** Wingsnack opens its store; restaurants open their menu. */
export function restaurantHref(restaurant: { id: string; kind?: 'restaurant' | 'store' }): Href {
  return restaurant.kind === 'store' || restaurant.id === WINGSNACK_STORE_ID
    ? storeHref(null)
    : (`/restaurant/${restaurant.id}` as Href);
}

type Shelf = StoreDepartment | 'all';

/** The Wingsnack store: department chips, a search, and a two-column grid of products and bundles. */
export function StoreScreen({ department, initialQuery }: { department: Shelf; initialQuery: string }) {
  const insets = useSafeAreaInsets();
  const { trip } = useTripSession();
  const window = useOrderingWindow(trip);
  const { cart, addLine, reload: reloadCart } = useCart();
  useFocusEffect(
    useCallback(() => {
      void reloadCart();
    }, [reloadCart]),
  );
  const { addItem, addingId, error: addError } = useAddItem(addLine);
  const [shelf, setShelf] = useState<Shelf>(department);
  const [query, setQuery] = useState(initialQuery);
  const loaded = useAsyncValue(async () => {
    const data = await createDataSource();
    const [items, specials] = await Promise.all([data.catalog.listMenu(WINGSNACK_STORE_ID), data.catalog.listSpecials()]);
    // Bundles sit on their department's shelf, ahead of single items.
    return [...specials.filter((item) => item.restaurantId === WINGSNACK_STORE_ID), ...items];
  }, []);
  const percents = useDiscountPercents(cart?.lines ?? []);

  if (loaded.loading) return <LaterScreen title="Wingsnack" body="Loading the store." />;
  if (loaded.error) return <LaterScreen title="Wingsnack" body={loaded.error} />;

  const items = loaded.value;
  const needle = query.trim().toLowerCase();
  const shown = items.filter((item) => {
    if (needle) return `${item.name} ${item.description} ${item.category ?? ''}`.toLowerCase().includes(needle);
    return shelf === 'all' || item.department === shelf;
  });
  const route = wingsnackRoute(trip?.gate ?? null);
  const range = minutesRangeLabel(items);
  const priced = (cart?.lines ?? []).map((line) => ({
    priceCents: line.priceCents,
    quantity: line.quantity,
    prepMinutes: line.prepMinutes,
    discountPercent: line.discountCode ? (percents[line.discountCode.toUpperCase()] ?? 0) : 0,
  }));
  const count = cartItemCount(priced);
  const arrival =
    window && trip && priced.length > 0
      ? arrivalLine(trip.gate, formatClock(cartArrival(window.now, priced.map((line) => line.prepMinutes))))
      : null;

  return (
    <View style={styles.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: count > 0 ? 128 : 32 }}>
        <View style={[styles.hero, { paddingTop: insets.top + space.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </Pressable>
          <WingsnackLogo size={34} />
          <Text style={styles.heroCopy}>
            Food boxes, snacks, drinks, reads and travel gear
            {route ? ` from our ${route.hub.name} hub` : ''}
            {trip && range ? ` · ${range} to ${trip.gate}` : ''}
          </Text>
          <View style={styles.search}>
            <Ionicons name="search" size={18} color={colors.placeholder} />
            <TextInput
              accessibilityLabel="Search Wingsnack"
              value={query}
              onChangeText={setQuery}
              placeholder="Search Wingsnack"
              placeholderTextColor={colors.placeholder}
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
              style={styles.searchInput}
            />
          </View>
        </View>

        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          {(['all', ...storeDepartments] as Shelf[]).map((id) => {
            const on = id === shelf && !needle;
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  setShelf(id);
                  setQuery('');
                }}
                style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipLabel, on && styles.chipLabelOn]}>
                  {id === 'all' ? 'All' : storeDepartmentTitles[id]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.grid}>
          {addError ? <Muted>{addError}</Muted> : null}
          {shown.length === 0 ? <Muted>Nothing matches.</Muted> : null}
          {shown.map((item: MenuItem) => {
            const tooLate = window ? !window.fits(item.prepMinutes) : true;
            return (
              <ProductCard
                key={item.id}
                style={styles.cell}
                name={item.name}
                price={formatCents(item.priceCents)}
                minutes={`${item.prepMinutes} MIN`}
                imageColor={item.imageColor}
                imageKey={item.imageKey}
                tooLate={tooLate}
                adding={addingId === item.id}
                onPress={() => router.push(`/item/${item.id}` as Href)}
                onAdd={() => void addItem(item, !tooLate)}
              />
            );
          })}
        </View>
      </ScrollView>

      {count > 0 ? (
        <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <CartBar
            count={count}
            arrival={arrival}
            total={formatCents(cartFoodCents(priced))}
            onPress={() => router.push('/cart' as Href)}
          />
        </View>
      ) : null}
    </View>
  );
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.navigate('/');
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    backgroundColor: colors.accent,
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
    gap: space.md,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: {
    ...type.body,
    color: colors.ink,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
    paddingHorizontal: space.lg,
    minHeight: 48,
  },
  searchInput: {
    ...type.body,
    flex: 1,
    color: colors.ink,
    paddingVertical: space.md,
  },
  chips: {
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
  },
  chip: {
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  chipOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipLabel: {
    ...type.label,
    fontSize: 14,
  },
  chipLabelOn: {
    color: colors.surface,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
    paddingHorizontal: space.xl,
  },
  cell: {
    width: '47%',
    flexGrow: 1,
  },
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
  },
  pressed: {
    opacity: 0.85,
  },
});
