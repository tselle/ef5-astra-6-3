function eachCell(fn) {
    X.grid.forEach((r, y)=>r.forEach((k, x)=>fn(x, y, k)));
}

function seen(x, y) {
    return G.seen[G.map]?.[y * X.grid[0].length + x];
}

function mark(x, y) {
    if (X.grid[y]?.[x]) (G.seen[G.map] ??= Array(X.grid.length * X.grid[0].length).fill(0))[y * X.grid[0].length + x] = 1;
}

function reveal() {
    if (X.map.overland) {
        Over.reveal();
        return;
    }
    let [dx, dy] = adj4[G.dir];
    for(let n = -1; n <= 7; n++){
        let x = G.x + n * dx, y = G.y + n * dy;
        for(let j = -1; j <= 1; j++)mark(x + j * dy, y - j * dx);
        if (n > 0 && !transparent(x, y)) break;
    }
}

function cellName(x, y) {
    if (!seen(x, y)) return 'Unexplored';
    let k = cell(x, y), m = X.map;
    if (m.overland) return m.sites[k]?.name || terrain[k]?.[0];
    let a = m.ev?.[k], key = G.map + ':' + k;
    if (G.ground[G.map]?.[[
        x,
        y
    ]]) return G.ground[G.map][[
        x,
        y
    ]].map(label).join(', ');
    if (G.flags[trapKey(x, y)] === 'found') return 'Trap';
    if (m.locs?.[k]) return mod().names[m.locs[k]] || m.locs[k];
    if (m.stairs?.[k]) return 'Stairs · ' + MAPS[m.stairs[k][0]].name;
    if (a && !G.flags[key]) {
        if (a.t === 'chest') return 'Treasure';
        if (a.t === 'enc' && G.flags['seen:' + key]) return a.mons.map(([id])=>MONSTERS[id].name).join(', ');
    }
    return ({
        G: 'Gate · ' + (MAPS[m.exit?.[0]]?.name || ''),
        D: 'Door',
        L: 'Locked door',
        T: 'Tree',
        F: 'Fountain',
        H: 'House',
        B: 'Building',
        '#': 'Wall',
        S: 'Wall',
        ',': 'Grass'
    })[k] || 'Open ground';
}

function paintMap(a, full = false) {
    if (!X) return;
    let c = a.getContext('2d'), w = a.width, h = a.height, W = X.grid[0].length, H = X.grid.length, s = Math.min((w - 18) / W, (h - 18) / H), left = (w - W * s) / 2, top = (h - H * s) / 2, wild = X.map.overland;
    box(c, '#101117', 0, 0, w, h);
    if (wild) c.drawImage(Over.base, left, top, W * s, H * s);
    let labels = [];
    eachCell((x, y, k)=>{
        let u = left + x * s, v = top + y * s, key = G.map + ':' + k;
        if (!seen(x, y)) {
            box(c, '#101117', u, v, s + .4, s + .4);
            return;
        }
        let color = '#545252', text = '', tag = '', e = X.map.ev?.[k];
        if (wild) {
            if (X.map.sites[k]) {
                tag = '◆';
                color = '#ffdb84';
                text = cellName(x, y);
            }
        } else {
            box(c, '#SHB'.includes(k) ? '#343743' : k === ',' ? '#48583f' : '#776c61', u, v, s - .7, s - .7);
            if (/[1-9G<>]/.test(k)) {
                color = 'G<>'.includes(k) ? '#9bd6ff' : '#ffd079';
                tag = k;
                text = cellName(x, y);
            } else if ('DL'.includes(k)) {
                color = k === 'D' ? '#ab744a' : '#ff8259';
                tag = '▣';
            } else if ('TF'.includes(k)) {
                color = k === 'F' ? '#7bc4f2' : '#83af60';
                tag = '●';
            }
            if (!G.flags[key] && e) {
                if (e.t === 'enc' && G.flags['seen:' + key]) {
                    color = '#ff5851';
                    tag = '◆';
                }
                if (e.t === 'chest') {
                    color = '#ffda61';
                    tag = '▰';
                }
            }
            if (G.flags[trapKey(x, y)] === 'found') {
                tag = '✕';
                color = '#ff6262';
            }
        }
        if (G.ground[G.map]?.[[
            x,
            y
        ]]) {
            tag = '✦';
            color = '#ff95cb';
        }
        if (tag) {
            c.font = `bold ${s * .86}px Georgia`;
            c.textAlign = 'center';
            c.fillStyle = color;
            c.fillText(tag, u + s / 2, v + s * .8);
        }
        if (text && full) labels.push({
            x: u + s / 2,
            y: v + s,
            text
        });
    });
    if (full) {
        c.font = '24px Georgia';
        let taken = [];
        for (let { x, y, text } of labels){
            let width = Math.min(370, c.measureText(text).width + 18);
            x = clamp(x, width / 2, w - width / 2);
            y = clamp(y, 0, h - 32);
            while(taken.some((b)=>Math.abs(x - b.x) < (width + b.width) / 2 && Math.abs(y - b.y) < 32))y -= 33;
            taken.push({
                x,
                y,
                width
            });
            box(c, '#090a11df', x - width / 2, y, width, 32);
            c.fillStyle = '#ffe6a3';
            c.fillText(text, x, y + 24, width - 8);
        }
    }
    c.save();
    c.translate(left + (G.x + .5) * s, top + (G.y + .5) * s);
    c.rotate(G.dir * Math.PI / 2);
    oval(c, '#061019', 0, 0, s * .61);
    if (wild) oval(c, '#ff7743', 0, 0, s * .45);
    else poly(c, '#6fffe3', 0, -s * .66, -s * .47, s * .45, 0, s * .19, s * .47, s * .45);
    c.restore();
    a.onpointermove = (e)=>{
        let r = a.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) * w / r.width - left) / s), y = Math.floor(((e.clientY - r.top) * h / r.height - top) / s);
        if (X.grid[y]?.[x]) a.title = cellName(x, y);
    };
}

function showMap() {
    let d = inspectPanel('map', X.map.name, true), a = canvas(1840, 1100);
    d.body.append(a, ptext(`Position ${G.x}, ${G.y} · ${X.map.overland ? '◆ Site · ● Company' : '▲ Company · Gold doors / treasure · Blue stairs & gates · Red ◆ foe · ✕ trap · Pink ✦ dropped gear'}`, 'dim'));
    paintMap(a, true);
}
