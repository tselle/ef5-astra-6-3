let currentScreen = '', artKey = '', artCache = {};

function screen(s) {
    currentScreen = s;
    clearDialogs();
    for (let k of [
        'title',
        'campaign',
        'assembly',
        'game'
    ])$(k).hidden = k !== s;
    $('embers').hidden = s !== 'title';
    $('world').focus();
}

function backdrop() {
    let a = $('sky'), w = innerWidth, h = innerHeight, scale = Math.min(2, 2050 / w, 1600 / h), k = w + ',' + h;
    if (k === artKey) return;
    artKey = k;
    a.width = w * scale;
    a.height = h * scale;
    landscape(a);
}

function title() {
    G = X = null;
    screen('title');
    backdrop();
    let saves1 = readSlots().filter((s)=>s.game).sort((a, b)=>(b.game.meta?.ts || 0) - (a.game.meta?.ts || 0)), g = saves1[0]?.game;
    let a = $('titleMenu');
    a.replaceChildren();
    for (let [label1, k, i, fn] of [
        [
            'New Game',
            'new-game',
            'new',
            ()=>chooseAdventure()
        ],
        [
            'Continue',
            'continue',
            'continue',
            ()=>loadSlot(g)
        ],
        [
            'Load Game',
            'load',
            'load',
            ()=>slotUI()
        ],
        [
            'Library',
            'library',
            'library',
            ()=>importUI(null, null, true)
        ],
        [
            'How to Play',
            'help',
            'help',
            help
        ]
    ]){
        let l = div('', label1);
        if (k === 'continue' && g?.meta) l.append(smallText(g.meta.where + ' · ' + g.meta.when));
        a.append(btn(l, fn, {
            act: k,
            icon: i,
            disabled: !g && [
                'continue',
                'load'
            ].includes(k),
            cls: k === 'new-game' ? 'primary' : ''
        }));
    }
}

function chooseAdventure(tab = 'emberwild-saga') {
    G = X = null;
    screen('campaign');
    let root = $('campaign'), sel = PACKS[tab].order[0], slots = readSlots().filter((s)=>s.game), source = '', tabs = div('tabs'), cards = div('scroll cards'), actions = div('actions'), meta = div('row spread'), sourceMenu = select({
        '': 'New company',
        ...Object.fromEntries(slots.map((s)=>[
                'slot' + s.key,
                `Bring from ${s.key} · ${s.game.meta?.leader || 'Party'}`
            ])),
        ...incoming ? {
            incoming: 'Imported heroes'
        } : {}
    }, incoming ? 'incoming' : '', (v)=>{
        source = v;
        draw();
    });
    if (incoming) source = 'incoming';

    function draw() {
        let p = PACKS[tab];
        tabs.replaceChildren();
        for (let v of vals(PACKS)){
            let b = btn(v.title + (v.builtIn ? '' : ' · Imported'), ()=>{
                tab = v.id;
                sel = v.order[0];
                draw();
            }, {
                cls: v.id === tab ? 'selected' : ''
            });
            b.dataset.campaign = v.id;
            tabs.append(b);
        }
        meta.replaceChildren(smallText(p.builtIn ? `${p.order.length} adventures · Choose a starting point` : p.file.author || 'Imported'), row(btn('Export', ()=>exportUI(p.file)), !p.builtIn && btn('Remove', ()=>removePack(tab, ()=>chooseAdventure()))));
        cards.replaceChildren();
        for (let [i, id] of p.order.entries()){
            let m = MODULES[id], maps = m.maps.map((k)=>MAPS[k]), ev = maps.flatMap((m)=>vals(m.ev || {})), n = (t)=>ev.filter((e)=>e.t === t).length, sites = maps.reduce((s, m)=>s + keys(m.sites || {}).length, 0), done = slots.some((s)=>s.game.done?.includes(id)), a = btn('', ()=>{
                sel = id;
                for (let b of cards.children)b.classList.toggle('selected', b.dataset.module === id);
            }, {
                cls: 'card' + (sel === id ? ' selected' : '')
            });
            a.dataset.module = id;
            let cv = canvas(540, 230), v = i % 5;
            if (!artCache[v]) {
                let b = canvas(540, 230);
                chapterArt(b, v);
                artCache[v] = b;
            }
            cv.getContext('2d').drawImage(artCache[v], 0, 0);
            a.append(cv, div('', el('span', 'tag', `${m.code}  ·  Levels ${m.levels.join('–')} ${done ? ' · ✓ Complete' : ''}`), heading(m.name), strong(`${'◆'.repeat(m.diff)}${'◇'.repeat(4 - m.diff)}  ${words('Easy Standard Hard Deadly')[m.diff - 1]}`), el('br'), smallText(m.size + ' · ' + m.length), ptext(m.blurb), smallText(`${maps.length} areas · ${n('enc')} battles · ${sites} sites · ${n('chest')} chests · ${m.quests.length + m.side.length} commissions`)));
            cards.append(a);
        }
    }
    actions.append(btn('Back', title, {
        icon: 'back'
    }), sourceMenu, btn('Bring Heroes', ()=>importUI('heroes', ()=>chooseAdventure(tab))), btn('Assemble the Company', ()=>{
        let g = slots.find((s)=>'slot' + s.key === source)?.game;
        if (g && missing(g)) return loadSlot(g);
        newCompany(sel, g, source === 'incoming' ? incoming : null);
    }, {
        act: 'assemble',
        cls: 'primary',
        icon: 'party'
    }));
    root.replaceChildren(div('row spread', el('h2', '', 'Choose an Adventure'), btn('Import Campaign', ()=>importUI('campaign'), {
        icon: 'load'
    })), tabs, meta, cards, actions);
    draw();
}
const clock = (t)=>`Day ${Math.floor(t / 1440) + 1} · ${String(Math.floor(t % 1440 / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

function readSlots() {
    return [
        'auto',
        '1',
        '2',
        '3'
    ].map((key)=>{
        let s = loadText(saveKey + key), game = null;
        try {
            let g = JSON.parse(s);
            if (g?.party?.length && array(g.roster) && g.party.every((id)=>g.roster.some((c)=>c.id === id)) && str(g.map) && num(g.time)) {
                defaults(g);
                // A missing pack is recoverable. Retain that slot for the
                // explanation and hero-only import instead of hiding it.
                if (missing(g)) game=g;
                else {
                    let result=checkFile(JSON.stringify(journeyFile(g)));
                    if (result.ok) game=result.file.game;
                }
            }
        } catch  {}
        return {
            key,
            game,
            exists: !!s
        };
    });
}

function save(k = 'auto') {
    if (!G || !X || Combat.active || !active().length) return false;
    const oldMeta = G.meta;
    G.meta = {
        leader: party()[0].name,
        where: X.map.name,
        when: clock(G.time),
        saved: new Date().toLocaleString(),
        ts: Date.now(),
        mod: mod().code + ' · ' + mod().name,
        lvl: avg()
    };
    try {
        persist({
            [saveKey + k]: JSON.stringify(G)
        });
        return true;
    } catch (e) {
        if (oldMeta) G.meta = oldMeta;
        else delete G.meta;
        log(e.message, 'bad');
        if (k !== 'auto') message('Could not save', e.message);
        return false;
    }
}

function missing(g) {
    for (let [id, v] of entries(g.packs || {}))if (PACKS[id]?.print !== v) return id;
    let m = MAPS[g.map], k = g.mods?.[g.map]?.[[
        g.x,
        g.y
    ]] || m?.grid?.[g.y]?.[g.x];
    if (!MODULES[g.module]?.maps.includes(g.map) || !k || !(m.overland ? !'^~'.includes(k) : stand(k))) return g.module;
}

async function loadSlot(g) {
    if (!g) return;
    let id = missing(g);
    if (id) {
        if (await confirmAct('Campaign unavailable', id + ' is missing or different. The save is unchanged. Bring only its heroes into another adventure?', 'Bring heroes')) {
            incoming = heroFile(g.roster.filter((c)=>g.party.includes(c.id)), g);
            chooseAdventure();
        }
        return;
    }
    resumeGame(clone(g));
}

function resumeGame(g) {
    G = defaults(g);
    screen('game');
    $('party').hidden = loadText('emberfall.party') !== '1';
    $('log').replaceChildren();
    enter(G.map, G.x, G.y, G.dir, true);
    log('Journey resumed.', 'good');
}

function view(id) {
    for (let k of [
        'view3d',
        'overCanvas',
        'combatCanvas'
    ])$(k).hidden = k !== id;
}
const cell = (x, y)=>X?.grid[y]?.[x] || '#', ground = ()=>G.ground[G.map]?.[here()], trapKey = (x, y)=>'trap:' + G.map + ':' + x + ',' + y;

function syncCamera() {
    X.camera = {
        x: G.x + .5,
        y: G.y + .5,
        a: (G.dir - 1) * Math.PI / 2
    };
}

function enter(id, x, y, dir, loading = false) {
    cancelInput();
    let m = MAPS[id];
    G.map = id;
    G.x = x ?? m.start.x;
    G.y = y ?? m.start.y;
    G.dir = dir ?? m.start?.dir ?? 0;
    X = {
        map: m,
        grid: m.grid.map((s)=>[
                ...s
            ]),
        sprites: [],
        bands: [],
        busy: false
    };
    for (let [key, k] of entries(G.mods[id] || {})){
        let [a, b] = key.split(',');
        X.grid[b][a] = k;
    }
    syncCamera();
    if (m.overland) Over.paint(m);
    else {
        X.prepared = View3D.prepare(m, X.grid);
        watchPrepare();
    }
    view(m.overland ? 'overCanvas' : 'view3d');
    pads();
    rebuild();
    if (!loading) {
        note('Arrived · ' + m.name);
        log(m.name, 'gold');
        save();
    }
}

function rebuild() {
    if (!X) return;
    reveal();
    if (!X.map.overland) {
        glimpse();
        sprites();
    }
    redraw();
}

function redraw() {
    if (!X || Combat.active) return;
    if (X.reveal) View3D.render(X.camera, false, X.reveal);
    else if (X.map.overland) Over.render();
    else View3D.render();
    paintMap($('minimap'));
    hud();
}

function hud() {
    if (!X) return;
    let h = $('hud'), wild = X.map.overland, [dx, dy] = adj4[G.dir], pip = row(...party().map((c)=>el('i', 'pip')));
    [
        ...pip.children
    ].forEach((p, i)=>{
        let c = party()[i];
        p.style.background = !able(c) ? '#e45341' : c.hp / c.maxhp < .45 ? '#eab242' : '#82ce92';
    });
    let ahead = wild ? `${cellName(G.x, G.y)} · ${Math.floor(G.march / 60)}h march${G.march >= 600 ? ' · Weary' : ''}` : `${words('North East South West')[G.dir]} · ${cellName(G.x + dx, G.y + dy)}`;
    if (ground()?.length) ahead += ' · Gear underfoot';
    if (Combat.active) ahead = $('cmdhint').textContent;
    let v = div('detail dim', ahead);
    v.id = 'ahead';
    h.replaceChildren(btn(pip, toggleParty, {
        icon: 'party',
        title: 'Party (P)'
    }), div('flex', strong(X.map.name), v), div('gold', clock(G.time), div('', G.gold + ' gp')));
    if (!Combat.active) h.append(btn('', cyclePad, {
        icon: 'pad',
        title: 'Touch controls · ' + padMode
    }), btn('', ()=>exploreKey('escape'), {
        icon: 'menu',
        title: 'Menu'
    }));
    drawer();
    if (Combat.active) return;
    let a = $('cmdbar');
    a.replaceChildren();
    for (let [k, t, ico] of [
        ...wild ? site() ? [
            [
                'v',
                'Visit',
                'visit'
            ]
        ] : [] : [
            [
                'f',
                'Search',
                'search'
            ]
        ],
        ...ground()?.length ? [
            [
                'g',
                'Pick up',
                'load'
            ]
        ] : [],
        [
            'r',
            'Camp',
            'camp'
        ],
        [
            'p',
            'Party',
            'party'
        ],
        [
            'm',
            'Map',
            'map'
        ],
        [
            'j',
            'Journal',
            'journal'
        ],
        [
            'b',
            'Bestiary',
            'bestiary'
        ],
        [
            'escape',
            'Menu',
            'menu'
        ]
    ])a.append(btn(t, ()=>exploreKey(k), {
        icon: ico,
        key: k === 'escape' ? 'Esc' : k.toUpperCase()
    }));
    $('cmdhint').textContent = wild ? 'WASD · Q E Z C diagonals · Tap to travel · 1 mile per step' : 'W / S walk   ·   A / D turn   ·   Q / E sidestep   ·   1–6 inspect hero   ·   Walk into doors to enter';
}

function tick(min) {
    G.time += min;
    for (let c of living()){
        if (c.fx.strength <= G.time) delete c.fx.strength;
        if (c.poison?.due <= G.time) {
            let o = c.poison;
            c.poison = null;
            hurt(c, o.k === 'die' ? 999 : o.k === 'para' ? Math.max(0, c.hp) : roll(o.dmg));
            log(c.name + ' suffers venom: ' + hpText(c), 'bad');
        }
    }
}

function animate(to, ms) {
    let runtime = X, from = {
        ...X.camera
    }, start = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
    return new Promise((resolve)=>{
        let done = false, timer = setTimeout(end, ms + 100);
        function end() {
            if (done) return;
            done = true;
            clearTimeout(timer);
            if (runtime === X) syncCamera();
            resolve();
        }
        function frame(now) {
            if (done || runtime !== X) return;
            let p = clamp((now - start) / ms, 0, 1);
            if (p === 1) return end();
            for(let k in to)X.camera[k] = from[k] + (to[k] - from[k]) * p * p * (3 - 2 * p);
            if (X.map.overland) Over.render();
            else View3D.render(X.camera, true);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    });
}

async function stepTo(x, y, cost = 1) {
    X.previous = {
        x: G.x,
        y: G.y,
        dir: G.dir
    };
    G.x = x;
    G.y = y;
    tick(cost);
    await animate({
        x: x + .5,
        y: y + .5
    }, 170);
    rebuild();
}

async function moveLocal(k) {
    if ('ad'.includes(k)) {
        let d = k === 'a' ? -1 : 1;
        G.dir = (G.dir + d + 4) % 4;
        await animate({
            a: X.camera.a + d * Math.PI / 2
        }, 140);
        rebuild();
        return;
    }
    let [dx, dy] = adj4[(G.dir + ({
        w: 0,
        s: 2,
        q: 3,
        e: 1
    })[k]) % 4], x = G.x + dx, y = G.y + dy, b = blocker(x, y), t = cell(x, y), m = X.map;
    if (b) return notice(b, true);
    if (!stand(t)) {
        if (k !== 'w') return;
        if (m.locs?.[t]) return service(m.locs[t]);
        if (t === 'G') {
            let [id, ...a] = m.exit;
            if (await confirmAct('Leave ' + m.name + '?', `Set out for ${MAPS[id].name}?`, 'Leave', 'gate')) enter(id, ...a);
            return;
        }
        if (t === 'L') return unlock(x, y);
        log('The way is blocked.', 'dim');
        return;
    }
    await stepTo(x, y);
    if (!active().length) return defeat();
    discover(true);
    if (m.stairs?.[t]) return enter(...m.stairs[t]);
    let trap = m.traps?.[[
        x,
        y
    ]];
    if (trap && !G.flags[trapKey(x, y)]) {
        let c = thief(1);
        if (c && die(100) <= skills(c)[1]) spotTrap(x, y, c);
        else {
            G.flags[trapKey(x, y)] = 'off';
            if (!await spring(trap)) return;
        }
    }
    if (ground()?.length) await pickup();
    if (await watch()) return;
    if (m.ev?.[t] && !G.flags[G.map + ':' + t]) return localEvent(t, m.ev[t]);
    listen();
    if (m.wander && Math.random() < m.wander.p) await wander();
}

async function moveRequest(k) {
    if (!X || topPanel() || Combat.active) return;
    if (X.busy) {
        if (X.stepping) X.pending = k;
        return;
    }
    let old = X;
    old.busy = old.stepping = true;
    try {
        await (X.map.overland ? wildMove(k) : moveLocal(k));
    } finally{
        if (X === old) {
            old.busy = old.stepping = false;
            let v = old.pending;
            old.pending = null;
            if (!topPanel() && !Combat.active) {
                hud();
                if (v) moveRequest(v);
            }
        }
    }
}

function replaceCell(x, y, k) {
    (G.mods[G.map] ??= {})[[
        x,
        y
    ]] = k;
    X.grid[y][x] = k;
    X.prepared = View3D.prepare(X.map, X.grid);
    rebuild();
}

function spotTrap(x, y, c) {
    let off = c && die(100) <= skills(c)[1];
    G.flags[trapKey(x, y)] = off ? 'off' : 'found';
    log(`${X.map.traps[[
        x,
        y
    ]]} trap ${off ? 'disarmed' : 'marked'}.`, 'good');
}

function discover(passive = false) {
    let found = false;
    for (let [dx, dy] of adj4){
        let x = G.x + dx, y = G.y + dy;
        if (cell(x, y) === 'S' && active().some((c)=>{
            let elf = c.race.includes('elf');
            return passive ? elf && die(6) === 1 : die(6) <= (elf ? 2 : 1);
        })) {
            replaceCell(x, y, 'D');
            log('A secret door!', 'good');
            found = true;
        }
        if (!passive && X.map.traps?.[[
            x,
            y
        ]] && !G.flags[trapKey(x, y)]) {
            let c = thief(1);
            if (c && die(100) <= skills(c)[1] || active().some((c)=>die(6) <= (c.race === 'dwarf' ? 3 : 1))) {
                spotTrap(x, y, c);
                found = true;
            }
        }
    }
    if (!passive) {
        tick(10);
        if (!found) log('You find nothing new.', 'dim');
        rebuild();
        if (!active().length) defeat();
    }
}

async function unlock(x, y) {
    let m = X.map, c = thief(0), key = `pick:${G.map}:${x},${y}:${c?.id}:${c?.lvl}`, s = active().sort((a, b)=>sheetStats(b).str - sheetStats(a).str)[0], force = clamp(sheetStats(s).str - 8, 1, 18), a = [
        [
            null,
            'Leave'
        ]
    ];
    if (m.keyItem && has(m.keyItem)) a.push([
        'key',
        'Use ' + label(m.keyItem)
    ]);
    if (c) a.push([
        'pick',
        `${c.name} · Pick ${skills(c)[0]}% · 10 min`,
        !!G.flags[key]
    ]);
    a.push([
        'force',
        `${s.name} · Force ${force}/20 · 10 min`
    ]);
    let caster = active().find((c)=>c.mem.knock);
    if (caster) a.push([
        'knock',
        caster.name + ' · Knock'
    ]);
    let sources = [];
    for (let hero of active()) hero.inv.forEach((id,i)=>{
        let o=item(id);
        if (!usable(hero,o) || !actionSpells(hero,o).includes('knock') || o.use.random) return;
        sources.push({hero,i,id});
        a.push(['item-'+(sources.length-1),hero.name+' · '+label(id)+' · Knock']);
    });
    let choice = await ask('Locked door', m.lockText || 'Choose a way through.', a);
    if (!choice) return;
    let ok = true;
    if (choice === 'knock' || choice.startsWith('item-')) {
        if (choice === 'knock') {
            if (!caster?.mem.knock || !able(caster)) return;
            caster.mem.knock--;
        } else {
            let {hero,i,id}=sources[+choice.slice(5)];
            if (!able(hero) || hero.inv[i]!==id) return;
            spend(hero,i);
        }
        log('Knock · the tumblers turn.', 'spell');
    }
    if (choice === 'pick') {
        G.flags[key] = true;
        tick(10);
        ok = die(100) <= skills(c)[0];
    }
    if (choice === 'force') {
        tick(10);
        ok = die(20) <= force;
    }
    if (!active().length) return defeat();
    if (ok) {
        replaceCell(x, y, 'D');
        log('The bolt slides back.', 'good');
    } else {
        log('The lock holds.', 'bad');
        if (choice === 'force' && m.wander && die(4) === 1) await wander();
    }
}

async function spring(k) {
    let all = [
        'stones',
        'rune',
        'gas'
    ].includes(k), n = Math.max(1, Math.round((X.map.lvl || mod().lvl) / (all ? 3 : 2))), targets = all ? living() : [
        [
            'pit',
            'spear'
        ].includes(k) ? active()[0] : pick(active())
    ];
    let report = [];
    for (let c of targets){
        let v = roll(n + 'd6');
        if (all && die(20) >= saves(c)[k === 'gas' ? 0 : 3]) v = Math.floor(v / 2);
        hurt(c, v);
        report.push(c.name + ' −' + v + ' HP');
    }
    log(report.join(', '), 'bad');
    hud();
    await message(cap(k) + ' trap', report.join('\n'));
    if (!active().length) {
        await defeat();
        return false;
    }
    return true;
}

function collect(e, xp = 0) {
    let gold = e.gold || 0, items = e.items || [], c = active()[0], share = Math.floor((gold + xp) / living().length);
    G.gold += gold;
    living().forEach((t)=>award(t, share));
    if (items.length) c.inv.push(...items);
    return `${gold} gp · ${share} XP each` + (items.length ? '\n' + c.name + ' took ' + items.map(label).join(', ') : '');
}

async function loot(e) {
    deed(e.quest);
    let s = collect(e);
    log(s, 'good');
    rebuild();
    save();
    await message('Treasure recovered', s);
}

async function localEvent(k, e) {
    if (e.t === 'chest') {
        if (!await confirmAct('Treasure', e.text, 'Open')) return;
        let guard = X.bands.find((b)=>live(b) && (b.k === e.guard || distanceTo(b) < 3));
        if (guard && !await notice(guard, true, true)) return;
        if (e.trap) {
            let c = thief(1);
            if (c && die(100) <= skills(c)[1] && die(100) <= skills(c)[1]) log('Chest trap disarmed.', 'good');
            else if (!await spring(e.trap)) return;
        }
    } else await message(X.map.name, e.text);
    G.flags[G.map + ':' + k] = true;
    if (e.items?.length || e.gold) await loot(e);
    else {
        deed(e.quest);
        rebuild();
        save();
    }
}

async function pickup() {
    let a = ground();
    if (!a?.length) return;
    if (await confirmAct('On the ground', a.map(label).join(', '), 'Take everything')) {
        active()[0].inv.push(...a);
        delete G.ground[G.map][here()];
        log('Collected ' + a.map(label).join(', '), 'good');
        rebuild();
    }
}

async function defeat() {
    clearDialogs();
    let a = await ask('The company has fallen', mod().lose, [
        [
            'load',
            'Load Game',
            !readSlots().some((s)=>s.game)
        ],
        [
            'title',
            'Title'
        ]
    ], {
        cancel: false
    });
    title();
    if (a === 'load') slotUI();
}

function wounded() {
    return living().filter((c)=>c.hp < c.maxhp).sort((a, b)=>b.maxhp - b.hp - (a.maxhp - a.hp));
}

async function restDialog(inn = false) {
    if (X.map.safe && !inn) return message('Rest at the inn', 'Seek ' + mod().names.inn + ' for a bed.');
    let cost = inn ? G.party.length : 0, danger = !inn && (X.map.overland ? !site()?.holy : !!X.map.wander), why = `${clock(G.time)}\n${inn ? cost + ' gp per night · until tomorrow 07:00 · +3 HP' : '8 hours · no cost · +1 HP'} · ${danger ? 'Risk of interruption' : 'Safe'}\nRest once without spells, or repeat using ready healing spells before each rest. Rest restores prepared spells and daily powers.`;
    let a = await ask('Rest', why, [
        [
            null,
            'Cancel'
        ],
        [
            'rest-once',
            'Rest once',
            G.gold < cost || !active().length
        ],
        [
            'rest-until',
            'Rest until healed',
            !wounded().length || G.gold < cost || !active().length
        ]
    ], {
        name: 'rest'
    });
    if (!a) return;
    let repeat = a === 'rest-until', count = 0, limit = repeat ? inn ? 60 : 14 : 1, casts = 0, before = living().reduce((n, c)=>n + c.hp, 0), start = G.time, reason = 'Completed', enc = null;
    while(count < limit && active().length){
        if (G.gold < cost) {
            reason = 'Not enough gold';
            break;
        }
        if (repeat) {
            for (let c of active())for (let k of cures)while(c.mem[k] && wounded().length){
                if (!sheetCast(c, k, wounded()[0])) break;
                casts++;
            }
        }
        if (danger && Math.random() < (X.map.overland ? risk(480) : .35)) {
            enc = X.map.overland ? wildRoll(true) : true;
            if (enc) {
                reason = 'Interrupted';
                break;
            }
        }
        G.gold -= cost;
        tick(inn ? 1860 - G.time % 1440 : 480);
        G.march = 0;
        count++;
        for (let c of living())refresh(c, inn ? 3 : 1 + (wear(c).regen ? 10 : 0));
        if (!wounded().length) {
            reason = 'Fully healed';
            break;
        }
        if (count === limit && repeat) reason = 'Rest limit reached';
    }
    let text = `${reason} · ${count} rest${count===1?'':'s'} · ${G.time - start} minutes · ${count * cost} gp\n${casts} cast${casts===1?'':'s'} · ${living().reduce((n, c)=>n + c.hp, 0) - before} HP gained · ${clock(G.time)}`;
    log(text, 'good');
    rebuild();
    if (count) save();
    if (!active().length) return defeat();
    await message('Rest report', text);
    if (enc) {
        if (X.map.overland) await wildernessEncounter(enc);
        else await wander();
    }
}

function exploreKey(k) {
    if (!X || Combat.active || topPanel()) return;
    k = ({
        arrowup: 'w',
        arrowdown: 's',
        arrowleft: 'a',
        arrowright: 'd'
    })[k] || k;
    if (X.map.overland && 'wdsaqezc'.includes(k)) return moveRequest({
        w: [
            0,
            -1
        ],
        a: [
            -1,
            0
        ],
        s: [
            0,
            1
        ],
        d: [
            1,
            0
        ],
        q: [
            -1,
            -1
        ],
        e: [
            1,
            -1
        ],
        z: [
            -1,
            1
        ],
        c: [
            1,
            1
        ]
    }[k]);
    if (!X.map.overland && 'wasdqe'.includes(k)) return moveRequest(k);
    if (X.busy) return;
    if (/^[1-6]$/.test(k)) return sheet(+k - 1);
    if (X.map.overland && [
        'v',
        ' ',
        'enter'
    ].includes(k) && site()) return visit();
    if (k === 'f' && !X.map.overland) return discover();
    let fn = {
        r: restDialog,
        p: toggleParty,
        m: showMap,
        j: journalUI,
        b: bestiaryUI,
        escape: menu,
        g: pickup
    }[k];
    if (fn) fn();
}
const blockedKeys = new Set(), downKeys = new Set();

function keydown(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    let k = e.key.toLowerCase(), d = topPanel();
    if (e.repeat && blockedKeys.has(k)) {
        e.preventDefault();
        return;
    }
    if (!e.repeat) blockedKeys.delete(k);
    downKeys.add(k);
    if (d) {
        dialogKey(e, d, k);
        return;
    }
    if (currentScreen !== 'game' || e.target.matches('input,textarea,select')) return;
    if (e.target.closest('button') && [
        ' ',
        'enter'
    ].includes(k)) {
        if (e.repeat) e.preventDefault();
        return;
    }
    if (k === 'tab' && !Combat.aiming) return;
    if (![
        '+',
        '=',
        '-',
        '0',
        ' ',
        'enter',
        'tab',
        'escape',
        'arrowup',
        'arrowright',
        'arrowdown',
        'arrowleft'
    ].includes(k) && !/^[a-z1-6]$/.test(k)) return;
    e.preventDefault();
    if (e.repeat && (Combat.active || ![
        'w',
        'a',
        's',
        'd',
        'q',
        'e',
        'z',
        'c',
        'arrowup',
        'arrowdown',
        'arrowleft',
        'arrowright'
    ].includes(k))) return;
    if (Combat.active) Combat.input(k, e);
    else exploreKey(k);
}
document.addEventListener('DOMContentLoaded', ()=>{
    installAll();
    View3D.init();
    Over.init();
    $('survey').onclick = ()=>{
        if (!Combat.active && !X.busy) showMap();
    };
    for(let i = 0; i < 66; i++){
        let a = el('b');
        a.style.cssText = `left:${Math.random() * 98}%;top:${45 + Math.random() * 69}%;width:${1 + Math.random() * 2}px;height:${1 + Math.random() * 4}px;animation-delay:${-Math.random() * 13}s;animation-duration:${6 + Math.random() * 11}s`;
        $('embers').append(a);
    }
    document.addEventListener('keydown', keydown);
    document.addEventListener('keyup', (e)=>{
        let k = e.key.toLowerCase();
        downKeys.delete(k);
        blockedKeys.delete(k);
    });
    window.addEventListener('blur', cancelInput);
    document.addEventListener('visibilitychange', cancelInput);
    let resize;
    window.addEventListener('resize', ()=>{
        cancelInput();
        clearTimeout(resize);
        resize = setTimeout(()=>{
            if (Combat.active) Combat.resize();
            else if (X) redraw();
            else backdrop();
        }, 100);
    });
    title();
});
