# Daybook — design notes for the rebuild

Written before any code, per the design research in
`~/workspace/research_notes/design-mastery-20261201/` (report §2 method,
direction-daybook.md). This file is the brief the build is checked against.

## Subject inventory — facts only this product has

- The demo account is real and loaded: Maya Chen, a freelance designer in
  Austin. Her books, as the app itself computes them today: **$1,760.00
  owed, 4 invoices overdue, $2,280.00 paid this month.**
- Invoice **#1039** — Northwind Studio, "Social template pack", 10 × $60 =
  **$600.00**, due 30 days ago. It is always exactly 30 days late: the seed
  dates are relative, so the demo never rots.
- The other overdue rows: #1040 Fern & Field Landscaping $510.00 (23 days),
  #1041 Lumen Yoga $300.00 (15 days), #1042 Carter Real Estate $350.00
  (2 days). 600 + 510 + 300 + 350 = 1,760.
- Reminders are **drafted, never auto-sent** — the product's defining
  honesty. The friendly draft for #1039 is a real function of the real
  invoice (`reminderDraft` in js/invoices.js).
- Data lives in the visitor's browser. There is no Daybook server.
- Overdue is never stored. It is derived from the calendar, every time.
- Oxide red `#bc3f2a`, paper `#f4f4f2`, charcoal ink `#23211f`.
- The name is literal: a daybook is the ruled book freelancers kept before
  software. The ledger is not a costume; it is the product's own artefact.

## The one job

Get a freelancer who is owed money to **open the demo** — by showing them,
on the landing page itself, the exact moment the product exists for: an
overdue invoice, the reminder already drafted, and the payment recorded.
Everything else on the page either proves that moment is real or shortens
the path to the demo button. The demo button never leaves the header.

## Idea sentence

**On this page, the overdue ledger becomes the design — the page is one
page of the book, ruled lines and all, and the numbers on it are live.**

Competitor-swap test: put FreshBooks or QuickBooks on it and the sentence
collapses — neither can show a named, real, 30-days-late invoice as its
hero, or build its page out of one customer's actual book, without
changing what their product is. It passes.

A defence, stated openly (from the direction file): hairline rules and
tabular data resemble the flagged "broadsheet" cluster. The governing test
is whether a device *encodes information this subject has, or decorates*.
A ledger's rules separate real rows of real invoices — the subject's own
vernacular, recorded here as brand-owned. The defence only holds if the
data is real, which is why the honesty fix below is part of the design,
not an extra.

## The honesty fix (built, not promised)

The previous landing carried an invented stats row ("1,900+ freelancers ·
$2.3M invoiced · 4.9/5 from 210 reviews") and four invented testimonials.
Both are removed. In their place, only claims the product itself verifies:

- "Reminders are drafted, never auto-sent."
- "Your data never leaves your browser."
- "Overdue is worked out from the calendar — never marked by hand."
- The demo account's real figures, labelled as the demo account's.

If testimonials return one day, they return as real ones.

## Direction decisions

**Structural DNA:** *the ledger page.* One continuous ruled surface, not
stacked cards. Sections are entries in the book, separated by rules.
Cards, tabs and carousels are gone; rows, rules and columns carry the
layout. No two of our five sites share a skeleton; Parkview's is a price
menu, this one is a book.

**Page rhythm (home), no two neighbours alike:**
header (pinned, demo button always in it) → the number + the live ledger
(dense rows) → the truths (one ruled strip) → the reminder letter (a
letter, set as a letter) → the four jobs as ledger chapters (rows with
flat product screens) → the spreadsheet comparison (a ruled table) →
pricing (two ledger entries) → why this exists (a closing note) →
questions (ruled rows) → footer.

**Typography:** IBM Plex Sans + Plex Mono stay — with the brand reason
written here, per the research's rule for reflex-listed faces: Daybook is
a ledger, and Plex is the type of the IBM ledger era; the treatment is
what changes. Headline in Plex Sans 600 at `clamp(2.6rem, 8vw, 7.5rem)`,
tracking −0.03em. All figures `tabular-nums`. Plex Mono is restricted to
real data only — invoice numbers, amounts, dates — which is precisely
the use the registries permit. Body 16–17px, measure ≈60ch. Five sizes,
far apart.

**Colour:** paper `#f4f4f2`, ink `#23211f`, oxide red rationed to three
appearances in the content: the overdue figure in the headline, the
pinned demo button, and the PAID stamp. Nothing else is red. No other
colour exists on the marketing page.

**Imagery:** no photography, no stock, no browser frames, no parallax.
The imagery is the product: real screens of the real demo, flat, at
natural size, no shadow theatre. The hero's ledger is not a screenshot
at all — it is the demo account's live data rendered in the page's own
ledger style, by the app's own functions (js/store.js, js/invoices.js).

**The one signature element:** *Record the payment.* In the hero ledger,
invoice #1039 carries one button — **Mark paid**. Pressing it stamps
PAID across the row in oxide red, ticks the big number down
($1,760 → $1,160), and moves the row below the rule to the paid side of
the book. It runs the app's real maths on the demo account's real data.
It works in memory only, on purpose: the demo account itself must always
load clean at $1,760 owed, so the landing never writes the payment to
it. Without JS, the static ledger — same rows, same figures — reads
perfectly.

**Motion choreography:** almost none, deliberately. A ledger doesn't
bounce, and this page must not move like Parkview (whose rows settle) or
like the old Daybook (Lenis + GSAP fade-ups — removed entirely). What
moves: chapter rules draw themselves once (hairline scaleX, 300ms) as
they arrive; the owed figure ticks when the payment lands; the PAID
stamp lands at 160ms, scale 0.97→1, `cubic-bezier(0.23,1,0.32,1)`.
Everything is gated behind `prefers-reduced-motion: no-preference`;
with reduced motion or no JS the page is complete and still.

## Open questions (from the direction file) — defaults taken

1. Kill the invented stats/testimonials for verifiable truths? **Yes.**
2. Plex stays with a written brand reason, or change face? **Stays —
   reason above.**
3. Hero leads with the overdue number vs the product name? **The number:
   "$1,760 is still out there."**
