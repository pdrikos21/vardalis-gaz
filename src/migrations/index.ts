import * as migration_20261219_144013_initial from './20261219_144013_initial';
import * as migration_20261221_083834_pages from './20261221_083834_pages';
import * as migration_20261221_091609_blocks from './20261221_091609_blocks';
import * as migration_20261221_094157_people from './20261221_094157_people';
import * as migration_20261221_105351_inquiries from './20261221_105351_inquiries';
import * as migration_20261221_112328_wizard from './20261221_112328_wizard';
import * as migration_20261221_123121_visits from './20261221_123121_visits';
import * as migration_20261221_130134_legal from './20261221_130134_legal';
import * as migration_20261222_094738_error_logs from './20261222_094738_error_logs';
import * as migration_20261222_152103_savings_calculator from './20261222_152103_savings_calculator';
import * as migration_20261222_163812_gas_journey from './20261222_163812_gas_journey';
import * as migration_20261231_232417_ui_9_11_9_12 from './20261231_232417_ui_9_11_9_12';
import * as migration_20270101_093657_wave_9_14 from './20270101_093657_wave_9_14';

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
    name: '20261221_091609_blocks',
  },
  {
    up: migration_20261221_094157_people.up,
    down: migration_20261221_094157_people.down,
    name: '20261221_094157_people',
  },
  {
    up: migration_20261221_105351_inquiries.up,
    down: migration_20261221_105351_inquiries.down,
    name: '20261221_105351_inquiries',
  },
  {
    up: migration_20261221_112328_wizard.up,
    down: migration_20261221_112328_wizard.down,
    name: '20261221_112328_wizard',
  },
  {
    up: migration_20261221_123121_visits.up,
    down: migration_20261221_123121_visits.down,
    name: '20261221_123121_visits',
  },
  {
    up: migration_20261221_130134_legal.up,
    down: migration_20261221_130134_legal.down,
    name: '20261221_130134_legal',
  },
  {
    up: migration_20261222_094738_error_logs.up,
    down: migration_20261222_094738_error_logs.down,
    name: '20261222_094738_error_logs',
  },
  {
    up: migration_20261222_152103_savings_calculator.up,
    down: migration_20261222_152103_savings_calculator.down,
    name: '20261222_152103_savings_calculator',
  },
  {
    up: migration_20261222_163812_gas_journey.up,
    down: migration_20261222_163812_gas_journey.down,
    name: '20261222_163812_gas_journey',
  },
  {
    up: migration_20261231_232417_ui_9_11_9_12.up,
    down: migration_20261231_232417_ui_9_11_9_12.down,
    name: '20261231_232417_ui_9_11_9_12',
  },
  {
    up: migration_20270101_093657_wave_9_14.up,
    down: migration_20270101_093657_wave_9_14.down,
    name: '20270101_093657_wave_9_14'
  },
];
