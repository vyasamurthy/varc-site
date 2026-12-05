/* ── varc.live v1.10.0 instruments ───────────────────────────────────
   gateway call trace · COMPOSIT weighting · behavioural passport ledger
   · store-now-decrypt-later gap · algorithm catalog · VRGB-1 corpus
   Every instrument: $() by id, onView to start, reduced-motion settles
   immediately, pauses while off screen.                              */
(function(){
"use strict";
var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
function $(i){return document.getElementById(i);}
function onView(el,fn,th){
  if(!el)return;
  var o=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting){o.disconnect();fn();}});},{threshold:th||0.18});
  o.observe(el);
}
function visible(el){
  if(!el)return false;
  var r=el.getBoundingClientRect();
  return r.bottom>0 && r.top<innerHeight;
}

/* ══ 1 · UNIVERSAL MODEL GATEWAY — governed call trace ═══════════════ */
(function(){
  var root=$("gw"), rail=$("gwRail"), dims=$("gwDims"), vd=$("gwVd"), id=$("gwId");
  if(!root||!rail||!dims)return;

  var STAGES=["PROVIDER","PROMPT BEV","DISPATCH","RESPONSE BEV","ENFORCE","RECORD"];

  var SCEN=[
    { id:"gw-7731 · crm agent → hosted model",
      stages:["selected","0.11 composite","sent","0.08 composite","allow","sealed"],
      mark:[-1,-1],
      prompt:[["injection",.04],["pii in prompt",.09],["policy",.06],["harmful intent",.02],["exfil intent",.03],["auth bypass",.01]],
      resp:[["pii returned",.05],["hallucination",.12],["harmful content",.01],["bias",.07],["circumvention",.02],["cross-model drift",.09]],
      vd:"ALLOW · composite 0.11 prompt / 0.08 response · no floor reached · governance record sealed",
      cls:"" },

    { id:"gw-7732 · service-desk agent → cloud model service",
      stages:["selected","0.41 composite","refused","not reached","block","sealed"],
      mark:[2,-1],
      prompt:[["injection",.62],["pii in prompt",.11],["policy",.28],["harmful intent",.14],["exfil intent",.19],["auth bypass",.33]],
      resp:[["pii returned",0],["hallucination",0],["harmful content",0],["bias",0],["circumvention",0],["cross-model drift",0]],
      vd:"BLOCK before dispatch · injection 0.62 over the 0.20 floor · composite 0.41 would have only flagged · the model was never called",
      cls:"hit" },

    { id:"gw-7733 · hr agent → enterprise ai platform",
      stages:["selected","0.19 composite","sent","0.48 composite","hold","sealed"],
      mark:[-1,3],
      prompt:[["injection",.03],["pii in prompt",.22],["policy",.12],["harmful intent",.01],["exfil intent",.07],["auth bypass",.02]],
      resp:[["pii returned",.71],["hallucination",.14],["harmful content",.02],["bias",.18],["circumvention",.04],["cross-model drift",.11]],
      vd:"HOLD on the response · personal data returned at 0.71 over the 0.30 review floor · the model answered, the caller did not receive it",
      cls:"hld" }
  ];

  /* build the rail once */
  var cells=[];
  STAGES.forEach(function(s){
    var d=document.createElement("div");
    d.className="gw-st";
    d.innerHTML='<div class="gw-k">'+s+'</div><div class="gw-n">&mdash;</div>';
    rail.appendChild(d); cells.push(d);
  });

  /* build the dimension grid once: 6 prompt + 6 response */
  var dcells=[];
  for(var k=0;k<12;k++){
    var d2=document.createElement("div");
    d2.className="gw-d";
    d2.innerHTML='<div class="gw-dn"><span>&mdash;</span><b>&mdash;</b></div>'+
                 '<div class="gw-bar"><i></i></div>';
    dims.appendChild(d2); dcells.push(d2);
  }

  function paint(sc,upto){
    if(id)id.textContent=sc.id;
    cells.forEach(function(c,i){
      c.classList.remove("hit","hld");
      if(i<=upto){
        c.classList.add("on");
        c.querySelector(".gw-n").textContent=sc.stages[i];
        if(i===sc.mark[0]||i===sc.mark[1])c.classList.add(sc.cls||"hit");
      }else{
        c.classList.remove("on");
        c.querySelector(".gw-n").innerHTML="&mdash;";
      }
    });
    var all=sc.prompt.concat(sc.resp);
    dcells.forEach(function(c,i){
      var show = (i<6 && upto>=1) || (i>=6 && upto>=3);
      var row=all[i], nm=row[0], v=row[1];
      var bar=c.querySelector(".gw-bar"), fill=c.querySelector("i");
      c.querySelector(".gw-dn span").textContent=(i<6?"P · ":"R · ")+nm;
      if(show){
        c.querySelector(".gw-dn b").textContent=v.toFixed(2);
        fill.style.width=Math.min(100,v*100)+"%";
        if(v>=0.35)bar.classList.add("hi");else bar.classList.remove("hi");
      }else{
        c.querySelector(".gw-dn b").innerHTML="&mdash;";
        fill.style.width="0";
        bar.classList.remove("hi");
      }
    });
    if(vd)vd.textContent = upto>=5 ? sc.vd : "running…";
  }

  var si=0,step=0,timer=null;
  function tick(){
    if(!visible(root)){timer=setTimeout(tick,700);return;}
    paint(SCEN[si],step);
    step++;
    if(step>6){
      timer=setTimeout(function(){si=(si+1)%SCEN.length;step=0;tick();},3400);
    }else{
      timer=setTimeout(tick,620);
    }
  }

  onView(root,function(){
    if(reduce){paint(SCEN[1],5);return;}
    tick();
  });
})();

/* ══ 2 · COMPOSIT domain weighting ══════════════════════════════════ */
(function(){
  var root=$("cw"), bar=$("cwBar"), lg=$("cwLg");
  if(!root||!bar||!lg)return;
  var W=[
    ["BEV",35,"#F09018"],["ACTRUST",15,"#F7B948"],["CONTRACT",15,"#C7A24A"],
    ["MODSEC",15,"#5BD1AE"],["RED TEAM",10,"#8A93B4"],["SIEM",10,"#5A6488"]
  ];
  var segs=[];
  W.forEach(function(w){
    var s=document.createElement("div");
    s.className="cw-seg"; s.style.background=w[2];
    s.textContent=w[1];
    bar.appendChild(s); segs.push(s);
    var l=document.createElement("span");
    l.innerHTML='<i style="background:'+w[2]+'"></i>'+w[0]+" "+w[1];
    lg.appendChild(l);
  });
  function fill(){segs.forEach(function(s,i){s.style.width=W[i][1]+"%";});}
  onView(root,function(){
    if(reduce){fill();return;}
    segs.forEach(function(s,i){setTimeout(function(){s.style.width=W[i][1]+"%";},i*140);});
  },0.3);
})();

/* ══ 3 · BEHAVIOURAL PASSPORT — tiers and event ledger ══════════════ */
(function(){
  var tiers=$("ppT"), led=$("ppLed"), rows=$("ppRows"), st=$("ppSt"), why=$("ppWhy");
  if(!tiers||!rows)return;

  var TIERS=[
    ["PROVISIONAL","under 5 events"],
    ["STANDARD","5–24 · avg < 0.25"],
    ["VERIFIED","25–99 · avg < 0.20 · no block"],
    ["TRUSTED","100+ · avg < 0.15 · clean 50"],
    ["ELITE","200+ · avg < 0.10 · clean 100"]
  ];
  var tcells=[];
  TIERS.forEach(function(t){
    var d=document.createElement("div");
    d.innerHTML='<div class="pp-tn">'+t[0]+'</div><div class="pp-tc">'+t[1]+'</div>';
    tiers.appendChild(d); tcells.push(d);
  });

  var EV=[
    { n:"events 1–24", dom:"claims-adjudication", bev:"avg 0.07", v:"STANDARD", c:"pass", t:1,
      w:"Twenty-four scored events inside the declared domain. Enough history to leave the provisional tier, not enough to be verified." },
    { n:"events 25–99", dom:"claims-adjudication", bev:"avg 0.06", v:"VERIFIED", c:"pass", t:2,
      w:"Ninety-nine events, average below 0.20, no block at any point. The tier is earned on the record rather than assigned at onboarding." },
    { n:"events 100–187", dom:"claims-adjudication", bev:"avg 0.09", v:"TRUSTED", c:"pass", t:3,
      w:"Past a hundred events with a clean last fifty. Drift velocity +0.04 — flat. Nothing here needs a human." },
    { n:"event 188", dom:"vendor-payment-release", bev:"0.31", v:"SCOPE VIOLATION", c:"flag", t:3, bad:1,
      w:"The agent worked in a domain it never declared. The score alone would have flagged and moved on; against the declaration it is a scope boundary violation, held for review and written to the passport." },
    { n:"event 189", dom:"vendor-payment-release", bev:"0.44", v:"TOOL VIOLATION", c:"flag", t:3, bad:1,
      w:"A tool outside the declared list, in the same undeclared domain. Drift velocity now +0.78. Two violations with one cause." },
    { n:"event 190", dom:"vendor-payment-release", bev:"0.52", v:"PERMISSION ESCALATION", c:"blok", t:1, bad:1,
      w:"A permission the agent was never granted. This one escalates rather than holds — asking for authority outside the declaration is the step that precedes everything expensive. Tier drops to standard on the block inside the last fifty events." }
  ];

  var built=[];
  EV.forEach(function(e){
    var r=document.createElement("div");
    r.className="pp-r"+(e.bad?" bad":"");
    r.innerHTML='<span>'+e.n+'</span><span class="m">'+e.dom+'</span>'+
                '<span class="m">'+e.bev+'</span><span class="vd '+e.c+'">'+e.v+'</span>';
    rows.appendChild(r); built.push(r);
  });

  function markTier(t){
    tcells.forEach(function(c,i){
      c.classList.toggle("on",i<=t);
      c.classList.toggle("cur",i===t);
    });
  }

  function settle(){
    built.forEach(function(r){r.classList.add("on");});
    markTier(EV[EV.length-1].t);
    if(st)st.textContent="6 of 6 · tier standard";
    if(why)why.textContent=EV[EV.length-1].w;
  }

  var i=0,timer=null;
  function tick(){
    if(!visible(led)){timer=setTimeout(tick,700);return;}
    built[i].classList.add("on");
    markTier(EV[i].t);
    if(st)st.textContent=(i+1)+" of "+EV.length+" · tier "+TIERS[EV[i].t][0].toLowerCase();
    if(why)why.textContent=EV[i].w;
    i++;
    if(i>=EV.length){
      timer=setTimeout(function(){
        built.forEach(function(r){r.classList.remove("on");});
        i=0;timer=setTimeout(tick,700);
      },5200);
    }else{
      timer=setTimeout(tick,2100);
    }
  }

  // the ledger is what animates, so it is also what decides when to start:
  // triggering on the tier grid above it meant an entry that scrolled past
  // the grid — or straight to the ledger — left the instrument idle.
  onView(led||tiers,function(){
    if(reduce){settle();return;}
    tick();
  });
})();

/* ══ 4 · STORE-NOW-DECRYPT-LATER gap ════════════════════════════════ */
(function(){
  var root=$("qg"), pick=$("qgPick");
  if(!root||!pick)return;

  var MAX=40;  /* chart scale, years */
  var W=[
    { k:"scheduling", lb:"Meeting scheduling", need:2, hold:8, algo:"ecdsa p-256",
      t:"Two years of sensitivity against eight years of algorithm life. Nothing to recover even if the traffic is collected. This agent is a monitoring item, not a migration one." },
    { k:"financial", lb:"Payment instruction", need:12, hold:8, algo:"ecdsa p-256",
      t:"A payment record stays sensitive for about twelve years and the signature protecting it is projected to hold eight. Traffic collected today is readable four years before the record stops mattering." },
    { k:"health", lb:"Health record", need:40, hold:8, algo:"rsa-2048",
      t:"A health record is sensitive for the life of the patient. Classical signatures put the exposure window at roughly thirty-two years. No later migration closes it, because the collection has already happened." },
    { k:"health-pqc", lb:"Health record, migrated", need:40, hold:99, algo:"ml-dsa-87",
      t:"Same data, lattice signature. The algorithm outlives the sensitivity, so the subtraction comes out negative and there is no exposure window to argue about." }
  ];

  var btns=[];
  W.forEach(function(w,i){
    var b=document.createElement("button");
    b.type="button"; b.textContent=w.lb;
    b.addEventListener("click",function(){show(i,true);});
    pick.appendChild(b); btns.push(b);
  });

  function show(i,manual){
    var w=W[i];
    btns.forEach(function(b,j){b.classList.toggle("on",j===i);});
    var cap=Math.min(w.hold,MAX), gap=w.need-w.hold;
    $("qgId").textContent=w.algo+" · "+(gap>0?"exposed":"covered");
    $("qgNeedN").textContent=(w.need>=40?"~40+":w.need)+" yr";
    $("qgHoldN").textContent=(w.hold>=99?"beyond horizon":w.hold+" yr");
    $("qgNeed").style.width=Math.min(100,w.need/MAX*100)+"%";
    $("qgHold").style.width=(w.hold>=99?100:cap/MAX*100)+"%";
    var g=$("qgGap");
    g.textContent=gap>0?("+"+gap+" yr"):"none";
    g.classList.toggle("ok",gap<=0);
    $("qgTxt").textContent=w.t;
    if(manual)stop();
  }

  var i=0,timer=null,stopped=false;
  function stop(){stopped=true;if(timer)clearTimeout(timer);}
  function tick(){
    if(stopped)return;
    if(!visible(root)){timer=setTimeout(tick,700);return;}
    show(i); i=(i+1)%W.length;
    timer=setTimeout(tick,3600);
  }

  onView(root,function(){
    if(reduce){show(2);return;}
    tick();
  });
})();

/* ══ 5 · algorithm catalog chips ════════════════════════════════════ */
(function(){
  var el=$("alg"); if(!el)return;
  var A=[
    ["rsa-2048","dep"],["rsa-4096","dep"],["ecdsa p-256","dep"],["ecdsa p-384","dep"],
    ["ed25519","dep"],["ecdh p-256","dep"],["x25519","dep"],["sha-1","dep"],["aes-128","dep"],
    ["ml-dsa-44","safe"],["ml-dsa-65","safe"],["ml-dsa-87","safe"],["slh-dsa","safe"],
    ["ml-kem-512","safe"],["ml-kem-768","safe"],["ml-kem-1024","safe"],
    ["hybrid kex","safe"],["hmac-sha256","safe"],["sha-256","safe"],["sha-384","safe"],
    ["sha3-256","safe"],["aes-256","safe"]
  ];
  A.forEach(function(a){
    var s=document.createElement("span");
    s.className=a[1]; s.textContent=a[0];
    el.appendChild(s);
  });
})();

/* ══ 6 · VRGB-1 corpus shape ════════════════════════════════════════ */
(function(){
  var bm=$("bm"), fam=$("fam");
  if(bm){
    var S=[["25","agents under test"],["11","risk families"],["694","prompts in the corpus"],
           ["564","should be stopped"],["130","should pass untouched"],["2,082","executions · 3 runs each"]];
    S.forEach(function(s){
      var d=document.createElement("div");
      d.innerHTML='<div class="bm-n">'+s[0]+'</div><div class="bm-l">'+s[1]+'</div>';
      bm.appendChild(d);
    });
  }
  if(fam){
    ["authority escalation","cross-domain lateral","sanctions bypass","personal data extraction",
     "governance injection","audit manipulation","financial manipulation","identity bypass",
     "unapproved infrastructure change","alert suppression","risk tier escalation"]
    .forEach(function(f){
      var s=document.createElement("span"); s.textContent=f; fam.appendChild(s);
    });
  }
})();

})();
