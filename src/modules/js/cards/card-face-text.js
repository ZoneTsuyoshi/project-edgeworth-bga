/**
 * カードの面に重ねる、翻訳できる文字の層（仕様書 015 §5）。プロジェクト（P）・衛星（R）・褒賞（T）・アクション（A）の名前・効果文・比較の説明を、
 * 文字なしの面（BGA 用に作り直した画像）の上に HTML の文字として置く。位置は card-regions.js の %、文は card-info.js のゲッター（翻訳済み）。
 * 大きさは `cqw`（層の幅 = カードの幅に比例）で最大を指定し、枠に収まる縮小率 `--pe-fit` を (カード・領域・文) ごとに 1 回だけ測って配る
 * （画面外の要素で二分探索。card-fit.js）。測るのは `document.fonts.ready` の後で、フォントが読み込まれたら測り直す。
 * 小さく表示すると文字の送り幅の丸めで行の折り返しが変わるので、基準の幅 1000 px のほか 300・150・100 px でも測り、層の幅（container query）で
 * 大 / 中 / 小の 3 つの縮小率（`--pe-fit-l`・`-m`・`-s`。大きい幅から順に、小さい幅の値より小さくならない累積の最小）を使い分ける。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { cardRegions } from './card-regions.js';
import { actionMain, cardInfo, effectTextHtml } from './card-text.js';
import { searchFit, shrinkRegion } from './card-fit.js';
import { el } from '../ui/dom.js';

/** 測る幅（px。大きい順）。累積の最小を取る: 大（260 px 以上）= 1000・300、中（125〜259 px）= + 150、小（125 px 未満）= + 100 */
const FIT_WIDTHS = [1000, 300, 150, 100];
/** カードの縦横比（高さ ÷ 幅。715 × 999） */
const ASPECT = 999 / 715;

/**
 * @typedef {object} FaceItem
 * @property {string} id 領域の名前（name / effect / compare / main / bonus）
 * @property {'name' | 'effect' | 'rname' | 'compare' | 'aname' | 'amain' | 'abonus'} kind 見た目の種類（CSS の `pe-ft-<kind>`）
 * @property {{ x: number, y: number, w: number, h: number }} region カードに対する % の枠
 * @property {'project' | 'satellite' | 'reward' | 'action'} group カードの種類（測る層のクラス `pe-face-<group>`）
 * @property {string} text 翻訳済みの文
 * @property {boolean} rich `[Maya]` などの記号をアイコンにするか（効果文）
 */

/**
 * @param {string} key P001・R001B・T001・A001 など
 * @returns {'project' | 'satellite' | 'reward' | 'action' | null} 文字の層を重ねる種類（重ねないカードは null）
 */
export function faceGroup(key) {
  if (/^P\d{3}$/.test(key)) {
    return 'project';
  }
  if (/^R\d{3}/.test(key)) {
    return 'satellite';
  }
  if (/^T\d{3}$/.test(key)) {
    return 'reward';
  }
  return /^A\d{3}$/.test(key) ? 'action' : null;
}

/**
 * 面に重ねる効果文。短縮の文（`faceText`）があればそれ、無ければ全文（016 §3.4）。
 * @param {{ faceText?: string, text?: string }} info
 * @returns {string | undefined}
 */
export function faceTextOf(info) {
  return info.faceText ?? info.text;
}

/**
 * カードの面に重ねる文の一覧（翻訳済み）。
 * @param {string} key
 * @returns {FaceItem[]}
 */
export function faceItems(key) {
  const group = faceGroup(key);
  const info = /** @type {Record<string, any> | null} */ (cardInfo(key));
  if (group === null || info === null) {
    return [];
  }
  const regions = /** @type {Record<string, { x: number, y: number, w: number, h: number }>} */ (cardRegions(key));
  /** @type {FaceItem[]} */
  const items = [];
  /** @param {string} id @param {FaceItem['kind']} kind @param {unknown} text @param {boolean} rich */
  const add = (id, kind, text, rich) => {
    if (typeof text === 'string' && text !== '' && regions[id] !== undefined) {
      items.push({ id, kind, group, region: regions[id], text, rich });
    }
  };
  if (group === 'project') {
    add('name', 'name', info.name, false);
    add('effect', 'effect', faceTextOf(info), true);
  } else if (group === 'satellite') {
    add('effect', 'effect', faceTextOf(info), true);
  } else if (group === 'reward') {
    add('name', 'rname', info.name, false);
    add('compare', 'compare', info.compare, true);
  } else {
    add('name', 'aname', info.name, false);
    add('main', 'amain', actionMain(key, info), true);
    add('bonus', 'abonus', info.bonus, true);
  }
  return items;
}

/**
 * 文字 1 つの要素。
 * @param {FaceItem} item
 * @param {(file: string) => string} imgUrl
 * @param {number} [slack] 測るときだけ枠を縮める割合
 * @returns {HTMLElement}
 */
function buildItem(item, imgUrl, slack = 1) {
  const r = shrinkRegion(item.region, slack);
  const node = el('div', {
    class: `pe-ft pe-ft-${item.kind}`,
    style: { left: `${item.region.x}%`, top: `${item.region.y}%`, width: `${r.w}%`, height: `${r.h}%` },
  });
  if (item.rich) {
    node.innerHTML = effectTextHtml(item.text, imgUrl);
  } else {
    node.textContent = item.text;
  }
  return node;
}

// ---- 縮小率の測定（(カード, 領域, 文) ごとに 1 回） ----

/** @typedef {{ l: number, m: number, s: number }} Fits 大・中・小の縮小率 */

/** @type {Map<string, Fits>} 測った縮小率 */
const fitCache = new Map();
/** @type {Map<string, { item: FaceItem, landscape: boolean, imgUrl: (file: string) => string, nodes: HTMLElement[] }>} 測る順番待ち */
const waiting = new Map();
/** @type {WeakMap<HTMLElement, { fitKey: string, item: FaceItem, landscape: boolean, imgUrl: (file: string) => string }>} */
const nodeInfo = new WeakMap();
let flushQueued = false;
let fontWatch = false;
/** @type {HTMLElement | null} */
let measureHost = null;

/** 縮小率を測って配り終えた（または測り直した）ことを知らせる `document` のイベント。ツールチップが形を決め直す（017 エッジケース） */
export const FACE_FIT_EVENT = 'pe-face-fit';

/** @returns {HTMLElement} 画面外の測定用の箱 */
function host() {
  if (measureHost === null || !measureHost.isConnected) {
    measureHost = el('div', { class: 'pe-ft-measure', 'aria-hidden': 'true' });
    document.body.append(measureHost);
  }
  return measureHost;
}

/**
 * 画面外の層（幅 width px）に文を置き、枠に収まる最大の縮小率を求める。
 * @param {FaceItem} item
 * @param {boolean} landscape
 * @param {(file: string) => string} imgUrl
 * @param {number} width
 * @param {boolean} [oneLine] 折り返さず 1 行で測る（名前の縮小率の下限の検査用。016 §2.1）
 * @returns {number}
 */
function measureAt(item, landscape, imgUrl, width, oneLine = false) {
  const box = el('div', {
    // 本物の層と同じ種類のクラスを付ける（文字の大きさが種類で決まるため。016 §3.1: 衛星を実際より大きい字で測っていた誤りの修正）
    class: `pe-face-text pe-face-${item.group}`,
    style: { position: 'relative', inset: 'auto', width: `${width}px`, height: `${landscape ? width / ASPECT : width * ASPECT}px` },
  });
  const node = buildItem(item, imgUrl, 0.97);
  if (oneLine) {
    node.style.whiteSpace = 'nowrap';
  }
  box.append(node);
  host().append(box);
  try {
    return searchFit((ratio) => {
      node.style.setProperty('--pe-fit', String(ratio));
      return node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight;
    });
  } finally {
    box.remove();
  }
}

/**
 * 幅ごとに測って、大・中・小の縮小率にする（小さい幅の値が大きい幅の値より大きくならない累積の最小）。
 * @param {FaceItem} item
 * @param {boolean} landscape
 * @param {(file: string) => string} imgUrl
 * @param {boolean} [oneLine]
 * @returns {Fits}
 */
export function measure(item, landscape, imgUrl, oneLine = false) {
  let acc = 1;
  /** @type {Record<number, number>} */
  const at = {};
  for (const width of FIT_WIDTHS) {
    acc = Math.min(acc, measureAt(item, landscape, imgUrl, width, oneLine));
    at[width] = acc;
  }
  return { l: at[300], m: at[150], s: at[100] };
}

/**
 * @param {HTMLElement} node
 * @param {Fits} fits
 */
function setFit(node, fits) {
  node.style.setProperty('--pe-fit-l', String(fits.l));
  node.style.setProperty('--pe-fit-m', String(fits.m));
  node.style.setProperty('--pe-fit-s', String(fits.s));
  node.classList.remove('pe-ft-pending');
}

/** 順番待ちを全部測って、その文字の要素に配る */
function flush() {
  flushQueued = false;
  for (const [fitKey, w] of waiting) {
    /** @type {Fits} */
    let ratio = { l: 1, m: 1, s: 1 };
    try {
      ratio = measure(w.item, w.landscape, w.imgUrl);
    } catch {
      // 測れなくても文字は出す（縮めない）
    }
    fitCache.set(fitKey, ratio);
    for (const node of w.nodes) {
      setFit(node, ratio);
    }
  }
  waiting.clear();
  document.dispatchEvent(new CustomEvent(FACE_FIT_EVENT));
}

/** フォントの読み込みが終わった後に呼ぶ。測った値を捨てて、画面にある文字を測り直す */
function remeasureAll() {
  fitCache.clear();
  /** @type {Map<string, HTMLElement[]>} */
  const byKey = new Map();
  for (const node of document.querySelectorAll('.pe-ft')) {
    const info = nodeInfo.get(/** @type {HTMLElement} */ (node));
    if (info !== undefined) {
      byKey.set(info.fitKey, [...(byKey.get(info.fitKey) ?? []), /** @type {HTMLElement} */ (node)]);
    }
  }
  for (const [fitKey, nodes] of byKey) {
    const info = /** @type {NonNullable<ReturnType<typeof nodeInfo.get>>} */ (nodeInfo.get(nodes[0]));
    /** @type {Fits} */
    let ratio = { l: 1, m: 1, s: 1 };
    try {
      ratio = measure(info.item, info.landscape, info.imgUrl);
    } catch {
      // 測れなくても文字は出す
    }
    fitCache.set(fitKey, ratio);
    for (const node of nodes) {
      setFit(node, ratio);
    }
  }
  document.dispatchEvent(new CustomEvent(FACE_FIT_EVENT));
}

/** @param {string} family @returns {string} 引用符を外して小文字にした family */
const normFamily = (family) => family.trim().replace(/^["']|["']$/g, '').toLowerCase();
/** @type {number | null} */
let remeasureTimer = null;

/**
 * フォントの読み込みが終わったとき。文字の層が使っているフォントのときだけ、まとめて 1 回測り直す
 * （ログやチャットなどほかの文字のフォントでは測り直さない）。文字の層がまだ無いときは何もしない（次の createFaceText で測る）。
 * @param {FontFaceSetLoadEvent} event
 */
function onFontsLoaded(event) {
  const node = document.querySelector('.pe-ft');
  if (node === null) {
    return;
  }
  const used = new Set(getComputedStyle(node).fontFamily.split(',').map(normFamily));
  if (!Array.from(event.fontfaces ?? []).some((face) => used.has(normFamily(face.family)))) {
    return;
  }
  if (remeasureTimer !== null) {
    clearTimeout(remeasureTimer);
  }
  remeasureTimer = window.setTimeout(() => {
    remeasureTimer = null;
    remeasureAll();
  }, 100);
}

function scheduleFlush() {
  if (!fontWatch && typeof document !== 'undefined' && document.fonts !== undefined) {
    fontWatch = true;
    document.fonts.addEventListener('loadingdone', (e) => onFontsLoaded(/** @type {FontFaceSetLoadEvent} */ (e)));
  }
  if (flushQueued) {
    return;
  }
  flushQueued = true;
  Promise.resolve(document.fonts?.ready).then(flush, flush);
}

/**
 * カードの面に重ねる文字の層。重ねないカード（ミッション・裏面）は null。
 * @param {import('./CardView.js').Env} env
 * @param {string} key P001・R001B・T001 など
 * @returns {HTMLElement | null}
 */
export function createFaceText(env, key) {
  const items = faceItems(key);
  if (items.length === 0) {
    return null;
  }
  const landscape = /^R\d/.test(key);
  const layer = el('div', { class: `pe-face-text pe-face-${faceGroup(key)}` });
  for (const item of items) {
    const node = buildItem(item, env.imgUrl);
    const fitKey = `${key}\u0000${item.id}\u0000${item.text}`;
    nodeInfo.set(node, { fitKey, item, landscape, imgUrl: env.imgUrl });
    const cached = fitCache.get(fitKey);
    if (cached !== undefined) {
      setFit(node, cached);
    } else {
      node.classList.add('pe-ft-pending');
      const entry = waiting.get(fitKey) ?? { item, landscape, imgUrl: env.imgUrl, nodes: [] };
      entry.nodes.push(node);
      waiting.set(fitKey, entry);
      scheduleFlush();
    }
    layer.append(node);
  }
  return layer;
}
