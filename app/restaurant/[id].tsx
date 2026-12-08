import { useLocalSearchParams } from 'expo-router';

import { RestaurantMenu } from '@/src/components/menu/RestaurantMenu';

export default function RestaurantMenuRoute() {
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const tab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  return <RestaurantMenu key={`${id}:${tab ?? ''}`} id={id ?? ''} initialTab={tab ?? null} />;
}
