SHOPS.armory = keys(CORE).filter((id)=>'wras'.includes(CORE[id].t) && CORE[id].price <= 200);
SHOPS.apothecary = keys(CORE).filter((id)=>CORE[id].t === 'p');
SHOPS.store = [
    ...SHOPS.armory,
    ...SHOPS.apothecary
].filter((id)=>CORE[id].price <= 100);

function stock(t) {
    let a = [
        ...SHOPS.armory
    ], b = [
        ...SHOPS.apothecary
    ];
    for (let o of Treasure.tables.flat()){
        let i = item(o.id);
        if (i.t === 'scroll') {
            let k = o.id.slice(7), l = SPELLS[k].lvl;
            if (l <= 2 * t - 1 && l >= 2 * t - 4 && !revives.includes(k)) b.push(o.id);
        } else if (o.t < t && o.w >= 4) {
            if ('wras'.includes(i.t) && o.t >= t - 2) a.push(o.id);
            if ([
                'd',
                'p',
                'x'
            ].includes(i.t) && !b.includes(o.id)) b.push(o.id);
        }
    }
    return {
        armory: a,
        apothecary: b
    };
}
saga.modules.coldharrow.shops = saga.modules.ravenmoor.shops = stock(2);
const themes = [
    'vermin fungus beasts bandits goblinoid swamp lycanthrope undead goblinoid undead',
    'vermin beasts menagerie wizard lycanthrope swamp frozen giants demons dragon',
    'beasts swamp elemental menagerie underdark devils giants undead dragon demons',
    'beasts elemental menagerie frozen wizard underdark demons giants devils dragon',
    'giants underdark dragon wizard demons devils undead giants dragon undead'
];

function generate(t, i, p) {
    let theme = words(themes[t - 1])[i - 1], s = 7919 * t + 104729 * i + 31 * theme.length, r = seed(s), wr = seed(s + 15485863), sr = seed(s + 32452843), id = `adv${t}_${i}`, n = i <= 4 ? 1 : i <= 7 ? 2 : i <= 9 ? 3 : 5, z = Math.min(n, 4), l = 4 * t - 3, mid = id + '_town', regionId = id + '_vale', first = words('Crow Alder Mere Pike Wyvern Raven Arc Stone Hearth Grey')[i - 1], village = first + words('stead ford haven watch cross')[t - 1], bossName = t === 1 && i === 1 ? 'Othys' : t === 5 && i === 10 ? 'Zuloon' : pick(words('Vor Ith Brek Torm Dal Kha Mor Ser Ael Dren'), r) + pick(words('rael thal azar iskar enne roch ith ael ax us'), r), title = t === 1 && i === 1 ? 'Othys the Many-Legged' : `The ${words('Lair Halls Depths Crypt')[z - 1]} of ${bossName}`, tiny = t === 1 && z === 1, maps = [
        mid,
        regionId
    ], qs = [], side = [], arena = pick(words('cave crypt mine barrow keep pit sanctum'), r), place = pick(words('Ashen Silent Withered Forsaken Lost Crimson Sunken Ivory Endless Obsidian'), r) + ' ' + cap(arena), name = pick(words('Alys Thorin Alaric Helga Gwen Sten Leofric Maeva'), r), pool = catalog[theme];
    p.maps[mid] = town(village, tiny ? 19 : 23, tiny ? 15 : 17, tiny, r);
    let prev = mid;

    function group(level) {
        let budget = level <= 8 ? level * 2.4 : 19.2 + 1.7 * (level - 8), viable = pool.filter((k)=>MONSTERS[k].hd < budget * .86 && MONSTERS[k].hd >= Math.min(7, level * .45));
        let k = pick(viable.length ? viable : pool.slice(0, 1), r), o = MONSTERS[k], count = clamp(Math.round(budget / (o.hd * (1 + .14 * keys(o.traits).length + .2 * (o.atk.length - 1)))), 1, 5);
        return [
            [
                k,
                count
            ]
        ];
    }
    for(let j = 1; j <= n; j++){
        let floor = id + '_d' + j, level = l + j - 1, m = p.maps[floor] = dungeon(place + ' · ' + j, 25, 19, level, arena, r, j < n, sr);
        maps.push(floor);
        link(p, prev, floor);
        prev = floor;
        let enc = range(4).map((_, k)=>({
                t: 'enc',
                text: pick([
                    'A shadow falls across the mosaic.',
                    'Torchlight glances off a broken idol.',
                    'A warning cry echoes in the vault.',
                    'The air smells of rain and old blood.'
                ], r),
                mons: group(level),
                hidden: k === 1 && r() < .35
            })), loot = range(3).map((_, k)=>({
                t: 'chest',
                text: [
                    'A traveler’s satchel.',
                    'A sealed stone urn.',
                    'A bronze reliquary.'
                ][k],
                ...Treasure.roll(r, level, k ? 'cache' : 'chest'),
                ...k === 1 ? {
                    trap: pick(traps, sr)
                } : {}
            }));
        if (n !== 5 || j > 1) {
            let base = MONSTERS[pool[clamp(Math.floor((level + 2) / (MONSTERS[pool.at(-1)].hd > 13 ? 2 : 1)), 1, pool.length - 1)]], b = floor + '_lord', q = floor + '_hunt', who = j === n ? bossName : pick(words('Krell Varda Orris Nyx Dorn Hest Melric'), r) + ' the ' + words('Red Pale Unseen Hollow')[j - 1];
            MONSTERS[b] = {
                ...clone(base),
                name: who,
                leader: true,
                ml: Math.max(16, base.ml),
                xp: base.xp * 2,
                hp: Math.floor(base.hd) * 8,
                lore: who + ', ' + base.name.toLowerCase() + ', rules the ' + theme + ' of ' + place + ' by right of conquest.'
            };
            qs.push(q);
            quest(p, q, 'The fall of ' + who, 'Defeat ' + who + ' on floor ' + j + ' of ' + place + '.', level * 175, Math.round(850 * level ** 1.8), false, undefined, 'Beware the ' + base.name + '.');
            enc.push({
                t: 'enc',
                text: who + ' steps into the light.',
                mons: [
                    [
                        b,
                        1
                    ],
                    ...group(Math.max(1, level * .55))
                ],
                quest: q,
                ...Treasure.roll(r, level, 'boss')
            });
        }
        if (j === 1 || n === 5 && j === 4) {
            let k = floor + '_relic', q = floor + '_return', obj = first + ' ' + pick(words('Reliquary Medallion Ledger Signet Chalice Banner Circlet'), r);
            ITEMS[k] = {
                t: 'q',
                price: 0,
                name: obj
            };
            quest(p, q, obj, 'Return the ' + obj + ' from floor ' + j + ' to ' + name + '.', level * 75, level * 400, true, k);
            side.push(q);
            loot[0].items.push(k);
            loot[0].quest = q;
        }
        stockDungeon(m, enc, loot);
    }
    let roam = pool.filter((k)=>MONSTERS[k].hd <= l + 2 && !MONSTERS[k].traits.still);
    region(p, regionId, village + ' Marches', 24 + 4 * z, 18 + 2 * z, [
        [
            village,
            home
        ],
        [
            first + ' Shrine',
            holy
        ],
        [
            name + '’s Hermitage',
            hermit
        ],
        ...range(Math.min(4, z + 1)).map((_, a)=>[
                first + ' ' + words('Ruin Hollow Grove Ridge')[a],
                lair(pick(roam, wr), 2, l * 85)
            ]),
        ...z > 1 ? [
            [
                first + ' Mill',
                hamlet
            ]
        ] : [],
        [
            'Old Road',
            landmark
        ]
    ], wr, roam, mid);
    moduleDef(p, id, `T${t}-${String(i).padStart(2, '0')}`, title, l, l + z - 1, z, words('Small Medium Large Huge')[z - 1], [
        'One hour',
        'Two hours',
        'Three to four hours',
        'Six hours or more'
    ][z - 1], 10 * Math.round(4 * l ** 1.5), maps, i < 10 ? `adv${t}_${i + 1}` : t < 5 ? `adv${t + 1}_1` : null, qs, side, services('Warden ' + name, 'Marshal ' + first, 'The Silver Finch', first + ' Forge', 'Warden’s Hall'), `The ${theme} of ${place} have cut off ${village}. Hunt ${bossName} below the old road.`, `Speak to ${name} at the hall, then descend the northern stair.`, `${village} opens its gates again. No one speaks the name of ${bossName} after nightfall.`, [
        'A shrine lies southwest of home.',
        MONSTERS[roam.at(-1)].lore
    ]);
    if (!tiny) p.modules[id].shops = stock(t);
}
for(let t = 1; t <= 5; t++){
    let p = pack('band-' + t, `Levels ${t * 4 - 3}–${t * 4}`);
    for(let i = 1; i <= 10; i++)generate(t, i, p);
}
