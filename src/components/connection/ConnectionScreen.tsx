import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Muted } from '@/src/components/ui/Screen';
import { createDataSource } from '@/src/data';
import {
  arrivalInstant,
  findArrivals,
  findDeparture,
  flightDepartureInstant,
  normalizeFlightNumber,
  shortDepartureList,
} from '@/src/data/skylink/board';
import {
  connectionPlan,
  formatClock,
  timeWindow,
  verdictLabels,
  type ArrivalFlight,
  type ConnectionVerdict,
  type DepartureFlight,
  type FlightArrival,
} from '@/src/domain';
import { errorMessage } from '@/src/hooks/error-message';
import { useAsyncValue } from '@/src/hooks/useAsyncValue';
import { useProfile } from '@/src/hooks/useProfile';
import { useTripSession } from '@/src/hooks/TripProvider';
import { colors, radii, space, type } from '@/src/theme';

/** Statuses and gates are re-checked this often while the tab is open, through the 5-minute cache. */
const REFRESH_MS = 5 * 60_000;

type Checked = {
  inbound: string;
  board: ArrivalFlight | null;
  arrival: FlightArrival | null;
  departure: DepartureFlight;
  /** From SkyLink; null until posted. */
  departureGate: string | null;
};

/** Check your connection: an inbound flight, the connecting flight, the walk between, and whether there's time. */
export function ConnectionScreen() {
  const { trip, saveTrip } = useTripSession();
  const { profile } = useProfile();
  const boards = useAsyncValue(async () => {
    const data = await createDataSource();
    const [arrivals, departures] = await Promise.all([data.flights.listArrivals(), data.flights.listDepartures()]);
    return { arrivals, departures };
  }, { arrivals: [] as ArrivalFlight[], departures: [] as DepartureFlight[] });

  const [inboundText, setInboundText] = useState('');
  const [inbound, setInbound] = useState<string | null>(null);
  const [outboundText, setOutboundText] = useState('');
  // Undefined until the passenger picks: the trip's own flight is the usual connection.
  const [outboundPick, setOutbound] = useState<DepartureFlight | null | undefined>(undefined);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [typedArrivalGate, setTypedArrivalGate] = useState('');
  const [typedDepartureGate, setTypedDepartureGate] = useState('');
  const [saving, setSaving] = useState(false);

  const outbound =
    outboundPick !== undefined
      ? outboundPick
      : trip?.flightNumber
        ? findDeparture(boards.value.departures, trip.flightNumber)
        : null;

  const check = useCallback(
    async (inboundNumber: string, departure: DepartureFlight) => {
      setChecking(true);
      setNotice(null);
      try {
        const data = await createDataSource();
        const [arrival, gate] = await Promise.all([
          data.flights.arrival(inboundNumber),
          data.flights.departureGate(departure.flightNumber),
        ]);
        const board =
          boards.value.arrivals.find(
            (flight) =>
              normalizeFlightNumber(flight.flightNumber) === normalizeFlightNumber(inboundNumber) ||
              flight.codeshares.some((code) => normalizeFlightNumber(code) === normalizeFlightNumber(inboundNumber)),
          ) ?? null;
        if (!arrival && !board) {
          setNotice(`We couldn’t find ${inboundNumber} landing at ATL today. Check the number, or try again in a minute.`);
        }
        setChecked({ inbound: inboundNumber, board, arrival, departure, departureGate: gate?.gate ?? null });
      } catch (caught) {
        setNotice(errorMessage(caught));
      } finally {
        setChecking(false);
      }
    },
    [boards.value.arrivals],
  );

  // While the tab is open, keep the statuses fresh.
  useFocusEffect(
    useCallback(() => {
      if (!checked) return undefined;
      const timer = setInterval(() => void check(checked.inbound, checked.departure), REFRESH_MS);
      return () => clearInterval(timer);
    }, [check, checked]),
  );

  const arrivalSuggestions = inbound ? [] : findArrivals(boards.value.arrivals, inboundText);
  const departureSuggestions = outbound ? [] : shortDepartureList(boards.value.departures, outboundText);
  const typedInbound = normalizeFlightNumber(inboundText);

  const arrivalGate = checked?.arrival?.gate ?? (typedArrivalGate.trim().toUpperCase() || null);
  const departureGate = checked?.departureGate ?? (typedDepartureGate.trim().toUpperCase() || null);
  const landingIso = checked?.arrival?.landingAt ?? null;
  const landingAt = landingIso ? new Date(landingIso) : checked?.board ? arrivalInstant(checked.board) : null;
  const departureAt = checked ? flightDepartureInstant(checked.departure) : null;
  const boardingAt = departureAt ? timeWindow(departureAt).boardingAt : null;
  const plan =
    landingAt && boardingAt ? connectionPlan({ arrivalAt: landingAt, arrivalGate, boardingAt, departureGate }) : null;

  async function orderForConnection() {
    if (!checked || !departureAt || !departureGate || saving) return;
    setSaving(true);
    try {
      await saveTrip({
        passengerName: trip?.passengerName || profile?.name || '',
        gate: departureGate,
        gateSource: checked.departureGate ? 'skylink' : 'manual',
        departureAt: departureAt.toISOString(),
        flightNumber: checked.departure.flightNumber,
        airline: checked.departure.airline,
        flightStatus: checked.departure.status,
      });
      router.navigate('/');
    } catch (caught) {
      setNotice(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <Text style={styles.title}>Check your connection</Text>
        <Text style={styles.lede}>
          Landing at ATL? See where you land, where you leave from, and whether there’s time to get food to your next
          gate.
        </Text>
        {boards.error ? <Muted>{boards.error}</Muted> : null}

        <Text style={styles.section}>Arriving on</Text>
        {inbound ? (
          <Chosen
            label={inbound}
            detail={describeArrival(boards.value.arrivals, inbound)}
            onClear={() => {
              setInbound(null);
              setChecked(null);
            }}
          />
        ) : (
          <>
            <SearchField
              value={inboundText}
              onChange={setInboundText}
              placeholder="Flight number, airline or city"
              label="Arriving flight"
            />
            {arrivalSuggestions.map((flight) => (
              <Suggestion
                key={`${flight.flightNumber}-${flight.arrivalDate}-${flight.scheduledTime}`}
                number={flight.flightNumber}
                detail={`${flight.origin} · lands ${flight.scheduledTime}${flight.status ? ` · ${flight.status}` : ''}`}
                onPress={() => {
                  setInbound(flight.flightNumber);
                  setInboundText('');
                }}
              />
            ))}
            {typedInbound.length >= 3 && arrivalSuggestions.length === 0 ? (
              <Suggestion
                number={typedInbound}
                detail="Not on the board yet. Look it up anyway"
                onPress={() => {
                  setInbound(typedInbound);
                  setInboundText('');
                }}
              />
            ) : null}
            {boards.loading ? <Muted>Loading the ATL arrivals board.</Muted> : null}
          </>
        )}

        <Text style={styles.section}>Connecting to</Text>
        {outbound ? (
          <Chosen
            label={outbound.flightNumber}
            detail={`${outbound.destination} · departs ${outbound.scheduledTime}`}
            onClear={() => {
              setOutbound(null);
              setChecked(null);
            }}
          />
        ) : (
          <>
            <SearchField
              value={outboundText}
              onChange={setOutboundText}
              placeholder="Your next flight number"
              label="Connecting flight"
            />
            {departureSuggestions.map((flight) => (
              <Suggestion
                key={`${flight.flightNumber}-${flight.departureDate}-${flight.scheduledTime}`}
                number={flight.flightNumber}
                detail={`${flight.destination} · departs ${flight.scheduledTime}`}
                onPress={() => {
                  setOutbound(flight);
                  setOutboundText('');
                }}
              />
            ))}
          </>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Check connection"
          accessibilityState={{ disabled: !inbound || !outbound || checking }}
          disabled={!inbound || !outbound || checking}
          onPress={() => {
            if (inbound && outbound) void check(inbound, outbound);
          }}
          style={({ pressed }) => [
            styles.primary,
            (!inbound || !outbound) && styles.primaryOff,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.primaryLabel}>{checking ? 'Checking…' : 'Check connection'}</Text>
        </Pressable>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {checked && plan && landingAt && boardingAt ? (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle}>
                {checked.inbound} → {checked.departure.flightNumber}
              </Text>
              <Verdict verdict={plan.verdict} />
            </View>
            <Leg
              icon="airplane"
              label="Land"
              value={`${arrivalGate ?? 'Gate not posted yet'} · ${formatClock(landingAt)}${landingIso && checked.arrival?.landingAt !== checked.arrival?.scheduledAt ? ' (est.)' : ''}`}
            />
            <Leg
              icon="walk-outline"
              label="Walk"
              value={
                plan.walk
                  ? `About ${plan.walkMinutes} min · ${plan.walk.route}`
                  : `About ${plan.walkMinutes} min, until both gates are posted`
              }
            />
            <Leg
              icon="time-outline"
              label="Board"
              value={`${departureGate ?? 'Gate not posted yet'} · boarding ${formatClock(boardingAt)}`}
            />
            <Text style={styles.spare}>
              {plan.spareMinutes >= 0
                ? `${plan.spareMinutes} min to spare at your gate`
                : `${-plan.spareMinutes} min short of boarding`}
            </Text>

            {!checked.arrival?.gate ? (
              <GateField label="Arrival gate, if you know it" value={typedArrivalGate} onChange={setTypedArrivalGate} />
            ) : null}
            {!checked.departureGate ? (
              <GateField label="Departure gate, if you know it" value={typedDepartureGate} onChange={setTypedDepartureGate} />
            ) : null}

            {plan.verdict === 'at_risk' ? (
              <Text style={styles.risk}>
                That’s tight for this connection. Talk to your airline about your options before you order food.
              </Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Order for your connection"
                accessibilityState={{ disabled: !departureGate || saving }}
                disabled={!departureGate || saving}
                onPress={() => void orderForConnection()}
                style={({ pressed }) => [styles.primary, !departureGate && styles.primaryOff, pressed && styles.pressed]}>
                <Text style={styles.primaryLabel}>
                  {saving ? 'Saving…' : departureGate ? `Order for your connection at ${departureGate}` : 'Enter the departure gate to order'}
                </Text>
              </Pressable>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function describeArrival(arrivals: readonly ArrivalFlight[], number: string): string {
  const needle = normalizeFlightNumber(number);
  const flight = arrivals.find(
    (entry) =>
      normalizeFlightNumber(entry.flightNumber) === needle ||
      entry.codeshares.some((code) => normalizeFlightNumber(code) === needle),
  );
  return flight ? `${flight.origin} · lands ${flight.scheduledTime}` : 'Looked up by number';
}

const VERDICT_COLORS: Record<ConnectionVerdict, { fill: string; ink: string }> = {
  comfortable: { fill: '#D7F0DD', ink: colors.success },
  tight: { fill: colors.note, ink: '#7A5300' },
  at_risk: { fill: '#F8D9D4', ink: colors.danger },
};

function Verdict({ verdict }: { verdict: ConnectionVerdict }) {
  const tone = VERDICT_COLORS[verdict];
  return (
    <View style={[styles.verdict, { backgroundColor: tone.fill }]}>
      <Text style={[styles.verdictText, { color: tone.ink }]}>{verdictLabels[verdict]}</Text>
    </View>
  );
}

function Leg({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.leg}>
      <Ionicons name={icon} size={18} color={colors.ink} />
      <Text style={styles.legLabel}>{label}</Text>
      <Text style={styles.legValue}>{value}</Text>
    </View>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.placeholder} />
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        autoCorrect={false}
        autoCapitalize="characters"
        style={styles.searchInput}
      />
    </View>
  );
}

function GateField({ label, value, onChange }: { label: string; value: string; onChange: (next: string) => void }) {
  return (
    <View style={styles.gateField}>
      <Text style={styles.gateLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder="B14"
        placeholderTextColor={colors.placeholder}
        autoCorrect={false}
        autoCapitalize="characters"
        style={styles.gateInput}
      />
    </View>
  );
}

function Suggestion({ number, detail, onPress }: { number: string; detail: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${number}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}>
      <Text style={styles.suggestionNumber}>{number}</Text>
      <Text style={styles.suggestionDetail} numberOfLines={1}>
        {detail}
      </Text>
    </Pressable>
  );
}

function Chosen({ label, detail, onClear }: { label: string; detail: string; onClear: () => void }) {
  return (
    <View style={styles.chosen}>
      <View style={styles.chosenCopy}>
        <Text style={styles.suggestionNumber}>{label}</Text>
        <Text style={styles.suggestionDetail}>{detail}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Change ${label}`} onPress={onClear} hitSlop={8}>
        <Text style={styles.change}>Change</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingBottom: 96,
    gap: space.md,
  },
  title: {
    ...type.title,
    fontSize: 28,
    lineHeight: 32,
  },
  lede: type.body,
  section: {
    ...type.label,
    fontSize: 18,
    marginTop: space.md,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    minHeight: 48,
  },
  searchInput: {
    ...type.body,
    flex: 1,
    color: colors.ink,
    paddingVertical: space.md,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radii.thumb,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  suggestionNumber: {
    ...type.label,
    minWidth: 72,
  },
  suggestionDetail: {
    ...type.body,
    flex: 1,
    fontSize: 14,
  },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radii.thumb,
    borderWidth: 2,
    borderColor: colors.ink,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  chosenCopy: {
    flex: 1,
    gap: 2,
  },
  change: {
    ...type.label,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  primary: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    marginTop: space.sm,
  },
  primaryOff: {
    backgroundColor: colors.placeholder,
  },
  primaryLabel: {
    ...type.button,
    color: colors.accent,
    textAlign: 'center',
  },
  notice: {
    ...type.body,
    color: colors.danger,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: space.lg,
    gap: space.md,
    marginTop: space.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  cardTitle: type.headline,
  verdict: {
    borderRadius: radii.badge,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  verdictText: {
    ...type.badge,
    textTransform: 'uppercase',
  },
  leg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  legLabel: {
    ...type.badge,
    width: 56,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  legValue: {
    ...type.label,
    flex: 1,
    fontSize: 15,
  },
  spare: {
    ...type.headline,
    fontSize: 20,
    lineHeight: 26,
  },
  risk: {
    ...type.body,
    color: colors.danger,
  },
  gateField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  gateLabel: {
    ...type.body,
    flex: 1,
    fontSize: 14,
  },
  gateInput: {
    ...type.label,
    width: 88,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.md,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.85,
  },
});
