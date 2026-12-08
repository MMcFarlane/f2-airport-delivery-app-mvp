import type { TaxCategory } from './wingsnack';

export const GATE_FEE_CENTS = 249;
/** Food and drink. Kept for screens that quote the food rate. */
export const TAX_RATE_PERCENT = 8;
export const TAX_RATE_PERCENT_BY_CATEGORY: Record<TaxCategory, number> = {
  food: TAX_RATE_PERCENT,
  merchandise: 4,
};
export const DEFAULT_TIP_CENTS = 300;

export type PriceLine = {
  priceCents: number;
  quantity: number;
  discountPercent: number;
  /** Defaults to food. */
  taxCategory?: TaxCategory;
};

export type PriceQuote = {
  subtotalCents: number;
  discountCents: number;
  discountedFoodCents: number;
  feeCents: number;
  taxCents: number;
  tipCents: number;
  totalCents: number;
};

const EMPTY_QUOTE: PriceQuote = {
  subtotalCents: 0,
  discountCents: 0,
  discountedFoodCents: 0,
  feeCents: 0,
  taxCents: 0,
  tipCents: 0,
  totalCents: 0,
};

export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(cents);
  return `${sign}$${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}

export function lineDiscountCents(priceCents: number, quantity: number, discountPercent: number): number {
  return Math.round((priceCents * quantity * discountPercent) / 100);
}

export function priceCart(lines: readonly PriceLine[], tipCents: number = DEFAULT_TIP_CENTS): PriceQuote {
  if (lines.length === 0) {
    return EMPTY_QUOTE;
  }

  const subtotalCents = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
  const discountCents = lines.reduce(
    (sum, line) => sum + lineDiscountCents(line.priceCents, line.quantity, line.discountPercent),
    0,
  );
  const discountedFoodCents = subtotalCents - discountCents;
  // Tax each category on its discounted total, then round once per category.
  const taxableCents: Record<TaxCategory, number> = { food: 0, merchandise: 0 };
  for (const line of lines) {
    const net = line.priceCents * line.quantity - lineDiscountCents(line.priceCents, line.quantity, line.discountPercent);
    taxableCents[line.taxCategory ?? 'food'] += net;
  }
  const taxCents = (Object.keys(taxableCents) as TaxCategory[]).reduce(
    (sum, category) => sum + Math.round((taxableCents[category] * TAX_RATE_PERCENT_BY_CATEGORY[category]) / 100),
    0,
  );
  const totalCents = discountedFoodCents + GATE_FEE_CENTS + taxCents + tipCents;

  return {
    subtotalCents,
    discountCents,
    discountedFoodCents,
    feeCents: GATE_FEE_CENTS,
    taxCents,
    tipCents,
    totalCents,
  };
}
