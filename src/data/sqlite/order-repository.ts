import type { SQLiteDatabase } from 'expo-sqlite';

import type { Order, OrderStatus } from '@/src/domain';
import type { CreateCheckoutInput, CreateOrderInput, OrderRepository } from '@/src/data/repositories';

import { mapOrder, type OrderLineRow, type OrderRow } from './mappers';

const ORDER_SELECT = `
  SELECT orders.*, restaurants.kind AS restaurant_kind, restaurants.initials AS restaurant_initials, restaurants.color AS restaurant_color,
    restaurants.location AS restaurant_location, restaurants.latitude AS restaurant_latitude,
    restaurants.longitude AS restaurant_longitude
  FROM orders
  LEFT JOIN restaurants ON restaurants.id = orders.restaurant_id
`;

const NEXT_STATUS: Record<OrderStatus, OrderStatus> = {
  received: 'being_prepared',
  being_prepared: 'courier_on_the_way',
  courier_on_the_way: 'at_gate',
  at_gate: 'at_gate',
  delivered: 'delivered',
};

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class SqliteOrderRepository implements OrderRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async listOrders() {
    const orders = await this.db.getAllAsync<OrderRow>(`${ORDER_SELECT} ORDER BY orders.placed_at DESC`);
    const lines = await this.db.getAllAsync<OrderLineRow>(
      `SELECT order_id, item_id, name, price_cents, quantity, prep_minutes FROM order_lines ORDER BY id`,
    );
    return orders.map((order) => mapOrder(order, lines.filter((line) => line.order_id === order.id)));
  }

  async getOrder(id: string) {
    const order = await this.db.getFirstAsync<OrderRow>(`${ORDER_SELECT} WHERE orders.id = ?`, id);
    if (!order) return null;
    const lines = await this.db.getAllAsync<OrderLineRow>(
      `SELECT order_id, item_id, name, price_cents, quantity, prep_minutes FROM order_lines WHERE order_id = ? ORDER BY id`,
      id,
    );
    return mapOrder(order, lines);
  }

  async createOrder(input: CreateOrderInput) {
    const [order] = await this.createCheckout({
      gate: input.gate,
      passengerName: input.passengerName,
      status: input.status,
      passengerLocation: input.passengerLocation,
      orders: [input],
    });
    return order!;
  }

  async createCheckout(input: CreateCheckoutInput) {
    if (input.orders.length === 0) throw new Error('Nothing to order');
    const names = new Map<string, string>();
    for (const part of input.orders) {
      const restaurant = await this.db.getFirstAsync<{ name: string }>(
        `SELECT name FROM restaurants WHERE id = ?`,
        part.restaurantId,
      );
      if (!restaurant) throw new Error('Restaurant not found');
      names.set(part.restaurantId, restaurant.name);
    }

    const status = input.status ?? 'being_prepared';
    const placedAt = new Date().toISOString();
    const code = confirmationCode();
    const ids = input.orders.map(() => `order-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`);
    const checkoutId = ids[0]!;
    const location = input.passengerLocation ?? null;

    await this.db.withTransactionAsync(async () => {
      for (const [index, part] of input.orders.entries()) {
        const id = ids[index]!;
        await this.db.runAsync(
          `INSERT INTO orders (
            id, checkout_id, restaurant_id, restaurant_name, status, code, gate, passenger_name,
            total_cents, placed_at, summary, delivered_at,
            passenger_latitude, passenger_longitude, passenger_accuracy_m, located_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
          id,
          checkoutId,
          part.restaurantId,
          names.get(part.restaurantId)!,
          status,
          code,
          input.gate,
          input.passengerName,
          part.totalCents,
          placedAt,
          part.summary,
          location?.latitude ?? null,
          location?.longitude ?? null,
          location?.accuracyMeters ?? null,
          location?.at ?? null,
        );
        for (const line of part.lines) {
          await this.db.runAsync(
            `INSERT INTO order_lines (order_id, item_id, name, price_cents, quantity, prep_minutes)
             VALUES (?, ?, ?, ?, ?, ?)`,
            id,
            line.itemId,
            line.name,
            line.priceCents,
            line.quantity,
            line.prepMinutes,
          );
        }
      }
    });

    const orders: Order[] = [];
    for (const id of ids) {
      const order = await this.getOrder(id);
      if (!order) throw new Error('Order did not save');
      orders.push(order);
    }
    return orders;
  }

  async listCheckout(orderId: string) {
    const order = await this.getOrder(orderId);
    if (!order) return [];
    const rows = await this.db.getAllAsync<{ id: string }>(
      `SELECT id FROM orders WHERE COALESCE(checkout_id, id) = ? ORDER BY placed_at, rowid`,
      order.checkoutId,
    );
    const orders: Order[] = [];
    for (const row of rows) {
      const found = await this.getOrder(row.id);
      if (found) orders.push(found);
    }
    return orders;
  }

  async advanceStatus(id: string) {
    const order = await this.getOrder(id);
    if (!order) return null;
    const status = NEXT_STATUS[order.status];
    const deliveredAt = status === 'delivered' ? new Date().toISOString() : order.deliveredAt;
    await this.db.runAsync(`UPDATE orders SET status = ?, delivered_at = ? WHERE id = ?`, status, deliveredAt, id);
    return this.getOrder(id);
  }
}

function confirmationCode(): string {
  let code = '';
  for (let index = 0; index < 4; index += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}
