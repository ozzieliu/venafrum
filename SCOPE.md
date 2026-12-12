# Venafrum: v1 Scope (draft for review)

A cozy Roman smallholding in one `index.html`. Plain HTML/CSS/JS, no build, localStorage saves, desktop and phone-width touch.

## Pillars
1. **Olives are the prize.** Slowest, most valuable, most wanted by visitors, scarce early.
2. **Placement is the puzzle.** Every tile computes its own light, water and soil; neighbors matter.
3. **Short, satisfying check-ins.** 3 to 4 visits a day, 3 to 5 minutes each, always something to harvest and deliver.
4. **Grounded Roman world.** Only real Roman belief: omens, sacred plants, household gods. No fantasy.

## Core loop
Check in → harvest ripe tiles (wildlife may drop) → fill wax-tablet orders or sell at the Forum → buy seeds and deals → plan and plant (preview points rate per tile) → spend shrine time or an omen if useful → leave. Growth continues offline from real timestamps.

## v1 features
- **Field:** top-down square grid, N up, 4-neighbor. Hut 4x4 → Farmstead 5x5 (renown 4, 1,500 as) → Villa 6x6 (renown 8, 6,000 as, mosaic floor on empty tiles).
- **Growth points:** 30 ticks per crop (tick = grow time / 30). 10 base pts/tick × (1 + modifiers). Neutral total 300. **1.5x at 390** (avg +30%), **2x at 540** (avg +80%), max 750. Bar with threshold marks on every growing tile. Penalties never drop yield below 1x. Ripe crops wait, no wilting.
- **Modifiers (additive, cap +150%, floor -50%):** light match +25 / mismatch -25; water match +25 / mismatch -25; rich soil +25; each flowering neighbor (bees) +20; vine next to tree +30; favorable hour +25. Garlic cancels penalties on its 4 neighbors. Tiles are sunny and dry by default; trees shade N, E, W; wet from bucket (4h, stacks to 12h) or an adjacent Well. Tile tap shows every active modifier; planting shows projected rate and expected yield tier.
- **Visitors:** 4 wax-tablet slots, ~1 arrival/60 min per open slot, expire ~8h, dismiss = 30 min slot cooldown.
- **Market (Forum):** seed stall + goods stall, 4–6 offers each, rotate every 4h, 3 free rerolls/day. Sell at base, buy goods at 1.5x. Well (renown 3, 400 as), storehouse upgrades (+15 cap: 300 / 600 / 1,200 as).
- **Boosts:** well bucket (30 as in deals, ~20% of orders give one). Shrine holds 6h of skip, recharges 3h/day, +30 min per order. Skipped ticks earn points at current modifiers (CONFIG `bucketCountsDuringSkip: false`). Omen offering = favorable hour (+25% all tiles, 1h).
- **Storehouse:** soft cap 30 units. Over-cap harvest lands, then harvesting locks until back under.
- **Data:** one `CONFIG`, one `ITEMS` registry (good can later carry `inputs/outputs/container`), one `ART` map keyed by item id. Save has `schemaVersion` + migrations.
- **Debug panel:** time 1x/60x/600x, +1h, +coins, grant seeds, reset, `simulate(days)`.

## Out of scope (v1)
Oil pressing, amphorae, shipping; events, trade routes, other modes; helpers or heroes; wildlife nests/hatching; premium currency, ads, pay-to-skip; tree persistence; later crops (grapevine to silphium); final art.

## Economy (as = bronze coins; net and per-hour at 1x yield, before orders)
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
| **Olive** | 6h (12m) | sun, dry | 60* | 10 | 3/4/6 | **80** | **180** | **30** | R2 | canopy 20%, **owl 4%** |

\*Rare: deals, orders and drops only. Harvests return a seed 10% of the time (cucumber/fig 15%, olive sapling 20%). Any wet-tile harvest adds soil-find +10%. Wildlife values: worm 10, snail 12, bee 18, cicada 20, lizard 22, sparrow 25, swarm 100, woodpecker 120, owl 150. Start: 60 as, 6 lettuce, 4 fava, 4 emmer, 2 cabbage, 2 buckets. First olive sapling is a gift on reaching renown 2.

## Visitor orders (pay = base value × multiplier; olive lines +0.2x; olive in ~50% of orders once unlocked)
| Visitor | Weight | Wants | Multiplier | Typical as | Renown | Extras |
|---|---|---|---|---|---|---|
| Forum trader | 25 | bulk veg, olives | 1.1–1.3x | 60–500 | 5–10 | |
| Village healer | 18 | herbs, garlic, olives | 1.4–1.7x | 80–450 | 10–15 | |
| Legionary neighbor | 17 | emmer | 1.3x | 70–250 | 10–15 | rare seeds 30%, olive sapling 10% |
| Temple attendant | 15 | wildlife, omens, olives | 1.6–2.0x | 60–600 | 12–20 | |
| Garland maker | 15 | poppies, flowers | 1.4–1.6x | 70–250 | 8–12 | |
| Villa steward | 10 | olives (large) | 2.0–2.5x | 500–1,200 | 30–50 | omen 25% |

Renown levels (cumulative): 60, 180, 400, 700, 1,100, 1,600, 2,200. All numbers above are first-pass and live in `CONFIG`; `simulate()` will tune them.
