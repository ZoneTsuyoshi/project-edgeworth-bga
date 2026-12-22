// カード面の配置の定数と純粋な計算（仕様書 015 §2・§3）。単位は mm（仕上がり 63 × 88 mm、左上が原点）。
// ここを変えたら npm run build:bga-cards で card-regions.js を作り直す（--check が一致を検査する）。

export const CARD_MM = { w: 63, h: 88 };
export const SAT_MM = { w: 88, h: 63 };
/** プロジェクト・褒賞の面の出力（px）と、合成の 2 倍の大きさのキャンバス */
export const FACE_PX = { w: 1000, h: 1397 };
export const SAT_PX = { w: 1397, h: 1000 };
export const CANVAS_W = 2000;
/** 合成のキャンバスで 1 mm あたりの画素 */
export const K = CANVAS_W / CARD_MM.w;
export const CANVAS_H = Math.round(CARD_MM.h * K);
export const CORNER_MM = 3.3;
export const LW = 0.38; // 枠の線の太さ

export const TYPE_COLOR = { CREW: [102, 201, 210], DEVICE: [242, 240, 156], SOFTWARE: [154, 212, 184] };
/** 地の色（上の方）と、下の方の地の色（DEVICE・SOFTWARE の元の描画は少し違う） */
export const TYPE_BG = { CREW: [40, 33, 31], DEVICE: [44, 37, 34], SOFTWARE: [44, 37, 34] };
export const TYPE_LOW_BG = { CREW: [40, 33, 31], DEVICE: [44, 41, 42], SOFTWARE: [44, 41, 42] };

/** カード番号 → 種別（P001〜P033 CREW、P034〜P066 DEVICE、P067〜P099 SOFTWARE） */
export function projectType(n) {
  if (n >= 1 && n <= 33) return 'CREW';
  if (n >= 34 && n <= 66) return 'DEVICE';
  if (n >= 67 && n <= 99) return 'SOFTWARE';
  throw new Error(`プロジェクトカードの番号が範囲外です: ${n}`);
}

// ---- プロジェクトカードの配置（案 A。決定 1・2。中央の段は炎を約 10 mm にするため広げた） ----

/** 中央の段（カプセル・炎・タグ）の中心の y。炎は 10 mm で y 40〜50。積んだときに見える範囲（上から 45 % = 39.6 mm 以降）に入る */
export const CENTER_Y = 45.0;
export const FLAME_H = 10.0;
export const FLAME_CX = 42.45;
export const ART_FRAME = { x0: 2.5, y0: 11, x1: 60.5, y1: 39, stepY: 13.6, stepX0: 44.6, stepX1: 47.9, chamfer: 1.8 };
export const ART_IMAGE = { x0: 2.9, y0: 11.4, x1: 60.1, y1: 38.6 };
/** 効果文の枠。中央の段を広げたぶん上辺を 2 mm 下げた（49 → 51） */
export const TEXT_FRAME = { x0: 2.5, y0: 51, x1: 60.5, y1: 72.5, chamfer: 1.8 };
export const EFFECT_FRAME = { x0: 2.5, y0: 74, x1: 49, y1: 85.5, chamfer: 1.8 };
export const NAME_BAND = [[2.5, 2.5], [44.17, 2.5], [47.5, 9.0], [2.5, 9.0]];
/** 3 アイコンのカプセル（016 §1.1。一重の線）。x・上下は線の外側の縁（mm）。高さ 9（y 40.5〜49.5）、角の切り 2.4、上辺・下辺の線の始まり 5.2 */
export const CAPSULE = { xLeft: 2.5, xRight: 36.4, top: CENTER_Y - 4.5, bottom: CENTER_Y + 4.5, cut: 2.4, step: 5.2, iconScale: 2.0, iconCx: 19.7 };
/**
 * カード番号のタグ（016 §1.1）。新しい形は x 48.6〜60.5・y 42.4〜47.6、四隅を 1.1 切る。
 * glyphBox は元のタグの四角の内側（字だけ。1200 dpi の描画から切り出す）、glyphScale は字の倍率
 */
export const TAG = { x0: 48.6, x1: 60.5, y0: CENTER_Y - 2.6, y1: CENTER_Y + 2.6, cut: 1.1, glyphBox: [49.8, 40.4, 56.0, 42.7], glyphScale: 1.8, glyphDpi: 1200 };
/** 炎の幅の標準（縦横比 0.77 × 高さ 10）。centerRowLayout の既定 */
export const FLAME_ASPECT = 0.77;

/**
 * .ai（= 印刷）の部品の場所と、面の上の置き場所（mm。src = 原本の中心、dst = 面の中心、scale = 拡大率）。
 * 生成（project.mjs）と照合（check-parts.mjs）が同じ値を使う
 */
export const PART_PLACEMENT = {
  cost: { src: [55.0, 7.65], r: 4.25, dst: [54.5, 6.8], scale: 11.0 / 8.13 },
  fame: { src: [55.0, 79.3], r: 4.35, dst: [55.0, 79.8], scale: 1.23 },
  // 3 アイコンのカプセル。crop が切り出す範囲、icons は各アイコンの中心の x、timing は差し替えるときの範囲
  capsule: {
    crop: [32.25, 42.05, 47.0, 45.65], src: [39.625, 43.85], dst: [CAPSULE.iconCx, CENTER_Y], scale: CAPSULE.iconScale,
    icons: { timing: 34.1, kind: 39.45, active: 44.85 }, iconHalf: 1.75, timing: [32.25, 42.05, 36.4, 45.65],
  },
  // 効果アイコン: window は原本で図を探す窓、dst は図の外接矩形の中心を置く位置（拡大率は effectIconScale）
  // printWindow は印刷用の画像から図を切り出すときの窓（枠の角の切り落としの線が入らない大きさ）
  effect: { window: [16.0, 75.0, 48.4, 85.0], printWindow: [16.0, 75.0, 47.0, 84.6], dst: [(EFFECT_FRAME.x0 + EFFECT_FRAME.x1) / 2, (EFFECT_FRAME.y0 + EFFECT_FRAME.y1) / 2] },
};

/** 文字を重ねる領域（mm: x0, y0, x1, y1）。名前は名前の帯の中、効果文は効果文の枠の中 */
export const PROJECT_REGIONS_MM = { name: [10.0, 3.0, 43.0, 8.5], effect: [4.4, 52.6, 58.6, 70.9] };
export const SAT_REGIONS_MM = { effect: [34.4, 27.2, 73.2, 46.2] };
/** アクションカード（A001〜A005）の領域。5 枚の文字の範囲（全体と文字なしの差）を測って決めた。名前はローマ数字の右・アイコンの左の帯、メインは中央の大きな枠、ボーナスは BONUS の下 */
export const ACTION_REGIONS_MM = { name: [13.0, 3.5, 50.0, 8.8], main: [8.0, 20.5, 56.6, 48.8], bonus: [3.5, 67.5, 61.0, 80.5] };
/** 文字を抜く範囲（仕上がりの mm。ローマ数字・BONUS・右上のアイコンは含めない） */
export const ACTION_ERASE_MM = [[11.5, 2.5, 49.0, 9.5], [6.5, 21.0, 57.5, 49.0], [2.5, 66.5, 62.0, 82.0]];
/** 褒賞の文字を抜く範囲（仕上がりの mm。名前と比較の説明を覆う。ローマ数字や 1st〜4th は含めない） */
export const REWARD_ERASE_MM = [[10.0, 37.3, 53.0, 44.3], [6.0, 49.3, 57.0, 60.5]];
/** 褒賞の型（reward_base.ai）の色味を合わせる参照の範囲（仕上がりの mm。文字もアイコンも無い星空。名前の帯の下・比較の説明の帯の下） */
export const REWARD_REF_MM = [[6.0, 44.6, 57.0, 48.8], [6.0, 60.8, 57.0, 63.5]];
/** 褒賞の共通の領域。名前は T001 で測定した値。比較の説明は 24 面の文字の範囲（1 行と 2 行）を測って、2 行が収まる高さにした（015 §2.3） */
export const REWARD_REGIONS_MM = { name: [8.0, 37.8, 55.0, 44.2], compare: [8.0, 49.5, 55.0, 59.8] };

/** mm の矩形 → カードの寸法に対する % { x, y, w, h }（小数 2 桁） */
export function regionPct(rect, size) {
  const r2 = (v) => Math.round(v * 100) / 100;
  return { x: r2((rect[0] / size.w) * 100), y: r2((rect[1] / size.h) * 100), w: r2(((rect[2] - rect[0]) / size.w) * 100), h: r2(((rect[3] - rect[1]) / size.h) * 100) };
}

/**
 * 多角形（時計回り。画面の座標 = y が下向き）を内側へ d mm ずらす（角はマイター）。d < 0 で外側。
 * @param {[number, number][]} pts
 */
export function offsetPoly(pts, d) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    let e1 = [p1[0] - p0[0], p1[1] - p0[1]];
    let e2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const l1 = Math.hypot(...e1);
    const l2 = Math.hypot(...e2);
    e1 = [e1[0] / l1, e1[1] / l1];
    e2 = [e2[0] / l2, e2[1] / l2];
    const n1 = [-e1[1], e1[0]];
    const n2 = [-e2[1], e2[0]];
    const dot = n1[0] * n2[0] + n1[1] * n2[1];
    const m = [(n1[0] + n2[0]) / (1 + dot), (n1[1] + n2[1]) / (1 + dot)];
    out.push([p1[0] + m[0] * d, p1[1] + m[1] * d]);
  }
  return out;
}

/** 各枠の線の中心を通る多角形（太さ LW の線を引く） */
export function framePolys() {
  const c = LW / 2;
  const a = ART_FRAME;
  const art = [
    [a.x0 + c, a.y0 + c], [a.stepX0, a.y0 + c], [a.stepX1, a.stepY], [a.x1 - c, a.stepY],
    [a.x1 - c, a.y1 - c - a.chamfer], [a.x1 - c - a.chamfer, a.y1 - c], [a.x0 + c + a.chamfer, a.y1 - c], [a.x0 + c, a.y1 - c - a.chamfer],
  ];
  const t = TEXT_FRAME;
  const text = [
    [t.x0 + c + t.chamfer, t.y0 + c], [t.x1 - c - t.chamfer, t.y0 + c], [t.x1 - c, t.y0 + c + t.chamfer], [t.x1 - c, t.y1 - c - t.chamfer],
    [t.x1 - c - t.chamfer, t.y1 - c], [t.x0 + c + t.chamfer, t.y1 - c], [t.x0 + c, t.y1 - c - t.chamfer], [t.x0 + c, t.y0 + c + t.chamfer],
  ];
  const e = EFFECT_FRAME;
  const effect = [
    [e.x0 + c + e.chamfer, e.y0 + c], [e.x1 - c - e.chamfer, e.y0 + c], [e.x1 - c, e.y0 + c + e.chamfer], [e.x1 - c, e.y1 - c - e.chamfer],
    [e.x1 - c - e.chamfer, e.y1 - c], [e.x0 + c + e.chamfer, e.y1 - c], [e.x0 + c, e.y1 - c - e.chamfer], [e.x0 + c, e.y0 + c + e.chamfer],
  ];
  const k = CAPSULE;
  const capsule = [
    [k.xLeft + c, CENTER_Y], [k.step + c, k.top + c], [k.xRight - c - k.cut, k.top + c], [k.xRight - c, CENTER_Y], [k.xRight - c - k.cut, k.bottom - c], [k.step + c, k.bottom - c],
  ];
  return { art, text, effect, capsule };
}

/** アートの窓（元画像の切り出し範囲）。元画像を幅に合わせ、上下を切る。中心は元画像の上から cy（0〜1）。窓は画像の中に寄せる */
export function cropWindow(srcW, srcH, aspect, cy) {
  let ch = srcW / aspect;
  if (ch > srcH) ch = srcH;
  const cw = ch * aspect;
  const top = Math.min(Math.max(cy * srcH - ch / 2, 0), srcH - ch);
  const left = (srcW - cw) / 2;
  return { left: Math.round(left), top: Math.round(top), width: Math.round(cw), height: Math.round(ch) };
}

/** 切る位置（card-art-crop.json）の引き */
export function cropCenter(table, key) {
  return table.cards?.[key] ?? table.default ?? 0.4;
}

/** 効果アイコンの拡大率（枠に収まる範囲で最大 1.5 倍。枠の高さが先に詰まる） */
export function effectIconScale(bboxW, bboxH) {
  const availW = EFFECT_FRAME.x1 - EFFECT_FRAME.x0 - 2 * 1.6;
  const availH = EFFECT_FRAME.y1 - EFFECT_FRAME.y0 - 2 * 0.9;
  return Math.min(1.5, availW / bboxW, availH / bboxH);
}

/** 炎の寸法（高さ FLAME_H。幅は縦横比から）と数字の大きさ・位置 */
export function fuelMarkLayout(flameAspect) {
  const fh = FLAME_H;
  const fw = flameAspect * fh;
  const fx = FLAME_CX - fw / 2;
  const fy = CENTER_Y - fh / 2;
  const dh = fh * 0.52;
  const digitCenterY = fy + fh * 0.54;
  return { fw, fh, fx, fy, dh, digitCenterY };
}

/**
 * 中央の段（カプセル・炎・タグ）の左右・上下の関係（016 §1.1・§1.2。すべて mm）。純粋な関数で、tests/js で検証する。
 * 左から カプセル → すき間 → 炎 → すき間 → タグ。タグの右端は枠（効果文の枠）の右端と同じ
 */
export function centerRowLayout(flameAspect = FLAME_ASPECT) {
  const fw = flameAspect * FLAME_H;
  const capsule = { x0: CAPSULE.xLeft, x1: CAPSULE.xRight, y0: CAPSULE.top, y1: CAPSULE.bottom };
  const flame = { x0: FLAME_CX - fw / 2, x1: FLAME_CX + fw / 2, y0: CENTER_Y - FLAME_H / 2, y1: CENTER_Y + FLAME_H / 2 };
  const tag = { x0: TAG.x0, x1: TAG.x1, y0: TAG.y0, y1: TAG.y1 };
  return {
    capsule, flame, tag,
    gapCapsuleFlame: flame.x0 - capsule.x1,
    gapFlameTag: tag.x0 - flame.x1,
    /** 積んだときに見える範囲の上端（上から 45 %） */
    visibleTop: 0.45 * CARD_MM.h,
  };
}

/** 褒賞の領域に、測ったインクの範囲（mm）が収まらないとき、領域を広げる。収まるなら null */
export function rewardOverride(region, ink, pad = 0.3) {
  if (!ink) return null;
  const fits = ink[0] >= region[0] && ink[1] >= region[1] && ink[2] <= region[2] && ink[3] <= region[3];
  if (fits) return null;
  return [
    Math.min(region[0], ink[0] - pad), Math.min(region[1], ink[1] - pad),
    Math.max(region[2], ink[2] + pad), Math.max(region[3], ink[3] + pad),
  ].map((v) => Math.round(v * 100) / 100);
}
