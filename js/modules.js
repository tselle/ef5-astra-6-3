Object.assign(ITEMS, CORE);
for (let [k, name] of entries({
    cellarKey: 'Brass Cellar Key',
    widowRing: 'Widow Marrow’s Ring',
    ironKey: 'Ogre’s Iron Key',
    relic: 'Dawn Reliquary',
    seal: 'King’s Seal',
    tally: 'Foreman’s Tally Book',
    badges: 'Twelve Patrol Badges'
}))ITEMS[k] = {
    name,
    t: 'q',
    price: 0
};
const services = (giver, trainer, inn, armory, hall)=>({
        giver,
        trainer,
        inn,
        armory,
        hall,
        training: trainer + '’s Yard',
        temple: 'House of Mercy',
        tavern: 'The Copper Cup',
        apothecary: 'Balms & Bitters',
        store: 'General Store'
    });

function thornwick(p) {
    let t = p.maps.thornwick = town('Thornwick', 19, 15, true, seed(24));
    let m = p.maps.thorn_cellar = {
        name: 'Thornwick Brewery Cellar',
        lvl: 1,
        arena: 'dungeon',
        wall: 'brick',
        floor: 'flag',
        grid: [
            '#####################',
            '#....#.........#....#',
            '#.g..S..b....h.D..d.#',
            '#....#.........#....#',
            '##D#####D########D###',
            '#.....#...#....#....#',
            '#.c.i.D...L....D..f.#',
            '#.....#...#....#..k.#',
            '#######.D.###########',
            '#.....#...#....#....#',
            '#..a..D...D..e.S..j.#',
            '#.....#...#....#....#',
            '#######...###########',
            '#######.<.###########',
            '#####################'
        ],
        keyItem: 'cellarKey',
        lockText: 'A brass padlock holds the door.',
        traps: {
            '7,5': 'pit',
            '16,2': 'dart'
        },
        wander: {
            p: .006,
            table: [
                {
                    w: 1,
                    mons: [
                        [
                            'rat',
                            '1d3'
                        ]
                    ]
                }
            ]
        },
        ev: {
            a: fight('rat', '1d2+1', 'Giant rats swarm from a torn sack of barley.'),
            b: fight('centipede', 2, 'Chitin rattles on the damp brick.'),
            c: fight('kobold', 3, 'A brass key jingles on a greasy cord.', {
                items: [
                    'cellarKey'
                ],
                gold: 12
            }),
            d: fight('beetle', 2, 'Fire beetles nest among sacks of malt.'),
            e: fight('rat', 2, 'Something moves behind a broken tun.', {
                hidden: true
            }),
            f: fight('skarrik', 1, 'Skarrik bangs a ladle against his battered kettle crown. His guards raise pan lids in salute.', {
                mons: [
                    [
                        'skarrik',
                        1
                    ],
                    [
                        'kobold',
                        2
                    ]
                ],
                quest: 'thorn_kobolds',
                gold: 40
            }),
            g: chest('An iron-bound box with a tiny needle hole.', 30, [
                'widowRing'
            ], {
                trap: 'dart',
                quest: 'thorn_ring'
            }),
            h: chest('The brewer’s emergency supply.', 12, [
                'p_heal'
            ]),
            i: chest('A pouch of wages.', 20, [
                'p_antivenom'
            ], {
                guard: 'c'
            }),
            j: chest('A cloth-wrapped blade glints in the straw.', 35, [
                'dagger1'
            ]),
            k: chest('The kettle king’s treasure.', 55, [
                'p_heal',
                'scroll:mirror'
            ], {
                guard: 'f'
            })
        }
    };
    // Seal the back wall of the throne room; the brass door is its only threshold.
    put(m, 17, 4, '#');
    put(m, 8, 8, 'D');
    link(p, 'thornwick', 'thorn_cellar');
    t.stairs['>'][3] = 0;
    quest(p, 'thorn_kobolds', 'The Kettle King', 'Defeat Skarrik beneath the brewery.', 150, 800, false, undefined, 'Take the north stair. His guards have a brass key.');
    quest(p, 'thorn_ring', 'Widow Marrow’s Ring', 'Bring back the widow’s ring.', 50, 200, true, 'widowRing', 'Look in the northwest store.');
    moduleDef(p, 'thornwick', 'E0', 'The Cellars of Thornwick', 1, 2, 1, 'Short', 'About an hour', 40, words('thornwick thorn_cellar thorn_wild'), 'hollow', [
        'thorn_kobolds'
    ], [
        'thorn_ring'
    ], {
        ...services('Elder Maddoc', 'Sergeant Brask', 'The Sleepy Hen', 'Hesk’s', 'Elder’s Longhouse'),
        store: 'Hesk’s General Goods',
        temple: 'Shrine of the Dawn'
    }, 'A stolen ring, a silent brewery and a little king with a kettle for a crown.', 'See Elder Maddoc at the northeast longhouse. The brewery stair is due north, past the fountain. The south gate opens to the Vale.', 'The first cask is tapped in Widow Marrow’s yard. A small dented kettle hangs over the door, and for once nobody is afraid of the noise below.', [
        'A hollow wall rings behind the malt sacks.',
        'Keep west to find the brass key.'
    ]);
}
thornwick(saga);
initHollow();
(function(p) {
    p.maps.cold_town = town('Coldharrow', 23, 17, false, seed(3));
    authored('cold_mine', 'Deepcut Mine', 25, 21, 3, 'mine', [
        'orc',
        'bugbear',
        'ogre',
        'wolf',
        'spider',
        fight('gorrak', 1, 'Gorrak blocks the shaft with a spiked maul.', {
            quest: 'cold_mine',
            items: [
                'seal'
            ],
            mons: [
                [
                    'gorrak',
                    1
                ],
                [
                    'orc',
                    3
                ]
            ]
        })
    ], [
        [
            'tally'
        ],
        [
            'silver_mace'
        ],
        [
            'p_extraheal'
        ],
        [
            'warhammer1'
        ]
    ], true).ev.g.quest = 'cold_tally';
    authored('cold_barrow', 'Royal Barrow', 25, 21, 4, 'barrow', [
        'wight',
        'skeleton',
        'ghoul',
        'wraith',
        'zombie',
        fight('ironking', 1, 'The frozen procession kneels before its king.', {
            quest: 'cold_king',
            items: [
                'longsword2'
            ],
            mons: [
                [
                    'ironking',
                    1
                ],
                [
                    'wight',
                    2
                ]
            ]
        })
    ], [
        [
            'ruby'
        ],
        [
            'shield2'
        ],
        [
            'scroll:haste'
        ],
        [
            'p_extraheal'
        ]
    ]);
    link(p, 'cold_town', 'cold_mine');
    link(p, 'cold_mine', 'cold_barrow');
    quest(p, 'cold_mine', 'Cut Off', 'Kill Gorrak Skullsplitter in Deepcut Mine.', 480, 3000);
    quest(p, 'cold_king', 'A Crown of Rust', 'Lay the Iron King to rest in the barrow.', 1200, 8000);
    quest(p, 'cold_tally', 'Names in the Dark', 'Retrieve the foreman’s tally from the mine.', 260, 1600, true, 'tally');
    moduleDef(p, 'coldharrow', 'E2', 'Barrow of the Iron King', 3, 5, 3, 'Medium', 'Two to three hours', 150, words('cold_town cold_mine cold_barrow cold_wild'), 'ravenmoor', [
        'cold_mine',
        'cold_king'
    ], [
        'cold_tally'
    ], services('Thane Bergen', 'Helga', 'The Pick', 'Dunmore’s Forge', 'Thane’s Hall'), 'Deepcut miners have broken into an ancient barrow. Now the dead march in iron.', 'Buy silver from Dunmore before taking the north stair.', 'Snow melts from the hillside. For the first time in a century the iron crown is cold.', [
        'Silver or enchantment cuts a wight.',
        'Watch your footing near the shaft.'
    ]);
    let t = p.maps.rav_fort = town('Fort Ravel', 21, 12, false, seed(6));
    put(t, 10, 1, '.');
    authored('rav_moor', 'Burned Village', 25, 21, 5, 'street', [
        'troll',
        'worg',
        'orc',
        'hellhound',
        'ravenwitch',
        fight('gnashrot', 1, 'Gnashrot squats on the black causeway.', {
            quest: 'rav_moor',
            mons: [
                [
                    'gnashrot',
                    1
                ],
                [
                    'troll',
                    2
                ]
            ]
        })
    ], [
        [
            'badges'
        ],
        [
            'p_extraheal'
        ],
        [
            'ruby'
        ]
    ]).ev.g.quest = 'rav_patrol';
    authored('rav_keep', 'Raven Keep', 25, 19, 6, 'keep', [
        'ogre',
        'gargoyle',
        'ravenwitch',
        'troll',
        'hillgiant',
        fight('grull', 1, 'Grull unfolds beside the lord’s table.', {
            quest: 'rav_keep',
            mons: [
                [
                    'grull',
                    1
                ],
                [
                    'ogre',
                    3
                ]
            ]
        })
    ], [
        [
            'chain2'
        ],
        [
            'p_heal'
        ],
        [
            'scroll:lightning'
        ]
    ], true);
    authored('rav_pit', 'Witch-Pit', 25, 18, 7, 'pit', [
        'gargoyle',
        'hellhound',
        'wraith',
        'ravenwitch',
        'troll',
        fight('vharra', 1, 'Vharra gathers the shadows to her.', {
            quest: 'rav_witch',
            mons: [
                [
                    'vharra',
                    1
                ],
                [
                    'ravenwitch',
                    2
                ]
            ]
        })
    ], [
        [
            'emerald'
        ],
        [
            'shield2'
        ],
        [
            'p_extraheal'
        ],
        [
            'dagger2'
        ]
    ]);
    link(p, 'rav_keep', 'rav_pit');
    for (let [k, n, g, v] of [
        [
            'moor',
            'The Causeway',
            'Kill Gnashrot at the burned village.',
            900
        ],
        [
            'keep',
            'Stone Rain',
            'Defeat Grull in Raven Keep.',
            1400
        ],
        [
            'witch',
            'Queen of Feathers',
            'End Vharra’s reign in the Witch-Pit.',
            2400
        ]
    ])quest(p, 'rav_' + k, n, g, v, v * 8);
    quest(p, 'rav_patrol', 'The Last Patrol', 'Recover twelve badges in the burned village.', 500, 4000, true, 'badges');
    moduleDef(p, 'ravenmoor', 'E3', 'The Witch-Queen of Ravenmoor', 5, 7, 4, 'Large', 'Three hours or more', 500, words('rav_fort rav_wild rav_moor rav_keep rav_pit'), null, words('rav_moor rav_keep rav_witch'), [
        'rav_patrol'
    ], services('Commander Ysolde', 'Garret', 'The Last Hearth', 'Watch Arsenal', 'Command Post'), 'Beyond the burned village, a giant guards the last road to the Witch-Queen.', 'Leave through the south gate. Follow the road to the burned village before Raven Keep.', 'A white raven crosses the rising sun. The moors are free. Here ends the Emberwild Saga.', [
        'Troll flesh knits itself in battle.',
        'Enchanted steel shatters gargoyles.'
    ]);
})(saga);
