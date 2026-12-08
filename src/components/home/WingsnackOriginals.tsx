import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Photo } from '@/src/components/ui/Photo';
import { notifyViewportChanged } from '@/src/components/ui/viewport';
import { colors, radii, space, type } from '@/src/theme';
import { markInk } from '@/src/theme/contrast';

import { PlusButton } from './PlusButton';

export type OriginalsCard = {
  id: string;
  name: string;
  price: string;
  minutes: string;
  imageColor: string;
  imageKey: string | null;
  tooLate: boolean;
  adding: boolean;
  onPress: () => void;
  onAdd?: () => void;
};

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
        {cards.map((card) => (
          <ProductCard key={card.id} {...card} />
        ))}
      </ScrollView>
    </View>
  );
}

function ProductCard({ name, price, minutes, imageColor, imageKey, tooLate, adding, onPress, onAdd }: OriginalsCard) {
  const caption = markInk(imageColor);
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${name}`}
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.pressed]}>
        <Photo
          color={imageColor}
          imageKey={imageKey}
          style={[styles.photo, tooLate && styles.photoLate]}
          fallback={<Text style={[styles.caption, { color: caption }]}>Product photo</Text>}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{minutes}</Text>
          </View>
        </Photo>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
      </Pressable>
      <View style={styles.footer}>
        <View style={styles.priceBlock}>
          <Text style={styles.price}>{price}</Text>
          {tooLate ? <Text style={styles.late}>Too late</Text> : null}
        </View>
        <PlusButton
          label={tooLate ? `${name} is too late to add` : `Add ${name}`}
          disabled={tooLate || adding}
          onPress={onAdd}
        />
      </View>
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
  card: {
    width: 140,
    backgroundColor: colors.surface,
    borderRadius: radii.thumb,
    overflow: 'hidden',
  },
  photo: {
    height: 92,
    padding: 8,
    justifyContent: 'space-between',
  },
  photoLate: {
    opacity: 0.55,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.ink,
    borderRadius: radii.badge,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  badgeText: {
    ...type.badge,
    fontSize: 11,
    lineHeight: 14,
    color: colors.accent,
  },
  caption: {
    ...type.body,
    fontSize: 11,
    lineHeight: 14,
    alignSelf: 'flex-end',
    opacity: 0.8,
  },
  name: {
    ...type.label,
    fontSize: 14,
    lineHeight: 18,
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 10,
    paddingBottom: 10,
    paddingTop: 6,
  },
  priceBlock: {
    flex: 1,
  },
  price: {
    ...type.label,
    fontSize: 14,
  },
  late: {
    ...type.badge,
    fontSize: 10,
    color: colors.danger,
    letterSpacing: 0,
  },
  pressed: {
    opacity: 0.85,
  },
});
