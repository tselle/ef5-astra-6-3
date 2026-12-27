const palette = [
    '#957055',
    '#a38d62',
    '#848c73',
    '#716780',
    '#876754',
    '#ac7351',
    '#647067',
    '#8c5241'
], bow = {
    name: 'Bow',
    dmg: '1d6',
    range: [
        5,
        10,
        15
    ],
    rof: 2
}, rock = {
    name: 'Boulder',
    dmg: '2d8',
    range: [
        3,
        6,
        10
    ],
    rof: 1
}, venom = {
    k: 'hurt',
    dmg: '2d4',
    mod: 0
};

function beast(id, name, h, shape = 'humanoid', tag = 'human', traits = {}, more = {}) {
    let n = Math.max(1, Math.floor(h)), r = seed(id.split('').reduce((a, b)=>a * 31 + b.charCodeAt(0) | 0, 11)), t = shape === 'humanoid' ? tag === 'giant' || tag === 'troll' ? 8 + h / 2 : [
        'goblin',
        'kobold'
    ].includes(tag) ? 3.6 : 5.9 : clamp(1 + h * .67, 1, 16), gold = shape === 'humanoid' ? n + 'd6' : 0;
    if (tag === 'undead') traits = {
        undead: Math.min(13, n),
        immune: [
            'sleep',
            'charm',
            'hold',
            'poison',
            'death',
            'cold'
        ],
        ...traits
    };
    let fig = {
        shape,
        like: id,
        tall: t,
        colors: {
            main: pick(palette, r),
            second: pick(palette, r)
        },
        gear: shape === 'humanoid' ? [
            pick([
                'mace',
                'sword',
                'axe',
                'spear'
            ], r),
            ...n >= 3 ? [
                'shield'
            ] : []
        ] : [],
        hover: traits.fly ? 2 : 0
    };
    let o = MONSTERS[id] = {
        name,
        hd: h,
        hp: h < 1 ? '1d4' : n + 'd8' + (h > n ? '+' + Math.round(10 * (h - n)) : ''),
        ac: Math.max(-10, 9 - Math.floor(h * .79) - die(2, r)),
        thac0: Math.max(1, 20 - n),
        mv: traits.slow ? 6 : traits.fly ? 18 : shape === 'quadruped' ? 15 : 12,
        size: t > 13 ? 'H' : t > 7 ? 'L' : t < 4 ? 'S' : 'M',
        ml: traits.undead ? 20 : clamp(7 + n, 6, 18),
        xp: Math.ceil(12 * h ** 1.86 + keys(traits).length * 8 * h),
        gold,
        atk: [
            h < 1 ? '1d3' : n < 4 ? '1d6' : n < 7 ? '1d8' : n < 12 ? '2d6' : '3d6'
        ],
        tags: [
            tag,
            'evil',
            ...shape === 'humanoid' ? [
                'humanoid'
            ] : []
        ],
        traits,
        fig,
        lore: name + ' tracks are a bad omen on the old roads. ' + (traits.need ? 'Ordinary steel cannot bite its hide.' : traits.undead ? 'The sun has no warmth for these restless dead.' : traits.poison ? 'Its venom works slowly.' : traits.fly ? 'Look for the shadow first.' : 'Hunters know it by the silence it leaves behind.'),
        ...more
    };
    return o;
}
const leader = (hp, extra = {})=>({
        hp,
        leader: true,
        ml: 18,
        gold: '4d8',
        ...extra
    }), wizard = (lvl, ...list)=>({
        lvl,
        type: 'M',
        list: Object.fromEntries(list.map((k)=>[
                k,
                1
            ]))
    });
beast('rat', 'Giant Rat', .5, 'quadruped', 'vermin', {}, {
    ml: 6
});
beast('centipede', 'Giant Centipede', .5, 'centipede', 'vermin', {
    poison: {
        ...venom,
        dmg: '1d3',
        mod: 3
    }
});
beast('beetle', 'Fire Beetle', 1, 'insect', 'vermin', {
    immune: [
        'fire'
    ]
});
beast('kobold', 'Kobold', .5, 'humanoid', 'kobold');
beast('skarrik', 'Skarrik', 2, 'humanoid', 'kobold', {}, leader(14, {
    ac: 6,
    xp: 125,
    lore: 'The kettle king wears a brewer’s pot for a crown and keeps a court of pan bearers.'
})).fig.gear = [
    'kettle',
    'sword',
    'shield'
];
for (let id of [
    'kobold',
    'skarrik'
]){
    let f = MONSTERS[id].fig;
    f.colors = {
        main: '#b47343',
        second: '#814230'
    };
    f.gear.push('shield');
}
beast('goblin', 'Goblin', 1, 'humanoid', 'goblin');
beast('redfang', 'Redfang', 3, 'humanoid', 'goblin', {}, leader(21));
beast('skeleton', 'Skeleton', 1, 'humanoid', 'undead', {
    half: 'blunt'
});
beast('zombie', 'Zombie', 2, 'humanoid', 'undead', {
    slow: true
});
beast('ghoul', 'Ghoul', 2, 'humanoid', 'undead', {
    paralyze: '1d3'
}, {
    atk: [
        '1d3',
        '1d3',
        '1d4'
    ]
});
beast('wight', 'Wight', 4, 'humanoid', 'undead', {
    need: 'silver',
    drain: 1
});
beast('wraith', 'Wraith', 5, 'humanoid', 'undead', {
    need: 'silver',
    fly: true,
    drain: 1
});
beast('ironking', 'The Iron King', 6, 'humanoid', 'undead', {
    need: 'silver',
    drain: 1
}, leader(46));
beast('spider', 'Giant Spider', 1, 'spider', 'vermin', {
    poison: venom,
    web: true
});
beast('wolf', 'Wolf', 2, 'quadruped', 'animal');
beast('worg', 'Worg', 4, 'quadruped', 'animal', {
    charge: true
});
beast('ogre', 'Ogre', 4.1, 'humanoid', 'giant', {}, {
    atk: [
        '1d10'
    ]
});
beast('cutpurse', 'Alley Cutpurse', 1);
beast('cultist', 'Ash Cultist', 1, 'humanoid', 'human', {}, {
    cast: wizard(1, 'spook')
});
beast('imp', 'Ash Imp', 2, 'insect', 'demon', {
    fly: true,
    magicResist: 20
});
beast('malvek', 'Malvek the Ashen', 4, 'humanoid', 'human', {}, leader(26, {
    cast: wizard(4, 'mirror', 'magicmissile', 'burninghands')
}));
beast('gnoll', 'Bloodmane Gnoll', 2, 'humanoid', 'gnoll');
beast('packlord', 'Bloodmane Packlord', 4, 'humanoid', 'gnoll', {}, leader(26));
beast('orc', 'Orc', 1, 'humanoid', 'orc');
beast('bugbear', 'Bugbear', 3, 'humanoid', 'goblin', {
    ambush: 1
});
beast('gorrak', 'Gorrak Skullsplitter', 5, 'humanoid', 'orc', {}, leader(36));
beast('troll', 'Troll', 6, 'humanoid', 'troll', {
    regen: 3,
    vulnerable: [
        'fire',
        'acid'
    ]
}, {
    atk: [
        '1d4',
        '1d4',
        '1d8'
    ]
});
beast('gnashrot', 'Gnashrot', 8, 'humanoid', 'troll', {
    regen: 4
}, leader(58));
beast('hillgiant', 'Hill Giant', 8, 'humanoid', 'giant', {}, {
    ranged: rock
});
beast('grull', 'Grull', 10, 'humanoid', 'giant', {}, leader(76, {
    ranged: rock,
    atk: [
        '2d8'
    ]
})).fig.gear = [
    'club'
];
const breath = (type, n)=>({
        type,
        dmg: n + 'd6',
        shape: type === 'lightning' ? 'line' : 'cone',
        len: 6,
        save: 3,
        uses: 2,
        name: cap(type) + ' breath'
    });
beast('hellhound', 'Hell Hound', 5, 'quadruped', 'devil', {
    breath: breath('fire', 3),
    immune: [
        'fire'
    ]
});
beast('gargoyle', 'Gargoyle', 4, 'humanoid', 'elemental', {
    fly: true,
    need: 1
});
beast('ravenwitch', 'Raven Witch', 4, 'humanoid', 'human', {}, {
    cast: wizard(5, 'slow', 'acidarrow', 'magicmissile')
});
beast('vharra', 'Vharra, Witch-Queen', 9, 'humanoid', 'human', {
    magicResist: 25
}, leader(64, {
    cast: wizard(9, 'stoneskin', 'lightning', 'holdmonster', 'fear', 'magicmissile')
}));
beast('bandit', 'Forest Bandit', 1, 'humanoid', 'human', {}, {
    ranged: bow
});
beast('boar', 'Wild Boar', 3, 'quadruped', 'animal', {
    charge: true
});
beast('bat', 'Cave Bat', .5, 'bird', 'animal', {
    fly: true
});
beast('snake', 'Adder', 1, 'serpent', 'animal', {
    poison: venom
});
beast('slime', 'Ocher Jelly', 3, 'blob', 'ooze', {
    half: 'all',
    slow: true
});
beast('archer', 'Orc Archer', 2, 'humanoid', 'orc', {}, {
    ranged: bow
});
const catalog = {};
const families = {
    vermin: 'Locust|Scorpion|Red Mite|Carrion Worm|Cave Fisher|Stag Beetle|Hornet|Black Widow|Fire Ant|Sand Flea|Tunnel Wasp|Burrower',
    fungus: 'Sporeling|Violet Fungus|Shrieker|Mold Walker|Puffball|Corpse Bloom|Root Creeper|Thorn Husk|Ash Cap|Veil Mushroom|Rot Treant|Spore Mother',
    beasts: 'Jackal|Lynx|Black Bear|Cave Lion|Wolverine|Grizzly|Forest Drake|Dire Cat|Roc|Mammoth|Thunder Lizard|Land Shark',
    bandits: 'Footpad|Poacher|Outlaw|Deserter|Pirate|Smuggler|Marauder|Crossbowman|Highwayman|Duelist|Mercenary|Assassin',
    goblinoid: 'Slinger|Hobgoblin|Warg Rider|Bugbear Scout|Orc Reaver|Orog|Cave Chief|Wolf Guard|Orc Berserker|Goblin Knight|Hobgoblin Magus|Ogre Mage',
    swamp: 'Mud Mephit|Bog Lizard|Giant Frog|Willow Wisp|Giant Leech|Marsh Hag|Crocodile|Shambling Mound|Bog Hydra|Basilisk|Black Pudding|Fen Wyrm',
    lycanthrope: 'Ratling|Werejackal|Wererat|Werewolf|Wereboar|Werebear|Weretiger|Skinwalker|Moon Beast|Blood Wolf|Fanglord|Silver Bane',
    undead: 'Bone Archer|Grave Hound|Drowned One|Ghast|Grave Knight|Mummy|Spectre|Vampire|Banshee|Death Knight|Lich|Demilich',
    menagerie: 'Harpy|Cockatrice|Owlbear|Griffin|Minotaur|Manticore|Chimera|Choker|Catoblepas|Gorgon|Sphinx|Purple Worm',
    wizard: 'Apprentice|Hedge Mage|Summoner|Illusionist|Enchanter|Alchemist|Elementalist|Spellblade|Necromancer|Sorcerer|Archmage|Time Weaver',
    frozen: 'Snow Fox|Ice Bat|Winter Wolf|Ice Toad|Frost Salamander|Yeti|Ice Troll|Snow Hag|Polar Bear|Frost Giant|Remorhaz|Glacier Drake',
    giants: 'Ogrillon|Cyclops|Ettin|Stone Giant|Two-Headed Ogre|Fire Giant|Fomorian|Mountain Giant|Cloud Giant|Storm Giant|Titan|Colossus',
    demons: 'Dretch|Quasit|Shadow Demon|Barlgura|Vrock|Hezrou|Glabrezu|Nalfeshnee|Marilith|Balor|Abyssal Prince|Pit Tyrant',
    dragon: 'Copper Wyrmling|White Drake|Green Wyrm|Brass Dragon|Black Dragon|Blue Dragon|Bronze Dragon|Red Dragon|Silver Dragon|Gold Dragon|Shadow Dragon|Ancient Wyrm',
    elemental: 'Dust Sprite|Salamander|Water Weird|Gargantuan Earthkin|Flame Spirit|Djinni|Dao|Efreet|Storm Vortex|Fire Elemental|Stone Golem|Iron Golem',
    underdark: 'Dark Elf|Duergar|Hook Horror|Rust Monster|Darkmantle|Drider|Umber Hulk|Mind Eater|Cave Hydra|Eye Tyrant|Deep Dragon|Night Mother',
    devils: 'Lemure|Spined Devil|Bearded Devil|Barbed Devil|Erinyes|Bone Devil|Horned Devil|Ice Devil|Pit Fiend|Infernal Duke|Archdevil'
};
for (let [j, [tag, names]] of entries(families).entries()){
    catalog[tag] = names.split('|').slice(0, j < 12 ? 11 : 12).map((name, i)=>{
        let id = tag + '_' + i, h = i + 1 + (j > 10 ? i : 0), element = [
            'cold',
            'fire',
            'lightning',
            'acid'
        ][i % 4], shape = [
            'insect',
            'plant',
            'quadruped',
            'humanoid',
            'humanoid',
            'serpent',
            'quadruped',
            'humanoid',
            'quadruped',
            'humanoid',
            'quadruped',
            'humanoid',
            'humanoid',
            'dragon',
            'elemental',
            'humanoid',
            'humanoid'
        ][j], tr = {}, extra = {};
        if (i % 4 === 2) tr.charge = true;
        if (i % 5 === 1) tr.ambush = 1;
        if (i % 3 === 0 && h > 3) extra.atk = [
            '1d6',
            '1d6',
            h > 9 ? '2d8' : '1d8'
        ];
        if (j === 0 || j === 1 || j === 5) tr.poison = {
            ...venom,
            k: i % 2 ? 'para' : 'hurt',
            dmg: 1 + i % 3 + 'd4'
        };
        if (j === 1) tr.stench = true;
        if (j === 3 || j === 4) extra.ranged = bow;
        if (j === 6) tr.need = 'silver';
        if (j === 7 && i > 5) tr.drain = 1;
        if (j === 9 || name === 'Lich' || name === 'Mind Eater') extra.cast = wizard(h, ...words('magicmissile mirror web lightning fear conecold chain finger meteor').slice(0, 1 + Math.floor(h / 2)).slice(-4));
        if (j === 10) tr.immune = [
            'cold'
        ];
        if (j === 11) extra.ranged = rock;
        if ([
            12,
            16
        ].includes(j)) Object.assign(tr, {
            magicResist: h * 2,
            need: Math.min(3, Math.ceil(h / 9)),
            immune: [
                'fire',
                'poison'
            ]
        });
        if (j === 13) Object.assign(tr, {
            fly: true,
            breath: breath(element, Math.ceil(h * .68)),
            immune: [
                element
            ]
        });
        if (j === 14) tr.aura = '1d6';
        if (/Basilisk|Eye Tyrant/.test(name)) {
            tr.gaze = {
                k: 'petrify',
                save: 2,
                mod: 0
            };
            shape = 'orb';
        }
        if (name === 'Rust Monster') {
            tr.rust = true;
            shape = 'insect';
        }
        if (name.includes('Hydra')) shape = 'hydra';
        if (name.includes('Worm')) shape = 'worm';
        if (name.includes('Pudding')) shape = 'blob';
        beast(id, name, h, shape, tag === 'giants' ? 'giant' : tag, tr, extra);
        return id;
    });
}
