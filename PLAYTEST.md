# Venafrum v1 playtest report (2026-12-13)

How it was run: `simulate(3)` (headless bot, check-ins at 7:00, 12:00, 17:00, 22:00, 3 seeds), an 8-day sim to see olives, and one live day at 600x in a real browser (phone width, with a reload mid-day). No console errors. Offline catch-up was verified (3h away = 22 of 30 emmer ticks).

## simulate(3), seed 20261212
| Day | Renown lvl | Income (as) | from orders | from market | Renown gained | Orders filled / expired | Harvests blocked (full horreum) | Horreum peak | Shrine used | Olive share |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 (Hut) | 774 | 350 | 424 | 94 | 8 / 0 | 4 | 57% of 30 | 7.8h | 0% |
| 2 | 3 (Homestead) | 1,269 | 522 | 747 | 117 | 11 / 3 | 4 | 51% of 45 | 8.1h | 0% |
| 3 | 3 (Homestead) | 1,741 | 601 | 1,140 | 109 | 9 / 1 | 6 | 47% of 60 | 7.3h | 0% |

Seeds 7 and 99 land within about 10% of these numbers.

## Mid game (same seed, days 4 to 8)
- Renown 4 and the governor's grant arrive on **day 4**. Olives then make **21 to 36% of income** (on target), and 20% of income over 8 days.
- Daily income climbs to 2,500 to 3,300 as.

## One live day at 600x (phone width, 144 real seconds)
- 553 as income (110 orders, 443 market), +63 renown, 5 filled / 7 expired, 27 harvests, 3 blocked, shrine 6.3h.
- More orders expired here because the tab was open and visible all day, so every tablet counted as "seen" and its 8h clock ran.

## Findings
1. **Coins pile up after day 5 (dead end).** Renown is the bottleneck: coins reach 11,000+ by day 8 with nothing to buy until renown 6. Fix options: a coin-to-renown sink (temple donations, a village festival), or cheaper renown gates.
2. **Dry-loving crops are the default winners.** Tiles start dry, so garlic, poppy and olive get a free +50% almost anywhere and reach 1.5x without planning. Garlic and emmer are the top earners (20 to 38% each). Thirsty crops need the river, a well or buckets. Option: make the default "plain" ground and add a "parched hillside" bonus only on the east bank.
3. **The market out-earns orders on volume (55 to 65%).** Orders pay 1.3 to 2.5x per item, but 4 slots cap them at about 8 to 11 a day. If you want orders to be the main income, raise order sizes or add a 5th slot at Farmstead.
4. **The shrine always gets used up** (7 to 8h a day: 3h recharge + 30 min x ~10 orders). Orders are its main fuel. Healthy, but it's never a real choice.
5. **Short crops are rare.** Lettuce and mint get under 5% of plantings, because 5h gaps favor 4 to 6h crops. That's the "balance per planting" rule working, but quick crops only shine in long sessions.
6. **The horreum matters.** 4 to 7 harvests a day get blocked, and the bot buys two upgrades by day 3.

## Design changes made during balancing (please confirm)
- **Coins rescaled down about 4x** (for example olive 20 as, emmer 7 as), and plot, well and upgrade costs raised. SCOPE.md's coin columns are now out of date; CONFIG is the source of truth.
- **Visitors wait until you see them.** An order's 8h clock starts when you first open the game after it arrives. Without this, everything that arrived overnight expired (7 to 10 expiries a day).
- **Beans don't eat their own rich soil.** Otherwise an all-fava field fed itself to 1.5x forever and dominated (34 to 47% of income).
- **Old olive trees stay put** after harvest (the open question from scope).

# v0.5 playtest (2026-12-29)

**How:** the old build (v0.4.1) was run on phone and desktop for 8 simulated days in the 3D view, and by the bot for 20 to 24 days. The new build was run the same way, plus a fresh farm on a phone screen using real taps through all seven tutorial steps, and an old save opened after 7 hours away.

## Old and new, 16 seeds, 24 days

| | v0.4.1 | v0.5 |
|---|---|---|
| Farms where the bot got stuck | 2 of 16 | 0 of 16 |
| Average income a day, from day 6 | 2,975 | 3,816 |
| Olive share of income, from day 6 | 28% | 37% |
| Emmer share of income | 27% | 15% |
| Villa reached | about day 17 | about day 17 |
| Bronze unspent on day 24 | about 45,000 | about 20,000 |

## Findings
1. **Chores beat choices late on.** A check-in on day 11 needed about 90 taps to harvest and replant 22 beds. Now it takes two.
2. **Fixed prices made one best crop.** Emmer won every day. Falling prices and daily demand spread planting out.
3. **Nothing to buy after day 12.** The barge's keepsakes help, but the bot owns all six by about day 24 and bronze piles up again. This is the first thing to fix next.
4. **The two stuck farms were a bot fault.** It filled the horreum with goods it refused to sell. A player can always sell.

## Not tested
- Sound by ear, on any speaker. Levels and errors were checked by machine only.
- A real phone. Phone checks used a phone-sized browser window.
