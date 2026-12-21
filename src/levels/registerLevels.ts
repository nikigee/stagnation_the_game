import { levelRegistry } from './LevelRegistry';
import { SUITES_LEVEL_DEFINITION } from './suites/suitesMapData';
import { SuitesController } from './suites/SuitesController';

let registered = false;

export function registerAllLevels(): void {
  if (registered) return;
  registered = true;

  levelRegistry.register({
    definition: SUITES_LEVEL_DEFINITION,
    createController: (host) => new SuitesController(host),
  });
}
