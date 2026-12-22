// プロジェクトカードの面（仕様書 015 §2.1、案 A）。全体の描画（F）と文字なしの描画（N）から、
// 切り出し・拡大・移動と、枠の描き直しだけで 1000 × 1397 の面を作る。
import sharp from 'sharp';
import {
  CANVAS_H, CANVAS_W, CORNER_MM, FACE_PX, K, LW, TYPE_BG, TYPE_COLOR, TYPE_LOW_BG,
  ART_IMAGE, CAPSULE, CENTER_Y, FLAME_CX, NAME_BAND, PART_PLACEMENT, TAG, cropWindow, effectIconScale, framePolys, fuelMarkLayout, offsetPoly,
} from './geometry.mjs';
import {
  circleCrop, contentBbox, digitGlyph, dilateAlpha, keyBg, resizeRaw, roundCorners, solidWithAlpha, tagGlyph, trimToAlpha,
} from './image-ops.mjs';
import { Stack, applyAlphaWindow, polygonAlpha, pts } from './compose.mjs';

const GLYPH_OUTLINE = [60, 12, 12]; // 数字の縁（太らせた濃い赤茶。新しい色は足さない: 炎の濃い部分と同系）
const NOMINAL_BG = [40, 33, 31];
/** 印刷用の画像（色を描画に合わせた後）の地の色。上も下もほぼ同じ */
export const PRINT_BG = [40, 33, 31];

/** 炎の素材: P038 の効果アイコンの列の最初の炎（仕上がりの x 25.4〜29.8 mm、y 77.3〜82.7 mm）を高解像度の描画から切り出す */
export function extractFlame(page, lowBg) {
  return trimToAlpha(keyBg(page.crop(25.4, 77.3, 29.8, 82.7), lowBg), 20);
}

/** 数字の字形の素材: 1・2・3 は名声の五角形、4 はコストの輪（名声 4 のカードが無いため）から切り出す */
export const DIGIT_SOURCES = {
  1: { key: 'P003', box: [52.6, 76.3, 57.4, 82.2] },
  2: { key: 'P034', box: [52.6, 76.3, 57.4, 82.2] },
  3: { key: 'P038', box: [52.6, 76.3, 57.4, 82.2] },
  4: { key: 'P010', box: [52.4, 5.2, 57.6, 10.2] },
};
export const FLAME_SOURCE_KEY = 'P038';

export function extractDigit(page, n) {
  return digitGlyph(page, DIGIT_SOURCES[n].box);
}

/** カード番号のタグの形（角を切った多角形。時計回り） */
function tagShape() {
  const { x0, x1, y0, y1, cut } = TAG;
  return [[x0 + cut, y0], [x1 - cut, y0], [x1, y0 + cut], [x1, y1 - cut], [x1 - cut, y1], [x0 + cut, y1], [x0, y1 - cut], [x0, y0 + cut]];
}

/**
 * @param {object} o
 * @param {'CREW'|'DEVICE'|'SOFTWARE'} o.type
 * @param {import('./image-ops.mjs').Page} o.F 全体の描画（600 dpi）
 * @param {import('./image-ops.mjs').Page} o.N 文字なしの描画（600 dpi）
 * @param {import('./image-ops.mjs').Page} o.F12 全体の描画（1200 dpi。カード番号のタグの字を取る）
 * @param {string} o.artPath アートの元画像
 * @param {number} o.cropCy アートの切る中心（元画像の上から 0〜1）
 * @param {number} o.fuel 燃料庫の数 1〜4
 * @param {{flame: import('./image-ops.mjs').Raw, flameDpi: number, digits: Record<number, import('./image-ops.mjs').Raw>, digitDpi: number}} o.assets
 * @param {Partial<Record<'cost'|'fame'|'effect'|'timing'|'number', {page: import('./image-ops.mjs').Page, bg?: number[]}>>} [o.parts]
 *   差し替える部品の取り元（page）とその地の色（bg）。無い部品は自分の .ai の描画から取る
 * @returns {Promise<{png: Buffer, info: object}>}
 */
export async function buildProject({ type, F, N, F12, artPath, cropCy, fuel, assets, parts = {} }) {
  const band = TYPE_COLOR[type];
  const bg = TYPE_BG[type];
  const lowBg = TYPE_LOW_BG[type];
  const rs = F.rs;
  const st = new Stack(CANVAS_W, CANVAS_H, bg);
  const polys = framePolys();
  const info = { notes: [] };

  // ---- アート（元画像を幅に合わせ、上下を切るだけ）
  const ax = ART_IMAGE.x1 - ART_IMAGE.x0;
  const ay = ART_IMAGE.y1 - ART_IMAGE.y0;
  const meta = await sharp(artPath).metadata();
  const win = cropWindow(meta.width, meta.height, ax / ay, cropCy);
  const artW = Math.round(ax * K);
  const artH = Math.round(ay * K);
  const artRaw = await sharp(artPath).removeAlpha().extract(win).resize(artW, artH, { fit: 'fill', kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer();
  const artLeft = Math.round(ART_IMAGE.x0 * K);
  const artTop = Math.round(ART_IMAGE.y0 * K);
  const clip = await polygonAlpha(CANVAS_W, CANVAS_H, offsetPoly(polys.art, LW / 2 + 0.42));
  st.addRaw(applyAlphaWindow({ data: artRaw, w: artW, h: artH, ch: 4 }, clip, CANVAS_W, artLeft, artTop), artLeft, artTop);
  info.artWindow = win;

  // ---- 枠・名前の帯・三角（元の様式で描き直し）
  const c = LW / 2;
  const col = `rgb(${band.join(',')})`;
  const stroke = (poly) => `<polygon points="${pts(poly)}" fill="none" stroke="${col}" stroke-width="${(LW * K).toFixed(2)}" stroke-linejoin="miter" stroke-miterlimit="10"/>`;
  const tri = [[2.5 + c + 0.5, 11 + c + 0.5], [2.5 + c + 0.5 + 2.0, 11 + c + 0.5], [2.5 + c + 0.5, 11 + c + 0.5 + 2.0]];
  const tagPoly = `<polygon points="${pts(tagShape())}" fill="${col}"/>`;
  st.addSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_W}" height="${CANVAS_H}">
${stroke(polys.art)}${stroke(polys.text)}${stroke(polys.effect)}${tagPoly}
<polygon points="${pts(tri)}" fill="${col}"/><polygon points="${pts(NAME_BAND)}" fill="${col}"/></svg>`);

  // ---- 種別のアイコン（名前の帯の左端）
  const ic = N.crop(15.3, 4.2, 19.9, 8.9);
  await st.place(ic, rs, 3.3 + (ic.w / rs) * 1.28 / 2, 5.75, 1.28);

  // ---- コストの輪
  const circle = async (place, from) => st.place(keyBg(circleCrop(from.page, ...place.src, place.r), from.bg), from.page.rs, ...place.dst, place.scale);
  await circle(PART_PLACEMENT.cost, parts.cost ?? { page: F, bg });

  // ---- 3 アイコンのカプセル（内側の 3 アイコンと区切り線は切り出して 2.0 倍）
  const caps = F.crop(...PART_PLACEMENT.capsule.crop);
  if (parts.timing) {
    // 発動タイミングのアイコン（左端の 1 つ）だけを、取り元の同じ場所に置き換える
    const [x0, y0, x1, y1] = PART_PLACEMENT.capsule.timing;
    const [cx0, cy0] = PART_PLACEMENT.capsule.crop;
    const src = parts.timing.page.crop(x0, y0, x1, y1);
    const ox = F.px(x0) - F.px(cx0);
    const oy = F.px(y0) - F.px(cy0);
    for (let y = 0; y < Math.min(src.h, caps.h - oy); y++) src.data.copy(caps.data, ((y + oy) * caps.w + ox) * 3, y * src.w * 3, (y + 1) * src.w * 3);
  }
  const nrow = Math.round(0.2 * rs);
  // 元の枠の線が切り出しの端（上の 0.2 mm・右の 0.4 mm）に入るので、帯の色の画素は地に戻す（右端は円の外側）
  const ncol = Math.round(0.4 * rs);
  for (let y = 0; y < caps.h; y++) {
    for (let x = 0; x < caps.w; x++) {
      if (y >= nrow && x < caps.w - ncol) continue;
      const i = (y * caps.w + x) * caps.ch;
      if (Math.abs(caps.data[i] - band[0]) + Math.abs(caps.data[i + 1] - band[1]) + Math.abs(caps.data[i + 2] - band[2]) < 60) {
        caps.data[i] = bg[0]; caps.data[i + 1] = bg[1]; caps.data[i + 2] = bg[2];
      }
    }
  }
  await st.place(caps, rs, CAPSULE.iconCx, CENTER_Y, CAPSULE.iconScale);
  // カプセルの線は切り出しの上に描く（切り出しは不透明で、斜めの辺にかかる）
  st.addSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_W}" height="${CANVAS_H}">${stroke(polys.capsule)}</svg>`);

  // ---- 燃料の表示: 炎（約 10 mm）の中に白いステンシルの数字
  if (!Number.isInteger(fuel) || fuel < 1 || fuel > 4) throw new Error(`燃料庫の数が 1〜4 ではありません: ${fuel}`);
  const fl = assets.flame;
  const lay = fuelMarkLayout(fl.w / fl.h);
  const flW = Math.round(lay.fw * K);
  const flH = Math.round(lay.fh * K);
  st.addRaw(await resizeRaw(fl, flW, flH), Math.round(lay.fx * K), Math.round(lay.fy * K));
  const g = assets.digits[fuel];
  const dh = Math.round(lay.dh * K);
  const dw = Math.round((g.w / g.h) * dh);
  const gi = await resizeRaw(g, dw, dh);
  const dx = Math.round((FLAME_CX - dw / K / 2) * K);
  const dy = Math.round((lay.digitCenterY - dh / K / 2) * K);
  const outlineR = Math.round(0.1 * K);
  const pad = outlineR + 3;
  const padded = Buffer.alloc((dw + 2 * pad) * (dh + 2 * pad) * 4);
  for (let y = 0; y < dh; y++) gi.data.copy(padded, ((y + pad) * (dw + 2 * pad) + pad) * 4, y * dw * 4, (y + 1) * dw * 4);
  const pw = dw + 2 * pad;
  const ph = dh + 2 * pad;
  const grown = dilateAlpha({ data: padded, w: pw, h: ph }, outlineR);
  const blurred = await sharp(Buffer.from(grown), { raw: { width: pw, height: ph, channels: 1 } }).blur(0.6).raw().toBuffer();
  st.addRaw(solidWithAlpha(blurred, pw, ph, GLYPH_OUTLINE), dx - pad, dy - pad);
  st.addRaw({ data: padded, w: pw, h: ph, ch: 4 }, dx - pad, dy - pad);
  info.flame = { x: +lay.fx.toFixed(2), y: +lay.fy.toFixed(2), w: +lay.fw.toFixed(2), h: +lay.fh.toFixed(2) };

  // ---- カード番号のタグ
  // 形は帯の色で描き直し（上の SVG）、字は 1200 dpi の描画から取って 1.8 倍でタグの中央に置く
  const tagPage = parts.number?.page ?? F12;
  const glyph = tagGlyph(tagPage, TAG.glyphBox, band);
  await st.place(glyph, tagPage.rs, (TAG.x0 + TAG.x1) / 2, CENTER_Y, TAG.glyphScale);
  info.tagGlyphMm = { w: +((glyph.w / tagPage.rs) * TAG.glyphScale).toFixed(2), h: +((glyph.h / tagPage.rs) * TAG.glyphScale).toFixed(2) };

  // ---- 効果アイコン（枠に収まる範囲で拡大）
  const fx = parts.effect ?? { page: F, bg: lowBg };
  const bb = contentBbox(fx.page, fx.window ?? PART_PLACEMENT.effect.window, band, NOMINAL_BG);
  if (bb) {
    const eic = keyBg(fx.page.crop(bb[0] - 0.05, bb[1] - 0.05, bb[2] + 0.05, bb[3] + 0.05), fx.bg);
    const s = effectIconScale(bb[2] - bb[0], bb[3] - bb[1]);
    await st.place(eic, fx.page.rs, ...PART_PLACEMENT.effect.dst, s);
    info.effectIconScale = +s.toFixed(3);
    info.effectIconBox = bb.map((v) => +v.toFixed(2));
  } else {
    info.notes.push('効果アイコンが見つかりません');
  }

  // ---- 名声の五角形
  await circle(PART_PLACEMENT.fame, parts.fame ?? { page: F, bg: lowBg });

  const flat = await st.flatten();
  const small = await sharp(flat.data, { raw: { width: flat.w, height: flat.h, channels: 4 } })
    .resize(FACE_PX.w, FACE_PX.h, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
  const rounded = await roundCorners(small, FACE_PX.w, FACE_PX.h, Math.round((CORNER_MM * FACE_PX.w) / 63));
  const png = await sharp(rounded, { raw: { width: FACE_PX.w, height: FACE_PX.h, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
  return { png, info };
}
