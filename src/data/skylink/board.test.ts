import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  addCalendarDays,
  departureDateOn,
  diffCalendarDays,
  findDeparture,
  flightStatusToGate,
  parseSkyLinkDate,
  scheduleRowsToFlights,
  shortDepartureList,
  shouldRefresh,
  upcomingDepartures,
  findArrivals,
  flightStatusToArrival,
  scheduleRowsToArrivals,
} from '@/src/data/skylink/board';

const now = new Date('2026-10-19T17:22:00.000Z');

describe('SkyLink departure board', () => {
  it('keeps a SkyLink date in this year until that month-day has passed', () => {
    const today = { year: 2026, month: 10, day: 19 };

    assert.equal(parseSkyLinkDate('19 Oct', today), '2026-10-19');
    assert.equal(parseSkyLinkDate('20 Oct', today), '2026-10-20');
    assert.equal(parseSkyLinkDate('11 Feb', today), '2027-02-11');
  });

  it('keeps only departures inside the 12-hour window', () => {
    const flights = scheduleRowsToFlights(
      [
        { Time: '13:30', Date: '19 Oct', Flight: 'DL100', Airline: 'Delta', Status: 'Scheduled', Destination: 'Boston', IATA: 'BOS' },
        { Time: '01:21', Date: '20 Oct', Flight: 'DL200', Airline: 'Delta', Status: 'Scheduled', Destination: 'Seattle', IATA: 'SEA' },
        { Time: '06:00', Date: '20 Oct', Flight: 'DL300', Airline: 'Delta', Status: 'Scheduled', Destination: 'Miami', IATA: 'MIA' },
      ],
      now,
    );

    assert.deepEqual(
      flights.map((flight) => flight.flightNumber),
      ['DL100', 'DL200'],
    );
  });

  it('rolls a stored departure date forward to the airport day', () => {
    assert.equal(departureDateOn('2026-10-19', '2026-10-19', '2026-10-19'), '2026-10-19');
    assert.equal(departureDateOn('2026-10-19', '2026-10-19', '2026-10-21'), '2026-10-21');
    assert.equal(departureDateOn('2026-10-20', '2026-10-19', '2026-10-21'), '2026-10-22');
    assert.equal(diffCalendarDays('2026-10-19', '2026-10-21'), 2);
    assert.equal(addCalendarDays('2026-10-19', 2), '2026-10-21');
  });

  it('matches a flight number and keeps the picker list short', () => {
    const flights = [
      sample('DL100'),
      sample('DL200'),
      sample('DL711'),
      sample('AA100'),
      sample('DL300'),
      sample('DL400'),
      sample('DL500'),
    ];

    assert.equal(findDeparture(flights, 'dl 711')?.flightNumber, 'DL711');
    assert.equal(findDeparture(flights, 'UA1'), null);
    assert.equal(shortDepartureList(flights, '').length, 6);
    assert.deepEqual(
      shortDepartureList(flights, 'DL').map((flight) => flight.flightNumber),
      ['DL100', 'DL200', 'DL711', 'DL300', 'DL400', 'DL500'],
    );
  });

  it('refreshes the board once the last fetch is 15 minutes old', () => {
    assert.equal(shouldRefresh(null, now, 15), true);
    assert.equal(shouldRefresh(new Date(now.getTime() - 5 * 60_000).toISOString(), now, 15), false);
    assert.equal(shouldRefresh(new Date(now.getTime() - 20 * 60_000).toISOString(), now, 15), true);
  });

  it('hides flights that have already left', () => {
    // now is 13:22 in America/New_York.
    const flights = [
      { ...sample('DL100'), scheduledTime: '13:21' },
      { ...sample('DL200'), scheduledTime: '13:23' },
    ];

    assert.deepEqual(
      upcomingDepartures(flights, now).map((flight) => flight.flightNumber),
      ['DL200'],
    );
  });

  it('reads the ATL departure gate from flight_status and treats an empty gate as unknown', () => {
    const body = (gate: string, from = 'KATL') => ({
      flight_number: 'DL 711',
      airline: 'Delta Air Lines',
      status: 'Scheduled',
      departure: { airport: from, scheduled_time: '17:00', scheduled_date: '19 Oct', terminal: 'S', gate },
      arrival: { airport: 'KLAS', gate: 'D4', terminal: '1' },
    });

    assert.deepEqual(flightStatusToGate(body('b14')), { gate: 'B14', terminal: 'S', status: 'Scheduled' });
    assert.equal(flightStatusToGate(body(''))?.gate, null);
    assert.equal(flightStatusToGate(body('A1', 'KLAS')), null);
    assert.equal(flightStatusToGate({ detail: 'Flight not found for number: DL1' }), null);
  });

  it('reads the live flight_status shape, where an unpublished gate is "--"', () => {
    const live = {
      flight_number: 'DL1713',
      status: 'Scheduled',
      airline: 'Delta Air Lines',
      departure: { airport: 'ATL • Atlanta', scheduled_time: '20:01', scheduled_date: '20 Oct', terminal: '--', gate: '--' },
      arrival: { airport: 'ELP • El Paso', terminal: '--', gate: '--' },
    };

    assert.deepEqual(flightStatusToGate(live), { gate: null, terminal: null, status: 'Scheduled' });
    assert.equal(
      flightStatusToGate({ ...live, departure: { ...live.departure, gate: 'E12', terminal: 'I' } })?.gate,
      'E12',
    );
    assert.equal(flightStatusToGate({ ...live, departure: { ...live.departure, airport: 'ELP • El Paso' } }), null);
    assert.equal(flightStatusToGate(null), null);
  });
});

function sample(flightNumber: string) {
  return {
    flightNumber,
    airline: 'Delta',
    status: 'Scheduled',
    destination: 'Boston',
    destinationIata: 'BOS',
    scheduledTime: '17:00',
    departureDate: '2026-10-19',
  };
}

describe('arrivals', () => {
  const now = new Date('2026-12-08T15:00:00-05:00');

  it('reads the arrivals board with codeshares and keeps the next 12 hours', () => {
    const rows = [
      {
        Time: '15:00',
        Date: '08 Dec',
        IATA: 'CDG',
        Origin: 'Paris',
        Flight: 'AF30',
        Airline: 'Air France',
        Status: 'Landed 15:15',
        Codeshares: [{ Flight: 'DL8755', Airline: 'Delta Air Lines' }],
      },
      { Time: '12:00', Date: '08 Dec', IATA: 'LAX', Origin: 'Los Angeles', Flight: 'DL1', Airline: 'Delta', Status: 'Landed' },
      { Time: '16:05', Date: '08 Dec', IATA: 'LAX', Origin: 'Los Angeles', Flight: 'DL782', Airline: 'Delta', Status: 'Scheduled' },
    ];
    const flights = scheduleRowsToArrivals(rows, now);
    assert.deepEqual(flights.map((flight) => flight.flightNumber), ['AF30', 'DL782']);
    assert.deepEqual(flights[0]!.codeshares, ['DL8755']);
    assert.deepEqual(findArrivals(flights, 'dl 8755').map((flight) => flight.flightNumber), ['AF30']);
    assert.deepEqual(findArrivals(flights, 'los angeles').map((flight) => flight.flightNumber), ['DL782']);
  });

  it('reads the ATL landing from live flight_status', () => {
    // Live answer for DL782 on December 8, 2026.
    const live = {
      flight_number: 'DL782',
      airline: 'Delta Air Lines',
      status: 'Landed 14:44',
      departure: { airport: 'LAX • Los Angeles', scheduled_time: '08:00', scheduled_date: '8 Dec', terminal: 'B', gate: '133' },
      arrival: {
        airport: 'ATL • Atlanta',
        scheduled_time: '15:05',
        scheduled_date: '8 Dec',
        estimated_time: '14:51',
        estimated_date: '8 Dec',
        terminal: 'S',
        gate: 'T2',
        baggage: '2',
      },
    };
    const arrival = flightStatusToArrival(live, now)!;
    assert.equal(arrival.gate, 'T2');
    assert.equal(arrival.baggage, '2');
    assert.equal(arrival.origin, 'Los Angeles');
    assert.equal(arrival.scheduledAt, new Date('2026-12-08T15:05:00-05:00').toISOString());
    assert.equal(arrival.landingAt, new Date('2026-12-08T14:51:00-05:00').toISOString());
    assert.equal(flightStatusToArrival({ ...live, arrival: { ...live.arrival, gate: '--' } }, now)?.gate, null);
    assert.equal(flightStatusToArrival({ ...live, arrival: { ...live.arrival, airport: 'JFK • New York' } }, now), null);
  });
});
