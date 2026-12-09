import type { SQLiteDatabase } from 'expo-sqlite';

import { SKYLINK_GATE_CACHE_MINUTES, SKYLINK_REFRESH_MINUTES } from '@/src/config/skylink';
import type { FlightRepository } from '@/src/data/repositories';
import {
  airportToday,
  findDeparture,
  flightStatusToArrival,
  flightStatusToGate,
  scheduleRowsToArrivals,
  normalizeFlightNumber,
  shouldRefresh,
  upcomingDepartures,
} from '@/src/data/skylink/board';
import { fetchArrivalRows, fetchFlightStatus } from '@/src/data/skylink/client';
import type { ArrivalFlight, DepartureFlight, FlightArrival, FlightGate } from '@/src/domain';

type DepartureRow = {
  flight_number: string;
  airline: string;
  status: string;
  destination: string;
  destination_iata: string;
  scheduled_time: string;
  departure_date: string;
};

type ArrivalRow = {
  flight_number: string;
  airline: string;
  status: string;
  origin: string;
  origin_iata: string;
  scheduled_time: string;
  arrival_date: string;
  codeshares: string;
};

type GateRow = {
  gate: string | null;
  terminal: string | null;
  status: string | null;
  fetched_at: string;
};

/** Reads the ATL board that refreshDepartures() keeps current, and looks up gates from SkyLink flight_status. */
export class SqliteFlightRepository implements FlightRepository {
  constructor(
    private readonly db: SQLiteDatabase,
    private readonly refreshing: Promise<void>,
    private readonly apiKey: string | null,
  ) {}

  async lookup(flightNumber: string): Promise<DepartureFlight | null> {
    return findDeparture(await this.listDepartures(), flightNumber);
  }

  async listDepartures(): Promise<DepartureFlight[]> {
    // The launch refresh is bounded by the SkyLink timeout and never rejects.
    await this.refreshing;
    const rows = await this.db.getAllAsync<DepartureRow>(
      `SELECT flight_number, airline, status, destination, destination_iata, scheduled_time, departure_date
       FROM departures
       ORDER BY departure_date, scheduled_time, flight_number`,
    );
    const flights = rows.map((row) => ({
      flightNumber: row.flight_number,
      airline: row.airline,
      status: row.status,
      destination: row.destination,
      destinationIata: row.destination_iata,
      scheduledTime: row.scheduled_time,
      departureDate: row.departure_date,
    }));
    return upcomingDepartures(flights, new Date());
  }

  async departureGate(flightNumber: string): Promise<FlightGate | null> {
    const number = normalizeFlightNumber(flightNumber);
    if (!number || !this.apiKey) return null;
    const now = new Date();
    const onBoard = findDeparture(await this.listDepartures(), number);
    const departureDate = onBoard?.departureDate ?? airportToday(now);

    const cached = await this.db.getFirstAsync<GateRow>(
      'SELECT gate, terminal, status, fetched_at FROM flight_gates WHERE flight_number = ? AND departure_date = ?',
      number,
      departureDate,
    );
    if (cached && !shouldRefresh(cached.fetched_at, now, SKYLINK_GATE_CACHE_MINUTES)) {
      return { gate: cached.gate, terminal: cached.terminal, status: cached.status };
    }

    try {
      const gate = flightStatusToGate(await fetchFlightStatus(this.apiKey, number));
      await this.db.runAsync(
        `INSERT INTO flight_gates (flight_number, departure_date, gate, terminal, status, fetched_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(flight_number, departure_date) DO UPDATE SET
           gate = excluded.gate,
           terminal = excluded.terminal,
           status = excluded.status,
           fetched_at = excluded.fetched_at`,
        number,
        departureDate,
        gate?.gate ?? null,
        gate?.terminal ?? null,
        gate?.status ?? null,
        now.toISOString(),
      );
      return gate;
    } catch (caught) {
      console.warn(caught instanceof Error ? caught.message : 'SkyLink flight status failed.');
      return cached ? { gate: cached.gate, terminal: cached.terminal, status: cached.status } : null;
    }
  }

  async listArrivals(): Promise<ArrivalFlight[]> {
    await this.refreshArrivals(new Date());
    const rows = await this.db.getAllAsync<ArrivalRow>(
      `SELECT flight_number, airline, status, origin, origin_iata, scheduled_time, arrival_date, codeshares
       FROM arrivals
       ORDER BY arrival_date, scheduled_time, flight_number`,
    );
    return rows.map((row) => ({
      flightNumber: row.flight_number,
      airline: row.airline,
      status: row.status,
      origin: row.origin,
      originIata: row.origin_iata,
      scheduledTime: row.scheduled_time,
      arrivalDate: row.arrival_date,
      codeshares: parseCodes(row.codeshares),
    }));
  }

  async arrival(flightNumber: string): Promise<FlightArrival | null> {
    const number = normalizeFlightNumber(flightNumber);
    if (!number || !this.apiKey) return null;
    const now = new Date();
    const day = airportToday(now);
    const cached = await this.db.getFirstAsync<{ arrival: string | null; fetched_at: string }>(
      'SELECT arrival, fetched_at FROM flight_arrivals WHERE flight_number = ? AND arrival_date = ?',
      number,
      day,
    );
    const stored = cached ? parseArrival(cached.arrival) : null;
    if (cached && !shouldRefresh(cached.fetched_at, now, SKYLINK_GATE_CACHE_MINUTES)) return stored;

    try {
      const arrival = flightStatusToArrival(await fetchFlightStatus(this.apiKey, number), now);
      await this.db.runAsync(
        `INSERT INTO flight_arrivals (flight_number, arrival_date, arrival, fetched_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(flight_number, arrival_date) DO UPDATE SET arrival = excluded.arrival, fetched_at = excluded.fetched_at`,
        number,
        day,
        arrival ? JSON.stringify(arrival) : null,
        now.toISOString(),
      );
      return arrival;
    } catch (caught) {
      console.warn(caught instanceof Error ? caught.message : 'SkyLink flight status failed.');
      return stored;
    }
  }

  /** Replaces the arrivals board at most every SKYLINK_REFRESH_MINUTES. Never throws; keeps the stored board. */
  private async refreshArrivals(now: Date): Promise<void> {
    if (!this.apiKey) return;
    try {
      const board = await this.db.getFirstAsync<{ fetched_at: string | null }>(
        'SELECT fetched_at FROM arrival_board WHERE id = 1',
      );
      if (!shouldRefresh(board?.fetched_at ?? null, now, SKYLINK_REFRESH_MINUTES)) return;
      const flights = scheduleRowsToArrivals(await fetchArrivalRows(this.apiKey, now), now);
      if (flights.length === 0) return;
      await this.db.withTransactionAsync(async () => {
        await this.db.execAsync('DELETE FROM arrivals');
        for (const flight of flights) {
          await this.db.runAsync(
            `INSERT OR REPLACE INTO arrivals (
               flight_number, airline, status, origin, origin_iata, scheduled_time, arrival_date, codeshares
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            flight.flightNumber,
            flight.airline,
            flight.status,
            flight.origin,
            flight.originIata,
            flight.scheduledTime,
            flight.arrivalDate,
            JSON.stringify(flight.codeshares),
          );
        }
        await this.db.runAsync(
          `INSERT INTO arrival_board (id, fetched_at) VALUES (1, ?)
           ON CONFLICT(id) DO UPDATE SET fetched_at = excluded.fetched_at`,
          now.toISOString(),
        );
      });
    } catch (caught) {
      console.warn(caught instanceof Error ? caught.message : 'SkyLink arrivals refresh failed.', 'Keeping the stored board.');
    }
  }
}

function parseCodes(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((code): code is string => typeof code === 'string') : [];
  } catch {
    return [];
  }
}

function parseArrival(value: string | null): FlightArrival | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as FlightArrival;
  } catch {
    return null;
  }
}
