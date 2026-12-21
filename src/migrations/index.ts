import * as migration_20261219_144013_initial from './20261219_144013_initial';
import * as migration_20261221_083834_pages from './20261221_083834_pages';
import * as migration_20261221_091609_blocks from './20261221_091609_blocks';

export const migrations = [
  {
    up: migration_20261219_144013_initial.up,
    down: migration_20261219_144013_initial.down,
    name: '20261219_144013_initial',
  },
  {
    up: migration_20261221_083834_pages.up,
    down: migration_20261221_083834_pages.down,
    name: '20261221_083834_pages',
  },
  {
    up: migration_20261221_091609_blocks.up,
    down: migration_20261221_091609_blocks.down,
    name: '20261221_091609_blocks'
  },
];
