import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { PlusButton } from '@/src/components/home/PlusButton';
import { Photo } from '@/src/components/ui/Photo';
import { colors, radii, type } from '@/src/theme';
import { markInk } from '@/src/theme/contrast';

export type ProductCardProps = {
  name: string;
  price: string;
  minutes: string;
  imageColor: string;
  imageKey: string | null;
  tooLate: boolean;
  adding: boolean;
  onPress: () => void;
  onAdd?: () => void;
  /** Width overrides, such as a two-column grid. */
  style?: StyleProp<ViewStyle>;
};

/** A Wingsnack product: photo with its delivery time, name, price and an add button. */
export function ProductCard({
  name,
  price,
  minutes,
  imageColor,
  imageKey,
  tooLate,
  adding,
  onPress,
  onAdd,
  style,
}: ProductCardProps) {
  const caption = markInk(imageColor);
  return (
    <View style={[styles.card, style]}>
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
