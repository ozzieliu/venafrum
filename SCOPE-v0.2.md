# Venafrum v0.2: Scope (draft for review)

v0.1 (git tag `v0.1`) proved the loop is fun. v0.2 makes it feel like Roman Venafrum: a Roman look and voice, a low-poly 3D farm, and a story that explains why things happen. **The rules stay the same.** No new modes, currencies or timers beyond what's listed here.

## Pillars for v0.2
1. **Every screen feels Roman.** Inscriptions, wax, mosaic, bronze. No generic app chrome.
2. **The farm is a place.** A small 3D diorama you look down on, not a spreadsheet of tiles.
3. **Nothing appears without a reason.** Every new crop, plot and building arrives through a person and a short scene.
4. **Still a 3 to 5 minute check-in.** Story is short and skippable. 3D never slows down a tap.

## 1. Roman-flavored UX
- **Inscribed header:** the ledger becomes a travertine plaque with carved capitals (Cinzel or similar). Renown shows in Roman numerals (Renown IV). The date is in the Roman calendar ("a.d. XVIII Kal. Ian.") with the plain date on tap.
- **Materials, one per job:** wax tablets for orders (already done), plus a wax seal for story orders. A papyrus scroll for story scenes. A mosaic border (meander pattern) on panels. Striped awnings on Forum stalls. Toasts become small messenger scrolls.
- **The map is the menu:** tap the gate for visitors, the horreum, the lararium, and a new Forum signpost by the road. The header buttons stay as shortcuts.
- **Latin glossary:** Latin words have a dotted underline. Tap one for a one-line meaning (*horreum*: storehouse).
- **Level-ups as proclamations:** a short notice "posted in the forum" that names what's new.
- Keeps 44px tap targets, readable contrast, and the v0.1 phone layout.

## 2. Low-poly 3D art (three.js)
- **What:** the field becomes a three.js scene with flat-shaded, low-poly models: terrain, river (gently moving), cypress grove, hut, lararium, horreum, bridge, hills, and every crop at 3 growth stages. The DOM UI (sheets, tablets, header) stays on top.
- **Camera:** a fixed, tilted "diorama" view with north up and no free rotation, so the grid stays readable (see question 1).
- **Models are built in code** from simple shapes (cones, boxes, icosahedrons). No image or model files, so it stays one `index.html`. The `ART` map grows a 3D builder per item id. Emoji remain the fallback.
- **Light:** the sun follows the real time of day: warm morning, white noon, gold evening, lamplit night.
- **Feel:** crops sway, ripe crops glow softly, harvest pops a few particles, and found wildlife (a sparrow, a snail) appears for a moment.
- **Performance:** render only when something changes or animates, pause when the tab is hidden, and use instancing for repeated crops. Target smooth play on a mid-range phone. A **Simple graphics** toggle, and any device without WebGL, falls back to the v0.1 emoji grid.
- **Loading:** three.js 0.187.0 (pinned) from jsDelivr through an import map. No build step. Works in the phone artifact (see question 2).
- **Order:** (a) scene, terrain, river, buildings and tile picking. (b) crops and growth stages. (c) animation and polish.

## 3. Story and events
**Spine (proposal):** you inherit a veteran's land grant outside the new colony of Venafrum. Your late uncle served Augustus. The hut leaks, the lararium is dusty, and the old olive grove across the river is tangled in a land dispute. Over the chapters you win the colony's trust, recover the grove, and host a harvest feast as master of a small villa.

**Chapters** (one per renown level). Each is a 3 to 5 line scene on a scroll, plus one **story order** on a sealed tablet. Story orders use the normal order system and reward seeds or gifts.
| Renown | Chapter | Who | Introduces |
|---|---|---|---|
| I | Arrival | Marcus, the lares | lettuce, fava, the shrine |
| II | A wedding in the forum | Flavia | poppy (bees), cabbage for the feast |
| III | The veteran's grain | Old Gaius, Aurelia | emmer (from his allotment), garlic (ward), the well |
| IV | The olive deed | colony officials | the grant across the river, olives, mint |
| V | A merchant from Campania / the woodpecker's tree | trader, Tullia | cucumber (vines), fig (Romulus legend) |
| VI | The neighbor leaves for Rome | neighbor | the lower field |
| VII to VIII | The steward's patron, the harvest feast | Septimus | the terrace and Villa tier |

**Events** (small, cozy, nothing ever lost):
- **Festivals on the real Roman calendar**, lasting 1 to 3 days. Examples: Saturnalia (Dec 17 to 23, gifts and a gift-giving visitor), Floralia (late Apr, garland demand), Cerealia (Apr, grain), Fontinalia (Oct 13, wells), Consualia (Aug 21, the horreum). During a festival you can make a **temple donation**, which turns spare coins into renown. That also fixes v0.1's coin pile-up.
- **Milestones** get a short moment and a small gift: first omen, first ★★★ harvest, first full horreum, first olive harvest.
- **Happenings:** at most one per check-in, always positive or neutral. Examples: a passing rain wets every tile for 2 hours, a peddler with one rare seed, a neighbor's story.
- **All text lives in a `STORY` data table** (trigger, speaker, lines, effect), so writing can change without touching code.

## Also in v0.2 (carried from v0.1)
- Coin pile-up: fixed by festival donations (above).
- Dry-loving crops get a free bonus on default tiles: tune with a neutral "plain ground" default (see question 7).
- Save schema bump with migration. No progress is lost.

## Out of scope for v0.2
Oil press, amphorae and shipping. Sound and music. Free camera rotation. Multiplayer. Final hand-made art files. Dynamic market prices.

## Build order and review points
1. Roman UX pass and story system, with chapters I to IV written. **Review.**
2. 3D diorama (a then b). **Review on phone.**
3. Festivals, milestones, happenings, chapters V to VIII, 3D polish. **Review, then tag v0.2.**

Subagents: not needed. Writing and code stay in one tightly linked file. An optional fresh-eyes playtest review at the end.
