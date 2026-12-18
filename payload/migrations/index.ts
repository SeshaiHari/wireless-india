import * as migration_20261123_052321_initial from './20261123_052321_initial';
import * as migration_20261123_075914_category_visibility from './20261123_075914_category_visibility';
import * as migration_20261124_143800_numeric_price from './20261124_143800_numeric_price';
import * as migration_20261211_113825_product_visibility from './20261211_113825_product_visibility';
import * as migration_20261214_113709_product_flyer from './20261214_113709_product_flyer';
import * as migration_20261214_121133_move_visibility_to_products from './20261214_121133_move_visibility_to_products';
import * as migration_20261214_122000_restore_category_visible_column from './20261214_122000_restore_category_visible_column';
import * as migration_20261218_045703_site_design from './20261218_045703_site_design';

export const migrations = [
  {
    up: migration_20261123_052321_initial.up,
    down: migration_20261123_052321_initial.down,
    name: '20261123_052321_initial',
  },
  {
    up: migration_20261123_075914_category_visibility.up,
    down: migration_20261123_075914_category_visibility.down,
    name: '20261123_075914_category_visibility',
  },
  {
    up: migration_20261124_143800_numeric_price.up,
    down: migration_20261124_143800_numeric_price.down,
    name: '20261124_143800_numeric_price',
  },
  {
    up: migration_20261211_113825_product_visibility.up,
    down: migration_20261211_113825_product_visibility.down,
    name: '20261211_113825_product_visibility',
  },
  {
    up: migration_20261214_113709_product_flyer.up,
    down: migration_20261214_113709_product_flyer.down,
    name: '20261214_113709_product_flyer',
  },
  {
    up: migration_20261214_121133_move_visibility_to_products.up,
    down: migration_20261214_121133_move_visibility_to_products.down,
    name: '20261214_121133_move_visibility_to_products',
  },
  {
    up: migration_20261214_122000_restore_category_visible_column.up,
    down: migration_20261214_122000_restore_category_visible_column.down,
    name: '20261214_122000_restore_category_visible_column',
  },
  {
    up: migration_20261218_045703_site_design.up,
    down: migration_20261218_045703_site_design.down,
    name: '20261218_045703_site_design'
  },
];
