# Venafrum: v1 Scope (draft 2, for review)

A cozy Roman smallholding in one `index.html`. Plain HTML/CSS/JS, no build, localStorage saves, desktop and phone-width touch. Setting: Venafrum in the Augustan age (about 1st century AD), when its oil was the most praised in Italy. Tone: warm and light, with Latin words sprinkled in (*as*, *villa*, *lararium*, *rivus*).

## Pillars
1. **Olives are the mid-game prize.** They arrive with the first new plot, pay best and are wanted by visitors, but the other crops stay worth growing.
2. **Placement is the puzzle.** Every tile computes its own light, water and soil; neighbors matter, even across plot borders.
3. **Short, satisfying check-ins.** 3 to 4 visits a day, 3 to 5 minutes each, with visitors arriving from the first minute.
4. **Grounded Roman world.** Only real Roman belief: omens, sacred plants, household gods. No fantasy.

## Core loop
Check in → harvest ripe tiles (wildlife may drop) → fill wax-tablet orders or sell at the Forum → buy seeds and deals → plan and plant (preview points rate per tile) → spend shrine time or an omen if useful → leave. Growth continues offline from real timestamps.

## The land (plots, not resizing)
One shared top-down grid, N up, 4-neighbor. The farm grows by adding plots beside the old ones, so shade, bees and wetness cross plot borders.

| Plot | Size | Where | How you get it | Tier after |
|---|---|---|---|---|
| Home plot | 4x4 | start | | Hut |
| Governor's grant | 2x3 | east, dry hillside | Free gift at renown 4 | Farmstead |
| Neighbor's strip | 4x2 | south | renown 6, 2,500 as | Farmstead |
| Riverside garden | 3x2 | north | renown 8, 6,000 as | Villa (empty home tiles become mosaic) |

- **Stream (rivus):** a non-plantable stream runs along the west edge. Tiles next to it are always wet; everything else starts dry.
- **Old olive trees:** the governor's grant comes with 2 old, neglected olive trees. They persist (unlike planted crops), regrow every 6h, give a meager fixed 2 olives, cast shade, and drop a sapling 30% of the time. They can be cleared to plant a sapling. They are the main early sapling source.

## v1 features
- **Growth points:** 30 ticks per crop (tick = grow time / 30). 10 base pts/tick × (1 + modifiers). Neutral total 300. **1.5x at 390** (avg +30%), **2x at 540** (avg +80%), max 750. Bar with threshold marks on every growing tile. Penalties never drop yield below 1x. Ripe crops wait, no wilting.
- **Modifiers (additive, cap +150%, floor -50%):** light match +25 / mismatch -25; water match +25 / mismatch -25; rich soil +25; each flowering neighbor (bees) +20; vine next to tree +30; favorable hour +25. Garlic cancels penalties on its 4 neighbors. Trees shade N, E, W. Wet from the stream, a bucket (4h, stacks to 12h) or an adjacent Well. Tile tap shows every active modifier; planting shows projected rate and expected yield tier.
- **Visitors:** active from the start. 4 wax-tablet slots, ~1 arrival/60 min per open slot, expire ~8h, dismiss = 30 min slot cooldown.
- **Market (Forum):** seed stall + goods stall, 4–6 offers each, rotate every 4h, 3 free rerolls/day. Sell at base, buy goods at 1.5x. Well (renown 3, 400 as), storehouse upgrades (+15 cap: 300 / 600 / 1,200 as).
- **Boosts:** well bucket (30 as in deals, ~20% of orders give one). Shrine (*lararium*) holds 6h of skip, recharges 3h/day, +30 min per order. Skipped ticks earn points at current modifiers (CONFIG `bucketCountsDuringSkip: false`). Omen offering = favorable hour (+25% all tiles, 1h).
- **Storehouse:** soft cap 30 units. Over-cap harvest lands, then harvesting locks until back under.
- **Data:** one `CONFIG`, one `ITEMS` registry (a good can later carry `inputs/outputs/container`), one `PLOTS` list, one `ART` map keyed by item id. Save has `schemaVersion` + migrations.
- **Debug panel:** time 1x/60x/600x, +1h, +coins, grant seeds, reset, `simulate(days)`.

## Out of scope (v1)
Oil pressing, amphorae, shipping; events, trade routes, other modes; helpers or heroes; wildlife nests/hatching; premium currency, ads, pay-to-skip; persistence for planted trees; later crops (grapevine to silphium); final art.

## Economy (as = bronze coin; net and per-hour at 1x yield, before orders)
| Crop | Grow (tick) | Prefs | Seed | Pts/tick | Yield 1x/1.5x/2x | Sell | Net @1x | Net/h | Unlock | Wildlife per harvest |
|---|---|---|---|---|---|---|---|---|---|---|
| Lettuce | 30m (1m) | shade, thirsty | 2 | 10 | 2/3/4 | 7 | 12 | 24 | R1 | soil 15% |
| Mint | 1h (2m) | shade, thirsty | 4 | 10 | 2/3/4 | 14 | 24 | 24 | R2 | blossom 15% |
| Fava | 2h (4m) | sun, any | 6 | 10 | 3/4/6 | 15 | 39 | 19.5 | R1 | soil 10%. Enriches |
| Poppy | 2h (4m) | sun, dry | 8 | 10 | 2/3/4 | 26 | 44 | 22 | R1 | blossom 20%, swarm omen 3% |
| Cabbage | 2.5h (5m) | sun, thirsty | 8 | 10 | 2/3/4 | 32 | 56 | 22.4 | R1 | soil 15% |
| Garlic | 3h (6m) | sun, dry | 10 | 10 | 3/4/6 | 24 | 62 | 20.7 | R2 | soil 5%. Ward |
| Emmer | 4h (8m) | sun, any | 8 | 10 | 4/6/8 | 24 | 88 | 22 | R1 | soil 5% |
| Cucumber | 4.5h (9m) | sun, thirsty | 20* | 10 | 3/4/6 | 40 | 100 | 22.2 | R3 | canopy 15% |
| Fig | 5h (10m) | sun, dry | 40* | 10 | 3/4/6 | 56 | 128 | 25.6 | R3 | canopy 20%, woodpecker 4% |
| **Olive** | 6h (12m) | sun, dry | 60* | 10 | 3/4/6 | **80** | **180** | **30** | R4 | canopy 20%, **owl 4%** |
| Old olive | 6h regrow | sun, dry | — | — | 2 fixed | 80 | 160 | 26.7 | grant plot | canopy 20%, owl 4%, sapling 30% |

\*Rare: deals, orders and drops only. Harvests return a seed 10% of the time (cucumber/fig 15%, olive sapling 20%). Any wet-tile harvest adds soil-find +10%. Wildlife values: worm 10, snail 12, bee 18, cicada 20, lizard 22, sparrow 25, swarm 100, woodpecker 120, owl 150. Start: 60 as, 6 lettuce, 4 fava, 4 emmer, 2 cabbage, 2 buckets.

## Visitor orders (pay = base value × multiplier; olive lines +0.2x)
Olives appear in orders only after the governor's grant, then in about 30% of orders (more than any single other crop, never most of them). Target: olives are 30–40% of income in the mid game, not 80%.

| Visitor | Weight | Wants | Multiplier | Typical as | Renown | Extras |
|---|---|---|---|---|---|---|
| Forum trader | 25 | bulk veg, grain; olives later | 1.1–1.3x | 60–500 | 5–10 | |
| Village healer | 18 | herbs, garlic; olives later | 1.4–1.7x | 80–450 | 10–15 | |
| Legionary neighbor | 17 | emmer | 1.3x | 70–250 | 10–15 | rare seeds 30%, olive sapling 10% after R4 |
| Temple attendant | 15 | wildlife, omens; olives later | 1.6–2.0x | 60–600 | 12–20 | |
| Garland maker | 15 | poppies, flowers | 1.4–1.6x | 70–250 | 8–12 | |
| Villa steward | 10 | olives (large) | 2.0–2.5x | 500–1,200 | 30–50 | after R4 only; omen 25% |

Renown levels (cumulative): 60, 180, 400, 700, 1,100, 1,600, 2,200. All numbers are first-pass and live in `CONFIG`; `simulate()` will tune them.
