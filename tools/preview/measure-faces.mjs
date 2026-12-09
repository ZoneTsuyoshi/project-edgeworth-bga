/**
 * カード面の文字の縮小率の測定（仕様書 016 §2.1・§3.1）。`npm run measure:faces`。
 * プレビュー（tools/preview）を Chrome で開き、全 168 面の名前・効果文を、アプリが使う測り方（card-face-text.js の `measure`。
 * 枠を 0.97 倍に縮め、カードの幅 1000 px と 300 px の小さい方）で測る。縮小率は最大の大きさに対する倍率（1 = そのまま収まる）。
 *   名前: 1 行（white-space: nowrap）で測る。基準 0.85 以上
 *   効果文（プロジェクト・衛星・アクションの本文とボーナス）: 折り返しを許して測る。基準 0.8 以上
 * 書体は Chrome（headless）の既定のもの。BGA 上の書体では ±0.05 程度ずれる（基準に近いものは BGA で測り直す）。
 * check:ui の 10 番「文字の縮小率の下限」は、同じ測定（`measureFaces`）を使う。
 * 使い方:
 *   npm run measure:faces                表（基準未満の一覧と、種類ごとの最小）
 *   npm run measure:faces -- --all       全項目の縮小率も出す
 *   npm run measure:faces -- --pseudo    疑似翻訳（?pseudo=1）で測る（参考）
 * 基準未満があれば終了コード 1。Chrome が無いときは案内を出して終了コード 0。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { fileURLToPath } from 'node:url';
import { findChrome, launchChrome, parseArgs, sleep, startServer } from './chrome-driver.mjs';

/** 基準（016 §5.1） */
export const LIMITS = { name: 0.85, effect: 0.8 };

/** ページの中で動かす測定。{ key, id, kind, group, fit, text }[] を返す */
const MEASURE = String.raw`(async () => {
    const { measure, faceItems } = await import('/src/modules/js/cards/card-face-text.js');
    const { SPRITES } = await import('/src/modules/js/cards/sprites.js');
    await document.fonts.ready;
    const rows = [];
    for (const key of Object.keys(SPRITES.cards).filter((k) => /^(P|R|T|A)\d/.test(k))) {
        for (const item of faceItems(key)) {
            const oneLine = item.kind === 'name' || item.kind === 'rname' || item.kind === 'aname';
            const fits = measure(item, /^R\d/.test(key), (f) => f, oneLine);
            rows.push({ key, id: item.id, kind: item.kind, group: item.group, fit: fits.l, text: item.text });
        }
    }
    return rows;
})()`;

/**
 * 開いたプレビューのページで全面を測る。
 * @param {import('./chrome-driver.mjs').Page} page
 * @returns {Promise<{ key: string, id: string, kind: string, group: string, fit: number, text: string }[]>}
 */
export async function measureFaces(page) {
    return page.eval(MEASURE);
}

/** 基準未満の行（名前 = 1 行で 0.85 未満、効果文 = 0.8 未満。褒賞の名前・比較の説明は対象外） */
/**
 * 基準の例外（カードのキー → 効果文の下限）。用語を引用符つきで残すと基準にわずかに届かない文だけ（016 §3.3 の注記）。
 * R005（STEALTH の MOON 面 4 色）: "On Deploy"/"On Launch" を残した文が 0.796。
 */
export const EXEMPT = { R005B: 0.79, R005G: 0.79, R005R: 0.79, R005Y: 0.79 };

export function belowLimit(/** @type {{ key?: string, kind: string, group: string, fit: number }[]} */ rows) {
    const effectLimit = (/** @type {{ key?: string }} */ r) => /** @type {Record<string, number>} */ (EXEMPT)[r.key ?? ''] ?? LIMITS.effect;
    return rows.filter((r) => (r.kind === 'name' && r.fit < LIMITS.name) || (['effect', 'amain', 'abonus'].includes(r.kind) && r.fit < effectLimit(r)));
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const chromePath = findChrome();
    if (chromePath === null) {
        console.log('Chrome が見つからないので、測定を飛ばします（環境変数 CHROME_PATH で実行ファイルを指定できます）。');
        return 0;
    }
    const { server, port } = /** @type {{ server: import('node:http').Server, port: number }} */ (await startServer());
    const browser = launchChrome(chromePath);
    try {
        const { page, close } = await browser.open();
        await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        await page.send('Page.navigate', { url: `http://127.0.0.1:${port}/tools/preview/index.html?demo=faces&count=1${args.pseudo === true ? '&pseudo=1' : ''}` });
        for (let i = 0; i < 400; i++) {
            await sleep(100);
            if (await page.eval(`document.body?.dataset.ready === 'true'`).catch(() => false)) {
                break;
            }
        }
        await sleep(450);
        const rows = await measureFaces(page);
        await close();
        const show = (/** @type {typeof rows[number]} */ r) => `${r.key.padEnd(6)} ${r.kind.padEnd(7)} ${r.fit.toFixed(2)}  ${r.text.replace(/\n/g, ' ').slice(0, 60)}`;
        const min = (/** @type {(r: typeof rows[number]) => boolean} */ f) => rows.filter(f).sort((a, b) => a.fit - b.fit)[0];
        if (args.all === true) {
            for (const r of rows) {
                console.log(show(r));
            }
            console.log('---');
        }
        const bad = belowLimit(rows);
        for (const r of bad.sort((a, b) => a.fit - b.fit)) {
            console.log(`基準未満 ${show(r)}`);
        }
        const names = min((r) => r.kind === 'name');
        const effects = min((r) => ['effect', 'amain', 'abonus'].includes(r.kind));
        const satellite = min((r) => r.group === 'satellite');
        console.log(`名前（プロジェクト 99・1 行）: 最小 ${names?.fit.toFixed(2)}（${names?.key}）。基準 ${LIMITS.name} 未満 ${bad.filter((r) => r.kind === 'name').length} 件`);
        console.log(`効果文（プロジェクト・衛星・アクション）: 最小 ${effects?.fit.toFixed(2)}（${effects?.key}）。基準 ${LIMITS.effect} 未満 ${bad.filter((r) => r.kind !== 'name').length} 件`);
        console.log(`衛星の効果文: 最小 ${satellite?.fit.toFixed(2)}（${satellite?.key}）`);
        return bad.length === 0 ? 0 : 1;
    } finally {
        await browser.close();
        server.closeAllConnections();
        server.close();
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    process.exitCode = await main();
}
