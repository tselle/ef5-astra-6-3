const Combat = (()=>{
    const W = 14, H = 10, tiles = range(W * H).map((i)=>({
            x: i % W,
            y: Math.floor(i / W)
        })), key = (t)=>t.x + ',' + t.y, dist = (a, b)=>Math.hypot(a.x - b.x, a.y - b.y), near = (a, b)=>dist(a, b) < 1.5, inside = (t)=>t.x >= 0 && t.y >= 0 && t.x < W && t.y < H, edge = (t)=>t.x === 0 || t.x === 13 || t.y === 0 || t.y === 9, at = (t)=>S.units.find((u)=>!u.left && !u.c.dead && key(t) === key(u)), up = (u)=>!u.left && able(u.c), foes = (u)=>S.units.filter((v)=>v.pc !== u.pc && up(v)), friends = (u)=>S.units.filter((v)=>v.pc === u.pc && up(v)), adj = (u)=>foes(u).filter((v)=>near(u, v)), held = (u)=>u.fx.hold || u.fx.sleep || u.fx.stun, hidden = (u)=>u.fx.hidden || u.fx.invisibility, traits = (u)=>u.c.traits || {}, level = (u)=>u.c.hd || u.c.lvl, gear = (u)=>u.pc ? sheetStats(u.c).f : {}, mv = (u)=>(u.pc ? sheetStats(u.c).mv : u.c.mv) * (u.fx.haste ? 2 : u.fx.slow ? .5 : 1), pause = (ms)=>new Promise((r)=>setTimeout(r, ms));
    let S, cv, ctx, actor, aim, resolveOrder, auto = false, speed = 0, zoom = 1, pan = [
        0,
        0
    ], unit = 34, origin, hover, drag, fx, walkable = {}, busy = false;
    let groundCache;
    const actTypes = {ward: {type:'party',r:20}, tonic: {type:'ally',r:1.5}};
    for (let [type, list, r, rad] of [
        [
            'ally',
            'curelight cureserious curecritical heal armor strength slowpoison neutralize cureblind aid freeaction resist vestment removepara protevil invisibility stoneskin hands bandage potion',
            1.5
        ],
        [
            'self',
            'shield mirror',
            0
        ],
        [
            'party',
            'bless prayer protevil10',
            20
        ],
        [
            'area',
            'sleep stinking web silence haste slow dispel dispelc scare holdperson holdpersonc icestorm cloudkill deathspell delayed incendiary bladebarrier meteor',
            10,
            2.1
        ],
        [
            'area',
            'fireball',
            12,
            2.3
        ],
        [
            'cone',
            'burninghands colorspray',
            4
        ],
        [
            'cone',
            'conecold fear',
            7
        ],
        [
            'line',
            'lightning',
            12
        ],
        [
            'enemy',
            'causelight causeserious causecritical slayliving harm vampiric destruction',
            1.5
        ],
        [
            'area',
            'holyword',
            0,
            6
        ]
    ])for (let k of words(list))actTypes[k] = {
        type,
        r,
        rad
    };
    const effects = {
        magicmissile: '1–5 unerring darts, 1d4+1 each',
        sleep: '2d4 HD, weakest first',
        fireball: '1d6/level, save half · friendly fire',
        lightning: '1d6/level until blocked',
        shield: 'Blocks Magic Missile',
        curelight: 'Restore 1d8 HP',
        cureserious: 'Restore 2d8+1 HP',
        curecritical: 'Restore 3d8+3 HP',
        heal: 'Near-full recovery',
        armor: 'AC 6 field',
        bless: 'Improve attacks and saves',
        mirror: 'Decoy images intercept attacks',
        haste: 'Double attacks and movement',
        slow: 'Halve attacks and movement',
        stoneskin: 'Negate physical blows',
        web: 'Entangle in a zone',
        stinking: 'Sickening cloud',
        holdperson: 'Paralyze humanoids',
        holdpersonc: 'Paralyze humanoids',
        prayer: 'Bless friends, curse foes',
        aid: '1d8 temporary HP and attack blessing',
        burninghands: 'Fan of fire, 1d3 + 2 per level',
        colorspray: 'Stun or lull the weak to sleep',
        spook: 'Frighten one creature',
        strength: 'Increase melee damage',
        acidarrow: '2d4 acid now, then again every round',
        invisibility: 'Hide until an attack or spell',
        blindness: 'Blind: −4 to hit',
        scare: 'Panic creatures of up to 6 HD',
        dispel: 'Remove magic and persistent zones',
        dispelc: 'Remove magic and persistent zones',
        vampiric: 'Steal up to 6d6 HP',
        icestorm: '3d10 cold · friendly fire',
        fear: 'Panic in a cone',
        conecold: 'Up to 15d4 cold + level',
        holdmonster: 'Paralyze a creature',
        cloudkill: 'Persistent lethal fumes, deadly up to 6 HD',
        chain: 'Lightning jumps to nearby foes',
        disintegrate: 'Save or disintegrate',
        fleshstone: 'Save vs petrification or turn to stone',
        deathspell: 'Destroy up to 4d20 HD, 8 HD or less each',
        delayed: 'Immediate blast, 1d6+1 per level',
        finger: 'Death or 2d8+1 on a save',
        pwstun: 'Stun up to 90 HP',
        incendiary: 'Persistent 6d6 fire zone',
        pwblind: 'Blind up to 90 HP',
        meteor: '20d6 fire · friendly fire',
        pwkill: 'Kill up to 60 HP',
        protevil: 'Defensive ward: +2 saves and defense',
        command: 'Stun with a single order',
        causelight: 'Deal 1d8 damage',
        magicstone: '3d4+3 damage · double vs undead',
        slowpoison: 'Delay venom by an hour per level',
        silence: 'Block memorized spells in a zone',
        resist: 'Half fire and cold damage',
        removepara: 'Break stun or paralysis',
        vestment: 'Improve armor class by 3',
        causeblind: 'Blind: −4 to hit',
        cureblind: 'Restore sight',
        neutralize: 'Remove venom',
        causeserious: 'Deal 2d8+1 damage',
        freeaction: 'Prevent webs, holds and slow',
        protevil10: 'Ward the whole party',
        flamestrike: 'Vertical blast of 6d8 fire',
        causecritical: 'Deal 3d8+3 damage',
        slayliving: 'Death or 2d8+1 on a save',
        dispelevil: 'Banish an evil foe',
        bladebarrier: 'Persistent 8d8 blade zone',
        harm: 'Reduce to 1d4 HP',
        holyword: 'Destroy or stun lesser foes nearby',
        destruction: 'Save or perish',
        hands: 'Heal 2 HP per paladin level',
        bandage: 'Stabilize an unconscious ally' 
    };

    function los(a, b) {
        let n = Math.ceil(dist(a, b) * 4), prev = a;
        for(let i = 1; i <= n; i++){
            let x = Math.round(a.x + (b.x - a.x) * i / n), y = Math.round(a.y + (b.y - a.y) * i / n);
            if (S.walls.has(x + ',' + y)) return false;
            if (x !== prev.x && y !== prev.y && S.walls.has(x + ',' + prev.y) && S.walls.has(prev.x + ',' + y)) return false;
            prev = {x,y};
        }
        return true;
    }

    function floodMove(u) {
        let q = [
            u
        ], seen = {
            [key(u)]: {
                cost: 0,
                path: []
            }
        }, pass = (t)=>inside(t) && !S.walls.has(key(t)) && !at(t);
        while(q.length){
            let a = q.shift(), v = seen[key(a)];
            for (let [dx, dy] of adj8){
                let b = {
                    x: a.x + dx,
                    y: a.y + dy
                }, k = key(b), cost = v.cost + 2 + Number(dx * dy !== 0);
                if (cost > u.move || !pass(b) || seen[k]?.cost <= cost || dx * dy && (S.walls.has(a.x + dx + ',' + a.y) || S.walls.has(a.x + ',' + (a.y + dy)))) continue;
                seen[k] = {
                    cost,
                    path: [
                        ...v.path,
                        b
                    ]
                };
                q.push(b);
            }
        }
        delete seen[key(u)];
        return seen;
    }

    function info(a) {
        return actTypes[a.k] || {
            type: 'enemy',
            r: 11
        };
    }

    function ranged(u) {
        return u.pc ? item(u.c.eq.missile) : u.c.ranged;
    }

    function attackReason(u, t) {
        if (!t || !up(t) || t.pc === u.pc) return 'Choose a living foe.';
        if (near(u, t)) return los(u,t) ? '' : 'Blocked corner.';
        let r = ranged(u);
        return !r?.range ? 'No missile weapon.' : adj(u).length ? 'An adjacent foe blocks shooting.' : dist(u, t) > r.range[2] * 3 ? 'Out of range.' : !los(u, t) ? 'No clear shot.' : '';
    }

    function invalid(a, t, u = actor) {
        if (!t || !inside(t) || S.walls.has(key(t))) return 'Blocked square.';
        let v = at(t), { type, r } = info(a);
        if (a.k === 'attack') return attackReason(u, v);
        if (a.k === 'breath' && dist(u, t) > traits(u).breath.len) return 'Beyond breath range.';
        if (dist(u, t) > r + .01 && type !== 'party') return 'Beyond range.';
        if (!los(u, t) && type !== 'party') return 'No line of sight.';
        if (type === 'ally' && (!v || u.pc !== v.pc || !canApply(a.k, v.c) && !(['cureblind','heal'].includes(a.k) && v.fx.blind) || a.k === 'bandage' && (!v.bleed || up(v)))) return 'Choose an eligible friend.';
        if (type === 'enemy' && (!v || u.pc === v.pc || !up(v))) return 'Choose a living foe.';
        if (a.k === 'removepara' && !v.fx.hold && !v.fx.stun) return 'Choose a paralyzed or stunned ally.';
        if ([
            'party',
            'self'
        ].includes(type) && v !== u) return 'Aim at the caster.';
        if ([
            'line',
            'cone'
        ].includes(type) && near(u, t) && key(u) === key(t)) return 'Choose a direction.';
        return '';
    }

    function area(a, t, u = actor) {
        let { type, r, rad } = info(a);
        if (a.k === 'breath') {
            let b = traits(u).breath;
            type = b.shape === 'burst' ? 'area' : b.shape;
            r = b.len;
            rad = 2;
        }
        if (type === 'party') return friends(u);
        if (type === 'area') return tiles.filter((b)=>dist(t, b) <= rad && los(t, b));
        if ([
            'line',
            'cone'
        ].includes(type)) {
            let v = dist(t, u) || 1, dx = (t.x - u.x) / v, dy = (t.y - u.y) / v;
            return tiles.filter((b)=>{
                let x = b.x - u.x, y = b.y - u.y, d = dx * x + dy * y;
                return d > 0 && d <= r + .1 && Math.abs(dx * y - dy * x) < (type === 'line' ? .57 : d * .55 + .3) && los(u, b);
            }).sort((a, b)=>dist(u, a) - dist(u, b));
        }
        if (a.k === 'chain') {
            let path = [t];
            while (path.length < 5) {
                let prev = path.at(-1);
                let next = foes(u).filter(v=>!path.some(b=>key(b)===key(v)) && dist(prev,v)<5 && los(prev,v))
                    .sort((a,b)=>dist(prev,a)-dist(prev,b))[0];
                if (!next) break;
                path.push(next);
            }
            return path;
        }
        return [
            t
        ];
    }

    function geom() {
        groundCache = null;
        let a = cv.getBoundingClientRect();
        cv.width = Math.round(a.width * 1.5);
        cv.height = Math.round(a.height * 1.5);
        ctx = cv.getContext('2d');
        unit = Math.min(cv.width / 25, cv.height / 13.8) * zoom;
        origin = [
            cv.width / 2 - 2 * unit + pan[0],
            cv.height / 2 - 5.05 * unit + pan[1]
        ];
    }

    function proj(t) {
        return [
            origin[0] + unit * (t.x - t.y),
            origin[1] + unit * .5 * (t.x + t.y)
        ];
    }

    function invert(e) {
        let a = cv.getBoundingClientRect(), x = ((e.clientX - a.left) * cv.width / a.width - origin[0]) / unit, y = ((e.clientY - a.top) * cv.height / a.height - origin[1]) * 2 / unit;
        return {
            x: Math.round((x + y) / 2),
            y: Math.round((y - x) / 2)
        };
    }

    function diamond(c, t, col, s = .98) {
        let [x, y] = proj(t), a = unit * s;
        poly(c, col, x - a, y, x, y - a / 2, x + a, y, x, y + a / 2, x - a, y);
    }

    function spellMotion(c, record, n) {
        let { u, t, p, k, cells, element } = record, [x, y] = proj(u), [a, b] = proj(t), z = clamp((p - .18) * 2.5, 0, 1), rise = Math.sin(Math.PI * p), hit = clamp((p - .53) * 2.4, 0, 1), w = n * .04, angle = Math.atan2(b - y, a - x), r = seed(109 + k.length);
        y -= n * .57;
        b -= n * .38;
        c.save();
        c.lineCap = 'round';
        c.globalAlpha = Math.min(1, rise * 2.5);
        if (record.text === 'Failed' && k !== 'hide') {
            glow(c,x,y,n*(1-p),'#dcb479');
            c.restore();
            return;
        }
        if (k === 'melee' && record.thrust) {
            let tip = Math.sin(z*Math.PI*.65);
            line(c,'#d9fcffb3',w,x+(a-x)*tip*.53,y+(b-y)*tip*.53,x+(a-x)*tip,y+(b-y)*tip);
            glow(c,x+(a-x)*tip,y+(b-y)*tip,n*.2*rise,'#e6faff','#addfff00');
        } else if (k === 'melee') {
            let heavy = record.heavy, reach = Math.hypot(a - x, b - y), theta = angle + (heavy ? 1.65 : 1.22) * (z * 2 - 1);
            if (p > .23 && p < .78) {
                for(let i = 0; i < 8; i++){
                    c.beginPath();
                    c.arc(x, y, reach * (.52 + i * .028), theta - .88 + i * .08, theta);
                    c.lineWidth = w;
                    c.strokeStyle = heavy ? '#efae4b7a' : '#e0f1ff97';
                    c.stroke();
                }
            }
        } else if ([
            'fireball',
            'delayed',
            'burninghands',
            'flamestrike',
            'meteor',
            'incendiary',
            'breath',
            'conecold',
            'icestorm',
            'colorspray',
            'acidarrow'
        ].includes(k)) {
            let ice = [
                'conecold',
                'icestorm'
            ].includes(k) || element === 'cold', col = ice ? '#aff5ff' : element === 'acid' || k === 'acidarrow' ? '#b5fe51' : '#ff7324', cone = [
                'breath',
                'colorspray',
                'burninghands',
                'conecold'
            ].includes(k);
            if (k === 'meteor' || k === 'flamestrike') for(let i = 0; i < (k === 'meteor' ? 4 : 1); i++){
                let dx = i % 2 ? n * .6 : 0, dy = i > 1 ? -n * .55 : 0;
                oval(c, '#29111799', a + dx, b + dy + n * .4, n * .51 * z, n * .21 * z);
                line(c, '#ffdb92', 4, a + dx + n * (1 - z) * 2, b + dy - n * 6 * (1 - z), a + dx, b + dy - n * 3 * (1 - z));
            }
            if (k === 'delayed') glow(c, a, b, n * .5 * rise, '#ffffff');
            for (let tile of cells || [
                t
            ]){
                let [xx, yy] = proj(tile), v = cone ? clamp((z - dist(tile, u) / 8) * 3, 0, 1) : hit;
                if (!v) continue;
                let size = n * (.25 + .7 * r()) * v;
                if (k === 'icestorm') line(c, col, 3, xx, yy - n * 2 * (1 - v), xx + n * .1, yy - n * 2 * (1 - v) - n * .33);
                else {
                    let color = k === 'colorspray' ? pick([
                        '#ff6858',
                        '#73ebff',
                        '#b58cff',
                        '#ffe658'
                    ], r) : col;
                    glow(c, xx, yy - size * .5, size * 1.7, color + 'd0', color + '00');
                    for(let i = 0; i < 4; i++)oval(c, ice ? '#e4fcff' : '#ffe578', xx + (r() - .5) * size, yy - r() * size, n * .045, n * (ice ? .13 : .06));
                }
            }
        } else if ([
            'stinking',
            'cloudkill',
            'web',
            'bladebarrier',
            'silence',
            'sleep',
            'dispel',
            'dispelc'
        ].includes(k)) {
            for (let tile of cells || [
                t
            ]){
                let [a, b] = proj(tile);
                if (k === 'web' || k === 'bladebarrier') {
                    for(let i = 0; i < 5; i++){
                        let q = p * 5 + i * tau / 5;
                        line(c, k === 'web' ? '#ccc9ae' : '#d4f7ff', w * .7, a, b, a + Math.cos(q) * n * .72 * z, b + Math.sin(q) * n * .42 * z);
                    }
                } else {
                    let color = k === 'cloudkill' ? '#8a9e48' : k === 'stinking' ? '#c58d58' : '#b5a2ff';
                    for(let i = 0; i < 4; i++)oval(c, color + '77', a + (r() - .5) * n, b - n * (k === 'sleep' ? 1 - z : z) * r(), n * (.055 + .22 * r()) * rise, n * .1 * rise);
                }
            }
        } else if (![
            'shot',
            'rock',
            'chain',
            'lightning',
            'magicmissile',
            'magicstone'
        ].includes(k)) {
            let healing = [
                ...cures,
                'potion',
                'hands',
                'aid',
                'cureblind',
                'neutralize',
                'slowpoison'
            ].includes(k), death = [
                'finger',
                'disintegrate',
                'slayliving',
                'destruction',
                'deathspell',
                'pwkill',
                'harm',
                'vampiric',
                'fleshstone'
            ].includes(k), col = healing ? '#abffbd' : death ? '#e9489e' : k === 'turn' ? '#ffdc70' : '#baa4ff';
            if (k === 'gaze' || k === 'finger' || k === 'vampiric') line(c, col, w, x, y, a, b);
            for (let tile of cells || [
                t
            ]){
                if (BattleArt.sigil(c,record,tile,n,proj)) continue;
                let [xx, yy] = proj(tile);
                c.beginPath();
                c.ellipse(xx, yy, n * .62 * rise, n * .31 * rise, 0, 0, tau);
                c.strokeStyle = col;
                c.lineWidth = w;
                c.stroke();
                let count = k === 'turn' ? 20 : healing ? 5+3*(cures.indexOf(k)+1) : 5;
                for(let j = 0; j < count; j++){
                    let q = p * 4 + j * tau / count, s = k === 'turn' ? p * n * 3 : n * .73 * (death ? p : 1 - p);
                    let dx = Math.cos(q) * s, dy = Math.sin(q) * s * .6;
                    line(c, col, w * .68, xx + dx, yy + dy - p * n * .9, xx + dx * .72, yy + dy * .72 - p * n * .74);
                }
                if (k.startsWith('pw') || k === 'command' || k === 'holyword') {
                    c.fillStyle = col;
                    c.font = 'bold ' + n * .76 + 'px Georgia';
                    c.fillText('✧', xx, yy - n * .9);
                }
            }
        }
        if (hit > 0 && [
            'melee',
            'shot',
            'rock'
        ].includes(k) && record.text && record.text !== 'Miss') for(let i = 0; i < (record.critical ? 26 : 14); i++){
            let q = r() * tau, d = hit * n * (.34 + r() * .56);
            oval(c, k === 'rock' ? '#bdab91' : '#ffdf91', a + Math.cos(q) * d, b + Math.sin(q) * d * .61 + n * hit * hit * .4, n * .055, n * .02, q);
        }
        c.restore();
    }

    function paint() {
        if (!S) return;
        let c = ctx, w = cv.width, h = cv.height, n = unit, indoor = ![
            'forest',
            'plains',
            'road',
            'hills',
            'swamp',
            'street'
        ].includes(S.arena), r = seed(773);
        groundCache ??= BattleArt.ground(w,h,S.arena,indoor,tiles,proj,diamond,n);
        c.drawImage(groundCache,0,0);
        let preview = aim && !invalid(aim, aim.t) ? area(aim, aim.t).map(key) : [];
        for (let t of tiles){
            let k = key(t);
            if (!aim && resolveOrder && walkable[k]) diamond(c, t, '#5bb5f166', .95);
            if (aim && !invalid(aim, t)) diamond(c, t, '#f2bd4744', .92);
            for (let z of S.zones) if (z.cells.includes(k)) BattleArt.zone(c,z.k,t,proj,diamond,n);
            if (preview.includes(k)) diamond(c, t, '#fc8833aa');
            if (aim && key(aim.t) === k || !aim && hover && key(hover) === k) diamond(c, t, '#ffe481aa', .8);
        }
        let order = [
            ...S.units.filter((u)=>!u.left),
            ...S.rocks
        ].sort((a, b)=>a.x + a.y - b.x - b.y);
        for (let u of order){
            let [x, y] = proj(u);
            if (!u.c) {
                if (!indoor && S.arena === 'forest') pine(c, x, y, n * 1.68, '#273e28', r);
                else {
                    poly(c, '#494148', x - n * .56, y, x - n * .4, y - n * .85, x + n * .24, y - n * .98, x + n * .54, y - n * .1, x, y + n * .2);
                    poly(c, '#978779', x - n * .56, y, x - n * .4, y - n * .85, x + n * .24, y - n * .98, x - n * .12, y - n * .54);
                    poly(c, '#655953', x - n * .12, y - n * .54, x + n * .24, y - n * .98, x + n * .54, y - n * .1, x, y + n * .2);
                }
                continue;
            }
            let f = u.f, H = n * 1.34 * f.tall / 10, y0 = y - n * 1.34 * (f.hover || 0) / 10, pose = fx?.u === u ? Math.sin(fx.p * Math.PI) * Math.sin((fx.p - .25) * Math.PI * 1.55) : 0;
            oval(c, '#10111a88', x, y, n * .61, n * .26);
            if (up(u)) oval(c, u === actor ? '#ffe397' : u.pc ? '#5cd5b6' : '#dd6252', x, y, n * .46, n * .17);
            c.save();
            if (!up(u)) {
                c.translate(x, y);
                c.rotate(-1.42);
                x = -H * .42;
                y0 = 0;
                c.globalAlpha = u.c.dead ? .5 : .85;
            } else if (hidden(u)) c.globalAlpha = .44;
            let acting=fx?.u===u, facing=acting ? (proj(fx.t)[0]<x?-1:1) : u.pc ? 1 : -1;
            if (acting && fx.k==='shot') f={...f,shot:fx.weapon};
            if (up(u) && fx?.changes.some(v=>v.unit===u && v.delta<0)) {
                let recoil = Math.sin((fx.p-.6)*Math.PI/.4);
                c.translate(x,y0); c.transform(1,0,.14*recoil*facing,1-.09*recoil,0,0); c.translate(-x,-y0);
            }
            if (acting && fx.thrust) f={...f,thrust:true};
            drawFig(c, f, x, y0, H, facing, pose);
            c.restore();
            if (!up(u)) continue;
            let y1 = y0 - H - 7;
            if (u.temp) box(c,'#f6d887',x - n*.35,y1-3,n*.7*Math.min(1,u.temp/u.c.maxhp),2);
            box(c, '#150f1a', x - n * .35, y1, n * .7, 5);
            box(c, u.pc ? '#75f5a0' : '#ff6250', x - n * .35, y1, n * .7 * clamp(u.c.hp / u.c.maxhp, 0, 1), 4);
            c.font = `bold ${clamp(n * .32, 12, 24)}px Georgia`;
            c.textAlign = 'center';
            c.fillStyle = '#fff1bc';
            let status=u.flee ? 'Flee' : ['hold','sleep','stun','web','nausea','fear','blind','silence','slow','haste'].find(k=>u.fx[k]);
            if (status) c.fillText(cap(status), x, y1 - 3);
        }
        if (S.night) box(c, '#11154045', 0, 0, w, h);
        if (fx) {
            spellMotion(c, fx, n);
            let { u, t, p, k, text } = fx, [x, y] = proj(u), [a, b] = proj(t), z = clamp((p - .23) * 2.65, 0, 1), xx = x + (a - x) * z, yy = y + (b - y) * z - n * .45, bright = k === 'fireball' || k === 'meteor' || k === 'breath' ? '#ff7722' : '#addfff';
            if (k==='chain' || k==='lightning') BattleArt.lightning(c,fx,n,proj);
            if (p < .65 && [
                'rock',
                'shot',
                'magicmissile',
                'magicstone',
                'fireball',
                'delayed',
                'acidarrow'
            ].includes(k)) {
                if (k === 'shot' || k === 'rock') {
                    let isRock = k === 'rock';
                    yy -= n * (isRock ? 1.4 : .36) * Math.sin(z * Math.PI);
                    if (isRock) {
                        oval(c, '#26191b66', xx, y+(b-y)*z, n * .26, n * .1);
                        oval(c, '#857462', xx, yy, n * .23);
                    } else line(c, '#ffe1a0', 3, xx, yy, xx - (a - x) * .1, yy - (b - y) * .1);
                } else {
                    let m = k === 'magicmissile' ? Math.min(5, Math.ceil(fx.castLevel / 2)) : k === 'magicstone' ? 3 : 1;
                    for(let j = 0; j < m; j++) {
                        let progress=clamp((z-.055*j)/(1-.055*j),0,1), arch=Math.sin(progress*Math.PI);
                        let tx=x+(a-x)*progress, ty=y+(b-y)*progress-n*.45+arch*(j-m*.6)*n*.42;
                        if(k==='magicstone') oval(c,'#dec37d',tx,ty,n*.114);
                        else glow(c,tx,ty,n*.37,bright,bright+'00');
                    }
                }
            }
            if (p >= .6) {
                for (let v of fx.cells || [
                    t
                ]){
                    let [x, y] = proj(v);
                    glow(c, x, y - n * .25, n * (1 - p) * 1.8, bright + 'a0', bright + '00');
                }
                BattleArt.contact(c,fx,n,proj);
            }
        }
    }

    async function motion(u, t, k, apply, cells, castLevel = level(u)) {
        let weapon=k==='shot' ? ranged(u)?.base || ranged(u)?.name : item(u.c.eq?.melee).base || u.f.gear?.[0];
        let thrust=k==='melee' && /dagger|spear/.test(weapon);
        let heavy = /club|hammer|mace|axe|flail/.test(weapon), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, dur = speed === 2 || reduced ? 0 : speed === 1 ? 100 : auto ? 190 : k === 'melee' ? heavy ? 640 : thrust ? 330 : 455 : k === 'shot' ? 540 : 770;
        let start = performance.now();
        fx = {
            u,
            t: {
                x: t.x,
                y: t.y
            },
            origin: {
                x: u.x,
                y: u.y
            },
            k,
            p: 0,
            cells: cells?.map((c)=>({
                    x: c.x,
                    y: c.y
                })),
            heavy, castLevel, weapon, thrust, attackIndex:u.used||0, changes:[],
            targets: S.units.map(v=>({unit:v,x:v.x,y:v.y,pc:v.pc,f:v.f,hp:v.c.hp,lvl:v.c.lvl,dead:v.c.dead,left:v.left}))
                .filter(v=>!v.dead && !v.left),
            element: traits(u).breath?.type
        };
        let done = false;
        do {
            fx.p = dur ? Math.min(1, (performance.now() - start) / dur) : 1;
            if (!done && fx.p >= .6) {
                fx.text = apply();
                for (let v of fx.targets) {
                    let delta=v.unit.c.hp-v.hp;
                    if (v.unit.c.lvl<v.lvl) fx.drain=true;
                    if (delta || v.unit.c.dead || v.unit.left) fx.changes.push({...v,delta,dead:v.unit.c.dead,left:v.unit.left});
                }
                done = true;
                drawer();
            }
            if (fx.p >= 1) break;
            paint();
            await pause(16);
        }while (true)
        fx = null;
        paint();
        if (!dur) await pause(0);
    }

    function save(v, i = 4, mod = 0, mind = false) {
        let target = saves(v.c)[i] - (v.fx.bless ? 1 : 0) - (v.fx.protevil ? 2 : 0) - (mind && v.pc ? mental(v.c) : 0), d = die(20), ok = d + mod >= target;
        log(`${v.name} ${ok ? 'saves' : 'fails save'} · ${d + mod} vs ${target}`, 'dim');
        return ok;
    }

    function immune(v, k) {
        return traits(v).immune?.includes(k) || k === 'poison' && gear(v).noPoison || k === 'fear' && gear(v).noFear;
    }

    function damage(u, v, n, element) {
        let tr = traits(v), f = gear(v);
        if (element) {
            if (immune(v, element) || f[element + 'proof'] || element === 'lightning' && f.stormproof || element === 'fire' && v.fx.fireproof) n = 0;
            else if (tr.vulnerable?.includes(element)) n *= 2;
            else if (v.fx.resist && [
                'fire',
                'cold'
            ].includes(element)) n = Math.floor(n / 2);
        }
        if (v.temp) {
            let a = Math.min(n, v.temp);
            v.temp -= a;
            n -= a;
        }
        if (!n) {
            log(v.name + ' · no effect', 'dim');
            return 'Ward';
        }
        delete v.fx.sleep;
        v.hit = S.round;
        hurt(v.c, n);
        if (v.c.hp <= 0) {
            if (v.pc) v.bleed = !v.c.dead;
            else v.c.dead = true;
        }
        log(`${v.name} −${n} HP${v.c.dead ? ' · slain' : v.bleed ? ' · down' : ''}`, v.pc ? 'bad' : 'good');
        return '−' + n;
    }

    function special(u, v) {
        if (!v.pc || v.c.dead) return;
        let t = traits(u), f = gear(v), c = v.c;
        if (t.poison && !immune(v, 'poison') && !save(v, 0, t.poison.mod)) c.poison = {
            ...t.poison,
            due: G.time + 15 + die(15)
        };
        if ((t.paralyze || t.grab || t.swallow) && !(u.id === 'ghoul' && c.race === 'elf') && !f.freeAction && !f.noParalysis && !v.fx.freeaction && !save(v, 0)) v.fx.hold = roll(t.paralyze || t.grab || '1d3');
        if (t.hug) damage(u, v, roll(t.hug));
        if (t.drain && !f.noDrain) {
            drain(c, t.drain);
            log(`${c.name} · level drain · ${c.dead?'slain':'level '+c.lvl}`, 'bad');
        }
        if (t.slowTouch && !f.freeAction && !v.fx.freeaction) v.fx.slow = 3;
        if (t.weaken) v.weak = (v.weak || 0) + t.weaken;
        if (t.rust) {
            let k = c.eq.shield ? 'shield' : 'armor';
            if (!item(c.eq[k]).bonus) delete c.eq[k];
        }
        if (t.petrify && !f.noGaze && !save(v, 2)) hurt(c, 9999);
    }

    async function strike(u, v, free = false) {
        let missile = !near(u, v), stats = u.pc ? sheetStats(u.c) : null, w = missile ? ranged(u) : u.pc ? stats.w : {}, off = u.pc && !missile && stats.off && u.attacks === 1 && !free, attackIndex = u.used || 0, wasHidden = hidden(u);
        delete u.fx.hidden;
        delete u.fx.invisibility;
        await motion(u, v, missile ? w.name === 'Boulder' ? 'rock' : 'shot' : 'melee', ()=>{
            let ac = v.pc ? sheetStats(v.c).ac : v.c.ac, hit = stats ? missile ? stats.missile : stats.melee : 0, tr = traits(v), tags = v.c.tags || [], fav = u.c.foe && tags.includes(u.c.foe), ench = w.bonus || 0, back = u.c.cls === 'T' && !missile && (wasHidden || friends(u).some((o)=>o.x === v.x * 2 - u.x && o.y === v.y * 2 - u.y));
            if (w.vs) {
                let m = Math.max(ench, ...tags.map((k)=>w.vs[k] || 0));
                hit += m - ench;
                ench = m;
            }
            if (v.fx.shield) ac -= missile ? 4 : 2;
            if (tr.blink && die(4) === 1) {
                log(v.name + ' blinks out of reach.');
                return 'Blink';
            }
            if (v.fx.vestment) ac -= 3;
            if (missile) {
                ac -= gear(v).missileAc || 0;
                hit -= dist(u, v) > w.range[1] * 3 ? 5 : dist(u, v) > w.range[0] * 3 ? 2 : 0;
            }
            if (v.pc && small(v.c) && [
                'L',
                'H',
                'G'
            ].includes(u.c.size)) hit -= 4;
            if ([
                'gnome',
                'dwarf'
            ].includes(u.c.race) && tags.some((t)=>[
                    'orc',
                    'goblin',
                    'kobold'
                ].includes(t))) hit++;
            hit += (u.fx.curse ? -1 : 0) + (traits(u).charge && !u.used && u.moved ? 2 : 0) + (free ? 2 : 0) + (back ? 4 : 0) + (fav ? 4 : 0) + (u.fx.bless ? 1 : 0) + (u.fx.heroism ? 2 : 0) - (u.fx.blind || u.c.fx?.blind ? 4 : 0) - (v.fx.protevil ? 2 : 0) - (u.weak || 0);
            if (!u.pc && u.c.tags?.includes('evil') && friends(v).some((t)=>t.c.cls === 'P' && near(t, u))) hit--;
            let d = die(20), need = (stats?.thac0 ?? u.c.thac0) - ac, ok = held(v) || d === 20 || d !== 1 && d + hit >= need;
            log(`${u.name} → ${v.name} · ${d}${bon(hit)} = ${d + hit} vs ${need} · ${ok ? d === 20 ? 'critical hit' : 'hit' : 'miss'}`);
            fx.critical = d === 20;
            if (!ok) return 'Miss';
            if (v.images && die(v.images + 1) > 1) {
                v.images--;
                log('An image shatters.', 'spell');
                return 'Image';
            }
            if (v.stones) {
                v.stones--;
                log('Stoneskin absorbs the blow.', 'spell');
                return 'Stone';
            }
            if (tr.need && (tr.need === 'silver' ? !w.silver && !ench : ench < tr.need) || v.ward && u.c.tags?.includes(v.ward)) {
                log('Weapon has no effect.', 'bad');
                return 'Immune';
            }
            let dice = missile && !u.pc ? w.dmg : !u.pc ? u.c.atk[attackIndex % u.c.atk.length] : off ? '1d6' : [
                'L',
                'H',
                'G'
            ].includes(v.c.size) ? w.dmgL : w.dmg, n = roll(dice) * (back ? Math.min(5, 2 + Math.floor((u.c.lvl - 1) / 4)) : 1);
            if (u.pc) n += missile ? ench : off ? stats.dmg : stats.damage + ench - (w.bonus || 0) + (fav ? u.c.lvl : 0);
            if (u.fx.strength && !missile) n += 3;
            if (w.slay) n *= Math.max(1, ...tags.map((k)=>w.slay[k] || 1));
            if (tr.half === 'all' || tr.half === 'blunt' && !w.blunt) n = Math.floor(n / 2);
            if (w.special === 'vorpal' && d === 20 || w.special === 'disrupt' && tr.undead && !save(v)) n = v.c.hp + 10;
            let s = damage(u, v, Math.max(1, n));
            if (w.extra && up(v)) damage(u, v, roll(w.extra[0]), w.extra[1]);
            if (w.special === 'leech') u.c.hp = Math.min(u.c.maxhp, u.c.hp + Math.floor(n / 2));
            special(u, v);
            return s;
        });
        if (!free) {
            u.used++;
            u.move = 0;
            u.attacks--;
        }
    }

    function spellHit(k, u, v, l, pool) {
        let fx = v.fx, c = v.c, tr = traits(v), f = gear(v), hostile = v.pc !== u.pc;
        if (hostile && die(100) <= (tr.magicResist || f.magicResist || 0)) {
            log(v.name + ' resists magic.', 'spell');
            return 'Resist';
        }
        let hit = (n, el, half = true)=>damage(u, v, half && save(v) ? Math.floor(n / 2) : n, el), status = (s, n, kind = s)=>{
            if (immune(v, kind) || [
                'hold',
                'web',
                'slow'
            ].includes(s) && (f.freeAction || fx.freeaction) || save(v, 4, 0, true)) return 'Saved';
            fx[s] = n;
            return cap(s);
        }, death = ()=>{
            if (immune(v, 'death')) return 'Immune';
            return damage(u, v, c.hp + 10);
        };
        if (cures.includes(k) || [
            'armor',
            'neutralize',
            'slowpoison',
            'cureblind',
            'hands'
        ].includes(k)) {
            if (k === 'cureblind' || k === 'heal') delete fx.blind;
            let s = restore(k, c, l);
            if (able(c)) v.bleed = false;
            return s;
        }
        if ([
            'shield',
            'bless',
            'protevil',
            'vestment',
            'freeaction',
            'resist',
            'strength',
            'invisibility',
            'heroism',
            'fireproof'
        ].includes(k)) {
            fx[k] = l + 4;
            if (k === 'freeaction') for (let n of [
                'hold',
                'web',
                'slow'
            ])delete fx[n];
            return 'Ward';
        }
        switch(k){
            case 'magicmissile':
                return fx.shield ? 'Shield' : hit(roll(Math.min(5, Math.ceil(l / 2)) + 'd4') + Math.min(5, Math.ceil(l / 2)), null, false);
            case 'magicstone':
                return hit(roll('3d4+3') * (tr.undead ? 2 : 1), null, false);
            case 'sleep':
                if (immune(v, 'sleep') || tr.undead || pool.n < level(v) || die(100) <= (({
                    elf: 90,
                    halfelf: 30
                })[c.race] || 0)) return 'Unaffected';
                pool.n -= level(v);
                fx.sleep = 5;
                return 'Sleep';
            case 'burninghands':
                return hit(roll('1d3') + Math.min(20, 2 * l), 'fire');
            case 'colorspray':
                return status(level(v) > l ? 'stun' : 'sleep', die(4));
            case 'spook':
            case 'scare':
            case 'fear':
                if (k === 'scare' && level(v) > 6) return;
                return status('fear', 4);
            case 'mirror':
                v.images = die(4) + Math.floor(l / 3);
                return 'Images';
            case 'web':
                return status('web', 3, 'hold');
            case 'stinking':
                return status('nausea', 2, 'poison');
            case 'acidarrow':
                v.acid = Math.floor(l / 3);
                return hit(roll('2d4'), 'acid', false);
            case 'blindness':
            case 'causeblind':
                return status('blind', 8);
            case 'haste':
                if (!hostile) {
                    delete fx.slow;
                    fx.haste = 5;
                }
                return;
            case 'slow':
                if (hostile) {
                    delete fx.haste;
                    return status('slow', 5);
                }
                return;
            case 'holdperson':
            case 'holdpersonc':
                if (!v.pc && !c.tags?.includes('humanoid')) return;
            case 'holdmonster':
                return status('hold', 4);
            case 'dispel':
            case 'dispelc':
                v.fx = {};
                delete v.c.fx.armor;
                delete v.c.fx.strength;
                v.images = v.stones = v.temp = v.acid = 0;
                return 'Dispel';
            case 'vampiric':
                {
                    let n = roll(clamp(Math.floor(l / 2), 1, 6) + 'd6');
                    u.c.hp = Math.min(u.c.maxhp, u.c.hp + n);
                    return hit(n, null, false);
                }
            case 'stoneskin':
                v.stones = die(4) + Math.floor(l / 2);
                return 'Stone';
            case 'cloudkill':
                if (immune(v, 'poison')) return;
                if (level(v) <= 4 || level(v) <= 6 && !save(v, 0)) return death();
                return hit(roll('1d10'), 'poison', false);
            case 'fleshstone':
            case 'disintegrate':
            case 'destruction':
                return save(v, k === 'fleshstone' ? 2 : 4) ? 'Saved' : death();
            case 'deathspell':
                if (level(v) <= 8 && pool.n >= level(v)) {
                    pool.n -= level(v);
                    return death();
                }
                return;
            case 'finger':
            case 'slayliving':
                return save(v, 0) ? hit(roll('2d8+1'), null, false) : death();
            case 'pwkill':
                return c.hp <= 60 ? death() : 'Too strong';
            case 'pwblind':
            case 'pwstun':
                if (c.hp <= 90) fx[k === 'pwblind' ? 'blind' : 'stun'] = c.hp <= 30 ? 8 : 3;
                return;
            case 'command':
                return status('stun', 2, 'charm');
            case 'aid':
                v.temp = die(8);
                fx.bless = 6;
                return 'Aid';
            case 'silence':
                fx.silence = 4;
                return;
            case 'prayer':
                fx.bless = 6;
                for (let t of foes(u))t.fx.curse = 6;
                return;
            case 'removepara':
                delete fx.hold;
                delete fx.stun;
                return;
            case 'protevil10':
                fx.protevil = 8;
                return;
            case 'dispelevil':
                if (c.tags?.includes('evil') && !save(v)) return death();
                return;
            case 'holyword':
                if (hostile && level(v) < l) {
                    if (level(v) < 4) return death();
                    fx.stun = 3;
                }
                return;
            case 'harm':
                return hit(Math.max(0, c.hp - die(4)), null, false);
            case 'breath':
                {
                    let b = traits(u).breath, n = roll(b.dmg);
                    return damage(u, v, save(v, b.save) ? Math.floor(n / 2) : n, b.type);
                }
            case 'gaze':
                {
                    let b = traits(u).gaze;
                    if (f.noGaze || save(v, b.save, b.mod)) return 'Saved';
                    if ([
                        'death',
                        'petrify'
                    ].includes(b.k)) return death();
                    fx[b.k === 'fear' ? 'fear' : 'hold'] = 3;
                    return;
                }
        }
        let dice = {
            fireball: Math.min(10, l) + 'd6',
            lightning: Math.min(10, l) + 'd6',
            icestorm: '3d10',
            conecold: Math.min(15, l) + 'd4+' + l,
            chain: l + 'd6',
            delayed: l + 'd6+' + l,
            meteor: '20d6',
            incendiary: '6d6',
            flamestrike: '6d8',
            bladebarrier: '8d8',
            causelight: '1d8',
            causeserious: '2d8+1',
            causecritical: '3d8+3'
        }[k];
        if (dice) return hit(roll(dice), [
            'fireball',
            'flamestrike',
            'delayed',
            'meteor',
            'incendiary'
        ].includes(k) ? 'fire' : [
            'conecold',
            'icestorm'
        ].includes(k) ? 'cold' : [
            'chain',
            'lightning'
        ].includes(k) ? 'lightning' : null, !k.startsWith('cause'));
    }

    async function execute(u, a) {
        let t = a.t || u, k = a.k, v = at(t), c = u.c;
        if (k === 'end') {
            u.attacks = 0;
            return;
        }
        if (k === 'move') {
            await walk(u, walkable[key(t)]);
            return;
        }
        if (k === 'attack') {
            let shot = !near(u, v);
            if (!u.used && shot) u.attacks = Math.max(1, Math.floor(ranged(u).rof * (u.fx.haste || gear(u).haste ? 2 : u.fx.slow ? .5 : 1)));
            await strike(u, v);
            return;
        }
        u.move = u.attacks = 0;
        let cells = area(a, t, u);
        let castLevel = (a.i !== undefined && item(c.inv[a.i]).use?.lvl) || (u.pc ? casterLevel(c) : c.cast?.lvl || Math.ceil(c.hd));
        await motion(u, t, k, ()=>{
            if (k === 'flee') {
                u.left = true;
                return 'Fled';
            }
            if (k === 'hide') {
                if (die(100) <= skills(c)[3]) u.fx.hidden = 10;
                return u.fx.hidden ? 'Hidden' : 'Failed';
            }
            delete u.fx.hidden;
            delete u.fx.invisibility;
            if (k === 'bandage') {
                v.c.hp = 0;
                v.bleed = false;
                log(v.name + ' stabilized.', 'good');
                return 'Stable';
            }
            if (k === 'turn') {
                u.turned = true;
                let turned=0;
                let n = roll('2d6'), d = die(20);
                for (let b of foes(u).filter((v)=>traits(v).undead).sort((a, b)=>level(a) - level(b))){
                    let z = turnTarget(turnLevel(c), traits(b).undead);
                    if (n > 0 && d >= z) {
                        n--;
                        turned++;
                        if (z < 0) damage(u, b, b.c.hp);
                        else b.flee = true;
                    }
                }
                log(`${u.name} turns undead · ${d} on d20 · ${turned} affected.`, 'spell');
                return turned ? 'Turn' : 'Resisted';
            }
            let l = castLevel;
            if (k === 'hands') c.layUsed = true;
            else if (a.i !== undefined) {
                let o = item(c.inv[a.i]);
                spend(c, a.i);
                l = o.use?.lvl || l;
                if (o.ward) {
                    for (let f of friends(u))f.ward = o.ward;
                    return 'Ward';
                }
                if (o.use?.k === 'heal' || o.use?.k === 'antidote') {
                    let outcome = restore(o.use.k === 'heal' ? 'curelight' : 'neutralize', v.c, l, o.use.dice);
                    if (able(v.c)) v.bleed = false;
                    log(`${o.name} → ${v.name} · ${outcome}`, 'good');
                    return outcome;
                }
                if (o.use?.k === 'buff') k = o.use.fx === 'invisible' ? 'invisibility' : o.use.fx;
            } else if (u.pc) {
                c.mem[k]--;
                if (failure(c) && die(100) <= failure(c)) {
                    log('Prayer failed.', 'bad');
                    return 'Failed';
                }
            }
            log(`${u.name} · ${SPELLS[k]?.name || cap(k)}`, 'spell');
            if (k === 'dispel' || k === 'dispelc') S.zones = S.zones.filter((z)=>!cells.some((t)=>z.cells.includes(key(t))));
            if ([
                'web',
                'stinking',
                'incendiary',
                'bladebarrier',
                'cloudkill',
                'silence'
            ].includes(k)) S.zones.push({
                k,
                u,
                cells: cells.map(key),
                rounds: 4,
                l
            });
            let targets = cells.map(at).filter(Boolean), pool = {
                n: k==='sleep' ? roll('2d4') : k==='deathspell' ? roll('4d20') : 0
            }, text = '';
            if (k === 'sleep' || k === 'deathspell') targets.sort((a, b)=>level(a) - level(b));
            for (let b of targets){
                let s = spellHit(k, u, b, l, pool);
                if (s) text = s;
            }
            return text;
        }, cells, castLevel);
    }

    async function walk(u, m) {
        if (!m) return;
        u.move -= m.cost;
        u.moved = true;
        for (let step of m.path){
            for (let v of adj(u))if (!near(v, step) && !u.provoked.has(v) && !held(v) && !hidden(u)) {
                u.provoked.add(v);
                await strike(v, u, true);
            }
            if (!up(u) || held(u)) break;
            Object.assign(u, step);
            paint();
            if (speed !== 2) await pause(auto || speed ? 20 : 73);
        }
    }

    async function ai(u) {
        let targets = foes(u).filter((v)=>!hidden(v)), tr = traits(u);
        if (!targets.length) return;
        if (tr.still) u.move = 0;
        if (tr.web && !u.webbed && !u.fx.silence) {
            let t = targets.find((v)=>los(u, v) && dist(u, v) < 9);
            if (t) {
                u.webbed = true;
                u.spells.web = 1;
                await execute(u, {
                    k: 'web',
                    t
                });
                return;
            }
        }
        let scared = u.flee || u.fx.fear || u.fx.nausea;
        if (!scared && !u.pc) {
            let k = tr.breath && u.breath > 0 && !u.cool ? 'breath' : tr.gaze && !u.cool ? 'gaze' : u.hit !== S.round && !u.fx.silence && keys(u.spells).find((k)=>u.spells[k] && ![
                    'knock',
                    ...revives
                ].includes(k));
            if (k) {
                let a = {
                    k
                }, t = info(a).type, candidates = [
                    'ally',
                    'self',
                    'party'
                ].includes(t) ? friends(u) : targets, score = -99;
                for (let v of candidates){
                    if (invalid(a, v, u)) continue;
                    let scoreV = area(a, v, u).map(at).filter(Boolean).reduce((n, b)=>n + (b.pc ? 1 : -1), 0);
                    if (scoreV > score) {
                        score = scoreV;
                        a.t = v;
                    }
                }
                if (a.t && (score > 0 || [
                    'ally',
                    'party',
                    'self'
                ].includes(t))) {
                    if (k === 'breath') u.breath--;
                    if (k === 'breath' || k === 'gaze') u.cool = 3;
                    else u.spells[k]--;
                    await execute(u, a);
                    return;
                }
            }
        }
        let rank = (t)=>scared ? Math.min(t.x, t.y, 13 - t.x, 9 - t.y) : Math.min(...targets.map((v)=>dist(t, v))), legal = ()=>targets.filter((v)=>up(v) && !attackReason(u, v)).sort((a, b)=>dist(u, a) - dist(u, b))[0];
        if (scared || !legal()) {
            let m = vals(floodMove(u)).sort((a, b)=>rank(a.path.at(-1)) - rank(b.path.at(-1)) || a.cost - b.cost)[0];
            if (m && rank(m.path.at(-1)) < rank(u)) await walk(u, m);
        }
        if (scared) {
            if (edge(u) && u.flee) {
                u.left = true;
                log(u.name + ' flees.');
            }
            return;
        }
        while(up(u) && !held(u) && u.attacks > 0 && legal())await execute(u, {
            k: 'attack',
            t: legal()
        });
    }

    function reason(k) {
        let u = actor;
        if (u.used && ![
            'attack',
            'end',
            'auto'
        ].includes(k)) return 'Only remaining attacks are available.';
        if (k === 'cast') return u.hit === S.round ? 'Hit this round: concentration lost.' : u.fx.silence ? 'Silenced.' : !castList(u).length ? 'No ready battle spells.' : '';
        if (k === 'turn' && turnLevel(u.c) < 1 || k === 'hands' && u.c.cls !== 'P' || k === 'hide' && u.c.cls !== 'T') return 'This class lacks that ability.';
        if (k === 'turn') return u.turned ? 'Already turned.' : !foes(u).some((v)=>traits(v).undead) ? 'No undead.' : '';
        if (k === 'hide' && adj(u).length) return 'Foe adjacent.';
        if (k === 'flee' && !edge(u)) return 'Reach the board edge first.';
        if (k === 'hands' && u.c.layUsed) return 'Lay on Hands spent.';
        if ([
            'attack',
            'bandage',
            'hands'
        ].includes(k) && !tiles.some((t)=>!invalid({
                k
            }, t))) return 'No legal target in reach.';
        if (k === 'use' && !itemList(u).length) return 'No usable items.';
        return '';
    }

    function castList(u) {
        return keys(u.c.mem).filter((k)=>u.c.mem[k] > 0 && ![
                'knock',
                ...revives
            ].includes(k)).sort(spellSort);
    }

    function itemList(u) {
        let a = [];
        u.c.inv.forEach((id, i)=>{
            let o = item(id);
            if (!usable(u.c, o)) return;
            if (o.ward) a.push({
                k: 'ward',
                i
            });
            else if (o.use?.k === 'cast') {
                let list = actionSpells(u.c, o).filter((k)=>!revives.includes(k) && k !== 'knock');
                for (let k of o.use.random ? [
                    list[0]
                ] : list)if (k) a.push({
                    k,
                    i
                });
            } else if (o.use) a.push({
                k: o.use.k === 'antidote' ? 'neutralize' : 'potion',
                i
            });
        });
        return a;
    }

    function legalTargets(a) {
        let all = tiles.filter((t)=>!invalid(a, t));
        return all.sort((a, b)=>Number(!at(a)) - Number(!at(b)) || dist(actor, a) - dist(actor, b));
    }

    function submit(a) {
        if (!resolveOrder) return;
        let r = resolveOrder;
        resolveOrder = null;
        aim = null;
        cancelInput();
        r(a);
    }

    function hint(s) {
        $('cmdhint').textContent = s;
        log(s, 'dim');
    }

    async function command(k) {
        if (k === 'auto' && auto) {
            auto = false;
            bar();
            return;
        }
        if (!resolveOrder || aim) return;
        if (k === 'auto') {
            auto = true;
            submit({
                k: 'auto'
            });
            return;
        }
        let why = reason(k);
        if (why) {
            hint(why);
            return;
        }
        let a = {
            k
        };
        if (k === 'cast' || k === 'use') {
            let list = k === 'cast' ? castList(actor).map((k)=>({
                    k
                })) : itemList(actor);
            let i = await ask(k === 'cast' ? 'Cast a Spell' : 'Use Item', 'Choose a power, then confirm a target.', list.map((a, i)=>{
                let s = SPELLS[a.k], b = info(a);
                return [
                    String(i),
                    `${a.i !== undefined ? label(actor.c.inv[a.i]) + ' · ' : 'L' + s.lvl + ' ×' + actor.c.mem[a.k] + ' · '}${s?.name || cap(a.k)} · ${b.type} ${b.r} ${effects[a.k] || ''}`
                ];
            }), {
                list: true
            });
            if (i == null) return;
            a = list[i];
            if (a.i !== undefined && item(actor.c.inv[a.i]).use?.random) a.k = pick(item(actor.c.inv[a.i]).use.spells);
            if (a.k === 'potion' && item(actor.c.inv[a.i]).use.k === 'buff') a.k = 'tonic';
        }
        if (a.k === 'end') return submit(a);
        if (['hide','turn','flee'].includes(a.k)) {
            let prompt = a.k === 'turn' ? ['Turn Undead', 'Attempt to turn the undead? Once per battle.']
                : a.k === 'hide' ? ['Hide', `Withdraw into the shadows? ${skills(actor.c)[3]}% chance.`]
                : ['Flee', `Only ${actor.name} will leave. The others must escape separately.`];
            if (await confirmAct(prompt[0],prompt[1],prompt[0])) submit(a);
            return;
        }
        let targets = legalTargets(a), t = targets.find((t)=>at(t) && at(t).pc !== actor.pc && ![
                'haste',
                'protevil10'
            ].includes(a.k)) || targets[0];
        if (!t) {
            hint('No eligible target.');
            return;
        }
        aim = {
            ...a,
            t
        };
        bar();
        paint();
    }

    function cycle(n) {
        let a = legalTargets(aim), i = a.findIndex((t)=>key(t) === key(aim.t));
        aim.t = a[(i + n + a.length) % a.length];
        bar();
        paint();
    }

    function commit() {
        let why = invalid(aim, aim.t);
        if (why) hint(why);
        else submit(aim);
    }

    function cancel() {
        aim = null;
        bar();
        paint();
    }
    const bindings = {
        c: 'cast',
        l: 'hands',
        u: 'use',
        h: 'hide',
        b: 'bandage',
        f: 'flee',
        t: 'turn',
        q: 'auto',
        ' ': 'end',
        enter: 'end'
    };

    function camera(k) {
        if (k === '0') {
            zoom = 1;
            pan = [
                0,
                0
            ];
        } else zoom = clamp(zoom * (k === '-' ? .8 : 1.25), .6, 3);
        geom();
        paint();
    }

    function bar() {
        if (!S) return;
        let a = $('cmdbar'), h = $('cmdhint');
        a.replaceChildren();
        let add = (s, fn, key, ico)=>a.append(btn(s, fn, {
                key,
                icon: ico
            }));
        if (aim) {
            add('Confirm', commit, '↵');
            add('Next target', ()=>cycle(1), 'Tab');
            add('Cancel', cancel, 'Esc');
            h.textContent = (SPELLS[aim.k]?.name || cap(aim.k)) + ' · ' + (invalid(aim, aim.t) || area(aim, aim.t).map(at).filter(Boolean).map((u)=>u.name).join(', ') || 'Empty ground');
            return;
        }
        if (resolveOrder) {
            let c = actor.c;
            for (let [k, l, b, i] of [
                [
                    'attack',
                    'Attack',
                    'AIM',
                    'new'
                ],
                [
                    'cast',
                    'Cast',
                    'C',
                    'cast'
                ],
                [
                    'turn',
                    'Turn Undead',
                    'T'
                ],
                [
                    'hands',
                    'Lay on Hands',
                    'L'
                ],
                [
                    'hide',
                    'Hide',
                    'H'
                ],
                [
                    'use',
                    'Use Item',
                    'U',
                    'use'
                ],
                [
                    'bandage',
                    'Bandage',
                    'B'
                ],
                [
                    'flee',
                    'Flee',
                    'F'
                ],
                [
                    'auto',
                    'Auto',
                    'Q'
                ],
                [
                    'end',
                    'End Turn',
                    '↵'
                ]
            ]){
                if (k === 'cast' && !slots(c).length || k === 'hands' && c.cls !== 'P' || k === 'hide' && c.cls !== 'T' || k === 'turn' && turnLevel(c) < 1) continue;
                add(l, ()=>command(k), b, i);
            }
        } else if (auto) add('Stop Auto', ()=>command('auto'), 'Q');
        for (let k of [
            '+',
            '-',
            '0'
        ])add(k === '0' ? 'Fit' : k, ()=>camera(k));
        add([
            'Normal',
            'Fast',
            'Instant'
        ][speed], ()=>{
            speed = (speed + 1) % 3;
            bar();
        });
        h.textContent = actor ? `Round ${S.round} · ${actor.name} · ${actor.move / 2} move · ${actor.attacks} attacks · ${auto ? 'Auto' : resolveOrder ? 'Step or strike' : 'Resolving'}` : 'Deploying';
        $('ahead').textContent = h.textContent;
    }

    function chooseTile(t, touch = false) {
        if (!resolveOrder || !inside(t)) return;
        if (aim) {
            let confirm = !touch || aim.touch === key(t);
            aim.touch = key(t);
            aim.t = t;
            if (confirm) commit();
            else {
                bar();
                paint();
            }
            return;
        }
        let v = at(t);
        if (v && !attackReason(actor, v)) submit({
            k: 'attack',
            t
        });
        else if (walkable[key(t)]) submit({
            k: 'move',
            t
        });
        else hint(v ? attackReason(actor, v) : 'Cannot move there.');
    }

    function input(k, e) {
        if (k === 'q' && auto) {
            command('auto');
            return;
        }
        if (!aim && [
            '+',
            '=',
            '-',
            '0'
        ].includes(k)) {
            camera(k);
            return;
        }
        if (!resolveOrder) return;
        let i = [
            'w',
            'd',
            's',
            'a',
            'arrowup',
            'arrowright',
            'arrowdown',
            'arrowleft'
        ].indexOf(k);
        if (i >= 0) {
            let [dx, dy] = adj4[i % 4], t = aim?.t || actor, b = {
                x: t.x + dx,
                y: t.y + dy
            };
            if (aim) {
                if (inside(b)) aim.t = b;
                bar();
                paint();
            } else chooseTile(b);
            return;
        }
        if (aim) {
            if (k === 'escape') cancel();
            if (k === 'tab') cycle(e.shiftKey ? -1 : 1);
            if ([
                ' ',
                'enter'
            ].includes(k)) commit();
            return;
        }
        if (bindings[k]) command(bindings[k]);
        if (k === 'p') toggleParty();
        if (/^[1-6]$/.test(k)) sheet(+k - 1);
    }

    function connect() {
        cv = $('combatCanvas');
        cv.oncontextmenu = (e)=>{
            e.preventDefault();
            if (aim) cancel();
        };
        cv.onpointerdown = (e)=>{
            if (e.button) return;
            cv.setPointerCapture(e.pointerId);
            drag = {
                x: e.clientX,
                y: e.clientY,
                base: [
                    ...pan
                ],
                owner: resolveOrder
            };
        };
        cv.onpointermove = (e)=>{
            if (drag) {
                let x = e.clientX - drag.x, y = e.clientY - drag.y;
                if (Math.abs(x) + Math.abs(y) > 5) {
                    drag.moved = true;
                    pan = [
                        drag.base[0] + x * 1.5,
                        drag.base[1] + y * 1.5
                    ];
                    geom();
                    paint();
                }
                return;
            }
            hover = invert(e);
            if (aim && inside(hover) && e.pointerType === 'mouse') {
                aim.t = hover;
                bar();
            } else if (at(hover)) $('cmdhint').textContent = at(hover).name + ' · ' + hpText(at(hover).c);
            paint();
        };
        cv.onpointercancel = ()=>drag = null;
        cv.onpointerup = (e)=>{
            if (drag && !drag.moved && drag.owner === resolveOrder) chooseTile(invert(e), e.pointerType !== 'mouse');
            drag = null;
        };
        cv.style.width = cv.style.height = '100%';
        geom();
    }

    function outcome() {
        return !S.units.some((u)=>u.pc && up(u)) ? S.units.some((u)=>u.pc && u.left) ? 'fled' : 'lose' : !S.units.some((u)=>!u.pc && up(u)) ? 'win' : null;
    }

    async function battle() {
        for(S.round = 1; S.round <= 150; S.round++){
            log('Round ' + S.round, 'round');
            let order = S.units.filter(up);
            for (let u of order) {
                const base=u.pc ? sheetStats(u.c).w.speed : traits(u).slow ? 30 : ({T:0,S:2,M:3,L:6,H:9,G:12})[u.c.size] ?? 3;
                u.init=die(10)+base-(u.fx.haste || gear(u).haste ? 4 : 0)+(u.fx.slow ? 4 : 0);
                u.tie=die(100);
            }
            order.sort((a,b)=>a.init-b.init || a.tie-b.tie);
            for (let u of order){
                if (outcome()) return outcome();
                if (!up(u) || held(u) || S.round === 1 && S.surprise === (u.pc ? 'party' : 'enemy')) continue;
                actor = u;
                let v = u.pc ? sheetStats(u.c) : null;
                u.move = u.fx.web ? 0 : 2 * Math.ceil(mv(u) / 2);
                u.attacks = Math.max(1, Math.floor((v ? Math.floor(v.apr) + Number(v.apr % 1 > 0 && S.round % 2 === 0) + Number(v.off) : u.c.atk.length) * (u.fx.haste || v?.f.haste ? 2 : u.fx.slow ? .5 : 1)));
                u.used = 0;
                u.moved = false;
                u.provoked = new Set();
                while(up(u) && !held(u) && u.attacks && !outcome()){
                    if (!u.pc || auto || u.fx.fear || u.fx.nausea) {
                        bar();
                        await ai(u);
                        break;
                    }
                    walkable = floodMove(u);
                    let a = await new Promise((r)=>{
                        resolveOrder = r;
                        bar();
                        paint();
                    });
                    bar();
                    if (a.k !== 'auto') await execute(u, a);
                    hud();
                }
            }
            if (outcome()) return outcome();
            for (let u of S.units.filter(up)){
                for(let k in u.fx)if (--u.fx[k] <= 0) delete u.fx[k];
                if (u.cool) u.cool--;
                let tr = traits(u);
                if (!up(u)) continue;
                if (u.acid > 0) {
                    u.acid--;
                    damage(u, u, roll('2d4'), 'acid');
                }
                if (!up(u)) continue;
                u.c.hp = Math.min(u.c.maxhp, u.c.hp + (tr.regen || gear(u).regen || 0));
                if (tr.aura) for (let v of adj(u))damage(u, v, roll(tr.aura));
                if (tr.fear || tr.stench) {
                    for (let v of adj(u))if (!save(v, 0)) {
                        if (tr.fear && !immune(v, 'fear')) v.fx.fear = 2;
                        if (tr.stench && !immune(v, 'poison')) v.fx.nausea = 2;
                    }
                }
                for (let z of S.zones)if (up(u) && z.cells.includes(key(u))) spellHit(z.k, z.u, u, z.l, {
                    n: 0
                });
            }
            S.zones = S.zones.filter((z)=>--z.rounds > 0);
            if (outcome()) return outcome();
            for (let u of S.units)if (u.bleed && !able(u.c) && !u.c.dead) hurt(u.c, 1);
            let enemies = S.units.filter((u)=>!u.pc);
            if (!S.checked && (enemies.filter(up).length <= enemies.length / 2 || enemies.some((u)=>!up(u) && u.c.leader))) {
                S.checked = true;
                for (let u of enemies.filter(up))if (roll('2d10') > u.c.ml) u.flee = true;
            }
        }
        return 'fled';
    }

    async function start(spec) {
        if (S) throw Error('A battle is already in progress');
        clearDialogs();
        cancelInput();
        auto = false;
        aim = hover = drag = null;
        zoom = 1;
        pan = [
            0,
            0
        ];
        let units = active().map((c, i)=>({
                c,
                name: c.name,
                pc: true,
                x: i < 3 ? 3 : 1,
                y: 3 + i % 3,
                f: figForChar(c),
                fx: {
                    ...gear({
                        pc: true,
                        c
                    }).invisible || spec.thief === c.id ? {
                        hidden: 12
                    } : {}
                },
                images: wear(c).mirror || 0
            })), counts = {};
        let group = spec.group || resolveGroup(spec.mons);
        group.slice().sort((a, b)=>Number(!!(MONSTERS[a.id].cast || MONSTERS[a.id].ranged)) - Number(!!(MONSTERS[b.id].cast || MONSTERS[b.id].ranged))).forEach(({ id, f }, i)=>{
            let o = MONSTERS[id], hp = Math.max(1, roll(o.hp)), n = counts[id] = (counts[id] || 0) + 1;
            units.push({
                c: {
                    ...o,
                    fx: {},
                    hp,
                    maxhp: hp
                },
                name: o.name + ' ' + n,
                id,
                f,
                pc: false,
                x: Math.min(13, 9 + Math.floor(i / 10) + (o.cast || o.ranged ? 2 : 0)),
                y: [
                    4,
                    5,
                    3,
                    6,
                    2,
                    7,
                    1,
                    8,
                    0,
                    9
                ][i % 10],
                fx: o.traits?.invisible ? {
                    hidden: 6
                } : {},
                spells: {
                    ...o.cast?.list
                },
                breath: o.traits?.breath?.uses
            });
        });
        for(let id in counts)sight(id).fought++;
        let rocks = range(8).map(()=>({
                x: 4 + die(4),
                y: pick([
                    0,
                    1,
                    2,
                    6,
                    7,
                    8,
                    9
                ])
            })).filter((v, i, a)=>a.findIndex((b)=>key(v) === key(b)) === i);
        S = {
            units,
            rocks,
            walls: new Set(rocks.map(key)),
            arena: spec.arena || X.map.arena,
            night: spec.night,
            surprise: spec.surprise,
            round: 0,
            zones: []
        };
        $('game').classList.add('combat');
        $('party').hidden = true;
        view('combatCanvas');
        hud();
        connect();
        bar();
        paint();
        await pause(200);
        let result = await battle(), xp = 0, gold = 0, left = [], stable = [];
        for (let u of units)if (!u.pc && u.c.dead) {
            G.bestiary[u.id].slain++;
            xp += u.c.xp;
            gold += roll(u.c.gold);
        }
        for (let c of living())if (c.hp <= 0) {
            if (result === 'win') {
                c.hp = 0;
                stable.push(c.name);
            } else if (result === 'fled') {
                c.dead = true;
                c.hp = -10;
                left.push(c.name);
            }
        }
        S = actor = aim = resolveOrder = fx = groundCache = null;
        cv.onpointerup = cv.onpointerdown = cv.onpointermove = cv.onpointercancel = cv.oncontextmenu = null;
        auto = false;
        cancelInput();
        $('game').classList.remove('combat');
        $('party').hidden = loadText('emberfall.party') !== '1';
        view(X.map.overland ? 'overCanvas' : 'view3d');
        return {
            result,
            xp,
            left,
            gold,
            stable
        };
    }
    return {
        start,
        input,
        get active () {
            return !!S;
        },
        get aiming () {
            return !!aim;
        },
        resize () {
            if (S) {
                geom();
                paint();
            }
        }
    };
})();
