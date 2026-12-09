import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, type } from '@/src/theme';

type TripBoardProps = {
  passengerName: string;
  gate: string;
  boarding: string;
  departs: string;
  deliverBy: string;
  minutesLeft: number;
  onEdit: () => void;
  /** While an order is on its way, the strip follows it instead of the deliver-by time. */
  activeOrder?: {
    line: string;
    gate: string;
    clock: string;
    /** Progress segments filled, of `segments`. */
    filled: number;
    segments: number;
    onPress: () => void;
  } | null;
};

export function TripBoard({
  passengerName,
  gate,
  boarding,
  departs,
  deliverBy,
  minutesLeft,
  onEdit,
  activeOrder = null,
}: TripBoardProps) {
  const left = minutesLeft === 1 ? '1 min left' : `${minutesLeft} min left`;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.kicker}>{passengerName ? `${passengerName}'s trip` : 'Your trip'}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit trip"
          onPress={onEdit}
          style={({ pressed }) => [styles.edit, pressed && styles.pressed]}>
          <Ionicons name="pencil" size={14} color={colors.surface} />
          <Text style={styles.editLabel}>Edit</Text>
        </Pressable>
      </View>
      <View style={styles.columns}>
        <Fact label="Gate" value={gate} />
        <Fact label="Boarding" value={boarding} />
        <Fact label="Departs" value={departs} />
      </View>
      {activeOrder ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${activeOrder.line}, at ${activeOrder.gate} ${activeOrder.clock}. Open order`}
          onPress={activeOrder.onPress}
          style={({ pressed }) => [styles.strip, pressed && styles.pressed]}>
          <View style={styles.stripRow}>
            <Text style={styles.bannerText} numberOfLines={1}>
              {activeOrder.line}
            </Text>
            <Text style={styles.stripWhere}>
              AT {activeOrder.gate} {activeOrder.clock}
            </Text>
          </View>
          <View style={styles.track}>
            {Array.from({ length: activeOrder.segments }, (_, index) => (
              <View key={index} style={[styles.segment, index < activeOrder.filled && styles.segmentOn]} />
            ))}
          </View>
        </Pressable>
      ) : (
        <View style={styles.banner}>
          <Ionicons name="time-outline" size={14} color={colors.ink} />
          <Text style={styles.bannerText}>
            Delivered to your gate by {deliverBy} · {left}
          </Text>
        </View>
      )}
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.ink,
    borderRadius: 22,
    padding: 16,
    gap: 16,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kicker: {
    ...type.badge,
    color: colors.accent,
    textTransform: 'uppercase',
  },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editLabel: {
    ...type.label,
    color: colors.surface,
    fontSize: 14,
  },
  columns: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  fact: {
    flex: 1,
    gap: 4,
  },
  factLabel: {
    ...type.badge,
    color: '#C8C8C2',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  factValue: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
    color: colors.accent,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  bannerText: {
    ...type.label,
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  strip: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 8,
  },
  stripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stripWhere: {
    ...type.badge,
    fontSize: 11,
    color: colors.ink,
  },
  track: {
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(17, 17, 17, 0.18)',
  },
  segmentOn: {
    backgroundColor: colors.ink,
  },
  pressed: {
    opacity: 0.85,
  },
});
