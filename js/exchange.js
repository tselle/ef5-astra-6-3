const canonical = (v)=>Array.isArray(v) ? '[' + v.map(canonical).join(',') + ']' : v && typeof v === 'object' ? '{' + keys(v).filter((k)=>v[k] !== undefined).sort().map((k)=>JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}' : JSON.stringify(v);

function fingerprint(v) {
    let s = canonical(v), h = 0x811c9dc5;
    for(let i = 0; i < s.length; i++){
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}
const printOf = ({ order, modules, maps, quests, defs })=>fingerprint({
        order,
        modules,
        maps,
        quests,
        defs
    }), envelope = (kind)=>({
        format: 'emberfall-exchange',
        formatVersion: 1,
        kind,
        exported: new Date().toISOString(),
        madeBy: 'Emberfall',
        defs: {
            items: {},
            monsters: {}
        }
    }), badPacks = {}, storeKey = 'emberfall.pack.', saveKey = 'emberfall.save.', validId = (s)=>typeof s === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(s), dict = (a)=>a && typeof a === 'object' && !Array.isArray(a), num = Number.isFinite, str = (v)=>typeof v === 'string', array = Array.isArray, isDice = (v)=>Number.isInteger(v) && Math.abs(v) < 1e7 || str(v) && /^(?:[1-9]\d?d(?:[1-9]\d?|100)(?:[+-]\d{1,5})?|\d{1,6})$/.test(v), stand = (k)=>!!k && /^[.,a-z<>D]$/.test(k), adj4 = [
    [
        0,
        -1
    ],
    [
        1,
        0
    ],
    [
        0,
        1
    ],
    [
        -1,
        0
    ]
], adj8 = [
    ...adj4,
    [
        1,
        1
    ],
    [
        -1,
        1
    ],
    [
        1,
        -1
    ],
    [
        -1,
        -1
    ]
];
let incoming = null;

function loadText(k) {
    try {
        return localStorage.getItem(k);
    } catch  {
        return null;
    }
}

function persist(changes) {
    let before = {};
    try {
        for (let [k, v] of entries(changes)){
            before[k] = localStorage.getItem(k);
            if (v == null) localStorage.removeItem(k);
            else localStorage.setItem(k, v);
        }
    } catch  {
        for (let [k, v] of entries(before))try {
            if (v == null) localStorage.removeItem(k);
            else localStorage.setItem(k, v);
        } catch  {}
        throw Error('Storage unavailable or full. Export a file or free some space.');
    }
}

function walkData(o, fn, path = '') {
    if (!o || typeof o !== 'object') return;
    for (let [k, v] of entries(o)){
        let p = path + (array(o) ? '[' + k + ']' : (path ? '.' : '') + k);
        fn(o, k, v, p);
        walkData(v, fn, p);
    }
}

function refs(f, fn, monster) {
    walkData({
        modules: f.modules,
        maps: f.maps,
        quests: f.quests
    }, (o, k, v, p)=>{
        if ([
            'keyItem',
            'needItem'
        ].includes(k)) o[k] = fn(v, p);
        if ((k === 'items' || /\.shops\.\w+$/.test(p)) && array(v)) v.forEach((id, i)=>v[i] = fn(id, p + '[' + i + ']'));
        if (k === 'mons' && array(v)) v.forEach((a, i)=>{
            if (array(a)) a[0] = monster(a[0], p + '[' + i + ']', a[1]);
        });
    });
}

function builtFile(p) {
    let f = clone({
        ...envelope('campaign'),
        ...p
    });
    for (let m of vals(f.modules))if (!own(f.modules, m.next)) m.next = null;
    refs(f, (id)=>{
        let k = id.split('#')[0];
        if (!own(CORE, k) && own(ITEMS, k)) f.defs.items[k] = ITEMS[k];
        return id;
    }, (id)=>{
        f.defs.monsters[id] = MONSTERS[id];
        return id;
    });
    return clone(f);
}

function expand(file, built = false) {
    let f = clone(file);
    if (built) return f;
    let prefix = f.id + '/', pre = (id)=>id ? prefix + id : id, defs = f.defs || {}, ii = (id)=>{
        let k = id.split('#')[0];
        return own(CORE, k) || k.startsWith('scroll:') ? id : pre(id);
    };
    refs(f, ii, pre);
    walkData({
        maps: f.maps,
        quests: f.quests
    }, (o, k, v)=>{
        if ([
            'enter',
            'exit',
            '<',
            '>',
            'reveal'
        ].includes(k) && array(v) && str(v[0])) v[0] = pre(v[0]);
        if ([
            'quest',
            'needQuest'
        ].includes(k) && str(v)) o[k] = pre(v);
    });
    for (let m of vals(f.modules)){
        for (let k of [
            'maps',
            'quests',
            'side'
        ])m[k] = m[k].map(pre);
        for (let k of [
            'hub',
            'next',
            'final'
        ])m[k] = pre(m[k]);
    }
    f.order = f.order.map(pre);
    let rename = (o)=>Object.fromEntries(entries(o || {}).map(([k, v])=>[
                pre(k),
                v
            ]));
    for (let k of [
        'maps',
        'modules',
        'quests'
    ])f[k] = rename(f[k]);
    f.defs = {
        items: rename(defs.items),
        monsters: rename(defs.monsters)
    };
    return f;
}

function uninstall(id) {
    let p = PACKS[id];
    if (!p || p.builtIn) return;
    for (let o of [
        ITEMS,
        MONSTERS,
        MAPS,
        QUESTS,
        MODULES,
        owner
    ])for(let k in o)if (k.startsWith(id + '/')) delete o[k];
    delete PACKS[id];
}

function installCampaign(file, builtIn = false) {
    let f = expand(file, builtIn), id = file.id;
    uninstall(id);
    Object.assign(MAPS, f.maps);
    Object.assign(MODULES, f.modules);
    Object.assign(QUESTS, f.quests);
    Object.assign(MONSTERS, f.defs.monsters);
    Object.assign(ITEMS, f.defs.items);
    f.order.forEach((k)=>owner[k] = id);
    PACKS[id] = {
        id,
        title: f.title,
        order: f.order,
        file,
        print: printOf(file),
        builtIn
    };
    delete badPacks[id];
}

function installAll() {
    for (let p of sources){
        let f = builtFile(p);
        installCampaign(f, true);
        for (let id of p.order)MODULES[id].next = p.modules[id].next;
    }
    try {
        for (let k of keys(localStorage).filter((k)=>k.startsWith(storeKey))){
            let id = k.slice(storeKey.length), v = checkFile(loadText(k));
            if (!v.ok || v.kind !== 'campaign' || v.file.id !== id || own(PACKS, id)) badPacks[id] = v.errors.join('; ') || 'Conflicting campaign ID';
            else installCampaign(v.file);
        }
    } catch  {}
}

function checkFile(text) {
    let errors = [], notes = [], f, summary = '', kind = null, err = (p, s)=>{
        if (errors.length < 40) errors.push(p + ': ' + s);
    }, note = (p, s)=>{
        if (notes.length < 100) notes.push(p + ': ' + s);
    }, check = (o, p, types)=>{
        if (!dict(o)) {
            err(p, 'expected a record');
            return false;
        }
        for (let [fields, test] of types)for (let k of words(fields))if (!test(o[k])) err(p + '.' + k, 'missing or invalid value');
        return true;
    };
    try {
        if (!str(text) || !text.trim()) throw Error('Empty file');
        if (text.length > 5242880 || new Blob([
            text
        ]).size > 5242880) throw Error('File is larger than 5 MB');
        try {
            f = JSON.parse(text, (k, v)=>{
                if ([
                    '__proto__',
                    'prototype',
                    'constructor'
                ].includes(k)) throw Error('Forbidden key ' + k);
                return v;
            });
        } catch (e) {
            throw Error(e.message.startsWith('Forbidden') ? e.message : 'Not complete JSON');
        }
        if (f?.format !== 'emberfall-exchange') throw Error('Not an Emberfall file');
        if (f.formatVersion !== 1) throw Error(f.formatVersion > 1 ? 'Made by a newer game' : 'Invalid format version');
        kind = f.kind;
        let defs = f.defs || {}, it = defs.items || {}, mon = defs.monsters || {};
        if (!dict(defs) || !dict(it) || !dict(mon)) throw Error('defs: expected records');
        function ref(id, p) {
            let [k, n] = str(id) ? id.split('#') : [], o = own(CORE, k) ? CORE[k] : own(it, k) ? it[k] : null;
            if (k?.startsWith('scroll:') && own(SPELLS, k.slice(7)) && k === id) return item(id);
            if (!o || !/^([^#]+)(#\d+)?$/.test(id) || n && (o.t !== 'd' || +n < 1 || +n > o.charges)) err(p, 'unknown item "' + id + '" or invalid charge count');
            return o || {};
        }
        for (let [k, o] of entries(it)){
            let p = 'defs.items.' + k;
            if (!validId(k) && !(kind === 'save' && /^x[0-9a-f]{8}\/[a-zA-Z]\w{0,39}$/.test(k))) err(p, 'invalid ID');
            if (own(CORE, k)) continue;
            if (!check(o, p, [
                [
                    'name t',
                    str
                ],
                [
                    'price',
                    num
                ]
            ])) continue;
            if (o.price < 0 || !/^([wrasgmpdxkvq])$/.test(o.t)) err(p, 'invalid type or price');
            if ([
                'w',
                'r'
            ].includes(o.t)) {
                check(o, p, [
                    [
                        'dmg dmgL',
                        isDice
                    ],
                    [
                        'speed',
                        num
                    ]
                ]);
                if (!own(CORE, o.base) || CORE[o.base].t !== o.t) err(p + '.base', 'unknown weapon');
                if (o.t === 'r' && (!array(o.range) || o.range.length !== 3 || !o.range.every(num) || !num(o.rof))) err(p, 'invalid range or rate');
            }
            if (o.t === 'a' && !num(o.ac) || o.t === 'm' && !equipSlots.slice(6).includes(o.slot) || o.t === 'k' && !stats.includes(o.stat) || o.t === 'x' && !str(o.ward)) err(p, 'invalid equipment');
            if (o.t === 'd' && !num(o.charges)) err(p, 'missing charges');
            if ([
                'd',
                'p'
            ].includes(o.t)) {
                let u = o.use;
                if (![
                    'heal',
                    'buff',
                    'antidote',
                    'cast'
                ].includes(u?.k) || u.k === 'cast' && (!array(u.spells) || !u.spells.length || !u.spells.every((s)=>own(SPELLS, s)) || !num(u.lvl)) || u.k === 'heal' && !isDice(u.dice)) err(p + '.use', 'invalid power');
            }
            if (o.fx?.doubleSlots && (!array(o.fx.doubleSlots) || o.fx.doubleSlots.some((n)=>!Number.isInteger(n) || n < 1 || n > 9)) || o.extra && !isDice(o.extra[0]) || o.fx && !dict(o.fx) || o.fx?.str && !array(o.fx.str) || o.only && !str(o.only) || o.bonus !== undefined && !num(o.bonus)) err(p, 'invalid magic effects');
            if (o.t === 'd' && (!Number.isInteger(o.charges) || o.charges < 1) || o.use?.k === 'buff' && !words('strength haste heroism invisible fireproof stoneskin').includes(o.use.fx)) err(p, 'invalid device or buff');
        }
        for (let [id, o] of entries(mon)){
            let p = 'defs.monsters.' + id;
            if (!validId(id)) err(p, 'invalid ID');
            if (!check(o, p, [
                [
                    'name size',
                    str
                ],
                [
                    'hd ac mv thac0 ml xp',
                    num
                ],
                [
                    'hp',
                    isDice
                ],
                [
                    'atk',
                    array
                ],
                [
                    'fig',
                    dict
                ]
            ])) continue;
            if (!o.atk?.length || !o.atk.every(isDice) || !str(o.fig?.shape) || !num(o.fig.tall) || o.fig.tall <= 0 || o.tags && !array(o.tags) || o.fig.gear && !array(o.fig.gear)) err(p, 'invalid attacks or figure');
            if (o.fig.colors && (!dict(o.fig.colors) || vals(o.fig.colors).some((s)=>!/^#[a-f0-9]{6}$/i.test(s)))) err(p + '.fig.colors', 'expected hex colors');
            if (o.fig.hover !== undefined && !num(o.fig.hover) || o.mv < 0 || o.hd <= 0 || o.ml < 2 || o.ml > 20 || o.gold !== undefined && !isDice(o.gold) || ![
                'S',
                'M',
                'L',
                'H',
                'G'
            ].includes(o.size)) err(p, 'invalid monster statistics');
            if (o.cast) {
                check(o.cast, p + '.cast', [
                    [
                        'lvl',
                        num
                    ],
                    [
                        'list',
                        dict
                    ],
                    [
                        'type',
                        (s)=>[
                                'M',
                                'C'
                            ].includes(s)
                    ]
                ]);
                for(let k in o.cast.list)if (!own(SPELLS, k) || !num(o.cast.list[k])) err(p + '.cast.list.' + k, 'unknown spell or uses');
            }
            if (o.ranged) check(o.ranged, p + '.ranged', [
                [
                    'name',
                    str
                ],
                [
                    'dmg',
                    isDice
                ],
                [
                    'range',
                    (a)=>array(a) && a.length === 3 && a.every(num)
                ],
                [
                    'rof',
                    num
                ]
            ]);
            if (o.traits) {
                for (let t of [
                    'immune',
                    'vulnerable'
                ])if (o.traits[t] && !array(o.traits[t])) err(p + '.traits.' + t, 'expected a list');
                if (o.traits.breath) check(o.traits.breath, p + '.traits.breath', [
                    [
                        'dmg',
                        isDice
                    ],
                    [
                        'uses len save',
                        num
                    ],
                    [
                        'shape type name',
                        str
                    ]
                ]);
            }
            for(let k in o.traits)if (!words('poison paralyze grab hug aura drain weaken regen ambush magicResist need half immune vulnerable breath gaze undead petrify rust fear stench fly web swallow charge blink invisible slow still slowTouch').includes(k)) note(p + '.traits.' + k, 'unrecognized trait ignored');
        }
        // Spell capacity must be computed against this file's rings, not gear
        // that happens to have the same local name in the current game.
        function checkCopies(c, p, field, resolve) {
            let left=slots(c,resolve);
            for (let [id,n] of entries(c[field] || {})) {
                let spell=SPELLS[id];
                if (!spell || !Number.isInteger(n) || n<0) continue;
                let index=spell.lvl-1;
                let valid=c.cls==='M' ? c.book.includes(id) : c.cls==='P' ? palList.includes(id) : c.cls==='C' && spell.type==='C';
                if (!valid || n>(left[index] || 0)) err(`${p}.${field}.${id}`,'unavailable spell or too many copies');
                else left[index]-=n;
            }
        }
        function validateHero(c, p, save = false) {
            if (!check(c, p, [
                [
                    'name race cls align color',
                    str
                ],
                [
                    'str strx dex con int wis cha lvl xp maxhp',
                    num
                ],
                [
                    'eq prep',
                    dict
                ],
                [
                    'inv book',
                    array
                ]
            ])) return;
            if (!own(races, c.race) || !own(classes, c.cls) || !races[c.race][0].includes(c.cls) || !aligns(c.cls).includes(c.align)) {
                err(p, 'illegal race, class or alignment');
                return;
            }
            if (!/^#[\da-f]{6}$/i.test(c.color) || !c.name?.trim() || c.name.length > 40 || c.uid !== undefined && !/^[a-zA-Z0-9-]{4,60}$/.test(c.uid) || !Number.isInteger(c.lvl) || c.lvl < 1 || c.lvl > 20 || stats.some((k)=>!Number.isInteger(c[k]) || c[k] < 3 || c[k] > 19) || c.strx < 0 || c.strx > 100 || c.maxhp < 1) err(p, 'invalid identity, scores or level');
            if (c.cls === 'F' && (!own(CORE, c.spec) || CORE[c.spec].t !== 'w') || c.cls === 'R' && !foes.includes(c.foe)) err(p, 'invalid specialty');
            let xp = XP[c.cls], lo = xp[c.lvl - 1], hi = (xp[c.lvl + 1] || Infinity) - 1, limit = (hd[c.cls] + 5) * c.lvl;
            if (c.xp < lo || c.xp > hi) {
                c.xp = clamp(c.xp, lo, hi);
                note(p + '.xp', 'adjusted to level');
            }
            if (c.maxhp > limit) {
                c.maxhp = limit;
                note(p + '.maxhp', 'capped');
            }
            for (let k of [
                ...c.book,
                ...keys(c.prep),
                ...keys(c.mem || {})
            ])if (!own(SPELLS, k)) err(p, 'unknown spell ' + k);
            if (c.dead !== undefined && typeof c.dead !== 'boolean' || c.look !== undefined && !dict(c.look)) err(p, 'invalid dead flag or portrait');
            if (c.book.some((k)=>SPELLS[k]?.type !== 'M') || vals(c.prep).some((v)=>!Number.isInteger(v) || v < 0 || v > 40)) err(p, 'invalid spell choices');
            if (save) return;
            c.inv = c.inv.filter((id, i)=>{
                if (ref(id, p + '.inv[' + i + ']').t === 'q') {
                    note(p, 'quest item omitted');
                    return false;
                }
                return true;
            });
            for (let [k, id] of entries(c.eq)){
                let a = ref(id, p + '.eq.' + k);
                if (!usable(c, a) || slotOf(a) !== k && !(k === 'ring2' && a.t === 'g') || k === 'shield' && c.eq.melee && ref(c.eq.melee, p).two) {
                    delete c.eq[k];
                    if (a.t !== 'q') c.inv.push(id);
                    note(p + '.eq.' + k, 'moved to pack');
                }
            }
            checkCopies(c,p,'prep',id=>ref(id,p+'.eq'));
            for(let k in c)if (!heroFields.includes(k)) {
                delete c[k];
                note(p + '.' + k, 'extra field ignored');
            }
        }
        if (kind === 'heroes') {
            if (!array(f.heroes) || f.heroes.length < 1 || f.heroes.length > 6) throw Error('heroes: expected one to six');
            let ids = f.heroes.map((c)=>c.uid).filter(Boolean);
            if (new Set(ids).size !== ids.length) err('heroes', 'duplicate uid');
            f.heroes.forEach((c, i)=>validateHero(c, `heroes[${i}]`));
            summary = f.heroes.map((c)=>`${c.name} · ${classes[c.cls]} ${c.lvl}`).join('\n');
        } else if (kind === 'campaign') {
            if (!str(f.id) || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(f.id) || !str(f.title) || !array(f.order) || !f.order.length || f.order.length > 20 || !dict(f.maps) || !dict(f.modules) || !dict(f.quests)) throw Error('campaign: invalid id, title, order or records');
            if (new Set(f.order).size !== keys(f.modules).length || f.order.length !== keys(f.modules).length || f.order.some((k)=>!own(f.modules, k))) err('order', 'must list each adventure once');
            for (let k of [
                'modules',
                'maps',
                'quests'
            ])for(let id in f[k])if (!validId(id)) err(k + '.' + id, 'invalid ID');
            refs(f, (id, p)=>{
                ref(id, p);
                return id;
            }, (id, p, n)=>{
                if (!own(mon, id)) err(p, 'unknown monster "' + id + '"');
                if (!isDice(n)) err(p, 'invalid number appearing');
                return id;
            });
            let arrival = (a, p)=>{
                let m = f.maps[a?.[0]], k = m?.grid?.[a?.[2]]?.[a?.[1]];
                if (!array(a) || !own(f.maps, a[0]) || !Number.isInteger(a[1]) || !Number.isInteger(a[2]) || !k || !(m.overland ? !'^~'.includes(k) : stand(k)) || a.length > 3 && ![
                    0,
                    1,
                    2,
                    3
                ].includes(a[3])) err(p, 'arrival not on a standable square');
            };
            walkData({
                maps: f.maps,
                quests: f.quests
            }, (o, k, v, p)=>{
                if ([
                    'enter',
                    'exit',
                    '>',
                    '<'
                ].includes(k)) arrival(v, p);
                if ([
                    'needQuest',
                    'quest'
                ].includes(k) && !own(f.quests, v)) err(p, 'unknown commission');
                if (k === 'reveal' && (!array(v) || !own(f.maps[v[0]]?.sites, v[1]))) err(p, 'unknown site');
                if (k === 'mons' && (!array(v) || v.some((a)=>!array(a) || a.length !== 2))) err(p, 'invalid group');
            });
            for (let [id, q] of entries(f.quests)){
                check(q, 'quests.' + id, [
                    [
                        'name goal offer done',
                        str
                    ],
                    [
                        'gold xp',
                        num
                    ]
                ]);
                if (q.needItem && ref(q.needItem, 'quests.' + id + '.needItem').t !== 'q') err('quests.' + id + '.needItem', 'expected a quest item');
            }
            for (let k of [
                'author',
                'blurb'
            ])if (f[k] !== undefined && !str(f[k])) err(k, 'expected text');
            for (let k of keys(f))if (!words('id title format formatVersion kind madeBy exported defs order modules maps quests author version blurb').includes(k)) note(k, 'extra field ignored');
            for (let [id, m] of entries(f.maps)){
                let p = 'maps.' + id;
                if (!check(m, p, [
                    [
                        'name',
                        str
                    ],
                    [
                        'grid',
                        array
                    ]
                ]) || !array(m.grid)) continue;
                let g = m.grid, w = g[0]?.length;
                if (!w || w < 5 || w > 64 || g.length < 5 || g.length > 64 || g.some((s)=>!str(s) || s.length !== w)) {
                    err(p + '.grid', 'ragged or invalid dimensions');
                    continue;
                }
                let all = g.join('');
                if (m.wander && (!num(m.wander.p) || !array(m.wander.table) || !m.wander.table.length || m.wander.table.some((e)=>!num(e.w) || !array(e.mons) || !e.mons.length))) err(p + '.wander', 'invalid wandering table');
                if (m.enc && (!dict(m.enc) || vals(m.enc).some((a)=>!array(a) || a.some((t)=>!num(t.w) || !array(t.mons))))) err(p + '.enc', 'invalid encounter table');
                for (let [loc, name] of entries(m.traps || {})){
                    let [x, y] = loc.split(',');
                    if (!traps.includes(name) || !stand(g[y]?.[x])) err(p + '.traps.' + loc, 'invalid floor trap');
                }
                if (m.start) arrival([
                    id,
                    m.start.x,
                    m.start.y,
                    m.start.dir
                ], p + '.start');
                if (m.overland) {
                    if (!dict(m.sites) || /[^\^~.=+A-Z%n]/.test(all)) err(p, 'invalid region');
                    for (let k of new Set(all.replace(/[^A-Z]|T/g, '')))if (!own(m.sites, k)) err(p + '.sites.' + k, 'missing site');
                    for (let [k, a] of entries(m.sites || {})){
                        if (!all.includes(k) || k === 'T') err(p + '.sites.' + k, 'not on grid');
                        check(a, p + '.sites.' + k, [
                            [
                                a.fight ? 'name icon' : 'name text icon',
                                str
                            ]
                        ]);
                    }
                } else {
                    if (/[^#HBT F1-9G.,DLS<>a-z]| /.test(all)) err(p + '.grid', 'unknown square');
                    for (let k of new Set(all)){
                        if (/[a-z]/.test(k) && !own(m.ev, k) || /[1-9]/.test(k) && !words('inn tavern armory store apothecary temple hall training').includes(m.locs?.[k]) || '<>'.includes(k) && !own(m.stairs, k) || k === 'G' && !m.exit) err(p + '.grid', 'missing record for ' + k);
                    }
                    for (let k of [
                        ...keys(m.ev || {}),
                        ...keys(m.locs || {}),
                        ...keys(m.stairs || {})
                    ])if (!all.includes(k)) err(p + '.' + k, 'not on grid');
                    for (let [k, e] of entries(m.ev || {})){
                        if (!str(e.text) || ![
                            'enc',
                            'text',
                            'chest'
                        ].includes(e.t) || e.t === 'enc' && (!array(e.mons) || !e.mons.length) || e.guard && m.ev[e.guard]?.t !== 'enc' || e.trap && !traps.includes(e.trap)) err(p + '.ev.' + k, 'invalid event');
                    }
                }
            }
            for (let [id, m] of entries(f.modules)){
                let p = 'modules.' + id;
                if (!check(m, p, [
                    [
                        'code name size length hub final blurb intro hint victory lose',
                        str
                    ],
                    [
                        'lvl diff gold',
                        num
                    ],
                    [
                        'names',
                        dict
                    ],
                    [
                        'maps quests side levels rumors',
                        array
                    ]
                ])) continue;
                if (!m.levels.every(num) || m.levels.length !== 2 || !m.rumors.every(str) || !Number.isInteger(m.diff) || m.diff < 1 || m.diff > 4 || !str(m.names.giver) || !str(m.names.place) || !str(m.names.trainer) || m.shops && (!dict(m.shops) || !vals(m.shops).every(array))) err(p, 'invalid level range, difficulty, names, shops or rumors');
                if (!m.maps.includes(m.hub) || !f.maps[m.hub]?.start || m.maps.some((k)=>!own(f.maps, k)) || m.next !== null && !own(f.modules, m.next) || m.final !== m.quests.at(-1) || [
                    ...m.quests,
                    ...m.side
                ].some((k)=>!own(f.quests, k)) || m.lvl < 1 || m.lvl > 20 || !Number.isInteger(m.lvl)) err(p, 'invalid adventure references or level');
                if (!errors.length) flood(f, m, p, err);
            }
            summary = `${f.title} · ${f.author || 'Unsigned'}\n${f.order.length} adventures · ${keys(f.maps).length} areas · ${keys(f.quests).length} commissions\n` + f.order.map((k)=>f.modules[k].name + ' · ' + f.modules[k].levels.join('–')).join('\n');
        } else if (kind === 'save') {
            let g = f.game;
            if (!array(f.needs) || !array(f.campaigns) || !check(g, 'game', [
                [
                    'module map',
                    str
                ],
                [
                    'time march gold x y dir',
                    num
                ],
                [
                    'party roster done journal',
                    array
                ],
                [
                    'flags quests mods seen ground bestiary rumors',
                    dict
                ]
            ])) throw Error('Missing game data');
            if (typeof g.won!=='boolean' || g.packs!==undefined && !dict(g.packs)) err('game','invalid completion state or campaign list');
            if (new Set(f.needs.map(a=>a.id)).size!==f.needs.length) err('needs','duplicate campaign');
            let quests = {...QUESTS}, monsters = {...MONSTERS};
            let maps = {
                ...MAPS
            }, mods = {
                ...MODULES
            }, items = {
                ...ITEMS,
                ...it,
                ...g.defs?.items
            }, added = {};
            for (let a of f.campaigns){
                if (a.kind !== 'campaign' || own(added,a.id) || !f.needs.some(n=>n.id===a.id && n.print===printOf(a))) throw Error('Invalid, duplicated or unrelated embedded campaign');
                let res = checkFile(JSON.stringify(a));
                if (!res.ok) throw Error(res.errors.join('; '));
                let b = expand(a);
                added[a.id] = printOf(a);
                Object.assign(maps, b.maps);
                Object.assign(mods, b.modules);
                Object.assign(items, b.defs.items);
                Object.assign(quests, b.quests);
                Object.assign(monsters, b.defs.monsters);
            }
            for (let a of f.needs)if (!str(a.print) || !str(a.id) || !str(a.title) || (PACKS[a.id]?.print || added[a.id]) !== a.print) err('needs', 'Missing or different campaign: ' + a.title);
            let required = g.module.includes('/') ? g.module.split('/')[0] : owner[g.module];
            if (!required || !f.needs.some((a)=>a.id === required)) err('needs', 'Missing campaign identity: ' + (required || g.module));
            for (let [id, h] of entries(g.packs || {}))if (!f.needs.some((a)=>a.id === id && a.print === h)) err('needs', 'Missing fingerprint for ' + id);
            if (!Number.isInteger(g.x) || !Number.isInteger(g.y) || ![
                0,
                1,
                2,
                3
            ].includes(g.dir) || new Set(g.roster.map((c)=>c.id)).size !== g.roster.length || g.gold < 0 || g.march < 0 || g.time < 0) err('game', 'invalid coordinates, time, gold or duplicate hero');
            for (let [id, o] of entries(g.defs?.items || {}))if (!own(it, id) || canonical(o) !== canonical(it[id])) err('game.defs.items.' + id, 'definition differs from envelope');
            function savedItem(id,p) {
                let [key,n]=str(id)?id.split('#'):[];
                if (key===id && key?.startsWith('scroll:') && own(SPELLS,key.slice(7))) return item(key);
                let o=own(items,key) ? items[key] : null;
                if (!o || !/^[^#]+(?:#\d+)?$/.test(id) || n && (o.t!=='d' || +n<1 || +n>o.charges)) err(p,'unknown item or bad charge count: '+id);
                return o || {};
            }
            for (let id of g.done) if (!own(mods,id)) err('game.done','unknown adventure '+id);
            for (let [id,v] of entries(g.quests)) if (!own(quests,id) || !['active','done'].includes(v)) err('game.quests.'+id,'unknown quest or state');
            for (let [id,v] of entries(g.bestiary)) if (!own(monsters,id) || !dict(v) || ![v.seen,v.fought,v.slain].every(n=>num(n)&&n>=0)) err('game.bestiary.'+id,'unknown monster or invalid counts');
            g.journal.forEach((v,i)=>{
                if (!dict(v) || !num(v.time) || !str(v.text) || !own(mods,v.module)) err(`game.journal[${i}]`,'invalid journal entry');
            });
            for (let [id,bits] of entries(g.seen)) {
                let grid=maps[id]?.grid;
                if (!grid || !array(bits) || bits.length!==grid.length*grid[0].length || !bits.every(n=>n===0 || n===1)) err('game.seen.'+id,'invalid discovery map');
            }
            for (let field of ['mods','ground']) for (let [id,changes] of entries(g[field])) {
                if (!own(maps,id) || !dict(changes)) { err('game.'+field+'.'+id,'invalid map record'); continue; }
                for (let [loc,val] of entries(changes)) {
                    let [x,y]=loc.split(','), path=`game.${field}.${id}.${loc}`, base=maps[id].grid[y]?.[x];
                    if (!/^\d+,\d+$/.test(loc) || !base) err(path,'invalid square');
                    if (field==='mods') {
                        if (val!=='D' || !['S','L'].includes(base)) err(path,'invalid door change');
                    } else if (!array(val)) err(path,'invalid pile');
                    else val.forEach((id,i)=>savedItem(id,`${path}[${i}]`));
                }
            }
            let m = maps[g.map], k = m?.grid?.[g.y]?.[g.x];
            if (!mods[g.module]?.maps.includes(g.map) || !k || !(m.overland ? !'^~'.includes(k) : stand(g.mods[g.map]?.[[
                g.x,
                g.y
            ]] || k))) err('game.map', 'missing or blocked position');
            if (!g.party.length || g.party.length > 6 || new Set(g.party).size !== g.party.length || g.party.some((id)=>!g.roster.some((c)=>c.id === id))) err('game.party', 'invalid marching order');
            if (!g.roster.some(c=>g.party.includes(c.id) && !c.dead && c.hp>0)) err('game.party','no conscious marcher');
            for (let [i,c] of g.roster.entries()) {
                let p=`game.roster[${i}]`;
                validateHero(c,p,true);
                if (!num(c.hp) || c.hp < -10 || (c.hp===-10)!==!!c.dead || !dict(c.mem) || !dict(c.fx) || !str(c.id) || !c.id || typeof c.layUsed!=='boolean' || vals(c.mem).some(n=>!Number.isInteger(n) || n<0 || n>40)) err(p,'invalid hero state');
                if (c.hp>c.maxhp) { c.hp=c.maxhp; note(p+'.hp','capped'); }
                if (c.poison!=null && (!num(c.poison.due) || !['hurt','para','die'].includes(c.poison.k) || c.poison.k==='hurt' && !isDice(c.poison.dmg))) err(p+'.poison','invalid venom');
                c.inv.forEach((id,j)=>savedItem(id,`${p}.inv[${j}]`));
                let resolve=id=>savedItem(id,p+'.eq');
                for (let [key,id] of entries(c.eq)) {
                    let o=resolve(id);
                    if (!usable(c,o) || slotOf(o)!==key && !(key==='ring2' && o.t==='g') || key==='shield' && c.eq.melee && resolve(c.eq.melee).two) {
                        delete c.eq[key]; c.inv.push(id); note(p+'.eq.'+key,'moved to pack');
                    }
                }
                checkCopies(c,p,'mem',resolve);
                checkCopies(c,p,'prep',resolve);
            }
            summary = g.meta?.leader + ' · ' + m?.name + ' · ' + g.gold + ' gp';
        } else throw Error('Unknown file kind');
    } catch (e) {
        err('file', e.message);
    }
    return {
        ok: !errors.length,
        kind,
        errors,
        notes,
        summary,
        file: f
    };
}

// Traverse links repeatedly as new deeds make gated sites accessible.

function flood(f, m, p, err) {
    let start = f.maps[m.hub].start, done = new Set(), items = new Set(), again = true, hall = false;
    while(again){
        again = false;
        let todo = [
            [
                m.hub,
                start.x,
                start.y
            ]
        ], seen = new Set();
        for (let a of todo){
            let [id, x, y] = a, key = [
                id,
                x,
                y
            ].join();
            if (seen.has(key)) continue;
            seen.add(key);
            let map = f.maps[id], k = map.grid[y]?.[x];
            if (!k) continue;
            let e = map.overland ? map.sites[k] : map.ev?.[k];
            if (map.overland) {
                if ('~^'.includes(k)) continue;
                if (e?.needQuest && !done.has(e.needQuest)) continue;
                if (e?.enter) todo.push(e.enter);
            } else {
                if (map.locs?.[k] === 'hall') hall = true;
                if (k === 'G') todo.push(map.exit);
                if (!stand(k) && !'LS'.includes(k)) continue;
                if (map.stairs?.[k]) todo.push(map.stairs[k]);
            }
            for (let o of [
                e,
                e?.fight,
                e?.cache
            ])if (o) {
                for (let item1 of o.items || [])items.add(item1);
                if (o.quest && !done.has(o.quest)) {
                    done.add(o.quest);
                    again = true;
                }
            }
            for (let [dx, dy] of map.overland ? adj8 : adj4)todo.push([
                id,
                x + dx,
                y + dy
            ]);
        }
        for (let [id, q] of entries(f.quests))if (items.has(q.needItem) && !done.has(id)) {
            done.add(id);
            again = true;
        }
    }
    for (let id of m.quests)if (!hall || !(f.quests[id].needItem ? items.has(f.quests[id].needItem) : done.has(id))) err(p + '.quests.' + id, 'main commission unreachable from hub');
}
const heroFields = words('uid name race cls align color str strx dex con int wis cha spec foe lvl xp maxhp eq inv book prep dead look');

function heroFile(chars, g = G) {
    let f = envelope('heroes'), defs = f.defs.items;

    function ref(id) {
        let [k, n] = id.split('#'), o = g?.defs?.items?.[k] || ITEMS[k];
        if (own(CORE, k) || k.startsWith('scroll:')) return id;
        if (!o || o.t === 'q') return null;
        let base = k.split('/').pop(), a = base, i = 2;
        while(own(CORE, a) || own(defs, a) && canonical(defs[a]) !== canonical(o)){
            let suffix = '_' + i++;
            a = base.slice(0, 40 - suffix.length) + suffix;
        }
        defs[a] = o;
        return a + (n ? '#' + n : '');
    }
    f.heroes = chars.map((c)=>({
            ...Object.fromEntries(heroFields.filter((k)=>k === 'dead' ? c.dead : own(c, k)).map((k)=>[
                    k,
                    c[k]
                ])),
            inv: c.inv.map(ref).filter(Boolean),
            eq: Object.fromEntries(entries(c.eq).filter((a)=>a[1]).map(([k, v])=>[
                    k,
                    ref(v)
                ]).filter((a)=>a[1]))
        }));
    return clone(f);
}

function bringHeroes(g, f, conflict = 'skip', offered = false) {
    let ids = [];
    g.defs ??= {
        items: {}
    };

    function ref(id) {
        let [k, n] = id.split('#'), o = f.defs?.items?.[k];
        if (!o || own(CORE, k) || canonical(ITEMS[k]) === canonical(o)) return id;
        let a = 'x' + fingerprint(o) + '/' + k;
        g.defs.items[a] = o;
        return a + (n ? '#' + n : '');
    }
    for (let c of clone(f.heroes)){
        let match = g.roster.find((o)=>o.uid === c.uid);
        if (match) {
            if (conflict === 'skip') continue;
            if (conflict === 'copy') c.uid = uid();
            else g.roster.splice(g.roster.indexOf(match), 1);
        }
        c.id = match && conflict === 'replace' ? match.id : uid();
        c.uid ??= uid();
        for(let k in c.eq)c.eq[k] = ref(c.eq[k]);
        c.inv = c.inv.map(ref);
        Object.assign(c, {
            hp: c.dead ? -10 : c.maxhp,
            fx: {},
            poison: null,
            mem: {
                ...c.prep
            },
            layUsed: false
        });
        if (!c.dead) while(c.lvl < MODULES[g.module].lvl)levelUp(c);
        c.mem = {
            ...c.prep
        };
        g.roster.push(c);
        ids.push(c.id);
        if (offered && g.party.length < 6) g.party.push(c.id);
    }
    return ids;
}

function exportSave(slot) {
    let g=G;
    if (slot) {
        try {
            g=JSON.parse(loadText(saveKey+slot));
            if (g && typeof defaults==='function') defaults(g);
        } catch { return null; }
    }
    if (!g || !slot && typeof Combat !== 'undefined' && Combat.active) return null;
    return journeyFile(g);
}

function journeyFile(g) {
    let f = envelope('save');
    f.game = clone(g);
    f.defs = g.defs || f.defs;
    f.campaigns = [];
    f.needs = entries(g.packs || {}).map(([id, print])=>{
        let p = PACKS[id];
        if (p && !p.builtIn && p.print === print) f.campaigns.push(p.file);
        return {
            id,
            title: p?.title || id,
            print
        };
    });
    return clone(f);
}

function applyFile(text, { conflict = 'skip', slot } = {}) {
    let { file: f, ok, kind, errors, notes } = checkFile(text), ids = [];
    if (ok) try {
        if (typeof Combat !== 'undefined' && Combat.active) throw Error('Finish the battle first.');
        if (kind === 'campaign') {
            let p = PACKS[f.id];
            if (p) {
                if (conflict === 'copy') {
                    let i = 2, base = f.id.slice(0, 36);
                    while(own(PACKS, base + '-' + i))i++;
                    f.id = base + '-' + i;
                } else if (conflict !== 'replace' || p.builtIn || p.print === printOf(f) || G?.packs?.[p.id]) return {
                    ok: true,
                    kind,
                    ids,
                    errors,
                    notes: [
                        ...notes,
                        'Already installed or in use.'
                    ]
                };
            }
            persist({
                [storeKey + f.id]: JSON.stringify(f)
            });
            installCampaign(f);
            ids = [
                f.id
            ];
        } else if (kind === 'heroes') {
            if (!G) {
                f.heroes.forEach((c)=>c.uid ??= uid());
                incoming = f;
                ids = f.heroes.map((c)=>c.uid);
            } else {
                if (X && !X.map.safe || Combat.active) throw Error('Bring heroes to an inn.');
                let g = clone(G);
                ids = bringHeroes(g, f, conflict);
                if (ids.length) Object.assign(G, g);
            }
        } else {
            if (slot && ![
                '1',
                '2',
                '3'
            ].includes(slot)) throw Error('Invalid manual slot');
            let add = f.campaigns.filter((a)=>!PACKS[a.id]), changes = Object.fromEntries(add.map((a)=>[
                    storeKey + a.id,
                    JSON.stringify(a)
                ]));
            f.game.defs ??= f.defs;
            f.game.packs ??= Object.fromEntries(f.needs.map((p)=>[
                    p.id,
                    p.print
                ]));
            if (slot) changes[saveKey + slot] = JSON.stringify(f.game);
            persist(changes);
            for (let a of add)installCampaign(a);
            if (!slot) resumeGame(f.game);
            ids = [
                slot || 'current'
            ];
        }
    } catch (e) {
        ok = false;
        errors.push(e.message);
    }
    return {
        ok,
        kind,
        errors,
        notes,
        ids
    };
}
window.Emberfall = {
    formatVersion: 1,
    state: ()=>G ? clone(G) : null,
    inspect: (text)=>{
        let { file, ...r } = checkFile(text);
        return r;
    },
    importText: async (t, o)=>applyFile(t, o),
    exportHeroes: (ids)=>heroFile(ids ? ids.map(hero) : party()),
    exportCampaign: (id)=>clone(PACKS[id].file),
    exportSave,
    campaigns: ()=>vals(PACKS).map(({ id, title, print, builtIn })=>({
                id,
                title,
                print,
                builtIn
            }))
};
