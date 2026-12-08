export const airport = {
  iata: 'ATL',
  icao: 'KATL',
  timezone: 'America/New_York',
  center: {
    latitude: 33.6407,
    longitude: -84.4277,
  },
  /** Concourse building centers from OpenStreetMap (aeroway=terminal). Gates fall back to these. */
  concourses: {
    T: { latitude: 33.64082, longitude: -84.44251 },
    A: { latitude: 33.64052, longitude: -84.43918 },
    B: { latitude: 33.64064, longitude: -84.43591 },
    C: { latitude: 33.64061, longitude: -84.43259 },
    D: { latitude: 33.64054, longitude: -84.42933 },
    E: { latitude: 33.64052, longitude: -84.42487 },
    F: { latitude: 33.63934, longitude: -84.41949 },
  },
  /** Highest gate number on each concourse. Gates are numbered from 1, and the Plane Train stops at the middle. */
  gateCounts: { T: 21, A: 34, B: 36, C: 57, D: 46, E: 37, F: 14 },
  /**
   * Wingsnack hubs, each at its concourse's Plane Train station. A gate is served by the closest hub that covers
   * its concourse; on a tie, the one listed first. Stakeholder layout, December 8, 2026.
   */
  wingsnackHubs: [
    { id: 'hub-a', name: 'Concourse A', concourse: 'A', covers: ['T', 'A', 'B'] },
    { id: 'hub-c', name: 'Concourse C', concourse: 'C', covers: ['B', 'C', 'D'] },
    { id: 'hub-e', name: 'Concourse E', concourse: 'E', covers: ['E', 'F'] },
  ],
} as const;

export type Concourse = keyof typeof airport.concourses;

export type WingsnackHub = (typeof airport.wingsnackHubs)[number];
