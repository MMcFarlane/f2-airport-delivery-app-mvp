import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { airport, type Concourse } from '../config/airport';
import { WINGSNACK_ITEMS, wingsnackMenuRows } from '../data/wingsnack/catalog';

import { priceCart } from './pricing';
import {
  departmentTaxCategory,
  isFeaturedFood,
  minutesRangeLabel,
  storeDepartments,
  WINGSNACK_MAX_MINUTES,
  wingsnackMinutes,
  wingsnackRoute,
  withGateDelivery,
} from './wingsnack';

describe('Wingsnack delivery time', () => {
  it('serves each gate from the closest hub that covers it', () => {
    assert.equal(wingsnackRoute('A1')?.hub.id, 'hub-a');
    assert.equal(wingsnackRoute('T21')?.hub.id, 'hub-a');
    assert.equal(wingsnackRoute('C57')?.hub.id, 'hub-c');
    assert.equal(wingsnackRoute('D23')?.hub.id, 'hub-c');
    assert.equal(wingsnackRoute('E12')?.hub.id, 'hub-e');
    assert.equal(wingsnackRoute('F14')?.hub.id, 'hub-e');
  });

  it('sends B gates to Hub 1, which ties with Hub 2 and is listed first', () => {
    assert.equal(wingsnackRoute('B18')?.hub.id, 'hub-a');
    assert.equal(wingsnackRoute('B1')?.trainMinutes, 2);
  });

  it('adds pick, train and walk time', () => {
    assert.equal(wingsnackMinutes(1, 'A17'), 4); // middle of the hub's own concourse
    assert.equal(wingsnackMinutes(2, 'A1'), 8); // far end of A, no train
    assert.equal(wingsnackMinutes(1, 'B18'), 6); // one stop, middle of B
    assert.equal(wingsnackMinutes(2, 'C57'), 8);
    assert.equal(wingsnackMinutes(2, 'T21'), 10); // one stop, far end of T
    assert.equal(wingsnackMinutes(2, 'F14'), 10); // one stop, far end of F
  });

  it('uses the 10-minute promise for gates ATL does not have', () => {
    for (const gate of [null, '', 'Z9', 'A99', 'B0', 'gate 4']) {
      assert.equal(wingsnackMinutes(1, gate), WINGSNACK_MAX_MINUTES, String(gate));
    }
  });

  it('keeps every real gate within 10 minutes for every catalog item', () => {
    const slowestPick = Math.max(...WINGSNACK_ITEMS.map((item) => item.pickMinutes));
    for (const [concourse, count] of Object.entries(airport.gateCounts) as [Concourse, number][]) {
      for (let number = 1; number <= count; number += 1) {
        const minutes = wingsnackMinutes(slowestPick, `${concourse}${number}`);
        assert.ok(minutes <= WINGSNACK_MAX_MINUTES, `${concourse}${number}: ${minutes}`);
      }
    }
  });

  it('changes store items only', () => {
    const store = { prepMinutes: 1, department: 'candy' as const };
    const kitchen = { prepMinutes: 12, department: null };
    assert.equal(withGateDelivery(store, 'A17').prepMinutes, 4);
    assert.equal(withGateDelivery(kitchen, 'A17'), kitchen);
  });
});

describe('Wingsnack tax', () => {
  it('taxes food at 8% and merchandise at 4%', () => {
    assert.equal(departmentTaxCategory('drinks'), 'food');
    assert.equal(departmentTaxCategory('candy'), 'food');
    assert.equal(departmentTaxCategory('travel_gear'), 'merchandise');
    assert.equal(departmentTaxCategory('tech'), 'merchandise');

    const quote = priceCart(
      [
        { priceCents: 1350, quantity: 1, discountPercent: 0, taxCategory: 'food' },
        { priceCents: 2999, quantity: 1, discountPercent: 10, taxCategory: 'merchandise' },
      ],
      300,
    );
    // Food 1350 × 8% = 108. Pillow 2999 - 300 = 2699 × 4% = 107.96 → 108.
    assert.equal(quote.discountCents, 300);
    assert.equal(quote.taxCents, 216);
    assert.equal(quote.totalCents, 1350 + 2699 + 249 + 216 + 300);
  });
});

describe('Wingsnack catalog', () => {
  it('has unique ids, real prices and a department for every item', () => {
    const rows = wingsnackMenuRows();
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
    assert.ok(rows.length >= 40, `${rows.length} items`);
    for (const row of rows) {
      assert.ok(row.priceCents > 0, row.id);
      assert.ok(row.prepMinutes >= 1 && row.prepMinutes <= 2, row.id);
      assert.ok(storeDepartments.includes(row.department), row.id);
    }
    for (const department of storeDepartments) {
      assert.ok(rows.some((row) => row.department === department && row.kind === 'item'), department);
    }
  });

  it('features the mock items in Wingsnack Originals', () => {
    const featured = WINGSNACK_ITEMS.filter((item) => item.featured).map((item) => item.name);
    for (const name of ['Flight Box', 'Sour gummy mix', 'Magazine trio']) {
      assert.ok(featured.includes(name), name);
    }
  });

  it('prices bundles below their parts', () => {
    for (const item of WINGSNACK_ITEMS.filter((entry) => entry.kind === 'special')) {
      assert.ok(item.compareAtCents && item.compareAtCents > item.priceCents, item.id);
    }
  });
});

describe('Wingsnack on Home', () => {
  it('keeps snacks and merchandise out of Featured food', () => {
    assert.equal(isFeaturedFood({ department: null }), true);
    assert.equal(isFeaturedFood({ department: 'food_boxes' }), true);
    assert.equal(isFeaturedFood({ department: 'candy' }), false);
    assert.equal(isFeaturedFood({ department: 'tech' }), false);
  });

  it('labels the delivery range', () => {
    assert.equal(minutesRangeLabel([]), null);
    assert.equal(minutesRangeLabel([{ prepMinutes: 5 }, { prepMinutes: 5 }]), '5 min');
    assert.equal(minutesRangeLabel([{ prepMinutes: 6 }, { prepMinutes: 4 }, { prepMinutes: 5 }]), '4–6 min');
  });
});
