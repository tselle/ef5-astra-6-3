const fs = require('fs'), vm = require('vm'), assert = require('assert');
global.window = global;
global.localStorage = {
    getItem: (k)=>localStorage[k] || null,
    setItem: (k, v)=>localStorage[k] = v,
    removeItem: (k)=>delete localStorage[k]
};
for (let f of 'rules data modules monsters wilds treasure adventures exchange'.split(' '))vm.runInThisContext(fs.readFileSync('js/' + f + '.js', 'utf8'), {
    filename: f
});
installAll();
let totals = [
    PACKS,
    MODULES,
    MAPS,
    QUESTS,
    MONSTERS,
    ITEMS,
    SPELLS
].map((o)=>keys(o).length);
console.log(totals);
assert.deepEqual(totals, [
    6,
    54,
    222,
    168,
    331,
    315,
    74
]);
for (let p of [
    ...vals(PACKS).map((p)=>p.file),
    ...[
        'hero',
        'campaign'
    ].map((k)=>JSON.parse(fs.readFileSync('tests/' + k + '.json')))
]){
    let v = checkFile(JSON.stringify(p));
    console.log(p.id, printOf(p), v.errors);
    if (!v.ok) process.exitCode = 1;
    if (p.kind === 'heroes') {
        G = {
            party: [],
            module: 'thornwick',
            roster: []
        };
        bringHeroes(G, p, 'skip', true);
        assert.deepEqual(Emberfall.exportHeroes().heroes, p.heroes);
        G = null;
    }
    if (p.id === 'toll-house') assert.equal(printOf(p), '507a5f27');
}

// Connectivity checks run against every square of every emitted adventure.
let layouts = new Set(), floors = 0;
for (let [id, m] of entries(MAPS)){
    let g = m.grid, layout = g.join('\n');
    assert(!layouts.has(layout), id);
    layouts.add(layout);
    if (!m.overland && !m.safe) {
        assert(layout.includes('S'), id);
        assert(keys(m.traps).length >= 2, id);
        if (id.startsWith('adv')) floors++;
    }
    let todo = [
        m.safe ? [
            m.start.x,
            m.start.y
        ] : xy(m, m.overland ? 'H' : '<')
    ], reached = new Set();
    for (let [x, y] of todo){
        let t = g[y]?.[x], k = x + ',' + y;
        if (!t || reached.has(k)) continue;
        reached.add(k);
        if (m.overland ? '^~'.includes(t) : !stand(t) && !'LS'.includes(t)) continue;
        for (let [dx, dy] of m.overland ? adj8 : adj4)todo.push([
            x + dx,
            y + dy
        ]);
    }
    for (let k of [
        ...keys(m.sites || {}),
        ...keys(m.locs || {}),
        ...keys(m.ev || {}),
        ...keys(m.stairs || {})
    ])assert(reached.has(xy(m, k).join()), id + ' ' + k);
}
assert.equal(floors, 105);
for (let i=1;i<=5;i++) {
    const band=PACKS['band-'+i].order.map(id=>MODULES[id]);
    assert.equal(band.length,10);
    assert.equal(band.filter(m=>m.maps.length===7).length,1);
    for (const m of band) {
        assert(MAPS[m.hub].safe && m.maps.some(id=>MAPS[id].overland));
        for (let id of m.maps) {
            let map=MAPS[id];
            for (let [to,x,y] of vals(map.stairs || {})) {
                assert(m.maps.includes(to), id+' -> '+to);
                assert(stand(MAPS[to].grid[y][x]), id+' stair landing');
                assert(vals(MAPS[to].stairs||{}).some(v=>v[0]===id), id+' stair return');
            }
        }
    }
}
assert.equal(MODULES.adv1_1.name,'Othys the Many-Legged');
assert.equal(MODULES.adv5_10.name,'The Crypt of Zuloon');
let hero1 = pregens()[0], v = sheetStats(hero1);
assert.deepEqual([
    hero1.hp,
    v.ac,
    v.thac0,
    v.melee,
    v.apr
], [
    12,
    4,
    20,
    2,
    1.5
]);
assert.deepEqual(saves(hero1), [
    14,
    16,
    15,
    17,
    17
]);
assert.equal(roll('3d6-1', ()=>0), 2);
assert.equal(roll('2d4+2', ()=>.9999), 10);
for(let n = 1; n <= 20; n++)assert.deepEqual(Treasure.roll(seed(53), n, 'hoard'), Treasure.roll(seed(53), n, 'hoard'));
let sample = JSON.parse(fs.readFileSync('tests/campaign.json')), h = JSON.parse(fs.readFileSync('tests/hero.json'));
let test = (v)=>Emberfall.inspect(JSON.stringify(v));
for (let text of [
    '',
    '{',
    '{}',
    '{"__proto__":{}}'
])assert(!Emberfall.inspect(text).ok);
for (let mutate of [
    (p)=>p.formatVersion = 2,
    (p)=>p.maps.toll_cellar.grid[4] = '##',
    (p)=>p.maps.toll_cellar.ev.f.mons[0][0] = 'missing',
    (p)=>p.maps.penny_cross.stairs['>'][1] = 0,
    (p)=>delete p.maps.toll_cellar.ev.f.quest,
    (p)=>p.maps.toll_cellar.ev.d.items[0] = 'nonsense'
]){
    let f = clone(sample);
    mutate(f);
    assert(!test(f).ok);
}
let h2 = clone(h);
Object.assign(h2.heroes[0], {
    cls: 'M',
    race: 'dwarf'
});
assert(!test(h2).ok);
h2 = clone(h);
h2.heroes[0].xp = -1;
h2.heroes[0].maxhp = 400;
assert.equal(test(h2).notes.length, 2);
let special = clone(h);
special.defs = {
    items: {
        focus: {
            t: 'd',
            name: 'Wand',
            price: 324,
            use: {
                k: 'cast',
                spells: [
                    'magicmissile'
                ],
                lvl: 3
            },
            charges: 10
        }
    },
    monsters: {}
};
special.heroes[0].inv.push('focus#5');
G = {
    party: [],
    module: 'thornwick',
    roster: []
};
bringHeroes(G, special, 'skip', true);
assert.deepEqual(Emberfall.exportHeroes().heroes, special.heroes);
assert.equal(item(party()[0].inv[1]).charges, 5);
spend(party()[0], 1);
assert.equal(Emberfall.exportHeroes().heroes[0].inv[1], 'focus#4');
G = null;
assert(applyFile(JSON.stringify(sample)).ok);
assert.equal(MODULES['toll-house/tollhouse'].hub, 'toll-house/penny_cross');
assert.equal(MAPS['toll-house/toll_cellar'].ev.f.quest, 'toll-house/toll_keeper');
assert.equal(printOf(Emberfall.exportCampaign('toll-house')), '507a5f27');
assert.deepEqual(applyFile(JSON.stringify(sample), {
    conflict: 'copy'
}).ids, [
    'toll-house-2'
]);
// Level drain, spell preparation, hardware and survival using pinned rolls.
const originalRandom=Math.random;
try {
    Math.random=()=>.99;
    for (let c of pregens()) {
        while (c.lvl<20) levelUp(c);
        assert(!ready(c));
        const before=c.maxhp;
        drain(c,1);
        assert.equal(c.lvl,19);
        assert.equal(before-c.maxhp, war(c)?3:c.cls==='M'?1:2);
        Math.random=()=>0;
        drain(c,18);
        assert.equal(c.lvl,1);
        assert(c.maxhp>=1 && c.maxhp<=hd[c.cls]+5);
        assert(c.hp<=c.maxhp);
        drain(c,1);
        assert(c.dead && c.hp===-10);
        Math.random=()=>.99;
    }
    const [f,p,,,,mage]=pregens();
    mage.eq.ring1='wizardry1';
    fill(mage);
    assert.equal(slots(mage)[0],2);
    unequip(mage,'ring1');
    assert.equal(prepared(mage,1),1);
    assert.equal(vals(mage.mem).reduce((a,b)=>a+b,0),1);
    assert(!slots(p).length);
    while (p.lvl<9) levelUp(p);
    assert(known(p).includes('curelight') && !known(p).includes('command'));
    p.layUsed=true;
    refresh(p);
    assert(!p.layUsed);
    f.hp=0;
    Math.random=()=>0;
    restore('curelight',f,1);
    assert.equal(f.hp,1);
    hurt(f,11);
    Math.random=()=>.9999;
    restore('raisedead',f,1);
    assert(f.dead && f.lost && !canApply('raisedead',f));
    restore('resurrection',f,1);
    assert(!f.dead && f.hp===f.maxhp);
} finally {
    Math.random=originalRandom;
}

// A save is a transaction: a damaged file or a full store cannot replace a slot.
G={module:'thornwick',map:'thornwick',x:9,y:13,dir:0,time:480,won:false,gold:40,march:0,
    defs:{items:{}},flags:{},mods:{},seen:{},ground:{thornwick:{'9,13':['wand_force#5']}},
    journal:[],done:[],quests:{},bestiary:{},rumors:{},roster:pregens(),party:[],
    packs:{'emberwild-saga':PACKS['emberwild-saga'].print}};
G.party=G.roster.map(c=>c.id);
G.roster[1].layUsed=true;
const journey=Emberfall.exportSave(), text=JSON.stringify(journey);
assert(applyFile(text,{slot:'1'}).ok);
assert.deepEqual(Emberfall.exportSave('1').game, journey.game);
let saved=localStorage.getItem(saveKey+'1');
for (let mutate of [
    f=>f.game.roster[0].mem.fireball=10,
    f=>f.game.roster[1].inv.push('wand_force#900'),
    f=>f.game.ground.thornwick['9,13'][0]='dagger#1',
    f=>f.game.seen.thornwick='not a map',
    f=>f.game.journal.push(null),
    f=>f.game.party.push('absent'),
    f=>f.needs[0].print='00000000',
    f=>f.game.mods.thornwick={'9,13':'#'}
]) {
    let f=clone(journey);
    mutate(f);
    assert(!applyFile(JSON.stringify(f),{slot:'1'}).ok);
    assert.equal(localStorage.getItem(saveKey+'1'),saved);
}
let put=localStorage.setItem;
try {
    localStorage.setItem=()=>{throw Error('quota')};
    let f=clone(sample);
    f.id='full-store';
    assert(!applyFile(JSON.stringify(f)).ok);
    assert(!own(PACKS,f.id));
    assert(!applyFile(text,{slot:'1'}).ok);
    assert.equal(localStorage.getItem(saveKey+'1'),saved);
} finally {
    localStorage.setItem=put;
}
console.log('Connectivity, rules, treasure, validation and round trips checked.');
