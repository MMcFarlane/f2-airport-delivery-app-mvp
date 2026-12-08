import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/src/theme';

const wings = require('../../../assets/images/wingsnack-wings.png');

/** `assets/images/wingsnack-wings.png` is 271 × 90. Regenerate it with `npm run brand:assets`. */
const WINGS_ASPECT = 271 / 90;

type WingsnackLogoProps = {
  /** Height of the wings in points. The wordmark scales with it. */
  size: number;
  /** `light` sets the wordmark in white, for dark backgrounds. */
  tone?: 'dark' | 'light';
};

/** The gold wings followed by the "wingsnack" wordmark, read by screen readers as one header. */
export function WingsnackLogo({ size, tone = 'dark' }: WingsnackLogoProps) {
  const fontSize = Math.round(size * 0.9);
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Wingsnack">
      <Image
        source={wings}
        style={{ width: Math.round(size * WINGS_ASPECT), height: size }}
        contentFit="contain"
      />
      <Text
        style={[
          styles.wordmark,
          {
            fontSize,
            lineHeight: Math.round(fontSize * 1.15),
            letterSpacing: -fontSize * 0.03,
            color: tone === 'light' ? colors.surface : colors.ink,
          },
        ]}>
        wingsnack
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  wordmark: {
    fontWeight: '800',
  },
});
