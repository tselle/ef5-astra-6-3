const terrain = {
    '.': [
        'Grassland',
        1,
        .05,
        'plains'
    ],
    '=': [
        'Road',
        .5,
        .035,
        'road'
    ],
    '+': [
        'Bridge',
        .5,
        .035,
        'road'
    ],
    T: [
        'Forest',
        2,
        .08,
        'forest'
    ],
    n: [
        'Hills',
        2,
        .07,
        'hills'
    ],
    '%': [
        'Fen',
        3,
        .09,
        'swamp'
    ],
    '^': [
        'Mountains',
        0
    ],
    '~': [
        'River',
        0
    ]
}, night = ()=>G.time % 1440 < 330 || G.time % 1440 >= 1200, site = ()=>X.map.sites?.[cell(G.x, G.y)], slowest = ()=>Math.min(...active().map((c)=>sheetStats(c).mv)), travelCost = (k, diag = false)=>Math.round(300 / slowest() * (terrain[k]?.[1] ?? 1) * (diag ? 1.4 : 1) * (G.march >= 600 ? 1.5 : 1));
const Over = (()=>{
    let base, cv, s = 44;

    function paint(m) {
        let r = seed(m.name.length * 65), w = m.grid[0].length, h = m.grid.length, a = canvas(w * s, h * s), c = a.getContext('2d');
        box(c, '#83834b', 0, 0, a.width, a.height);
        for(let y = 0; y < h; y++)for(let x = 0; x < w; x++){
            let k = m.grid[y][x], u = (x + .5) * s, v = (y + .5) * s;
            glow(c, u, v, s * 1.3, {
                '~': '#6e9978',
                T: '#284f36',
                '%': '#486157',
                n: '#a7864d',
                '^': '#555048'
            }[k] || '#b09849aa', '#64664200');
            for(let i = 0; i < 20; i++)oval(c, r() < .5 ? '#30351b22' : '#fff39c24', u + (r() - .5) * s, v + (r() - .5) * s, r() * 6, 1);
        }
        for (let water of [
            true,
            false
        ])m.grid.forEach((l, y)=>[
                ...l
            ].forEach((k, x)=>{
                let types = water ? '~+' : '=+HR';
                if (!types.includes(k) && !(!water && m.sites[k])) return;
                let u = (x + .5) * s, v = (y + .5) * s;
                for (let [dx, dy] of adj4){
                    let t = m.grid[y + dy]?.[x + dx];
                    if (!t || !types.includes(t) && !(!water && m.sites[t])) continue;
                    for (let [n, col] of water ? [
                        [
                            21,
                            '#374e43'
                        ],
                        [
                            16,
                            '#39687e'
                        ],
                        [
                            9,
                            '#55869a'
                        ],
                        [
                            2,
                            '#afbfaf'
                        ]
                    ] : [
                        [
                            9,
                            '#735334'
                        ],
                        [
                            6,
                            '#cead6d'
                        ]
                    ])line(c, col, n, u, v, u + dx * s * .53, v + dy * s * .53);
                }
            }));
        m.grid.forEach((l, y)=>[
                ...l
            ].forEach((k, x)=>{
                let u = (x + .5) * s, v = (y + .5) * s;
                if (k === 'T') for(let i = 0; i < 14; i++)pine(c, u + r() * 48 - 24, v + r() * 36 - 12, 14 + r() * 19, pick([
                    '#24432d',
                    '#2f5935',
                    '#46653b'
                ], r), r);
                if (k === '^' || k === 'n') {
                    let z = k === '^' ? 48 : 19;
                    oval(c, '#28251966', u, v + 12, 29, 8);
                    poly(c, '#4a493d', u - 29, v + 11, u + 3, v - z, u + 30, v + 14);
                    poly(c, k === '^' ? '#aca592' : '#c4aa69', u - 29, v + 11, u + 3, v - z, u - 2, v - 7, u + 7, v, u - 7, v - 1);
                    if (z > 20) poly(c, '#ecdcbb', u - 8, v - 29, u + 3, v - z, u + 12, v - 26, u + 3, v - 34, u, v - 30);
                }
                if (k === '%') for(let i = 0; i < 8; i++)oval(c, '#6c8f84', u + r() * 42 - 21, v + r() * 43 - 22, 9, 2);
                if (k === '+') for(let i = -4; i <= 4; i++)box(c, '#714627', u - 8, v + i * 4, 16, 3);
                if (m.sites[k]) {
                    let b = m.sites[k];
                    oval(c, '#2c251d80', u, v + 8, 20, 8);
                    if (b.holy) poly(c, '#d6c598', u - 5, v + 7, u - 2, v - 22, u + 5, v - 18, u + 7, v + 7);
                    else for(let j = 0; j < (b.home || b.hamlet ? 3 : 1); j++){
                        let a = u + j * 10 - 5, y = v - j * 4 - 10 - (b.enter ? 10 : 0);
                        box(c, '#dac197', a - 9, y, 18, v - y + 6);
                        poly(c, '#71382a', a - 12, y, a, y - 15, a + 12, y);
                        box(c, '#412923', a - 3, v - 5, 6, 11);
                    }
                }
            }));
        grain(c, a.width, a.height, 21, r);
        base = a;
    }

    function radius() {
        let k = cell(G.x, G.y);
        return (night() ? 2.2 : 4.2) + (k === 'n' ? 2 : 'T%'.includes(k) ? -1.2 : 0);
    }

    function reveal() {
        let r = radius();
        eachCell((x, y, k)=>{
            if ('=+'.includes(k) || Math.hypot(x - G.x, y - G.y) <= r) mark(x, y);
        });
    }

    function render(cam = X.camera) {
        let a = cv.parentElement.getBoundingClientRect();
        cv.width = a.width * 1.5;
        cv.height = a.height * 1.5;
        cv.style.width = cv.style.height = '100%';
        let c = cv.getContext('2d'), w = cv.width, h = cv.height;
        c.translate(w / 2, h / 2);
        c.scale(2.25, 2.25);
        c.translate(-cam.x * s, -cam.y * s);
        c.drawImage(base, 0, 0);
        let r = radius();
        eachCell((x, y, k)=>{
            if (!seen(x, y)) box(c, '#151c20', x * s, y * s, s + .4, s + .4);
            else if (Math.hypot(x - G.x, y - G.y) > r) box(c, '#0c17306b', x * s, y * s, s + .2, s + .2);
        });
        if (night()) box(c, '#15204c80', 0, 0, base.width, base.height);
        else for(let i = 0; i < 10; i++)glow(c, (i * 250 + G.time * .8) % base.width, i * 194 % base.height, 170, '#1e233333', '#10142d00');
        c.textAlign = 'center';
        c.font = 'bold 12px Georgia';
        for (let [k, b] of entries(X.map.sites)){
            let [x, y] = xy(X.map, k);
            if (seen(x, y)) {
                c.strokeStyle = '#13151e';
                c.lineWidth = 3;
                c.strokeText(b.name, (x + .5) * s, y * s - 5);
                c.fillStyle = '#fff1b2';
                c.fillText(b.name, (x + .5) * s, y * s - 5);
            }
        }
        let x = cam.x * s, y = cam.y * s;
        oval(c, '#15151b', x, y, 13, 6);
        line(c, '#ffe8a6', 2, x, y, x, y - 35);
        poly(c, '#b32715', x, y - 35, x + 24, y - 30, x, y - 22);
        drawFig(c, figForChar(active()[0] || party()[0]), x, y, 27);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.font = '24px Georgia';
        c.fillStyle = '#fff6ba';
        c.fillText('N', w - 39, 34);
        poly(c, '#e5cc8e', w - 39, 42, w - 30, 80, w - 39, 71, w - 48, 80);
    }
    return {
        init () {
            cv = $('overCanvas');
            cv.onclick = (e)=>{
                let a = cv.getBoundingClientRect(), x = e.clientX - a.left - a.width / 2, y = e.clientY - a.top - a.height / 2, t = Math.atan2(y, x);
                if (!topPanel()) moveRequest([
                    Math.round(Math.cos(t)),
                    Math.round(Math.sin(t))
                ]);
            };
        },
        paint,
        render,
        reveal,
        get base () {
            return base;
        }
    };
})();

function risk(minutes) {
    let m = X.map, k = cell(G.x, G.y);
    return 1 - (1 - (terrain[k]?.[2] || .05) * (m.encRate ?? 1) * (night() ? 1.5 : 1)) ** (minutes / 60);
}

function wildRoll(hostile = false) {
    let k = cell(G.x, G.y), m = X.map, a = (m.enc?.[k] || m.enc?.['.'] || []).filter((o)=>!(o.day && night() || o.night && !night() || hostile && !o.mons?.length));
    return a.length ? weighted(a) : null;
}

async function wildernessEncounter(e) {
    if (!e.mons?.length) {
        if (e.friendly === 'merchant') shop('Traveling Merchant', SHOPS.store);
        else await rumor(false);
        return;
    }
    let group = resolveGroup(e.mons), ranger = active().some((c)=>c.cls === 'R'), ground1 = terrain[cell(G.x, G.y)] || terrain['.'], us = die(10) <= 3, them = die(10) <= (ranger && ground1[3] !== 'road' ? 5 : 3), speed = Math.min(...group.map((v)=>MONSTERS[v.id].mv)), evade = clamp(50 + 6 * (slowest() - speed) + ([
        'forest',
        'hills'
    ].includes(ground1[3]) ? 10 : 0) + (ranger ? 10 : 0), 5, 95), choices = [
        [
            'fight',
            them && !us ? 'Ambush' : 'Fight'
        ]
    ];
    if (!us || them) {
        choices.push([
            'evade',
            them && !us ? 'Slip away' : `Evade ${evade}%`
        ]);
        if (e.pass || e.toll) choices.push([
            'parley',
            'Parley'
        ]);
    }
    let a = await challenge(group, `${ground1[0]} · ${die(6) * 30} feet. ${us && !them ? 'You are surprised!' : them && !us ? 'They have not seen you.' : 'They bar the way.'}`, choices, true);
    if (a === 'evade' && (them && !us || die(100) <= evade)) {
        tick(30);
        if (!active().length) return defeat();
        redraw();
        log('You slipped away.');
        return;
    }
    if (a === 'parley') {
        let n = roll('2d10') + Math.floor((Math.max(...active().map((c)=>c.cha)) - 10) / 2), t = 10 * mod().lvl;
        if (e.toll && n >= 9 && G.gold >= t && await confirmAct('Road toll', `Pay ${t} gp for passage?`, 'Pay')) {
            G.gold -= t;
            return;
        }
        if (!e.toll && n >= 13) {
            log('You are granted passage.');
            return;
        }
        log('Parley failed.', 'bad');
    }
    await fightGroup({
        group,
        arena: ground1[3],
        night: night(),
        surprise: us && !them ? 'party' : them && !us ? 'enemy' : null
    });
}

async function wildMove([dx, dy]) {
    let k = cell(G.x + dx, G.y + dy), time = travelCost(k, dx && dy);
    if (!time) {
        log('Impassable.');
        return;
    }
    let old = G.march;
    G.march += time;
    await stepTo(G.x + dx, G.y + dy, time);
    if (old < 600 && G.march >= 600) log('Ten hours on the march. The company is weary.', 'bad');
    if (!active().length) return defeat();
    if (ground()?.length) await pickup();
    if (site()) await visit();
    else if (Math.random() < risk(time)) {
        let a = wildRoll();
        if (a) await wildernessEncounter(a);
    }
}

async function visit() {
    let o = site();
    if (!o) return;
    let key = 'site:' + G.map + ':' + cell(G.x, G.y), done = G.flags[key];
    if (o.reveal) revealSite(o.reveal);
    if (o.needQuest && !G.flags['q:' + o.needQuest] && G.quests[o.needQuest] !== 'done') return message(o.name, o.needText || 'The way is barred.');
    if (o.enter || o.home) {
        if (await confirmAct(o.name, o.text, 'Enter', 'gate')) enter(...o.enter || [
            mod().hub
        ]);
        return;
    }
    if (o.holy && !done) {
        for (let c of living())award(c, o.xp || 0);
        G.flags[key] = true;
        note(o.name + ' · sanctuary found.');
    }
    if (o.heal && (!done || G.time - done >= 10080)) {
        living().forEach((c)=>{
            c.hp = c.maxhp;
            c.poison = null;
        });
        G.flags[key] = G.time;
        log('The healer tends your wounds.', 'good');
    }
    if (o.fight && !done) {
        let a = await ask(o.name, o.text || o.fight.text, [
            [
                null,
                'Withdraw'
            ],
            [
                'scout',
                'Scout'
            ],
            [
                'fight',
                'Approach'
            ]
        ]);
        if (a === 'scout') {
            if (!await confirmAct(o.name, o.fight.scout || o.fight.text, 'Attack')) return;
        } else if (!a) return;
        let group = resolveGroup(o.fight.mons);
        await challenge(group, o.fight.text, [
            [
                'fight',
                'Fight'
            ]
        ], true);
        await fightGroup({
            ...o.fight,
            group,
            flag: key
        });
        return;
    }
    if (o.cache && !G.flags[key + ':cache']) {
        if (await confirmAct(o.name, o.cache.text, 'Collect')) {
            G.flags[key + ':cache'] = true;
            await loot(o.cache);
        }
        return;
    }
    let opts = [
        [
            null,
            'Leave'
        ]
    ];
    if (o.hamlet || o.bed) opts.push([
        'bed',
        'Beds'
    ]);
    if (o.hamlet || o.shop) opts.push([
        'trade',
        'Trade'
    ], [
        'gossip',
        'Gossip'
    ], [
        'save',
        'Save'
    ]);
    if (o.holy) opts.push([
        'camp',
        'Camp'
    ]);
    let a = await ask(o.name, done && o.after || o.text || o.done || o.name, opts);
    if (a === 'bed' || a === 'camp') restDialog(a === 'bed');
    if (a === 'trade') shop(o.name, SHOPS.store);
    if (a === 'gossip') rumor(false);
    if (a === 'save') slotUI(true);
}
