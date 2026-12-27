const View3D = (()=>{
    let cv, tex = {}, figs = new Map(), sky;

    function texture(id) {
        if (tex[id]) return tex[id];
        let a = canvas(256, 256), c = a.getContext('2d'), r = seed(id.charCodeAt(0) * 179 + id.length), wall = [
            'stone',
            'crypt',
            'keep',
            'barrow',
            'sanctum',
            'brick',
            'mine',
            'cave',
            'pit',
            'dungeon',
            'B',
            'flag',
            'cobble',
            'palisade'
        ].includes(id), grass = id === ',';
        box(c, grass ? '#687342' : '#302928', 0, 0, 256, 256);
        if (wall) {
            let hh = id === 'brick' ? 16 : id === 'flag' ? 64 : id === 'cobble' ? 32 : 32, pal = {
                B: '#a1694c',
                brick: '#995b43',
                mine: '#58473d',
                crypt: '#646370',
                barrow: '#708094',
                cobble: '#ab9273',
                flag: '#77675a',
                palisade: '#84705b'
            }[id] || '#81776a';
            for(let y = 0; y < 256; y += hh)for(let x = y / hh % 2 ? -32 : 0; x < 256; x += 64){
                box(c, pal, x + 1, y + 1, 62, hh - 2);
                box(c, 'rgba(18,14,19,' + r() * .34 + ')', x, y, 64, hh);
                line(c, '#fff3', 1, x + 2, y + hh - 3, x + 2, y + 1, x + 61, y + 1);
                for(let i = 0; i < 30; i++)box(c, '#18172123', x + r() * 60, y + r() * hh, r() * 6, 1);
            }
        } else if (!grass) {
            for(let x = 0; x < 256; x += 16){
                box(c, grad(c, x, 0, x + 15, 0, '#925c38', '#65412b', '#3e2b24'), x, 0, 15, 256);
                for(let i = 0; i < 12; i++)box(c, '#22100d55', x + r() * 15, r() * 246, .8, r() * 110);
            }
        }
        if ([
            'H',
            'B'
        ].includes(id)) {
            if (id === 'H') {
                box(c, '#dbc28e', 0, 0, 256, 256);
                for(let i = 0; i <= 256; i += 64)line(c, '#483024', 9, i, 0, i, 256);
                line(c, '#523527', 6, 0, 116, 64, 5, 128, 116, 192, 5, 256, 116);
            }
            for (let y of [
                0,
                124,
                245
            ])box(c, '#352626', 0, y, 256, 11);
            for (let x of [
                73,
                165
            ])for (let y of [
                41,
                160
            ]){
                box(c, '#362626', x - 4, y - 6, 42, 65);
                box(c, '#faba64', x, y, 34, 54);
                for(let i = 1; i < 3; i++)box(c, '#3e3432', x + i * 11, y, 2, 55);
                box(c, '#49372b', x, y + 24, 34, 4);
                box(c, '#563621', x - 9, y + 55, 53, 6);
            }
        }
        if (id === 'D' || id === 'L' || id === 'G' || id.startsWith('@')) {
            for (let y of [
                42,
                197
            ]){
                box(c, '#2d2b2b', 0, y, 256, 13);
                for(let x = 10; x < 256; x += 32)oval(c, '#c2a06c', x, y + 5, 3);
            }
            if (id !== 'G') {
                oval(c, '#ae8340', 193, 138, 10);
                oval(c, '#39291b', 193, 138, 4);
            }
            if (id.startsWith('@')) {
                box(c, '#312019', 9, 56, 238, 45);
                c.textAlign = 'center';
                c.font = 'bold 21px Georgia';
                c.fillStyle = '#ffdc80';
                c.fillText(id.slice(1), 128, 85, 226);
            }
        }
        grain(c, 256, 256, grass ? 85 : 39, r);
        let levels = [
            a
        ];
        for(let i = 128; i >= 32; i /= 2){
            let m = canvas(i, i);
            m.getContext('2d').drawImage(levels.at(-1), 0, 0, i, i);
            levels.push(m);
        }
        return tex[id] = {
            a,
            levels,
            pix: c.getImageData(0, 0, 256, 256).data
        };
    }

    function figTex(f, flip = 1) {
        let k = JSON.stringify(f) + flip;
        if (figs.has(k)) return figs.get(k);
        let a = canvas(640, 336), c = a.getContext('2d');
        drawFig(c, f, 320, 324, 300, flip);
        if (figs.size > 60) figs.clear();
        figs.set(k, a);
        return a;
    }

    function prop(k) {
        if (tex['!' + k]) return tex['!' + k];
        let a = canvas(320, 320), c = a.getContext('2d'), r = seed(41), oak = grad(c, 100, 0, 226, 0, '#402318', '#a26435', '#583522', '#39251e'), iron = grad(c, 60, 0, 261, 0, '#242330', '#a49b86', '#38353c');
        if (k === 'flame') {
            line(c, '#442718', 18, 160, 308, 160, 155);
            for(let i = 0; i < 4; i++)box(c, iron, 130 - i * 3, 207 - i * 13, 60 + i * 6, 11);
            glow(c, 160, 132, 157, '#ffa61bcc');
            poly(c, '#e5500f', 139, 165, 115, 112, 145, 140, 152, 24, 170, 84, 185, 65, 180, 138, 201, 98, 183, 164);
            oval(c, '#ffcf37', 159, 135, 24, 51);
            oval(c, '#fffbd5', 160, 143, 17, 28);
        } else if (k === 'post' || k === 'chimney') {
            let w = k === 'post' ? 42 : 32;
            box(c, oak, 160 - w / 2, 0, w, 320);
            for(let i = 0; i < 32; i++)box(c, '#20151a66', 160 - w / 2 + r() * w, r() * 200, 1, r() * 150);
            for (let y of [
                8,
                23,
                260,
                298
            ])box(c, iron, 157 - w / 2, y, w + 6, 8);
        } else if (k === 'window') {
            glow(c, 160, 160, 158, '#ffd379bb');
            box(c, '#ffdc8b', 82, 91, 156, 100);
            for(let x = 82; x <= 238; x += 26)box(c, '#2d2021', x, 91, 5, 100);
            for (let y of [
                90,
                135,
                188
            ])box(c, '#2d2021', 82, y, 156, 6);
        } else if (k === 'rose') {
            glow(c,160,160,159,'#fc965abf');
            oval(c,'#221f30',160,160,118);
            for(let i=0; i<16; i++) {
                let a = i*tau/16;
                if (i === 6 || i === 7 || i === 10) continue;
                oval(c,i%2 ? '#fa9849':'#fbda87',160+Math.cos(a)*68,160+Math.sin(a)*68,40,11,a);
            }
            oval(c,'#ffedae',160,160,29);
            line(c,'#322730',6,145,90,167,160,140,207,163,254);
        } else if (k === 'standard') {
            line(c,iron,9,8,31,305,31);
            poly(c,'#401d34',54,25,269,25,252,294,166,232,56,310);
            poly(c,'#1e1729',78,36,244,36,228,252,163,207,76,272);
            poly(c,'#cbb993',73,69,137,110,149,78,164,70,193,85,169,90,178,109,246,69,209,136,181,149,189,194,161,178,135,198,145,149,113,133);
            for(let i=0;i<6;i++)box(c,'#21102140',84+i*26,32,9+r()*13,180);
        } else if (k === 'chain') {
            for(let i=0;i<15;i++) {
                c.beginPath();
                c.ellipse(160,13+i*21,i%2?4:10,15,0,0,tau);
                c.lineWidth=5;
                c.strokeStyle=i%2?'#1c1d26':'#747786';
                c.stroke();
            }
        } else if (k === 'table') {
            for (let x of [27,249]) box(c,oak,x,117,35,194);
            box(c,oak,6,104,308,51);
            poly(c,'#be8658',6,104,47,47,282,47,314,104);
            oval(c,iron,113,83,56,14);
            box(c,'#b09354',195,18,39,55);
            oval(c,'#54361c',215,17,20,6);
        } else if (k === 'tankard') {
            line(c, '#301c12', 14, 152, 0, 152, 70);
            oval(c, '#2c1c19', 160, 166, 114);
            oval(c, '#d49339', 160, 166, 103);
            oval(c, '#4b261d', 160, 166, 98);
            line(c, '#ffc368', 12, 192, 135, 227, 138, 227, 182, 189, 182);
            box(c, '#f3a642', 108, 114, 86, 109);
            for (let x of [
                124,
                149,
                175
            ])box(c, '#aa5523', x, 143, 6, 70);
            for (let x of [
                109,
                136,
                160,
                182
            ])oval(c, '#fff1cd', x, 119, 19, 16);
        } else if (k === 'throne') {
            box(c, oak, 71, 60, 178, 260);
            box(c, '#7b2425', 93, 78, 134, 131);
            for(let i = 98; i < 206; i += 27)for(let j = 103; j < 232; j += 30){
                line(c, '#431622', 2, j - 12, i - 12, j + 14, i + 14);
                oval(c, '#da9042', j, i, 3);
            }
            for (let x of [
                71,
                243
            ]){
                box(c, oak, x - 11, 41, 26, 270);
                oval(c, '#bf7a30', x, 42, 16);
                box(c, oak, x - 21, 186, 51, 32);
            }
            box(c, oak, 73, 229, 175, 49);
            box(c, '#9d3524', 76, 223, 166, 16);
        } else if (k === 'cask') {
            for(let i = 0; i < 14; i++){
                let x = 45 + i * 16;
                box(c, grad(c, x, 0, x + 16, 0, '#59321c', '#99582b', '#794326'), x, 39, 15, 253);
            }
            for (let i of [
                57,
                99,
                220,
                269
            ])box(c, iron, 42, i, 232, 17);
            oval(c, oak, 158, 39, 114, 22);
            oval(c, '#2e1916', 151, 160, 15);
        } else if (k === 'T') {
            pine(c, 150, 318, 315, '#233c28', r);
            pine(c, 145, 294, 280, '#415b2e', r);
        } else if (k === 'F') {
            for(let i = 0; i < 3; i++){
                let y = 261 - i * 90, w = 145 - i * 49;
                box(c, grad(c, 16, 0, 308, 0, '#63594d', '#ded2b5', '#5c5548'), 160 - w, y, 2 * w, 43);
                oval(c, '#807466', 160, y + 41, w, 15);
                oval(c, '#cfbea0', 160, y, w, 20);
                oval(c, '#568591', 160, y, w * .92, 14);
                for(let j = 0; j < 44; j++)line(c, '#bddfee99', 2, 160 + r() * 6, y - 87, 160 + (r() - .5) * w * 1.42, y + 2);
            }
        } else if (k === '>') {
            // Looking down into a stairwell rather than up at a freestanding stair.
            poly(c,'#1d1720',5,306,63,47,257,47,315,306);
            for(let i=0;i<6;i++) {
                let w=89+i*11, y=57+i*40;
                box(c,grad(c,0,y,0,y+37,'#271f20','#87745a'),160-w,y,w*2,36);
                box(c,'#b09c79',160-w,y+35,w*2,4);
            }
            line(c,'#ffdb92',8,160,8,160,194,143,138,160,194,177,138);
        } else if (k === '<') {
            for(let i = 0; i < 7; i++)box(c, grad(c, 0, 275 - i * 33, 0, 307 - i * 33, '#af9c7e', '#46372c'), 8 + i * 10, 275 - i * 33, 304 - i * 20, 34);
            c.fillStyle = '#ffd78b';
            c.font = '96px Georgia';
            c.fillText(k === '<' ? '↑' : '↓', 123, 79);
        } else {
            let chest = k === 'chest';
            for(let i = 0; i < 9; i++)box(c, grad(c, 0, 55, 0, 309, '#e6a456', '#975023', '#582917'), 32 + i * 28, 56, 27, 250);
            for (let i of [
                74,
                190,
                266
            ])box(c, '#342d2c', 26, i, 261, 22);
            if (chest) {
                box(c, '#edb646', 137, 168, 46, 60);
                oval(c, '#21161d', 160, 187, 8);
            }
        }
        return tex['!' + k] = a;
    }

    function prepare(m, g) {
        let width = g[0].length, h = g.length, cells = [];
        for(let y = 0; y < h; y++)for(let x = 0; x < width; x++){
            let k = g[y][x], wall = m.wall || 'stone', solid = '#SHBGLD123456789'.includes(k), door = 'DLG123456789'.includes(k), service = m.locs?.[k], out = m.outdoor, open = adj4.filter(([dx, dy])=>stand(g[y + dy]?.[x + dx])).length;
            cells.push({
                k,
                solid,
                door,
                base: texture(k === 'B' || k === 'H' ? k : service ? 'H' : wall),
                face: door ? texture(service ? '@' + (mod().names[service] || service) : k) : null,
                floor: texture(k === ',' ? ',' : m.floor || 'flag'),
                height: out ? '#SG'.includes(k) ? 1.28 : 2.26
                    : door ? .8 : ((m.rooms?.find(r=>Math.abs(r.x-x)<=r.dx && Math.abs(r.y-y)<=r.dy)?.height
                        || (!m.rooms && (open >= 3 || (stand(g[y][x-1]) || stand(g[y][x+1])) && (stand(g[y-1]?.[x]) || stand(g[y+1]?.[x]))) ? 28 : 9)) / 10)
            });
        }
        return {
            width,
            h,
            cells
        };
    }

    // Each ray carries an ordered set of roof spans in ten-foot world units.
    // A descending roof exposes a vertical fascia. A rising one leaves an
    // opening, even when the previous lintel hides part of the next room.
    function paintRoofs(c, rays, width, hor, focal, eye, cam, stone) {
        const im = c.getImageData(0,0,width,Math.ceil(hor)), buf = im.data;
        for (let x=0; x<width; x++) {
            let {dx,dy,sections} = rays[x], row=0;
            for (let {start,end,z} of sections) {
                let limit = Math.ceil(hor - (z-eye)*focal/end);
                for (;row<limit; row++) {
                    let d=(z-eye)*focal/(hor-row), lintel=d<start;
                    if (lintel) d=start;
                    let sx=cam.x+dx*d, sy=cam.y+dy*d;
                    let u=lintel ? sx+sy : sx, v=lintel ? (hor-row)*d/focal-z+eye : sy;
                    let i=4*((u*256&255)+256*(v*256&255)), j=4*(row*width+x);
                    let light=Math.max(.15,.92-.087*d)*(lintel ? (v<.025 ? 1.2 : .76) : .47);
                    buf[j]=stone[i]*light; buf[j+1]=stone[i+1]*light; buf[j+2]=stone[i+2]*light+5;
                }
            }
        }
        c.putImageData(im,0,0);
    }

    function render(cam = X.camera, fast = false, scene = null) {
        let rect = cv.parentElement.getBoundingClientRect(), aspect = Math.min(2.8, rect.width / Math.max(1, rect.height)), w = Math.round((fast ? 450 : Math.max(840, Math.min(1580, rect.width * 1.4))) * Math.min(1, aspect)), h = Math.round(w / aspect);
        if (!isFinite(h) || !w) return;
        cv.width = w;
        cv.height = h;
        cv.style.width = Math.min(rect.width, rect.height * aspect) + 'px';
        cv.style.height = rect.height + 'px';
        let c = cv.getContext('2d'), out = X.map.outdoor || X.map.overland, night = G.time % 1440 < 330 || G.time % 1440 >= 1200, focal = Math.min(w * .78, h * 1.22), hor = h * .46, cos = Math.cos(cam.a), sin = Math.sin(cam.a), eye = .55, { cells, width, h: mh } = X.prepared || {cells:[],width:0,h:0}, depth = new Float32Array(w), rays = new Array(w), low = new Float32Array(w), base = texture(scene && out ? ',' : X.map.floor || 'flag'), fog = out ? night ? '#172036' : '#d5d6cf' : '#120f18';
        if (out) {
            box(c, grad(c, 0, 0, 0, hor, ...night ? [
                '#081125',
                '#45425b'
            ] : [
                '#4886af',
                '#c2d9db',
                '#ffebc0'
            ]), 0, 0, w, hor + 2);
            let r = seed(72);
            for(let i = 0; i < 380; i++){
                let x = ((r() * w * 4 - cam.a / tau * w * 4) % (4 * w) + 4 * w) % (4 * w), y = r() * hor;
                if (night) oval(c, 'white', x, y, 1);
                else oval(c, '#fff5de38', x, y * .72, w * (.02 + r() * .12), h * r() * .022);
            }
            for(let x = 0; x < w; x++){
                let a = cam.a + Math.atan((x - w / 2) / focal), y = hor * (.79 + .12 * Math.sin(a * 8) + .052 * Math.sin(a * 23) + .025 * Math.sin(a * 57));
                box(c, night ? '#182033' : '#8094a0', x, y, 1, hor - y + 1);
            }
        } else box(c, '#181421', 0, 0, w, h);
        if (scene && out) {
            box(c, night?'#1b2432':'#71805e',0,hor,w,h-hor);
            let r = seed(933);
            for(let i=0;i<160;i++) {
                let x=r()*w,y=hor+r()*focal*.023;
                pine(c,x,y,focal*(.026+r()*.12),night?'#142028':i%2?'#3c5442':'#526a50',r);
            }
        }
        let im = c.getImageData(0, 0, w, h), buf = im.data;
        for(let y = Math.ceil(hor); y < h; y++){
            let d = eye * focal / (y - hor);
            if (d > 22) continue;
            let dx = -sin * d / focal, dy = cos * d / focal, sx = cam.x + d * cos - w / 2 * dx, sy = cam.y + d * sin - w / 2 * dy, light = out ? night ? .26 : 1.12 : Math.max(.12, 1.12 - d * .11);
            for(let x = 0; x < w; x++, sx += dx, sy += dy){
                let cell = cells[Math.floor(sy) * width + Math.floor(sx)], p = (scene || y < hor ? base : cell?.floor || base).pix, q = ((sy * 256 & 255) * 256 + (sx * 256 & 255)) * 4, j = (y * w + x) * 4, b = light * (y < hor ? .55 : 1);
                if (cell && y > hor) {
                    let fx = sx - Math.floor(sx), fy = sy - Math.floor(sy), j0 = Math.floor(sy) * width + Math.floor(sx), edge = Math.min(cells[j0 + 1]?.solid ? 1 - fx : 1, cells[j0 - 1]?.solid ? fx : 1, cells[j0 + width]?.solid ? 1 - fy : 1, cells[j0 - width]?.solid ? fy : 1);
                    b *= .58 + .42 * clamp(edge * 3, 0, 1);
                    if (out && !night && cells[j0 - width + 1]?.solid && fy < .62 + fx * .3) b *= .64;
                }
                buf[j] = p[q] * b;
                buf[j + 1] = p[q + 1] * b;
                buf[j + 2] = p[q + 2] * b;
                buf[j + 3] = 255;
            }
        }
        c.putImageData(im, 0, 0);
        let far = 40;
        for(let x = 0; x < w; x++){
            let t = (x - w / 2) / focal, dx = cos - sin * t, dy = sin + cos * t, ix = Math.floor(cam.x), iy = Math.floor(cam.y), ax = Math.abs(1 / dx), ay = Math.abs(1 / dy), xx = dx < 0 ? -1 : 1, yy = dy < 0 ? -1 : 1, tx = ax * (dx < 0 ? cam.x - ix : ix + 1 - cam.x), ty = ay * (dy < 0 ? cam.y - iy : iy + 1 - cam.y), d = far, side = false, cell;
            let sections = [];
            if (!out) rays[x] = {dx, dy, sections};
            for(let j = 0; !scene && j < 60; j++){
                side = ty < tx;
                if (!out) {
                    let z = cells[iy * width + ix]?.height || .9, end = side ? ty : tx;
                    if (sections.at(-1)?.z === z) sections.at(-1).end = end;
                    else sections.push({start:j ? d : 0, end, z});
                }
                if (side) {
                    d = ty;
                    iy += yy;
                    ty += ay;
                } else {
                    d = tx;
                    ix += xx;
                    tx += ax;
                }
                cell = cells[iy * width + ix];
                if (!cell || ix < 0 || ix >= width || iy < 0 || iy >= mh) break;
                if (cell.solid) break;
            }
            if (scene && !out) {
                // A wandering band reveals itself against a wall of the local material.
                d = Math.max(10, 5 + Math.ceil(scene.length/3)*1.55);
                sections.push({start:0,end:d,z:3.2});
                cell = {base:texture(X.map.wall || 'stone')};
            }
            depth[x] = d;
            if (!cell) continue;
            let scale = focal / d, foot = hor + scale * eye, u = ((side ? cam.x + d * dx : cam.y + d * dy) % 1 + 1) % 1, top = foot - scale * (out ? cell.height : 2.85), a = cell.base.levels[clamp(Math.floor(Math.log2(256 / scale)), 0, 3)];
            low[x] = top;
            let col = Math.floor(u * a.width);
            if (!out) {
                for(let b = foot; b > 0; b -= scale)c.drawImage(a, col, 0, 1, a.height, x, Math.round(b - scale), 1, Math.ceil(scale) + 1);
            } else {
                c.drawImage(a, col, 0, 1, a.height, x, top, 1, Math.ceil(foot - top) + 1);
                if (cell.height > 2) {
                    let roof = cell.k === 'H' || cell.k === 'B' ? .27 : .3 + (1 - 2 * Math.abs(.5 - u)) * .42;
                    box(c, side ? '#3c2a29' : '#7c4131', x, top - scale * roof, 1, scale * roof + 1);
                    for(let i = 0; i < roof; i += .085)box(c, '#1f1b2390', x, top - scale * i, 1, Math.max(1, scale * .015));
                    box(c, '#241d20', x, top - 3, 1, 5);
                }
            }
            if (cell.door && u > .08 && u < .92) c.drawImage(cell.face.a, Math.floor((u - .08) / .84 * 255), 0, 1, 256, x, foot - scale * .8, 1, scale * .8 + 1);
            c.globalAlpha = clamp((side ? .14 : .02) + (night && out ? .34 : 0) + (out ? 0 : .04) * d, 0, .7);
            box(c, '#111222', x, out ? top - scale * .28 : 0, 1, foot - (out ? top - scale * .28 : 0) + 1);
            c.globalAlpha = clamp(d * (out ? .046 : .048), 0, .92);
            box(c, fog, x, out ? top - scale * .28 : 0, 1, foot - (out ? top - scale * .28 : 0) + 1);
            c.globalAlpha = 1;
        }
        if (!out) paintRoofs(c,rays,w,hor,focal,eye,cam,texture(X.map.wall || 'stone').pix);
        let sprites = scene ? scene.map((a, i)=>{
            let columns = w < h ? 3 : 4, row = Math.floor(i/columns), spread = Math.min(columns,scene.length-row*columns);
            let d = 3 + row*1.55, u = (i%columns - (spread-1)/2)*1.08 + (row%2 ? .38 : 0);
            return {
                x: cam.x + cos * d - sin * u,
                y: cam.y + sin * d + cos * u,
                f: a.f
            };
        }) : X.sprites;
        for (let { d, u, s } of sprites.map((s)=>{
            let x = s.x - cam.x, y = s.y - cam.y;
            return {
                d: x * cos + y * sin,
                u: y * cos - x * sin,
                s
            };
        }).filter((a)=>a.d > .12).sort((a, b)=>b.d - a.d)){
            let mid = w / 2 + u * focal / d, feet = hor + eye * focal / d, H = (s.f?.tall || s.tall || 3.5) * .1 * focal / d, W = s.f ? H * 640 / 300 : s.wide ? s.wide * .1 * focal / d : H, yy = feet - H - (s.f?.hover || s.hover || 0) * .1 * focal / d, left = mid - W / 2;
            if (left > w || left + W < 0) continue;
            let img = s.f ? figTex(s.f, u > 0 ? -1 : 1) : prop(s.k);
            c.save();
            c.beginPath();
            for(let i = Math.max(0, Math.floor(left)); i < Math.min(w, left + W); i++) {
                if (depth[i] >= d - .01) {
                    let clip = 0;
                    if (!out) for (let seg of rays[i].sections) {
                        if (seg.start >= d) break;
                        clip = Math.max(clip,hor - (seg.z-eye)*focal/Math.min(d,seg.end));
                    }
                    c.rect(i, Math.ceil(clip), 1, h);
                } else if (out && s.k === 'chimney') c.rect(i, 0, 1, Math.max(0, low[i] - focal * .28 / depth[i]));
            }
            c.clip();
            c.globalAlpha = clamp(1 - d * .04, .35, 1);
            if (!s.hover && s.k !== 'chimney') {
                let radius = H*(s.f && s.f.shape === 'humanoid' ? .25 : .41);
                oval(c, '#09091366', mid, feet, radius, H*.065);
                if (s.f && !s.f.hover) oval(c, '#07061099', mid, feet, radius*.8, H*.027);
            }
            if (s.k === 'flame') {
                glow(c, mid, yy + H * .48, H * 1.4, '#ff8b285c');
                glow(c, mid, feet, H * .9, '#ff9a243d');
            }
            if (s.k === 'rose') glow(c,mid,yy+H*.5,H,'#ffac4938');
            if (s.f?.like === 'malvek') glow(c,mid,feet,H,'#f84d2699');
            c.drawImage(img, left, s.f ? yy - H * .08 : yy, W, s.f ? H * 1.12 : H);
            c.restore();
        }
        if (!out) {
            glow(c, w * .2, h * .5, w * .49, '#ff88132a');
            let g = c.createRadialGradient(w * .5, h * .5, h * .21, w * .5, h * .5, w * .62);
            g.addColorStop(0, '#0000');
            g.addColorStop(1, '#030210c4');
            box(c, g, 0, 0, w, h);
        }
        if (scene && out) {
            for(let i = 0; i < 14; i++)pine(c, i % 2 ? w - i * 4 : i * 4, hor + 28, 80 + i * 12, '#263729', seed(i + 30));
        }
    }
    return {
        init () {
            cv = document.getElementById('view3d');
        },
        prepare,
        render,
        figTex,
        minimap: ()=>paintMap(document.getElementById('minimap'))
    };
})();
