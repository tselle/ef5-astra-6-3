function exportUI(f) {
    if (!f) return message('Export', 'No file available.');
    let d = inspectPanel('export', 'Export · ' + cap(f.kind)), text = JSON.stringify(f, null, 2), name = (f.id || f.heroes?.[0]?.name || 'journey').toLowerCase().replace(/[^a-z0-9-]/g, '-') + '.' + f.kind + '.json', out = el('textarea');
    out.value = text;
    out.readOnly = true;
    out.hidden = true;
    d.body.append(ptext(name + ' · ' + Math.ceil(new Blob([
        text
    ]).size / 1024) + ' KB'), row(btn('Download', ()=>{
        let a = el('a');
        a.href = URL.createObjectURL(new Blob([
            text
        ], {
            type: 'application/json'
        }));
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href), 20000);
    }, {
        cls: 'primary',
        icon: 'save'
    }), btn('Copy text', async (e, b)=>{
        try {
            await navigator.clipboard.writeText(text);
            b.textContent = 'Copied';
        } catch  {
            out.hidden = false;
            out.focus();
            out.select();
        }
    })), out);
}

function exportMenu() {
    let d = inspectPanel('export', 'Take your journey home');
    d.body.append(stack(btn('Company', ()=>exportUI(Emberfall.exportHeroes())), btn('Campaign', ()=>exportUI(Emberfall.exportCampaign(owner[G.module]))), btn('This journey', ()=>exportUI(exportSave()))));
}

async function removePack(id, update) {
    let slots = readSlots().filter((s)=>s.game?.packs?.[id]).map((s)=>s.key);
    if (!await confirmAct('Remove ' + (PACKS[id]?.title || id) + '?', `Its tab will disappear.${slots.length ? ' Saves using this campaign: ' + slots.join(', ') + '. Reimport the same file to resume.' : ''}`, 'Remove')) return;
    try {
        persist({
            [storeKey + id]: null
        });
        if (!G?.packs?.[id]) uninstall(id);
        delete badPacks[id];
        update();
    } catch (e) {
        message('Storage', e.message);
    }
}

function importUI(expected = null, update = null, library = false) {
    let d = inspectPanel('library', library ? 'Library' : 'Import ' + (expected || 'file')), text = el('textarea'), file = el('input'), listing = stack();
    file.type = 'file';
    file.accept = '.json,application/json,text/plain';
    file.hidden = true;
    text.placeholder = 'Paste Emberfall JSON here or drop a file…';
    d.body.append(stack(row(btn('Choose File', ()=>file.click(), {
        icon: 'load'
    }), btn('Inspect Text', ()=>review(text.value), {
        icon: 'search'
    })), file, text, listing));
    file.onchange = ()=>read(file.files[0]);

    function read(f) {
        if (!f) return;
        if (f.size > 5242880) return message('File too large', 'The largest accepted file is 5 MB.');
        f.text().then((v)=>{
            if (topPanel() === d) review(v);
        }).catch(()=>message('Import', 'Cannot read this file.'));
    }
    d.layer.ondragover = (e)=>e.preventDefault();
    d.layer.ondrop = (e)=>{
        e.preventDefault();
        read(e.dataTransfer.files[0]);
    };

    function draw() {
        listing.replaceChildren();
        if (!library) return;
        listing.append(heading('Imported campaigns'));
        let all = vals(PACKS).filter((p)=>!p.builtIn);
        if (!all.length) listing.append(smallText('No imports yet. Bring heroes, a campaign or a whole save from another browser.'));
        for (let p of all)listing.append(div('panel', heading(p.title), ptext(`${p.file.author || 'Unsigned'} · ${p.order.length} adventures · ${keys(p.file.maps).length} areas · ${Math.ceil(JSON.stringify(p.file).length / 1024)} KB`), row(btn('Play', ()=>{
            d.close();
            chooseAdventure(p.id);
        }), btn('Export', ()=>exportUI(p.file)), btn('Remove', ()=>removePack(p.id, draw)))));
        for (let [id, s] of entries(badPacks))listing.append(row(ptext(id + ' · ' + s, 'bad'), btn('Remove', ()=>removePack(id, draw))));
    }
    draw();

    async function review(t) {
        let v = checkFile(t), f = v.file;
        if (!v.ok) {
            await message('Cannot import', v.errors.join('\n'));
            if (v.kind === 'save' && v.errors.some((s)=>s.startsWith('needs:')) && await confirmAct('Bring only the heroes?', 'The world cannot be restored. Try importing the company without its quest items.', 'Bring heroes')) return review(JSON.stringify(heroFile(f.game.roster.filter((c)=>f.game.party.includes(c.id)), f.game)));
            return;
        }
        if (expected && expected !== f.kind) return message('Wrong file', 'Choose an Emberfall ' + expected + ' file.');
        let summary = stack(ptext(v.summary), ptext(v.notes.join('\n'), 'gold'));
        if (f.heroes) for (let c of f.heroes)summary.append(row(portrait(figForChar(c), 52), ptext(vals(c.eq).map((k)=>item(k).name || f.defs?.items?.[k]?.name || k).join(', '))));
        let opts = [
            [
                null,
                'Cancel'
            ],
            [
                'skip',
                'Import'
            ]
        ];
        if (f.kind === 'campaign' && PACKS[f.id]) {
            let p = PACKS[f.id];
            if (!p.builtIn && p.print === printOf(f)) return message('Already installed', p.title);
            opts = [
                [
                    null,
                    'Cancel'
                ],
                [
                    'copy',
                    'Keep both'
                ]
            ];
            if (!p.builtIn) opts.push([
                'replace',
                'Replace ' + p.title
            ]);
        }
        if (f.heroes && G?.roster.some((c)=>f.heroes.some((o)=>o.uid === c.uid))) opts = [
            [
                null,
                'Cancel'
            ],
            [
                'replace',
                'Replace matching heroes'
            ],
            [
                'copy',
                'Add copies'
            ],
            [
                'skip',
                'Skip matches'
            ]
        ];
        if (f.kind === 'save') opts = [
            [
                null,
                'Cancel'
            ],
            [
                'now',
                'Play now'
            ],
            ...[
                '1',
                '2',
                '3'
            ].map((k)=>[
                    k,
                    'Slot ' + k
                ])
        ];
        let a = await ask('Import ' + f.kind + '?', summary, opts);
        if (!a) return;
        let slot = /^[123]$/.test(a) ? a : null;
        if (slot && loadText(saveKey + slot) && !await confirmAct('Overwrite slot ' + slot + '?', 'This replaces the saved journey.', 'Overwrite')) return;
        let r = applyFile(t, {
            conflict: a,
            slot
        });
        if (!r.ok) return message('Cannot import', r.errors.join('\n'));
        if (f.kind === 'save' && !slot) return;
        d.close();
        if (update) update(r.ids);
        else if (f.kind === 'campaign') chooseAdventure(r.ids[0] || f.id);
        else if (f.kind === 'heroes') chooseAdventure();
        else title();
        await message('Import complete', v.summary);
    }
}

function slotUI(saving = false) {
    let d = inspectPanel(saving ? 'save' : 'load', saving ? 'Save Game' : 'Load Game');
    for (let s of readSlots()){
        if (saving && s.key === 'auto') continue;
        let g = s.game, m = g?.meta;
        if (g && !m) m = {
            leader:g.roster.find(c=>c.id===g.party[0])?.name || 'Company',
            lvl:avg(g), where:MAPS[g.map]?.name || g.map, when:clock(g.time),
            mod:MODULES[g.module]?.name || g.module, saved:'Earlier journey'
        };
        let a = div('panel', heading(s.key === 'auto' ? 'Autosave' : 'Slot ' + s.key), ptext(m ? `${m.leader} · Level ${m.lvl} · ${m.where}\n${m.mod} · ${m.when}\n${m.saved}` : s.exists ? 'Unreadable save' : 'Empty', 'dim'));
        a.append(row(btn(saving ? 'Save' : 'Load', async ()=>{
            if (saving) {
                if (s.exists && !await confirmAct('Overwrite slot ' + s.key + '?', 'The previous journey in this slot will be replaced.', 'Overwrite')) return;
                if (save(s.key)) {
                    d.close();
                    message('Saved', 'Journey saved in slot ' + s.key + '.');
                }
            } else loadSlot(g);
        }, {
            disabled: !saving && !g,
            cls: 'primary'
        }), g && btn('Export', ()=>exportUI(exportSave(s.key)))));
        d.body.append(a);
    }
}
