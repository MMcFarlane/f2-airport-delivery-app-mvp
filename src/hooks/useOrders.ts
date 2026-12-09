import { useCallback } from 'react';

import { createDataSource } from '@/src/data';
import type { CreateCheckoutInput, CreateOrderInput } from '@/src/data/repositories';

import { notifyOrdersChanged } from './useActiveCheckout';
import { useAsyncValue } from './useAsyncValue';

export function useOrders() {
  const { value: orders, setValue, loading, error, reload } = useAsyncValue(async () => {
    const data = await createDataSource();
    return data.orders.listOrders();
  }, []);

  const createOrder = useCallback(
    async (input: CreateOrderInput) => {
      const data = await createDataSource();
      const order = await data.orders.createOrder(input);
      setValue(await data.orders.listOrders());
      notifyOrdersChanged();
      return order;
    },
    [setValue],
  );

  const createCheckout = useCallback(
    async (input: CreateCheckoutInput) => {
      const data = await createDataSource();
      const created = await data.orders.createCheckout(input);
      setValue(await data.orders.listOrders());
      notifyOrdersChanged();
      return created;
    },
    [setValue],
  );

  /** Moves every store in the checkout one step along, for the demo control. */
  const advanceCheckout = useCallback(
    async (orderIds: readonly string[]) => {
      const data = await createDataSource();
      for (const id of orderIds) await data.orders.advanceStatus(id);
      setValue(await data.orders.listOrders());
      notifyOrdersChanged();
    },
    [setValue],
  );

  const advanceStatus = useCallback(
    async (id: string) => {
      const data = await createDataSource();
      const order = await data.orders.advanceStatus(id);
      setValue(await data.orders.listOrders());
      notifyOrdersChanged();
      return order;
    },
    [setValue],
  );

  return { orders, loading, error, reload, createOrder, createCheckout, advanceCheckout, advanceStatus };
}
