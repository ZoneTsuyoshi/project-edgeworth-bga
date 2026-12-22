// BGA 用カード面の生成の道具が使う場所（仕様書 015 §4）。data/ は読み取りのみ。
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
/** 原本の置き場。ワークツリーには data/ が無いので、環境変数 PE_DATA_DIR か --data で絶対パスを渡せる */
export function dataDir(override) {
  return path.resolve(override ?? process.env.PE_DATA_DIR ?? path.join(ROOT, 'data'));
}
export const BUILD_DIR = path.join(ROOT, 'build/bga-cards');
export const CACHE_DIR = path.join(BUILD_DIR, 'cache');
export const SOURCES_FILE = path.join(ROOT, 'scripts/data/bga-card-sources.json');
export const PART_FIXES_FILE = path.join(ROOT, 'scripts/data/bga-card-part-fixes.json');
export const SPEC_FILE = path.join(ROOT, 'docs/specs/002-card-data.md');
export const CROP_FILE = path.join(ROOT, 'scripts/data/card-art-crop.json');
export const EXTENTS_FILE = path.join(ROOT, 'scripts/data/bga-card-text-extents.json');
export const REGIONS_JS = path.join(ROOT, 'src/modules/js/cards/card-regions.js');
