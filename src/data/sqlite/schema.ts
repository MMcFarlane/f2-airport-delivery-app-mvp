export const SCHEMA_SQL = `
CREATE TABLE restaurants (
  id TEXT PRIMARY KEY NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('fixtures', 'places')),
  place_id TEXT UNIQUE,
  name TEXT NOT NULL,
  initials TEXT NOT NULL,
  color TEXT NOT NULL,
  cuisine TEXT NOT NULL,
  location TEXT NOT NULL,
  fastest_prep_minutes INTEGER NOT NULL,
  open_until TEXT,
  address TEXT,
  latitude REAL,
  longitude REAL,
  rating REAL,
  photo_reference TEXT,
  primary_type TEXT,
  position INTEGER NOT NULL
);

CREATE TABLE menu_items (
  id TEXT PRIMARY KEY NOT NULL,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  prep_minutes INTEGER NOT NULL,
  category TEXT,
  image_color TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  popular INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL CHECK (kind IN ('item', 'special')),
  badge TEXT,
  compare_at_cents INTEGER,
  tags TEXT NOT NULL DEFAULT '[]',
  position INTEGER NOT NULL
);

CREATE TABLE discount_codes (
  code TEXT PRIMARY KEY NOT NULL,
  percent_off INTEGER NOT NULL,
  label TEXT NOT NULL
);

CREATE TABLE profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  card_brand TEXT NOT NULL,
  card_last4 TEXT NOT NULL,
  dietary TEXT NOT NULL,
  order_updates INTEGER NOT NULL,
  boarding_reminders INTEGER NOT NULL,
  deals INTEGER NOT NULL
);

CREATE TABLE trip (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  passenger_name TEXT NOT NULL,
  gate TEXT NOT NULL,
  departure_at TEXT NOT NULL,
  flight_number TEXT,
  airline TEXT,
  flight_status TEXT
);

CREATE TABLE cart_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  tip_cents INTEGER NOT NULL
);

CREATE TABLE cart_lines (
  item_id TEXT PRIMARY KEY NOT NULL REFERENCES menu_items(id),
  quantity INTEGER NOT NULL,
  note TEXT,
  discount_code TEXT
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY NOT NULL,
  restaurant_id TEXT NOT NULL REFERENCES restaurants(id),
  restaurant_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('received', 'being_prepared', 'courier_on_the_way', 'at_gate', 'delivered')),
  code TEXT NOT NULL,
  gate TEXT NOT NULL,
  passenger_name TEXT NOT NULL,
  total_cents INTEGER NOT NULL,
  placed_at TEXT NOT NULL,
  summary TEXT NOT NULL,
  delivered_at TEXT
);

CREATE TABLE order_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id),
  item_id TEXT REFERENCES menu_items(id),
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  prep_minutes INTEGER NOT NULL
);

CREATE INDEX idx_restaurants_source ON restaurants(source, fastest_prep_minutes);
CREATE INDEX idx_menu_items_restaurant ON menu_items(restaurant_id, position);
`;

export const DEPARTURES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS departures (
  flight_number TEXT NOT NULL,
  airline TEXT NOT NULL,
  status TEXT NOT NULL,
  destination TEXT NOT NULL,
  destination_iata TEXT NOT NULL,
  scheduled_time TEXT NOT NULL,
  departure_date TEXT NOT NULL,
  PRIMARY KEY (flight_number, departure_date, scheduled_time)
);

CREATE INDEX IF NOT EXISTS idx_departures_date ON departures(departure_date, scheduled_time);
`;

/** Version 4: live SkyLink board metadata, the flight gate cache, and where the trip gate came from. */
export const SKYLINK_LIVE_SQL = `
CREATE TABLE IF NOT EXISTS departure_board (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  fetched_at TEXT,
  source TEXT NOT NULL CHECK (source IN ('skylink', 'bundled'))
);

CREATE TABLE IF NOT EXISTS flight_gates (
  flight_number TEXT NOT NULL,
  departure_date TEXT NOT NULL,
  gate TEXT,
  terminal TEXT,
  status TEXT,
  fetched_at TEXT NOT NULL,
  PRIMARY KEY (flight_number, departure_date)
);

ALTER TABLE trip ADD COLUMN gate_source TEXT NOT NULL DEFAULT 'manual' CHECK (gate_source IN ('manual', 'skylink'));
`;

/** Version 5: where the passenger was at checkout, for the courier view. */
export const PASSENGER_LOCATION_SQL = `
ALTER TABLE orders ADD COLUMN passenger_latitude REAL;
ALTER TABLE orders ADD COLUMN passenger_longitude REAL;
ALTER TABLE orders ADD COLUMN passenger_accuracy_m REAL;
ALTER TABLE orders ADD COLUMN located_at TEXT;
`;

/** Version 6: which concourse a Places restaurant is on, and whether a person checked it. The app does not show either. */
export const RESTAURANT_CONCOURSE_SQL = `
ALTER TABLE restaurants ADD COLUMN concourse TEXT;
ALTER TABLE restaurants ADD COLUMN concourse_source TEXT;
ALTER TABLE restaurants ADD COLUMN concourse_confirmed INTEGER NOT NULL DEFAULT 0;
`;

/** Version 7: the bundled stock photo for a dish. */
export const MENU_IMAGE_KEY_SQL = `
ALTER TABLE menu_items ADD COLUMN image_key TEXT;
`;

/** Version 8: the Wingsnack store. Store items keep their pick time in `prep_minutes`; the gate adds the rest. */
export const WINGSNACK_STORE_SQL = `
ALTER TABLE restaurants ADD COLUMN kind TEXT NOT NULL DEFAULT 'restaurant' CHECK (kind IN ('restaurant', 'store'));
ALTER TABLE menu_items ADD COLUMN department TEXT;
ALTER TABLE menu_items ADD COLUMN tax_category TEXT NOT NULL DEFAULT 'food' CHECK (tax_category IN ('food', 'merchandise'));
`;

/** Version 9: orders paid for together share a checkout ID and one confirmation code. */
export const CHECKOUT_SQL = `
ALTER TABLE orders ADD COLUMN checkout_id TEXT;
CREATE INDEX IF NOT EXISTS idx_orders_checkout ON orders(checkout_id);
`;

/** Version 10: the ATL arrivals board and inbound flights' landing details, for Check your connection. */
export const ARRIVALS_SQL = `
CREATE TABLE IF NOT EXISTS arrivals (
  flight_number TEXT NOT NULL,
  airline TEXT NOT NULL,
  status TEXT NOT NULL,
  origin TEXT NOT NULL,
  origin_iata TEXT NOT NULL,
  scheduled_time TEXT NOT NULL,
  arrival_date TEXT NOT NULL,
  codeshares TEXT NOT NULL DEFAULT '[]',
  PRIMARY KEY (flight_number, arrival_date, scheduled_time)
);

CREATE TABLE IF NOT EXISTS arrival_board (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  fetched_at TEXT
);

CREATE TABLE IF NOT EXISTS flight_arrivals (
  flight_number TEXT NOT NULL,
  arrival_date TEXT NOT NULL,
  arrival TEXT,
  fetched_at TEXT NOT NULL,
  PRIMARY KEY (flight_number, arrival_date)
);
`;

/**
 * Version 11: the demo passenger is Ross, not Jordan. Renames only the seeded defaults, so a name that
 * someone typed in stays as it is.
 */
export const DEMO_NAME_SQL = `
UPDATE profile SET name = 'Ross' WHERE name = 'Jordan';
UPDATE profile SET email = 'ross@example.com' WHERE email = 'jordan@example.com';
UPDATE trip SET passenger_name = 'Ross' WHERE passenger_name = 'Jordan';
UPDATE orders SET passenger_name = 'Ross' WHERE passenger_name = 'Jordan';
`;
