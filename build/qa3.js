/* v1.12.0 instrument check — the three new instruments must reach their
   terminal verdicts, at desktop, at phone, and under reduced motion.     */
const {chromium} = require('playwright');
const PAGE = 'file:///home/claude/varc-site/index.html';
let fails = 0;
function ck(label, cond, got) {
  if (!cond) { fails++; console.log('  FAIL ' + label + (got !== undefined ? '  got: ' + JSON.stringify(got) : '')); }
  else console.log('  ok   ' + label);
}

async function run(b, w, h, reduce) {
  const ctx = await b.newContext({
    viewport: {width: w, height: h},
    reducedMotion: reduce ? 'reduce' : 'no-preference'
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(PAGE);

  // scroll the INSTRUMENT into view, not its section: the panels sit below
  // the prose, so aligning the section top leaves them off screen and they
  // correctly stay paused — which looks like a stall but is the design.
  for (const id of ['iop', 'itn', 'mfd', 'sct']) {
    await p.evaluate(s => document.getElementById(s)
      .scrollIntoView({block: 'center'}), id);
    await p.waitForTimeout(reduce ? 1600 : 6000);
  }

  const r = await p.evaluate(() => {
    const t = i => (document.getElementById(i) || {}).textContent || '';
    return {
      iopRows: document.querySelectorAll('#iopG .iop-r').length,
      iopOn:   document.querySelectorAll('#iopG .iop-r.on').length,
      iopSt:   t('iopSt').trim(),
      iopWhy:  t('iopWhy').trim(),
      itnCells: document.querySelectorAll('#itnR .itn-c').length,
      itnOn:    document.querySelectorAll('#itnR .itn-c.on').length,
      itnQ:     t('itnQ').trim(),
      itnWhy:   t('itnWhy').trim(),
      mfdRows: document.querySelectorAll('#mfdG .mfd-r').length,
      mfdOn:   document.querySelectorAll('#mfdG .mfd-r.on').length,
      mfdHit:  document.querySelectorAll('#mfdG .mfd-r.on.hit').length,
      mfdVd:   t('mfdVd').trim(),
      sctCells: document.querySelectorAll('#sctG .sct-c').length,
      sctOn:    document.querySelectorAll('#sctG .sct-c.on').length,
      sctHit:   document.querySelectorAll('#sctG .sct-c.on.hit').length,
      sctQ:     t('sctQ').trim(),
      sctWhy:   t('sctWhy').trim(),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      // the new CSS must actually be reachable, not just present
      iopDisp: getComputedStyle(document.querySelector('.iop-r')).display,
      itnDisp: getComputedStyle(document.querySelector('.itn-r')).display,
      mfdDisp: getComputedStyle(document.querySelector('.mfd-r')).display,
      sctDisp: getComputedStyle(document.querySelector('.sct-g')).display
    };
  });

  const tag = `${w}x${h}${reduce ? ' reduced' : ''}`;
  console.log('\n== ' + tag + ' ==');
  ck('no page errors', errs.length === 0, errs);
  ck('interop 6 rows, all lit', r.iopRows === 6 && r.iopOn === 6, [r.iopRows, r.iopOn]);
  ck('interop terminal verdict', /never reissued/.test(r.iopWhy), r.iopWhy);
  ck('interop status settled', r.iopSt === '6 of 6', r.iopSt);
  ck('intent 4 cells, all filled', r.itnCells === 4 && r.itnOn === 4, [r.itnCells, r.itnOn]);
  ck('intent shows an instruction', r.itnQ.length > 12 && r.itnQ !== '—', r.itnQ);
  ck('intent has a verdict', r.itnWhy.length > 10 && !/awaiting/.test(r.itnWhy), r.itnWhy);
  ck('manifest 3 rows, all compared', r.mfdRows === 3 && r.mfdOn === 3, [r.mfdRows, r.mfdOn]);
  ck('manifest 2 violations fired', r.mfdHit === 2, r.mfdHit);
  ck('manifest terminal verdict', /HOLD, then REFUSE/.test(r.mfdVd), r.mfdVd.slice(0, 60));
  ck('sectors 3 profiles, all evaluated', r.sctCells === 3 && r.sctOn === 3, [r.sctCells, r.sctOn]);
  ck('sectors exactly 1 held', r.sctHit === 1, r.sctHit);
  ck('sectors terminal verdict', /the sector moved the line/.test(r.sctWhy), r.sctWhy);
  ck('sct-g rule reachable', r.sctDisp === 'grid', r.sctDisp);
  ck('iop-r rule reachable', r.iopDisp === 'grid', r.iopDisp);
  ck('itn-r rule reachable', r.itnDisp === 'grid', r.itnDisp);
  ck('mfd-r rule reachable', r.mfdDisp === 'grid', r.mfdDisp);
  ck('no horizontal overflow', r.overflow === false);

  await ctx.close();
}

(async () => {
  const b = await chromium.launch();
  await run(b, 1440, 900, false);
  await run(b, 430, 932, false);
  await run(b, 1440, 900, true);
  await b.close();
  console.log('\n' + (fails ? fails + ' CHECK(S) FAILED' : 'ALL v1.12.0 CHECKS PASS'));
  process.exit(fails ? 1 : 0);
})();
