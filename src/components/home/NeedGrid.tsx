import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, space, type } from '@/src/theme';

export type NeedTile = {
  id: string;
  title: string;
  /** "7 PLACES" or "WINGSNACK". */
  detail: string;
  icon: { set: 'ion'; name: keyof typeof Ionicons.glyphMap } | { set: 'mci'; name: keyof typeof MaterialCommunityIcons.glyphMap };
  /** The Wingsnack tile is drawn in the accent yellow. */
  highlight?: boolean;
  onPress: () => void;
};

/** Home's "What do you need" grid: four tiles a row. */
export function NeedGrid({ title, tiles }: { title: string; tiles: NeedTile[] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.grid}>
        {tiles.map((tile) => (
          <Pressable
            key={tile.id}
            accessibilityRole="button"
            accessibilityLabel={`${tile.title}, ${tile.detail.toLowerCase()}`}
            onPress={tile.onPress}
            style={({ pressed }) => [styles.tile, tile.highlight && styles.highlight, pressed && styles.pressed]}>
            {tile.icon.set === 'ion' ? (
              <Ionicons name={tile.icon.name} size={24} color={colors.ink} />
            ) : (
              <MaterialCommunityIcons name={tile.icon.name} size={24} color={colors.ink} />
            )}
            <Text style={styles.tileTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {tile.title}
            </Text>
            <Text style={styles.detail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {tile.detail}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const GAP = space.sm;

const styles = StyleSheet.create({
  section: {
    gap: space.md,
  },
  title: {
    ...type.headline,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  tile: {
    // Four a row: each starts under a quarter and grows to share the gaps.
    width: '22%',
    flexGrow: 1,
    aspectRatio: 0.98,
    backgroundColor: colors.surface,
    borderRadius: radii.thumb,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 2,
  },
  highlight: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  tileTitle: {
    ...type.label,
    fontSize: 12.5,
    lineHeight: 16,
    letterSpacing: -0.2,
  },
  detail: {
    ...type.badge,
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.2,
    color: colors.muted,
  },
  pressed: {
    opacity: 0.85,
  },
});
