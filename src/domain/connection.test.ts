import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { connectionPlan, connectionVerdict, UNKNOWN_WALK_MINUTES, walkBetweenGates } from './connection';

describe('walking between gates', () => {
  it('rides the Plane Train between concourses', () => {
    // T2 is near the far end of T (6 min to the train), B14 is 4 min from B's station, two stops, 2 min wait.
    assert.deepEqual(walkBetweenGates('T2', 'B14'), { minutes: 6 + 2 + 4 + 4, route: 'Plane Train T → B' });
    assert.equal(walkBetweenGates('A17', 'B18')?.minutes, 3 + 2 + 2 + 3);
  });

  it('walks along one concourse without the train', () => {
    assert.deepEqual(walkBetweenGates('B1', 'B36'), { minutes: 6, route: 'Same concourse' });
    assert.equal(walkBetweenGates('B18', 'B19')?.minutes, 2);
  });

  it('knows nothing about gates ATL does not have', () => {
    assert.equal(walkBetweenGates(null, 'B14'), null);
    assert.equal(walkBetweenGates('Z1', 'B14'), null);
  });
});

describe('connection verdict', () => {
  it('uses the stakeholder thresholds', () => {
    assert.equal(connectionVerdict(45), 'comfortable');
    assert.equal(connectionVerdict(30), 'comfortable');
    assert.equal(connectionVerdict(29), 'tight');
    assert.equal(connectionVerdict(10), 'tight');
    assert.equal(connectionVerdict(9), 'at_risk');
    assert.equal(connectionVerdict(-5), 'at_risk');
  });

  it('subtracts landing and the walk from boarding', () => {
    const plan = connectionPlan({
      arrivalAt: new Date('2026-12-08T14:51:00-05:00'),
      arrivalGate: 'T2',
      boardingAt: new Date('2026-12-08T15:40:00-05:00'),
      departureGate: 'B14',
    });
    assert.equal(plan.walkMinutes, 16);
    assert.equal(plan.spareMinutes, 33);
    assert.equal(plan.verdict, 'comfortable');
  });

  it('assumes a typical walk while a gate is not posted', () => {
    const plan = connectionPlan({
      arrivalAt: new Date('2026-12-08T14:51:00-05:00'),
      arrivalGate: null,
      boardingAt: new Date('2026-12-08T15:20:00-05:00'),
      departureGate: 'B14',
    });
    assert.equal(plan.walk, null);
    assert.equal(plan.walkMinutes, UNKNOWN_WALK_MINUTES);
    assert.equal(plan.spareMinutes, 14);
    assert.equal(plan.verdict, 'tight');
  });
});
