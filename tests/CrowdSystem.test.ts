import { describe, expect, it } from 'vitest';
import {
  estimateCrowdCount,
  generateCrowdAgents,
  stepCrowdAgents,
} from '@/systems/CrowdSystem';
import { INTERVIEW_JOYTOYS_LEVEL_DEFINITION } from '@/levels/interviewJoytoys/interviewJoytoysMapData';
import { SHORT_CIRCUIT_LEVEL_DEFINITION } from '@/levels/shortCircuit/shortCircuitMapData';

describe('CrowdSystem', () => {
  it('scales pedestrian headcount smoothly with normalized density (0.0 - 1.0)', () => {
    const baseCfg = {
      density: 0,
      maxCount: 120,
      umbrellaRatio: 0.4,
      lanes: [{ axis: 'x' as const, start: 0, end: 1800, bandMin: 200, bandMax: 300 }],
      clusters: [{ x: 900, y: 240, radius: 60, maxAgents: 12 }],
    };

    expect(estimateCrowdCount({ ...baseCfg, density: 0 })).toBe(0);
    const low = estimateCrowdCount({ ...baseCfg, density: 0.2 });
    const mid = estimateCrowdCount({ ...baseCfg, density: 0.5 });
    const high = estimateCrowdCount({ ...baseCfg, density: 0.9 });

    expect(low).toBeGreaterThan(0);
    expect(mid).toBeGreaterThan(low);
    expect(high).toBeGreaterThan(mid);
    expect(estimateCrowdCount({ ...baseCfg, density: 1, maxCount: 10 })).toBe(10);
  });

  it('wraps lane walkers cleanly when passing lane bounds', () => {
    const agents = generateCrowdAgents(
      {
        density: 0.2,
        lanes: [{ axis: 'x', start: 100, end: 500, bandMin: 200, bandMax: 240, minSpeed: 80, maxSpeed: 80 }],
      },
      42,
    );
    const walker = agents.find((a) => a.dir === 1)!;
    walker.x = 526;
    stepCrowdAgents([walker], 0.05, 9999, 9999, 0.05);
    expect(walker.x).toBeLessThan(120);
  });

  it('softly parts silhouettes away from the player without freezing motion', () => {
    const agents = generateCrowdAgents(
      {
        density: 0.3,
        lanes: [{ axis: 'x', start: 0, end: 400, bandMin: 200, bandMax: 240 }],
      },
      7,
    );
    const target = agents[0];
    const startX = target.x;
    const startY = target.y;
    // Place player right beside agent
    for (let i = 0; i < 6; i++) {
      stepCrowdAgents([target], 0.04, startX - 4, startY, i * 0.04);
    }
    expect(Math.hypot(target.offsetX, target.offsetY)).toBeGreaterThan(2);
    expect(target.alpha).toBeLessThan(0.8);
  });

  it('applies agreed per-mission crowd densities across Ep. 10B and Ep. 11', () => {
    const mcCrowd = INTERVIEW_JOYTOYS_LEVEL_DEFINITION.zones.medical_center_strip.crowd;
    const alleyCrowd = SHORT_CIRCUIT_LEVEL_DEFINITION.zones.argus_street_exit.crowd;
    const barCrowd = SHORT_CIRCUIT_LEVEL_DEFINITION.zones.short_circuit_bar.crowd;

    expect(mcCrowd?.density).toBe(0.8);
    expect(alleyCrowd?.density).toBe(0.15);
    expect(barCrowd).toBeUndefined();
    expect(estimateCrowdCount(mcCrowd!)).toBeGreaterThan(estimateCrowdCount(alleyCrowd!) * 5);
  });
});
