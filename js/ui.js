const $ = (id)=>document.getElementById(id), el = (tag, cls = '', ...children)=>{
    let e = document.createElement(tag);
    e.className = cls;
    e.append(...children.filter((a)=>a !== null && a !== undefined && a !== false));
    return e;
}, div = (cls, ...a)=>el('div', cls, ...a), ptext = (s, cls = '')=>el('p', cls, s), row = (...a)=>div('row', ...a), stack = (...a)=>div('stack', ...a), smallText = (s)=>el('small', '', s), heading = (s)=>el('h3', '', s), strong = (s)=>el('strong', '', s), detail = (title1, ...a)=>el('details', '', el('summary', '', title1), ...a);
const icons = {
    new: 'M4 3l4 1 12 13-3 3L4 7zM14 20l6-6m-1 5 3 3M4 20l6-8M3 15l6 6m-5-2-2 3M14 8l3-4 4-1-1 4-4 4',
    continue: 'M7 4l13 8-13 8z',
    load: 'M2 6V4h8l3 3h8v4M2 6v14h17l3-10H5L2 20',
    library: 'M3 4h4v16H3zm5-2h4v18H8zm5 3 4-1 5 15-4 1zM3 7h4m1 9h4m5-1 4-1',
    help: 'M12 6Q6 2 2 5v14q5-2 10 1 5-3 10-1V5q-5-3-10 1v14M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
    menu: 'M3 5h18M3 12h18M3 19h18',
    map: 'M2 5l6-2 8 3 6-3v16l-6 2-8-3-6 3zM8 3v15m8-12v15M4 10l2 2m0-2-2 2',
    party: 'M4 21v-3q0-5 8-5t8 5v3M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 7q-4 2 0 5m16-5q4 2 0 5',
    camp: 'M2 20 14 3M10 3l12 17H2l5-1 5-7 5 7M6 14h12',
    search: 'M15 15l7 7M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0',
    journal: 'M6 3h14v18H6q-3 0-3-3V6q0-3 3-3v18M10 8h7m-7 4h6',
    bestiary: 'M3 3l6 5h6l6-5-2 9-2 5-5 5-5-5-2-5zM7 11l3 2m7-2-3 2m-4 4h4',
    cast: 'M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z',
    save: 'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
    back: 'M20 12H4l8-8m-8 8 8 8',
    visit: 'M4 21V8q8-12 16 0v13H4zm10-9v2',
    pad: 'M3 10h6V4h6v6h6v5h-6v6H9v-6H3z',
    use: 'M9 3h6m-5 0v6q-11 11 2 12T14 9V3M6 14h12'
};

function icon(k) {
    let ns = 'http://www.w3.org/2000/svg', a = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    a.setAttribute('viewBox', '0 0 24 24');
    a.setAttribute('aria-hidden', 'true');
    for (let [i, v] of entries({
        d: icons[k] || icons.cast,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.55,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round'
    }))p.setAttribute(i, v);
    a.append(p);
    return a;
}

function btn(label1, fn, props = {}) {
    let b = el('button', props.cls || '', props.icon && icon(props.icon), label1);
    b.type = 'button';
    if (props.act) b.dataset.act = props.act;
    if (props.key) b.append(el('kbd', '', props.key));
    if (props.title) b.title = props.title;
    if (props.disabled) b.disabled = true;
    b.onclick = (e)=>{
        if (!b.disabled && !b.closest('[inert]')) fn(e, b);
    };
    return b;
}

function select(options, value, change) {
    let a = el('select');
    for (let [k, v] of entries(options)){
        let o = el('option', '', v);
        o.value = k;
        a.append(o);
    }
    a.value = value;
    a.onchange = ()=>change(a.value);
    return a;
}

function log(s, cls = '') {
    let a = $('log');
    a.append(div(cls, s));
    while(a.childElementCount > 250)a.firstChild.remove();
    a.scrollTop = a.scrollHeight;
}
const dialogs = [], topPanel = ()=>dialogs.at(-1), focusables = (d)=>[
        ...d.box.querySelectorAll('button:not(:disabled),input,textarea,select,summary,[tabindex="0"]')
    ].filter((e)=>e.getClientRects().length);

function clearDialogs() {
    while(dialogs.length)dialogs.pop().layer.remove();
    $('world').inert = false;
    cancelInput();
}

function dialog(name, title1, { wide = false, cancel = true, onClose } = {}) {
    cancelInput();
    let opener = document.activeElement, parent = topPanel(), body = div('body'), foot = el('footer'), label1 = el('h2', '', title1), head = el('header', 'row spread', label1), boxEl = div('modal' + (wide ? ' wide' : ''), head, body, foot), layer = div('overlay', boxEl);
    boxEl.dataset.panel = name;
    boxEl.setAttribute('role', 'dialog');
    boxEl.setAttribute('aria-label', title1);
    boxEl.setAttribute('aria-modal', 'true');
    boxEl.tabIndex = -1;
    foot.hidden = true;
    let d = {
        name,
        layer,
        body,
        foot,
        box: boxEl,
        label: label1,
        cancel,
        close (v) {
            if (topPanel() !== d || v == null && !d.cancel) return;
            dialogs.pop();
            layer.remove();
            (parent?.layer || $('world')).inert = false;
            cancelInput();
            if (opener?.isConnected && opener !== document.body) opener.focus({
                preventScroll: true
            });
            else (parent?.box || $('world')).focus({
                preventScroll: true
            });
            onClose?.(v);
        },
        actions (...a) {
            foot.hidden = !a.length;
            foot.replaceChildren(...a);
        },
        focus (e) {
            (e || boxEl).focus({
                preventScroll: true
            });
        }
    };
    (parent?.layer || $('world')).inert = true;
    if (cancel) {
        let x = btn('×', ()=>d.close());
        x.setAttribute('aria-label', 'Close');
        head.append(x);
    }
    $('layers').append(layer);
    dialogs.push(d);
    d.focus();
    return d;
}

function ask(title1, content, options = [
    [
        'ok',
        'OK'
    ]
], config = {}) {
    return new Promise((resolve)=>{
        let d = dialog(config.name || 'message', title1, {
            ...config,
            onClose: resolve
        }), a = options.map(([k, l, disabled, ico])=>btn(l, ()=>d.close(k), {
                icon: ico,
                disabled,
                act: k || 'cancel',
                cls: k && k !== 'stay' ? 'primary' : ''
            }));
        d.body.append(content);
        if (config.list) d.body.append(stack(...a));
        else d.actions(...a);
        let i = config.focus !== undefined ? config.focus : config.cancel === false ? -1 : a.findIndex((b)=>!b.disabled);
        d.focus(a[i]);
        if (config.safe) d.safe = a[i];
    });
}
const message = (t, s)=>ask(t, s, undefined, {
        safe: true
    }), confirmAct = async (t, s, label1 = 'Confirm', name = 'confirm')=>await ask(t, s, [
        [
            null,
            'Cancel'
        ],
        [
            'yes',
            label1
        ]
    ], {
        name
    }) === 'yes', closeBtn = (d, text = 'Close')=>btn(text, ()=>d.close()), inspectPanel = (k, t, wide = false)=>{
    let d = dialog(k, t, {
        wide
    }), b = closeBtn(d);
    d.actions(b);
    d.focus(b);
    return d;
};

function dialogKey(e, d, k) {
    let a = focusables(d), v = document.activeElement;
    if (k === 'tab') {
        e.preventDefault();
        let i = a.indexOf(v), n = a.length;
        if (n) a[(i + (e.shiftKey ? -1 : 1) + n + (i < 0 && e.shiftKey ? 1 : 0)) % n].focus();
        return;
    }
    if (k === 'escape') {
        e.preventDefault();
        if (!e.repeat) d.close();
        return;
    }
    if (v?.matches('input,textarea,select,[contenteditable]')) return;
    if ((k === 'enter' || k === ' ') && v?.matches('button,summary')) {
        if (e.repeat) e.preventDefault();
        return;
    }
    if (e.repeat) return;
    if (k === 'enter' && d.safe) {
        e.preventDefault();
        d.safe.click();
    }
    if (({
        map: 'm',
        journal: 'j',
        bestiary: 'b'
    })[d.name] === k) d.close();
    else if (d.name === 'sheet') d.switch(k);
}
const identity = (c)=>`${cap(c.race)} ${classes[c.cls]} ${c.lvl}`, hpText = (c)=>c.dead ? c.lost ? 'Lost' : 'Dead' : `${c.hp}/${c.maxhp} HP${!able(c) ? ' · Unconscious' : ''}${c.poison ? ' · Venom' : ''}`, abilText = (c)=>stats.map((k)=>k.toUpperCase() + ' ' + (k === 'str' && c.strx ? '18/' + (c.strx === 100 ? '00' : c.strx) : c[k])).join(' · '), bon = (n)=>n >= 0 ? '+' + n : String(n);

function heroCard(c, actions = []) {
    return div('panel', row(portrait(figForChar(c), 65), div('flex', strong(c.name), div('', identity(c) + ' · ' + hpText(c) + ' · AC ' + sheetStats(c).ac), smallText(abilText(c)))), div('row', ...actions));
}
let drawerSignature = '';

function drawer(force = false) {
    if (!G) return;
    let a = $('party'), sig = JSON.stringify(party());
    if (!force && drawerSignature === sig) return;
    drawerSignature = sig;
    a.replaceChildren();
    party().forEach((c, i)=>{
        let hp = el('progress');
        hp.max = c.maxhp;
        hp.value = Math.max(0, c.hp);
        let copies = slots(c).map((n, l)=>{
            let count = entries(c.mem).reduce((v, [k, b])=>v + (SPELLS[k].lvl === l + 1 ? b : 0), 0);
            return l + 1 + ' ' + '●'.repeat(count) + '○'.repeat(Math.max(0, n - count));
        }).join(' ');
        a.append(btn(row(portrait(figForChar(c), 48), div('flex', strong(`${i + 1} ${c.name}${ready(c) ? ' ↑' : ''}`), div('', identity(c) + ' · AC ' + sheetStats(c).ac), hp, div(able(c) ? '' : 'bad', hpText(c)), div('spell', copies), smallText([
            c.cls === 'P' ? (c.layUsed ? '○' : '◆') + ' Hands' : '',
            c.fx.armor ? 'Armor ' + c.fx.armor : '',
            c.fx.strength ? 'Strength' : ''
        ].filter(Boolean).join(' · ')))), ()=>sheet(i)));
    });
    a.append(smallText('Rest restores slots and daily powers. ↑ Ready for training.'));
}

function toggleParty() {
    let a = $('party');
    a.hidden = !a.hidden;
    try {
        persist({
            'emberfall.party': a.hidden ? '0' : '1'
        });
    } catch  {}
    drawer();
}

function createDialog(update) {
    let d = dialog('create', 'Create an Adventurer'), race = 'human', cls = 'F', align = 'NG', color = '#ab5936', name = el('input'), spec = 'longsword', foe = 'goblin', s = scores(race, cls);
    name.placeholder = 'Name';
    name.maxLength = 20;
    let create = btn('Recruit', ()=>{
        if (!name.value.trim()) return;
        let c = build();
        G.roster.push(c);
        G.gold += roll(money[cls]) * 10;
        startKit(c, true);
        d.close();
        update();
    }, {
        cls: 'primary'
    });
    name.oninput = ()=>create.disabled = !name.value.trim();
    name.oninput();

    function build() {
        let c = makeHero(name.value.trim(), race, cls, align, color, s);
        if (cls === 'F') c.spec = spec;
        if (cls === 'R') c.foe = foe;
        return c;
    }

    function draw() {
        let c = build(), field = (l, a)=>el('label', '', l, a), opts = (a)=>Object.fromEntries(a.map((k)=>[
                    k,
                    cap(k)
                ]));
        d.body.replaceChildren(stack(row(name, btn('Suggest', ()=>{
            name.value = races[race][5];
            name.oninput();
        })), row(field('Race', select(opts(keys(races)), race, (v)=>{
            race = v;
            cls = 'F';
            reroll();
        })), field('Class', select(Object.fromEntries([
            ...races[race][0]
        ].map((k)=>[
                k,
                classes[k]
            ])), cls, (v)=>{
            cls = v;
            reroll();
        })), field('Alignment', select(opts(aligns(cls)), align, (v)=>align = v))), cls === 'F' ? field('Specialization', select(Object.fromEntries(keys(CORE).filter((k)=>CORE[k].base === k && CORE[k].t === 'w' && usable(c, CORE[k])).map((k)=>[
                k,
                label(k)
            ])), spec, (v)=>spec = v)) : cls === 'R' ? field('Species enemy', select(opts(foes), foe, (v)=>foe = v)) : '', row(...[
            '#ab5936',
            '#c59c41',
            '#5c974f',
            '#517ab3',
            '#8644a9',
            '#94343f'
        ].map((v)=>{
            let b = btn(color === v ? '◆' : ' ', ()=>{
                color = v;
                draw();
            }, {
                title: v
            });
            b.style.background = v;
            return b;
        })), heroCard(c), btn('Reroll abilities', reroll), smallText('Recruits contribute gold and buy their own basic equipment.')));
    }

    function reroll() {
        s = scores(race, cls);
        align = aligns(cls)[0];
        spec = 'longsword';
        draw();
    }
    draw();
    d.actions(closeBtn(d, 'Cancel'), create);
    d.focus(name);
}

function rosterUI(parent, inn = false) {
    let update = ()=>{
        let a = stack(), b = stack(), members = party(), refresh = ()=>{
            update();
            if (inn) hud();
        };
        for (let c of G.roster.filter((c)=>!members.includes(c)))a.append(heroCard(c, [
            btn('Add', ()=>{
                G.party.push(c.id);
                refresh();
            }, {
                act: 'add',
                disabled: members.length === 6,
                cls: 'primary'
            }),
            btn('Export', ()=>exportUI(heroFile([
                    c
                ]))),
            btn('Delete', async ()=>{
                if (await confirmAct('Delete ' + c.name + '?', 'This will remove the hero and their pack.', 'Delete')) {
                    G.roster.splice(G.roster.indexOf(c), 1);
                    refresh();
                }
            })
        ]));
        members.forEach((c, i)=>b.append(heroCard(c, [
                btn('Move earlier', ()=>{
                    swap(i, i - 1);
                    refresh();
                }, {
                    disabled: !i
                }),
                btn('Remove', ()=>{
                    G.party.splice(i, 1);
                    refresh();
                }),
                btn('Export', ()=>exportUI(heroFile([
                        c
                    ])))
            ])));
        let actions = div('actions', btn('Create Hero', ()=>createDialog(refresh)), btn('Import Heroes', ()=>importUI('heroes', refresh)), btn('Export Company', ()=>exportUI(heroFile(party())), {
            disabled: !members.length
        }), ...inn ? [
            btn('Rest', async ()=>{
                await restDialog(true);
                if (topPanel() === parent) refresh();
            }, {disabled: !active().length}),
            btn('Save', ()=>slotUI(true), {disabled: !active().length}),
            btn('Leave', ()=>parent.close('leave'), {
                disabled: !active().length,
                cls: 'primary'
            })
        ] : [
            btn('Back', ()=>chooseAdventure()),
            btn('Begin Adventure', begin, {
                act: 'begin',
                disabled: !active().length,
                cls: 'primary'
            })
        ]);
        let content = div('cols', div('', heading('Waiting roster'), a), div('', heading(`Marching order · ${members.length}/6`), b));
        if (inn) {
            parent.body.replaceChildren(heading('Purse · ' + G.gold + ' gp'), actions, content);
            parent.cancel = !!active().length;
            let close = parent.box.querySelector('header button');
            close.disabled = !parent.cancel;
            if (!parent.cancel) parent.body.prepend(ptext('Add a conscious marcher before leaving the inn.', 'gold')); 
        } else parent.replaceChildren(div('row spread', el('h2', '', 'Assemble Your Company'), strong(mod().name + ' · ' + G.gold + ' gp')), div('scroll', content), actions);
    };
    update();
}

function swap(i, j) {
    [G.party[i], G.party[j]] = [
        G.party[j],
        G.party[i]
    ];
}

function describe(o) {
    return [
        o.desc,
        o.dmg ? o.dmg + ' / ' + o.dmgL + ' · speed ' + o.speed : '',
        o.t === 'a' ? 'AC ' + (o.ac - (o.bonus || 0)) : '',
        o.t === 's' ? `AC −${1 + (o.bonus || 0)}` : '',
        o.two ? 'Two-handed' : '',
        o.silver ? 'Silver' : '',
        o.rof ? `${o.rof} shot${o.rof === 1 ? '' : 's'} · bands ${o.range.map(n=>n*3).join('/')} squares` : '',
        o.vs ? entries(o.vs).map(([k,v])=>`${bon(v)} vs ${k}`).join(', ') : '',
        o.slay ? entries(o.slay).map(([k,v])=>`×${v} vs ${k}`).join(', ') : '',
        o.extra?.join(' '),
        o.use?.dice ? 'Heal ' + o.use.dice : o.use?.k === 'antidote' ? 'Remove poison' : '',
        o.use?.fx,
        o.use?.spells?.map((k)=>SPELLS[k].name).join(', '),
        o.ward ? 'Ward: ' + o.ward : '',
        o.fx ? entries(o.fx).map(([k, v])=>k + ' ' + (dict(v) ? JSON.stringify(v) : v)).join(' · ') : '',
        o.special
    ].filter(Boolean).join(' · ');
}

function actionSpells(c, o) {
    if (!o.use?.spells || !usable(c,o)) return [];
    return o.use.spells;
}

function sheetCast(c, k, t, i = -1) {
    if (!able(c) || !outside.includes(k) || !canApply(k, t) || i < 0 && !c.mem[k]) return false;
    let l = casterLevel(c), o = i >= 0 ? item(c.inv[i]) : null;
    if (o) {
        if (!usable(c, o)) return false;
        let power = o.use?.k;
        if (power === 'cast' ? !o.use.camp || !actionSpells(c,o).includes(k)
            : power === 'heal' ? k !== 'curelight' : power !== 'antidote' || k !== 'neutralize') return false;
        l = o.use?.lvl || l;
        spend(c, i);
    } else {
        c.mem[k]--;
        if (failure(c) && die(100) <= failure(c)) {
            log(c.name + '’s prayer fails.', 'bad');
            return true;
        }
    }
    let result = restore(k, t, l, o?.use?.dice);
    log(`${c.name} → ${t.name} · ${o?.name || SPELLS[k].name}: ${result}`, 'spell');
    return true;
}

function sheet(idx) {
    if (!party()[idx]) return;
    let d = inspectPanel('sheet', 'Character', true);

    function draw(keep = false) {
        let y = keep ? d.body.scrollTop : 0, c = party()[idx], v = sheetStats(c), f = v.f, edit = !Combat.active, refresh = ()=>{
            draw(true);
            hud();
        }, a = stack(), b = stack();
        d.label.textContent = c.name;
        d.box.dataset.hero = c.id;
        d.box.setAttribute('aria-label', c.name);
        d.box.querySelector('[role=status]')?.remove();
        let info = [
            `XP ${c.xp.toLocaleString()} / ${XP[c.cls][c.lvl]?.toLocaleString() || 'Maximum'} ${ready(c) ? '· Ready to train' : ''}`,
            `THAC0 ${v.thac0} · AC ${v.ac} · MV ${v.mv}`,
            `${v.w.name}: ${bon(v.melee)} hit · ${v.w.dmg}${bon(v.damage)} · ${v.apr % 1 ? v.apr * 2 + '/2' : v.apr} attacks`,
            v.r.t ? v.r.name + ' · ' + bon(v.missile) + ' hit · ' + v.r.rof + ' shots' : '',
            `STR ${v.str}: ${bon(v.hit)} hit / ${bon(v.dmg)} damage · DEX ${bon(v.dexHit)} missiles / ${bon(-v.def)} AC · CON ${bon(conBonus(c))} HP`,
            `INT ${clamp(c.int * 5, 10, 95)}% learn · WIS ${bon(mental(c))} mind · CHA ${bon(Math.floor((c.cha - 10) / 2))} reaction`,
            `Death / wand / stone / breath / spell: ${saves(c).join(' / ')}`,
            c.cls === 'F' ? 'Specialist: ' + label(c.spec) + (c.spec === v.w.base ? ' · +1 hit, +2 damage, +½ attack' : ' · inactive') : c.cls === 'P' ? `Lay on Hands · Battle only · ${c.layUsed ? 'Spent' : 'Ready'} · ${c.lvl * 2} HP\nAura vs evil · +2 saves` : c.cls === 'R' ? `Foe: ${c.foe} +4 hit / +${c.lvl} damage · Off-hand ${v.off ? 'ready' : 'inactive'}` : c.cls === 'T' ? skills(c).map((x, i)=>skillNames[i] + ' ' + x + '%').join(' · ') + ` · Backstab ×${Math.min(5, 2 + Math.floor((c.lvl - 1) / 4))}` : c.cls === 'C' ? failure(c) + '% prayer failure' : 'Wizard spellbook',
            turnLevel(c) > 0 ? 'Turn undead as level ' + turnLevel(c) : '',
            small(c) ? 'Short folk · magic save bonus ' + Math.floor(c.con / 3.5) : c.race.includes('elf') ? 'Keen sight · Sleep resistance ' + (c.race === 'elf' ? 90 : 30) + '%' : '',
            c.race === 'elf' ? 'Short / long sword and bow +1 · Resists ghoul paralysis' : c.race === 'halfling' ? 'Sling and thrown attacks +1' : ['gnome','dwarf'].includes(c.race) ? '+1 vs orcs, goblins and kobolds · large foes −4 to hit' : '',
            c.fx.armor ? `Armor field: ${c.fx.armor} damage remaining` : '',
            c.fx.strength ? `Strength until ${clock(c.fx.strength)}` : '',
            c.poison ? 'Venom due: ' + clock(c.poison.due) : ''
        ].filter(Boolean).join('\n');
        a.append(heroCard(c), div('panel', info));
        async function target(k, i = -1) {
            let o = i >= 0 ? item(c.inv[i]) : SPELLS[k], id = await ask(o.name, 'Choose a recipient.', [
                ...party().map((t)=>[
                        t.id,
                        t.name + ' · ' + hpText(t),
                        !canApply(k, t)
                    ]),
                [
                    null,
                    'Cancel'
                ]
            ], {
                list: true
            });
            if (id && sheetCast(c, k, hero(id), i)) {
                refresh();
                let feedback = div('spell', $('log').lastElementChild.textContent);
                feedback.setAttribute('role', 'status');
                d.box.querySelector('header').after(feedback);
                feedback.style.padding = '6px 18px';
                setTimeout(()=>feedback.remove(), 3500);
            }
        }
        if (slots(c).length) {
            a.append(heading('Spells'), smallText('Known · choose copies for next rest. Ready copies can be cast now.'));
            let s = slots(c);
            s.forEach((n, j)=>{
                a.append(strong(`Level ${j + 1} · ${prepared(c, j + 1)}/${n} chosen`));
                for (let k of known(c).filter((k)=>SPELLS[k].lvl === j + 1).sort(spellSort)){
                    let o = SPELLS[k], ready1 = c.mem[k] || 0;
                    let line = row(div('flex', o.name, div('dim', `${ready1} ready · ${outside.includes(k) ? revives.includes(k) ? 'Sheet only' : 'Sheet / Battle' : k === 'knock' ? 'Door only' : 'Battle only'}`)), String(c.prep[k] || 0));
                    if (edit) {
                        line.append(btn('−', ()=>{
                            if (!--c.prep[k]) delete c.prep[k];
                            refresh();
                        }, {
                            disabled: !c.prep[k]
                        }), btn('+', ()=>{
                            c.prep[k] = (c.prep[k] || 0) + 1;
                            refresh();
                        }, {
                            disabled: prepared(c, j + 1) >= n
                        }));
                        if (outside.includes(k)) line.append(btn('Cast', ()=>target(k), {
                            disabled: !ready1 || !able(c) || !party().some((t)=>canApply(k, t))
                        }));
                    }
                    a.append(line);
                }
            });
        }
        b.append(heading('Equipment'));
        for (let [k, id] of entries(c.eq))if (id) b.append(row(div('flex', strong(cap(k) + ' · ' + label(id)), div('dim', describe(item(id)))), edit && btn('Remove', ()=>{
            unequip(c, k);
            refresh();
        })));
        b.append(heading('Pack · ' + c.inv.length));
        c.inv.forEach((id, i)=>{
            let o = item(id), actions = row();
            if (edit) {
                if (slotOf(o)) actions.append(btn('Equip', ()=>{
                    equip(c, i);
                    refresh();
                }, {
                    disabled: !usable(c, o) || o.t === 's' && v.w.two
                }));
                if (o.use?.k === 'heal' || o.use?.k === 'antidote') actions.append(btn('Use', ()=>target(o.use.k === 'heal' ? 'curelight' : 'neutralize', i), {
                    disabled: !able(c) || !usable(c,o) || !party().some(t=>canApply(o.use.k==='heal'?'curelight':'neutralize',t))
                }));
                if (o.use?.camp) for (let k of actionSpells(c, o).filter((k)=>outside.includes(k)))actions.append(btn('Use ' + SPELLS[k].name, ()=>target(k, i), {
                    disabled: !able(c)
                }));
                if (o.t === 'k') actions.append(btn('Read', ()=>{
                    c[o.stat]++;
                    spend(c, i);
                    refresh();
                }, {
                    disabled: c[o.stat] >= 18 || !able(c)
                }));
                let k = id.split(':')[1];
                if (c.cls === 'M' && SPELLS[k]?.type === 'M') actions.append(btn('Learn', async ()=>{
                    spend(c, i);
                    let success = die(100) <= clamp(c.int * 5, 10, 95);
                    if (success) c.book.push(k);
                    refresh();
                    await message('Spellbook', success ? 'Spell learned.' : 'The scroll crumbles. You failed to learn the spell.');
                }, {
                    disabled: c.book.includes(k) || !able(c)
                }));
                actions.append(btn('Give', async ()=>{
                    let t = await ask('Give ' + label(id), 'Choose a companion.', party().filter((t)=>t !== c).map((t)=>[
                            t.id,
                            t.name
                        ]), {
                        list: true
                    });
                    if (t) {
                        hero(t).inv.push(c.inv.splice(i, 1)[0]);
                        refresh();
                    }
                }, {
                    disabled: party().length < 2
                }));
                if (o.t !== 'q') actions.append(btn('Drop', ()=>{
                    ((G.ground[G.map] ??= {})[here()] ??= []).push(c.inv.splice(i, 1)[0]);
                    refresh();
                    rebuild();
                }));
            }
            b.append(div('panel', label(id), div('dim', describe(o)), actions));
        });
        let pile = ground();
        if (pile?.length) {
            b.append(heading('On this square'));
            pile.forEach((id, i)=>b.append(row(label(id), edit && btn('Take', ()=>{
                    c.inv.push(pile.splice(i, 1)[0]);
                    if (!pile.length) delete G.ground[G.map][here()];
                    refresh();
                    rebuild();
                }))));
        }
        if (edit) b.append(row(btn('Move earlier', ()=>{
            swap(idx, --idx);
            refresh();
        }, {
            disabled: !idx
        }), btn('Move later', ()=>{
            swap(idx, ++idx);
            refresh();
        }, {
            disabled: idx === G.party.length - 1
        }), btn('Export Hero', ()=>exportUI(heroFile([
                c
            ])))));
        d.body.replaceChildren(div('cols', a, b));
        d.body.scrollTop = y;
    }
    d.switch = (k)=>{
        let j = k === 'arrowright' ? (idx + 1) % G.party.length : k === 'arrowleft' ? (idx + G.party.length - 1) % G.party.length : Number(k) - 1;
        if (party()[j]) {
            idx = j;
            draw();
        }
    };
    d.foot.prepend(btn('Previous', ()=>d.switch('arrowleft')), btn('Next', ()=>d.switch('arrowright')));
    draw();
}

function shop(title1, stock) {
    let d = inspectPanel('shop', title1, true), c = active()[0], sell = false;

    function draw() {
        let y = d.body.scrollTop;
        d.body.replaceChildren(row(select(Object.fromEntries(party().map((o)=>[
                o.id,
                o.name
            ])), c.id, (id)=>{
            c = hero(id);
            draw();
        }), strong(G.gold + ' gp'), btn(sell ? 'Buy stock' : 'Sell pack items', ()=>{
            sell = !sell;
            draw();
        })));
        (sell ? c.inv : stock).forEach((id, i)=>{
            let o = item(id);
            if (o.t === 'q') return;
            let price = sell && o.t !== 'v' ? Math.floor(o.price / 2) : o.price;
            d.body.append(div('panel row', div('flex', strong(label(id)), !usable(c, o) ? ' · Unusable' : '', div('dim', describe(o))), btn(`${sell ? 'Sell' : 'Buy'} · ${price} gp`, ()=>{
                if (sell) c.inv.splice(i, 1);
                else {
                    c.inv.push(id);
                    let k = o.t==='g' && c.eq.ring1 ? 'ring2' : slotOf(o);
                    if (k && !c.eq[k]) equip(c, c.inv.length - 1);
                }
                G.gold += sell ? price : -price;
                hud();
                draw();
            }, {
                disabled: !sell && price > G.gold
            })));
        });
        d.body.scrollTop = y;
    }
    draw();
}

function clinic(title1, training = false) {
    let d = inspectPanel(training ? 'training' : 'temple', title1);

    function draw() {
        d.body.replaceChildren(heading(G.gold + ' gp'));
        for (let c of party()){
            let a = row();
            if (training) {
                let price = c.lvl * 100;
                a.append(btn(ready(c) ? 'Train · ' + price + ' gp' : 'Not ready', async ()=>{
                    let spell;
                    if (c.cls === 'M') {
                        let b = known({
                            ...c,
                            lvl: c.lvl + 1
                        }, true).filter((k)=>!c.book.includes(k));
                        if (b.length) {
                            spell = await ask('Study a spell', 'One new spell for your book.', b.map((k)=>[
                                    k,
                                    SPELLS[k].name
                                ]), {
                                list: true
                            });
                            if (!spell) return;
                        }
                    }
                    G.gold -= price;
                    levelUp(c, spell);
                    log(c.name + ' advanced to level ' + c.lvl, 'good');
                    hud();
                    draw();
                }, {
                    disabled: !ready(c) || price > G.gold
                }));
            } else for (let [k, price] of entries({
                curelight: 20,
                cureserious: 60,
                neutralize: 80,
                raisedead: 400
            }))if (canApply(k, c)) a.append(btn(SPELLS[k].name + ' · ' + price + ' gp', ()=>{
                G.gold -= price;
                let s = restore(k, c, 10);
                log(c.name + ' · ' + s, 'good');
                draw();
                hud();
                message(c.name, s);
            }, {
                disabled: G.gold < price
            }));
            d.body.append(heroCard(c, [
                a
            ]));
        }
    }
    draw();
}

function help() {
    let d = inspectPanel('help', 'How to Play');
    d.body.append(...[
        [
            'The company',
            'Select up to six heroes. Your first three standing adventurers form the front rank. Bump the hall door to accept or report work. Look for the inn to rest or recruit.'
        ],
        [
            'On foot',
            'W/S or ↑/↓ forward and back; A/D or ←/→ turn; Q/E sidestep. Walk forward into a service or gate. F searches for secrets and traps (10 minutes). Use the pad button for touch controls. R opens camp.'
        ],
        [
            'Records',
            'P party · 1–6 character sheets · ←/→ switch hero · M map · J journal · B bestiary · Esc menu or cancel. Tab and Shift+Tab move between choices. Enter or Space activates a focused button. A required encounter waits for your choice. Press M, J or B again to close its panel.'
        ],
        [
            'Wilderness',
            'WASD or arrows move north, west, south, east. Q E Z C diagonals. Tap the landscape to step. Visit with Enter or Space. Each tile is one mile. Rest after ten hours. Seek a shrine to camp safely.'
        ],
        [
            'Surprise',
            'A surprised side loses the first round. Scouts, listening at doors and traveling light help. If unseen you may retreat or attack first.'
        ],
        [
            'Battle',
            'Step on board axes with WASD/arrows, or tap blue tiles. Strike by stepping into a foe, clicking it or using Attack. Adjacent foes prevent shooting and strike if you withdraw. C Cast · U Use · T Turn · H Hide · L Hands · B Bandage · F flee at an edge. Space/Enter ends the turn. Q starts/stops Auto. Drag to pan, +/− zoom, 0 fit. Cycle speed for fast or instant actions.'
        ],
        [
            'Aiming',
            'Tab / Shift+Tab cycles targets; arrows or WASD move the cursor. Enter or Space confirms; Esc or right-click cancels. Tap once to preview and again to commit. Blasts can hit companions. Auto uses weapons, never spells or items. Stop Auto returns control at the next player decision.'
        ],
        [
            'Recovery and training',
            'Lower AC and THAC0 are better. A hit breaks concentration for the round. Choose spells with +/− on a sheet; rest to ready them. At 0 HP a hero falls; −10 means death. Use Bandage beside a fallen ally to stop bleeding. Victory stabilizes living casualties at 0. A temple can try to raise the dead. ↑ marks heroes ready to train at 100 gp per current level.'
        ],
        [
            'Camping',
            'Rest once saves your cures. Rest until healed uses ready healing spells before each attempt. An interruption spends those copies but does not restore spells or Lay on Hands. Venom can kill during rest. Inns cost 1 gp per marcher for 3 HP; an eight-hour camp normally restores 1 HP. Only a completed rest renews daily powers.'
        ],
        [
            'Journeys and files',
            'Save in Menu. Travel between modules from a safe town; existing progress stays. Export your company (not gold), campaign, or whole journey. Open Library on another device and import the JSON file. Save slots are local to this browser.'
        ]
    ].flatMap(([n, s])=>[
            heading(n),
            ptext(s)
        ]));
}

function menu() {
    let d = inspectPanel('menu', 'Journey · ' + X.map.name), a = div('menuGrid'), resume = btn('Resume', ()=>d.close(), {
        act: 'resume',
        icon: 'continue',
        cls: 'primary'
    });
    d.actions();
    a.append(resume);
    for (let [s, ico, fn] of [
        [
            'Map',
            'map',
            showMap
        ],
        [
            'Journal',
            'journal',
            journalUI
        ],
        [
            'Bestiary',
            'bestiary',
            bestiaryUI
        ],
        [
            'Touch Controls',
            'pad',
            null
        ],
        [
            'Save',
            'save',
            ()=>slotUI(true)
        ],
        [
            'Load',
            'load',
            ()=>slotUI(false)
        ],
        [
            'Campaign',
            'new',
            travelUI
        ],
        [
            'Export',
            'library',
            exportMenu
        ],
        [
            'How to Play',
            'help',
            help
        ],
        [
            'Quit to Title',
            'back',
            async ()=>{
                if (await confirmAct('Quit to Title?', 'Unsaved changes since the last checkpoint will be lost.', 'Quit')) title();
            }
        ]
    ]){
        let b = btn(s + (fn ? '' : ' · ' + padMode), ()=>{
            if (!fn) {
                cyclePad();
                b.lastChild.textContent = s + ' · ' + padMode;
                return;
            }
            d.close();
            fn();
        }, {
            icon: ico,
            disabled: s === 'Campaign' && !X.map.safe,
            title: s === 'Campaign' ? 'Safe town only' : ''
        });
        a.append(b);
    }
    d.body.append(ptext(clock(G.time), 'gold'), a);
    d.focus(resume);
}
