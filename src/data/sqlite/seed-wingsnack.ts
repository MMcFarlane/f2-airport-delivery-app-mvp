import type { SQLiteDatabase } from 'expo-sqlite';

import { WINGSNACK_STORE, wingsnackMenuRows } from '@/src/data/wingsnack/catalog';

/**
 * Writes the Wingsnack store and its catalog on every launch, so catalog edits reach installed apps.
 * The store is stored as a fixtures row with kind 'store'; the repositories show it with either catalog source.
 * Items dropped from the catalog are deleted unless a cart or a past order still points at them.
 */
export async function syncWingsnackStore(db: SQLiteDatabase): Promise<void> {
  const rows = wingsnackMenuRows();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO restaurants (
        id, source, kind, place_id, name, initials, color, cuisine, location,
        fastest_prep_minutes, open_until, address, latitude, longitude, rating,
        photo_reference, primary_type, position
      ) VALUES (?, 'fixtures', 'store', NULL, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, NULL, NULL, NULL, 0)
      ON CONFLICT(id) DO UPDATE SET
        kind = 'store', name = excluded.name, initials = excluded.initials, color = excluded.color,
        cuisine = excluded.cuisine, location = excluded.location,
        fastest_prep_minutes = excluded.fastest_prep_minutes,
        latitude = excluded.latitude, longitude = excluded.longitude, position = 0`,
      WINGSNACK_STORE.id,
      WINGSNACK_STORE.name,
      WINGSNACK_STORE.initials,
      WINGSNACK_STORE.color,
      WINGSNACK_STORE.cuisine,
      WINGSNACK_STORE.location,
      Math.min(...rows.map((row) => row.prepMinutes)),
      WINGSNACK_STORE.latitude,
      WINGSNACK_STORE.longitude,
    );

    for (const row of rows) {
      await db.runAsync(
        `INSERT INTO menu_items (
          id, restaurant_id, name, description, price_cents, prep_minutes, category, image_color,
          featured, popular, kind, badge, compare_at_cents, tags, position, department, tax_category, image_key
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name, description = excluded.description, price_cents = excluded.price_cents,
          prep_minutes = excluded.prep_minutes, category = excluded.category, image_color = excluded.image_color,
          featured = excluded.featured, popular = excluded.popular, kind = excluded.kind, badge = excluded.badge,
          compare_at_cents = excluded.compare_at_cents, tags = excluded.tags, position = excluded.position,
          department = excluded.department, tax_category = excluded.tax_category, image_key = excluded.image_key`,
        row.id,
        row.restaurantId,
        row.name,
        row.description,
        row.priceCents,
        row.prepMinutes,
        row.category,
        row.imageColor,
        row.featured ? 1 : 0,
        row.popular ? 1 : 0,
        row.kind,
        row.badge,
        row.compareAtCents,
        JSON.stringify(row.tags),
        row.position,
        row.department,
        row.taxCategory,
        row.imageKey,
      );
    }

    const keep = rows.map((row) => row.id);
    await db.runAsync(
      `DELETE FROM menu_items
       WHERE restaurant_id = ?
         AND id NOT IN (${keep.map(() => '?').join(', ')})
         AND id NOT IN (SELECT item_id FROM cart_lines)
         AND id NOT IN (SELECT item_id FROM order_lines WHERE item_id IS NOT NULL)`,
      WINGSNACK_STORE.id,
      ...keep,
    );
  });
}
