import type { SQLiteDatabase } from 'expo-sqlite';

import type { CatalogSource } from '@/src/config/catalog';
import type { CatalogRepository } from '@/src/data/repositories';

import { wingsnackMinutes, withGateDelivery, type MenuItem, type Restaurant } from '@/src/domain';

import { IN_CATALOG, tripGate } from './catalog-scope';
import { mapDiscount, mapMenuItem, mapRestaurant, type DiscountRow, type MenuItemRow, type RestaurantRow } from './mappers';

const MENU_SELECT = `
  SELECT
    menu_items.id,
    menu_items.restaurant_id,
    restaurants.name AS restaurant_name,
    menu_items.name,
    menu_items.description,
    menu_items.price_cents,
    menu_items.prep_minutes,
    menu_items.category,
    menu_items.image_color,
    menu_items.image_key,
    menu_items.featured,
    menu_items.popular,
    menu_items.kind,
    menu_items.badge,
    menu_items.compare_at_cents,
    menu_items.tags,
    menu_items.position,
    menu_items.department,
    menu_items.tax_category
  FROM menu_items
  JOIN restaurants ON restaurants.id = menu_items.restaurant_id
`;

export class SqliteCatalogRepository implements CatalogRepository {
  constructor(
    private readonly db: SQLiteDatabase,
    private readonly source: CatalogSource,
  ) {}

  async listRestaurants() {
    const rows = await this.db.getAllAsync<RestaurantRow>(
      `SELECT * FROM restaurants WHERE ${IN_CATALOG} ORDER BY fastest_prep_minutes, position`,
      this.source,
    );
    const gate = await tripGate(this.db);
    return rows.map((row) => restaurantAtGate(mapRestaurant(row), gate)).sort(byFastest);
  }

  async getRestaurant(id: string) {
    const row = await this.db.getFirstAsync<RestaurantRow>(
      `SELECT * FROM restaurants WHERE id = ? AND ${IN_CATALOG}`,
      id,
      this.source,
    );
    return row ? restaurantAtGate(mapRestaurant(row), await tripGate(this.db)) : null;
  }

  async listMenu(restaurantId: string) {
    const rows = await this.db.getAllAsync<MenuItemRow>(
      `${MENU_SELECT} WHERE ${IN_CATALOG} AND menu_items.restaurant_id = ? AND menu_items.kind = 'item' ORDER BY menu_items.position`,
      this.source,
      restaurantId,
    );
    return this.atGate(rows);
  }

  async listFeatured() {
    const rows = await this.db.getAllAsync<MenuItemRow>(
      `${MENU_SELECT} WHERE ${IN_CATALOG} AND menu_items.featured = 1 ORDER BY menu_items.prep_minutes, menu_items.position`,
      this.source,
    );
    return (await this.atGate(rows)).sort((a, b) => a.prepMinutes - b.prepMinutes || a.position - b.position);
  }

  async listSpecials() {
    const rows = await this.db.getAllAsync<MenuItemRow>(
      `${MENU_SELECT} WHERE ${IN_CATALOG} AND menu_items.kind = 'special' ORDER BY menu_items.position`,
      this.source,
    );
    return this.atGate(rows);
  }

  async getItem(id: string) {
    const row = await this.db.getFirstAsync<MenuItemRow>(
      `${MENU_SELECT} WHERE ${IN_CATALOG} AND menu_items.id = ?`,
      this.source,
      id,
    );
    return row ? (await this.atGate([row]))[0]! : null;
  }

  /** Store items are stored with their pick time; add the trip to the passenger's gate. */
  private async atGate(rows: MenuItemRow[]): Promise<MenuItem[]> {
    const gate = await tripGate(this.db);
    return rows.map((row) => withGateDelivery(mapMenuItem(row), gate));
  }

  async findDiscount(code: string) {
    const row = await this.db.getFirstAsync<DiscountRow>(
      `SELECT code, percent_off, label FROM discount_codes WHERE code = ? COLLATE NOCASE`,
      code.trim(),
    );
    return row ? mapDiscount(row) : null;
  }
}

function restaurantAtGate(restaurant: Restaurant, gate: string | null): Restaurant {
  return restaurant.kind === 'store'
    ? { ...restaurant, fastestPrepMinutes: wingsnackMinutes(restaurant.fastestPrepMinutes, gate) }
    : restaurant;
}

function byFastest(a: Restaurant, b: Restaurant): number {
  return a.fastestPrepMinutes - b.fastestPrepMinutes;
}
