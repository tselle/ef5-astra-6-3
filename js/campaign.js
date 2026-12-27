function startKit(c, custom = false) {
    let l = mod().lvl;
    while(c.lvl < l)levelUp(c);
    let t = [
        3,
        5,
        9,
        13,
        17
    ].filter((v)=>v <= l).length;
    if (t) {
        let basic = {
            F: [
                c.spec,
                'longbow',
                'chain',
                'shield'
            ],
            P: [
                'broadsword',
                'longbow',
                'chain',
                'shield'
            ],
            R: [
                'longsword',
                'longbow',
                'studded'
            ],
            C: [
                'mace',
                'sling',
                'chain',
                'shield'
            ],
            M: [
                'staff',
                'dart'
            ],
            T: [
                'shortsword',
                'sling',
                'leather'
            ]
        }[c.cls];
        basic.forEach((b, i)=>{
            if (!usable(c, CORE[b])) b = i === 1 ? 'sling' : 'longsword';
            let n = Math.min(4, t - 1), k = t === 1 && ITEMS['silver_' + b] ? 'silver_' + b : n && ITEMS[b + n] ? b + n : b;
            if (i !== 3 || !item(c.eq.melee).two) c.eq[equipSlots[i]] = k;
        });
        c.inv.push('p_extraheal', 'p_antivenom');
        if (t >= 3) {
            c.eq.ring1 = 'protection' + (t - 2);
            c.inv.push('p_extraheal', 'p_extraheal');
            if (c.cls === 'M') c.inv.push('wand_fire');
        }
        if (custom) G.gold += [
            150,
            500,
            2000,
            6000,
            12000
        ][t - 1];
    }
    fill(c);
}

function rememberPack() {
    let p = PACKS[owner[G.module]];
    G.packs[p.id] = p.print;
}

function defaults(g) {
    g.module ??= 'hollow';
    g.done ??= g.won ? [
        g.module
    ] : [];
    for (let k of words('flags mods seen quests ground bestiary rumors packs'))g[k] ??= {};
    g.journal ??= [];
    g.won ??= g.done.includes(g.module);
    let home=PACKS[owner[g.module]];
    if (home) g.packs[home.id] ??= home.print;
    g.march ??= 0;
    g.defs ??= {
        items: {}
    };
    for (let c of g.roster){
        c.uid ??= uid();
        c.poison ??= null;
        c.layUsed ??= false;
        c.fx ??= {};
        c.mem ??= {};
        c.book ??= [];
        c.prep ??= {};
        c.inv ??= [];
        c.eq ??= {};
    }
    return g;
}

function newCompany(id, source, file) {
    let m = MODULES[id];
    G = defaults({
        version: 3,
        module: id,
        won: false,
        roster: [],
        party: [],
        gold: m.gold,
        map: m.hub,
        ...MAPS[m.hub].start,
        time: 480
    });
    if (source) {
        for (let k of words('roster party gold done time flags mods seen quests defs packs'))if (source[k] != null) G[k] = clone(source[k]);
        prepareTravel(false);
    } else {
        G.roster = pregens();
        G.roster.forEach((c)=>startKit(c));
        if (file) bringHeroes(G, file, 'skip', true);
    }
    rememberPack();
    screen('assembly');
    rosterUI($('assembly'));
}

function prepareTravel(days = true) {
    if (days) G.time = (Math.floor(G.time / 1440) + 14) * 1440 + 480;
    G.march = 0;
    G.won = G.done.includes(G.module);
    for (let c of G.roster)if (!c.dead) {
        while(c.lvl < mod().lvl)levelUp(c);
        c.poison = null;
        refresh(c, c.maxhp + 10);
    }
}

function begin() {
    if (!active().length) return;
    incoming = null;
    $('log').replaceChildren();
    screen('game');
    $('party').hidden = loadText('emberfall.party') !== '1';
    enter(mod().hub);
    note(mod().hint);
    log(mod().hint, 'gold');
    save();
    message(mod().name, mod().intro);
}

function travel(id) {
    G.module = id;
    prepareTravel();
    rememberPack();
    enter(mod().hub);
    note(mod().hint);
    log(mod().hint, 'gold');
    save();
    message(mod().name, mod().intro);
}
const avg = (g = G)=>Math.round(g.roster.filter((c)=>g.party.includes(c.id) && !c.dead).reduce((a, c)=>a + c.lvl, 0) / Math.max(1, g.roster.filter((c)=>g.party.includes(c.id) && !c.dead).length));

function travelUI() {
    if (!X.map.safe) return;
    let d = inspectPanel('campaign', 'Set out · Company level ' + avg(), true);
    for (let p of vals(PACKS)){
        let a = stack();
        for (let id of p.order){
            let m = MODULES[id];
            a.append(btn(`${id === G.module ? 'Here · ' : G.done.includes(id) ? '✓ ' : ''}${m.code} · ${m.name} · ${m.levels.join('–')}${m.lvl > avg() ? ' · Higher challenge' : ''}`, async ()=>{
                if (await confirmAct('Travel to ' + m.name + '?', `${G.won ? '' : 'Your current work is unfinished. You can return.\n'}The journey takes 14 days. Living heroes train to at least level ${m.lvl}.`, 'Set out')) {
                    d.close();
                    travel(id);
                }
            }, {
                disabled: G.module === id
            }));
        }
        d.body.append(heading(p.title), a);
    }
}

function qxp(q) {
    return Math.max(5, 5 * Math.round(q.xp * .25 / 5));
}

function accomplished(id) {
    let q = QUESTS[id];
    return q.needItem ? has(q.needItem) : G.flags['q:' + id];
}

function deed(id) {
    if (!id || G.flags['q:' + id]) return;
    G.flags['q:' + id] = true;
    note('Accomplished · ' + QUESTS[id].name);
    log(QUESTS[id].name + ' · deed recorded.', 'good');
}

function revealSite([id, k]) {
    let m = MAPS[id], [x, y] = xy(m, k);
    if (y < 0) return;
    let mask = G.seen[id] ??= Array(m.grid.length * m.grid[0].length).fill(0);
    mask[y * m.grid[0].length + x] = 1;
    log(m.sites[k].name + ' marked on ' + m.name + '.');
}

async function hall() {
    let m = mod(), won = false, lines = [];
    for (let k of [
        ...m.side,
        ...m.quests
    ])if (G.quests[k] === 'active' && accomplished(k)) {
        let q = QUESTS[k];
        if (q.needItem) {
            let c = party().find((c)=>c.inv.includes(q.needItem));
            c.inv.splice(c.inv.indexOf(q.needItem), 1);
        }
        G.quests[k] = 'done';
        G.gold += q.gold;
        living().forEach((c)=>award(c, qxp(q)));
        deed(k);
        let text = `${q.name} · +${q.gold} gp, ${qxp(q)} XP each`;
        lines.push(text + '\n' + q.done);
        note('Reported · ' + text);
        log(text, 'good');
        if (k === m.final && !G.done.includes(G.module)) {
            G.won = won = true;
            G.done.push(G.module);
            note('Completed · ' + m.name);
        }
    }
    for (let k of [
        m.quests.find((k)=>G.quests[k] !== 'done'),
        ...m.side
    ])if (k && !G.quests[k]) {
        G.quests[k] = 'active';
        let q = QUESTS[k];
        note('Commission · ' + q.goal);
        if (q.reveal) revealSite(q.reveal);
        lines.push(q.name + ' · ' + (q.side ? 'Side' : 'Main') + '\n' + q.offer + (accomplished(k) ? '\nReady to report. Visit the hall again.' : ''));
    }
    hud();
    save();
    await message(m.names.giver, lines.join('\n\n') || [
        ...m.quests,
        ...m.side
    ].filter((k)=>G.quests[k] === 'active').map((k)=>QUESTS[k].goal).join('\n') || 'All work here is done.');
    if (won) {
        let next = m.next && !G.done.includes(m.next) && MODULES[m.next];
        if (next) {
            let a = await ask('Adventure complete', m.victory + '\n\nNext: ' + next.name, [
                [
                    null,
                    'Stay'
                ],
                [
                    'go',
                    'Set out'
                ]
            ]);
            if (a) travel(m.next);
        } else await message('Adventure complete', m.victory);
    }
}

async function rumor(pay = true) {
    if (pay && G.gold < 2) return message('Tavern', 'A round costs 2 gp.');
    if (pay) G.gold -= 2;
    let n = G.rumors[G.module] || 0, s = mod().rumors[n % mod().rumors.length] || mod().hint;
    G.rumors[G.module] = n + 1;
    note(s);
    hud();
    await message('Local gossip', s);
}

function service(k) {
    let t = mod().names[k] || cap(k);
    if (k === 'hall') return hall();
    if (k === 'inn') {
        let d = dialog('inn', t, {
            wide: true,
            onClose: ()=>{
                hud();
                save();
            }
        });
        rosterUI(d, true);
        return;
    }
    if (k === 'training' || k === 'temple') return clinic(t, k === 'training');
    if (k === 'tavern') return confirmAct(t, 'Buy a round and hear the local news?', '2 gp').then((v)=>v && rumor());
    shop(t, mod().shops?.[k] || SHOPS[k]);
}
