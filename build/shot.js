const {chromium}=require('playwright');
const path=require('path');
const URL='file://'+path.join(__dirname,'..','index.html');
(async()=>{
  const b=await chromium.launch();
  const pg=await b.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:2});
  const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));
  pg.on('console',m=>{if(m.type()==='error'&&!/net::|fonts\.g/.test(m.text()))errs.push(m.text());});
  await pg.goto(URL,{waitUntil:'load'});
  await pg.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';});

  const peak={};
  async function cap(id,name,ms,probe){
    await pg.evaluate(i=>{const e=document.getElementById(i);
      if(e)e.scrollIntoView({block:'center',behavior:'instant'});},id);
    let best=null;
    const t0=Date.now();
    while(Date.now()-t0<ms){
      await pg.waitForTimeout(500);
      const v=await pg.evaluate(probe);
      if(!best||v.score>best.score)best=v;
    }
    peak[name]=best;
    await pg.screenshot({path:name+'.png'});
  }

  await cap('gw','n-gateway',12000,()=>{
    const n=s=>document.querySelectorAll(s).length;
    const on=n('#gwRail .gw-st.on'), f=[...document.querySelectorAll('#gwDims .gw-bar i')]
      .filter(e=>parseFloat(e.style.width)>0).length;
    return {score:on*20+f, stagesOn:on, dimsFilled:f,
            vd:(document.getElementById('gwVd')||{}).textContent.slice(0,60)};
  });
  await cap('cw','n-composit',4000,()=>{
    const segs=[...document.querySelectorAll('#cwBar .cw-seg')];
    const w=segs.filter(e=>parseFloat(e.style.width)>0).length;
    return {score:w, wide:w, legend:document.querySelectorAll('#cwLg span').length};
  });
  await cap('ppLed','n-passport',18000,()=>{
    const n=s=>document.querySelectorAll(s).length;
    return {score:n('#ppRows .pp-r.on'), rowsOn:n('#ppRows .pp-r.on'),
            tiersOn:n('#ppT>div.on'), cur:n('#ppT>div.cur'),
            st:(document.getElementById('ppSt')||{}).textContent,
            why:((document.getElementById('ppWhy')||{}).textContent||'').slice(0,70)};
  });
  await cap('qg','n-quantum',12000,()=>{
    const g=(document.getElementById('qgGap')||{}).textContent;
    return {score:parseFloat((document.getElementById('qgNeed')||{style:{}}).style.width)||0,
            gap:g, need:(document.getElementById('qgNeedN')||{}).textContent,
            hold:(document.getElementById('qgHoldN')||{}).textContent,
            on:document.querySelectorAll('#qgPick button.on').length};
  });
  await cap('bench','n-bench',1500,()=>({score:document.querySelectorAll('#bm>div').length,
            cards:document.querySelectorAll('#bm>div').length,
            fams:document.querySelectorAll('#fam span').length}));

  console.log(JSON.stringify(peak,null,1));
  console.log('ERRORS:',errs.length?errs.join(' | '):'none');
  await b.close();
})();
