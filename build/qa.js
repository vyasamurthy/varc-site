/* varc.live v1.10.0 QA — 7 viewports + reduced motion.
   Asserts the new instruments in the RENDERED DOM, not in the source: a build
   gate on src says nothing about what a visitor actually sees. */
const {chromium}=require('playwright');
const path=require('path');
const URL='file://'+path.join(__dirname,'..','index.html');
const VPS=[[1680,1000],[1440,900],[1180,820],[900,1000],[768,1024],[430,932],[360,780]];
const NOISE=/ERR_TUNNEL|fonts\.g|ERR_NAME|ERR_PROXY|ERR_CONNECTION|ERR_BLOCKED|net::/;

// Every instrument pauses while off screen, by design. So to observe one
// settled, it has to be parked in the viewport long enough to run.
async function dwell(pg){
  for(const id of ['gw','cw','ppLed','qg','lbG','gro','ec','nm']){
    await pg.evaluate(i=>{
      const el=document.getElementById(i);
      if(el)el.scrollIntoView({block:'center',behavior:'instant'});
    },id);
    await pg.waitForTimeout(id==='ppLed'?15000:id==='lbG'?3500:9000);
  }
  await pg.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await pg.waitForTimeout(400);
}

async function walk(pg){
  await pg.evaluate(async()=>{
    document.documentElement.style.scrollBehavior='auto';
    let y=0;
    while(y<document.documentElement.scrollHeight){
      window.scrollTo({top:y,behavior:'instant'});
      await new Promise(r=>setTimeout(r,170));
      y+=240;
    }
    window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
    await new Promise(r=>setTimeout(r,900));
    window.scrollTo({top:0,behavior:'instant'});
  });
}

const state=()=>{
  const txt=i=>((document.getElementById(i)||{}).textContent||'').trim();
  const n=s=>document.querySelectorAll(s).length;
  const body=document.body.innerText;
  return {
    sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth,
    dupes:(()=>{const seen={},d=[];document.querySelectorAll('[id]').forEach(e=>{
      if(seen[e.id])d.push(e.id);seen[e.id]=1;});return d;})(),
    revealLeft:[...document.querySelectorAll('.reveal')].filter(e=>!e.classList.contains('in')).length,
    // gateway
    gwSt:n('#gwRail .gw-st'), gwOn:n('#gwRail .gw-st.on'),
    gwDims:n('#gwDims .gw-d'), gwVd:txt('gwVd'),
    gwFilled:[...document.querySelectorAll('#gwDims .gw-bar i')]
      .filter(e=>parseFloat(e.style.width)>0).length,
    // composit
    cwSegs:n('#cwBar .cw-seg'),
    cwWide:[...document.querySelectorAll('#cwBar .cw-seg')]
      .filter(e=>parseFloat(e.style.width)>0).length,
    cwLg:n('#cwLg span'),
    // passport
    ppT:n('#ppT>div'), ppTOn:n('#ppT>div.on'), ppCur:n('#ppT>div.cur'),
    ppRows:n('#ppRows .pp-r'), ppOn:n('#ppRows .pp-r.on'), ppBad:n('#ppRows .pp-r.bad'),
    ppWhy:txt('ppWhy').length, ppSt:txt('ppSt'),
    // quantum
    qgPick:n('#qgPick button'), qgOn:n('#qgPick button.on'),
    qgGap:txt('qgGap'), qgTxt:txt('qgTxt').length,
    qgNeedW:parseFloat((document.getElementById('qgNeed')||{style:{}}).style.width)||0,
    algDep:n('#alg span.dep'), algSafe:n('#alg span.safe'),
    // bench
    bmCards:n('#bm>div'), famChips:n('#fam span'),
    // claims discipline, as rendered
    overclaim:/quantum[- ]safe today|quantum[- ]proof|fully post-quantum/i.test(body),
    saysDefault:/the default suite is the classical one/i.test(body),
    saysProxy:/not a secure signature/i.test(body),
    staleMeta:/\b742\b|\b612\b|2,226/.test(body),
    bareQtb:n('table.qtb')-n('.qtbw table.qtb'),
    // v1.11.0
    lbCells:n('#lbG .lb-c'), lbSpark:n('#lbG .lb-spark i'),
    lbZero:[...document.querySelectorAll('#lbG .lb-n .v')].filter(e=>e.textContent==='0').length,
    lbFt:txt('lbFt').length,
    groRungs:n('#groRungs .gro-rung'), groAt:n('#groRungs .gro-rung.at'),
    groBtns:n('.gro-ft .btn-s'), groLog:txt('groLog').length, groSt:txt('groSt'),
    ecBlocks:n('#ecChain .ec-b'), ecOn:n('#ecChain .ec-b.on'),
    ecMarked:n('#ecChain .ec-b.ok')+n('#ecChain .ec-b.broke')+n('#ecChain .ec-b.orphan'),
    ecVd:txt('ecVd').length,
    nmRows:n('#nmBody .nm-r'), nmN:parseInt(txt('nmN').replace(/,/g,''),10)||0,
    preTb:n('table.tb.reveal'),
  };
};

(async()=>{
  const b=await chromium.launch();
  let fail=0;
  for(const [w,h] of VPS){
    const pg=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
    const errs=[];
    pg.on('console',m=>{if(m.type()==='error'&&!NOISE.test(m.text()))errs.push('console: '+m.text());});
    pg.on('pageerror',e=>errs.push('pageerror: '+e.message));
    await pg.goto(URL,{waitUntil:'load'});
    await walk(pg);
    await dwell(pg);

    const over=await pg.evaluate(vw=>{
      const bad=[];
      document.querySelectorAll('*').forEach(el=>{
        const r=el.getBoundingClientRect();
        if(r.width===0&&r.height===0)return;
        if(el.ownerSVGElement)return;
        if(r.right>vw+1.5||r.left<-1.5){
          const cs=getComputedStyle(el);
          if(cs.position==='fixed'||cs.position==='absolute')return;
          for(let p=el.parentElement;p;p=p.parentElement){
            const ov=getComputedStyle(p).overflowX;
            if(ov==='auto'||ov==='scroll')return;
          }
          bad.push(el.tagName.toLowerCase()+(el.id?'#'+el.id:'.'+String(el.className||'').split(' ')[0])
            +' r='+Math.round(r.right));
        }
      });
      return [...new Set(bad)].slice(0,8);
    },w);

    const s=await pg.evaluate(state);
    const ok = s.sw<=s.cw+1 && over.length===0 && errs.length===0 &&
               s.dupes.length===0 && s.revealLeft===0 &&
               s.gwSt===6 && s.gwDims===12 && s.gwOn>0 && s.gwFilled>0 &&
               s.cwSegs===6 && s.cwWide===6 && s.cwLg===6 &&
               s.ppT===5 && s.ppTOn>0 && s.ppCur===1 &&
               s.ppRows===6 && s.ppOn>0 && s.ppBad===3 && s.ppWhy>60 &&
               s.qgPick===4 && s.qgOn===1 && s.qgTxt>60 && s.qgNeedW>0 &&
               s.algDep===9 && s.algSafe===13 &&
               s.bmCards===6 && s.famChips===11 &&
               !s.overclaim && s.saysDefault && s.saysProxy && !s.staleMeta &&
               s.bareQtb===0 && s.preTb===3 &&
               s.lbCells===6 && s.lbSpark===24 && s.lbZero===0 && s.lbFt>60 &&
               s.groRungs===5 && s.groAt===1 && s.groBtns===5 && s.groLog>30 &&
               /held for review/i.test(s.groSt) &&
               s.ecBlocks===8 && s.ecOn===8 && s.ecVd>60 && s.ecMarked===8 &&
               s.nmRows>0 && s.nmRows<=7 && s.nmN>0;
    if(!ok)fail++;
    console.log(`${ok?'PASS':'FAIL'} ${w}x${h}  sw=${s.sw}/${s.cw} dupes=${s.dupes.length} reveal-left=${s.revealLeft}`);
    console.log(`     gw=${s.gwOn}/${s.gwSt} dims=${s.gwFilled}/${s.gwDims}  composit=${s.cwWide}/${s.cwSegs}  `+
                `passport=${s.ppOn}/${s.ppRows} (bad ${s.ppBad}, tier ${s.ppTOn}/${s.ppT})`);
    console.log(`     sndl=${s.qgOn}/${s.qgPick} gap="${s.qgGap}"  alg=${s.algDep}dep/${s.algSafe}safe  `+
                `bm=${s.bmCards} fam=${s.famChips}  bare-qtb=${s.bareQtb} pre-tb=${s.preTb}`);
    console.log(`     band=${s.lbCells}/6 spark=${s.lbSpark} zeros=${s.lbZero}  `+
                `ladder=${s.groAt}/${s.groRungs} "${s.groSt}"  chain=${s.ecOn}/${s.ecBlocks} `+
                `marked=${s.ecMarked}  feed=${s.nmRows} rows / ${s.nmN} intercepts`);
    console.log(`     claims: overclaim=${s.overclaim} default-disclosed=${s.saysDefault} `+
                `proxy-disclosed=${s.saysProxy} stale-meta=${s.staleMeta}`);
    if(over.length)console.log('     overflow: '+over.join(' | '));
    if(errs.length)console.log('     errors: '+errs.join(' | '));
    await pg.close();
  }

  // reduced motion: everything must be settled with no animation at all
  const pg=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const e2=[];
  pg.on('pageerror',e=>e2.push(e.message));
  pg.on('console',m=>{if(m.type()==='error'&&!NOISE.test(m.text()))e2.push(m.text());});
  await pg.goto(URL,{waitUntil:'load'});
  await walk(pg);
  await pg.waitForTimeout(2500);
  const r=await pg.evaluate(state);
  const rmok=r.revealLeft===0 && r.gwOn===6 && r.cwWide===6 &&
             r.ppOn===6 && r.ppCur===1 && r.qgOn===1 &&
             r.lbZero===0 && r.lbSpark===24 && r.groAt===1 &&
             r.ecOn===8 && r.ecMarked===8 && r.nmRows===7 && e2.length===0;
  if(!rmok)fail++;
  console.log(`${rmok?'PASS':'FAIL'} reduced-motion  gw=${r.gwOn}/6 composit=${r.cwWide}/6 `+
              `passport=${r.ppOn}/6 sndl=${r.qgOn}/4 band-zeros=${r.lbZero} ladder=${r.groAt} `+
              `chain=${r.ecMarked}/8 feed=${r.nmRows} errs=${e2.length}`);
  if(e2.length)console.log('     errors: '+e2.join(' | '));
  await pg.close();

  // the nav must actually reach the new sections
  const pg3=await b.newPage({viewport:{width:1440,height:900}});
  await pg3.goto(URL,{waitUntil:'load'});
  const nav=await pg3.evaluate(()=>{
    const want=['gateway','modsec','passport','quantum','bench',
                'band','ladder','chain','nearmiss',
                'interop','intent','manifest','sectors','robotics'];
    const nav=document.getElementById('nl');
    const hrefs=[...nav.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href').slice(1));
    const foot=[...document.querySelectorAll('.foot a[href^="#"], footer a[href^="#"]')]
      .map(a=>a.getAttribute('href').slice(1));
    return {
      present:want.filter(w=>document.getElementById(w)),
      inNav:want.filter(w=>hrefs.includes(w)),
      inFoot:want.filter(w=>foot.includes(w)),
      navCount:nav.querySelectorAll('a').length,
      // the CTA is a padded box, so compare the plain links only; and a link
      // whose own text wraps to two lines is the failure actually seen
      navWraps:(()=>{
        const as=[...nav.querySelectorAll('a:not(.nav-cta)')];
        const tops=new Set(as.map(a=>Math.round(a.getBoundingClientRect().top)));
        const tall=as.filter(a=>a.getBoundingClientRect().height>24).length;
        return tops.size>1 || tall>0;})(),
      dangling:[...document.querySelectorAll('a[href^="#"]')]
        .map(a=>a.getAttribute('href').slice(1))
        .filter(h=>h&&h!=='top'&&!document.getElementById(h)),
    };
  });
  // v1.12.0: 12 tracked sections; nav carries 11 links, measured to hold one
  // row down to 1024px where the nav hides. navWraps is the real guard — the
  // count is a tripwire for someone adding a 12th without measuring.
  const navok=nav.present.length===14 && nav.inNav.length>=2 && nav.inFoot.length>=13 &&
            nav.navCount<=11 && !nav.navWraps && nav.dangling.length===0;
  if(!navok)fail++;
  console.log(`${navok?'PASS':'FAIL'} sections  present=${nav.present.length}/14  in-nav=${nav.inNav.join(',')}  `+
              `in-footer=${nav.inFoot.length}/9  nav-links=${nav.navCount} wraps=${nav.navWraps}  `+
              `dangling=${nav.dangling.length}`);
  await pg3.close();

  await b.close();
  console.log(fail?`\n${fail} FAILING CHECK(S)`:'\nALL v1.11.0 CHECKS PASS');
  process.exit(fail?1:0);
})();
