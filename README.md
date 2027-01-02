# AAEIO at CU Boulder — chapter website

Static website for the CU Boulder student chapter of the American Association of
Engineers of Indian Origin ([AAEIO National](https://www.aaeiousa.org/)).

No build step, no dependencies, no framework. Open `index.html` in a browser and
it works. There are two small scripts, one for the hero gear and one that opens the
Programs menu on hover. Both are optional: every page and both menus work with scripting
disabled.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Home — oversized particle gears, spring timetable, mentorship chain and programs, majors, hidden Research Labs teaser |
| `about.html` | Mission, pillars, full CEAS program list (`#disciplines`), programs with photos (`#programs`), structure, FAQ |
| `events.html` | Upcoming events, past event highlights (`#past`), host-an-event. Recurring programs are commented out |
| `team.html` | Executive board (three leads, then four junior directors), advisors |
| `research.html` | **Hidden.** The planned Research Labs division — see below |
| `join.html` | Joining on BuffConnect (`#interest-form`), eligibility, benefits, partner info (`#partner`) |
| `assets/css/site.css` | The whole design, shared by every page, including the gear's resting layout |
| `assets/css/home.css` | Only what the home page adds: opener, gear size and placement, timetable, mentorship chain, majors |
| `assets/js/gear.js` | The hero gear's rotation and cursor repulsion |
| `assets/js/nav.js` | Opens the Programs menu on hover, closes it on an outside click or Escape |
| `assets/img/photo-slot.svg` | The gold placeholder shown wherever a photo is still missing |

## Research Labs is hidden, not deleted

The Research Labs division has not launched, so it is switched off across the
site. **Nothing was removed** — `research.html` is complete and untouched, and
every link and section that pointed at it is still in the markup, commented out.

To bring it back, search the repo for:

```
HIDDEN until the division launches
```

That turns up everything in one pass: the entry in the Programs menu and the footer
entry on all five visible pages, the teaser section on `index.html`, a program on
`about.html`, and on `join.html` a benefit card and a partner card. The comment on
`index.html` covers one knock-on edit, the color of the section next to it.

A handful of sentences that merely *mentioned* Research Labs in passing were
reworded rather than commented, since half a commented sentence is not
restorable. Those will need a human eye when the division launches — they are on
`join.html` (the graduate membership card, the affiliate card) and in the `about.html` FAQ.

`research.html` carries `noindex, nofollow` and an explanatory banner at the top
so nobody deletes it as dead code.

## Design notes

**It is set like an engineering poster.** Flat fields of color, one typeface, 2px
ink rules and square corners. There are no boxes around text, no outlined buttons
and no small labels above headings.

**Three fields: gold, white and black.** CU Boulder gold (`#CFB87C`) carries the
navbar, every hero and the closing section. A section is white by default; add
`.section--ink` for black or `.section--gold` for gold. Anything placed inside
adapts to its field. Never put two black or two gold sections next to each other,
and use `.section--flush` on the second of two white ones.

**Type is Archivo at every size.** Headlines use its narrow width, body text the
normal width. Hierarchy comes from size and color, and weights stay between 400
and 600.

**One solid button, then a plain link.** `.btn` is the main action and `.go` is the
quieter one next to it.

**Spacing sits on a 4px grid.** Fixed margins, paddings and gaps are multiples of
`.25rem`. Large section spacing scales with the window.

**Engineering, not ethnic.** The visual language is the gear, ruled
lines and plain lists. Numbers appear only where order matters, like the steps on
`join.html`. There is deliberately no Indian
visual motif anywhere — the chapter is open to all and the design should not
suggest otherwise. Please keep it that way.

**Engineering, not software.** Discipline lists, event examples and Research Labs
tracks deliberately lead with structures, thermal, chemical, aerospace,
environmental and materials work rather than computing.

## The particle gear

Two meshing gears built from 247 dots in the home-page hero. The work is split
in two: **`site.css` owns the resting state** (where each dot sits, how big it
is, what colour it is) and **`gear.js` owns the motion** (rotation and the
per-dot cursor repulsion).

**Every dot reacts individually.** There is no shared "push everything outward"
— each particle measures its own distance to the pointer, derives a falloff from
it, and moves directly away along that vector, swelling and tinting as it goes.
Dots at the cursor are flung hard; dots on the far side of the hub do not move
at all. The gear is meant to lose its shape under your hand.

Geometry is authored in a 530-unit square, each gear around its own hub. The CSS
renders it through `--u` (one design unit in container-query units) so the
assembly scales with the stage instead of overflowing on narrow screens, and
`gear.js` works in the same 530-unit space.

The gears have 14 and 9 teeth at the same tooth spacing, with hubs 292 units apart,
so they interlock. The small gear turns at 14/9 the speed of the main one, and its
teeth are phased in the markup so a gap faces each tooth of the main gear. Changing
one of those numbers on its own breaks the mesh.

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
bucket, which is typically a couple of dozen dots rather than all 247.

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
- `MAIN_SPEED` — spin rate of the main gear in degrees per second; the small gear
  follows from the tooth ratio
- `GEARS[].cx` `cy` — each gear's hub offset in design units. **The same
  offsets are in CSS** as `--cx`/`--cy` on `.gear--main` and `.gear--small`; keep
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

1. **Contact address.** `aaeiobuffs@colorado.edu` appears in the footer of all six
   pages plus several `mailto:` links. If it ever changes, replace it everywhere.
2. **Social links.** The Instagram and LinkedIn entries in every footer are
   `href="#"`.
3. **Team.** In `team.html`, people without a photo show the gold placeholder, and each
   LinkedIn icon does nothing until its link has an `href`. See below.
4. **Events.** The schedule in `events.html` is a plausible placeholder for Spring
   2027. Events run every other
   Wednesday from January 20, except the weekend sprint. Replace with the real calendar; the home page repeats the whole
   schedule as a timetable and must be updated alongside it.
5. **Founding year.** The home page states when the chapter was founded. Confirm it
   once the charter is official.
6. **BuffConnect.** The buttons on `join.html` open [the chapter's group page](https://buffconnect.colorado.edu/AAEIO/).
   Joining the group is what puts someone on the mailing list.

## Adding photos, people and past events

Put photos in `assets/img/`. Any size works, since each one is cropped to fill its
frame, but keep files under about 500 KB so pages load quickly.

- **A past event:** in `events.html`, find `TO ADD A PAST EVENT`. Copy one
  `<article class="highlight">` block, paste it at the top of the list and change the
  text. List one `<img>` per photo; the layout adjusts to the number.
- **A person:** in `team.html`, change the photo `src`, the name, and add an `href` to
  the LinkedIn link.
- **A program:** in `about.html`, find `TO ADD A PROGRAM`. If it has its own page, add
  that page inside `nav__sub` in the navbar of all six pages too.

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
semantic landmarks, `aria-current` on the active nav item, 
keyboard-operable FAQ via `<details>`, a decorative gear that is `aria-hidden`
and respects `prefers-reduced-motion`, and text that meets WCAG AA contrast on
gold, white and black.

One known tradeoff: the menu toggle is a checkbox rather than a `<button>`, so a
screen reader announces it as a checkbox instead of an expandable button. It
stays keyboard-operable — the input is `opacity: 0` rather than `display: none`
at mobile widths, and `display: none` above the breakpoint so nobody tabs onto a
dead control.

This was the price of having no JavaScript at all, and that argument no longer
holds now that the site has scripts. **Swapping the toggle back to a `<button>` with
`aria-expanded`, driven by a few lines in a script, is the single biggest
accessibility win available here** — worth doing next. Keep it working without
JS if you can (the checkbox can stay as the fallback), since the menu is the
only way to navigate on a phone.

If you change the palette, re-check the gold tones first. `--gold-700` on
white is the tightest pairing on the site and is only for large type, like the
majors on the home page.
