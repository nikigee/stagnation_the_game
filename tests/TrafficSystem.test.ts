import { describe, expect, it } from 'vitest';
import {
  estimateTrafficCount,
  generateTrafficVehicles,
  stepTrafficVehicles,
} from '@/systems/TrafficSystem';
import { INTERVIEW_JOYTOYS_LEVEL_DEFINITION } from '@/levels/interviewJoytoys/interviewJoytoysMapData';
import { SHORT_CIRCUIT_LEVEL_DEFINITION } from '@/levels/shortCircuit/shortCircuitMapData';

describe('TrafficSystem', () => {
  it('scales vehicle count smoothly with normalized density (0.0 - 1.0)', () => {
    const baseCfg = {
      density: 0,
      maxCount: 20,
      lanes: [
        { axis: 'x' as const, start: 0, end: 1800, pos: 416, dir: -1 as const },
        { axis: 'x' as const, start: 0, end: 1800, pos: 520, dir: 1 as const },
      ],
    };

    expect(estimateTrafficCount({ ...baseCfg, density: 0 })).toBe(0);
    const low = estimateTrafficCount({ ...baseCfg, density: 0.25 });
    const high = estimateTrafficCount({ ...baseCfg, density: 0.9 });
    expect(low).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(low);
    expect(estimateTrafficCount({ ...baseCfg, density: 1, maxCount: 3 })).toBe(3);
  });

  it('brakes smoothly when Pliskin steps into a car lane', () => {
    const vehicles = generateTrafficVehicles(
      {
        density: 0.5,
        lanes: [{ axis: 'x', start: 0, end: 1200, pos: 520, dir: 1, minSpeed: 180, maxSpeed: 180 }],
      },
      11,
    );
    const car = vehicles[0];
    const startSpeed = car.speed;
    // Place Pliskin right ahead in the same lane
    stepTrafficVehicles([car], 0.05, car.x + 80, car.y);
    expect(car.braking).toBe(true);
    expect(car.speed).toBeLessThan(startSpeed);
  });

  it('spawns Ep. 10B on the north sidewalk clear of traffic lanes and Skyway pylons', () => {
    const zone = INTERVIEW_JOYTOYS_LEVEL_DEFINITION.zones.medical_center_strip;
    // North sidewalk spans y: 122..326
    expect(zone.defaultSpawn.y).toBeGreaterThanOrEqual(122);
    expect(zone.defaultSpawn.y).toBeLessThanOrEqual(326);

    const traffic = zone.traffic!;
    expect(traffic.density).toBe(0.65);
    expect(traffic.lanes.length).toBe(4);
    expect(traffic.crosswalks?.length).toBe(2);

    // Every traffic lane stays clear of Skyway pylons (y: 342..386 and 594..638)
    for (const lane of traffic.lanes) {
      expect(lane.pos).toBeGreaterThan(386);
      expect(lane.pos).toBeLessThan(594);
    }

    // Ep. 11 alley stays car-free aside from the Black SUV
    expect(SHORT_CIRCUIT_LEVEL_DEFINITION.zones.argus_street_exit.traffic).toBeUndefined();
  });
});
