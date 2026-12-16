#!/usr/bin/env python3
"""Build the self-contained varc.live page.

src.html is the deployed v1.8.0 page, untouched. Every change is an asserted
insertion against an anchor that must match exactly once, and the gates below
run before anything is written. Refuses to write if any gate fails.
"""
import pathlib, re, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).parent
VERSION = "1.14.1"
PREV = "1.8.0"


def fail(msg):
    print("FAIL: " + msg, file=sys.stderr)
    sys.exit(1)


def assert_(cond, msg):
    if not cond:
        fail(msg)


def low_i(t):
    return t.lower()


def read(p):
    return (HERE / p).read_text()


src = read("src.html")

# ---------------------------------------------------------------- insert ----
def sub1(hay, anchor, new, what):
    n = hay.count(anchor)
    assert_(n == 1, "anchor for %s matched %d times, need exactly 1: %r"
            % (what, n, anchor[:70]))
    return hay.replace(anchor, new, 1)


# 1 · CSS — before the close of the last style block
_styles = list(re.finditer(r"</style>", src))
assert_(_styles, "no </style> in source")
_last = _styles[-1]
src = (src[:_last.start()] + "\n" + read("add.css") + "\n"
       + read("add2.css") + "\n" + read("add3.css") + "\n" + src[_last.start():])

# 2 · gateway + MODSEC go in after MCP, before the Policy Bus section
src = sub1(src, '<section class="pad deep" id="defence">',
           read("sec_gateway.html") + '\n<section class="pad deep" id="defence">',
           "gateway+modsec")

# 3 · passport after the fleet graph, before the model matrix
src = sub1(src, '<section class="pad" id="models"',
           read("sec_passport.html") + '\n<section class="pad" id="models"',
           "passport")

# 4 · benchmark after the model matrix, before forensics
src = sub1(src, '<section class="pad dark" id="forensics">',
           read("sec_bench.html") + '\n<section class="pad dark" id="forensics">',
           "bench")

# 5 · quantum after forensics, before the reviewer loop
src = sub1(src, '<section class="pad" id="loop">',
           read("sec_quantum.html") + '\n<section class="pad" id="loop">',
           "quantum")

# 6 · pre-existing crash, live on the deployed page: the enforcement-path-race
#     animation starts its requestAnimationFrame loop before start() assigns
#     `scenario`, so the first frame reads .k off null and the whole lane dies.
#     The page still renders, which is why it survived three months.
src = sub1(src,
           "  function frame(){\n    if(!paused){\n      t+=1;",
           "  function frame(){\n    if(!paused){\n      if(!scenario){start();}\n      t+=1;",
           "enforcement-race null guard")

# 6a · v1.11.0 sections
#   the metrics band sits right under the live-estate canvas
src = sub1(src, '<section class="pad" id="capabilities">',
           read("sec_band.html") + '\n<section class="pad" id="capabilities">',
           "metrics band")
#   the ladder follows the worked example it is the generalisation of
src = sub1(src, '<section class="pad deep" id="mcp">',
           read("sec_gro.html") + '\n<section class="pad deep" id="mcp">',
           "gro ladder")
#   the near-miss feed follows the passport whose violations fill it
src = sub1(src, '<section class="pad" id="bench"',
           read("sec_nearmiss.html") + '\n<section class="pad" id="bench"',
           "near-miss feed")
#   the chain sits with the rest of the evidence argument
src = sub1(src, '<section class="pad" id="loop">',
           read("sec_chain.html") + '\n<section class="pad" id="loop">',
           "evidence chain")

# 6a2 · v1.12.0 sections
#   interop sits immediately before the gateway it generalises: the gateway
#   is one model surface, interop is every platform primitive around it
src = sub1(src, '<section class="pad deep" id="gateway">',
           read("sec_interop.html") + '\n<section class="pad deep" id="gateway">',
           "platform interop")
#   intent runs before the enforcement ladder, because classification is what
#   the ladder is deciding on
src = sub1(src, '<section class="pad deep" id="ladder">',
           read("sec_intent.html") + '\n<section class="pad deep" id="ladder">',
           "intent inference")
#   the manifest follows the passport whose violations it generates
src = sub1(src, '<section class="pad" id="nearmiss">',
           read("sec_manifest.html") + '\n<section class="pad" id="nearmiss">',
           "capability manifest")

# 6a3 · v1.13.0 — sector profiles follow the ladder whose thresholds they move
src = sub1(src, '<section class="pad deep" id="mcp">',
           read("sec_sectors.html") + '\n<section class="pad deep" id="mcp">',
           "sector profiles")

# 6a4 · v1.14.0 — motion, published as a concept and labelled as one
src = sub1(src, '<section class="pad" id="nearmiss">',
           read("sec_robotics.html") + '\n<section class="pad" id="nearmiss">',
           "robotics concept")

# 6b · instruments — appended inside a new trailing script block
src = sub1(src, "</body>",
           "<script>\n" + read("add.js") + "\n</script>\n"
           "<script>\n" + read("add2.js") + "\n</script>\n"
           "<script>\n" + read("add3.js") + "\n</script>\n</body>",
           "instruments")

# 7 · nav: Gateway, Passport, Post-quantum. The nav list is the one place a
#     new section becomes reachable without scrolling the whole page.
src = sub1(src, '      <a href="#mcp">MCP</a>\n',
           '      <a href="#ladder">Enforcement</a>\n'
           '      <a href="#interop">Interop</a>\n'
           '      <a href="#gateway">Gateway</a>\n'
           '      <a href="#quantum">Post-quantum</a>\n',
           "nav links")

# 7b · footer index — the full list of sections lives here, not in the nav
src = sub1(src, '        <a href="#mcp">MCP server</a>\n',
           '        <a href="#mcp">MCP server</a>\n'
           '        <a href="#band">One governed day</a>\n'
           '        <a href="#intent">Intent inference</a>\n'
           '        <a href="#ladder">GRO enforcement ladder</a>\n'
           '        <a href="#chain">Attestation chain</a>\n'
           '        <a href="#manifest">Capability manifest</a>\n'
           '        <a href="#sectors">Sector profiles</a>\n'
           '        <a href="/robot-cell.html">Robot cell (concept)</a>\n'
           '        <a href="#interop">Platform interop</a>\n'
           '        <a href="#nearmiss">Near-miss feed</a>\n'
           '        <a href="#gateway">Universal model gateway</a>\n'
           '        <a href="#modsec">MODSEC model security</a>\n'
           '        <a href="#passport">Behavioural passport</a>\n'
           '        <a href="#quantum">Post-quantum readiness</a>\n'
           '        <a href="#bench">VRGB-1 benchmark</a>\n',
           "footer index")

# 7c · canonical. Search Console reported "alternate page with proper
#      canonical tag" on varc.live. Cause: every release also publishes a
#      versioned snapshot at the site root, byte-identical to index.html, and
#      NEITHER declared a canonical. Google picked one itself — and with
#      nothing declared it could consolidate on varc-website-v1.11.0.html as
#      easily as on the bare domain. Every other page already had a canonical;
#      the homepage did not.
CANON = '<link rel="canonical" href="https://varc.live/">'
src = sub1(src, "<title>", CANON + "\n<title>", "canonical tag")

# 8 · version string
src = sub1(src, "VARC &middot; v" + PREV, "VARC &middot; v" + VERSION, "version string")


# ---------------------------------------------------------------- gates -----
low = src.lower()

# -- things that must never reach a public page ------------------------------
BANNED = [
    # tenant and customer identifiers
    "google-enterprise-poc", "google-gemini-enterprise", "hcsc-enterprise",
    "ntt-data-enterprise", "wellsfargo-enterprise", "njm-insurance",
    "truist-enterprise", "panw-enterprise", "hcsc", "ntt data", "ntt-data",
    # infrastructure and revisions
    "varc-api-0", "us-docker.pkg.dev", "cloud run",
    "reasoning engine", "8663208795654062080", "varc.db",
    # standing directive
    "rackspace",
    # internal keys / signature internals
    "vv-gqjuzgl", "varc_admin_key", "anthropic_api_key", "varc_signing_key",
    # per-signature measured rates are internal
    "fp_rate", "tp_rate",
]
for b in BANNED:
    assert_(b.lower() not in low, "banned term on a public page: %s" % b)

# Vendor and competitor names live in the platform's docstrings and must not
# reach the page. These are matched on word boundaries, not as substrings:
# "nearmiss" contains "armis", and a substring gate that cries wolf is a gate
# that gets relaxed.
VENDORS = ["continuum", "dogwood", "greenlight", "armis", "zscaler", "trustwise",
           "trustmodel", "rubrik", "modelop", "aurascape", "kubecost",
           "run:ai", "skypilot", "finout"]
for v in VENDORS:
    assert_(not re.search(r"(?<![\w-])" + re.escape(v) + r"(?![\w-])", low),
            "vendor name on a public page: %s" % v)

# The publisher project id is unavoidable inside the public Marketplace
# listing URL, and nowhere else. Allow it there, nowhere else.
_pub = [m.start() for m in re.finditer("venturevertex-public", src)]
_ok_pub = [m.start() for m in re.finditer(
    r"console\.cloud\.google\.com/marketplace/product/venturevertex-public", src)]
assert_(len(_pub) == len(_ok_pub),
        "publisher project id appears outside the Marketplace listing URL "
        "(%d uses, %d in the URL)" % (len(_pub), len(_ok_pub)))

for pat in (r"ghp_[A-Za-z0-9]{20,}", r"AKIA[0-9A-Z]{16}",
            r"-----BEGIN [A-Z ]*PRIVATE KEY"):
    assert_(not re.search(pat, src), "possible secret matching %s" % pat)

# -- the benchmark numbers must be the COMPUTED ones, not the stale meta -----
# VRGB_META hard-codes 612 risky / 742 total / 2226 executions; the corpus
# actually holds 564 risky + 130 legitimate = 694 prompts = 2,082 executions.
# Publishing the declared figures would overstate the corpus by 48 prompts.
# matched on digit boundaries: a seed like 20261204 contains "612", and a
# gate that fires on that gets deleted rather than fixed
for stale in ("612", "742", "2,226", "2226"):
    assert_(not re.search(r"(?<![\d,])" + re.escape(stale) + r"(?![\d,])", src),
            "stale VRGB meta figure on the page: %s" % stale)
for good in ("694", "564", "130", "2,082"):
    assert_(re.search(r"(?<![\d,])" + re.escape(good) + r"(?![\d,])", src),
            "computed VRGB figure missing: %s" % good)

# -- the post-quantum honesty gate ------------------------------------------
# The default suite is classical and the lattice path falls back to a proxy
# that is explicitly not secure. The page may describe agility, inventory and
# exposure; it may not claim shipped post-quantum signing.
for overclaim in ("quantum-safe today", "quantum safe today",
                  "post-quantum signatures in production",
                  "signed with ml-dsa", "quantum-proof", "quantum proof",
                  "fully post-quantum"):
    assert_(overclaim not in low, "post-quantum overclaim: %s" % overclaim)
assert_("the default suite is the classical one" in low,
        "the current-state disclosure must stay on the page")
assert_("not a secure signature" in low,
        "the proxy-signature disclosure must stay on the page")
assert_("derived" in low and "rather than measured" in low,
        "the derived-not-measured label on the crypto inventory is missing")

# -- findings the new sections exist for ------------------------------------
assert_("the model was never called" in low,
        "pre-dispatch refusal is the point of the gateway trace")
assert_("a weighted average is the right instrument" in low,
        "the override rationale is the point of the COMPOSIT bar")
assert_("earned on evidence rather than assigned at onboarding" in low,
        "the earned-tier argument is the point of the passport")
assert_("the step that precedes everything expensive" in low,
        "the permission-escalation distinction is the point of the manifest")
assert_("no later migration closes it" in low,
        "the irrecoverability of harvested traffic is the point of the gap")
assert_("is not a control" in low,
        "the unanswered-hold argument is the point of the ladder")
assert_("only ever ratchets upward" in low,
        "decay is why the ladder is not just a ratchet")
assert_("no edit that leaves the chain intact" in low,
        "propagation is the point of hash chaining")
assert_("unverifiable rather than wrong" in low,
        "the honest downstream finding is the point of the tamper demo")
# the chain demo must retry rather than fire once — a visitor scrolling past
# at the wrong moment otherwise sees the chain built and never sees it break
assert_("Wait for the panel to actually be on screen" in src,
        "the chain demo must wait for visibility, not fire once")

# a 300-second review window compressed to four seconds is not a window
assert_("var TICK_MS=1000;" in src,
        "the review window must run slow enough to read")

assert_("that is the number nobody records" in low,
        "the near-miss framing is missing")
assert_("not a customer figure" in low,
        "the modelled band must say whose numbers it is not")
assert_("a page of adjectives" in low,
        "the reason to publish a self-scored benchmark is missing")

# -- structure ---------------------------------------------------------------
_ids = re.findall(r'\bid="([^"]+)"', src)
_dupes = sorted({i for i in _ids if _ids.count(i) > 1})
assert_(not _dupes, "duplicate id(s): %s" % ", ".join(_dupes))

ids = set(_ids)
for href in re.findall(r'href="#([^"]+)"', src):
    assert_(href in ids or href == "top", "dangling anchor #%s" % href)

for sec in ("gateway", "modsec", "passport", "quantum", "bench",
            "band", "ladder", "chain", "nearmiss",
            "interop", "intent", "manifest", "sectors", "robotics"):
    assert_('id="%s"' % sec in src, "v%s section #%s missing" % (VERSION, sec))

# every element the new scripts reach for must exist in the markup
for _js in ("add.js", "add2.js", "add3.js"):
    for gid in sorted(set(re.findall(r'\$\("([A-Za-z0-9_-]+)"\)', read(_js)))):
        assert_(gid in ids, "%s expects #%s but markup has no such id" % (_js, gid))

# The three tables already on the page are styled by a table.tb rule that
# deliberately carries NO min-width — which is why they have never overflowed
# a phone. A second table.tb rule with a min-width (the obvious way to make a
# new wide table readable) silently drags those three into horizontal scroll
# at 360px. The new table is namespaced to .qtb instead, and the invariant is
# that no table.tb rule ever gains a width floor.
_sty = "\n".join(re.findall(r"<style>(.*?)</style>", src, re.S))
for _m in re.finditer(r"(?<![\w.-])table\.tb(?![\w-])[^{]*\{([^}]*)\}", _sty):
    assert_("min-width" not in _m.group(1),
            "a table.tb rule declares min-width — this overflows the three "
            "pre-existing tables on a phone; namespace the new table instead")
assert_(src.count('<table class="qtb"') == src.count('class="qtbw'),
        "%d qtb table(s) but %d qtbw wrapper(s) — an unwrapped one overflows"
        % (src.count('<table class="qtb"'), src.count('class="qtbw')))
assert_(src.count('<table class="tb reveal"') == 3,
        "the three pre-existing tb tables must be left alone")

# the classList.add("") DOMException that shipped on a previous build
assert_('classList.add("")' not in src and "classList.add('')" not in src,
        "empty classList.add token")
for m in re.finditer(r'classList\.add\(\s*(["\'])\1\s*\)', src):
    fail("classList.add with empty literal at offset %d" % m.start())

# every class the new markup uses must have a rule somewhere in the CSS
_style_txt = "\n".join(re.findall(r"<style>(.*?)</style>", src, re.S))
_used = set()
for frag in ("sec_gateway.html", "sec_passport.html", "sec_quantum.html",
             "sec_bench.html", "sec_band.html", "sec_gro.html",
             "sec_chain.html", "sec_nearmiss.html",
             "sec_interop.html", "sec_intent.html", "sec_manifest.html",
             "sec_sectors.html", "sec_robotics.html"):
    for attr in re.findall(r'class="([^"]+)"', read(frag)):
        _used.update(t for t in attr.split() if t)
_missing = sorted(c for c in _used
                  if not re.search(r"\." + re.escape(c) + r"(?![\w-])", _style_txt))
assert_(not _missing, "class(es) used with no CSS rule: %s" % ", ".join(_missing))

# the nav is a single flex row with no wrap; too many links and it breaks
# onto a second line over the hero. Ten is what fits at the smallest desktop
# width before the burger takes over.
_nav = re.search(r'<nav class="nav-links"[^>]*>(.*?)</nav>', src, re.S)
assert_(_nav, "nav-links block not found")
_nlinks = len(re.findall(r"<a ", _nav.group(1)))
# -- v1.12.0: the figures on the page must be the ones in the registry ------
# 245 intents in 14 families over 5 risk bands, 73 of them CRITICAL, and 13
# behavioural signatures of which exactly 3 depend on the capability
# manifest. These are read off the shipped code, not off a commit message —
# the router docstring says "250+", which is wrong by five.
assert_("245 intents" in src, "intent registry size missing or restated")
assert_(not re.search(r"\d{3}\+?\s*(?:hierarchical\s+)?intent", low_i(src).replace("245 intents", "")),
        'the registry holds 245; no other intent count may ship '
        '(the router docstring says "250+", which is wrong by five)')
assert_("14 families" in src, "intent family count missing")
assert_("73 of the 245" in src, "critical-band count missing")
for _sig in ("VBTR-2026-012", "VBTR-2026-013"):
    assert_(_sig in src, "manifest signature %s missing" % _sig)
assert_("3 of 13 signatures" in src, "manifest-dependent signature count missing")

# -- v1.13.0: the sector figures must be the shipped ones -------------------
# 16 threshold profiles, 4 regulatory packs, 18 HIPAA Safe Harbor identifiers
# at 45 CFR 164.514(b)(2), on top of the 12 core behavioural dimensions.
assert_("Sixteen profiles" in src, "sector profile count missing")
assert_("eighteen Safe Harbor identifiers" in src, "Safe Harbor identifier count missing")
assert_("164.514(b)(2)" in src, "the Safe Harbor citation must be on the page")
assert_("Four regulatory packs" in src, "regulatory pack count missing")
# Robotics is published as a concept, not as shipping product. The claim may
# appear only with all four limits beside it, and only while the page still
# says plainly that this part is a concept.
_rob = re.search(r'<section[^>]*id="robotics".*?</section>', src, re.S)
assert_(_rob is not None, "the robotics section is missing")
_rt = _rob.group(0).lower()
for _need, _msg in (
    ("never run on a robot", "the robotics section must say it has not run on a robot"),
    ("not a safety function", "the robotics section must deny being a safety function"),
    ("iec 61508", "the robotics section must name a standard it is not mapped to"),
    ("iso 10218", "the robotics section must name a standard it is not mapped to"),
    ("compliance stays with the integrator", "compliance must sit with the operator"),
    ("concept rather than as shipping product", "the section must label itself a concept"),
):
    assert_(_need in _rt, _msg)
# and nowhere outside that section may the site imply motion is shipping
_rest = src[:_rob.start()] + src[_rob.end():]
for _claim in ("governs surgical", "certified safety function",
               "running on a real robot", "deployed on a robot"):
    assert_(_claim not in low_i(_rest), "robotics overclaim on the page: %s" % _claim)

# the interop argument only works if the page says it verifies rather than
# issues. A later edit that softens this into "VARC identity" breaks the
# whole section's premise, so it is pinned.
assert_("identity verified, never reissued" in src, "interop verdict lost")
for _claim in ("varc issues the identity", "our own identity token",
               "replaces the platform"):
    assert_(_claim not in low_i(src), "interop overclaim on the page: %s" % _claim)

# measured v1.12.0: 11 links hold one row down to 1024px, where the nav
# hides entirely. The CTA sits on its own baseline and is not in the row.
assert_(_nlinks <= 11, "%d nav links — measured, the row holds 11 and\n"
        "        wraps over the hero at 12" % _nlinks)
assert_(re.search(r"\.nav-links\{[^}]*flex-wrap:nowrap", _sty),
        "the nav must be pinned to one line")

# a ledger row that is hidden but still occupies its box leaves a large empty
# panel on first view, which is what shipped the first time this was built
assert_(re.search(r"\.pp-r\{[^}]*max-height:0", _sty),
        "unrevealed ledger rows must collapse, not just fade")

# every .note must actually be styled small; the base page only scopes it
# inside .con-ft, so a note anywhere else silently renders as body copy
for _ctx in (r"\.gw-ft \.note", r"\.qg-ft \.note", r"p\.note"):
    assert_(re.search(_ctx, _sty), "unstyled note context: %s" % _ctx)

# the homepage must declare its own canonical, or the versioned snapshots
# published beside it become candidates for it
assert_('rel="canonical"' in src, "index.html must declare a canonical")

# reduced motion, on every animated surface
assert_("prefers-reduced-motion" in src, "no reduced-motion block in CSS")
assert_(src.count('matchMedia("(prefers-reduced-motion: reduce)")') >= 4,
        "the new instruments must honour reduced motion")

# the logo must survive
assert_(src.count("data:image/png;base64,") >= 1, "logo lost")
assert_("fonts.googleapis.com" in src, "font link lost")

# every inline script must parse — a missing IIFE close kills a whole block
# while the page still renders, so this is checked rather than eyeballed
blocks = re.findall(r"<script>(.*?)</script>", src, re.S)
assert_(len(blocks) == 8, "expected 8 inline script blocks, found %d" % len(blocks))
for i, blk in enumerate(blocks):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f:
        f.write(blk)
        p = f.name
    r = subprocess.run(["node", "--check", p], capture_output=True, text=True)
    assert_(r.returncode == 0,
            "script block %d does not parse:\n%s" % (i, r.stderr[:500]))

# ---------------------------------------------------------------- write -----
# the generator lives in build/; the site it builds is the repo root, which
# is what GitHub Pages serves
SITE = HERE.parent

# The snapshot is an archive, not a page. It stays crawlable so Google can
# actually see the directive — a robots.txt Disallow would hide the noindex
# and leave the duplicate in the index indefinitely.
snap = src.replace(CANON, CANON + '\n<meta name="robots" content="noindex,follow">', 1)
assert_('name="robots"' in snap and 'name="robots"' not in src,
        "noindex must appear on the snapshot and never on index.html")

# ── the robot-cell sub-page ───────────────────────────────────────────────
# Built from its own source plus the shared instrument script. It carries the
# four status limits in its own markup, so the page cannot travel without them.
_rc = read("page_robotcell.html")
_rcjs = read("robotcell.js")
assert_("__ROBOTCELL_JS__" in _rc, "the sub-page has no slot for its script")
_rc = _rc.replace("__ROBOTCELL_JS__", _rcjs)

for _need, _msg in (
    ("never run on a real robot", "the sub-page must say it has not run on a robot"),
    ("not a safety function", "the sub-page must deny being a safety function"),
    ("IEC 61508", "the sub-page must name a standard it is not mapped to"),
    ("ISO 10218", "the sub-page must name a standard it is not mapped to"),
    ("compliance stays with the integrator", "the sub-page must leave compliance with the operator"),
):
    assert_(_need.lower() in _rc.lower(), _msg)
assert_(_rc.count("SAMPLE") >= 3, "the sub-page must mark its values as synthetic")
# The readiness table is a copy of the platform's map. It drifts silently when
# the map changes, so pin what the copy must still say: eleven robotics rows,
# and exactly these two not built.
assert_(_rcjs.count('", "PARTIAL"]') + _rcjs.count('","PARTIAL"]') >= 7,
        "the robotics table lost its PARTIAL rows")
_notbuilt = re.findall(r'\["(ROB-[0-9A-Z-]+)","[^"]*","NOT_BUILT"\]', _rcjs)
assert_(sorted(_notbuilt) == ["ROB-25785", "ROB-61508"],
        "the not-built rows must be exactly ROB-25785 and ROB-61508, found %s" % _notbuilt)
assert_(len(re.findall(r'\["ROB-[0-9A-Z-]+","', _rcjs)) == 11,
        "the robotics group has 11 rows in the platform map")
assert_("permits that lapse when the robot loses contact" in _rcjs,
        "ROB-LEASE must carry the corrected title, not the one that implied the robot stops")
assert_("a robot that stops when it loses contact" not in _rcjs,
        "the superseded ROB-LEASE title overclaims and must not ship")
assert_("64/204,769" not in _rc and "64/204769" not in _rc,
        "the application number must not appear on a public page")
for _v in VENDORS:
    assert_(_v not in _rc.lower(), "vendor name %r on the sub-page" % _v)
for _id in sorted(set(re.findall(r'\$\("([A-Za-z0-9_]+)"\)', _rcjs))
                  | set(re.findall(r'getElementById\("([A-Za-z0-9_]+)"\)', _rcjs))):
    assert_('id="%s"' % _id in _rc,
            "sub-page script reaches #%s, which is not in its markup" % _id)

with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as _f:
    _f.write(_rcjs)
    _rp = _f.name
_rr = subprocess.run(["node", "--check", _rp], capture_output=True, text=True)
assert_(_rr.returncode == 0, "the sub-page script does not parse:\n%s" % _rr.stderr[:400])

(SITE / "robot-cell.html").write_text(_rc, encoding="utf-8")
print("ok  robot-cell.html  %.1f KB" % (len(_rc.encode()) / 1024))

out = SITE / ("varc-website-v%s.html" % VERSION)
out.write_text(snap)
(SITE / "index.html").write_text(src)
print("ok  %s  %.1f KB  (%d ids, %d script blocks)"
      % (out.name, len(src) / 1024, len(ids), len(blocks)))
