import * as migration_20261219_144013_initial from './20261219_144013_initial';
import * as migration_20261221_083834_pages from './20261221_083834_pages';

export const migrations = [
  {
    up: migration_20261219_144013_initial.up,
    down: migration_20261219_144013_initial.down,
    name: '20261219_144013_initial',
  },
  {
    up: migration_20261221_083834_pages.up,
    down: migration_20261221_083834_pages.down,
    name: '20261221_083834_pages'
  },
];
