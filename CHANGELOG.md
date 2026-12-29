# Changelog

## v0.5: Many Hands (2026-12-29)

Five additions, chosen after playing v0.4.1 on phone and desktop and running simulated farms. Venafrum is still a simple sim: no zoom, no hero goal, no new failure states. Old saves load as they are, with no schema change.

### What playing v0.4.1 showed

| Finding | v0.4.1 | v0.5 |
|---|---|---|
| Harvesting and replanting a full farm | about 4 taps a bed, 22 beds a check-in | 2 taps for the whole farm |
| Emmer's share of income | 27% | 15% |
| Bronze left after 24 days, nothing to buy | about 45,000 | about 21,000, after buying nearly everything |
| Olives' share of income from day 6 (target 30 to 40%) | 28% | 37%, oil included |
| Average income a day from day 6 | about 3,000 | about 3,800 |

Numbers come from the built-in bot over 16 seeds and 24 days. A person will play differently.

### 1. Many hands
- **Harvest** takes every ripe bed in one tap, dearest first, until the horreum is full.
- **Replant** puts each bed's last crop back, using seeds you hold and buying common ones.
- Tapping a ripe bed harvests it at once.
- Back after 3 hours or more, a short scroll says what happened while you were away.

### 2. A market that moves
- Two crops a day are in demand and sell for half again as much.
- Each unit sold lowers that crop's price by 1.2%, down to half. Half of the drop recovers every 6 hours.
- Visitors still pay more than the stalls.

### 3. Regulars
- Orders served count for each of the six visitors, shown as three tokens beside the name. The full list is in the hut.
- **3 orders:** a standing favor. Marcus tells you tomorrow's demand, Aurelia speeds the lararium, Gaius saves seed, Tullia doubles omens, Flavia's bees work harder, Septimus keeps an olive sapling in stock.
- **8 orders:** pays 10% extra. **18 orders:** pays 20% extra, with a gift and a short scene.

### 4. The olive press and the barge to Rome (renown 5)
- The press turns 4 olives into 1 amphora of oil in 2 hours.
- Nonius the bargeman brings a cargo list and waits 2 days. A full deck pays double plus renown. A part load pays a little over base price. An empty deck costs nothing.
- Full cargoes unlock six keepsakes. Each appears in the yard in 3D and has a small perk.

### 5. Sound and music
- Built from the v0.3 sound scope, using its default answers. All of it is made in code in `sound.js`: no audio files and no licenses.
- A sound for every action, nature that follows the clock and the weather, and sparse lyre music. The recurring tune is after the Seikilos epitaph.
- Mute in the header, sliders under Sound in the footer. Nothing plays before the first tap.

### Also changed
- Visitors' everyday tablet lines are rewritten to `VOICE.md`. Story chapters and festivals keep their old wording.
- The hut opens regulars, keepsakes and the farming guide.
- The simulation bot no longer hoards goods until its horreum jams.

### Known limits
- Bronze still piles up once all six keepsakes are bought, around day 20.
- Sounds were checked for level and errors by machine. They need a listen on real speakers and an iPhone.

### Where things are
- All numbers: `CONFIG` in `index.html` (`prices`, `regulars`, `press`, `barge`, `keepsakes`).
- All new words: `STORY_DATA.barge`, `STORY_DATA.regulars` and `SAY`.
- Save fields, created on first use: `S.mkt`, `S.regulars`, `S.press`, `S.barge`, `S.keepsakes`.

## Earlier
v0.4.1 title screen, small phones, brighter night. v0.4 the augur, weather and Ferox. v0.3 water jars, one-screen layout, new 3D. v0.2 story, Roman UX, 3D. v0.1 the first prototype.
