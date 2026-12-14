# Venafrum v0.4: The Augur and the Dog (draft for review)

v0.3 is tagged (water jars, Macellum, one-screen layout, rustic finish, new 3D). v0.4 adds two small things and stays a simple sim. **No zoom, no hero goal.**

## 1. The Augur (weather and forecast)

**Who he is.** Tertius the augur reads the flight of birds. He arrives at the fence as a normal visitor with a sealed tablet. His order is 3 poppies and 2 garlic, which are crops he burns as offerings. He comes once you reach renown 3.

**What his order unlocks.** Once you fill his order, he "comes" for good: weather begins on the farm, and he posts a forecast every morning. Before that there is no weather, so new players never get surprise penalties.

**Weather.** Weather changes in 6-hour watches (*vigiliae*), using the same game clock and seeded randomness.

| Weather | Chance | Effect on the rules | Looks like |
|---|---|---|---|
| ☀️ Clear (*serenum*) | ~65% | None. Same as today. | Today's scene |
| 🌧️ Rain (*imber*) | ~20% | Every tile counts as wet, like today's rain happening. Thirsty crops gain; dry-lovers (poppy, garlic, fig, olive) lose. | Rain, darker sky, river ripples |
| 🔥 Heat (*aestus*) | ~15% | Plain ground counts as parched. River, well and jar tiles stay wet. Dry-lovers gain; thirsty crops on plain ground lose. | Heat haze, bleached light |

- Weather only changes growth points while a crop is growing. It never kills or spoils a crop (ripe crops already never spoil).
- Water jars still work in heat, so a forecast gives you a reason to plan where your jars go.

**Forecast.**
- A small weather sign sits in the top bar next to the date.
- Tap it to see the augur's scroll: the current watch and the next 4 watches (24 hours), each with its icon and a one-line Latin-flavored omen. An example: "Swallows fly low over the Volturnus: rain by the second watch."
- The forecast is always right in v0.4, because a simple sim should reward planning, not luck.
- The tile sheet's chips show today's weather effect, for example "🌧️ Rain: wet".

**Balance target.** Over a week, weather should be close to neutral, with total income within ±5% of no weather. A good forecast lets a careful player gain a little. I'll check this with the simulation, and the bot will plant around the forecast.

## 2. The dog (one roaming figure)

- A farm dog, named Ferox ("fierce", a joke for a sleepy dog), made in low-poly 3D by the art thread.
- Purely for charm, with no rules. It wanders the paths, naps in the grove's shade at midday, trots to the fence gap when a visitor arrives, and sleeps by the hut at night.
- Tap it and it wags and sits for a moment. Nothing else.
- In Simple graphics, a small 🐕 emoji sits in the yard.

## 3. Build order
1. **Integrator:** weather engine (watches, effects, forecast, save field `S.weather`, no schema bump) plus the Augur visitor and unlock.
2. **Story:** the augur's lines, the omens per weather, and his introduction scroll.
3. **UX:** the weather sign in the top bar, the forecast scroll, and the tile chip.
4. **Art:** rain and heat looks, and the dog.
5. Run the sims, test on the phone, republish, and tag v0.4.

## Questions for Ozzie
1. **Weather before the augur:** should there be none until he comes (my pick), or random weather from day 1 that he then lets you predict?
2. **Forecast accuracy:** always right (my pick), or right about 80% of the time for a little suspense?
3. **The dog:** charm only (my pick), or one small job, such as scaring off a crow or now and then digging up a coin?
4. **Names:** are Tertius the augur and Ferox the dog OK?
