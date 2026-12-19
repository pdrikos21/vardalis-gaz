import * as migration_20261219_144013_initial from './20261219_144013_initial';

export const migrations = [
  {
    up: migration_20261219_144013_initial.up,
    down: migration_20261219_144013_initial.down,
    name: '20261219_144013_initial'
  },
];
