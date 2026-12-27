"use strict";

// Shared registry. Definitions are installed after all six campaign records are built.
const ITEMS = {}, MONSTERS = {}, MAPS = {}, QUESTS = {}, MODULES = {}, SHOPS = {}, PACKS = {}, owner = {}, sources = [];
let G = null, X = null;

function item(ref) {
    if (!ref) return {};
    if (ref === 'fist') return {
        name: 'Fist',
        dmg: '1d2',
        dmgL: '1d2',
        speed: 2,
        blunt: true
    };
    let [id, num] = ref.split('#');
    if (id.startsWith('scroll:')) {
        let k = id.slice(7), s = SPELLS[k];
        return {
            name: 'Scroll of ' + s.name,
            t: 'scroll',
            price: s.lvl * 90,
            use: {
                k: 'cast',
                spells: [
                    k
                ],
                lvl: Math.max(1, s.lvl * 2 - 1),
                camp: true
            }
        };
    }
    let o = ITEMS[id] || G?.defs?.items?.[id] || {};
    return num ? {
        ...o,
        charges: +num
    } : o;
}
const label = (id)=>{
    let o = item(id);
    return (o.name || id) + (o.t === 'd' ? ' (' + o.charges + ')' : '');
}, hero = (id)=>G.roster.find((c)=>c.id === id), party = ()=>G.party.map(hero), living = ()=>party().filter((c)=>!c.dead), active = ()=>party().filter(able), mod = ()=>MODULES[G.module], has = (id)=>party().some((c)=>c.inv.includes(id)), here = ()=>G.x + ',' + G.y;

function spend(c, i) {
    let id = c.inv[i], o = item(id);
    if (o.t === 'd' && o.charges > 1) c.inv[i] = id.split('#')[0] + '#' + (o.charges - 1);
    else c.inv.splice(i, 1);
}

function pregens() {
    return [
        [
            'Aldric Thorne',
            'human',
            'F',
            'NG',
            '#477ba9',
            [
                17,
                13,
                16,
                10,
                11,
                13
            ],
            'longsword - chain shield',
            'dagger',
            'longsword'
        ],
        [
            'Seraphine Vale',
            'human',
            'P',
            'LG',
            '#ce9340',
            [
                16,
                13,
                14,
                11,
                14,
                18
            ],
            'broadsword - chain shield',
            'p_heal'
        ],
        [
            'Borin Stonehand',
            'dwarf',
            'C',
            'LG',
            '#ab5936',
            [
                15,
                12,
                17,
                10,
                17,
                9
            ],
            'mace sling chain shield',
            'p_heal'
        ],
        [
            'Lyra Windwhisper',
            'halfelf',
            'R',
            'CG',
            '#559467',
            [
                16,
                17,
                15,
                12,
                15,
                12
            ],
            'longsword longbow studded',
            'p_heal'
        ],
        [
            'Pip Quickfinger',
            'halfling',
            'T',
            'CN',
            '#978450',
            [
                12,
                18,
                15,
                13,
                10,
                14
            ],
            'shortsword sling leather',
            'p_antivenom'
        ],
        [
            'Elowen Starfall',
            'elf',
            'M',
            'CG',
            '#9275be',
            [
                9,
                16,
                14,
                18,
                12,
                11
            ],
            'staff dart',
            'p_heal'
        ]
    ].map(([name, r, cls, a, color, ar, eq, inv, spec])=>{
        let c = makeHero(name, r, cls, a, color, {
            ...Object.fromEntries(stats.map((k, i)=>[
                    k,
                    ar[i]
                ])),
            strx: 0
        }, Object.fromEntries(words(eq).map((v, i)=>[
                equipSlots[i],
                v
            ]).filter((p)=>p[1] !== '-')), words(inv));
        if (spec) c.spec = spec;
        if (cls === 'R') c.foe = 'goblin';
        fill(c);
        return c;
    });
}

function pack(id, title) {
    let p = {
        id,
        title,
        order: [],
        maps: {},
        modules: {},
        quests: {},
        defs: {
            items: {},
            monsters: {}
        }
    };
    sources.push(p);
    return p;
}
const saga = pack('emberwild-saga', 'The Emberwild Saga');
const blank = (w, h, c = '#')=>range(h).map(()=>Array(w).fill(c)), lines = (g)=>g.map((r)=>r.join('')), xy = (m, k)=>{
    let y = m.grid.findIndex((s)=>s.includes(k));
    return [
        m.grid[y]?.indexOf(k),
        y
    ];
}, point = (m, k)=>{
    let [x, y] = xy(m, k);
    return {
        x,
        y
    };
}, pos = (x, y, dir = 0)=>({
        x,
        y,
        dir
    });

function town(name, w, h, small = false, r = ()=>.4) {
    let g = blank(w, h), x = w >> 1, locs = small ? words('inn store temple hall training') : words('inn armory tavern hall training temple apothecary');
    for(let j = 1; j < h - 1; j++)for(let i = 1; i < w - 1; i++)g[j][i] = Math.abs(x - i) <= 1 || [
        h - 2,
        6,
        7
    ].includes(j) ? '.' : r() < .09 ? 'T' : ',';
    let b = small ? [
        [
            x - 5,
            5
        ],
        [
            x - 5,
            h - 3
        ],
        [
            x + 5,
            h - 3
        ],
        [
            x + 5,
            5
        ],
        [
            x - 2,
            2
        ]
    ] : [
        [
            x - 6,
            5
        ],
        [
            x - 6,
            h - 3
        ],
        [
            x - 2,
            3
        ],
        [
            x + 6,
            5
        ],
        [
            x + 6,
            h - 3
        ],
        [
            x + 2,
            3
        ],
        [
            x - 2,
            h - 4
        ]
    ];
    b.forEach(([i, j], k)=>{
        for(let a = i - 1; a <= i + 1; a++){
            for(let n = Math.max(1, j - 2); n <= j; n++)g[n][a] = k % 2 ? 'B' : 'H';
            g[j + 1][a] = '.';
        }
        g[j][i] = String(k + 1);
    });
    g[h - 1][x] = 'G';
    g[Math.floor(h * .57)][x] = 'F';
    g[1][x] = '>';
    return {
        name,
        grid: lines(g),
        safe: true,
        outdoor: true,
        arena: 'street',
        wall: 'palisade',
        floor: 'cobble',
        start: pos(x, h - 2),
        locs: Object.fromEntries(locs.map((v, i)=>[
                i + 1,
                v
            ])),
        ev: {}
    };
}

function put(m, x, y, k) {
    let s = m.grid[y];
    m.grid[y] = s.slice(0, x) + k + s.slice(x + 1);
}

function link(p, a, b) {
    let m = p.maps[a], n = p.maps[b];
    (m.stairs ??= {})['>'] = [
        b,
        ...xy(n, '<'),
        2
    ];
    (n.stairs ??= {})['<'] = [
        a,
        ...xy(m, '>'),
        2
    ];
}

function quest(p, id, name, goal, gold, xp, side = false, needItem, lead = '') {
    p.quests[id] = {
        name,
        goal,
        lead,
        gold,
        xp,
        side,
        needItem,
        offer: goal + ' ' + lead,
        done: 'You have kept your word. ' + name + ' is settled.'
    };
}

function moduleDef(p, id, code, name, lvl, top, diff, size, length, gold, maps, next, quests, side, names, blurb, hint, victory, rumors) {
    p.order.push(id);
    p.modules[id] = {
        code,
        name,
        lvl,
        levels: [
            lvl,
            top
        ],
        diff,
        size,
        length,
        gold,
        maps,
        hub: maps[0],
        next,
        quests,
        side,
        final: quests.at(-1),
        names: {
            place: p.maps[maps[0]].name,
            ...names
        },
        blurb,
        hint,
        intro: blurb + ' ' + hint,
        victory,
        lose: 'In ' + p.maps[maps[0]].name + ' they still light a candle for the missing company.',
        rumors
    };
}
const fight = (id, n, text, extra = {})=>({
        t: 'enc',
        mons: [
            [
                id,
                n
            ]
        ],
        text,
        ...extra
    }), chest = (text, gold, items = [], extra = {})=>({
        t: 'chest',
        text,
        gold,
        items,
        ...extra
    }), traps = words('pit spear dart blade stones rune gas');

// Room graph: link a spanning tree and cut additional cross passages.

function dungeon(name, w, h, lvl, arena, r, down = false, secretR = r) {
    let g = blank(w, h), rooms = [], at = (i, j)=>rooms[i + j * 4];
    for(let j = 0; j < 3; j++)for(let i = 0; i < 4; i++){
        let x = 3 + Math.floor(i * (w - 7) / 3), y = Math.floor(2 + (h - 5) * j / 2), dx = die(2, r), dy = j === 1 && h >= 18 ? die(2, r) : 1;
        for(let Y = y - dy; Y <= y + dy; Y++)for(let X = x - dx; X <= x + dx; X++)g[Y][X] = '.';
        rooms.push({
            x,
            y,
            dx,
            dy,
            height: 24 + die(8, r)
        });
    }
    let seen = new Set(), edges = new Set();

    function connect(i, j) {
        let a = rooms[i], b = rooms[j], x = a.x, y = a.y, dx = Math.sign(b.x - x), dy = Math.sign(b.y - y);
        while(x !== b.x || y !== b.y){
            x += dx;
            y += dy;
            if (g[y][x] === '#') g[y][x] = r() < .33 ? 'D' : '.';
        }
        edges.add([
            i,
            j
        ].sort().join());
    }

    function walk(i) {
        seen.add(i);
        let opts = [
            i % 4 ? i - 1 : -1,
            i % 4 < 3 ? i + 1 : -1,
            i - 4,
            i + 4
        ].filter((j)=>rooms[j]);
        while(opts.length){
            let j = opts.splice(die(opts.length, r) - 1, 1)[0];
            if (!seen.has(j)) {
                connect(i, j);
                walk(j);
            } else if (!edges.has([
                i,
                j
            ].sort().join()) && r() < .15) connect(i, j);
        }
    }
    walk(0);
    let q = [
        [
            3,
            2
        ]
    ], dist = {
        '3,2': 0
    };
    for (let [x, y] of q)for (let [a, b] of [
        [
            x + 1,
            y
        ],
        [
            x - 1,
            y
        ],
        [
            x,
            y + 1
        ],
        [
            x,
            y - 1
        ]
    ])if (g[b][a] !== '#' && !own(dist, [
        a,
        b
    ])) {
        dist[[
            a,
            b
        ]] = dist[[
            x,
            y
        ]] + 1;
        q.push([
            a,
            b
        ]);
    }
    rooms.sort((a, b)=>dist[[
            a.x,
            a.y
        ]] - dist[[
            b.x,
            b.y
        ]]);
    let last = rooms.at(-1);
    g[2][3] = '<';
    if (down) g[last.y][last.x + 1] = '>';
    let free = q.filter(([x, y])=>g[y][x] === '.' && !rooms.some((o)=>o.x === x && o.y === y)), ts = {};
    for(let i = 0; i < 3; i++){
        let [x, y] = free.splice(die(free.length, secretR) - 1, 1)[0];
        ts[[
            x,
            y
        ]] = pick(traps, secretR);
    }
    let spaces = [];
    for(let y = 1; y < h - 1; y++)for(let x = 1; x < w - 1; x++)if (g[y][x] === '#' && [
        g[y][x - 1],
        g[y][x + 1],
        g[y - 1][x],
        g[y + 1][x]
    ].filter((k)=>k === '.').length > 1) spaces.push([
        x,
        y
    ]);
    if (spaces.length) {
        let [x, y] = pick(spaces, secretR);
        g[y][x] = 'S';
    }
    return {
        name,
        arena,
        wall: arena,
        floor: 'flag',
        lvl,
        grid: lines(g),
        ev: {},
        rooms,
        traps: ts
    };
}

function stockDungeon(m, enc, chests) {
    let spots = m.rooms.slice(1, -1), i = 0;
    for (let e of [
        ...enc,
        ...chests
    ]){
        let o = e === enc.at(-1) ? m.rooms.at(-1) : spots.shift();
        let x = o.x, y = o.y, k = String.fromCharCode(97 + i++);
        put(m, x, y, k);
        m.ev[k] = e;
    }
    m.wander = {
        p: .011,
        table: enc.slice(0, 2).map((e)=>({
                w: 1,
                mons: [
                    [
                        e.mons[0][0],
                        1
                    ]
                ]
            }))
    };
    return m;
}

function authored(id, name, w, h, l, arena, groups, loot, down = false) {
    let m = saga.maps[id] = dungeon(name, w, h, l, arena, seed(id.length * 493 + name.charCodeAt(2) * 87), down);
    stockDungeon(m, groups.map((g)=>typeof g === 'string' ? fight(g, '1d3+1', 'Footsteps break the silence of ' + name + '.') : g), loot.map((a, i)=>chest([
            'A coffer strapped with iron.',
            'A bundle wrapped in oiled cloth.',
            'A dusty strongbox.'
        ][i % 3], l * 35 + i * 25, a, i === 1 ? {
            trap: 'blade'
        } : {})));
    return m;
}

function initHollow() {
    let p = saga, t = p.maps.town = town('Emberfall', 25, 21, false, seed(68));
    put(t, 2, 9, 'a');
    t.ev.a = fight('cutpurse', 2, 'A blade slides out of the shadows.', {
        hidden: true
    });
    let a = authored('crypt1', 'Abbey Undercroft', 25, 21, 1, 'crypt', [
        'rat',
        'goblin',
        'skeleton',
        'spider',
        fight('ogre', 1, 'An iron key swings from his belt.', {
            items: [
                'ironKey'
            ]
        }),
        fight('redfang', 1, 'Redfang bares his tusks.', {
            mons: [
                [
                    'redfang',
                    1
                ],
                [
                    'goblin',
                    2
                ]
            ],
            quest: 'redfang'
        })
    ], [
        [
            'p_heal'
        ],
        [
            'p_extraheal'
        ],
        [
            'mace1'
        ],
        [
            'scroll:mirror'
        ],
        [
            'ruby'
        ]
    ], true);
    a.keyItem = 'ironKey';
    let [x, y] = xy(a, '>');
    put(a, x, y, '.');
    put(a, x - 1, y - 2, 'L');
    put(a, x - 1, y - 3, '>');
    let b = authored('crypt2', 'Sanctum of Ash', 25, 21, 2, 'sanctum', [
        'ghoul',
        'skeleton',
        'cultist',
        'zombie',
        'imp',
        fight('malvek', 1, 'The broken sun window stains Malvek’s robes crimson.', {
            mons: [
                [
                    'malvek',
                    1
                ],
                [
                    'cultist',
                    2
                ]
            ],
            quest: 'malvek'
        })
    ], [
        [
            'relic'
        ],
        [
            'p_antivenom'
        ],
        [
            'scroll:web'
        ],
        [
            'shield1'
        ],
        [
            'emerald'
        ]
    ]);
    b.ev.g.quest = 'reliquary';
    let c = authored('tower', 'Bloodmane Watchtower', 19, 15, 2, 'keep', [
        'gnoll',
        'wolf',
        fight('packlord', 1, 'The Packlord stands between you and Tamsin.', {
            quest: 'gnolls',
            mons: [
                [
                    'packlord',
                    1
                ],
                [
                    'gnoll',
                    2
                ]
            ]
        })
    ], [
        [
            'p_heal'
        ],
        [
            'ruby'
        ],
        [
            'chain1'
        ],
        [
            'scroll:fireball'
        ],
        [
            'p_extraheal'
        ]
    ]);
    link(p, 'town', 'crypt1');
    link(p, 'crypt1', 'crypt2');
    quest(p, 'redfang', 'The Red Fang', 'Defeat the goblin chieftain in the abbey.', 250, 750);
    quest(p, 'reliquary', 'The Dawn Reliquary', 'Recover the lost reliquary from the sanctum.', 350, 1400, false, 'relic');
    quest(p, 'malvek', 'The Ashen Circle', 'Slay Malvek the Ashen below the abbey.', 750, 3500);
    quest(p, 'gnolls', 'Taken at Dusk', 'Free Tamsin Hask at Bloodmane Watchtower.', 300, 1200, true);
    p.quests.gnolls.reveal = [
        'wild',
        'W'
    ];
    moduleDef(p, 'hollow', 'E1', 'The Hollow Vaults', 1, 3, 2, 'Large', 'Several hours', 60, words('town crypt1 crypt2 wild tower'), 'coldharrow', words('redfang reliquary malvek'), [
        'gnolls'
    ], {
        giver: 'Reeve Halda',
        trainer: 'Marshal Venn',
        inn: 'Drowsy Lantern',
        armory: 'Ironhand Outfitters',
        tavern: 'Gilded Tankard',
        apothecary: 'Gilded Mortar',
        hall: 'Town Hall',
        temple: 'Temple of Dawn',
        training: 'Watch Barracks'
    }, 'The bells of the ruined abbey ring again. Beneath Emberfall, a buried cult stirs.', 'Visit the hall in the northeast. Seek the abbey stair north, or the Emberwild south.', 'At dawn a single bell rings, clear and sweet. The vaults are quiet.', [
        'The ogre keeps the iron key.',
        'A gnoll pack prowls near Hask Farmstead.'
    ]);
}
const CORE = {
    "longsword": {
        "name": "Long Sword",
        "t": "w",
        "base": "longsword",
        "price": 15,
        "dmg": "1d8",
        "dmgL": "1d12",
        "speed": 5
    },
    "broadsword": {
        "name": "Broad Sword",
        "t": "w",
        "base": "broadsword",
        "price": 10,
        "dmg": "2d4",
        "dmgL": "1d6+1",
        "speed": 5
    },
    "shortsword": {
        "name": "Short Sword",
        "t": "w",
        "base": "shortsword",
        "price": 10,
        "dmg": "1d6",
        "dmgL": "1d8",
        "speed": 3
    },
    "bastardsword": {
        "name": "Bastard Sword",
        "t": "w",
        "base": "bastardsword",
        "price": 25,
        "dmg": "2d4",
        "dmgL": "2d8",
        "speed": 8,
        "two": true
    },
    "twohander": {
        "name": "Two-Handed Sword",
        "t": "w",
        "base": "twohander",
        "price": 50,
        "dmg": "1d10",
        "dmgL": "3d6",
        "speed": 10,
        "two": true,
        "large": true
    },
    "scimitar": {
        "name": "Scimitar",
        "t": "w",
        "base": "scimitar",
        "price": 15,
        "dmg": "1d8",
        "dmgL": "1d8",
        "speed": 5
    },
    "dagger": {
        "name": "Dagger",
        "t": "w",
        "base": "dagger",
        "price": 2,
        "dmg": "1d4",
        "dmgL": "1d3",
        "speed": 2
    },
    "handaxe": {
        "name": "Hand Axe",
        "t": "w",
        "base": "handaxe",
        "price": 1,
        "dmg": "1d6",
        "dmgL": "1d4",
        "speed": 4
    },
    "battleaxe": {
        "name": "Battle Axe",
        "t": "w",
        "base": "battleaxe",
        "price": 5,
        "dmg": "1d8",
        "dmgL": "1d8",
        "speed": 7
    },
    "mace": {
        "name": "Mace",
        "t": "w",
        "base": "mace",
        "price": 8,
        "dmg": "1d6+1",
        "dmgL": "1d6",
        "speed": 7,
        "blunt": true
    },
    "morningstar": {
        "name": "Morning Star",
        "t": "w",
        "base": "morningstar",
        "price": 10,
        "dmg": "2d4",
        "dmgL": "1d6+1",
        "speed": 7,
        "blunt": true
    },
    "warhammer": {
        "name": "War Hammer",
        "t": "w",
        "base": "warhammer",
        "price": 2,
        "dmg": "1d4+1",
        "dmgL": "1d4",
        "speed": 4,
        "blunt": true
    },
    "flail": {
        "name": "Flail",
        "t": "w",
        "base": "flail",
        "price": 15,
        "dmg": "1d6+1",
        "dmgL": "2d4",
        "speed": 7,
        "blunt": true
    },
    "spear": {
        "name": "Spear",
        "t": "w",
        "base": "spear",
        "price": 1,
        "dmg": "1d6",
        "dmgL": "1d8",
        "speed": 6
    },
    "halberd": {
        "name": "Halberd",
        "t": "w",
        "base": "halberd",
        "price": 10,
        "dmg": "1d10",
        "dmgL": "2d6",
        "speed": 9,
        "two": true,
        "large": true
    },
    "club": {
        "name": "Club",
        "t": "w",
        "base": "club",
        "price": 1,
        "dmg": "1d6",
        "dmgL": "1d3",
        "speed": 4,
        "blunt": true
    },
    "staff": {
        "name": "Quarterstaff",
        "t": "w",
        "base": "staff",
        "price": 1,
        "dmg": "1d6",
        "dmgL": "1d6",
        "speed": 4,
        "two": true,
        "blunt": true
    },
    "dart": {
        "name": "Darts",
        "t": "r",
        "base": "dart",
        "price": 5,
        "dmg": "1d3",
        "dmgL": "1d2",
        "speed": 2,
        "thrown": true,
        "rof": 3,
        "range": [
            1,
            2,
            4
        ]
    },
    "sling": {
        "name": "Sling",
        "t": "r",
        "base": "sling",
        "price": 1,
        "dmg": "1d4+1",
        "dmgL": "1d6+1",
        "speed": 6,
        "blunt": true,
        "rof": 1,
        "range": [
            4,
            8,
            16
        ]
    },
    "shortbow": {
        "name": "Short Bow",
        "t": "r",
        "base": "shortbow",
        "price": 30,
        "dmg": "1d6",
        "dmgL": "1d6",
        "speed": 7,
        "two": true,
        "rof": 2,
        "range": [
            5,
            10,
            15
        ]
    },
    "longbow": {
        "name": "Long Bow",
        "t": "r",
        "base": "longbow",
        "price": 75,
        "dmg": "1d8",
        "dmgL": "1d8",
        "speed": 8,
        "two": true,
        "large": true,
        "rof": 2,
        "range": [
            7,
            14,
            21
        ]
    },
    "lightxbow": {
        "name": "Light Crossbow",
        "t": "r",
        "base": "lightxbow",
        "price": 35,
        "dmg": "1d6+1",
        "dmgL": "1d8+1",
        "speed": 7,
        "two": true,
        "rof": 1,
        "range": [
            6,
            12,
            18
        ]
    },
    "heavyxbow": {
        "name": "Heavy Crossbow",
        "t": "r",
        "base": "heavyxbow",
        "price": 50,
        "dmg": "1d8+1",
        "dmgL": "1d10+1",
        "speed": 10,
        "two": true,
        "large": true,
        "rof": 1,
        "range": [
            8,
            16,
            24
        ]
    },
    "handxbow": {
        "name": "Hand Crossbow",
        "t": "r",
        "base": "handxbow",
        "price": 300,
        "dmg": "1d3",
        "dmgL": "1d2",
        "speed": 5,
        "rof": 2,
        "range": [
            2,
            4,
            6
        ]
    },
    "javelin": {
        "name": "Javelins",
        "t": "r",
        "base": "javelin",
        "price": 3,
        "dmg": "1d6",
        "dmgL": "1d6",
        "speed": 4,
        "thrown": true,
        "rof": 1,
        "range": [
            2,
            4,
            6
        ]
    },
    "throwaxe": {
        "name": "Throwing Axes",
        "t": "r",
        "base": "throwaxe",
        "price": 5,
        "dmg": "1d6",
        "dmgL": "1d4",
        "speed": 4,
        "thrown": true,
        "rof": 1,
        "range": [
            1,
            2,
            3
        ]
    },
    "throwdagger": {
        "name": "Throwing Knives",
        "t": "r",
        "base": "throwdagger",
        "price": 5,
        "dmg": "1d4",
        "dmgL": "1d3",
        "speed": 2,
        "thrown": true,
        "rof": 2,
        "range": [
            1,
            2,
            3
        ]
    },
    "silver_longsword": {
        "name": "Silvered Long Sword",
        "t": "w",
        "base": "longsword",
        "price": 90,
        "dmg": "1d8",
        "dmgL": "1d12",
        "speed": 5,
        "silver": true
    },
    "silver_shortsword": {
        "name": "Silvered Short Sword",
        "t": "w",
        "base": "shortsword",
        "price": 70,
        "dmg": "1d6",
        "dmgL": "1d8",
        "speed": 3,
        "silver": true
    },
    "silver_dagger": {
        "name": "Silver Dagger",
        "t": "w",
        "base": "dagger",
        "price": 25,
        "dmg": "1d4",
        "dmgL": "1d3",
        "speed": 2,
        "silver": true
    },
    "silver_mace": {
        "name": "Silver-Headed Mace",
        "t": "w",
        "base": "mace",
        "price": 85,
        "dmg": "1d6+1",
        "dmgL": "1d6",
        "speed": 7,
        "blunt": true,
        "silver": true
    },
    "silver_spear": {
        "name": "Silver-Tipped Spear",
        "t": "w",
        "base": "spear",
        "price": 40,
        "dmg": "1d6",
        "dmgL": "1d8",
        "speed": 6,
        "silver": true
    },
    "silver_warhammer": {
        "name": "Silvered War Hammer",
        "t": "w",
        "base": "warhammer",
        "price": 60,
        "dmg": "1d4+1",
        "dmgL": "1d4",
        "speed": 4,
        "blunt": true,
        "silver": true
    },
    "silver_dart": {
        "name": "Silver Darts",
        "t": "r",
        "base": "dart",
        "price": 40,
        "dmg": "1d3",
        "dmgL": "1d2",
        "speed": 2,
        "thrown": true,
        "rof": 3,
        "range": [
            1,
            2,
            4
        ],
        "silver": true
    },
    "silver_longbow": {
        "name": "Long Bow with Silver Shafts",
        "t": "r",
        "base": "longbow",
        "price": 180,
        "dmg": "1d8",
        "dmgL": "1d8",
        "speed": 8,
        "two": true,
        "large": true,
        "rof": 2,
        "range": [
            7,
            14,
            21
        ],
        "silver": true
    },
    "padded": {
        "name": "Padded Armor",
        "t": "a",
        "ac": 8,
        "price": 4,
        "base": "padded",
        "light": true
    },
    "leather": {
        "name": "Leather Armor",
        "t": "a",
        "ac": 8,
        "price": 5,
        "base": "leather",
        "light": true
    },
    "studded": {
        "name": "Studded Leather",
        "t": "a",
        "ac": 7,
        "price": 20,
        "base": "studded",
        "light": true
    },
    "ring": {
        "name": "Ring Mail",
        "t": "a",
        "ac": 7,
        "price": 100,
        "base": "ring"
    },
    "hide": {
        "name": "Hide Armor",
        "t": "a",
        "ac": 6,
        "price": 15,
        "base": "hide"
    },
    "scale": {
        "name": "Scale Mail",
        "t": "a",
        "ac": 6,
        "price": 120,
        "base": "scale"
    },
    "brigandine": {
        "name": "Brigandine",
        "t": "a",
        "ac": 6,
        "price": 110,
        "base": "brigandine"
    },
    "chain": {
        "name": "Chain Mail",
        "t": "a",
        "ac": 5,
        "price": 75,
        "base": "chain"
    },
    "splint": {
        "name": "Splint Mail",
        "t": "a",
        "ac": 4,
        "price": 80,
        "base": "splint",
        "mv": 2
    },
    "banded": {
        "name": "Banded Mail",
        "t": "a",
        "ac": 4,
        "price": 200,
        "base": "banded",
        "mv": 2
    },
    "bronzeplate": {
        "name": "Bronze Plate Mail",
        "t": "a",
        "ac": 4,
        "price": 400,
        "base": "bronzeplate",
        "mv": 2
    },
    "plate": {
        "name": "Plate Mail",
        "t": "a",
        "ac": 3,
        "price": 600,
        "base": "plate",
        "mv": 2
    },
    "field": {
        "name": "Field Plate",
        "t": "a",
        "ac": 2,
        "price": 2000,
        "base": "field",
        "mv": 3
    },
    "full": {
        "name": "Full Plate",
        "t": "a",
        "ac": 1,
        "price": 5000,
        "base": "full",
        "mv": 3
    },
    "shield": {
        "name": "Shield",
        "price": 7,
        "t": "s"
    },
    "p_heal": {
        "name": "Potion of Healing",
        "price": 50,
        "t": "p",
        "use": {
            "k": "heal",
            "dice": "2d4+2"
        }
    },
    "p_extraheal": {
        "name": "Potion of Extra Healing",
        "price": 200,
        "t": "p",
        "use": {
            "k": "heal",
            "dice": "3d8+3"
        }
    },
    "p_antivenom": {
        "name": "Antivenom",
        "price": 60,
        "t": "p",
        "use": {
            "k": "antidote"
        }
    }
}, SPELLS = {
    "magicmissile": {
        "name": "Magic Missile",
        "lvl": 1,
        "type": "M"
    },
    "sleep": {
        "name": "Sleep",
        "lvl": 1,
        "type": "M"
    },
    "burninghands": {
        "name": "Burning Hands",
        "lvl": 1,
        "type": "M"
    },
    "armor": {
        "name": "Armor",
        "lvl": 1,
        "type": "M"
    },
    "shield": {
        "name": "Shield",
        "lvl": 1,
        "type": "M"
    },
    "colorspray": {
        "name": "Color Spray",
        "lvl": 1,
        "type": "M"
    },
    "spook": {
        "name": "Spook",
        "lvl": 1,
        "type": "M"
    },
    "curelight": {
        "name": "Cure Light Wounds",
        "lvl": 1,
        "type": "C"
    },
    "bless": {
        "name": "Bless",
        "lvl": 1,
        "type": "C"
    },
    "protevil": {
        "name": "Protection From Evil",
        "lvl": 1,
        "type": "C"
    },
    "command": {
        "name": "Command",
        "lvl": 1,
        "type": "C"
    },
    "causelight": {
        "name": "Cause Light Wounds",
        "lvl": 1,
        "type": "C"
    },
    "magicstone": {
        "name": "Magical Stone",
        "lvl": 1,
        "type": "C"
    },
    "stinking": {
        "name": "Stinking Cloud",
        "lvl": 2,
        "type": "M"
    },
    "mirror": {
        "name": "Mirror Image",
        "lvl": 2,
        "type": "M"
    },
    "strength": {
        "name": "Strength",
        "lvl": 2,
        "type": "M"
    },
    "knock": {
        "name": "Knock",
        "lvl": 2,
        "type": "M"
    },
    "web": {
        "name": "Web",
        "lvl": 2,
        "type": "M"
    },
    "acidarrow": {
        "name": "Acid Arrow",
        "lvl": 2,
        "type": "M"
    },
    "invisibility": {
        "name": "Invisibility",
        "lvl": 2,
        "type": "M"
    },
    "blindness": {
        "name": "Blindness",
        "lvl": 2,
        "type": "M"
    },
    "scare": {
        "name": "Scare",
        "lvl": 2,
        "type": "M"
    },
    "holdpersonc": {
        "name": "Hold Person",
        "lvl": 2,
        "type": "C"
    },
    "aid": {
        "name": "Aid",
        "lvl": 2,
        "type": "C"
    },
    "slowpoison": {
        "name": "Slow Poison",
        "lvl": 2,
        "type": "C"
    },
    "silence": {
        "name": "Silence 15′ Radius",
        "lvl": 2,
        "type": "C"
    },
    "resist": {
        "name": "Resist Fire/Cold",
        "lvl": 2,
        "type": "C"
    },
    "fireball": {
        "name": "Fireball",
        "lvl": 3,
        "type": "M"
    },
    "lightning": {
        "name": "Lightning Bolt",
        "lvl": 3,
        "type": "M"
    },
    "haste": {
        "name": "Haste",
        "lvl": 3,
        "type": "M"
    },
    "holdperson": {
        "name": "Hold Person",
        "lvl": 3,
        "type": "M"
    },
    "slow": {
        "name": "Slow",
        "lvl": 3,
        "type": "M"
    },
    "dispel": {
        "name": "Dispel Magic",
        "lvl": 3,
        "type": "M"
    },
    "vampiric": {
        "name": "Vampiric Touch",
        "lvl": 3,
        "type": "M"
    },
    "prayer": {
        "name": "Prayer",
        "lvl": 3,
        "type": "C"
    },
    "dispelc": {
        "name": "Dispel Magic",
        "lvl": 3,
        "type": "C"
    },
    "removepara": {
        "name": "Remove Paralysis",
        "lvl": 3,
        "type": "C"
    },
    "vestment": {
        "name": "Magical Vestment",
        "lvl": 3,
        "type": "C"
    },
    "causeblind": {
        "name": "Cause Blindness",
        "lvl": 3,
        "type": "C"
    },
    "cureblind": {
        "name": "Cure Blindness",
        "lvl": 3,
        "type": "C"
    },
    "icestorm": {
        "name": "Ice Storm",
        "lvl": 4,
        "type": "M"
    },
    "stoneskin": {
        "name": "Stoneskin",
        "lvl": 4,
        "type": "M"
    },
    "fear": {
        "name": "Fear",
        "lvl": 4,
        "type": "M"
    },
    "cureserious": {
        "name": "Cure Serious Wounds",
        "lvl": 4,
        "type": "C"
    },
    "neutralize": {
        "name": "Neutralize Poison",
        "lvl": 4,
        "type": "C"
    },
    "causeserious": {
        "name": "Cause Serious Wounds",
        "lvl": 4,
        "type": "C"
    },
    "freeaction": {
        "name": "Free Action",
        "lvl": 4,
        "type": "C"
    },
    "protevil10": {
        "name": "Protection From Evil 10′ Radius",
        "lvl": 4,
        "type": "C"
    },
    "conecold": {
        "name": "Cone of Cold",
        "lvl": 5,
        "type": "M"
    },
    "holdmonster": {
        "name": "Hold Monster",
        "lvl": 5,
        "type": "M"
    },
    "cloudkill": {
        "name": "Cloudkill",
        "lvl": 5,
        "type": "M"
    },
    "curecritical": {
        "name": "Cure Critical Wounds",
        "lvl": 5,
        "type": "C"
    },
    "flamestrike": {
        "name": "Flame Strike",
        "lvl": 5,
        "type": "C"
    },
    "causecritical": {
        "name": "Cause Critical Wounds",
        "lvl": 5,
        "type": "C"
    },
    "slayliving": {
        "name": "Slay Living",
        "lvl": 5,
        "type": "C"
    },
    "dispelevil": {
        "name": "Dispel Evil",
        "lvl": 5,
        "type": "C"
    },
    "raisedead": {
        "name": "Raise Dead",
        "lvl": 5,
        "type": "C"
    },
    "chain": {
        "name": "Chain Lightning",
        "lvl": 6,
        "type": "M"
    },
    "disintegrate": {
        "name": "Disintegrate",
        "lvl": 6,
        "type": "M"
    },
    "fleshstone": {
        "name": "Flesh to Stone",
        "lvl": 6,
        "type": "M"
    },
    "deathspell": {
        "name": "Death Spell",
        "lvl": 6,
        "type": "M"
    },
    "heal": {
        "name": "Heal",
        "lvl": 6,
        "type": "C"
    },
    "bladebarrier": {
        "name": "Blade Barrier",
        "lvl": 6,
        "type": "C"
    },
    "harm": {
        "name": "Harm",
        "lvl": 6,
        "type": "C"
    },
    "delayed": {
        "name": "Delayed Blast Fireball",
        "lvl": 7,
        "type": "M"
    },
    "finger": {
        "name": "Finger of Death",
        "lvl": 7,
        "type": "M"
    },
    "pwstun": {
        "name": "Power Word Stun",
        "lvl": 7,
        "type": "M"
    },
    "holyword": {
        "name": "Holy Word",
        "lvl": 7,
        "type": "C"
    },
    "destruction": {
        "name": "Destruction",
        "lvl": 7,
        "type": "C"
    },
    "resurrection": {
        "name": "Resurrection",
        "lvl": 7,
        "type": "C"
    },
    "incendiary": {
        "name": "Incendiary Cloud",
        "lvl": 8,
        "type": "M"
    },
    "pwblind": {
        "name": "Power Word Blind",
        "lvl": 8,
        "type": "M"
    },
    "meteor": {
        "name": "Meteor Swarm",
        "lvl": 9,
        "type": "M"
    },
    "pwkill": {
        "name": "Power Word Kill",
        "lvl": 9,
        "type": "M"
    }
};
