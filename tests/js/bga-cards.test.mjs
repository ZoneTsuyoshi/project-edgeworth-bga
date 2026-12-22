// BGA 用カード面の生成の道具の純粋な部分（配置の計算・領域の %・切る窓・対応表の照合）の単体テスト（仕様書 015 §4・§9）。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCsv } from '../../scripts/lib/bga-cards/csv.mjs';
import {
  ACTION_REGIONS_MM, CENTER_Y, FLAME_H, REWARD_REGIONS_MM, TEXT_FRAME, cropCenter, cropWindow, effectIconScale, framePolys, fuelMarkLayout,
  CAPSULE, EFFECT_FRAME, LW, TAG, centerRowLayout, offsetPoly, projectType, regionPct, rewardOverride,
} from '../../scripts/lib/bga-cards/geometry.mjs';
import { outlineAlpha } from '../../scripts/lib/bga-cards/image-ops.mjs';
import { assignByDiff, meanAbsDiff } from '../../scripts/lib/bga-cards/mapping.mjs';
import { fitGainBias } from '../../scripts/lib/bga-cards/paste-faces.mjs';
import { buildRegions } from '../../scripts/lib/bga-cards/regions.mjs';
import { CARD_REGIONS, cardRegions } from '../../src/modules/js/cards/card-regions.js';

test('領域の % は mm をカードの寸法で割る（015 §2.1 の表と一致）', () => {
  assert.deepEqual(regionPct([10.0, 3.0, 43.0, 8.5], { w: 63, h: 88 }), { x: 15.87, y: 3.41, w: 52.38, h: 6.25 });
  assert.deepEqual(regionPct([34.4, 27.2, 73.2, 46.2], { w: 88, h: 63 }), { x: 39.09, y: 43.17, w: 44.09, h: 30.16 });
  assert.deepEqual(regionPct([8.0, 37.8, 55.0, 44.2], { w: 63, h: 88 }), { x: 12.7, y: 42.95, w: 74.6, h: 7.27 });
});

test('アートの窓: 幅に合わせ、上下を切る。中心は上から cy、画像の外に出るときは寄せる', () => {
  const aspect = 57.2 / 27.2;
  const w = cropWindow(1000, 1000, aspect, 0.4);
  assert.equal(w.width, 1000);
  assert.equal(w.height, Math.round(1000 / aspect));
  assert.ok(Math.abs(w.top - (400 - w.height / 2)) <= 1);
  assert.equal(cropWindow(1000, 1000, aspect, 0).top, 0); // 上に寄せる
  assert.ok(Math.abs(cropWindow(1000, 1000, aspect, 1).top - (1000 - w.height)) <= 1); // 下に寄せる
  // 元画像が窓より低い（横長すぎる）ときは高さに合わせ、左右を切る
  const flat = cropWindow(2000, 500, aspect, 0.4);
  assert.equal(flat.height, 500);
  assert.ok(Math.abs(flat.left - (2000 - flat.width) / 2) <= 1);
});

test('アートの切る位置の表: 既定 0.40、上書きがあればそれ', () => {
  const t = { default: 0.4, cards: { P003: 0.28 } };
  assert.equal(cropCenter(t, 'P003'), 0.28);
  assert.equal(cropCenter(t, 'P004'), 0.4);
  assert.equal(cropCenter({}, 'P004'), 0.4);
});

test('プロジェクトカードの種別は番号で決まる', () => {
  assert.equal(projectType(1), 'CREW');
  assert.equal(projectType(33), 'CREW');
  assert.equal(projectType(34), 'DEVICE');
  assert.equal(projectType(66), 'DEVICE');
  assert.equal(projectType(67), 'SOFTWARE');
  assert.equal(projectType(99), 'SOFTWARE');
  assert.throws(() => projectType(100));
});

test('燃料の炎は約 10 mm で、中央の段（積んだときに見える範囲 = 上から 39.6 mm 以降）に入る', () => {
  assert.equal(FLAME_H, 10);
  const lay = fuelMarkLayout(0.767);
  assert.ok(lay.fy >= 0.45 * 88, `炎の上端 ${lay.fy} mm は上から 39.6 mm 以降`);
  assert.equal(lay.fy + lay.fh / 2, CENTER_Y);
  assert.ok(Math.abs(lay.fw - 7.67) < 1e-9);
  assert.ok(lay.digitCenterY > lay.fy && lay.digitCenterY < lay.fy + lay.fh);
  const polys = framePolys();
  // カプセルは中央の段の中、効果文の枠はその下
  assert.ok(Math.min(...polys.capsule.map((p) => p[1])) >= 0.45 * 88);
  assert.ok(Math.max(...polys.capsule.map((p) => p[1])) <= TEXT_FRAME.y0);
  assert.equal(TEXT_FRAME.y0, 51);
});

test('中央の段: カプセル < 炎 < タグの順で重ならず、タグの右端は枠の右端、上端は見える範囲に入る（016 §1.2）', () => {
  const l = centerRowLayout();
  assert.ok(l.capsule.x1 < l.flame.x0 && l.flame.x1 < l.tag.x0, '左から カプセル・炎・タグ');
  assert.ok(l.gapCapsuleFlame > 2 && l.gapCapsuleFlame < 2.4, `カプセルと炎のすき間 ${l.gapCapsuleFlame}`);
  assert.ok(l.gapFlameTag > 2 && l.gapFlameTag < 2.5, `炎とタグのすき間 ${l.gapFlameTag}`);
  assert.equal(l.tag.x1, TEXT_FRAME.x1);
  assert.equal(l.tag.x1, 60.5);
  assert.ok(l.capsule.y0 >= l.visibleTop, `カプセルの上端 ${l.capsule.y0} は 39.6 mm 以降`);
  assert.ok(l.tag.y0 >= l.visibleTop && l.flame.y0 >= l.visibleTop);
  assert.ok(Math.max(l.capsule.y1, l.flame.y1, l.tag.y1) <= TEXT_FRAME.y0);
  for (const r of [l.capsule, l.flame, l.tag]) assert.equal((r.y0 + r.y1) / 2, CENTER_Y, '中央の段の中心に揃う');
  assert.equal(l.capsule.y1 - l.capsule.y0, 9);
  assert.ok(Math.abs(l.tag.x1 - l.tag.x0 - 11.9) < 1e-9 && Math.abs(l.tag.y1 - l.tag.y0 - 5.2) < 1e-9);
  assert.equal(CAPSULE.iconScale, 2.0);
  assert.equal(TAG.glyphScale, 1.8);
});

test('枠: カプセルは一重の六角形、効果アイコンの枠は左右とも 1.8 切る（016 §1.1）', () => {
  const p = framePolys();
  assert.equal(p.capsule.length, 6);
  assert.equal(p.capsuleInner, undefined);
  const c = LW / 2;
  assert.ok(Math.min(...p.capsule.map((q) => q[0])) >= CAPSULE.xLeft && Math.max(...p.capsule.map((q) => q[0])) <= CAPSULE.xRight);
  assert.equal(p.effect.length, 8);
  const xs = p.effect.map((q) => q[0]);
  assert.ok(Math.abs(Math.min(...xs) - (EFFECT_FRAME.x0 + c)) < 1e-9 && Math.abs(Math.max(...xs) - (EFFECT_FRAME.x1 - c)) < 1e-9);
  const left = p.effect.filter((q) => q[0] < 10).map((q) => q[0]);
  assert.ok(Math.abs(Math.max(...left) - Math.min(...left) - EFFECT_FRAME.chamfer) < 1e-9);
});

test('効果アイコンの拡大率: 最大 1.5 倍で、枠の高さが先に詰まる', () => {
  assert.equal(effectIconScale(5, 2), 1.5);
  const s = effectIconScale(20, 9);
  assert.ok(s < 1.5 && Math.abs(s - (11.5 - 1.8) / 9) < 1e-9);
});

test('多角形のずらし: 正方形を内側に d ずらすと各辺が d 縮む', () => {
  const sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const inner = offsetPoly(sq, 1);
  assert.deepEqual(inner.map((p) => p.map((v) => Math.round(v * 1000) / 1000)), [[1, 1], [9, 1], [9, 9], [1, 9]]);
  const outer = offsetPoly(sq, -1);
  assert.deepEqual(outer.map((p) => p.map((v) => Math.round(v * 1000) / 1000)), [[-1, -1], [11, -1], [11, 11], [-1, 11]]);
});

test('褒賞: 共通の領域に収まる文字は個別の領域を持たず、はみ出すときだけ広げる', () => {
  const r = REWARD_REGIONS_MM.name;
  assert.equal(rewardOverride(r, [10, 38, 50, 44]), null);
  assert.equal(rewardOverride(r, null), null);
  const o = rewardOverride(r, [6, 38, 50, 45]);
  assert.deepEqual(o, [5.7, 37.7, 55, 45.3]);
});

test('対応表の照合: 最小の差を選び、曖昧・重複・不足をエラーにする', () => {
  const ok = assignByDiff(['a', 'b'], ['x', 'y'], [[1, 9], [8, 2]], 1.5);
  assert.deepEqual([...ok.map], [['a', 'x'], ['b', 'y']]);
  assert.deepEqual(ok.errors, []);
  const amb = assignByDiff(['a', 'b'], ['x', 'y'], [[1, 1.2], [8, 2]], 1.5);
  assert.ok(amb.errors.some((e) => e.startsWith('曖昧') && e.includes('a')));
  const dup = assignByDiff(['a', 'b'], ['x', 'y'], [[1, 9], [1, 9]], 1.5);
  assert.ok(dup.errors.some((e) => e.startsWith('重複') && e.includes('x')));
  assert.ok(dup.errors.some((e) => e.startsWith('不足') && e.includes('y')));
  // 見直し（似た 2 枚の見分け）で余裕が出れば、曖昧ではない
  const refined = assignByDiff(['a', 'b'], ['x', 'y'], [[1, 1.2], [8, 2]], 1.5, () => 3);
  assert.deepEqual(refined.errors, []);
});

test('見た目の差: 色のゲインと下駄の違いは無視し、形の違いは測る', () => {
  const a = Buffer.from([10, 20, 30, 200, 100, 50, 0, 80, 160, 40, 90, 140]);
  const brighter = Buffer.from(a.map((v) => Math.min(255, v * 0.5 + 20)));
  assert.ok(meanAbsDiff(a, brighter) < 1e-6);
  const different = Buffer.from([200, 20, 30, 10, 100, 50, 90, 80, 160, 40, 190, 10]);
  assert.ok(meanAbsDiff(a, different) > 5);
  // マスクが 0 の画素は無視する
  assert.ok(meanAbsDiff(a, different, new Uint8Array([1, 0, 0, 0])) < 1e-6);
});

test('CSV: 引用符・引用符内の改行と , を扱う', () => {
  const rows = parseCsv('a,b,c\n1,"x,y",3\n4,"line1\nline2",""\n');
  assert.deepEqual(rows, [{ a: '1', b: 'x,y', c: '3' }, { a: '4', b: 'line1\nline2', c: '' }]);
});

test('card-regions.js は道具の定数から作った領域と一致し、キーから引ける', () => {
  assert.deepEqual(CARD_REGIONS.project, buildRegions({ reward: {} }).project);
  assert.deepEqual(CARD_REGIONS.action, buildRegions({ reward: {} }).action);
  assert.equal(Object.keys(ACTION_REGIONS_MM).join(), 'name,main,bonus');
  assert.deepEqual(cardRegions('P038'), CARD_REGIONS.project);
  assert.deepEqual(cardRegions('R001B'), CARD_REGIONS.satellite);
  assert.deepEqual(cardRegions('A003'), CARD_REGIONS.action);
  assert.equal(cardRegions('T005').compare.h > 0, true);
  assert.throws(() => cardRegions('M001'));
});

test('褒賞の型の色合わせ: チャンネルごとのゲインと下駄を最小二乗で求め、残差が小さい', () => {
  const w = 1630;
  const h = 2220;
  const base = { data: Buffer.alloc(w * h * 3), w, h, ch: 3 };
  const card = { data: Buffer.alloc(w * h * 3), w, h, ch: 3 };
  const gain = [0.93, 1.0, 1.1];
  const bias = [5, -1, -3];
  for (let i = 0; i < w * h; i++) {
    for (let c = 0; c < 3; c++) {
      const v = 10 + ((i * 7 + c * 13) % 40);
      base.data[i * 3 + c] = v;
      card.data[i * 3 + c] = Math.round(gain[c] * v + bias[c]);
    }
  }
  const fit = fitGainBias(card, base, [[6, 44.6, 57, 48.8]]);
  fit.gain.forEach((g, c) => assert.ok(Math.abs(g - gain[c]) < 0.03, `gain ${c}: ${g}`));
  assert.ok(fit.residual < 0.6);
});

test('燃料の数字の縁の透明度は幅×高さで、数字から離れた画素は 0（N-20）', async () => {
  const w = 40;
  const h = 60;
  const data = Buffer.alloc(w * h * 4);
  // 中央の 10 x 20 を数字に見立てる
  for (let y = 20; y < 40; y++) for (let x = 15; x < 25; x++) data[(y * w + x) * 4 + 3] = 255;
  const r = 3;
  const a = await outlineAlpha({ data, w, h }, r);
  assert.equal(a.length, w * h);
  // 太らせた半径にぼかしの広がり（σ 0.6 なので 3 画素まで）を足した外側
  const m = r + 3;
  const stray = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((x < 15 - m || x >= 25 + m || y < 20 - m || y >= 40 + m) && a[y * w + x] !== 0) stray.push([x, y]);
    }
  }
  assert.deepEqual(stray, []);
  assert.equal(a[30 * w + 20], 255);
});
