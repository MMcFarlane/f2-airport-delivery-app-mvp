import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { notifyViewportChanged } from '@/src/components/ui/viewport';
import { colors, space, type } from '@/src/theme';

import { ProductCard, type ProductCardProps } from '@/src/components/store/ProductCard';

export type OriginalsCard = ProductCardProps & { id: string };

type WingsnackOriginalsProps = {
  /** "Grab-and-go meals, … from our Concourse A hub · 7–8 min" */
  subtitle: string;
  cards: OriginalsCard[];
  onShopAll: () => void;
  /** Home's horizontal padding, so the yellow band can run edge to edge. */
  bleed: number;
};

export function WingsnackOriginals({ subtitle, cards, onShopAll, bleed }: WingsnackOriginalsProps) {
  return (
    <View style={[styles.band, { marginHorizontal: -bleed, paddingHorizontal: bleed }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Wingsnack Originals</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Shop all Wingsnack" onPress={onShopAll}>
          <Text style={styles.shopAll}>Shop all</Text>
        </Pressable>
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={notifyViewportChanged}
        scrollEventThrottle={100}
        style={{ marginHorizontal: -bleed }}
        contentContainerStyle={[styles.row, { paddingHorizontal: bleed }]}>
        {cards.map(({ id, ...card }) => (
          <ProductCard key={id} {...card} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.accent,
    paddingVertical: space.xl,
    gap: space.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  title: {
    ...type.headline,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  shopAll: {
    ...type.label,
    textDecorationLine: 'underline',
  },
  subtitle: {
    ...type.body,
    fontSize: 14,
    lineHeight: 19,
    color: colors.ink,
    marginBottom: space.sm,
  },
  row: {
    gap: space.md,
  },
});
