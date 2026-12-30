import { levelRegistry } from './LevelRegistry';
import { GROTTO_LEVEL_DEFINITION } from './grotto/grottoMapData';
import { GrottoController } from './grotto/GrottoController';
import { SUITES_LEVEL_DEFINITION } from './suites/suitesMapData';
import { SuitesController } from './suites/SuitesController';
import { OXXO_LEVEL_DEFINITION } from './oxxo/oxxoMapData';
import { OxxoController } from './oxxo/OxxoController';
import { COMBAT_ZONE_LEVEL_DEFINITION } from './combatZone/combatZoneMapData';
import { CombatZoneController } from './combatZone/CombatZoneController';
import { LA_PITT_LEVEL_DEFINITION } from './laPitt/laPittMapData';
import { LaPittController } from './laPitt/LaPittController';
import { EIFFEL_LEVEL_DEFINITION } from './eiffelTower/eiffelMapData';
import { EiffelTowerController } from './eiffelTower/EiffelTowerController';
import { NOTRE_DAME_LEVEL_DEFINITION } from './notreDame/notreDameMapData';
import { NotreDameController } from './notreDame/NotreDameController';
import { ATLANTIC_CROSSING_LEVEL_DEFINITION } from './atlanticCrossing/atlanticCrossingMapData';
import { AtlanticCrossingController } from './atlanticCrossing/AtlanticCrossingController';
import { BAYSTATE_ARRIVAL_LEVEL_DEFINITION } from './baystateArrival/baystateArrivalMapData';
import { BaystateArrivalController } from './baystateArrival/BaystateArrivalController';
import { FLATHEAD_LEVEL_DEFINITION } from './flathead/flatheadMapData';
import { FlatheadController } from './flathead/FlatheadController';
import { INTERVIEW_JOYTOYS_LEVEL_DEFINITION } from './interviewJoytoys/interviewJoytoysMapData';
import { InterviewJoytoysController } from './interviewJoytoys/InterviewJoytoysController';
import { SHORT_CIRCUIT_LEVEL_DEFINITION } from './shortCircuit/shortCircuitMapData';
import { ShortCircuitController } from './shortCircuit/ShortCircuitController';

let registered = false;

export function registerAllLevels(): void {
  if (registered) return;
  registered = true;

  levelRegistry.register({
    definition: GROTTO_LEVEL_DEFINITION,
    createController: (host) => new GrottoController(host),
  });

  levelRegistry.register({
    definition: SUITES_LEVEL_DEFINITION,
    createController: (host) => new SuitesController(host),
  });

  levelRegistry.register({
    definition: OXXO_LEVEL_DEFINITION,
    createController: (host) => new OxxoController(host),
  });

  levelRegistry.register({
    definition: COMBAT_ZONE_LEVEL_DEFINITION,
    createController: (host) => new CombatZoneController(host),
  });

  levelRegistry.register({
    definition: LA_PITT_LEVEL_DEFINITION,
    createController: (host) => new LaPittController(host),
  });

  levelRegistry.register({
    definition: EIFFEL_LEVEL_DEFINITION,
    createController: (host) => new EiffelTowerController(host),
  });

  levelRegistry.register({
    definition: NOTRE_DAME_LEVEL_DEFINITION,
    createController: (host) => new NotreDameController(host),
  });

  levelRegistry.register({
    definition: ATLANTIC_CROSSING_LEVEL_DEFINITION,
    createController: (host) => new AtlanticCrossingController(host),
  });

  levelRegistry.register({
    definition: BAYSTATE_ARRIVAL_LEVEL_DEFINITION,
    createController: (host) => new BaystateArrivalController(host),
  });

  levelRegistry.register({
    definition: FLATHEAD_LEVEL_DEFINITION,
    createController: (host) => new FlatheadController(host),
  });

  levelRegistry.register({
    definition: INTERVIEW_JOYTOYS_LEVEL_DEFINITION,
    createController: (host) => new InterviewJoytoysController(host),
  });

  levelRegistry.register({
    definition: SHORT_CIRCUIT_LEVEL_DEFINITION,
    createController: (host) => new ShortCircuitController(host),
  });
}
