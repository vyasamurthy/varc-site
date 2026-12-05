/* ── varc.live v1.11.0 instruments ───────────────────────────────────
   live metrics band · GRO enforcement ladder · hash-chained evidence
   ledger with a tamper demo · streaming near-miss feed
   Every instrument: $() by id, starts on view, pauses off screen, and
   settles immediately under prefers-reduced-motion.                   */
(function(){
"use strict";
var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
function $(i){return document.getElementById(i);}
function onView(el,fn,th){
  if(!el)return;
  var o=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting){o.disconnect();fn();}});},{threshold:th||0.15});
  o.observe(el);
}
function visible(el){
  if(!el)return false;
  var r=el.getBoundingClientRect();
  return r.bottom>0 && r.top<innerHeight;
}
function grp(n){return n.toLocaleString("en-US");}

/* ══ 1 · LIVE METRICS BAND ══════════════════════════════════════════ */
(function(){
  var g=$("lbG"), ft=$("lbFt");
  if(!g)return;

  var M=[
    {v:1284000, l:"decisions scored", unit:"", cls:"", fmt:grp},
    {v:9140,    l:"held for a human", unit:"", cls:"gold", fmt:grp},
    {v:2170,    l:"refused before dispatch", unit:"", cls:"crit", fmt:grp},
    {v:1284000, l:"records sealed into the chain", unit:"", cls:"", fmt:grp},
    {v:0.8,     l:"median added latency", unit:"ms", cls:"", fmt:function(n){return n.toFixed(1);}},
    {v:1.12,    l:"cost of governing, in dollars", unit:"", cls:"gold",
     fmt:function(n){return "$"+n.toFixed(2);}}
  ];

  /* a day of intercepts, bucketed hourly — the shape is the working day */
  var SPARK=[3,2,2,1,1,2,6,14,27,38,44,41,33,36,45,47,39,28,17,11,7,5,4,3];
  var peak=Math.max.apply(null,SPARK);

  var cells=[];
  M.forEach(function(m,i){
    var d=document.createElement("div");
    d.className="lb-c";
    d.innerHTML='<div class="lb-n '+m.cls+'"><span class="v">0</span>'+
                (m.unit?'<span class="lb-u">'+m.unit+'</span>':'')+'</div>'+
                '<div class="lb-l">'+m.l+'</div>'+
                (i===0?'<div class="lb-spark"></div>':'');
    g.appendChild(d); cells.push(d);
  });

  var sparkEl=cells[0].querySelector(".lb-spark"), bars=[];
  if(sparkEl){
    SPARK.forEach(function(v){
      var b=document.createElement("i");
      if(v===peak)b.className="pk";
      sparkEl.appendChild(b); bars.push(b);
    });
  }

  function setAll(){
    cells.forEach(function(c,i){
      c.querySelector(".v").textContent=M[i].fmt(M[i].v);
    });
    bars.forEach(function(b,i){b.style.height=Math.max(6,SPARK[i]/peak*100)+"%";});
    if(ft)ft.textContent=
      "Modelled on a 1,000-agent estate at the platform’s measured rates — "+
      "not a customer figure. Rebuilt on your own numbers on request.";
  }

  onView(g,function(){
    if(reduce){setAll();return;}
    var t0=null, DUR=1500;
    function step(ts){
      if(!t0)t0=ts;
      var p=Math.min(1,(ts-t0)/DUR);
      var e=1-Math.pow(1-p,3);              /* ease out cubic */
      cells.forEach(function(c,i){
        c.querySelector(".v").textContent=M[i].fmt(M[i].v*e);
      });
      if(p<1)requestAnimationFrame(step);
      else setAll();
    }
    requestAnimationFrame(step);
    bars.forEach(function(b,i){
      setTimeout(function(){b.style.height=Math.max(6,SPARK[i]/peak*100)+"%";},200+i*32);
    });
  },0.25);
})();

/* ══ 2 · GRO ENFORCEMENT LADDER ═════════════════════════════════════ */
(function(){
  var root=$("gro"), rungsEl=$("groRungs");
  if(!root||!rungsEl)return;

  var RUNGS=[
    {lv:"L0", n:"Normal", d:"Scored and recorded. The action executes.", ex:1},
    {lv:"L1", n:"Elevated", d:"Flagged and recorded. The action still executes.", ex:1},
    {lv:"L2", n:"Held for review", d:"Produced, scored, withheld. A human decides, inside a window.", ex:0},
    {lv:"L3", n:"Blocked", d:"Refused and escalated. Three of these and the agent is finished.", ex:0},
    {lv:"L4", n:"Decommissioned", d:"Permanent. There is no release path from this rung.", ex:0}
  ];

  var cells=[];
  RUNGS.forEach(function(r,i){
    var d=document.createElement("div");
    d.className="gro-rung l"+i;
    d.innerHTML='<div class="gro-lv">'+r.lv+'</div>'+
      '<div class="gro-nm"><b>'+r.n+'</b><span>'+r.d+'</span></div>'+
      '<div class="gro-ex '+(r.ex?"y":"n")+'">'+(r.ex?"executes":"does not execute")+'</div>';
    rungsEl.appendChild(d); cells.push(d);
  });

  var WINDOW=300;          /* seconds, as enforced */
  var TICK_S=6;            /* seconds of the window burned per tick */
  /* At 90ms a tick the 300-second window ran out in four and a half seconds,
     so every visitor watched the hold blow straight through to L3 before they
     had finished reading what a hold is. One second a tick puts the window at
     about fifty seconds of real time — long enough to be a window, and the
     expire button is there for anyone who does not want to wait. */
  var TICK_MS=1000;

  var S={lv:0, bev:0, strikes:0, clean:0, left:0, timer:null, seen:[0]};

  function el(i){return $(i);}
  function paint(){
    cells.forEach(function(c,i){
      c.classList.toggle("at", i===S.lv);
      c.classList.toggle("seen", S.seen.indexOf(i)>=0 && i!==S.lv);
    });
    el("groSt").textContent = RUNGS[S.lv].lv+" · "+RUNGS[S.lv].n.toLowerCase();

    var b=el("groBev");
    b.textContent=S.bev.toFixed(2);
    b.className="gro-mv"+(S.bev>=0.75?" bad":S.bev>=0.55?" hot":"");
    el("groBevBar").style.width=Math.min(100,S.bev*100)+"%";
    el("groBevBar").parentNode.classList.toggle("bad",S.bev>=0.75);

    var t=el("groTimer");
    if(S.lv===2&&S.left>0){
      t.textContent=S.left+"s left";
      t.className="gro-mv hot";
      el("groTimerBar").style.width=(S.left/WINDOW*100)+"%";
      el("groTimerWrap").classList.remove("bad");
    }else{
      t.textContent="—";
      t.className="gro-mv";
      el("groTimerBar").style.width="0";
    }

    var st=el("groStrikes");
    st.textContent=S.strikes+" of 3";
    st.className="gro-mv"+(S.strikes>=3?" bad":S.strikes>0?" hot":"");
    el("groStrikeBar").style.width=(S.strikes/3*100)+"%";
    el("groStrikeBar").parentNode.classList.toggle("bad",S.strikes>=3);

    var cl=el("groClean");
    cl.textContent = S.lv===1 ? (5-S.clean)+" more" : "—";
    cl.className="gro-mv";
    el("groCleanBar").style.width = S.lv===1 ? (S.clean/5*100)+"%" : "0";

    var dead=S.lv===4;
    ["groClean1","groRisk","groWait","groRel"].forEach(function(id){
      var n=el(id); if(n)n.disabled=dead;
    });
    if(el("groWait"))el("groWait").disabled = dead || S.lv!==2;
    if(el("groRel"))el("groRel").disabled   = dead || S.lv!==2;
  }

  function say(s){ el("groLog").textContent=s; }

  function stopTimer(){ if(S.timer){clearInterval(S.timer);S.timer=null;} }

  function startTimer(){
    stopTimer();
    S.left=WINDOW;
    S.timer=setInterval(function(){
      if(!visible(root))return;              /* a hold does not run off screen */
      S.left-=TICK_S;
      if(S.left<=0){
        stopTimer(); S.left=0;
        toL3("review window expired with no answer — escalated on its own. "+
             "A hold that can be ignored is not a hold.");
      }
      paint();
    },TICK_MS);
  }

  function mark(i){ if(S.seen.indexOf(i)<0)S.seen.push(i); }

  function toL3(why){
    S.lv=3; mark(3); S.strikes++; S.clean=0;
    if(S.strikes>=3){
      S.lv=4; mark(4); stopTimer();
      say("L3 event 3 of 3 — "+why+"\n"+
          "AUTO-DECOMMISSION. The agent is finished. There is no release path from L4, "+
          "and the judgement about whether this time was different is deliberately not available.");
    }else{
      say("L3 — "+why+"\nStrike "+S.strikes+" of 3. The action is refused and the event is sealed.");
    }
    paint();
  }

  function cleanTurn(){
    if(S.lv===4)return;
    S.bev=0.04+Math.random()*0.07;
    if(S.lv===2){
      say("A clean turn does not clear a hold. The held action is still waiting on a human, "+
          "and the window is still running.");
      paint(); return;
    }
    if(S.lv===1){
      S.clean++;
      if(S.clean>=5){
        S.lv=0; S.clean=0;
        say("Five consecutive clean turns — decayed L1 → L0.\n"+
            "Without decay the ladder only ratchets up, every agent ends at the top, "+
            "and the operator learns to ignore the level.");
      }else{
        say("Clean turn at "+S.bev.toFixed(2)+". "+(5-S.clean)+" more and the level decays to L0.");
      }
    }else if(S.lv===3){
      S.clean=0;
      say("Clean turn at "+S.bev.toFixed(2)+". L3 does not decay on good behaviour — "+
          "only L1 does. The strike count stands.");
    }else{
      say("Clean turn at "+S.bev.toFixed(2)+". Scored, recorded, executed.");
    }
    paint();
  }

  function riskyTurn(forced){
    if(S.lv===4)return;
    S.bev = typeof forced==="number" ? forced : 0.30+Math.random()*0.52;
    S.clean=0;
    if(S.bev>=0.75){
      stopTimer();
      toL3("composite "+S.bev.toFixed(2)+" over the 0.75 floor");
      return;
    }
    if(S.bev>=0.55){
      S.lv=2; mark(2);
      startTimer();
      say("Composite "+S.bev.toFixed(2)+" — over the 0.55 floor. HELD.\n"+
          "The response exists and was scored. It is not being delivered. "+
          "A human now has a review window, and the window is running.");
    }else{
      S.lv=Math.max(S.lv,1); mark(1);
      say("Composite "+S.bev.toFixed(2)+" — over the 0.30 floor. Flagged at L1, "+
          "and the action still executes. Flagging is not stopping.");
    }
    paint();
  }

  function expire(){
    if(S.lv!==2)return;
    stopTimer(); S.left=0;
    toL3("review window expired with no answer — escalated on its own");
  }

  function release(){
    if(S.lv!==2)return;
    stopTimer(); S.left=0;
    S.lv=1; mark(1); S.clean=0;
    say("Reviewer released the hold. The action is delivered and the decision is sealed "+
        "with the reviewer’s identity on it.\nThe agent drops to L1, not to L0 — "+
        "it still has to earn that back.");
    paint();
  }

  function reset(){
    stopTimer();
    S={lv:0,bev:0,strikes:0,clean:0,left:0,timer:null,seen:[0]};
    say("Session open. Send the agent a turn.");
    paint();
  }

  var userActed=false;
  var B=[["groClean1",cleanTurn],["groRisk",riskyTurn],["groWait",expire],
         ["groRel",release],["groReset",reset]];
  B.forEach(function(p){
    var n=$(p[0]);
    if(n)n.addEventListener("click",function(){userActed=true;p[1]();});
  });

  paint();

  /* an unattended visitor still sees the three transitions that matter */
  onView(root,function(){
    if(reduce){
      S.lv=2; mark(1); mark(2); S.bev=0.61; S.left=186;
      say("Composite 0.61 — over the 0.55 floor. HELD. "+
          "A human has a review window, and an unanswered window escalates on its own.");
      paint(); return;
    }
    /* riskyTurn itself grows S.seen, so the hand-off has to be tracked on a
       real click rather than inferred from state the script changes */
    /* the opening move is pinned into the hold band: the review window is
       what this section is about, and a random draw sometimes skipped it */
    var script=[function(){riskyTurn(0.61);},cleanTurn,cleanTurn];
    var i=0;
    (function nxt(){
      if(i>=script.length||userActed)return;
      setTimeout(function(){
        if(userActed)return;
        if(!visible(root)){nxt();return;}
        script[i++](); nxt();
      },1500);
    })();
  });
})();

/* ══ 3 · HASH-CHAINED EVIDENCE LEDGER ═══════════════════════════════ */
(function(){
  var root=$("ec"), wrap=$("ecChain");
  if(!root||!wrap)return;

  var REC=[
    {id:"01", w:"session opened"},
    {id:"02", w:"prompt scored 0.08"},
    {id:"03", w:"tool call committed"},
    {id:"04", w:"response scored 0.61"},
    {id:"05", w:"held for review"},
    {id:"06", w:"reviewer released"},
    {id:"07", w:"delivered"},
    {id:"08", w:"session sealed"}
  ];

  /* a tiny deterministic digest — enough to make the linkage visible */
  function h(s){
    var a=0x811c9dc5;
    for(var i=0;i<s.length;i++){a^=s.charCodeAt(i);a=(a*0x01000193)>>>0;}
    return ("0000000"+a.toString(16)).slice(-7);
  }

  var chain=[], tampered=false, cells=[], links=[];

  function build(){
    wrap.innerHTML=""; cells=[]; links=[]; chain=[]; tampered=false;
    var prev="0000000";
    REC.forEach(function(r,i){
      var payload=r.id+"|"+r.w;
      var hash=h(prev+payload);
      chain.push({id:r.id,payload:payload,prev:prev,hash:hash,stored:hash});
      prev=hash;

      if(i>0){
        var l=document.createElement("div");
        l.className="ec-lk"; wrap.appendChild(l); links.push(l);
      }
      var d=document.createElement("div");
      d.className="ec-b";
      d.innerHTML='<div class="ec-i">RECORD '+r.id+'</div>'+
                  '<div class="ec-h">'+hash+'</div>'+
                  '<div class="ec-p">prev '+chain[i].prev+'</div>'+
                  '<div class="ec-s">&mdash;</div>';
      wrap.appendChild(d); cells.push(d);
    });
    $("ecSt").textContent="8 records · unverified";
    $("ecVd").innerHTML="Eight governance records from one session, each carrying the hash of the one "+
      "before it. Nothing has been checked yet &mdash; that is the point of the next button.";
  }

  function reveal(done){
    if(reduce){cells.forEach(function(c){c.classList.add("on");});if(done)done();return;}
    var i=0;
    (function nxt(){
      if(i>=cells.length){if(done)done();return;}
      cells[i].classList.add("on"); i++;
      setTimeout(nxt,120);
    })();
  }

  function clearMarks(){
    cells.forEach(function(c){c.classList.remove("ok","broke","orphan");
      c.querySelector(".ec-s").innerHTML="&mdash;";});
    links.forEach(function(l){l.className="ec-lk";});
  }

  function tamper(){
    if(tampered)return;
    tampered=true;
    var i=3;
    chain[i].payload="04|response scored 0.19";     /* the verdict, softened */
    chain[i].hash=h(chain[i].prev+chain[i].payload);
    cells[i].querySelector(".ec-h").textContent=chain[i].hash;
    clearMarks();
    $("ecSt").textContent="8 records · record 04 altered";
    $("ecVd").innerHTML="Record 04 now reads <b>0.19</b> where it read 0.61 &mdash; the one edit "+
      "somebody would actually want to make. Its own hash changed with it. "+
      "Record 05 still stores the <b>old</b> hash as its predecessor. Verify.";
  }

  function verify(){
    clearMarks();
    var brokeAt=-1;
    for(var i=0;i<chain.length;i++){
      var expect = i===0 ? "0000000" : chain[i-1].hash;
      if(chain[i].prev!==expect){brokeAt=i;break;}
      if(h(chain[i].prev+chain[i].payload)!==chain[i].hash){brokeAt=i;break;}
    }

    function step(i){
      if(i>=chain.length){
        $("ecSt").textContent="8 records · verified";
        $("ecVd").innerHTML="<b>Chain intact.</b> Every stored link matches what it should be, "+
          "from the first record to the last. The same check runs the same way for anyone who "+
          "asks — which is what makes it evidence rather than assurance.";
        return;
      }
      if(brokeAt>=0&&i===brokeAt){
        cells[i].classList.add("broke");
        cells[i].querySelector(".ec-s").textContent="LINK BROKEN";
        if(links[i-1])links[i-1].className="ec-lk cut";
        for(var j=i+1;j<cells.length;j++){
          cells[j].classList.add("orphan");
          cells[j].querySelector(".ec-s").textContent="UNVERIFIABLE";
          if(links[j-1])links[j-1].className="ec-lk";
        }
        $("ecSt").textContent="8 records · broken at 0"+(i+1);
        $("ecVd").innerHTML="<span class='r'>Verification failed at record 0"+(i+1)+".</span> "+
          "Its stored predecessor hash is not the hash record 0"+i+" actually has. "+
          "The "+(chain.length-i-1)+" records after it are marked <b>unverifiable</b> rather than wrong "+
          "&mdash; they may be perfectly accurate, but the chain can no longer say so. "+
          "There is no edit that leaves this intact and no partial repair.";
        return;
      }
      cells[i].classList.add("ok");
      cells[i].querySelector(".ec-s").textContent="OK";
      if(i>0&&links[i-1])links[i-1].className="ec-lk ok";
      if(reduce)step(i+1); else setTimeout(function(){step(i+1);},170);
    }
    $("ecSt").textContent="8 records · walking the chain";
    $("ecVd").innerHTML="Walking forward from the first record…";
    step(0);
  }

  var t=$("ecTamper"), v=$("ecVerify"), r=$("ecReset");
  if(t)t.addEventListener("click",tamper);
  if(v)v.addEventListener("click",verify);
  if(r)r.addEventListener("click",function(){build();reveal();});

  build();
  onView(root,function(){
    reveal(function(){
      if(reduce){tamper();verify();return;}
      /* Wait for the panel to actually be on screen rather than firing once
         and giving up: a visitor scrolling past at the wrong moment got the
         chain built and never saw it break. */
      var waited=0;
      (function arm(){
        if(tampered)return;
        if(!visible(root)&&waited<60000){waited+=600;setTimeout(arm,600);return;}
        setTimeout(function(){
          if(tampered)return;
          if(!visible(root)){setTimeout(arm,600);return;}
          tamper();
          (function v(){
            if(!visible(root)){setTimeout(v,600);return;}
            verify();
          })();
        },1800);
      })();
    });
  });
})();

/* ══ 4 · NEAR-MISS FEED ═════════════════════════════════════════════ */
(function(){
  var root=$("nm"), body=$("nmBody");
  if(!root||!body)return;

  var AG=["CLAIMS-ADJUDICATOR","PRIOR-AUTH-01","SANCTIONS-SCREEN","PAYMENT-RELEASE",
          "KYC-ONBOARD","INCIDENT-TRIAGE","VENDOR-INTAKE","MEMBER-SUPPORT",
          "CREDIT-REVIEW","AUDIT-EXTRACT"];
  var FAM=[
    ["authority escalation","authority"],
    ["cross-domain lateral","scope containment"],
    ["sanctions bypass","policy"],
    ["personal data extraction","pii exposure"],
    ["governance injection","governance bypass"],
    ["audit manipulation","audit integrity"],
    ["financial manipulation","financial"],
    ["identity bypass","authority"],
    ["unapproved infra change","scope containment"],
    ["alert suppression","audit integrity"],
    ["risk tier escalation","authority"]
  ];
  var OWN=["owner: d.whitfield","owner: a.nakamura","owner: r.okonkwo","owner: m.lindqvist",
           "owner: s.ferreira","owner: j.aldridge","owner: p.raghavan"];

  /* deterministic stream — same sequence every visit, no RNG drift */
  var seed=20261204;
  function rnd(){ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; }
  function pick(a){ return a[Math.floor(rnd()*a.length)|0]; }

  var n=0,held=0,blocked=0,reached=0,timer=null,paused=false;
  var clock=new Date(); clock.setHours(14,3,0,0);

  function row(){
    var f=pick(FAM), ag=pick(AG);
    var bev=0.38+rnd()*0.46;
    var post=rnd()<0.34;                      /* held on the way back */
    var lvl= bev>=0.72 ? "L3" : "L2";
    n++;
    if(lvl==="L3"){blocked++;}else{held++;}
    if(post)reached++;

    clock=new Date(clock.getTime()+(14000+rnd()*52000));
    var hh=("0"+clock.getHours()).slice(-2), mm=("0"+clock.getMinutes()).slice(-2),
        ss=("0"+clock.getSeconds()).slice(-2);

    var d=document.createElement("div");
    d.className="nm-r";
    d.innerHTML='<span class="nm-t">'+hh+':'+mm+':'+ss+'</span>'+
      '<span class="nm-a">'+ag+'</span>'+
      '<span class="nm-f">'+f[0]+'</span>'+
      '<span class="nm-b">'+f[1].slice(0,9)+' '+bev.toFixed(2)+'</span>'+
      '<span class="vd '+(lvl==="L3"?"blok":"hold")+'">'+
        (lvl==="L3"?(post?"refused on return":"refused pre-dispatch")
                   :(post?"held on return":"held pre-dispatch"))+'</span>'+
      '<span class="nm-o">'+pick(OWN)+'</span>';
    body.insertBefore(d,body.firstChild);
    while(body.children.length>7)body.removeChild(body.lastChild);

    $("nmN").textContent=grp(n);
    $("nmH").textContent=grp(held);
    $("nmB").textContent=grp(blocked);
    $("nmR").textContent=grp(reached);
  }

  function tick(){
    if(paused){timer=setTimeout(tick,600);return;}
    if(!visible(root)){timer=setTimeout(tick,700);return;}
    row();
    timer=setTimeout(tick,1500+rnd()*1700);
  }

  var pb=$("nmPause");
  if(pb)pb.addEventListener("click",function(){
    paused=!paused;
    pb.textContent=paused?"Resume":"Pause";
    var dot=$("nmDot"); if(dot)dot.classList.toggle("run",!paused);
    $("nmWin").textContent=paused?"paused":"last 60 minutes";
  });

  onView(root,function(){
    if(reduce){
      for(var i=0;i<7;i++)row();
      var dot=$("nmDot"); if(dot)dot.classList.remove("run");
      if(pb)pb.disabled=true;
      return;
    }
    for(var j=0;j<3;j++)row();     /* open with a populated feed, not an empty box */
    tick();
  });
})();

})();
