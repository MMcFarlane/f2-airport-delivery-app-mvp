import { addMinutes, spareMinutes } from './time-window';
import { concourseHops, gateSpot, TRAIN_MINUTES_PER_CONCOURSE } from './wingsnack';

/** Waiting for the Plane Train, on top of the ride itself. */
export const TRAIN_WAIT_MINUTES = 2;
/** Walking the whole length of one concourse, end to end. */
export const CONCOURSE_LENGTH_MINUTES = 6;
/** Used when a gate isn't posted yet: a typical ATL connection walk. */
export const UNKNOWN_WALK_MINUTES = 15;

/** Stakeholder thresholds, December 8, 2026. */
export const COMFORTABLE_SPARE_MINUTES = 30;
export const TIGHT_SPARE_MINUTES = 10;

export type ConnectionVerdict = 'comfortable' | 'tight' | 'at_risk';

export type GateWalk = {
  minutes: number;
  /** "Plane Train T → B" or "Same concourse". */
  route: string;
};

/** Minutes on foot and by Plane Train from one ATL gate to another, or null if either is unknown. */
export function walkBetweenGates(from: string | null, to: string | null): GateWalk | null {
  const start = gateSpot(from);
  const end = gateSpot(to);
  if (!start || !end) return null;
  if (start.concourse === end.concourse) {
    // Along the concourse: from one side of the station to the other is the sum of both shares.
    const along = Math.abs(start.side * start.share - end.side * end.share) / 2;
    return { minutes: Math.max(2, Math.round(along * CONCOURSE_LENGTH_MINUTES)), route: 'Same concourse' };
  }
  const hops = concourseHops(start.concourse, end.concourse);
  return {
    minutes: start.walkFromTrainMinutes + TRAIN_WAIT_MINUTES + hops * TRAIN_MINUTES_PER_CONCOURSE + end.walkFromTrainMinutes,
    route: `Plane Train ${start.concourse} → ${end.concourse}`,
  };
}

export function connectionVerdict(spare: number): ConnectionVerdict {
  if (spare >= COMFORTABLE_SPARE_MINUTES) return 'comfortable';
  if (spare >= TIGHT_SPARE_MINUTES) return 'tight';
  return 'at_risk';
}

export const verdictLabels: Record<ConnectionVerdict, string> = {
  comfortable: 'Comfortable',
  tight: 'Tight',
  at_risk: 'At risk',
};

export type ConnectionPlan = {
  walk: GateWalk | null;
  walkMinutes: number;
  /** When the passenger can be at the connecting gate. */
  atGateBy: Date;
  spareMinutes: number;
  verdict: ConnectionVerdict;
};

/** Spare minutes are boarding minus (landing plus the walk). An unknown gate assumes a typical walk. */
export function connectionPlan(input: {
  arrivalAt: Date;
  arrivalGate: string | null;
  boardingAt: Date;
  departureGate: string | null;
}): ConnectionPlan {
  const walk = walkBetweenGates(input.arrivalGate, input.departureGate);
  const walkMinutes = walk?.minutes ?? UNKNOWN_WALK_MINUTES;
  const atGateBy = addMinutes(input.arrivalAt, walkMinutes);
  const spare = spareMinutes(input.boardingAt, atGateBy);
  return { walk, walkMinutes, atGateBy, spareMinutes: spare, verdict: connectionVerdict(spare) };
}
