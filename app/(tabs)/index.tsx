import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeCarousel } from '@/src/components/home/HomeCarousel';
import { HomeFeaturedCard } from '@/src/components/home/HomeFeaturedCard';
import { HomeHeader } from '@/src/components/home/HomeHeader';
import { HomeSpecialCard } from '@/src/components/home/HomeSpecialCard';
import { NeedGrid, type NeedTile } from '@/src/components/home/NeedGrid';
import { RestaurantTile } from '@/src/components/home/RestaurantTile';
import { TripBoard } from '@/src/components/home/TripBoard';
import { WingsnackOriginals } from '@/src/components/home/WingsnackOriginals';
import { restaurantHref, storeHref } from '@/src/components/store/StoreScreen';
import { Muted } from '@/src/components/ui/Screen';
import { notifyViewportChanged } from '@/src/components/ui/viewport';
import {
  activeStripLine,
  cartItemCount,
  formatCents,
  isFeaturedFood,
  isStoreItem,
  minutesRangeLabel,
  orderArrivalClock,
  progressFilled,
  PROGRESS_SEGMENTS,
  restaurantInCategory,
  storeDepartmentTitles,
  wingsnackRoute,
  type MenuItem,
  type Restaurant,
  type StoreDepartment,
} from '@/src/domain';
import { errorMessage } from '@/src/hooks/error-message';
import { useActiveCheckout } from '@/src/hooks/useActiveCheckout';
import { useCart } from '@/src/hooks/useCart';
import { useCatalog } from '@/src/hooks/useCatalog';
import { useOrderingWindow } from '@/src/hooks/useOrderingWindow';
import { useProfile } from '@/src/hooks/useProfile';
import { useTripSession } from '@/src/hooks/TripProvider';
import { colors, space } from '@/src/theme';

const restaurantsHref = '/browse/restaurants' as Href;
const featuredHref = '/browse/featured' as Href;
const specialsHref = '/browse/specials' as Href;

function placesLabel(count: number): string {
  return count === 1 ? '1 PLACE' : `${count} PLACES`;
}

export default function HomeScreen() {
  const { trip, loading, error, openSheet } = useTripSession();
  const { profile } = useProfile();
  const catalog = useCatalog();
  const { cart, addLine, reload: reloadCart } = useCart();
  const { active, reload: reloadActive } = useActiveCheckout();
  useFocusEffect(
    useCallback(() => {
      void reloadCart();
      reloadActive();
    }, [reloadCart, reloadActive]),
  );
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const window = useOrderingWindow(trip);
  const cartCount = cartItemCount(cart?.lines ?? []);
  const name = trip?.passengerName || profile?.name || 'Jordan';

  // Wingsnack leads the Restaurants row; everything else keeps its fastest-first order.
  const restaurants = useMemo(
    () => [...catalog.restaurants].sort((a, b) => Number(b.kind === 'store') - Number(a.kind === 'store')),
    [catalog.restaurants],
  );
  const originals = catalog.featured.filter(isStoreItem);
  const featuredFood = catalog.featured.filter(isFeaturedFood);
  const hub = wingsnackRoute(trip?.gate ?? null)?.hub.name;
  const range = minutesRangeLabel(originals);
  const originalsSubtitle = `Grab-and-go meals, snacks, reads and travel gear from our ${hub ? `${hub} hub` : 'hubs'}${range ? ` · ${range}` : ''}`;

  const tiles = useMemo<NeedTile[]>(() => {
    const items = [...catalog.featured, ...catalog.specials];
    const reachable = (category: 'meals' | 'coffee') =>
      restaurants.filter(
        (restaurant: Restaurant) =>
          restaurantInCategory(restaurant, items, category) && (!window || window.fits(restaurant.fastestPrepMinutes)),
      ).length;
    const store = (id: StoreDepartment, icon: NeedTile['icon']): NeedTile => ({
      id,
      title: storeDepartmentTitles[id],
      detail: 'WINGSNACK',
      icon,
      onPress: () => router.push(storeHref(id)),
    });
    return [
      {
        id: 'meals',
        title: 'Meals',
        detail: placesLabel(reachable('meals')),
        icon: { set: 'ion', name: 'restaurant-outline' },
        onPress: () => router.push(`${restaurantsHref}?category=meals` as Href),
      },
      {
        id: 'coffee',
        title: 'Coffee',
        detail: placesLabel(reachable('coffee')),
        icon: { set: 'ion', name: 'cafe-outline' },
        onPress: () => router.push(`${restaurantsHref}?category=coffee` as Href),
      },
      store('candy', { set: 'mci', name: 'candy-outline' }),
      store('newsstand', { set: 'ion', name: 'newspaper-outline' }),
      store('travel_gear', { set: 'mci', name: 'bag-suitcase-outline' }),
      store('shoes', { set: 'mci', name: 'shoe-sneaker' }),
      store('tech', { set: 'ion', name: 'flash-outline' }),
      {
        id: 'wingsnack',
        title: 'Wingsnack',
        detail: 'FOOD + MORE',
        icon: { set: 'ion', name: 'airplane-outline' },
        highlight: true,
        onPress: () => router.push(storeHref(null)),
      },
    ];
  }, [catalog.featured, catalog.specials, restaurants, window]);

  async function addItem(item: MenuItem) {
    if (!window || !window.fits(item.prepMinutes) || addingId) return;
    setAddingId(item.id);
    setAddError(null);
    try {
      await addLine({ itemId: item.id });
    } catch (caught) {
      setAddError(errorMessage(caught));
    } finally {
      setAddingId(null);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={notifyViewportChanged}
        scrollEventThrottle={100}>
        <HomeHeader
          cartCount={cartCount}
          onSearch={() => router.navigate('/browse')}
          onCart={() => router.navigate('/cart' as Href)}
        />

        {window && trip ? (
          <TripBoard
            passengerName={name}
            gate={trip.gate}
            boarding={window.boardingClock}
            departs={window.departureClock}
            deliverBy={window.deliverByClock}
            minutesLeft={window.minutesLeft}
            onEdit={openSheet}
            activeOrder={
              active
                ? {
                    line: activeStripLine(active.order.code, active.order.status, {
                      name: active.slowest.restaurantName,
                      isStore: active.slowest.restaurantKind === 'store',
                    }),
                    gate: active.order.gate,
                    clock: orderArrivalClock(active.order, trip.departureAt),
                    filled: progressFilled(active.order.status),
                    segments: PROGRESS_SEGMENTS,
                    onPress: () => router.push(`/order/${active.order.id}` as Href),
                  }
                : null
            }
          />
        ) : null}

        {loading || catalog.loading ? <Muted>Loading what can reach your gate.</Muted> : null}
        {error ? <Muted>{error}</Muted> : null}
        {catalog.error ? <Muted>{catalog.error}</Muted> : null}
        {addError ? <Muted>{addError}</Muted> : null}
        {!loading && !trip ? <Muted>Set your gate to see what can reach you before you board.</Muted> : null}

        {window && !catalog.loading ? (
          <>
            <NeedGrid title={`What do you need, ${name}?`} tiles={tiles} />

            <HomeCarousel title="Restaurants" onSeeAll={() => router.push(restaurantsHref)}>
              {restaurants.map((restaurant) => {
                const tooLate = !window.fits(restaurant.fastestPrepMinutes);
                return (
                  <RestaurantTile
                    key={restaurant.id}
                    placeId={restaurant.placeId}
                    initials={restaurant.initials}
                    markColor={restaurant.color}
                    name={restaurant.name}
                    minutes={`${restaurant.fastestPrepMinutes} MIN`}
                    tooLate={tooLate}
                    onPress={() => router.push(restaurantHref(restaurant))}
                  />
                );
              })}
            </HomeCarousel>

            {originals.length > 0 ? (
              <WingsnackOriginals
                subtitle={originalsSubtitle}
                bleed={space.xl}
                onShopAll={() => router.push(storeHref(null))}
                cards={originals.map((item) => {
                  const tooLate = !window.fits(item.prepMinutes);
                  return {
                    id: item.id,
                    name: item.name,
                    price: formatCents(item.priceCents),
                    minutes: `${item.prepMinutes} MIN`,
                    imageColor: item.imageColor,
                    imageKey: item.imageKey,
                    tooLate,
                    adding: addingId === item.id,
                    onPress: () => router.push(`/item/${item.id}` as Href),
                    onAdd: tooLate ? undefined : () => void addItem(item),
                  };
                })}
              />
            ) : null}

            <HomeCarousel title="Featured food" onSeeAll={() => router.push(featuredHref)}>
              {featuredFood.map((item) => {
                const tooLate = !window.fits(item.prepMinutes);
                return (
                  <HomeFeaturedCard
                    key={item.id}
                    name={item.name}
                    restaurantName={item.restaurantName}
                    price={formatCents(item.priceCents)}
                    minutes={`${item.prepMinutes} MIN`}
                    imageColor={item.imageColor}
                    imageKey={item.imageKey}
                    tooLate={tooLate}
                    adding={addingId === item.id}
                    onPress={() => router.push(`/item/${item.id}` as Href)}
                    onAdd={tooLate ? undefined : () => void addItem(item)}
                  />
                );
              })}
            </HomeCarousel>

            <HomeCarousel title="Specials & bundles" onSeeAll={() => router.push(specialsHref)}>
              {catalog.specials.map((item) => {
                const tooLate = !window.fits(item.prepMinutes);
                return (
                  <HomeSpecialCard
                    key={item.id}
                    name={item.name}
                    description={`${item.restaurantName} · ${item.description}`}
                    price={formatCents(item.priceCents)}
                    minutes={`${item.prepMinutes} MIN`}
                    badge={item.badge}
                    imageColor={item.imageColor}
                    imageKey={item.imageKey}
                    tooLate={tooLate}
                    onPress={() => router.push(`/item/${item.id}` as Href)}
                  />
                );
              })}
            </HomeCarousel>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: space.xl,
    // Room for the floating order pill over the tab bar.
    paddingBottom: 96,
    gap: space.xl,
  },
});
