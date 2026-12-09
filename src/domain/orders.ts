import { calendarDay, demoOrderingNow, formatClock } from './clock';
import { cartArrival } from './time-window';
import type { Order, OrderStatus } from './types';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const;

const PROGRESS: readonly OrderStatus[] = ['received', 'being_prepared', 'courier_on_the_way', 'at_gate'];
const STATUS_ORDER: readonly OrderStatus[] = [...PROGRESS, 'delivered'];

const STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'RECEIVED',
  being_prepared: 'BEING PREPARED',
  courier_on_the_way: 'COURIER ON THE WAY',
  at_gate: 'AT GATE',
  delivered: 'DELIVERED',
};

export const PROGRESS_SEGMENTS = PROGRESS.length;

export const reorderFootnote =
  'When you reorder, we check every item against your current gate and departure time first.';

export type ReorderLine = {
  itemId: string | null;
  name: string;
  quantity: number;
  prepMinutes: number;
};

export type ReorderDecision = ReorderLine & {
  outcome: 'add' | 'too_late' | 'unavailable';
};

/** Newest non-delivered order. `listOrders` is already newest first. */
export function activeOrder(orders: readonly Order[]): Order | null {
  return orders.find((order) => order.status !== 'delivered') ?? null;
}

export function deliveredOrders(orders: readonly Order[]): Order[] {
  return orders.filter((order) => order.status === 'delivered');
}

export function inProgressLabel(status: OrderStatus): string {
  return `IN PROGRESS · ${STATUS_LABEL[status]}`;
}

export function progressFilled(status: OrderStatus): number {
  const index = PROGRESS.indexOf(status);
  return index < 0 ? PROGRESS_SEGMENTS : index + 1;
}

export function canAdvanceStatus(status: OrderStatus): boolean {
  return status !== 'at_gate' && status !== 'delivered';
}

export function arrivesAtLabel(gate: string, clock: string): string {
  return `Arrives at Gate ${gate} ~${clock}`;
}

export function pastOrderMeta(input: { at: string; gate: string }): string {
  const instant = new Date(input.at);
  const day = calendarDay(instant);
  const month = MONTHS[day.month - 1] ?? 'JAN';
  return `${month} ${day.day} · GATE ${input.gate.toUpperCase()} · DELIVERED ${formatClock(instant)}`;
}

export function planReorder(
  lines: readonly ReorderLine[],
  availableIds: ReadonlySet<string>,
  fits: (prepMinutes: number) => boolean,
): ReorderDecision[] {
  return lines.map((line) => {
    if (!line.itemId || !availableIds.has(line.itemId)) {
      return { ...line, outcome: 'unavailable' };
    }
    if (!fits(line.prepMinutes)) {
      return { ...line, outcome: 'too_late' };
    }
    return { ...line, outcome: 'add' };
  });
}

export function reorderMessage(decisions: readonly ReorderDecision[]): string | null {
  const skipped = decisions.filter((decision) => decision.outcome !== 'add');
  if (skipped.length === 0) return null;
  const reasons = skipped.map((decision) =>
    decision.outcome === 'too_late'
      ? `${decision.name} is too late for this departure.`
      : `${decision.name} is no longer on the menu.`,
  );
  const added = decisions.some((decision) => decision.outcome === 'add');
  return added ? `${reasons.join(' ')} Added the rest to your cart.` : reasons.join(' ');
}

/** The least advanced order of a checkout: the one the passenger is still waiting for. On a tie, the longest prep. */
export function slowestOrder(orders: readonly Order[]): Order | null {
  const longest = (order: Order) => Math.max(0, ...order.lines.map((line) => line.prepMinutes));
  let slowest: Order | null = null;
  for (const order of orders) {
    const step = STATUS_ORDER.indexOf(order.status);
    const best = slowest ? STATUS_ORDER.indexOf(slowest.status) : Infinity;
    if (!slowest || step < best || (step === best && longest(order) > longest(slowest))) slowest = order;
  }
  return slowest;
}

/**
 * One checkout as a single order for the screens: every store's name and lines, the summed total, and the
 * slowest store's status. The ID is the slowest store's order, so its courier view is the one that opens.
 */
export function combineCheckout(orders: readonly Order[]): Order | null {
  const slowest = slowestOrder(orders);
  if (!slowest || orders.length === 1) return slowest;
  const first = orders[0]!;
  return {
    ...slowest,
    restaurantName: orders.map((order) => order.restaurantName).join(' + '),
    restaurantInitials: first.restaurantInitials,
    restaurantColor: first.restaurantColor,
    totalCents: orders.reduce((sum, order) => sum + order.totalCents, 0),
    placedAt: first.placedAt,
    summary: orders.map((order) => order.summary).filter(Boolean).join(', '),
    deliveredAt: slowest.status === 'delivered' ? orders.map((order) => order.deliveredAt ?? '').sort().at(-1) || null : null,
    lines: orders.flatMap((order) => order.lines),
  };
}

/** Groups newest-first orders by checkout, keeping that order. */
export function groupCheckouts(orders: readonly Order[]): Order[][] {
  const groups = new Map<string, Order[]>();
  for (const order of orders) {
    const group = groups.get(order.checkoutId);
    if (group) group.push(order);
    else groups.set(order.checkoutId, [order]);
  }
  return [...groups.values()];
}

/** When the order should reach the gate: the demo clock, or when it was placed, plus its longest prep. */
export function orderArrivalClock(order: Pick<Order, 'placedAt' | 'lines'>, departureAt: string | null | undefined): string {
  const now = departureAt ? demoOrderingNow(new Date(departureAt)) : new Date(order.placedAt);
  return formatClock(cartArrival(now, order.lines.map((line) => line.prepMinutes)));
}

const PILL_WORDS: Record<OrderStatus, string> = {
  received: 'Received',
  being_prepared: 'Preparing',
  courier_on_the_way: 'On the way',
  at_gate: 'At gate',
  delivered: 'Delivered',
};

/** The floating pill's status word: "Preparing". */
export function pillStatusLabel(status: OrderStatus): string {
  return PILL_WORDS[status];
}

/**
 * The trip card's order strip, named for the store the passenger is still waiting on:
 * "7K4Q · Runway Burger is cooking", or "is packing" for Wingsnack.
 */
export function activeStripLine(
  code: string,
  status: OrderStatus,
  store: { name: string; isStore: boolean },
): string {
  const what =
    status === 'received'
      ? `${store.name} has your order`
      : status === 'being_prepared'
        ? `${store.name} is ${store.isStore ? 'packing' : 'cooking'}`
        : status === 'courier_on_the_way'
          ? 'Courier on the way'
          : status === 'at_gate'
            ? 'Your courier is at the gate'
            : 'Delivered';
  return `${code} · ${what}`;
}
