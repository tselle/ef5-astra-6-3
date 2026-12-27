function resolveGroup(mons) {
    return mons.flatMap(([id, n])=>range(clamp(roll(n), 1, 40)).map((i)=>{
            let f = clone(MONSTERS[id].fig);
            f.variant = i;
            return {
                id,
                f
            };
        }));
}

function sight(id) {
    return G.bestiary[id] ??= {
        seen: G.time,
        fought: 0,
        slain: 0
    };
}

function encounterCards(group) {
    let a = row();
    for (let id of new Set(group.map((v)=>v.id))){
        let m = MONSTERS[id], record = sight(id), members = group.filter(o=>o.id===id);
        // A stationary band can already have been glimpsed during this step.
        let fresh = record.seen===G.time && !record.fought;
        a.append(row(portrait(members[0].f, 47), div('flex', strong(m.name + ' ×' + members.length), div('tag', (fresh ? 'New · ' : '') + m.fig.shape))));
    }
    return a;
}

function bestiaryUI() {
    let list = entries(G.bestiary).filter(([k])=>own(MONSTERS, k)), d = inspectPanel('bestiary', `Bestiary · ${list.length} / ${keys(MONSTERS).length}`, true);
    if (!list.length) d.body.append('No creatures encountered yet.');
    for (let [k, b] of list){
        let m = MONSTERS[k];
        d.body.append(div('panel', row(portrait(m.fig, 86), div('flex', heading(m.name), smallText(`${m.size} · ${m.fig.shape} · First seen ${clock(b.seen)}`), ptext(m.lore || ''))), b.fought ? `HD ${m.hd} · AC ${m.ac} · THAC0 ${m.thac0} · MV ${m.mv} · Morale ${m.ml} · XP ${m.xp}\nAttacks ${m.atk.join(' / ')} · ${m.ranged?.name || ''} ${keys(m.cast?.list || {}).join(', ')}\n${entries(m.traits || {}).map(([k, v])=>k + ': ' + (dict(v) ? JSON.stringify(v) : v)).join(' · ')}\nFought ${b.fought} · Slain ${b.slain}` : 'Fight to discover strengths and weaknesses.'));
    }
}
