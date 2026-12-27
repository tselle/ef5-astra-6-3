function transparent(x, y) {
    let k = cell(x, y);
    return !!k && !'#HB123456789GLSD'.includes(k);
}

function sightLine(x, y, a, b) {
    let dx = a - x, dy = b - y, n = Math.ceil(Math.hypot(dx, dy) * 14), u = Math.floor(x), v = Math.floor(y);
    for(let i = 1; i < n; i++){
        let p = Math.floor(x + dx * i / n), q = Math.floor(y + dy * i / n);
        if (p !== u && q !== v && !transparent(p, v) && !transparent(u, q)) return false;
        if ((p !== Math.floor(x) || q !== Math.floor(y)) && (p !== Math.floor(a) || q !== Math.floor(b)) && !transparent(p, q)) return false;
        u = p;
        v = q;
    }
    return true;
}

function watchPrepare() {
    X.bands = [];
    X.listened = {};
    let used = new Set();
    for (let [k, e] of entries(X.map.ev || {}))if (e.t === 'enc' && !G.flags[G.map + ':' + k]) {
        let { x, y } = point(X.map, k), group = resolveGroup(e.mons), flag = G.map + ':' + k, band = {
            k,
            x,
            y,
            group,
            e,
            flag,
            hidden: e.hidden && !G.flags['seen:' + flag]
        };
        let spots = [
            [
                x,
                y
            ]
        ], visited = new Set();
        for (let [i, j] of spots){
            let key = i + ',' + j;
            if (visited.has(key)) continue;
            visited.add(key);
            if (!stand(cell(i, j)) || '<>D'.includes(cell(i, j))) continue;
            if (!used.has(key) && !(i === G.x && j === G.y) && (!X.map.ev?.[cell(i, j)] || cell(i, j) === k)) {
                let available = X.prepared.cells[j * X.prepared.width + i].height * 10;
                let member = group.find(a=>a.x === undefined && (X.map.outdoor || a.f.tall+(a.f.hover||0) <= available));
                if (!member && group.every(a=>a.x !== undefined)) break;
                if (member) {
                Object.assign(member, {
                    x: i + .5,
                    y: j + .5
                });
                used.add(key);
                }
            }
            for (let [a, b] of adj4)spots.push([
                i + a,
                j + b
            ]);
        }
        for (let [i, m] of group.entries())if (!m.x) Object.assign(m, {
            x: x + .25 + i % 3 * .26,
            y: y + .26 + Math.floor(i / 3) * .36
        });
        if (group[0]?.f.like === 'skarrik' && group.length === 3 && X.map.name === 'Thornwick Brewery Cellar') {
            Object.assign(group[1], {
                x: x - .54,
                y: y - .28
            });
            Object.assign(group[2], {
                x: x - .48,
                y: y + 1.32
            });
            group[0].f.colors.second = '#bd3922';
        }
        // Raven Keep faces east. Keep the passage to the stair clear, with
        // the throne guard flanking Grull, not standing behind his back.
        if (group[0]?.f.like === 'grull' && group.length === 4 && x === 15 && y === 2) {
            [[-.1,.53],[.85,-.5],[.89,1.49],[-.54,-.3]].forEach(([dx,dy],i)=>{
                if (cell(x+Math.floor(dx),y+Math.floor(dy)) === '.' || i===0)
                    Object.assign(group[i],{x:x+dx,y:y+dy});
            });
        }
        X.bands.push(band);
    }
}

function live(b) {
    return !G.flags[b.flag];
}

function distanceTo(b, x = G.x + .5, y = G.y + .5) {
    return Math.min(...b.group.filter((v)=>sightLine(x, y, v.x, v.y)).map((v)=>Math.hypot(v.x - x, v.y - y)));
}

function blocker(x, y) {
    return X.bands.find((b)=>live(b) && (b.x === x && b.y === y || b.group.some((v)=>Math.floor(v.x) === x && Math.floor(v.y) === y)));
}

function glimpse() {
    for (let b of X.bands)if (live(b) && !b.hidden && distanceTo(b) < 9.5) {
        G.flags['seen:' + b.flag] = true;
        mark(b.x, b.y);
        b.group.forEach((v)=>sight(v.id));
    }
}

function sprites() {
    let a = [];
    eachCell((x, y, k)=>{
        let e = X.map.ev?.[k];
        if ('TF<>'.includes(k)) a.push({
            x: x + .5,
            y: y + .5,
            k,
            tall: k === 'T' ? 17 : k === 'F' ? 6 : k === '>' ? 1.6 : 5,
            wide: k === '>' ? 6 : undefined
        });
        if (e?.t === 'chest' && !G.flags[G.map + ':' + k]) a.push({
            x: x + .5,
            y: y + .5,
            k: 'chest',
            tall: 3
        });
        if (G.ground[G.map]?.[[
            x,
            y
        ]]) a.push({
            x: x + .5,
            y: y + .5,
            k: 'bag',
            tall: 2
        });
    });
    for (let b of X.bands)if (live(b) && !b.hidden) a.push(...b.group);
    if (X.map.name === 'Thornwick Brewery Cellar') {
        for (let y of [
            5.36,
            7.64
        ]){
            a.push({
                x: 19.38,
                y,
                k: 'cask',
                tall: 3.55
            }, {
                x: 16.4,
                y,
                k: 'post',
                tall: 10
            }, {
                x: 16.37,
                y: y < 6 ? 5.6 : 7.4,
                k: 'flame',
                tall: 3.1,
                hover: 3
            });
        }
        a.push({
            x: 19.15,
            y: 6.5,
            k: 'throne',
            tall: 6
        }, {
            x: 19.91,
            y: 6.5,
            k: 'window',
            tall: 8,
            hover: 7
        });
    }
    if (X.map.outdoor && X.map.safe) {
        let [x, y] = xy(X.map, '>');
        if (y > 0) a.push({
            x: x + .5,
            y: y - .2,
            k: 'chimney',
            tall: 31
        });
        let inn = keys(X.map.locs || {}).find((k)=>X.map.locs[k] === 'inn');
        if (inn) {
            let [i, j] = xy(X.map, inn);
            a.push({
                x: i + .87,
                y: j + 1.25,
                k: 'tankard',
                tall: 3,
                hover: 7.3
            });
        }
    }
    if (X.map.rooms) for (let [i, r] of X.map.rooms.entries()){
        let x = r.x + .5, y = r.y + .5;
        if (i % 2 === 0) a.push({
            x: x - r.dx + .06,
            y: y - r.dy + .06,
            k: 'flame',
            tall: 4,
            hover: 2.4
        });
        if (i === X.map.rooms.length - 1) {
            let leader = X.map.ev?.[cell(r.x,r.y)]?.mons?.[0]?.[0]?.split('/').pop();
            if (leader === 'malvek') {
                a.push({x:x+r.dx+.27,y,k:'rose',tall:12,hover:6});
                for (let s of [-1,1]) {
                    a.push({x:x-1.7,y:y+s*1.18,k:'post',tall:23});
                    a.push({x:x+.64,y:y+s*1.27,k:'flame',tall:4});
                }
                continue;
            }
            if (leader === 'grull') {
                a.push({x:x-1.25,y,k:'throne',tall:10}, {x:x-1.3,y:y+.9,k:'table',tall:3.4});
                for(let s of [-1,1]) a.push({x:x-1.35,y:y+s*.83,k:'standard',tall:10,hover:11});
                continue;
            }
            if (leader === 'ironking' || X.map.arena === 'mine') {
                for (let s of [-1,1]) a.push({x:x+s*r.dx,y:y-.86,k:'chain',tall:19,hover:6});
            }
            a.push({
                x: x + r.dx - .15,
                y: y + r.dy - .15,
                k: 'throne',
                tall: 8
            });
            for (let s of [
                -1,
                1
            ])a.push({
                x: x + s * r.dx,
                y: y - r.dy,
                k: X.map.arena === 'mine' ? 'post' : 'flame',
                tall: 5,
                hover: 3
            });
        }
    }
    X.sprites = a;
}

function thief(i) {
    return active().filter((c)=>c.cls === 'T').sort((a, b)=>skills(b)[i] - skills(a)[i])[0];
}

function listen() {
    let c = thief(4);
    if (!c) return;
    for (let [dx, dy] of adj4){
        let x = G.x + dx, y = G.y + dy;
        if (!'DL'.includes(cell(x, y)) || X.listened[[
            x,
            y
        ]]) continue;
        X.listened[[
            x,
            y
        ]] = true;
        if (die(100) > skills(c)[4]) continue;
        let b = X.bands.find((b)=>live(b) && !G.flags['seen:' + b.flag] && distanceTo(b, x + .5, y + .5) < 6);
        if (b) {
            G.flags['heard:' + b.flag] = true;
            log(c.name + ' hears ' + (b.group[0].f.shape === 'humanoid' ? 'muted voices' : 'a low scratching sound') + ' beyond the door.', 'gold');
        }
    }
}

async function challenge(group, text, opts, scene = false) {
    cancelInput();
    if (scene) {
        X.reveal = group;
        view('view3d');
        View3D.render(X.camera, false, group);
    }
    let a = await ask('Encounter', stack(ptext(text), encounterCards(group)), opts, {
        name: 'encounter',
        cancel: false,
        wide: true
    });
    if (scene) {
        delete X.reveal;
        view(X.map.overland ? 'overCanvas' : 'view3d');
        redraw();
    }
    return a;
}

async function notice(b, contact = false, guard = false) {
    let ambush = b.hidden, e = b.e, key = b.flag, c = thief(2);
    b.hidden = false;
    G.flags['seen:' + key] = true;
    mark(b.x, b.y);
    sprites();
    redraw();
    let us = die(6) <= 2 + Number(ambush) + Math.max(...b.group.map((a)=>MONSTERS[a.id].traits?.ambush || 0)) - Number(active().some((t)=>t.cls === 'R')), them = !ambush && die(6) <= 2 + Number(!!G.flags['heard:' + key]) + Number(active().some((t)=>[
            'elf',
            'halfling'
        ].includes(t.race) && (!t.eq.armor || item(t.eq.armor).light))) + (e.surprise || 0), opts = [
        [
            'fight',
            'Fight'
        ]
    ], surprise = us === them ? null : us ? 'party' : 'enemy', stealth = null;
    if (them && !us && !guard && !contact) {
        opts = [
            [
                'fight',
                'Attack · Free round'
            ],
            [
                'wait',
                'Hold still'
            ]
        ];
        if (X.previous) opts.push([
            'back',
            'Back away'
        ]);
        if (c) opts.push([
            'creep',
            'Creep up · ' + skills(c)[2] + '%'
        ]);
    }
    let a = await challenge(b.group, e.text + (surprise === 'party' ? ' You are surprised!' : surprise === 'enemy' ? ' They have not seen you.' : ''), opts);
    if (a === 'wait') return;
    if (a === 'back') {
        Object.assign(G, X.previous);
        syncCamera();
        reveal();
        redraw();
        return;
    }
    if (a === 'creep') {
        if (die(100) > skills(c)[2]) surprise = null;
        else if (die(100) <= skills(c)[3]) stealth = c.id;
    }
    let win = await fightGroup({
        ...e,
        group: b.group,
        surprise,
        thief: stealth,
        flag: b.flag
    });
    if (!win) b.calm = true;
    return win;
}

async function watch() {
    let candidates = [];
    for (let b of X.bands.filter(live)){
        let d = distanceTo(b), r = b.hidden ? 1.55 : b.e.sight ?? 6.5;
        if (d > r) b.calm = false;
        else if (!b.calm) candidates.push({
            d,
            b
        });
    }
    if (!candidates.length) return false;
    await notice(candidates.sort((a, b)=>a.d - b.d)[0].b);
    return true;
}

async function wander() {
    let e = weighted(X.map.wander.table), group = resolveGroup(e.mons);
    await challenge(group, 'A wandering band blocks your path.', [
        [
            'fight',
            'Fight'
        ]
    ], true);
    await fightGroup({
        ...e,
        group
    });
}

async function fightGroup(spec) {
    let result = await Combat.start(spec);
    if (result.result === 'lose') {
        rebuild();
        await defeat();
        return false;
    }
    if (result.result === 'fled') {
        if (X.previous) Object.assign(G, X.previous);
        syncCamera();
        rebuild();
        await message('Retreat', result.left.length ? 'Left behind: ' + result.left.join(', ') : 'The company escapes.');
        return false;
    }
    if (spec.flag) G.flags[spec.flag] = true;
    deed(spec.quest);
    let stable = result.stable.length ? 'Bandaged and stable: ' + result.stable.join(', ') + '.\n' : '';
    let rewards = collect({
        ...spec,
        gold: result.gold + (spec.gold || 0)
    }, result.xp);
    let report = stable + rewards + '\n' + living().filter(ready).map((c)=>c.name + ' can train.').join(' ');
    log(report, 'good');
    rebuild();
    save();
    await message('Victory', report);
    return true;
}
