/* =====================================================================
   VENAFRUM · STORY
   Everything the game says in a story voice lives in STORY_DATA below:
   the uncle's land grant, one chapter per renown level, story orders
   (sealed tablets), real-calendar Roman festivals and temple donations.
   Edit the words here without touching index.html.

   Text markup: {latin|meaning} becomes a glossary word (<i class="la">).
   Speakers are keys of CAST. 'n' is the narrator.
   Loaded after the main script. index.html calls STORY.onFill(S, order)
   when a story order is delivered; everything else runs from here.
   ===================================================================== */
'use strict';

const STORY_DATA = {
  // Swap this one phrase if the grant should come from someone else (e.g. 'the colony').
  grantor: 'the governor',

  CAST: {
    n:        { name: '',          title: '',                     art: '📜' },
    lares:    { name: 'The lares', title: 'Your household gods',  art: '🏛️' },
    marcus:   { name: 'Marcus',    title: 'Forum stall trader',   art: '🧔', visitor: 'trader' },
    flavia:   { name: 'Flavia',    title: 'Garland maker',        art: '💐', visitor: 'garland' },
    gaius:    { name: 'Old Gaius', title: 'Retired legionary',    art: '🛡️', visitor: 'legionary' },
    aurelia:  { name: 'Aurelia',   title: 'Village healer',       art: '👵', visitor: 'healer' },
    tullia:   { name: 'Tullia',    title: 'Temple attendant',     art: '🕯️', visitor: 'temple' },
    septimus: { name: 'Septimus',  title: 'Villa steward',        art: '📜', visitor: 'steward' },
    decimus:  { name: 'Decimus',   title: 'Colony surveyor',      art: '📐', visitor: 'steward' },
    lucilla:  { name: 'Lucilla',   title: 'Trader from Capua',    art: '🧺', visitor: 'trader' },
    publius:  { name: 'Publius',   title: 'Your neighbor',        art: '👴', visitor: 'legionary' },
  },

  /* ---- chapters: one per renown level --------------------------------
     lines: 3 to 5 [speaker, text]. gift: items given when the scene opens.
     order: a sealed story tablet. It waits at the gate until delivered,
     and comes back later if you send it away. Pays 1.6x market. */
  chapters: {
    1: { title: 'Arrival', lines: [
        ['n', 'Venafrum, in the age of Augustus. Olive hills, a cold clear river, and a letter with your name on it.'],
        ['n', 'Your uncle Quintus marched twenty years under the eagles. When he laid down his shield, the colony granted him this strip of land on the Volturnus.'],
        ['n', 'Now it is yours. The hut leaks, the {lararium|household shrine} is dusty, and the beds are full of weeds.'],
        ['marcus', 'Salve, heir of Quintus! Your uncle grew the best lettuce on the river. Grow me two heads, and we will be friends.'],
        ['lares', 'Light a lamp for us. The household gods remember those who remember them.'],
      ] },
    2: { title: 'A wedding in the forum', lines: [
        ['flavia', 'Salve! I am Flavia. I braid the garlands for every wedding in Venafrum.'],
        ['flavia', 'Cornelia marries the baker\'s son on the next lucky day. She will wear the {flammeum|flame-colored bridal veil}, so I need red blossoms to match.'],
        ['marcus', 'And the guests will want cabbage. Old Cato swore by it: eat it raw with vinegar and you will never be ill.'],
        ['n', 'Poppy and cabbage seeds are in the forum now. Poppies bring the bees, and bees help every bed around them.'],
      ],
      order: { who: 'flavia', wants: { poppy: 3, cabbage: 2 }, renown: 20, extras: { seed_poppy: 3 },
        say: 'Red poppies for the veil, cabbage for the feast. Feliciter!',
        thanks: 'Talassio! The bride looked like a sunrise. Thank you, friend.' } },
    3: { title: 'The veteran\'s grain', lines: [
        ['gaius', 'So you are Quintus\'s heir. We shared a tent for eleven years, he and I. {Contubernales|tent-mates}.'],
        ['gaius', 'He left a sack of {far|emmer wheat} with me, the soldier\'s grain. {Puls|porridge} every morning, rain or sun. It is yours now.'],
        ['aurelia', 'Take some garlic too. Soldiers chewed it on the march, and it keeps harm away from any bed beside it.'],
        ['n', 'The forum builders will now dig you a well. Every tile beside a well stays wet.'],
      ],
      gift: { seed_emmer: 6 },
      order: { who: 'gaius', wants: { emmer: 4, garlic: 2 }, renown: 25, extras: { bucket: 2 },
        say: 'Grow your uncle\'s grain and bring me a little. I want to taste it once more.',
        thanks: 'That is the taste of the camp. Quintus would laugh to see you now.' } },
    4: { title: 'The olive deed', lines: [
        ['n', 'A man with a {groma|surveyor\'s cross} on his shoulder comes up the road, and a messenger in a clean tunic follows him.'],
        ['decimus', 'Decimus, surveyor of the colony. The old grove across the river was in your uncle\'s grant all along. A clerk copied the bronze map wrong.'],
        ['decimus', 'The record is fixed under {grantor}\'s seal. The hillside and its two old olive trees are yours.'],
        ['aurelia', 'Mint loves the shade of an olive. Grow some for my remedies, and I will pay you well.'],
        ['n', 'The poet Horace sang of olives that rival green Venafrum. Now a few of them are yours.'],
      ],
      order: { who: 'aurelia', wants: { mint: 3 }, renown: 25, extras: { sapling_olive: 1 },
        say: 'Mint from the shade of your new olives, please. Old Tertia\'s stomach again.',
        thanks: 'Here, a young olive from my own yard. Plant it where the sun stays all day.' } },
    5: { title: 'The woodpecker\'s tree', lines: [
        ['lucilla', 'Lucilla, up the road from Capua with a cart of cuttings. In Campania we let cucumber vines climb the trees.'],
        ['tullia', 'And this fig shoot comes from a tree grown from the {Ficus Ruminalis|the sacred fig in Rome}, where the she-wolf found Romulus and Remus.'],
        ['tullia', 'A woodpecker fed the twins as well. If one visits your fig, take it as a blessing.'],
        ['n', 'Figs cast shade, and cucumbers climb any tree beside them.'],
      ],
      gift: { sapling_fig: 1, seed_cucumber: 2 },
      order: { who: 'lucilla', wants: { cabbage: 3, garlic: 2 }, renown: 30, extras: { seed_cucumber: 3 },
        say: 'Cabbage and garlic for the road back south. I will pay in seeds and bronze.',
        thanks: 'Vale! Next spring I will tell all of Capua about your farm.' } },
    6: { title: 'The neighbor leaves for Rome', lines: [
        ['publius', 'My daughter married a clerk in Rome, and the gods have made me a grandfather!'],
        ['publius', 'I cannot farm the lower field from a fourth-floor flat in the {Subura|a crowded Roman quarter}. Your uncle always wanted it.'],
        ['marcus', 'Rome! All smoke and carts at night. Here we have the river, and good lettuce.'],
        ['n', 'The lower field is for sale at the forum builders.'],
      ],
      order: { who: 'publius', wants: { fava: 6, emmer: 4 }, renown: 30, extras: {},
        say: 'Beans and grain for the journey. It is a long walk on the Via Latina.',
        thanks: 'Look after the old field for me. Vale, neighbor!' } },
    7: { title: 'The steward\'s patron', lines: [
        ['septimus', 'My {dominus|master} has eaten your olives at three dinners now. He asks who grows them.'],
        ['septimus', 'He wants stone terraces on the hillside, where the trees catch the morning sun. He would sponsor them.'],
        ['n', 'In Rome, patrons build things and clients are remembered. Be generous and be seen.'],
        ['septimus', 'Fill his table once more, and we will talk about the terrace.'],
      ],
      order: { who: 'septimus', wants: { olive: 4, fig: 2, emmer: 4 }, renown: 40, extras: {},
        say: 'For my master\'s table. Only Venafran olives will do.',
        thanks: 'He was delighted. The stonemasons will come when you are ready.' } },
    8: { title: 'The harvest feast', lines: [
        ['n', 'People in the forum have a new name for your place: the villa by the river.'],
        ['gaius', 'Quintus would be proud. He always said the land gives back what you give it.'],
        ['flavia', 'Garlands on every post! Marcus brings the wine, Aurelia the honey cakes.'],
        ['septimus', 'My master sends his compliments, and his stonemasons. The hillside terrace can be yours.'],
        ['lares', 'Light a lamp for us, and one for Quintus. Then call everyone in. It is time to feast.'],
      ],
      order: { who: 'gaius', wants: { lettuce: 4, cabbage: 3, olive: 3 }, renown: 50, extras: { sapling_fig: 1 },
        say: 'For the feast! Everyone is bringing something, and we bring the best.',
        thanks: 'Io! What a night. The whole valley will talk about it until the next harvest.' } },
  },

  /* ---- festivals on the real Roman calendar ---------------------------
     from/to: [month, day], inclusive. During a festival:
     - the first visit shows its scene (and gives its gift, by renown),
     - each day one festival guest brings a sealed tablet (gone when the festival ends),
     - the temple accepts donations: spare bronze becomes renown. */
  festivals: [
    { id: 'saturnalia', name: 'Saturnalia', from: [12, 17], to: [12, 23], god: 'Saturn', temple: 'Temple of Saturn',
      hosts: ['marcus', 'tullia', 'gaius', 'flavia'], wants: ['fava', 'emmer', 'cabbage', 'fig', 'olive'],
      lines: [
        ['marcus', 'Io Saturnalia! The courts are shut, the schools are out, and everyone wears the {pilleus|felt cap of a freed slave}, masters too.'],
        ['n', 'For seven days the world turns upside down. Masters serve dinner to their households, and friends gamble for walnuts.'],
        ['tullia', 'At the temple they loosen the wool bonds on old Saturn\'s feet. He was the first farmer, so bring him a gift if you can spare one.'],
        ['marcus', 'And here is my gift to you: a {cereus|wax taper} for the long nights, and seeds for when the days grow long again.'],
      ],
      gifts: [{ level: 1, items: { seed_fava: 4, bucket: 1 } }, { level: 4, items: { sapling_olive: 1, bucket: 1 } }],
      says: ['Io Saturnalia! My master is serving dinner to the whole household tonight, and he cannot cook.',
             'Our king of the Saturnalia, chosen by lot, demands a feast. He is eight years old.',
             'A gift for a gift: that is the rule this week. Io!',
             'Honey cakes for the neighbors. Spare a little?'],
      lastSay: 'The last day: the {Sigillaria|day of little clay figurines}! Everyone swaps tiny gifts. Here is mine.' },
    { id: 'kalendae', name: 'Kalends of January', from: [1, 1], to: [1, 1], god: 'Janus', temple: 'Shrine of Janus',
      hosts: ['marcus', 'aurelia'], wants: ['fig', 'lettuce', 'cabbage'],
      lines: [
        ['n', 'The Kalends of January. A new year begins, and in Rome the new consuls take office.'],
        ['marcus', 'Felix annus! We trade {strenae|new year\'s gifts}: honeyed figs and dates, so the year stays sweet.'],
        ['n', 'Two-faced Janus looks back at the old year and ahead to the new. Say only kind words today.'],
      ],
      gifts: [{ level: 1, items: { seed_cabbage: 3 } }, { level: 5, items: { sapling_fig: 1 } }],
      says: ['Something sweet for the new year, please. It is good luck.'] },
    { id: 'compitalia', name: 'Compitalia', from: [1, 3], to: [1, 5], god: 'the Lares of the crossroads', temple: 'Crossroads shrine',
      hosts: ['gaius', 'aurelia'], wants: ['emmer', 'garlic', 'fava'],
      lines: [
        ['n', 'The Compitalia. Every household hangs little wool dolls at the crossroads shrine, one for each person inside.'],
        ['gaius', 'The lares of the crossroads watch the roads and the fields. Old soldiers never forget the roads.'],
        ['aurelia', 'We bake honey cakes for the shrine. Bring your grain, and I will bake one for your house too.'],
      ],
      gifts: [{ level: 1, items: { bucket: 1 } }],
      says: ['Grain for the crossroads cakes, neighbor.'] },
    { id: 'terminalia', name: 'Terminalia', from: [2, 23], to: [2, 23], god: 'Terminus', temple: 'Boundary stone',
      hosts: ['publius', 'gaius'], wants: ['emmer', 'fava'],
      lines: [
        ['n', 'The Terminalia. Neighbors meet at the boundary stone between their fields, crown it with garlands and share a cake.'],
        ['publius', 'Terminus guards every border. Even ours, though we have never once argued over it.'],
        ['n', 'Good fences, good friends. Today, both sides of the stone eat well.'],
      ],
      says: ['A cake for the boundary stone. Grain from both our fields!'] },
    { id: 'matronalia', name: 'Matronalia', from: [3, 1], to: [3, 1], god: 'Juno Lucina', temple: 'Grove of Juno',
      hosts: ['flavia', 'aurelia'], wants: ['poppy', 'mint', 'lettuce'],
      lines: [
        ['flavia', 'The Kalends of March, and the Matronalia! Husbands give gifts to their wives, and the women climb to Juno\'s grove.'],
        ['aurelia', 'Juno Lucina watches over mothers and babies. I will be busy this spring.'],
        ['flavia', 'Every matron wants flowers in her hair today. Every single one.'],
      ],
      says: ['Flowers for the matrons. All of them, and quickly!'] },
    { id: 'cerealia', name: 'Cerealia', from: [4, 12], to: [4, 19], god: 'Ceres', temple: 'Temple of Ceres',
      hosts: ['gaius', 'marcus', 'tullia'], wants: ['emmer', 'fava', 'cabbage'],
      lines: [
        ['tullia', 'The Cerealia! Ceres gave people grain and taught them to plough. Today we dress in white for her.'],
        ['gaius', 'Every legion marched on her gift. Never forget it.'],
        ['n', 'The young wheat is green in every field. Ceres smiles on those who sow.'],
      ],
      gifts: [{ level: 1, items: { seed_fava: 4 } }, { level: 3, items: { seed_emmer: 6 } }],
      says: ['Grain for the goddess, and a little for my table.', 'White tunics and fresh bread. Spare some?'] },
    { id: 'parilia', name: 'Parilia', from: [4, 21], to: [4, 21], god: 'Pales', temple: 'Shrine of Pales',
      hosts: ['marcus', 'gaius'], wants: ['fava', 'lettuce'],
      lines: [
        ['n', 'The Parilia, Rome\'s birthday. Shepherds sweep their folds, and young people leap over bonfires of straw.'],
        ['marcus', 'Happy birthday, Roma! Seven hundred and some years old, and still the loudest city in the world.'],
        ['gaius', 'I jumped the fire once in full armor. Once.'],
      ],
      says: ['Beans and greens for the birthday table!'] },
    { id: 'robigalia', name: 'Robigalia', from: [4, 25], to: [4, 25], god: 'Robigus', temple: 'Grove of Robigus',
      hosts: ['gaius', 'aurelia'], wants: ['emmer', 'garlic'],
      lines: [
        ['n', 'The Robigalia. A procession walks out of town to ask Robigus to keep the red rust off the wheat.'],
        ['aurelia', 'I bring garlic too. It never hurts to have two kinds of protection.'],
        ['gaius', 'Clean grain, full bellies, a quiet year. That is all an old man prays for.'],
      ],
      gifts: [{ level: 3, items: { seed_garlic: 4 } }],
      says: ['A little grain for the procession, if you can.'] },
    { id: 'floralia', name: 'Floralia', from: [4, 28], to: [5, 3], god: 'Flora', temple: 'Temple of Flora',
      hosts: ['flavia', 'tullia', 'marcus'], wants: ['poppy', 'mint', 'cabbage'],
      lines: [
        ['flavia', 'The Floralia! Six days of flowers, bright clothes and games. This is my busiest week of the year.'],
        ['tullia', 'Flora makes the blossoms open and the fruit set. Bees love her even more than we do.'],
        ['n', 'Everyone wears color. Even Old Gaius has a garland, and pretends not to.'],
      ],
      gifts: [{ level: 2, items: { seed_poppy: 4 } }],
      says: ['Garlands for the games, and quickly!', 'Red and gold blossoms, as many as you can spare.'] },
    { id: 'vestalia', name: 'Vestalia', from: [6, 7], to: [6, 15], god: 'Vesta', temple: 'Hearth of Vesta',
      hosts: ['marcus', 'aurelia'], wants: ['emmer', 'fava'],
      lines: [
        ['n', 'The Vestalia. Vesta keeps the hearth fire, and this week the bakers and millers take a holiday.'],
        ['marcus', 'Even the mill donkeys get garlands and a day off. I am jealous of the donkeys.'],
        ['aurelia', 'Bring grain for the sacred cakes. Simple food, made with care.'],
      ],
      says: ['Grain for the hearth cakes, friend.'] },
    { id: 'neptunalia', name: 'Neptunalia', from: [7, 23], to: [7, 23], god: 'Neptune', temple: 'Shrine of Neptune',
      hosts: ['marcus', 'flavia'], wants: ['cucumber', 'lettuce', 'mint'],
      lines: [
        ['n', 'The Neptunalia, in the hottest days of summer. People build leafy huts by the river and sit in the shade.'],
        ['marcus', 'Neptune keeps the water flowing. And we keep the wine cool in the Volturnus.'],
        ['flavia', 'Something cool and green, please. It is far too hot to braid garlands.'],
      ],
      says: ['Something cool from the river beds, please!'] },
    { id: 'consualia', name: 'Consualia', from: [8, 21], to: [8, 21], god: 'Consus', temple: 'Altar of Consus',
      hosts: ['gaius', 'marcus'], wants: ['emmer', 'fava', 'garlic'],
      lines: [
        ['n', 'The Consualia. Consus guards the stored harvest. His altar stays buried all year and is uncovered only today.'],
        ['gaius', 'Horses and mules rest, with flowers on their heads. Then the races.'],
        ['n', 'A good day to look into your {horreum|storehouse} and give thanks for what is inside.'],
      ],
      says: ['Grain for the altar of Consus.'] },
    { id: 'volturnalia', name: 'Volturnalia', from: [8, 27], to: [8, 27], god: 'Volturnus', temple: 'Riverbank shrine',
      hosts: ['tullia', 'flavia'], wants: ['poppy', 'lettuce', 'mint'],
      lines: [
        ['tullia', 'Today is the Volturnalia, the feast of our own river. The Volturnus has a god, and he has watered your beds all year.'],
        ['flavia', 'We throw flowers into the water. They float all the way to the sea.'],
        ['n', 'Every riverside tile on your farm owes the god a thank-you.'],
      ],
      gifts: [{ level: 1, items: { bucket: 2 } }],
      says: ['Flowers for the river god, please.'] },
    { id: 'meditrinalia', name: 'Meditrinalia', from: [10, 11], to: [10, 11], god: 'Meditrina', temple: 'Shrine of Meditrina',
      hosts: ['aurelia'], wants: ['mint', 'garlic'],
      lines: [
        ['aurelia', 'The Meditrinalia. We taste the new wine with the old and say the old words:'],
        ['aurelia', '{Novum vetus vinum bibo, novo veteri morbo medeor|I drink new and old wine, I cure new and old illness}.'],
        ['n', 'Whether it works or not, everyone feels better.'],
      ],
      says: ['Herbs for the healing wine.'] },
    { id: 'fontinalia', name: 'Fontinalia', from: [10, 13], to: [10, 13], god: 'Fons', temple: 'Spring of Fons',
      hosts: ['flavia', 'tullia'], wants: ['poppy', 'mint'],
      lines: [
        ['n', 'The Fontinalia. People throw garlands into the springs and crown the wells with flowers.'],
        ['flavia', 'Every well in Venafrum wants a garland. Even yours!'],
        ['tullia', 'Fons keeps the water sweet. A small thank-you goes a long way.'],
      ],
      says: ['Flowers for the wells and springs!'] },
  ],

  /* ---- temple donations during festivals -----------------------------
     Each gift can be given once per festival day. Prices grow with renown,
     so spare bronze always has a use. About 15 as per renown: worse than
     serving visitors, better than letting coins pile up. */
  donate: {
    asPerRenown: 15, levelScale: 0.5, favorMinutes: 30,
    gifts: [
      { id: 'lamp',  name: '{lucerna|oil lamp}',        desc: 'A small oil lamp lit at the altar.', base: 30 },
      { id: 'cake',  name: '{libum|sacred cake}',       desc: 'A honey and cheese cake, baked fresh.', base: 100 },
      { id: 'votum', name: 'bronze {votum|votive gift}', desc: 'A little bronze figure with your name on it. Also brings a favorable half hour.', base: 300, favor: true },
    ],
  },

  festivalOrder: { mult: 1.6, renownBase: 10, renownPerLevel: 4 },
  storyOrderMult: 1.6,
};

/* =====================================================================
   ENGINE
   Saved state lives in S.story (created on first use, safe on old saves):
   { v, seen:[ids], queue:[scenes], pending:[order specs], fest:{}, done:{}, donated:{} }
   ===================================================================== */
const STORY = (() => {
  const D = STORY_DATA;
  let forced = null; // debug: pretend a festival is on

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fill = s => String(s).replace(/\{grantor\}/g, D.grantor);
  const rich = s => esc(fill(s)).replace(/\{([^|}]+)\|([^}]+)\}/g, (_, w, g) => `<i class="la" data-gloss="${g}" title="${g}">${w}</i>`);
  const plain = s => fill(s).replace(/\{([^|}]+)\|[^}]+\}/g, '$1');
  const hash = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const itemName = id => (ITEMS[id] ? ITEMS[id].name.toLowerCase() : id);
  const roman = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || String(n);

  function state(S) {
    if (S.story && S.story.v) return S.story;
    const st = S.story = { v: 1, seen: [], queue: [], pending: [], fest: {}, done: {}, donated: {} };
    // A new farm sees the prologue. An older save sees the prologue, then its current chapter.
    queueScene(S, 'ch1');
    const l = level(S);
    for (let i = 2; i < l; i++) st.seen.push('ch' + i);
    if (l >= 2) startChapter(S, l);
    return st;
  }
  function queueScene(S, id, extra) {
    const st = S.story;
    if (st.seen.includes(id) || st.queue.some(q => q.id === id)) return;
    st.queue.push(Object.assign({ id }, extra || {}));
  }
  function startChapter(S, l) {
    const ch = D.chapters[l]; if (!ch) return;
    queueScene(S, 'ch' + l);
    if (ch.order && !S.story.done['ch' + l] && !S.story.pending.some(p => p.id === 'ch' + l))
      S.story.pending.push({ id: 'ch' + l, kind: 'chapter', level: l });
  }

  /* ---- festivals (real local calendar, game clock) ---- */
  function festivalAt(t) {
    const d = new Date(t), y = d.getFullYear(), md = (d.getMonth() + 1) * 100 + d.getDate();
    if (forced) { const f = D.festivals.find(x => x.id === forced); if (f) return info(f, y, d); }
    for (const f of D.festivals) {
      const a = f.from[0] * 100 + f.from[1], b = f.to[0] * 100 + f.to[1];
      if (a <= b ? md >= a && md <= b : md >= a || md <= b) return info(f, (a > b && md <= b) ? y - 1 : y, d);
    }
    return null;
  }
  function info(f, startYear, d) {
    let start = new Date(startYear, f.from[0] - 1, f.from[1]);
    let end = new Date(startYear + (f.to[0] < f.from[0] ? 1 : 0), f.to[0] - 1, f.to[1] + 1); // midnight after the last day
    if (forced === f.id) { start = new Date(d.getFullYear(), d.getMonth(), d.getDate()); end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 2); }
    const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const days = Math.round((end - start) / DAY), day = Math.round((today - start) / DAY) + 1;
    return { f, key: f.id + ':' + start.getFullYear(), dayKey: f.id + ':' + today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate(),
      day, days, end: end.getTime(), last: day === days };
  }

  /* ---- story orders (sealed tablets) ---- */
  function buildOrder(S, p) {
    let who, wants, renown, extras, say, mult;
    if (p.kind === 'chapter') {
      const o = D.chapters[p.level].order;
      ({ who, wants, renown, extras, say } = o); mult = D.storyOrderMult;
    } else {
      const fi = D.festivals.find(f => f.id === p.fest), h = hash(p.id), lvl = level(S);
      const can = fi.wants.filter(id => itemUnlocked(S, id));
      const pool = can.length ? can : ['lettuce'];
      const ids = new Set([pool[h % pool.length]]);
      if (pool.length > 1 && h % 3 === 0) ids.add(pool[(h >>> 3) % pool.length]);
      const scale = CONFIG.visitors.qtyScaleByTier[tier(S)] || 1;
      wants = {};
      for (const id of ids) { const r = CONFIG.visitors.qty[id] || [2, 4]; wants[id] = Math.max(1, Math.round(r[1] * scale)); }
      who = fi.hosts[h % fi.hosts.length];
      renown = D.festivalOrder.renownBase + D.festivalOrder.renownPerLevel * lvl;
      const seedable = [...ids].filter(id => !CROPS[id].rare);
      extras = seedable.length ? { [seedId(seedable[0])]: 3 } : { bucket: 1 };
      say = p.last && fi.lastSay ? fi.lastSay : fi.says[(h >>> 5) % fi.says.length];
      mult = D.festivalOrder.mult;
    }
    const c = D.CAST[who];
    const lines = Object.entries(wants).map(([id, qty]) => ({ id, qty, coins: Math.round(qty * ITEMS[id].value * mult) }));
    return { visitor: c.visitor || 'trader', name: c.name, title: c.title, lines,
      coins: lines.reduce((a, l) => a + l.coins, 0), renown, extras: Object.assign({}, extras),
      say: plain(say), arrived: S.now, expires: null, hurry: false, story: p.id };
  }
  const inSlot = (S, id) => S.slots.find(s => s.order && s.order.story === id);
  function placeOrders(S) {
    const st = S.story;
    for (const p of st.pending) {
      if (inSlot(S, p.id)) continue;
      if (st.queue.some(q => q.id === p.id)) continue; // the scene comes first
      const slot = S.slots.find(s => !s.order);
      if (!slot) return;
      slot.order = buildOrder(S, p);
    }
  }

  /* ---- tick: runs on a timer; safe to call any time ---- */
  function step(S) {
    if (!S || !S.slots) return;
    const st = state(S), l = level(S);
    for (let i = 2; i <= l; i++) if (!st.seen.includes('ch' + i) && !st.done['ch' + i]) startChapter(S, i);
    const fe = S.tutorial >= 3 ? festivalAt(S.now) : null; // no festivals until Marcus's first lettuce is delivered
    if (fe) {
      if (!st.fest[fe.key]) { st.fest[fe.key] = 1; queueScene(S, 'fest:' + fe.key, { fest: fe.f.id }); }
      if (!st.done[fe.dayKey] && !st.pending.some(p => p.id === fe.dayKey))
        st.pending.push({ id: fe.dayKey, kind: 'fest', fest: fe.f.id, until: fe.end, last: fe.last });
    }
    // festival tablets leave when their day's festival ends; nothing is lost but the chance
    st.pending = st.pending.filter(p => {
      if (p.kind !== 'fest' || S.now < p.until) return true;
      const s = inSlot(S, p.id); if (s) { s.order = null; s.next = S.now + CONFIG.visitors.arrivalMinutes * MIN; }
      return false;
    });
    placeOrders(S);
  }

  // Hook from fillOrder() in index.html.
  function onFill(S, o) {
    const st = state(S);
    st.done[o.story] = 1;
    st.pending = st.pending.filter(p => p.id !== o.story);
    const m = /^ch(\d+)$/.exec(o.story), ch = m && D.chapters[m[1]];
    if (ch && ch.order.thanks) emit(`${o.name}: “${plain(ch.order.thanks)}”`, 'good');
  }

  function giveItems(S, items) {
    const got = [];
    for (const [id, n] of Object.entries(items || {})) if (ITEMS[id]) { addInv(S, id, n); got.push(n + ' ' + itemName(id)); }
    if (got.length) emit('Received ' + got.join(', ') + '.', 'good');
  }
  function sceneOf(S, q) {
    if (q.id.startsWith('ch')) { const n = +q.id.slice(2), ch = D.chapters[n]; return { kicker: 'Caput ' + roman(n), title: ch.title, lines: ch.lines, gift: ch.gift }; }
    const f = D.festivals.find(x => x.id === q.fest);
    const g = (f.gifts || []).filter(x => level(S) >= x.level).pop();
    return { kicker: 'Feriae · ' + f.god, title: f.name, lines: f.lines, gift: g && g.items };
  }
  function finishScene(S) {
    const st = state(S), q = st.queue.shift(); if (!q) return;
    if (!st.seen.includes(q.id)) { st.seen.push(q.id); giveItems(S, sceneOf(S, q).gift); }
    placeOrders(S);
  }

  /* ---- temple donations ---- */
  function donations(S) {
    const fe = S.tutorial >= 3 ? festivalAt(S.now) : null; if (!fe) return null;
    const scale = 1 + D.donate.levelScale * (level(S) - 1);
    const given = (state(S).donated || {})[fe.dayKey] || [];
    return { fe, gifts: D.donate.gifts.map(g => { const price = Math.round(g.base * scale / 5) * 5;
      return Object.assign({}, g, { price, renown: Math.round(price / D.donate.asPerRenown), given: given.includes(g.id) }); }) };
  }
  function donate(S, gid) {
    const d = donations(S); if (!d) return fail('No festival today.');
    const g = d.gifts.find(x => x.id === gid); if (!g || g.given) return fail('Already given today.');
    if (!spend(S, g.price)) return fail('Not enough bronze.');
    const st = state(S); st.donated = st.donated || {};
    for (const k of Object.keys(st.donated)) if (k !== d.fe.dayKey) delete st.donated[k]; // keep only today
    (st.donated[d.fe.dayKey] = st.donated[d.fe.dayKey] || []).push(g.id);
    addRenown(S, g.renown);
    if (g.favor) S.favorableUntil = Math.max(S.now, S.favorableUntil) + D.donate.favorMinutes * MIN;
    emit(`${d.fe.f.god} accepts your ${plain(g.name)}: +${g.renown} renown${g.favor ? ' and a favorable half hour' : ''}.`, 'omen');
    return ok();
  }

  /* =====================================================================
     UI: scroll scenes, festival ribbon, temple, chronicle.
     Own DOM and CSS (prefix st-), so the UX pass can restyle it freely.
     ===================================================================== */
  function ui() {
    const css = document.createElement('style');
    css.id = 'storyCss';
    css.textContent = `
#stLayer{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(40,28,18,.45);padding:16px}
#stLayer.hidden{display:none}
.st-scroll{position:relative;max-width:440px;width:100%;max-height:86vh;overflow:auto;background:linear-gradient(90deg,#e9d6ad,#f6ead0 12%,#f6ead0 88%,#e9d6ad);color:#3a2c20;border-radius:6px;padding:16px 20px 14px;box-shadow:0 8px 30px rgba(0,0,0,.35);border-top:9px solid #8a6438;border-bottom:9px solid #8a6438}
.st-kicker{font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#8a3c1e;text-align:center}
.st-title{font-size:21px;margin:2px 0 12px;text-align:center;font-variant:small-caps;letter-spacing:1px}
.st-line{display:flex;gap:10px;margin:0 0 10px;align-items:flex-start}
.st-line .av{font-size:24px;line-height:1;flex:none;width:30px;text-align:center}
.st-line b{display:block;font-size:13px;color:#8a3c1e}
.st-line.n p{font-style:italic}
.st-line p{margin:0}
.st-gift{background:rgba(107,122,53,.15);border-radius:6px;padding:6px 10px;font-size:14px;margin:4px 0 10px}
.st-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.st-row button,.st-btn{min-height:44px;border:0;border-radius:8px;padding:10px 14px;font:inherit;font-weight:bold;cursor:pointer;background:#b4552d;color:#fff8ec;box-shadow:0 2px 0 #8a3c1e}
.st-row button.ghost{background:#e7d9bf;color:#3a2c20;box-shadow:0 2px 0 #d9c7a6}
.st-btn:disabled{background:#d9c7a6;color:#6b5a48;box-shadow:none;cursor:default}
i.la{text-decoration:underline dotted;cursor:help}
#stRibbon{display:flex;align-items:center;gap:8px;background:linear-gradient(90deg,#8a3c1e,#b4552d);color:#fff8ec;border-radius:10px;padding:6px 10px;margin-bottom:10px;font-size:14px}
#stRibbon.hidden{display:none}
#stRibbon span{flex:1}
#stRibbon button{min-height:40px;border:0;border-radius:8px;padding:6px 10px;background:#fff3d6;color:#8a3c1e;font:inherit;font-weight:bold;cursor:pointer}
.st-gifts{display:grid;gap:8px;margin:8px 0 12px}
.st-gifts>div{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.45);border-radius:8px;padding:8px}
.st-gifts>div>span{flex:1;font-size:14px}
.st-gifts small{display:block;color:#6b5a48}
.st-ch{display:block;width:100%;text-align:left;margin:0 0 6px;background:rgba(255,255,255,.5);border:0;border-radius:8px;padding:10px;font:inherit;cursor:pointer;min-height:44px}
.tablet.sealed .wax{position:relative;box-shadow:inset 0 0 0 2px #b4552d}
.tablet.sealed .wax:after{content:"";position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#d9825a,#8a3c1e 70%);box-shadow:0 1px 2px rgba(0,0,0,.4)}`;
    document.head.appendChild(css);

    const layer = document.createElement('div'); layer.id = 'stLayer'; layer.className = 'hidden';
    document.body.appendChild(layer);
    const ribbon = document.createElement('div'); ribbon.id = 'stRibbon'; ribbon.className = 'hidden';
    const host = document.getElementById('fieldWrap') || document.body;
    host.insertBefore(ribbon, host.firstChild);

    let mode = null; // 'scene' | 'temple' | 'chronicle' | 'reread'
    const game = () => window.venafrum && window.venafrum.state;
    const commit = () => { if (window.venafrum) window.venafrum.act('story'); }; // main act() saves and redraws

    function lineHtml([who, text]) {
      const c = D.CAST[who] || D.CAST.n;
      return `<div class="st-line ${who === 'n' ? 'n' : ''}"><span class="av">${who === 'n' ? '' : c.art}</span><div>${c.name ? `<b>${esc(c.name)}</b>` : ''}<p>${rich(text)}</p></div></div>`;
    }
    function sceneHtml(sc, foot) {
      const gift = sc.gift ? `<div class="st-gift">Gift: ${Object.entries(sc.gift).map(([id, n]) => `${art(id)} ${n} ${esc(itemName(id))}`).join(', ')}</div>` : '';
      return `<div class="st-scroll papyrus papyrus-rolled" role="dialog" aria-label="${esc(sc.title)}"><div class="st-kicker">${esc(sc.kicker)}</div><div class="st-title">${esc(sc.title)}</div>${sc.lines.map(lineHtml).join('')}${gift}<div class="st-row">${foot}</div></div>`;
    }
    function show(html, m) { mode = m; layer.innerHTML = html; layer.classList.remove('hidden'); }
    function hide() { mode = null; layer.classList.add('hidden'); layer.innerHTML = ''; }

    function templeHtml(S) {
      const d = donations(S); if (!d) return null;
      const f = d.fe.f;
      return `<div class="st-scroll papyrus papyrus-rolled"><div class="st-kicker">${esc(f.name)} · day ${roman(d.fe.day)} of ${roman(d.fe.days)}</div><div class="st-title">${esc(f.temple)}</div>
        <p style="margin:0 0 6px">Spare bronze becomes renown. Each gift can be given once a day while the festival lasts.</p>
        <div class="st-gifts">${d.gifts.map(g => `<div><span><b>${rich(g.name)}</b><small>${esc(g.desc)} +${g.renown} renown.</small></span>
          <button class="st-btn" data-st="donate" data-id="${g.id}" ${g.given || S.coins < g.price ? 'disabled' : ''}>${g.given ? 'Given' : ART.coin + ' ' + g.price}</button></div>`).join('')}</div>
        <div class="st-row"><button class="ghost" data-st="close">Vale</button></div></div>`;
    }
    function chronicleHtml(S) {
      const st = state(S);
      const chs = st.seen.filter(id => /^ch\d+$/.test(id)).sort((a, b) => a.slice(2) - b.slice(2)).map(id => { const n = +id.slice(2);
        return `<button class="st-ch" data-st="reread" data-id="${id}">Caput ${roman(n)} · ${esc(D.chapters[n].title)}</button>`; });
      const fests = st.seen.filter(id => id.startsWith('fest:')).map(id => { const [, fid, yr] = id.split(':'), f = D.festivals.find(x => x.id === fid);
        return f ? `<button class="st-ch" data-st="reread" data-id="${id}">${esc(f.name)}, ${yr}</button>` : ''; });
      return `<div class="st-scroll papyrus papyrus-rolled"><div class="st-kicker">Liber</div><div class="st-title">The farm's chronicle</div>${chs.join('') || '<p>Nothing written yet.</p>'}${fests.join('')}
        <p style="font-size:13px;color:#6b5a48">A new chapter opens at each renown level. Festivals follow the real Roman calendar.</p><div class="st-row"><button class="ghost" data-st="close">Close</button></div></div>`;
    }

    function tick() {
      const S = game(); if (!S) return;
      step(S);
      const fe = S.tutorial >= 3 ? festivalAt(S.now) : null;
      if (fe) {
        const txt = `<span>🎉 <b>${esc(fe.f.name)}</b> · day ${fe.day} of ${fe.days}</span><button data-st="temple">${esc(fe.f.temple)}</button>`;
        if (ribbon.innerHTML !== txt) ribbon.innerHTML = txt;
        ribbon.classList.remove('hidden');
      } else ribbon.classList.add('hidden');
      if (mode === 'temple') { const h = templeHtml(S); if (!h) hide(); }
      const sheet = document.getElementById('sheet');
      const sheetOpen = sheet && !sheet.classList.contains('hidden');
      if (!mode && !sheetOpen && S.story.queue.length) {
        const q = S.story.queue[0], sc = sceneOf(S, q), first = q.id === 'ch1';
        show(sceneHtml(sc, (first ? '' : '<button class="ghost" data-st="skip">Skip</button>') + `<button data-st="next">${first ? 'Begin' : 'Continue'}</button>`), 'scene');
      }
    }

    document.addEventListener('click', e => {
      const el = e.target.closest('[data-st]');
      if (!el) { if (e.target === layer && mode && mode !== 'scene') hide(); return; }
      if (el.disabled) return;
      const S = game(); if (!S) return;
      const a = el.dataset.st;
      if (a === 'next' || a === 'skip') { finishScene(S); hide(); commit(); tick(); }
      else if (a === 'close') hide();
      else if (a === 'temple') { const h = templeHtml(S); if (h) show(h, 'temple'); }
      else if (a === 'donate') { const r = donate(S, el.dataset.id); if (!r.ok) emit(r.msg); commit(); const h = templeHtml(S); if (h) layer.innerHTML = h; }
      else if (a === 'chronicle') show(chronicleHtml(S), 'chronicle');
      else if (a === 'reread') {
        const id = el.dataset.id, sc = sceneOf(S, id.startsWith('fest:') ? { id, fest: id.split(':')[1] } : { id });
        sc.gift = null;
        show(sceneHtml(sc, '<button class="ghost" data-st="chronicle">Back</button><button data-st="close">Close</button>'), 'reread');
      }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && mode && mode !== 'scene') hide(); });

    setInterval(tick, 500);
    tick();
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();
  }

  return {
    DATA: D, step, onFill, festivalAt, donate, donations, state,
    debug: { festival(id) { forced = id || null; }, replay(S) { S.story = null; } },
  };
})();
if (typeof window !== 'undefined') window.STORY = STORY;
