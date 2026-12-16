/* v1.14.0 — the robot-cell sub-page and the robotics section on the main page */
const {chromium} = require('playwright');
let fails = 0;
function ck(l,c,g){ if(!c){fails++;console.log('  FAIL '+l+(g!==undefined?'  got: '+JSON.stringify(g):''));} else console.log('  ok   '+l); }

async function sub(b,w,h,reduce){
  const ctx = await b.newContext({viewport:{width:w,height:h},
    reducedMotion: reduce?'reduce':'no-preference'});
  const p = await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('file:///home/claude/varc-site/robot-cell.html');
  await p.evaluate(()=>document.getElementById('cv').scrollIntoView({block:'center'}));
  await p.waitForTimeout(reduce?1500:6200);
  const r = await p.evaluate(()=>{
    const t=i=>(document.getElementById(i)||{}).textContent||'';
    const body=document.body.innerText.toLowerCase();
    return {
      steps:document.querySelectorAll('.chain .step').length,
      on:document.querySelectorAll('.chain .step.on').length,
      code:t('code').trim(), why:t('why').trim(), ticker:t('ticker').trim(),
      codes:document.querySelectorAll('#codes div').length,
      legend:document.querySelectorAll('#legend div').length,
      rows:document.querySelectorAll('#rob tr').length,
      bars:document.querySelectorAll('#bar i').length,
      notBuilt:document.querySelectorAll('#rob .pill.NOT_BUILT').length,
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,
      hasRobotLimit: body.includes('never run on a real robot'),
      hasSafety: body.includes('not a safety function'),
      has61508: body.includes('iec 61508'),
      has10218: body.includes('iso 10218'),
      canvasPainted: (()=>{const c=document.getElementById('cv');
        const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>0) n++; return n;})()
    };
  });
  console.log(`\n== sub-page ${w}x${h}${reduce?' reduced':''} ==`);
  ck('no page errors', errs.length===0, errs);
  ck('4 chain steps, all lit', r.steps===4 && r.on===4, [r.steps,r.on]);
  ck('reaches a verdict', r.code!=='—' && r.code.length>2, r.code);
  ck('verdict has a reason', r.why.length>20 && !/awaiting/.test(r.why));
  ck('14 refusal codes', r.codes===14, r.codes);
  ck('5 legend statuses', r.legend===5, r.legend);
  ck('5 bar segments', r.bars===5, r.bars);
  ck('11 robotics rows', r.rows===11, r.rows);
  ck('2 NOT_BUILT visible', r.notBuilt===2, r.notBuilt);
  // the cell is thin strokes on a transparent ground; the white comes from CSS,
  // so a correct drawing lands near 49k opaque pixels, not a filled canvas
  ck('canvas actually painted', r.canvasPainted>20000, r.canvasPainted);
  ck('limit: never run on a robot', r.hasRobotLimit);
  ck('limit: not a safety function', r.hasSafety);
  ck('limit: IEC 61508 named', r.has61508);
  ck('limit: ISO 10218 named', r.has10218);
  ck('no horizontal overflow', r.overflow===false);
  await ctx.close();
}

async function main(b,w,h){
  const p = await b.newPage({viewport:{width:w,height:h}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('file:///home/claude/varc-site/index.html');
  await p.evaluate(()=>document.getElementById('robotics').scrollIntoView());
  await p.waitForTimeout(1200);
  const r = await p.evaluate(()=>{
    const s=document.getElementById('robotics');
    const txt=s.innerText.toLowerCase();
    const rail=s.querySelector('.lyr-r');
    return {
      present:!!s, rails:s.querySelectorAll('.lyr-r').length,
      railDisplay: rail?getComputedStyle(rail).display:null,
      link: !!s.querySelector('a[href="/robot-cell.html"]'),
      limits:['never run on a robot','not a safety function','iec 61508','iso 10218',
              'compliance stays with the integrator','concept rather than as shipping product']
              .filter(x=>txt.includes(x)).length,
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth
    };
  });
  console.log(`\n== main page ${w}x${h} ==`);
  ck('no page errors', errs.length===0, errs);
  ck('robotics section present', r.present);
  ck('4 limit rails', r.rails===4, r.rails);
  ck('lyr-r rule reachable', r.railDisplay==='grid', r.railDisplay);
  ck('links to the sub-page', r.link);
  ck('all 6 limit phrases present', r.limits===6, r.limits);
  ck('no horizontal overflow', r.overflow===false);
  await p.close();
}

(async()=>{
  const b = await chromium.launch();
  await sub(b,1280,900,false);
  await sub(b,430,932,false);
  await sub(b,1280,900,true);
  await main(b,1440,900);
  await main(b,430,932);
  await b.close();
  console.log('\n'+(fails? fails+' CHECK(S) FAILED':'ALL v1.14.0 CHECKS PASS'));
})();
