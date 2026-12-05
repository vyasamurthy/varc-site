# varc.live build

`src.html` is the deployed v1.8.0 page, pristine. Nothing is edited in place:
every change is an asserted insertion whose anchor must match exactly once,
and the gates run before anything is written.

    python3 build.py        # writes ../index.html and ../varc-website-v1.10.0.html
    node qa.js              # 7 viewports + reduced motion + nav
    node shot.js            # peak instrument state + screenshots

## What the gates are for

Each one is a mistake that actually shipped, here or on a sister site.

- **tenant, revision and infrastructure names** — the platform repo is full of
  them; a public page must carry none. The one exception is the publisher id
  inside the Marketplace listing URL, which is checked positionally.
- **`table.tb` must never declare `min-width`** — three tables on the page are
  styled by a rule that deliberately has none. Adding a second rule with a
  width floor (the obvious way to make a new wide table readable) drags those
  three into horizontal scroll at 360px. The new table is namespaced `.qtb`.
- **stale benchmark figures** — `VRGB_META` hard-codes 612 risky / 742 total /
  2,226 executions. The corpus actually holds 564 + 130 = 694 prompts, 2,082
  executions. The page must carry the computed figures, not the declared ones.
- **post-quantum overclaim** — the default suite is classical and the lattice
  path falls back to a proxy that is explicitly not a secure signature. The
  page may claim inventory, exposure and agility. It may not claim shipped
  post-quantum signing, and both disclosures must stay on the page.
- **nav link count** — the nav is one flex row with no wrap. Past ten links it
  breaks over the hero. The footer index carries everything.
- **collapsed ledger rows** — a row that is hidden but still occupies its box
  leaves a large empty panel on first view.
- **every class used must have a CSS rule**, every `$("id")` must exist in the
  markup, no duplicate ids, no dangling anchors, every script block parses.
