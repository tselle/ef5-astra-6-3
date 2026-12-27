"use strict";
const XP = {
    "F": [
        0,
        2000,
        4000,
        8000,
        16000,
        32000,
        64000,
        125000,
        250000,
        500000,
        750000,
        1000000,
        1250000,
        1500000,
        1750000,
        2000000,
        2250000,
        2500000,
        2750000,
        3000000
    ],
    "P": [
        0,
        2250,
        4500,
        9000,
        18000,
        36000,
        75000,
        150000,
        300000,
        600000,
        900000,
        1200000,
        1500000,
        1800000,
        2100000,
        2400000,
        2700000,
        3000000,
        3300000,
        3600000
    ],
    "M": [
        0,
        2500,
        5000,
        10000,
        20000,
        40000,
        60000,
        90000,
        135000,
        250000,
        375000,
        750000,
        1125000,
        1500000,
        1875000,
        2250000,
        2625000,
        3000000,
        3375000,
        3750000
    ],
    "C": [
        0,
        1500,
        3000,
        6000,
        13000,
        27500,
        55000,
        110000,
        225000,
        450000,
        675000,
        900000,
        1125000,
        1350000,
        1575000,
        1800000,
        2025000,
        2250000,
        2475000,
        2700000
    ],
    "T": [
        0,
        1250,
        2500,
        5000,
        10000,
        20000,
        40000,
        70000,
        110000,
        160000,
        220000,
        440000,
        660000,
        880000,
        1100000,
        1320000,
        1540000,
        1760000,
        1980000,
        2200000
    ]
}, slotsTable = {
    "M": [
        "1",
        "2",
        "21",
        "32",
        "421",
        "422",
        "4321",
        "4332",
        "43321",
        "44322",
        "44433",
        "444441",
        "555442",
        "5554421",
        "5555521",
        "55555321",
        "55555332",
        "555553321",
        "555553331",
        "555554332"
    ],
    "C": [
        "1",
        "2",
        "21",
        "32",
        "331",
        "332",
        "3321",
        "3332",
        "44321",
        "44332",
        "544321",
        "655322",
        "666422",
        "6665321",
        "6666421",
        "7776431",
        "7777532",
        "8888642",
        "9988642",
        "9998752"
    ],
    "P": [
        "1",
        "2",
        "21",
        "22",
        "221",
        "321",
        "3211",
        "3321",
        "3331",
        "3331",
        "3332",
        "3333"
    ]
}, saveTable = {
    "F": [
        [
            16,
            18,
            17,
            20,
            19
        ],
        [
            14,
            16,
            15,
            17,
            17
        ],
        [
            13,
            15,
            14,
            16,
            16
        ],
        [
            11,
            13,
            12,
            13,
            14
        ],
        [
            10,
            12,
            11,
            12,
            13
        ],
        [
            8,
            10,
            9,
            9,
            11
        ],
        [
            7,
            9,
            8,
            8,
            10
        ],
        [
            5,
            7,
            6,
            5,
            8
        ],
        [
            4,
            6,
            5,
            4,
            7
        ],
        [
            3,
            5,
            4,
            4,
            6
        ]
    ],
    "C": [
        [
            10,
            14,
            13,
            16,
            15
        ],
        [
            9,
            13,
            12,
            15,
            14
        ],
        [
            7,
            11,
            10,
            13,
            12
        ],
        [
            6,
            10,
            9,
            12,
            11
        ],
        [
            5,
            9,
            8,
            11,
            10
        ],
        [
            4,
            8,
            7,
            10,
            9
        ],
        [
            2,
            6,
            5,
            8,
            7
        ]
    ],
    "T": [
        [
            13,
            14,
            12,
            16,
            15
        ],
        [
            12,
            12,
            11,
            15,
            13
        ],
        [
            11,
            10,
            10,
            14,
            11
        ],
        [
            10,
            8,
            9,
            13,
            9
        ],
        [
            9,
            6,
            8,
            12,
            7
        ]
    ],
    "M": [
        [
            14,
            11,
            13,
            15,
            12
        ],
        [
            13,
            9,
            11,
            13,
            10
        ],
        [
            11,
            7,
            9,
            11,
            8
        ],
        [
            10,
            5,
            7,
            9,
            6
        ]
    ]
};
XP.R = XP.P;
const keys = Object.keys, vals = Object.values, entries = Object.entries, own = (o, k)=>Object.prototype.hasOwnProperty.call(o || {}, k), clone = (o)=>JSON.parse(JSON.stringify(o)), words = (s)=>s.split(' '), range = (n)=>Array.from({
        length: n
    }, (_, i)=>i), clamp = (v, a, b)=>Math.min(b, Math.max(a, v)), cap = (s)=>s[0].toUpperCase() + s.slice(1), uid = ()=>Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);

function seed(n) {
    return ()=>{
        let t = n += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
const pick = (a, r = Math.random)=>a[Math.floor(r() * a.length)], die = (s, r = Math.random)=>Math.floor(r() * s) + 1;

function roll(d, r = Math.random) {
    let m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(d);
    if (!m) return Number(d) || 0;
    let n = +(m[3] || 0);
    for(let i = 0; i < +m[1]; i++)n += die(+m[2], r);
    return n;
}

function weighted(a, r = Math.random) {
    let t = a.reduce((n, e)=>n + e.w, 0) * r();
    return a.find((e)=>(t -= e.w) < 0) || a[0];
}
const stats = words('str dex con int wis cha'), classes = {
    F: 'Fighter',
    P: 'Paladin',
    C: 'Cleric',
    R: 'Ranger',
    T: 'Thief',
    M: 'Mage'
}, hd = {
    F: 10,
    R: 10,
    P: 10,
    C: 8,
    T: 6,
    M: 4
}, prime = {
    F: [
        'str'
    ],
    P: [
        'str',
        'cha'
    ],
    R: [
        'str',
        'dex',
        'wis'
    ],
    T: [
        'dex'
    ],
    M: [
        'int'
    ],
    C: [
        'wis'
    ]
}, money = {
    F: '5d4',
    P: '5d4',
    R: '5d4',
    C: '3d6',
    T: '2d6',
    M: '1d4+1'
}, mins = {
    F: [
        9
    ],
    P: [
        12,
        3,
        9,
        3,
        13,
        17
    ],
    R: [
        13,
        13,
        14,
        3,
        14
    ],
    M: [
        3,
        3,
        3,
        9
    ],
    C: [
        3,
        3,
        3,
        3,
        9
    ],
    T: [
        3,
        9
    ]
}, races = {
    human: [
        'FPRMCT',
        12,
        [],
        [],
        [],
        'Rowan'
    ],
    dwarf: [
        'FCT',
        10,
        [
            0,
            0,
            1,
            0,
            0,
            -1
        ],
        [
            8,
            3,
            11
        ],
        [
            18,
            17,
            18,
            18,
            18,
            17
        ],
        'Durin'
    ],
    elf: [
        'FRMCT',
        12,
        [
            0,
            1,
            -1
        ],
        [
            3,
            6,
            7,
            8
        ],
        [],
        'Elara'
    ],
    gnome: [
        'FCT',
        10,
        [
            0,
            0,
            0,
            1,
            -1
        ],
        [
            6,
            3,
            8,
            6
        ],
        [
            18,
            18,
            18,
            18,
            18,
            18
        ],
        'Gimble'
    ],
    halfelf: [
        'FRMCT',
        12,
        [],
        [
            3,
            6,
            6,
            4
        ],
        [],
        'Silan'
    ],
    halfling: [
        'FCT',
        10,
        [
            -1,
            1
        ],
        [
            7,
            7,
            10,
            6
        ],
        [
            18,
            18,
            18,
            18,
            17
        ],
        'Perry'
    ]
}, aligns = (c)=>words('LG NG CG LN TN CN LE NE CE').filter((a)=>c === 'P' ? a === 'LG' : c === 'R' ? a.endsWith('G') : c !== 'T' || a !== 'LG'), foes = words('goblin orc kobold undead giant troll'), war = (c)=>'FPR'.includes(c.cls), able = (c)=>c && !c.dead && c.hp > 0, small = (c)=>[
        'dwarf',
        'gnome',
        'halfling'
    ].includes(c.race), casterLevel = (c)=>c.cls === 'P' ? clamp(c.lvl - 8, 1, 9) : c.lvl, turnLevel = (c)=>c.cls === 'P' ? c.lvl - 2 : c.cls === 'C' ? c.lvl : 0, turnTarget = (lvl, rank)=>[
        20,
        16,
        13,
        10,
        7,
        4,
        0,
        0,
        -1
    ][clamp(lvl - rank + 3, 0, 8)];

function scores(race, cls) {
    let [, , adj, lo, hi] = races[race], out = {
        strx: 0
    };
    for(let n = 0; n <= 3000; n++){
        let ok = true;
        stats.forEach((k, i)=>{
            let a = range(4).map(()=>die(6)), v = n === 3000 ? Math.max(lo[i] || 3, (mins[cls][i] || 11) - (adj[i] || 0)) : a.reduce((x, y)=>x + y) - Math.min(...a);
            out[k] = v + (adj[i] || 0);
            if (v < (lo[i] || 3) || v > (hi[i] || 18) || out[k] < (mins[cls][i] || 3)) ok = false;
        });
        if (ok) break;
    }
    if (out.str === 18 && war({
        cls
    })) out.strx = die(100);
    return out;
}
const conBonus = (c)=>c.con < 7 ? c.con - 7 : c.con < 15 ? 0 : Math.min(c.con - 14, war(c) ? 5 : 2), mental = (c)=>c.wis < 8 ? Math.ceil((c.wis - 8) / 2) : Math.max(0, c.wis - 14), failure = (c)=>c.cls === 'C' ? Math.max(0, 13 - c.wis) * 5 : 0;

function makeHero(name, race, cls, align, color, s = scores(race, cls), gear = {}, inv = []) {
    let c = {
        name,
        race,
        cls,
        align,
        color,
        ...s,
        id: uid(),
        uid: uid(),
        lvl: 1,
        xp: 0,
        eq: gear,
        inv,
        book: cls === 'M' ? words('magicmissile sleep armor burninghands shield') : [],
        prep: {},
        mem: {},
        fx: {},
        poison: null,
        layUsed: false
    };
    c.maxhp = c.hp = Math.max(1, hd[cls] + conBonus(c));
    return c;
}

function wear(c, resolve = item) {
    let f = {
        skill: {},
        doubleSlots: []
    };
    for (let id of vals(c.eq)){
        let o = resolve(id);
        for (let [k, v] of entries(o.fx || {})){
            if (k === 'skill') {
                for(let s in v)f.skill[s] = (f.skill[s] || 0) + v[s];
            } else if (k === 'doubleSlots') f[k].push(...v);
            else if (k === 'baseAc') f[k] = Math.min(f[k] || 10, v);
            else if (k === 'str') {
                if (!f.str || v[0] >= f.str[0]) f.str = v;
            } else if ([
                'ac',
                'save'
            ].includes(k) && o.t === 'g') f['ring' + k] = Math.max(f['ring' + k] || 0, v);
            else f[k] = typeof v === 'number' ? (f[k] || 0) + v : v;
        }
    }
    for (let k of [
        'ac',
        'save'
    ])f[k] = (f[k] || 0) + (f['ring' + k] || 0);
    return f;
}

function slots(c, resolve = item) {
    let a = (slotsTable[c.cls]?.[c.lvl - (c.cls === 'P' ? 9 : 1)] || '').split('').map(Number);
    if (c.cls === 'C') [
        0,
        0,
        1,
        1,
        2,
        3
    ].forEach((k, i)=>{
        if (c.wis >= 13 + i && a[k]) a[k]++;
    });
    if (c.cls === 'M') {
        for (let i of new Set(wear(c, resolve).doubleSlots))if (a[i - 1]) a[i - 1] *= 2;
    }
    return a;
}
const palList = words('curelight bless protevil magicstone slowpoison resist aid prayer removepara vestment cureblind cureserious neutralize freeaction protevil10'), spellSort = (a, b)=>SPELLS[a].lvl - SPELLS[b].lvl || SPELLS[a].name.localeCompare(SPELLS[b].name), known = (c, all = false)=>{
    let n = slots(c).length;
    return keys(SPELLS).filter((k)=>SPELLS[k].lvl <= n && (c.cls === 'M' ? SPELLS[k].type === 'M' && (all || c.book.includes(k)) : c.cls === 'P' ? palList.includes(k) : SPELLS[k].type === 'C'));
}, prepared = (c, l)=>entries(c.prep).reduce((n, [k, v])=>n + (SPELLS[k].lvl === l ? v : 0), 0);

function trimSpells(c) {
    let a = known(c), s = slots(c);
    for (let obj of [
        c.prep,
        c.mem
    ]){
        let left = s.slice();
        for (let k of keys(obj)){
            let i = SPELLS[k]?.lvl - 1;
            if (!a.includes(k) || !left[i]) delete obj[k];
            else left[i] -= obj[k] = Math.min(obj[k], left[i]);
        }
    }
    return {a,s};
}

function fill(c, refresh = true) {
    let {a,s} = trimSpells(c);
    s.forEach((n, i)=>{
        let b = a.filter((k)=>SPELLS[k].lvl === i + 1);
        for(let j = prepared(c, i + 1); j < n && b.length; j++){
            let k = b[j % b.length];
            c.prep[k] = (c.prep[k] || 0) + 1;
        }
    });
    if (refresh) c.mem = {
        ...c.prep
    };
}

function refresh(c, heal = 0) {
    if (c.dead) return;
    c.hp = Math.min(c.maxhp, c.hp + heal);
    c.layUsed = false;
    c.fx = {};
    fill(c);
}

function levelUp(c, spell) {
    if (c.lvl >= 20) return;
    c.xp = Math.max(c.xp, XP[c.cls][c.lvl++]);
    let hp = c.lvl <= ('MT'.includes(c.cls) ? 10 : 9) ? Math.max(1, die(hd[c.cls]) + conBonus(c)) : war(c) ? 3 : c.cls === 'M' ? 1 : 2;
    c.maxhp += hp;
    c.hp += hp;
    if (c.cls === 'M') {
        let k = spell || known(c, true).filter((k)=>!c.book.includes(k)).sort((a, b)=>SPELLS[b].lvl - SPELLS[a].lvl)[0];
        if (k) c.book.push(k);
    }
    fill(c, false);
}

function drain(c, n) {
    while(n-- > 0){
        if (c.lvl <= 1) {
            c.dead = true;
            c.hp = -10;
            break;
        }
        c.xp = XP[c.cls][--c.lvl - 1];
        // A bad hit-die roll on the way down must not manufacture extra HP on re-training.
        let lost = c.lvl >= ('MT'.includes(c.cls) ? 10 : 9)
            ? (war(c) ? 3 : c.cls === 'M' ? 1 : 2)
            : Math.max(1, die(hd[c.cls]) + conBonus(c));
        c.maxhp = clamp(c.maxhp - lost, 1, c.lvl * (hd[c.cls] + 5));
        c.hp = Math.min(c.hp, c.maxhp);
    }
    fill(c, false);
}
const ready = (c)=>!c.dead && c.xp >= XP[c.cls][c.lvl];

function award(c, n) {
    if (!c.dead) c.xp = Math.min((XP[c.cls][c.lvl + 1] || Infinity) - 1, c.xp + Math.floor(n * (prime[c.cls].every((k)=>c[k] >= 16) ? 1.1 : 1)));
}
const skillNames = [
    'Open Locks',
    'Find / Remove Traps',
    'Move Silently',
    'Hide in Shadows',
    'Hear Noise'
];

function skills(c) {
    let f = wear(c);
    return [
        'ol',
        'ft',
        'ms',
        'hs',
        'hn'
    ].map((k, i)=>clamp([
            40,
            35,
            35,
            30,
            25
        ][i] + (({
            dwarf: [
                10,
                15,
                0,
                0,
                0
            ],
            elf: [
                -5,
                0,
                5,
                10,
                5
            ],
            halfelf: [
                0,
                0,
                0,
                5,
                0
            ],
            gnome: [
                5,
                10,
                5,
                5,
                10
            ],
            halfling: [
                5,
                5,
                10,
                15,
                5
            ]
        })[c.race]?.[i] || 0) + (c.lvl - 1) * 5 + Math.max(-3, c.dex + (f.dex || 0) - 15) * 4 + (f.skill[k] || 0), 5, 95));
}

function saves(c) {
    let m = !!c.hd, group = m || war(c) ? 'F' : c.cls, l = m ? c.hd : c.lvl, i = group === 'F' ? Math.ceil(Math.floor(l) / 2) : Math.floor((l - 1) / ({
        C: 3,
        T: 4,
        M: 5
    })[group]), a = saveTable[group], b = m ? 0 : (c.cls === 'P' ? 2 : 0) + wear(c).save;
    return a[clamp(i, 0, a.length - 1)].map((v, j)=>v - b - (!m && small(c) && (j === 1 || j === 4 || !j && c.race !== 'gnome') ? Math.floor(c.con / 3.5) : 0));
}
const equipSlots = words('melee missile armor shield ring1 ring2 cloak boots gloves belt neck charm'), slotOf = (o)=>({
        w: 'melee',
        r: 'missile',
        a: 'armor',
        s: 'shield',
        g: 'ring1',
        m: o.slot
    })[o.t];

function usable(c, o) {
    if (o.only && !o.only.includes(c.cls) || o.large && small(c)) return false;
    switch(o.t){
        case 'scroll':
            return o.use.spells.some(k=>SPELLS[k].type===c.cls || c.cls==='P' && c.lvl>=9 && palList.includes(k));
        case 'a':
            return c.cls !== 'M' && (c.cls !== 'T' || o.light);
        case 's':
            return !'MT'.includes(c.cls);
        case 'w':
        case 'r':
            return c.cls === 'C' ? !!o.blunt : c.cls === 'M' ? [
                'dagger',
                'staff',
                'dart',
                'sling'
            ].includes(o.base) : c.cls !== 'T' || !o.large;
        default:
            return true;
    }
}

function unequip(c, k) {
    if (c.eq[k]) {
        c.inv.push(c.eq[k]);
        delete c.eq[k];
        if (k.startsWith('ring')) trimSpells(c);
    }
}

function equip(c, i) {
    let id = c.inv[i], o = item(id), k = slotOf(o);
    if (!k || !usable(c, o) || k === 'shield' && item(c.eq.melee).two) return false;
    if (o.t === 'g' && c.eq.ring1) k = 'ring2';
    if (k === 'melee' && o.two) unequip(c, 'shield');
    unequip(c, k);
    c.eq[k] = c.inv.splice(i, 1)[0];
    return true;
}

function sheetStats(c) {
    let f = wear(c), a = item(c.eq.armor), s = item(c.eq.shield), w = item(c.eq.melee || 'fist'), r = item(c.eq.missile), n = c.lvl - 1, d = c.dex + (f.dex || 0), str = Math.max(f.str?.[0] || 0, c.str) + (c.fx.strength ? 3 : 0), x = f.str?.[1] || c.strx || 0;
    let [hit, dmg] = str < 8 ? [
        -1,
        -1
    ] : str <= 15 ? [
        0,
        0
    ] : str === 16 ? [
        0,
        1
    ] : str === 17 ? [
        1,
        1
    ] : str === 18 ? x === 100 ? [
        3,
        6
    ] : x >= 91 ? [
        2,
        5
    ] : x >= 76 ? [
        2,
        4
    ] : x >= 51 ? [
        2,
        3
    ] : x ? [
        1,
        3
    ] : [
        1,
        2
    ] : [
        Math.min(7, str - 16),
        Math.min(14, str - 12)
    ];
    let sp = c.cls === 'F' && c.spec === w.base, elf = c.race === 'elf', def = d >= 15 ? Math.min(4, d - 14) : Math.min(0, d - 7), dexHit = d >= 16 ? Math.min(4, d - 15) : Math.min(0, d - 7);
    return {
        str,
        x,
        hit,
        dmg,
        def,
        dexHit,
        ac: Math.min((a.ac ?? 10) - (a.bonus || 0), f.baseAc ?? 10, c.fx.armor ? 6 : 10) - def - f.ac - (s.t ? 1 + (s.bonus || 0) : 0),
        thac0: 20 - (war(c) ? n : c.cls === 'C' ? 2 * Math.floor(n / 3) : Math.floor(n / (c.cls === 'M' ? 3 : 2))),
        mv: Math.max(2, races[c.race][1] - (a.mv || 0)) * (f.haste ? 2 : 1),
        melee: hit + (f.hit || 0) + (w.bonus || 0) + Number(sp) + Number(elf && /^(long|short)sword$/.test(w.base)),
        damage: dmg + (f.dmg || 0) + (w.bonus || 0) + (sp ? 2 : 0),
        missile: dexHit + (f.hit || 0) + (r.bonus || 0) + Number(elf && [
            'longbow',
            'shortbow'
        ].includes(r.base) || c.race === 'halfling' && (r.thrown || r.base === 'sling')),
        apr: 1 + (war(c) ? Number(n >= 6) * .5 + Number(n >= 12) * .5 : 0) + Number(sp) * .5,
        off: c.cls === 'R' && (!a.t || a.light) && !s.t && !w.two && !!c.eq.melee,
        w,
        r,
        f
    };
}
const cures = words('curelight cureserious curecritical heal'), revives = [
    'raisedead',
    'resurrection'
], outside = [
    ...cures,
    ...revives,
    ...words('armor strength slowpoison neutralize cureblind')
];

function canApply(k, c) {
    if (revives.includes(k)) return c.dead && (k === 'resurrection' || !c.lost);
    if (c.dead) return false;
    if (cures.includes(k) || k === 'hands' || k === 'potion') return c.hp < c.maxhp || k === 'heal' && !!(c.poison || c.fx?.blind);
    if ([
        'slowpoison',
        'neutralize'
    ].includes(k)) return !!c.poison;
    if (k === 'cureblind') return !!c.fx.blind;
    return true;
}

function restore(k, c, l, dice) {
    if (revives.includes(k)) {
        if (k === 'raisedead' && die(100) > Math.min(99, 40 + c.con * 4)) {
            c.lost = true;
            return 'The spirit is lost.';
        }
        c.lost = c.dead = false;
        c.hp = k === 'raisedead' ? 1 : c.maxhp;
        c.poison = null;
        if (k === 'raisedead') c.con = Math.max(3, c.con - 1);
        return 'Restored to life.';
    }
    if (k === 'armor') c.fx.armor = 8 + l;
    else if (k === 'strength') c.fx.strength = G.time + 60 * l;
    else if (k === 'slowpoison') c.poison.due += 60 * l;
    else if (k === 'neutralize') c.poison = null;
    else if (k === 'cureblind') delete c.fx.blind;
    else {
        let before = c.hp;
        if (k === 'heal') {
            c.poison = null;
            delete c.fx.blind;
            c.hp = Math.max(Math.min(1, c.maxhp), c.hp, c.maxhp - die(4));
        } else c.hp = Math.min(c.maxhp, c.hp + (k === 'hands' ? l * 2 : roll(dice || ({
            curelight: '1d8',
            cureserious: '2d8+1',
            curecritical: '3d8+3'
        })[k])));
        return '+' + (c.hp - before) + ' HP';
    }
    return 'Applied.';
}

function hurt(c, v) {
    c.hp -= v;
    if (c.fx?.armor && (c.fx.armor -= v) <= 0) delete c.fx.armor;
    if (c.hp <= -10) {
        c.dead = true;
        c.hp = -10;
    }
}
