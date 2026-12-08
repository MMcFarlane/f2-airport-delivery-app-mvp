import { formatClock } from './clock';
import { addMinutes } from './time-window';
import { lineDiscountCents, TAX_RATE_PERCENT_BY_CATEGORY, type PriceLine, type PriceQuote } from './pricing';
import type { OrderStatus } from './types';
import type { TaxCategory } from './wingsnack';

export const TIP_PRESETS_CENTS = [200, 300, 500] as const;

/** A just-placed order reads as received a minute before the demo clock (14:16 when now is 14:17). */
const RECEIVED_OFFSET_MINUTES = 1;

/** The courier step is five minutes before arrival (14:24 when the gate time is 14:29). */
const COURIER_LEAD_MINUTES = 5;

const TIMELINE: readonly OrderStatus[] = ['received', 'being_prepared', 'courier_on_the_way', 'at_gate'];

export const courierCodeCopy =
  'Give this code to your courier when they arrive. Only hand over your order once it matches.';

export type CartGroup<T> = {
  restaurantId: string;
  restaurantName: string;
  lines: T[];
};

export type TimelineStep = {
  label: string;
  detail: string;
  state: 'done' | 'current' | 'upcoming';
};

type PricedLine = {
  priceCents: number;
  quantity: number;
  discountCode: string | null;
  taxCategory?: TaxCategory;
};

export function cartPriceLines(lines: readonly PricedLine[], percents: Readonly<Record<string, number>>): PriceLine[] {
  return lines.map((line) => ({
    priceCents: line.priceCents,
    quantity: line.quantity,
    discountPercent: line.discountCode ? (percents[line.discountCode.toUpperCase()] ?? 0) : 0,
    taxCategory: line.taxCategory ?? 'food',
  }));
}

export function groupCartByRestaurant<T extends { restaurantId: string; restaurantName: string }>(
  lines: readonly T[],
): CartGroup<T>[] {
  const groups: CartGroup<T>[] = [];
  for (const line of lines) {
    const existing = groups.find((group) => group.restaurantId === line.restaurantId);
    if (existing) existing.lines.push(line);
    else groups.push({ restaurantId: line.restaurantId, restaurantName: line.restaurantName, lines: [line] });
  }
  return groups;
}

export function itemCountLabel(count: number): string {
  return count === 1 ? '1 item' : `${count} items`;
}

export function deliverToLabel(gate: string): string {
  return `Deliver to gate ${gate}`;
}

export function arrivalBoardLine(arrivalClock: string, boardingClock: string): string {
  return `Arrives ~${arrivalClock} · boarding ${boardingClock}`;
}

export function spareCopy(minutes: number): string {
  const spare = minutes < 0 ? 'This misses boarding' : `${minutes} min to spare`;
  return `${spare}. Courier finds you by name.`;
}

export function appliedCodeCopy(percentOff: number, itemName: string): string {
  const noun = itemName.trim().split(/\s+/).at(-1)?.toLowerCase();
  return noun ? `${percentOff}% off the ${noun}` : `${percentOff}% off`;
}

export function discountRowLabel(codes: readonly string[]): string {
  const unique = [...new Set(codes.map((code) => code.toUpperCase()))];
  return unique.length === 0 ? 'Discount' : `Discount (${unique.join(', ')})`;
}

export function isTipPreset(cents: number): boolean {
  return (TIP_PRESETS_CENTS as readonly number[]).includes(cents);
}

export function tipChipLabel(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

export function parseTipCents(value: string): number | null {
  const trimmed = value.trim().replace(/^\$/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const cents = Math.round(Number(trimmed) * 100);
  return Number.isFinite(cents) ? cents : null;
}

export function givenName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

export function placedTitle(name: string): string {
  const given = givenName(name);
  return given ? `Order placed, ${given}` : 'Order placed';
}

export function cookingLine(restaurantName: string, gate: string): string {
  return `${restaurantName} is cooking. We'll bring it to Gate ${gate}.`;
}

/** "Runway Burger is cooking", "Wingsnack is packing", or both, for one checkout. */
export function preparingLine(stores: readonly { name: string; isStore: boolean }[], gate: string): string {
  const parts = stores.map((store) => `${store.name} is ${store.isStore ? 'packing' : 'cooking'}`);
  const joined = parts.length <= 1 ? (parts[0] ?? 'Your order is being prepared') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
  return `${joined}. We'll bring it to Gate ${gate}.`;
}

/**
 * Splits one payment into one total per store. Each store keeps its own food and discounts; the tax, the gate
 * fee and the tip are shared out so the totals add up to the amount paid, to the cent.
 * Tax goes by each store's own tax; the fee and tip are split evenly, with spare cents to the first stores.
 */
export function splitCheckoutTotals(groups: readonly (readonly PriceLine[])[], quote: PriceQuote): number[] {
  if (groups.length === 0) return [];
  const goods = groups.map((lines) =>
    lines.reduce(
      (sum, line) =>
        sum + line.priceCents * line.quantity - lineDiscountCents(line.priceCents, line.quantity, line.discountPercent),
      0,
    ),
  );
  const ownTax = groups.map((lines) =>
    lines.reduce((sum, line) => {
      const net =
        line.priceCents * line.quantity - lineDiscountCents(line.priceCents, line.quantity, line.discountPercent);
      return sum + (net * TAX_RATE_PERCENT_BY_CATEGORY[line.taxCategory ?? 'food']) / 100;
    }, 0),
  );
  const tax = shareOut(quote.taxCents, ownTax);
  const fee = shareOut(quote.feeCents, groups.map(() => 1));
  const tip = shareOut(quote.tipCents, groups.map(() => 1));
  return goods.map((cents, index) => cents + tax[index]! + fee[index]! + tip[index]!);
}

/** Largest-remainder split of `total` cents by `weights`. Equal shares when every weight is zero. */
function shareOut(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  const shares = sum > 0 ? weights.map((weight) => (total * weight) / sum) : weights.map(() => total / weights.length);
  const floors = shares.map(Math.floor);
  let spare = total - floors.reduce((acc, value) => acc + value, 0);
  const order = shares
    .map((share, index) => ({ index, remainder: share - Math.floor(share) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of order) {
    if (spare <= 0) break;
    floors[index]! += 1;
    spare -= 1;
  }
  return floors;
}

export function orderItemSummary(names: readonly string[]): string {
  return names.filter((name) => name.trim().length > 0).join(', ');
}

export function codeCharacters(code: string): string[] {
  return code.replace(/\s+/g, '').toUpperCase().split('');
}

export function confirmationTimeline(input: {
  now: Date;
  arrivalAt: Date;
  gate: string;
  status: OrderStatus;
}): TimelineStep[] {
  const receivedAt = addMinutes(input.now, -RECEIVED_OFFSET_MINUTES);
  const courierAt = addMinutes(input.arrivalAt, -COURIER_LEAD_MINUTES);
  const currentIndex = input.status === 'delivered' ? -1 : TIMELINE.indexOf(input.status);
  const clocks = [
    { label: 'Order received', clock: formatClock(receivedAt), approximate: false },
    { label: 'Being prepared', clock: formatClock(input.now), approximate: false },
    { label: 'Courier on the way', clock: formatClock(courierAt), approximate: true },
    { label: `At Gate ${input.gate}`, clock: formatClock(input.arrivalAt), approximate: true },
  ];

  return clocks.map((step, index) => {
    const state = stepState(index, currentIndex);
    return {
      label: step.label,
      state,
      detail: state === 'current' ? 'now' : step.approximate ? `~${step.clock}` : step.clock,
    };
  });
}

function stepState(index: number, currentIndex: number): TimelineStep['state'] {
  if (currentIndex < 0 || index < currentIndex) return 'done';
  if (index === currentIndex) return 'current';
  return 'upcoming';
}
