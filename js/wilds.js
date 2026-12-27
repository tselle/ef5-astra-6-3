function region(p, id, name, w, h, places, r, pool, hub) {
    let g = blank(w, h, '^'), mid = w >> 1, river = h >> 1, sites = {}, enc = {}, keysUsed = 'HWAB CDEIJK'.replace(' ', '');
    for(let y = 1; y < h - 1; y++)for(let x = 1; x < w - 1; x++)g[y][x] = '.';
    for(let i = 0; i < w; i++){
        let a = die(w, r), b = die(h, r), terrain = pick([
            'T',
            'T',
            'n',
            '%'
        ], r);
        for(let y = 1; y < h - 1; y++)for(let x = 1; x < w - 1; x++)if (Math.hypot(x - a, y - b) < 1 + r() * 3) g[y][x] = terrain;
    }
    let y = river;
    for(let x = 0; x < w; x++){
        g[y][x] = '~';
        if (r() < .35) {
            y = clamp(y + pick([
                -1,
                1
            ], r), river - 2, river + 2);
            g[y][x] = '~';
        }
    }

    function road(x, y) {
        g[y][x] = '~+'.includes(g[y][x]) ? '+' : '=';
    }
    for(let y = 1; y < h; y++)road(mid, y);
    let locs = [
        [
            mid,
            1
        ],
        [
            mid - 4,
            5
        ],
        [
            mid + 5,
            h - 6
        ],
        [
            4,
            4
        ],
        [
            w - 5,
            5
        ],
        [
            6,
            h - 4
        ],
        [
            w - 6,
            h - 3
        ],
        [
            mid + 3,
            3
        ],
        [
            mid - 8,
            h - 7
        ]
    ];
    places.forEach(([n, extra], i)=>{
        let k = i === places.length - 1 ? 'R' : keysUsed[i], [x, y] = k === 'R' ? [
            mid,
            h - 1
        ] : locs[i];
        for(let a = Math.min(mid, x); a <= Math.max(mid, x); a++)road(a, y);
        sites[k] = {
            name: n,
            icon: 'stone',
            text: n + '. A weathered marker stands by the road.',
            ...extra
        };
        if (extra.enter) {
            let m = p.maps[extra.enter[0]];
            (m.stairs ??= {})['<'] = [
                id,
                x,
                y,
                2
            ];
            sites[k].enter = [
                extra.enter[0],
                ...xy(m, '<'),
                2
            ];
        }
    });
    keys(sites).forEach((k, i)=>{
        let [x, y] = k === 'R' ? [
            mid,
            h - 1
        ] : locs[i];
        g[y][x] = k;
    });
    for (let k of '.Tn%=+')enc[k] = [
        ...range(3).map((_, i)=>({
                w: 4 - i,
                mons: [
                    [
                        pick(pool, r),
                        i ? '1d2+1' : 1
                    ]
                ],
                ...i === 1 ? {
                    toll: true,
                    day: true
                } : i === 2 ? {
                    night: true
                } : {
                    pass: true
                }
            })),
        {
            w: 2,
            mons: [],
            friendly: 'merchant',
            day: true
        },
        {
            w: 2,
            mons: [],
            friendly: 'pilgrims'
        }
    ];
    p.maps[hub].exit = [
        id,
        mid,
        1
    ];
    return p.maps[id] = {
        name,
        overland: true,
        sites,
        grid: lines(g),
        encRate: .85,
        enc
    };
}
const home = {
    home: true,
    icon: 'village'
}, hamlet = {
    hamlet: true,
    bed: true,
    shop: true,
    icon: 'village'
}, holy = {
    holy: true,
    xp: 45,
    icon: 'menhir',
    text: 'Warm light runs down the stone. You may rest here safely.'
}, hermit = {
    heal: true,
    icon: 'hut',
    text: 'The healer offers a bitter brew once a week.'
}, landmark = {
    road: true,
    icon: 'road',
    text: 'The road dwindles into blue distance.'
}, lair = (id, n = 3, gold = 70)=>({
        icon: 'camp',
        fight: {
            mons: [
                [
                    id,
                    n
                ]
            ],
            gold,
            items: [
                'p_heal'
            ],
            text: 'The watch fires are still burning.',
            scout: 'Tracks point to ' + MONSTERS[id].name + ' here.'
        },
        after: 'Only cold ash remains.'
    });
region(saga, 'thorn_wild', 'Thornwick Vale', 30, 20, [
    [
        'Thornwick',
        home
    ],
    [
        'Kobold Lookout',
        lair('kobold')
    ],
    [
        'Wolf Den',
        lair('wolf', 2)
    ],
    [
        'Ott’s Farm',
        hamlet
    ],
    [
        'Wayfarer’s Stone',
        holy
    ],
    [
        'Mother Brina’s Croft',
        hermit
    ],
    [
        'River Road',
        landmark
    ]
], seed(21), [
    'rat',
    'kobold',
    'wolf'
], 'thornwick');
region(saga, 'wild', 'The Emberwild', 48, 32, [
    [
        'Emberfall',
        home
    ],
    [
        'Bloodmane Watchtower',
        {
            enter: [
                'tower'
            ],
            icon: 'tower'
        }
    ],
    [
        'Millbrook',
        hamlet
    ],
    [
        'Brigand Camp',
        lair('bandit')
    ],
    [
        'Hermit’s Cottage',
        hermit
    ],
    [
        'Dawnstones',
        holy
    ],
    [
        'Spider Hollow',
        lair('spider')
    ],
    [
        'Hask Farmstead',
        {
            reveal: [
                'wild',
                'W'
            ],
            text: 'The pack took Tamsin to the tower!'
        }
    ],
    [
        'Drowned Chapel',
        {
            cache: {
                gold: 130,
                items: [
                    'mace1'
                ],
                text: 'A silver glimmer in the reeds.'
            }
        }
    ],
    [
        'Greywater Pass',
        landmark
    ]
], seed(37), [
    'bandit',
    'wolf',
    'gnoll'
], 'town');
region(saga, 'cold_wild', 'Harrow Hills', 36, 24, [
    [
        'Coldharrow',
        home
    ],
    [
        'Vellen',
        hamlet
    ],
    [
        'Bugbear Stockade',
        lair('bugbear', 4)
    ],
    [
        'Ogre Cave',
        lair('ogre')
    ],
    [
        'Old Cairns',
        lair('wight', 2)
    ],
    [
        'Shrine of St. Brannoc',
        holy
    ],
    [
        'Morra’s Hut',
        hermit
    ],
    [
        'South Road',
        landmark
    ]
], seed(48), [
    'bugbear',
    'orc',
    'wight'
], 'cold_town');
region(saga, 'rav_wild', 'Northern Moors', 36, 24, [
    [
        'Fort Ravel',
        home
    ],
    [
        'Burned Village',
        {
            enter: [
                'rav_moor'
            ],
            icon: 'village'
        }
    ],
    [
        'Raven Keep',
        {
            enter: [
                'rav_keep'
            ],
            icon: 'tower',
            needQuest: 'rav_moor',
            needText: 'Gnashrot still holds the causeway.'
        }
    ],
    [
        'Worg Den',
        lair('worg', 4)
    ],
    [
        'Gallows Hill',
        lair('wraith')
    ],
    [
        'North Watch-post',
        hamlet
    ],
    [
        'Cairn of the Old Kings',
        holy
    ],
    [
        'Old Tam’s Croft',
        {
            ...hermit,
            road: true
        }
    ]
], seed(57), [
    'troll',
    'worg',
    'ravenwitch'
], 'rav_fort');
