import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Restaurants for the active catalog source, plus the Wingsnack store, which every source shows.
 * Takes one parameter: the catalog source.
 */
export const IN_CATALOG = `(restaurants.source = ? OR restaurants.kind = 'store')`;

/** The trip's gate decides how long a Wingsnack delivery takes. Null before the trip is set. */
export async function tripGate(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ gate: string }>(`SELECT gate FROM trip WHERE id = 1`);
  return row?.gate || null;
}
