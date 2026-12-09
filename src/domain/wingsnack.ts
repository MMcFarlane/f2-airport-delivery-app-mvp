import { airport, type Concourse, type WingsnackHub } from '../config/airport';

import { concourseFromGate } from './locate';
import type { MenuItem } from './types';

/** The Wingsnack store's departments, in the order the store shows them. */
export const storeDepartments = [
  'food_boxes',
  'drinks',
  'snacks',
  'candy',
  'newsstand',
  'travel_gear',
  'shoes',
  'tech',
] as const;

export type StoreDepartment = (typeof storeDepartments)[number];

export const storeDepartmentTitles: Record<StoreDepartment, string> = {
  food_boxes: 'Food boxes',
  drinks: 'Drinks',
  snacks: 'Snacks',
  candy: 'Candy',
  newsstand: 'Newsstand',
  travel_gear: 'Travel gear',
  shoes: 'Shoes',
  tech: 'Tech',
};

export type TaxCategory = 'food' | 'merchandise';

/** Food, drinks, snacks and candy are taxed as food; everything else as merchandise. */
export function departmentTaxCategory(department: StoreDepartment): TaxCategory {
  return department === 'newsstand' || department === 'travel_gear' || department === 'shoes' || department === 'tech'
    ? 'merchandise'
    : 'food';
}

export function isStoreDepartment(value: string | null): value is StoreDepartment {
  return value !== null && (storeDepartments as readonly string[]).includes(value);
}

/** The promise to the stakeholder: any gate within 10 minutes. Also used when the gate is unknown. */
export const WINGSNACK_MAX_MINUTES = 10;
export const TRAIN_MINUTES_PER_CONCOURSE = 2;
export const WALK_MINUTES_NEAREST = 3;
export const WALK_MINUTES_FARTHEST = 6;

const CONCOURSE_ORDER = Object.keys(airport.concourses) as Concourse[];

export type GateRoute = {
  hub: WingsnackHub;
  concourse: Concourse;
  trainMinutes: number;
  walkMinutes: number;
};

/** Where a gate is: its concourse, how far along it, and the walk from the concourse's Plane Train station. */
export type GateSpot = {
  concourse: Concourse;
  /** 0 at the train station in the middle of the concourse, 1 at either end. */
  share: number;
  /** Which side of the station: -1 toward gate 1, 1 toward the last gate, 0 at the middle. */
  side: -1 | 0 | 1;
  walkFromTrainMinutes: number;
};

/** A real ATL gate, or null for one the airport doesn't have. */
export function gateSpot(gate: string | null): GateSpot | null {
  if (!gate) return null;
  const concourse = concourseFromGate(gate);
  const number = Number(/\d+/.exec(gate)?.[0]);
  if (!concourse || !Number.isInteger(number)) return null;
  const count = airport.gateCounts[concourse];
  if (number < 1 || number > count) return null;
  // The Plane Train stops at the middle of each concourse, so the walk grows toward either end.
  const middle = (count + 1) / 2;
  const reach = middle - 1;
  const share = reach > 0 ? Math.abs(number - middle) / reach : 0;
  const walkFromTrainMinutes = Math.round(
    WALK_MINUTES_NEAREST + (WALK_MINUTES_FARTHEST - WALK_MINUTES_NEAREST) * share,
  );
  const side = number < middle ? -1 : number > middle ? 1 : 0;
  return { concourse, share, side, walkFromTrainMinutes };
}

/** How many Plane Train stops apart two concourses are. */
export function concourseHops(from: Concourse, to: Concourse): number {
  return Math.abs(CONCOURSE_ORDER.indexOf(from) - CONCOURSE_ORDER.indexOf(to));
}

/** How a Wingsnack runner gets from the serving hub to a gate, or null for a gate ATL doesn't have. */
export function wingsnackRoute(gate: string | null): GateRoute | null {
  const spot = gateSpot(gate);
  if (!spot) return null;

  let best: { hub: WingsnackHub; hops: number } | null = null;
  for (const hub of airport.wingsnackHubs) {
    if (!(hub.covers as readonly Concourse[]).includes(spot.concourse)) continue;
    const hops = concourseHops(hub.concourse, spot.concourse);
    if (!best || hops < best.hops) best = { hub, hops };
  }
  if (!best) return null;

  return {
    hub: best.hub,
    concourse: spot.concourse,
    trainMinutes: best.hops * TRAIN_MINUTES_PER_CONCOURSE,
    walkMinutes: spot.walkFromTrainMinutes,
  };
}

/** Minutes from order to gate for a Wingsnack item: pick it at the hub, ride the train, walk to the gate. */
export function wingsnackMinutes(pickMinutes: number, gate: string | null): number {
  const route = wingsnackRoute(gate);
  if (!route) return WINGSNACK_MAX_MINUTES;
  return Math.min(WINGSNACK_MAX_MINUTES, pickMinutes + route.trainMinutes + route.walkMinutes);
}

/**
 * Store items are stored with their pick time. Restaurant items already include delivery, so they pass through.
 * Everything that reads `prepMinutes` (the ordering window, cart arrival, browse chips) then sees the real time.
 */
export function withGateDelivery<T extends { prepMinutes: number; department: StoreDepartment | null }>(
  item: T,
  gate: string | null,
): T {
  return item.department ? { ...item, prepMinutes: wingsnackMinutes(item.prepMinutes, gate) } : item;
}

/** Home's "Featured food": restaurant dishes and Wingsnack food boxes, not snacks or merchandise. */
export function isFeaturedFood(item: Pick<MenuItem, 'department'>): boolean {
  return item.department === null || item.department === 'food_boxes';
}

export function isStoreItem(item: Pick<MenuItem, 'department'>): boolean {
  return item.department !== null;
}

/** "4–6 min" across the given items' delivery times, or "5 min" when they agree. */
export function minutesRangeLabel(items: readonly Pick<MenuItem, 'prepMinutes'>[]): string | null {
  if (items.length === 0) return null;
  const minutes = items.map((item) => item.prepMinutes);
  const low = Math.min(...minutes);
  const high = Math.max(...minutes);
  return low === high ? `${low} min` : `${low}–${high} min`;
}
