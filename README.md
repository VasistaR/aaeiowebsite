# AAEIO at CU Boulder — chapter website

Static website for the CU Boulder student chapter of the American Association of
Engineers of Indian Origin ([AAEIO National](https://www.aaeiousa.org/)).

No build step, no dependencies, no framework. Open `index.html` in a browser and
it works. The only JavaScript is `assets/js/gear.js`, which animates the hero
gear and is a progressive enhancement — every page, including the mobile menu,
reads and works with scripting disabled.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Home — hero with the particle gear, what we do, disciplines, upcoming events, Research Labs teaser |
| `about.html` | Mission, pillars, full CEAS program list (`#disciplines`), structure, roadmap, FAQ |
| `events.html` | Upcoming events, recurring programs, signature events, archive, host-an-event |
| `team.html` | Executive board, division leadership, committees, how to run for a seat |
| `research.html` | **Hidden.** The planned Research Labs division — see below |
| `join.html` | Eligibility, steps, benefits, dues, sign-up form, partner info (`#partner`) |
| `assets/css/site.css` | All styles, including the gear's resting layout |
| `assets/js/gear.js` | The hero gear's rotation and cursor repulsion. The only script on the site |

## Research Labs is hidden, not deleted

The Research Labs division has not launched, so it is switched off across the
site. **Nothing was removed** — `research.html` is complete and untouched, and
every link and section that pointed at it is still in the markup, commented out.

To bring it back, search the repo for:

```
HIDDEN until the division launches
```

That turns up everything in one pass: the nav entry and footer entry on all five
visible pages, the teaser section on `index.html`, the roadmap milestone on
`about.html`, the Research Showcase card on `events.html`, and on `join.html` a
benefit card, a partner card and a form option. The longer comments note the
couple of knock-on edits (card numbering on `join.html`, the cream/white section
rhythm on `index.html`).

A handful of sentences that merely *mentioned* Research Labs in passing were
reworded rather than commented, since half a commented sentence is not
restorable. Those will need a human eye when the division launches — they are on
`join.html` (the graduate membership card, the "pick one thing" step, the
affiliate card) and in the `about.html` FAQ.

`research.html` carries `noindex, nofollow` and an explanatory banner at the top
so nobody deletes it as dead code.

## Design notes

**Gold is the primary colour.** CU Boulder gold (`#CFB87C`) carries the site:
the navbar, every hero, the stat strip and the event date chips are all gold.
Black and white are accents only — black for type, the closing CTA band and the
footer; white for cards, panels and the rim particles on the gear.

**Sections do not alternate dark and light.** Everything sits on one warm field
(`--paper`, a cream tinted toward the gold) and section rhythm comes from
white panels (`.section--panel`), hairline rules and spacing instead of inverted
bands. There is exactly one black moment per page, at the closing band. If you
add a section, alternate `.section` and `.section .section--panel` so two
identical backgrounds never meet.

**Type is Space Grotesk at every size.** The small tracked-out uppercase labels
are the same family, not a second font — `--font-display`, `--font-body` and
`--font-mono` all resolve to it, so older rules keep working.

**Engineering, not ethnic.** The visual language is drafting-paper grid, tracked
labels, `01 / 02 / 03` numbering and the gear. There is deliberately no Indian
visual motif anywhere — the chapter is open to all and the design should not
suggest otherwise. Please keep it that way.

**Engineering, not software.** Discipline lists, event examples and Research Labs
tracks deliberately lead with structures, thermal, chemical, aerospace,
environmental and materials work rather than computing.

## The particle gear

Two meshing gears built from 234 dots in the home-page hero. The work is split
in two: **`site.css` owns the resting state** (where each dot sits, how big it
is, what colour it is) and **`gear.js` owns the motion** (rotation and the
per-dot cursor repulsion).

**Every dot reacts individually.** There is no shared "push everything outward"
— each particle measures its own distance to the pointer, derives a falloff from
it, and moves directly away along that vector, swelling and tinting as it goes.
Dots at the cursor are flung hard; dots on the far side of the hub do not move
at all. The gear is meant to lose its shape under your hand.

Geometry is authored in a 460-unit square with the origin at the hub. The CSS
renders it through `--u` (one design unit in container-query units) so the
assembly scales with the stage instead of overflowing on narrow screens, and
`gear.js` works in the same 460-unit space.

Each particle is one `<i>`:

```html
<i class="p p--rim" style="--x:0;--y:-186;--s:1.6;--i:160"></i>
```

| Property | Meaning |
| --- | --- |
| `--x` `--y` | position in design units, from its own gear's centre |
| `--s` | size multiplier on the 7-unit base dot |
| `--i` | index — left over from generation, unused at runtime |

**What the script does each frame.** Advances each gear's angle, converts the
cursor into that gear's rotating frame once (not once per dot), then for every
particle computes its own distance, a squared falloff, and a push directly away
from the cursor — writing one `transform` per dot. Colour is a separate write
that forces a repaint, so it is only touched when a dot crosses into a new tint
bucket, which is typically a couple of dozen dots rather than all 234.

**Why it is JavaScript.** This was originally built as a pure-CSS effect: a
16×16 grid of invisible hover sensors fed the cursor position into custom
properties, and each dot did its own `hypot()`/`atan2()` in `calc()`. It worked
and it was fun, but measured in the same harness:

| | per frame |
| --- | --- |
| CSS, dots recomputing on cursor move | ~94ms |
| CSS, idle spin before optimisation | ~34ms |
| **JS, rotation and repulsion together** | **~7.6ms** |

CSS custom properties substitute as raw *tokens*, so an intermediate used four
times in one transform pastes its whole subtree four times and the expression
grows exponentially. The JS version does the same maths once per dot in a
single pass, with no cascade involved, and removed 256 sensor elements and a
generated stylesheet along with it. It also tracks the cursor exactly rather
than quantised to a ~29-unit cell.

**Tuning it.** Tooth and ring counts are fixed in the markup, so changing those
means regenerating the `<i>` elements. Everything else is the config block at
the top of `gear.js`:

- `GEARS[].range` — how far each gear's influence reaches
- `GEARS[].force` — how hard it throws
- `GEARS[].speed` — spin rate in degrees per second; negative counter-rotates
- `GEARS[].cx` `cy` — each gear's hub offset in design units. **The small gear's
  offset is also expressed in CSS** as `inset`/`width` on `.gear--small`; keep
  the two in step or it will measure the cursor from the wrong place
- `SWELL` — extra scale on a dot under the cursor
- `EASE` — cursor smoothing, lower is laggier
- dot size and colours stay in CSS (`.p`, `.p--rim`, `.p--hub`)

**Degradation.** The stage is `aria-hidden="true"` and purely decorative. Base
positions live in `left`/`top` rather than in the transform, so with no
JavaScript you still get a correct, motionless gear rather than a heap of dots
at the hub. The script also honours `prefers-reduced-motion` by not spinning,
stops entirely when the gear scrolls out of view or the tab is hidden, and
simply never engages on a device with no pointer.

## Before going live — things to replace

Everything that needs a real value is marked with an `EDIT:` HTML comment.
Search the repo for `EDIT:` to find them all. The important ones:

1. **Contact address.** `aaeio@colorado.edu` is a placeholder and appears in the
   footer of all six pages plus several `mailto:` links. Find and replace it
   everywhere.
2. **Social links.** The Instagram and LinkedIn entries in every footer are
   `href="#"`.
3. **Team names.** Every card in `team.html` reads `TBD`. Each card has a comment
   listing the four things to change: name, avatar initials, major and year, and
   email.
4. **Events.** The schedule in `events.html` is a plausible placeholder for Spring
   2027. Replace with the real calendar; the home page repeats the three soonest
   events and must be updated alongside it.
5. **Dues.** `join.html` shows `$15` / `$25`. Set these to whatever the membership
   actually votes.
6. **Stats.** The four figures in the home page hero (`founded`, `events per
   semester`, etc.) are placeholders.
7. **The sign-up form.** `join.html` contains a form with `action="#"`. Static
   hosting cannot process submissions — see below.

## Making the sign-up form work

Pick one:

- **Google Form (simplest).** Create the form, then point the "Sign up" buttons
  at its URL and delete the `<form>` block in `join.html`. Or embed it with the
  Google-provided `<iframe>` in place of the form.
- **Formspree / Basin / Netlify Forms.** Replace `action="#"` with the endpoint
  they give you and set `method="post"`. The existing field `name` attributes
  (`name`, `email`, `program`, `year`, `interest`, `notes`) come through as-is.

Until then the form renders but submitting does nothing, which is why the page
also offers a `mailto:` link beside the submit button.

## Program lists

The discipline tags in `about.html#disciplines` cover every undergraduate major
and every graduate program in the College of Engineering and Applied Science, taken
from the college's
[undergraduate](https://www.colorado.edu/engineering/academics/undergraduate-programs)
and
[graduate](https://www.colorado.edu/engineering/academics/graduate-programs)
program pages. **Re-check these each academic year** — CEAS adds and renames
programs, and a stale list is the kind of thing a prospective member notices.

## Editing the shared nav and footer

The navbar and footer are duplicated verbatim in all six HTML files, which is the
tradeoff for having no build step. If you change one, change all six. The only
intentional difference between pages is which nav link carries
`aria-current="page"`.

The mobile menu is a hidden checkbox plus a `<label>`, which is how it works
without JavaScript. Keep the `<input class="nav__check">` immediately before
`<nav class="nav__menu">` — the CSS relies on that sibling order.

If duplication becomes annoying, the usual next step is a static site generator
(Eleventy or Jekyll) with the nav and footer as a shared layout — but it means
adding a build step and a toolchain that the next board has to learn.

## Deploying

The site is a folder of static files and will work on any host.

**GitHub Pages:** push to GitHub, then Settings → Pages → deploy from branch
`main`, folder `/ (root)`. No Jekyll configuration is needed; nothing here starts
with an underscore.

**Local preview:** just open `index.html`. If you prefer a server,
`python -m http.server` from the project root.

## Accessibility

Built in and worth not regressing: skip link on every page, visible focus rings,
semantic landmarks, `aria-current` on the active nav item, labelled form fields,
keyboard-operable FAQ via `<details>`, a decorative gear that is `aria-hidden`
and respects `prefers-reduced-motion`, and text that meets WCAG AA contrast on
both the gold and the cream.

One known tradeoff: the menu toggle is a checkbox rather than a `<button>`, so a
screen reader announces it as a checkbox instead of an expandable button. It
stays keyboard-operable — the input is `opacity: 0` rather than `display: none`
at mobile widths, and `display: none` above the breakpoint so nobody tabs onto a
dead control.

This was the price of having no JavaScript at all, and that argument no longer
holds now that `gear.js` exists. **Swapping the toggle back to a `<button>` with
`aria-expanded`, driven by a few lines in a script, is the single biggest
accessibility win available here** — worth doing next. Keep it working without
JS if you can (the checkbox can stay as the fallback), since the menu is the
only way to navigate on a phone.

If you change the palette, re-check the gold tones first — black on `#CFB87C` and
`--gold-deep` on cream are the tightest pairings on the site.
