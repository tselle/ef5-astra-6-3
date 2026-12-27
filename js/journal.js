function note(text) {
    if (!G.journal.some((o)=>o.module === G.module && o.text === text)) G.journal.push({
        module: G.module,
        time: G.time,
        text
    });
}

function journalUI() {
    let d = inspectPanel('journal', 'Journal', true), list = stack();

    function commissions(m) {
        let a = stack(), state = (k)=>G.quests[k] === 'done' ? 2 : accomplished(k) ? 0 : 1;
        for (let k of [
            ...m.quests,
            ...m.side
        ].filter((k)=>G.quests[k]).sort((a, b)=>state(a) - state(b))){
            let q = QUESTS[k], s = state(k);
            a.append(div('panel', div('tag', `${q.side ? 'Side' : 'Main'} · ${[
                'Ready to report',
                'Active',
                'Done'
            ][s]}`), heading(q.name), ptext(q.goal), ptext(m.names.giver + ' · “' + (s === 2 ? q.done : q.offer) + '”', 'dim'), div(s === 1 ? 'gold' : 'good', `${s === 2 ? 'Paid' : 'Report to ' + m.names.hall} · ${q.gold} gp · ${qxp(q)} XP each`), q.needItem && s === 1 && G.flags['q:' + k] ? ptext('Required item not carried.', 'bad') : ''));
        }
        return a;
    }

    function quests() {
        let a = commissions(mod());
        list.replaceChildren(a.childElementCount ? a : ptext('No commissions yet. Visit ' + mod().names.hall + '.'));
        for (let id of keys(G.packs))for (let k of PACKS[id]?.order || [])if (k !== G.module) {
            let v = commissions(MODULES[k]);
            if (v.childElementCount) list.append(detail(MODULES[k].name, v));
        }
    }

    function notes() {
        list.replaceChildren(...G.journal.slice().reverse().map((o)=>div('panel', smallText(clock(o.time) + ' · ' + (MODULES[o.module]?.code || '')), div('', o.text))));
    }
    d.body.append(row(btn('Commissions', quests), btn('Notes', notes)), list);
    quests();
}
