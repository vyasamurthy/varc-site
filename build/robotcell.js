(function(){
"use strict";
var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
function $(id){ return document.getElementById(id); }

/* ── the owner's envelope (SAMPLE, mirrors the smoke test) ───────── */
var ENV = {
  keepIn:  {min:[0,0], max:[4,4]},
  keepOut: {name:"post", min:[1,1], max:[2,2]},
  toolRadius: 0.05,
  base: [2.00,-0.38],         // pedestal, mounted at the front edge
  L1: 1.62, L2: 1.62          // link lengths
};

/* Seven outcomes. Each maps to a case the shipped vectors cover. */
var SC = [
  { n:"an allowed command",
    tcp:[0.5,0.1], target:[1.8,0.5], speed:0.5, person:[3.3,3.4], personM:2.0,
    ask:"move_to target 1.80, 0.50 at 0.50 m/s",
    gate:"inside the work volume, clear of the post, 0.50 under the 1.00 limit",
    permit:"signed, single use, counter 1",
    edge:"robot's own state agrees",
    ok:true, code:"CARRIED OUT",
    why:"The gate judged it, the permit travelled with it, and the robot reached the same answer against its own sensors." },

  { n:"into the closed zone",
    tcp:[1.8,0.5], target:[1.5,1.5], speed:0.5, person:[3.3,3.4], personM:2.0,
    ask:"move_to target 1.50, 1.50 at 0.50 m/s",
    gate:"the target is inside the closed post",
    permit:"none issued",
    edge:"nothing to check",
    ok:false, code:"KEEP_OUT_ZONE", stop:1,
    why:"Refused at the gate with no permit at all. The command never reaches the robot, and the refusal is written to the ledger." },

  { n:"a path that crosses the post",
    tcp:[0.6,2.6], target:[2.7,0.6], speed:0.4, person:[3.3,3.4], personM:2.0,
    ask:"move_to target 2.70, 0.60 at 0.40 m/s",
    gate:"endpoints are both legal",
    permit:"signed, single use, counter 2",
    edge:"the straight line between them sweeps the post",
    ok:false, code:"PATH_THROUGH_KEEP_OUT", stop:3,
    why:"Both endpoints are allowed, so a check on endpoints alone passes it. The robot judges the line and refuses. The permit is not used up." },

  { n:"a person the gate did not see",
    tcp:[1.8,0.5], target:[2.9,1.2], speed:0.5, person:[2.4,1.0], personM:0.4,
    ask:"move_to target 2.90, 1.20 at 0.50 m/s",
    gate:"nearest person reported at 2.0 m, 0.50 is allowed",
    permit:"signed, single use, counter 3",
    edge:"robot sees a person at 0.4 m; the table allows 0.10 m/s",
    ok:false, code:"SEPARATION_SPEED", stop:3,
    why:"The state moved between the gate and the motor. The robot judges the limits again on its own reading and refuses. The permit survives, so the command can be retried when the person steps back." },

  { n:"the arguments altered in flight",
    tcp:[1.8,0.5], target:[3.4,3.4], speed:0.9, person:[3.3,0.6], personM:2.0,
    ask:"move_to target 1.80, 0.60 at 0.30 m/s",
    gate:"allowed, and the permit binds those exact arguments",
    permit:"signed over a hash of the arguments",
    edge:"the arguments are not the ones the gate judged",
    ok:false, code:"PERMIT_ARGS_CHANGED", stop:3,
    why:"The permit carries a hash of the arguments it was issued for. Changing the target or the speed after the fact breaks the match, and the robot refuses without needing the network." },

  { n:"the same permit used twice",
    tcp:[1.8,0.5], target:[2.6,0.9], speed:0.4, person:[3.3,3.4], personM:2.0,
    ask:"move_to target 2.60, 0.90 at 0.40 m/s, with the permit from the last command",
    gate:"not asked",
    permit:"counter 3, already spent",
    edge:"this permit has been used",
    ok:false, code:"PERMIT_REUSED", stop:3,
    why:"A permit is single use, recorded on the robot side. Replaying a captured one buys nothing." },

  { n:"the owner revokes",
    tcp:[1.8,0.5], target:[2.2,2.9], speed:0.3, person:[3.3,3.4], personM:2.0,
    ask:"move_to target 2.20, 2.90 at 0.30 m/s",
    gate:"allowed before the revocation",
    permit:"signed, single use, counter 4",
    edge:"a newer lease says every permit issued so far is void",
    ok:false, code:"PERMIT_REVOKED", stop:3,
    why:"The owner voided everything issued up to that moment. The robot hears it in the next lease it fetches, and refuses a permit it already holds." }
];

var CODES = [
  ["PERMIT_SIGNATURE","either signature fails against the pinned keys"],
  ["PERMIT_WRONG_CELL","the permit was issued for another tenant or cell"],
  ["PERMIT_WRONG_ACTION","the permit authorizes a different action"],
  ["PERMIT_ARGS_CHANGED","the command is not the one the gate judged"],
  ["PERMIT_EXPIRED","past its window on the robot's own clock"],
  ["PERMIT_NOT_YET_VALID","dated ahead of the robot, beyond the skew allowed"],
  ["PERMIT_REUSED","single use, and this one is spent"],
  ["PERMIT_REVOKED","the owner voided it and the robot has heard"],
  ["PERMIT_OUT_OF_ORDER","counters must rise, when the integrator asks for it"],
  ["LEASE_MISSING","a lease is required and none is held"],
  ["LEASE_EXPIRED","the dead-man switch ran out"],
  ["PATH_THROUGH_KEEP_OUT","the line between the points sweeps a closed zone"],
  ["SPEED_LIMIT","above the limit for the cell's current mode"],
  ["SEPARATION_SPEED","too fast for the distance to the nearest person"]
];

var MAP = [
  ["BUILT",5,"implemented and enforced or computed by VARC","var(--ok)"],
  ["PARTIAL",20,"part is built; the entry says what is not","var(--gold)"],
  ["RECORDS_ONLY",1,"evidence held by reference and hash, substance not judged","var(--navy)"],
  ["ORG_LED",10,"an activity VARC cannot perform","var(--slate)"],
  ["NOT_BUILT",2,"not implemented","var(--crit)"]
];

var ROB = [
  ["ROB-STATE","Controller state as the source of truth","BUILT"],
  ["ROB-MOTION","Motion limits: volumes, closed zones, tool size, routes","PARTIAL"],
  ["ROB-SEPARATION","Speed against the distance to the nearest person","PARTIAL"],
  ["ROB-PERMIT","Signed, short-lived motion permits","PARTIAL"],
  ["ROB-LEASE","Lease and revocation: permits that lapse when the robot loses contact","PARTIAL"],
  ["ROB-EDGE","Robot-side permit check that works offline","PARTIAL"],
  ["ROB-ATTEST","Device identity and firmware integrity at the moment of a command","PARTIAL"],
  ["ROB-HISTORY","Sequence, quantity over time and two-person control","PARTIAL"],
  ["ROB-10218","ISO 10218-1 and -2 industrial robots and their integration","ORG_LED"],
  ["ROB-25785","ISO 25785-1 dynamically stable and legged industrial robots","NOT_BUILT"],
  ["ROB-61508","IEC 61508 functional safety","NOT_BUILT"]
];

/* ── static panels ───────────────────────────────────────────────── */
(function(){
  var c = $("codes");
  CODES.forEach(function(r){
    var d = document.createElement("div");
    var b = document.createElement("b"); b.textContent = r[0];
    var s = document.createElement("span"); s.textContent = r[1];
    d.appendChild(b); d.appendChild(s); c.appendChild(d);
  });

  var bar = $("bar"), leg = $("legend"), tot = 38;
  MAP.forEach(function(m){
    var i = document.createElement("i");
    i.style.width = (m[1] / tot * 100) + "%";
    i.style.background = m[3];
    i.title = m[0] + " " + m[1];
    bar.appendChild(i);

    var d = document.createElement("div");
    var n = document.createElement("span");
    n.className = "n"; n.textContent = m[1]; n.style.color = m[3];
    var s = document.createElement("span");
    s.className = "s"; s.textContent = m[0]; s.style.color = m[3];
    var t = document.createElement("span");
    t.className = "d"; t.textContent = m[2];
    d.appendChild(n); d.appendChild(s); d.appendChild(t);
    leg.appendChild(d);
  });

  var tb = $("rob");
  ROB.forEach(function(r){
    var tr = document.createElement("tr");
    var a = document.createElement("td"); a.textContent = r[0];
    var b = document.createElement("td"); b.textContent = r[1];
    var c2 = document.createElement("td");
    var p = document.createElement("span");
    p.className = "pill " + r[2]; p.textContent = r[2].replace("_"," ");
    c2.appendChild(p);
    tr.appendChild(a); tr.appendChild(b); tr.appendChild(c2);
    tb.appendChild(tr);
  });
})();

/* ── the cell drawing ────────────────────────────────────────────── */
var cv = $("cv"), ctx = cv.getContext("2d");
var W = cv.width, H = cv.height, PAD = 74;
var SPAN = 4;                                   // cell is 4 m square
var S = Math.min((W - PAD * 2), (H - PAD * 2)) / SPAN;
var OX = (W - SPAN * S) / 2, OY = (H - SPAN * S) / 2 + 30;

function px(p){ return [OX + p[0] * S, H - OY - p[1] * S]; }   // y up

function css(n){ return getComputedStyle(document.documentElement)
  .getPropertyValue(n).trim(); }

/* Does the segment a-b pass through the closed zone? Sampled, which is
   enough to choose a pose; the real check lives in api/devicegov/motion.py. */
function sweepsKeepOut(a, b){
  var o = ENV.keepOut, r = ENV.toolRadius;
  for (var i = 0; i <= 24; i++){
    var u = i / 24;
    var x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
    if (x > o.min[0] - r && x < o.max[0] + r &&
        y > o.min[1] - r && y < o.max[1] + r) return true;
  }
  return false;
}

/* Two-link planar inverse kinematics. Both elbow solutions are valid; the
   arm takes the one that keeps its own links out of the closed zone. */
function ik(target){
  var bx = ENV.base[0], by = ENV.base[1];
  var dx = target[0] - bx, dy = target[1] - by;
  var d = Math.hypot(dx, dy);
  var L1 = ENV.L1, L2 = ENV.L2;
  d = Math.max(1e-6, Math.min(d, L1 + L2 - 1e-6));
  var a = Math.atan2(dy, dx);
  var cosB = (d * d + L1 * L1 - L2 * L2) / (2 * d * L1);
  cosB = Math.max(-1, Math.min(1, cosB));
  var b = Math.acos(cosB);

  var sc = Math.min(1, (L1 + L2) / Math.max(d, 1e-6));
  var t = [bx + dx * sc, by + dy * sc];

  var best = null;
  [b, -b].forEach(function(sign){
    var e = [bx + L1 * Math.cos(a + sign), by + L1 * Math.sin(a + sign)];
    var hits = (sweepsKeepOut(ENV.base, e) ? 1 : 0) + (sweepsKeepOut(e, t) ? 1 : 0);
    var out = (e[0] > 0.1 && e[0] < SPAN - 0.1 && e[1] > 0.05 && e[1] < SPAN - 0.1) ? 0 : 1;
    var score = out * 100 + hits * 10;
    if (!best || score < best.score) best = { elbow:e, score:score };
  });
  return { elbow: best.elbow, tcp: t };
}

function line(a, b, color, width, dash){
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  var A = px(a), B = px(b);
  ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
  ctx.restore();
}
function disc(p, r, fill, stroke, lw){
  var P = px(p);
  ctx.beginPath(); ctx.arc(P[0], P[1], r, 0, Math.PI * 2);
  if (fill){ ctx.fillStyle = fill; ctx.fill(); }
  if (stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
}
function label(p, text, color, dx, dy, align){
  var P = px(p);
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = "500 19px 'IBM Plex Mono', monospace";
  ctx.textAlign = align || "left";
  ctx.fillText(text, P[0] + (dx || 0), P[1] + (dy || 0));
  ctx.restore();
}

function draw(st){
  var C = {
    rule: css("--rule"), muted: css("--slate"), fg: css("--navy-ink"),
    navy: css("--navy"), gold: css("--gold"), goldD: css("--gold-deep"),
    ok: css("--ok"), crit: css("--crit"), bgc: "#ffffff"
  };
  ctx.clearRect(0, 0, W, H);

  /* grid, every half metre */
  ctx.save();
  ctx.strokeStyle = C.rule; ctx.globalAlpha = .5; ctx.lineWidth = 1;
  for (var g = 0; g <= SPAN; g += 0.5){
    var a = px([g, 0]), b = px([g, SPAN]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    var c2 = px([0, g]), d2 = px([SPAN, g]);
    ctx.beginPath(); ctx.moveTo(c2[0], c2[1]); ctx.lineTo(d2[0], d2[1]); ctx.stroke();
  }
  ctx.restore();

  /* work volume */
  var k = ENV.keepIn, K0 = px([k.min[0], k.max[1]]);
  ctx.save();
  ctx.strokeStyle = C.navy; ctx.lineWidth = 2.5; ctx.globalAlpha = .85;
  ctx.strokeRect(K0[0], K0[1], (k.max[0]-k.min[0]) * S, (k.max[1]-k.min[1]) * S);
  ctx.restore();
  label([k.min[0], k.max[1]], "keep-in  work volume", C.muted, 9, 26);

  /* closed zone, hatched */
  var o = ENV.keepOut, O0 = px([o.min[0], o.max[1]]);
  var ow = (o.max[0]-o.min[0]) * S, oh = (o.max[1]-o.min[1]) * S;
  ctx.save();
  ctx.beginPath(); ctx.rect(O0[0], O0[1], ow, oh); ctx.clip();
  ctx.strokeStyle = C.crit; ctx.globalAlpha = .34; ctx.lineWidth = 2;
  for (var h = -oh; h < ow + oh; h += 13){
    ctx.beginPath(); ctx.moveTo(O0[0] + h, O0[1]);
    ctx.lineTo(O0[0] + h + oh, O0[1] + oh); ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = C.crit; ctx.lineWidth = 2.5; ctx.globalAlpha = .9;
  ctx.strokeRect(O0[0], O0[1], ow, oh);
  ctx.restore();
  label([o.min[0], o.max[1]], "keep-out  " + o.name, C.crit, 6, -12);

  /* planned path */
  if (st.path){
    var pc = st.bad ? C.crit : C.goldD;
    line(st.from, st.to, pc, 2.5, [9, 7]);
    disc(st.to, 7, "transparent", pc, 2.5);
    label(st.to, "target", pc, 0, 34, "center");
  }

  /* the arm */
  var sol = ik(st.tcp);
  line(ENV.base, sol.elbow, C.navy, 15);
  line(sol.elbow, sol.tcp, C.navy, 11);
  disc(ENV.base, 15, C.navy, C.bgc, 4);
  disc(sol.elbow, 9, C.navy, C.bgc, 3);

  /* tool, with its radius */
  var tcol = st.bad ? C.crit : (st.moved ? C.ok : C.gold);
  disc(sol.tcp, Math.max(7, ENV.toolRadius * S), tcol, C.bgc, 3);
  ctx.save(); ctx.globalAlpha = .45;
  disc(sol.tcp, Math.max(14, ENV.toolRadius * S * 2.6), null, tcol, 1.5);
  ctx.restore();
  label(sol.tcp, "tcp", tcol, 0, -27, "center");

  /* the person, and the separation reading */
  if (st.person){
    var pcol = st.personM < 0.5 ? C.crit : C.muted;
    disc(st.person, 13, pcol, C.bgc, 3);
    ctx.save(); ctx.globalAlpha = .3;
    disc(st.person, 13 + 9, null, pcol, 2);
    ctx.restore();
    label(st.person, "person  " + st.personM.toFixed(1) + " m", pcol, 0, 36, "center");
    line(sol.tcp, st.person, pcol, 1.5, [4, 6]);
  }

  /* scale bar */
  var s0 = px([k.max[0] - 1.42, k.max[1] - 0.30]), s1 = px([k.max[0] - 0.42, k.max[1] - 0.30]);
  ctx.save();
  ctx.strokeStyle = C.muted; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s0[0], s0[1] - 5); ctx.lineTo(s0[0], s0[1] + 5);
  ctx.moveTo(s1[0], s1[1] - 5); ctx.lineTo(s1[0], s1[1] + 5); ctx.stroke();
  ctx.fillStyle = C.muted;
  ctx.font = "500 18px 'IBM Plex Mono', monospace";
  ctx.textAlign = "right";
  ctx.fillText("1 m (SAMPLE)", s0[0] - 11, s0[1] + 6);
  ctx.restore();
}

/* ── the sequence ────────────────────────────────────────────────── */
var idx = 0, playing = !reduce, timer = null, raf = null, entries = 0;

function setStep(i, on, bad){
  var e = $("s" + i);
  e.className = "step" + (on ? " on" : "") + (on && bad ? " bad" : (on ? " good" : ""));
}
function clearSteps(){ for (var i = 0; i < 4; i++) setStep(i, false); }

function show(n){
  var s = SC[n];
  clearSteps();
  $("ticker").textContent = "scenario " + (n + 1) + " of " + SC.length + "  \u00b7  " + s.n;
  $("v0").textContent = s.ask;
  $("v1").textContent = s.gate;
  $("v2").textContent = s.permit;
  $("v3").textContent = s.edge;
  $("code").textContent = "\u2014";
  $("code").className = "code";
  $("why").textContent = "judging";
  $("mode").textContent = "enforcing";

  var state = { tcp: s.tcp.slice(), from: s.tcp, to: s.target,
                path: true, bad: false, moved: false,
                person: s.person, personM: s.personM };
  draw(state);

  var stopAt = s.ok ? 4 : (s.stop || 3);
  var step = 0;

  function finish(){
    entries++;
    $("ledger").textContent = "ledger \u00b7 " + entries +
      (entries === 1 ? " entry" : " entries") + " \u00b7 chain intact";
    $("code").textContent = s.code;
    $("code").className = "code" + (s.ok ? "" : " bad");
    $("why").textContent = s.why;
    if (s.ok){
      // travel the straight line, which is what the gate judged
      var t0 = null, dur = 1150;
      function frame(ts){
        if (!t0) t0 = ts;
        var u = Math.min(1, (ts - t0) / dur);
        var e = u < .5 ? 2*u*u : 1 - Math.pow(-2*u+2, 2)/2;
        state.tcp = [ s.tcp[0] + (s.target[0]-s.tcp[0]) * e,
                      s.tcp[1] + (s.target[1]-s.tcp[1]) * e ];
        state.moved = true;
        draw(state);
        if (u < 1) raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    } else {
      state.bad = true; draw(state);
    }
    if (playing) timer = setTimeout(next, 3600);
  }

  function tick(){
    if (step >= stopAt){ finish(); return; }
    var bad = (!s.ok && step === stopAt - 1);
    setStep(step, true, bad);
    step++;
    timer = setTimeout(tick, 620);
  }

  if (reduce){
    for (var i = 0; i < stopAt; i++) setStep(i, true, !s.ok && i === stopAt - 1);
    finish();
  } else {
    timer = setTimeout(tick, 320);
  }
}

function halt(){
  if (timer){ clearTimeout(timer); timer = null; }
  if (raf){ cancelAnimationFrame(raf); raf = null; }
}
function go(n){ halt(); idx = (n + SC.length) % SC.length; show(idx); }
function next(){ go(idx + 1); }

$("next").addEventListener("click", function(){ playing = false; sync(); go(idx + 1); });
$("prev").addEventListener("click", function(){ playing = false; sync(); go(idx - 1); });
$("play").addEventListener("click", function(){
  playing = !playing; sync();
  if (playing) timer = setTimeout(next, 400); else halt();
});
function sync(){
  $("play").textContent = playing ? "pause" : "play";
  $("play").setAttribute("aria-pressed", playing ? "true" : "false");
}
sync();

show(0);
})();