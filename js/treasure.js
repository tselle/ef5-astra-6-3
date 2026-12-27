const Treasure = (()=>{
    let tables = range(8).map(()=>[]), weights = [
        20,
        15,
        5,
        5,
        15,
        15,
        11,
        14
    ];

    function add(id, o, cat, t, w = 6) {
        ITEMS[id] = o;
        tables[cat].push({
            id,
            t,
            w
        });
    }
    for (let id of [
        'p_heal',
        'p_extraheal',
        'p_antivenom'
    ])add(id, ITEMS[id], 0, id === 'p_extraheal' ? 2 : 1);
    for (let id of words('strength haste heroism invisible fireproof stoneskin'))add('p_' + id, {
        name: 'Potion of ' + cap(id),
        price: 160,
        t: 'p',
        use: {
            k: 'buff',
            fx: id
        }
    }, 0, id === 'stoneskin' ? 3 : 2);
    for(let k in SPELLS)tables[1].push({
        id: 'scroll:' + k,
        t: Math.ceil(SPELLS[k].lvl / 2),
        w: 5
    });
    for (let tag of words('undead dragon demon giant'))add('ward_' + tag, {
        t: 'x',
        price: 350,
        name: 'Ward against ' + cap(tag),
        ward: tag
    }, 1, 2);
    for (let [k, v] of entries({
        fire: 'fireball burninghands',
        frost: 'conecold icestorm',
        wonder: 'sleep lightning fear slow web',
        storm: 'lightning chain',
        mercy: 'curelight cureserious neutralize',
        life: 'heal resurrection',
        force: 'magicmissile',
        binding: 'holdmonster holdperson',
        ash: 'disintegrate',
        sleep: 'sleep'
    })){
        let t = Math.ceil(SPELLS[words(v)[0]].lvl / 2);
        add('wand_' + k, {
            t: 'd',
            price: 900 * t,
            name: k === 'life' ? 'Rod of Resurrection' : 'Wand of ' + cap(k),
            use: {
                k: 'cast',
                spells: words(v),
                random: k === 'wonder',
                camp: [
                    'mercy',
                    'life'
                ].includes(k),
                lvl: 4 * t
            },
            charges: 12
        }, 3, t, k === 'life' ? 1 : 5);
    }
    for (let [i, [name, fx]] of entries({
        Freedom: {
            freeAction: true
        },
        Shadows: {
            invisible: true
        },
        Trollblood: {
            regen: 1
        },
        Flames: {
            fireproof: true
        },
        Winter: {
            coldproof: true
        },
        Storms: {
            stormproof: true
        },
        Courage: {
            noFear: true
        },
        Reflections: {
            mirror: 3
        },
        Deflection: {
            missileAc: 3
        },
        Spellward: {
            magicResist: 20
        }
    }).entries())add('ring_' + name, {
        t: 'g',
        price: 1200 + i * 300,
        name: 'Ring of ' + name,
        fx
    }, 2, i % 4 + 2, 3);
    for(let i = 1; i <= 5; i++){
        add('protection' + i, {
            name: 'Ring of Protection +' + i,
            t: 'g',
            price: i * 1500,
            fx: {
                ac: i,
                save: i
            }
        }, 2, i);
        add('wizardry' + i, {
            name: 'Ring of Wizardry ' + i,
            t: 'g',
            price: i * 3600,
            fx: {
                doubleSlots: [
                    i
                ]
            },
            only: 'M'
        }, 2, i, 2);
    }
    for (let [i, [name, slot, fx]] of [
        [
            'Wind',
            'boots',
            {
                haste: true
            }
        ],
        [
            'Venom Ward',
            'neck',
            {
                noPoison: true
            }
        ],
        [
            'Clarity',
            'charm',
            {
                noGaze: true
            }
        ],
        [
            'Preservation',
            'neck',
            {
                noDrain: true
            }
        ],
        [
            'Motion',
            'boots',
            {
                noParalysis: true
            }
        ],
        [
            'Dexterity',
            'gloves',
            {
                dex: 2
            }
        ],
        [
            'The Burglar',
            'gloves',
            {
                skill: {
                    ol: 20,
                    ft: 20
                }
            }
        ],
        [
            'Quick Strikes',
            'gloves',
            {
                hit: 1,
                dmg: 2
            }
        ],
        [
            'Ogre Power',
            'belt',
            {
                str: [
                    18,
                    100
                ]
            }
        ],
        [
            'Giant Might',
            'belt',
            {
                str: [
                    21
                ]
            }
        ],
        [
            'Stone',
            'cloak',
            {
                ac: 2,
                save: 1
            }
        ],
        [
            'Silence',
            'cloak',
            {
                skill: {
                    hs: 20,
                    ms: 20
                }
            }
        ],
        [
            'Warding',
            'gloves',
            {
                baseAc: 4
            }
        ]
    ].entries())add('worn' + i, {
        name: cap(slot) + ' of ' + name,
        t: 'm',
        slot,
        fx,
        price: 1100 + i * 210
    }, 4, 1 + i % 5, 3);
    for (let k of stats)add('book_' + k, {
        t: 'k',
        stat: k,
        price: 5000,
        name: 'Manual of ' + k.toUpperCase()
    }, 4, 4, 1);
    for (let [name, price] of entries({
        ruby: 200,
        emerald: 350,
        pearl: 100,
        sapphire: 500,
        torc: 750
    }))ITEMS[name] = {
        t: 'v',
        name: cap(name),
        price
    };

    function magic(id, b, n, name, more = {}, w = 6) {
        let o = CORE[b];
        add(id, {
            ...o,
            bonus: n,
            name: name || o.name + ' +' + n,
            price: o.price + 500 * n * n,
            ...more
        }, 'as'.includes(o.t) ? 5 : b.endsWith('sword') ? 6 : 7, n, w);
    }
    magic('dawn', 'longsword', 4, 'Dawnbringer', {
        vs: {
            undead: 6
        },
        extra: [
            '1d6',
            'fire'
        ]
    }, 2);
    magic('sever', 'twohander', 5, 'Severance', {
        special: 'vorpal'
    }, 1);
    magic('hunger', 'dagger', 3, 'Hunger', {
        special: 'leech'
    }, 1);
    magic('requiem', 'mace', 3, 'Requiem', {
        special: 'disrupt'
    }, 2);
    magic('wyrm', 'spear', 4, 'Wyrmsbane', {
        slay: {
            dragon: 3
        }
    }, 2);
    for(let n = 1; n <= 5; n++)for (let b of words('longsword broadsword mace shortsword dagger staff longbow sling dart shield leather studded chain plate warhammer spear battleaxe shortbow halberd bastardSword scimitar club twohander flail scale splint full field lightxbow heavyxbow throwaxe handaxe morningstar javelin').map((s)=>s.toLowerCase()))if (keys(ITEMS).length < 260) magic(b + n, b, n);

    function rollTreasure(r, l, kind = 'chest') {
        let boss = [
            'boss',
            'hoard'
        ].includes(kind), cache = kind !== 'chest' && kind !== 'ordinary', t = clamp(Math.ceil(l / 4) + Number(boss), 1, 5), items = [], gold = 5 * Math.round(5 * l ** 1.45 * (.6 + .8 * r()) * (boss ? 6 : cache ? 2 : 1));
        for(let i = 0, n = boss ? 3 : cache ? 1 : Number(r() < .42); i < n; i++){
            let a = tables[weighted(weights.map((w, i)=>({
                    w,
                    i
                })), r).i].filter((o)=>o.t <= t);
            if (a.length) items.push(weighted(a.map((o)=>({
                    ...o,
                    w: o.w * o.t ** 2
                })), r).id);
            else items.push('p_heal');
        }
        if (boss) items.push('p_extraheal', pick([
            'ruby',
            'torc',
            'emerald'
        ], r));
        return {
            items,
            gold
        };
    }
    return {
        tables,
        roll: rollTreasure
    };
})();
