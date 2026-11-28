// 星核纪元 v1.15 专项：英文语言包（浏览器识别 / 手动切换 / 优先级 / html lang）
// A. 中文浏览器环境（pwlib 统一 --lang=zh-CN）：默认渲染中文、lang=zh-CN、语言列表三项
// B. 英文浏览器环境（context locale 覆盖）：自动匹配英文、lang=en、自动项选中
// C. 手动切换：设置页选 English 刷新后英文生效并持久化；切回简体中文恢复
// D. 优先级：显式选择 > 浏览器识别（en 浏览器存 zh-CN 仍中文；zh 浏览器存 en 渲染英文）
// E. 无匹配回退与繁体（v1.17）：法语、日语、韩语环境 → 英文；zh-TW 环境 → 简体中文
// F. 英文窄屏守卫：英文 + 320 / 360 两档 × 十一路由，元素级判据：右缘超视口 / 不折行文本超出容器盒
// G. 移动端触控目标：段位切换器 ≥40px、「更多」面板项 ≥44px
// H. 遗物强化弹窗 ×1 / ×10 / ×100：320 宽中英文操作行零溢出（F 的负向验证用例）
// F / G / H 三节不写固定毫秒等待，统一走条件等待（字体就绪、有限动效结束、连续两帧），见 settle / twoFrames
import { launch, check, finish, BASE_URL as URL, savePayload } from './starcore-pwlib.mjs';

// 断言值直接取语言包真值（避免译文调整时改脚本）
const zh = (await import('../../src/locales/zh-CN/index.ts')).default;
const en = (await import('../../src/locales/en/index.ts')).default;

const browser = await launch();

// A. 中文浏览器环境默认渲染
console.log('== A. 中文环境默认渲染 ==');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('starcore_onboarding', JSON.stringify({})));
  const page = await ctx.newPage();
  await page.goto(URL + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const a = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    firstNav: document.querySelector('.side-nav .nav-item')?.textContent.trim() ?? '',
    stored: localStorage.getItem('starcore_locale'),
  }));
  check(`中文环境 html lang=zh-CN（实际 ${a.lang}）`, a.lang === 'zh-CN');
  check(`侧栏首项为「${zh['nav.home']}」`, a.firstNav.includes(zh['nav.home']));
  check('无显式语言持久化', a.stored === null);
  // 设置页语言列表：自动 + 简体中文 + English
  await page.goto(URL + '/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const items = await page.evaluate(() =>
    [...document.querySelectorAll('.lang-item')].map((b) => b.textContent.trim())
  );
  check(
    `语言列表三项（${items.join(' / ')}）`,
    items.length === 3 && items[1].includes('简体中文') && items[2].includes('English')
  );
  await ctx.close();
}

// B. 英文浏览器环境自动匹配
console.log('== B. 英文环境自动匹配 ==');
{
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: 'en-US',
  });
  await ctx.addInitScript(() => localStorage.setItem('starcore_onboarding', JSON.stringify({})));
  const page = await ctx.newPage();
  await page.goto(URL + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const b = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    firstNav: document.querySelector('.side-nav .nav-item')?.textContent.trim() ?? '',
    title: document.title,
  }));
  check(`英文环境 html lang=en（实际 ${b.lang}）`, b.lang === 'en');
  check(`侧栏首项为「${en['nav.home']}」`, b.firstNav.includes(en['nav.home']));
  await page.goto(URL + '/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const s = await page.evaluate(() => ({
    autoChecked:
      document.querySelector('.lang-item')?.getAttribute('aria-checked') === 'true',
    blockTitle:
      [...document.querySelectorAll('.settings-view h2, .settings-view .section-title')]
        .map((h) => h.textContent.trim())
        .join('|'),
  }));
  check('英文环境设置页「自动」项选中', s.autoChecked);
  await ctx.close();
}

// C. 手动切换：English → 简体中文
console.log('== C. 手动切换 ==');
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('starcore_onboarding', JSON.stringify({})));
  const page = await ctx.newPage();
  await page.goto(URL + '/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  // 选 English（第三项，整页刷新生效）
  await page.locator('.lang-item').nth(2).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const c1 = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    firstNav: document.querySelector('.side-nav .nav-item')?.textContent.trim() ?? '',
    stored: localStorage.getItem('starcore_locale'),
  }));
  check('选择 English 后持久化为 en', c1.stored === 'en');
  check(`刷新后英文渲染（${c1.firstNav}）`, c1.firstNav.includes(en['nav.home']));
  check(`html lang=en（实际 ${c1.lang}）`, c1.lang === 'en');
  // 切回简体中文（第二项）
  await page.locator('.lang-item').nth(1).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const c2 = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    firstNav: document.querySelector('.side-nav .nav-item')?.textContent.trim() ?? '',
    stored: localStorage.getItem('starcore_locale'),
  }));
  check('切回简体中文持久化为 zh-CN', c2.stored === 'zh-CN');
  check(`中文渲染恢复（${c2.firstNav}）`, c2.firstNav.includes(zh['nav.home']));
  check(`html lang=zh-CN（实际 ${c2.lang}）`, c2.lang === 'zh-CN');
  await ctx.close();
}

// D. 显式选择优先于浏览器识别
console.log('== D. 显式选择优先级 ==');
{
  // en 浏览器 + 显式 zh-CN → 中文
  const ctx1 = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: 'en-US',
  });
  await ctx1.addInitScript(() => {
    localStorage.setItem('starcore_onboarding', JSON.stringify({}));
    localStorage.setItem('starcore_locale', 'zh-CN');
  });
  const p1 = await ctx1.newPage();
  await p1.goto(URL + '/', { waitUntil: 'networkidle' });
  await p1.waitForTimeout(800);
  const d1 = await p1.evaluate(() => ({
    lang: document.documentElement.lang,
    firstNav: document.querySelector('.side-nav .nav-item')?.textContent.trim() ?? '',
  }));
  check('en 浏览器 + 存 zh-CN → 中文', d1.lang === 'zh-CN' && d1.firstNav.includes(zh['nav.home']));
  await ctx1.close();
  // zh 浏览器 + 显式 en → 英文
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx2.addInitScript(() => {
    localStorage.setItem('starcore_onboarding', JSON.stringify({}));
    localStorage.setItem('starcore_locale', 'en');
  });
  const p2 = await ctx2.newPage();
  await p2.goto(URL + '/', { waitUntil: 'networkidle' });
  await p2.waitForTimeout(800);
  const d2 = await p2.evaluate(() => ({
    lang: document.documentElement.lang,
    firstNav: document.querySelector('.side-nav .nav-item')?.textContent.trim() ?? '',
  }));
  check('zh 浏览器 + 存 en → 英文', d2.lang === 'en' && d2.firstNav.includes(en['nav.home']));
  await ctx2.close();
}

// E. 无匹配统一回退英文 / 繁体归简体（v1.17），
console.log('== E. 无匹配回退与繁体 ==');
{
  const E_CASES = [
    ['fr-FR + de-DE', ['fr-FR', 'de-DE'], 'en'],
    ['ja-JP（单值）', ['ja-JP'], 'en'],
    ['ko-KR + ja-JP', ['ko-KR', 'ja-JP'], 'en'],
    ['zh-TW + zh-Hant', ['zh-TW', 'zh-Hant'], 'zh-CN'],
  ];
  for (const [label, langs, want] of E_CASES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(
      `Object.defineProperty(navigator,'languages',{get:()=>${JSON.stringify(langs)}});` +
        `Object.defineProperty(navigator,'language',{get:()=>${JSON.stringify(langs[0])}});` +
        `localStorage.setItem('starcore_onboarding', JSON.stringify({}));`
    );
    const page = await ctx.newPage();
    await page.goto(URL + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      firstNav: document.querySelector('.side-nav .nav-item')?.textContent.trim() ?? '',
    }));
    const wantHome = want === 'en' ? en['nav.home'] : zh['nav.home'];
    check(`${label} → ${want}（实际 ${r.lang}）`, r.lang === want && r.firstNav.includes(wantHome));
    await ctx.close();
  }
}

// 元素级溢出探针（Playwright 按源码序列化，须自包含）。
// 页面级 scrollWidth 断言在本站恒为 0（html / body 均 overflow-x: hidden，溢出被外壳裁掉），故改为元素级：
// 其一，元素右缘超出视口或指定容器的内框，且不在设计内横向滚动容器内（顶栏资源条、科技分支标签）；
// 其二，不折行文本的文本盒右缘超出其容器盒（抓「更多」面板文字顶出面板那类 overflow 可见、scrollWidth 抓不到的情况）。
// 返回违规描述清单；传 root 时只查该容器内的元素（弹窗与面板用例）。
function narrowOverflow(root) {
  const TOL = 1;
  const desc = (el) => {
    let s = el.tagName.toLowerCase();
    if (typeof el.className === 'string' && el.className.trim())
      s += '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.');
    const t = [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join('')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40);
    return s + (t ? `「${t}」` : '');
  };
  // 设计内横向滚动容器按白名单排除（顶栏资源条、科技分支标签）。
  // 不用「computed overflow-x 为 auto/scroll 且可滚」做通用判定：overflow-y: auto 的容器（弹窗内容区）
  // 在内容横向溢出时 computed overflow-x 也变为 auto，溢出本身会让它被误判为设计内滚动而漏报。
  const SCROLLERS = '.res-strip, .branch-tabs';
  const inScroller = (el) => !!el.closest(SCROLLERS);
  let limit;
  if (root) {
    // 指定容器：以内容框（去边框与内边距）右缘为界
    const rr = root.getBoundingClientRect();
    const rs = getComputedStyle(root);
    limit = rr.right - parseFloat(rs.borderRightWidth) - parseFloat(rs.paddingRight);
  } else limit = document.documentElement.clientWidth;
  const scope = root ? root.querySelectorAll('*') : document.body.querySelectorAll('*');
  const out = [];
  for (const el of scope) {
    if (el.namespaceURI === 'http://www.w3.org/2000/svg' || el.closest('svg')) continue;
    if (el.closest('.sr-only')) continue; // 读屏专用文本，裁切有意
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (cs.transform !== 'none') continue; // 动效位移中的元素
    const scrolled = inScroller(el);
    if (!scrolled && r.right > limit + TOL)
      out.push(`${desc(el)} 右缘 ${Math.round(r.right)} > ${Math.round(limit)}`);
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (hasText && cs.whiteSpace === 'nowrap' && el.parentElement && cs.position === 'static') {
      const pr = el.parentElement.getBoundingClientRect();
      const pcs = getComputedStyle(el.parentElement);
      const boxRight = pr.right - parseFloat(pcs.borderRightWidth);
      // 父容器裁切（hidden / clip）时文本被截掉而非顶出可见，不在本条范围；overflow-y: auto 的容器
      // computed overflow-x 也为 auto，不能按 === 'visible' 判
      if (r.right > boxRight + TOL && !/(hidden|clip)/.test(pcs.overflowX) && !scrolled)
        out.push(`${desc(el)} 文本右缘 ${Math.round(r.right)} > 容器 ${Math.round(boxRight)}`);
    }
  }
  return out;
}

// 违规清单断言：零违规通过；有违规时把前几条附在断言行里便于定位
function checkViolations(name, bad) {
  check(bad.length === 0 ? name : `${name}：${bad.slice(0, 2).join(' | ')}`, bad.length === 0);
}

// 连续两帧：让本轮样式变更与布局落定
async function twoFrames(page) {
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))));
}
// 渲染稳定（替代固定毫秒等待，高并发或远程运行时不再抖动）：
// 字体就绪 → 主内容区已挂载 → 有限动效全部结束（路由入场动画、面板与弹窗过渡；无限循环的氛围动效不算）→ 连续两帧
async function settle(page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForFunction(() => {
    const main = document.querySelector('main');
    if (!main || main.children.length === 0) return false;
    return document
      .getAnimations()
      .every((a) => a.effect?.getComputedTiming().iterations === Infinity);
  });
  await twoFrames(page);
}

// F. 英文窄屏守卫
console.log('== F. 英文窄屏守卫（320 / 360 × 十一路由） ==');
const NARROW_ROUTES = ['/', '/build', '/tech', '/map', '/army', '/relic', '/prestige', '/achievements', '/archive', '/settings', '/battle/raider_2'];
for (const width of [320, 360]) {
  const ctx = await browser.newContext({ viewport: { width, height: 740 }, locale: 'en-US' });
  await ctx.addInitScript(() => {
    localStorage.setItem('starcore_onboarding', JSON.stringify({}));
    localStorage.setItem('starcore_locale', 'en');
  });
  const page = await ctx.newPage();
  for (const route of NARROW_ROUTES) {
    await page.goto(URL + route, { waitUntil: 'networkidle' });
    await settle(page);
    const bad = await page.evaluate(narrowOverflow);
    // 建造页扇区按钮：窄屏标签允许换行，不得被省略号截断
    if (route === '/build') {
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll('.seg-bar .seg-item')]
          .filter((b) => b.scrollWidth > b.clientWidth + 1)
          .map((b) => b.textContent.trim())
      );
      for (const t of cut) bad.push(`扇区按钮「${t}」被省略号截断`);
    }
    // 首页加测「更多」面板（非默认态；长标签顶出面板的那类只能在这里抓到）：
    // 面板打开后只扫面板根，整页已在默认态扫过一遍，同一违规不记两遍
    if (route === '/') {
      await page.locator('.bottom-nav > .tab').last().click();
      await page.waitForSelector('#bottom-nav-more');
      await settle(page);
      bad.push(...(await page.locator('#bottom-nav-more').evaluate(narrowOverflow)));
      await page.keyboard.press('Escape');
    }
    checkViolations(`${width} 宽 ${route} 元素级零溢出`, bad);
  }
  await ctx.close();
}

// G. 移动端触控目标
console.log('== G. 移动端触控目标 ==');
for (const width of [320, 360]) {
  const ctx = await browser.newContext({ viewport: { width, height: 740 }, locale: 'en-US' });
  await ctx.addInitScript(() => {
    localStorage.setItem('starcore_onboarding', JSON.stringify({}));
    localStorage.setItem('starcore_locale', 'en');
  });
  const page = await ctx.newPage();
  await page.goto(URL + '/build', { waitUntil: 'networkidle' });
  await settle(page);
  const segH = await page.evaluate(() =>
    [...document.querySelectorAll('.bulk-toggle .seg-btn')].map((b) => b.getBoundingClientRect().height)
  );
  check(
    `${width} 宽 ×1/×10/×100 切换器命中高 ≥40（实测 ${segH.map((h) => h.toFixed(0)).join('/')}）`,
    segH.length === 3 && segH.every((h) => h >= 40)
  );
  await page.goto(URL + '/', { waitUntil: 'networkidle' });
  await settle(page);
  await page.locator('.bottom-nav > .tab').last().click();
  await page.waitForSelector('#bottom-nav-more');
  await settle(page);
  const itemH = await page.evaluate(() =>
    [...document.querySelectorAll('#bottom-nav-more .more-item')].map((b) => b.getBoundingClientRect().height)
  );
  check(
    `${width} 宽「更多」面板项命中高 ≥44（${itemH.length} 项，最小 ${Math.min(...itemH).toFixed(0)}）`,
    itemH.length === 5 && itemH.every((h) => h >= 44)
  );
  await ctx.close();
}

// H. 遗物强化弹窗：320 宽 ×1 / ×10 / ×100 三档，中英文操作行零溢出
console.log('== H. 强化弹窗窄屏三档 ==');
function relicSave() {
  return {
    version: 1,
    savedAt: Date.now(),
    player: { id: 'test', name: '测试' },
    totalPlayTime: 0,
    resources: {
      amounts: { energy: '1000000000000', crystal: '100000', alloy: '100000', data: '100000', dark: '100' },
      totals: { energy: '1000000000000', crystal: '100000', alloy: '100000', data: '100000', dark: '100' },
    },
    buildings: { levels: {} },
    research: { completed: [] },
    military: { owned: {}, training: [], formations: [] },
    combat: { garrisoned: {}, completed: [] },
    exploration: { progress: {} },
    // Lv.5 起步、能量冗余：×10 / ×100 档主按钮文案为实际可完成级数（「强化 ×N」），文案随档位变宽
    relics: {
      owned: [{ id: 'r_energy_3', instanceId: 'relic_test_0', obtainedAt: 1, level: 5 }],
      equipped: [null, null, null, null],
    },
    transcend: { negativeEntropy: '0', totalTranscends: 1, tree: [] },
    achievements: {
      lifetime: { energy: '0', dark: '0', upgrades: 0, maxBuildingLevel: 0, researches: 0, explores: 0, battles: 0 },
      unlocked: {},
    },
  };
}
for (const [lang, label] of [
  ['en', '英文'],
  ['zh-CN', '中文'],
]) {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 740 }, locale: 'en-US' });
  await ctx.addInitScript((l) => {
    localStorage.setItem('starcore_onboarding', JSON.stringify({}));
    localStorage.setItem('starcore_locale', l);
  }, lang);
  await ctx.addInitScript((p) => {
    localStorage.setItem('starcore_save_v1_backup', p);
    localStorage.removeItem('starcore_save_v1');
  }, savePayload(relicSave()));
  const page = await ctx.newPage();
  await page.goto(URL + '/relic', { waitUntil: 'networkidle' });
  await settle(page);
  await page.locator('[data-testid="enhance-button"]').first().click();
  await page.waitForSelector('.enhance-modal');
  await settle(page);
  for (const step of [1, 10, 100]) {
    await page.locator('.enhance-actions .seg-btn', { hasText: new RegExp(`^\\s*×${step}\\s*$`) }).click();
    // 等文案：激活段显示 ×N，主按钮文案随之更新（×1 档为原文案不带 ×；×10 / ×100 档为实际可完成级数，带 ×），
    // 再等两帧让换行落定，不用固定毫秒
    await page.waitForFunction(
      (n) => {
        const pressed = document.querySelector('.bulk-toggle .seg-btn[aria-pressed="true"]')?.textContent.trim();
        const label = document.querySelector('.enhance-actions .btn-primary')?.textContent ?? '';
        return pressed === `×${n}` && (n === 1 || label.includes('×'));
      },
      step
    );
    await twoFrames(page);
    const bad = await page.locator('.enhance-modal').evaluate(narrowOverflow);
    checkViolations(`${label} 320 宽强化弹窗 ×${step} 操作行零溢出`, bad);
  }
  await ctx.close();
}

await finish(browser);
