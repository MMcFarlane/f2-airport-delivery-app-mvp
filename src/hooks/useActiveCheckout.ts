import { useCallback, useEffect, useState } from 'react';

import { createDataSource } from '@/src/data';
import { activeOrder, combineCheckout, groupCheckouts, slowestOrder, type Order } from '@/src/domain';

export type ActiveCheckout = {
  /** The checkout as one order: every store's lines, one code, the slowest status. Its ID opens the order. */
  order: Order;
  /** The store the passenger is still waiting on. */
  slowest: Order;
};

type Listener = () => void;
const listeners = new Set<Listener>();

/** Tell every Home strip and order pill that orders changed: placed, advanced or delivered. */
export function notifyOrdersChanged(): void {
  for (const listener of listeners) listener();
}

async function loadActive(): Promise<ActiveCheckout | null> {
  const data = await createDataSource();
  const groups = groupCheckouts(await data.orders.listOrders());
  const combined = groups.flatMap((group) => {
    const order = combineCheckout(group);
    return order ? [{ order, slowest: slowestOrder(group) ?? order }] : [];
  });
  const current = activeOrder(combined.map((entry) => entry.order));
  return combined.find((entry) => entry.order === current) ?? null;
}

/** The newest checkout that hasn't been delivered, kept fresh when orders change. Call `reload` on focus. */
export function useActiveCheckout() {
  const [active, setActive] = useState<ActiveCheckout | null>(null);

  const reload = useCallback(() => {
    loadActive()
      .then(setActive)
      // A failed read keeps what is showing; the Orders tab reports errors.
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    reload();
    listeners.add(reload);
    return () => {
      listeners.delete(reload);
    };
  }, [reload]);

  return { active, reload };
}
