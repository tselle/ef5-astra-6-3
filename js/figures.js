const canvas = (w, h)=>{
    let a = document.createElement('canvas');
    a.width = w;
    a.height = h;
    return a;
}, tau = 2 * Math.PI;

function poly(c, color, ...p) {
    c.beginPath();
    for(let i = 0; i < p.length; i += 2)c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
}

function oval(c, color, x, y, w, h = w, a = 0) {
    c.beginPath();
    c.ellipse(x, y, Math.abs(w), Math.abs(h), a, 0, tau);
    c.fillStyle = color;
    c.fill();
}

function line(c, color, n, ...p) {
    c.beginPath();
    for(let i = 0; i < p.length; i += 2)c.lineTo(p[i], p[i + 1]);
    c.strokeStyle = color;
    c.lineWidth = n;
    c.stroke();
}

function box(c, color, ...a) {
    c.fillStyle = color;
    c.fillRect(...a);
}

function grad(c, x, y, u, v, ...a) {
    let g = c.createLinearGradient(x, y, u, v);
    a.forEach((k, i)=>g.addColorStop(i / (a.length - 1), k));
    return g;
}

function glow(c, x, y, r, color, edge = '#ffab5000') {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, edge);
    oval(c, g, x, y, r);
}

function grain(c, w, h, n, r) {
    let im = c.getImageData(0, 0, w, h), a = im.data;
    for(let i = 0; i < a.length; i += 4){
        let d = (r() - .5) * n;
        for(let j = 0; j < 3; j++)a[i + j] += d;
    }
    c.putImageData(im, 0, 0);
}

function pine(c, x, y, h, col, r) {
    let w = h * (.1 + .11 * r());
    line(c, col, h * .025, x, y, x, y - h);
    for(let i = 2; i < 26; i++){
        let b = y - h + i * h / 32;
        for (let a of [
            -1,
            1
        ]){
            let s = a * w * i / 24 * (.45 + r() * .65);
            poly(c, col, x, b - h * .19, x + s * .75, b, x + s, b + h * .035, x + s * .25, b + h * .017, x, b + h * .04);
        }
    }
}

// Layered matte painting. Ridge displacement, broken shafts of sunlight and tiny lit windows.

function landscape(cv, variant = 0, card = false) {
    let w = cv.width, h = cv.height, c = cv.getContext('2d'), r = seed(582 + variant * 110), u = h / 900, center = w * (card ? .57 : w / h < 1 ? .74 : .744), L = -center / u, R = (w - center) / u;
    c.save();
    c.scale(u, u);
    c.translate(-L, 0);
    box(c, grad(c, 0, 0, 0, 570, '#0e182e', '#453959', '#bd6262', '#ffad63', '#ffe3a1'), L, 0, R - L, 900);
    let sun = -154;
    glow(c, sun, 373, 460, '#ffb13fe0');
    for(let i = 0; i < 680; i++){
        let x = L + r() * (R - L), y = r() * 320;
        oval(c, 'rgba(255,233,205,' + r() * .72 + ')', x, y, r() ** 3 * 1.2 + .18);
    }
    // Windswept cloud banks built from overlapping wisps.
    for(let j = 0; j < 105; j++){
        let x = L + r() * (R - L), y = r() * 405 - 35;
        if (Math.abs(x - sun) < 165 && y > 220) continue;
        let s = 25 + r() * 195;
        for(let i = 0; i < 65; i++){
            let a = r() * 2 - 1, b = y - (1 - Math.abs(a)) * r() * s * .24 - a * s * .064;
            oval(c, b > y - s * .035 ? '#ff96642e' : y < 160 ? '#141a322b' : '#6f38572b', x + a * s, b, (.05 + r() * .48) * s, (.002 + r() * .055) * s, -.047);
        }
    }
    glow(c, sun, 369, 245, '#ffe899');
    glow(c, sun, 369, 104, '#fff8ba');
    oval(c, '#fffbd2', sun, 369, 54);
    for(let i = 0; i < 28; i++)oval(c, '#ffe4aa60', sun + r() * 470 - 235, 341 + r() * 95, r() * 150, .6 + r());

    function ridge(y, amp, step, col, light, off, trees = 0) {
        let data = [], last = y;
        for(let x = L - 20; x <= R + 25; x += 3){
            let z = (x + off) / step, noise = Math.sin(z) + .48 * Math.cos(z * 2.7) + .19 * Math.sin(6 * z) + .089 * Math.sin(13 * z) + .03 * Math.cos(38 * z), a = y - amp * (noise * .56 + Math.min(1.55, Math.abs(x + 165) / 365)) + (r() - .5) * 7;
            data.push(x, a);
            if (trees && r() < .52) pine(c, x, a + 4, trees * (.25 + r()), col, r);
            last = a;
        }
        poly(c, col, ...data, R + 30, 930, L - 20, 930);
        for(let j = 2; j < data.length - 4; j += 2){
            let [x, b] = data.slice(j, j + 2);
            if (b < data[j - 1] && r() < .7) poly(c, light, x, b, x - (10 + r() * 60), b + amp * (.2 + r()), x + 2, b + 8 + r() * 34, x + 3, b + 3);
        }
    }
    ridge(451, 95, 60, '#a35f64', '#ffc48882', 105);
    ridge(492, 106, 74, '#724862', '#ffad7759', 330);
    ridge(532, 80, 49, '#503b56', '#ed997a44', 650, 17);
    glow(c, sun, 518, 270, '#ffb36fb3');
    box(c, grad(c, 0, 529, 0, 860, '#cea18a', '#874e5c', '#212338'), L, 529, R - L, 400);
    for(let i = 0; i < 2200; i++){
        let x = sun + (r() - .5) * 800, y = 529 + r() * 260;
        box(c, Math.abs(x - sun + (y - 530) * .42) < r() * 80 ? '#ffcd89bb' : '#ffc39236', x, y, r() * 46, .45 + r() * 1.5);
    }

    function spire(x, y, b, w, roof = true, near = true) {
        let dark = near ? '#211e30' : '#5f4352', side = near ? '#483043' : '#95595a';
        box(c, dark, x - w / 2, y, w, b - y);
        box(c, side, x - w / 2, y, w * .31, b - y);
        box(c, '#f7ac70aa', x - w / 2, y, w * .045, b - y);
        for(let yy = y + 6; yy < b - 4; yy += 12)for(let i = 0; i < 6; i++)box(c, r() > .41 ? '#080e2029' : '#cd845626', x - w / 2 + r() * (w - 3), yy + 8 * r(), 3 + r() * w * .17, 1 + r() * 3);
        for(let yy = y + 12; yy < b - 12; yy += 22){
            for(let i = 1; i < w / 7; i++){
                let xx = x - w / 2 + i * 7;
                if (r() < .52) {
                    box(c, '#110f1c', xx - 1, yy - 1, 3, 8);
                    if (r() < .6) {
                        box(c, '#ffc368', xx, yy, 1.6, 5);
                        glow(c, xx, yy, 7, '#fb752f88');
                    }
                }
            }
            box(c, '#100f1f77', x - w * .54, yy + 9, w * 1.08, 2);
        }
        box(c, dark, x - w * .57, y, w * 1.14, 5);
        if (roof) {
            let t = y - w * (1.03 + r());
            poly(c, dark, x - w * .65, y, x - w * .38, y - w * .31, x, t, x + w * .34, y - w * .33, x + w * .65, y);
            poly(c, '#a86858', x - w * .65, y, x - w * .38, y - w * .31, x, t, x - w * .16, y - w * .22);
            line(c, dark, 1.2, x, t, x, t - 15);
            if (w > 23) {
                poly(c, '#982d25', x, t - 15, x - 10, t - 17, x - 34, t - 11, x - 20, t - 11, x - 36, t - 6, x - 9, t - 9, x, t - 7);
            }
        } else for(let i = 0; i < w; i += 6)box(c, dark, x - w / 2 + i, y - 5, 4, 7);
    }
    for(let i = 0; i < 34; i++){
        let x = -250 + r() * 390;
        spire(x, 520 - r() ** 2 * 48, 536, 4 + r() * 12, true, false);
    }

    function bluff(x, y, w, b, color) {
        let points = [];
        for(let i = -w; i <= w; i += 5){
            let yy = y + Math.abs(i / w) ** 2.5 * (b - y) + Math.sin(i * .1) * 8 + r() * 12;
            points.push(x + i, yy);
        }
        poly(c, color, ...points, x + w, b + 40, x - w, b + 40);
        for(let i = 0; i < 410; i++){
            let a = (r() * 2 - 1) * w, top = y + Math.abs(a / w) ** 2.5 * (b - y) + r() * 70, d = r() * 70;
            poly(c, a < 0 && r() < .57 ? '#dc815027' : '#0d122744', x + a, top, x + a + 4 + r() * 20, top - 12, x + a + 8, top + d, x + a - r() * 31, top + d + 75);
        }
    }
    // Aqueduct and the high citadel.
    for(let i = 0; i < 8; i++){
        let x = -241 + i * 31, y = 489 - i * 3;
        c.beginPath();
        c.arc(x, y + 28, 16, Math.PI, 2 * Math.PI);
        c.lineTo(x + 16, y);
        c.lineTo(x - 16, y);
        c.fillStyle = '#482c3e';
        c.fill();
        box(c, '#482c3e', x - 18, y, 5, 60);
        line(c, '#ffb268', 1, x - 18, y, x + 18, y - 3);
    }
    bluff(53, 362, 211, 595, '#2e2336');
    for(let i = 0; i < 34; i++){
        let x = (r() - .48) * 203;
        spire(x, 254 + Math.abs(x) * 1.1 + r() * 60, 391 + Math.abs(x) * .26, 8 + r() * 22, r() > .25);
    }
    for (let a of [
        [
            -49,
            221,
            359,
            27
        ],
        [
            30,
            209,
            370,
            30
        ],
        [
            5,
            162,
            337,
            36
        ],
        [
            -16,
            221,
            340,
            20
        ],
        [
            56,
            260,
            392,
            31
        ],
        [
            -12,
            277,
            391,
            55,
            false
        ],
        [
            -82,
            319,
            408,
            21
        ],
        [
            12,
            301,
            408,
            32
        ],
        [
            90,
            293,
            403,
            22
        ],
        [
            -41,
            310,
            388,
            23,
            false
        ]
    ])spire(...a);
    for(let i = 0; i < 32; i++){
        let x = (r() - .5) * 245;
        spire(x, 367 + r() * 33, 415 + Math.abs(x) * .38, 10 + r() * 15, r() > .4);
    }
    bluff(38, 404, 192, 595, '#261f31');
    for(let i = 0; i < 180; i++){
        let x = -118 + r() * 297, y = 410 + Math.abs(x - 27) * .59 + r() * 115;
        oval(c, '#ffac57', x, y, .7 + r());
        glow(c, x, y, 8, '#ff772c66');
    }
    for(let i = 0; i < 14; i++){
        let x = -255 - r() * 195, y = 271 + r() * 111, a = 2 + r() * 6;
        line(c, '#3a2132', 1.6, x - a, y - a * .52, x, y, x + a * .56, y - a * .72, x + a * 1.3, y - a * .82);
    }
    // Mist in the ravine. Forested banks close around the water.
    for (let side of [
        -1,
        1
    ]){
        let color = side === 1 ? '#211d31' : '#191c2c', edges = [];
        for(let y = 520; y < 955; y += 4){
            let a = (y - 520) / 240, x = -195 - 135 * a + Math.sin(a * 10) * a * 79 + side * (52 + 160 * a) + r() * 12;
            edges.push(x, y);
            if (y > 552) pine(c, x + side * 26, y, 12 + r() * (y - 525) * .35, color, r);
        }
        poly(c, color, ...edges, side > 0 ? R : L, 955, side > 0 ? R : L, 500);
        for(let i = 0; i < 170; i++){
            let x = -220 + side * (r() * 750 + 210), y = 585 + r() * 214;
            pine(c, x, y, 25 + r() * 112, color, r);
        }
    }
    for(let i = 0; i < 310; i++){
        let x = L + r() * (R - L);
        if (x < -249 || x > -135) pine(c, x, 550 + 20 * r(), 17 + r() * 33, '#211d31', r);
    }
    for(let i = 0; i < 24; i++)oval(c, '#ff91550c', -196 + r() * 440, 546 + r() * 80, 190 + r() * 240, 3 + r() * 21);
    let fg = '#0c101b';
    for(let i = 0; i < 50; i++){
        let x = R - r() * (R + 55);
        pine(c, x, 890, 110 + r() * 205 + (x / R) ** 3 * 215, fg, r);
    }
    pine(c, R - 38, 890, 609, fg, r);
    pine(c, R - 99, 950, 458, fg, r);
    for(let i = 0; i < 74; i++)pine(c, L + r() * (Math.abs(L) * .62), 885, 100 + r() * 379, fg, r);
    bluff(-221, 758, 314, 934, fg);
    poly(c, fg, L, 670, -550, 770, -202, 800, -106, 849, R, 783, R, 940, L, 940);
    // An adventurer looking over the valley, cloak caught by the wind.
    c.save();
    c.translate(-209, 763);
    c.scale(1.07, 1.07);
    for (let s of [
        -1,
        1
    ]){
        line(c, '#100f19', 11, s * 6, -57, s * 11, -31, s * 13, -6, s * 20, -2);
        line(c, '#dc8851', 1.4, s * 11 + 5, -27, s * 13 + 5, -6);
    }
    poly(c, '#17121b', -22, -89, -10, -103, 5, -105, 19, -95, 14, -65, 21, -37, -21, -38, -15, -71);
    oval(c, '#1b1420', 1, -109, 11, 14);
    line(c, '#ffb066', 1.5, 5, -122, 12, -115, 12, -107);
    line(c, '#19131b', 9, 17, -91, 23, -72, 25, -59);
    line(c, '#fbc177', 1.6, 20, -94, 27, -71, 27, -59);
    poly(c, '#dfad82', 25, -59, 56, -13, 50, -17, 23, -57);
    line(c, '#a86c48', 2.6, 16, -47, 37, -60);
    poly(c, '#681b21', -14, -103, 12, -100, 1, -81, -6, -31, -16, -17, -20, -21, -37, -19, -58, -31, -92, -20, -79, -37, -98, -35, -70, -54, -48, -54, -27, -74);
    poly(c, '#b13722', -19, -97, 5, -100, -26, -58, -64, -46, -94, -24, -65, -51, -45, -56);
    poly(c, '#371525', -1, -94, -22, -32, -42, -27, -67, -35, -39, -38);
    line(c, '#ff7940', 1.4, -83, -43, -68, -54, -46, -56, -29, -73, -16, -101, 6, -102, 18, -97);
    c.restore();
    for(let i = 0; i < 170; i++){
        let x = -458 + r() * 427, y = 780 + Math.abs(x + 221) * .4 + r() * 10;
        line(c, '#0c101b', 1.5, x, y, x - 6, y - 6 - r() * 18);
    }
    if (variant) {
        c.globalCompositeOperation = 'source-atop';
        box(c, [
            '#16203926',
            '#9e321122',
            '#17587d77',
            '#50246755',
            '#4a653044'
        ][variant % 5], L, 0, R - L, 900);
    }
    c.restore();
    grain(c, w, h, 13, r);
}

// Vignettes for the chapter selector.

function chapterArt(a, i) {
    let c = a.getContext('2d'), r = seed(231 + i * 1551), theme = i % 5, dark = '#161826', mid = [
        '#78564b',
        '#644a4f',
        '#456179',
        '#453454',
        '#3f5d50'
    ][theme], sun = [
        '#ffbf6d',
        '#ff9863',
        '#c8eaff',
        '#d56d98',
        '#e5c77e'
    ][theme];
    box(c, grad(c, 0, 0, 0, 174, dark, mid, sun), 0, 0, 540, 230);
    let sx = theme === 2 ? 378 : 150;
    glow(c, sx, 89, 128, sun + 'a4', sun + '00');
    oval(c, '#fff4c8', sx, 89, 25);
    for(let n = 0; n < 180; n++)oval(c, n % 3 ? '#fbd9bc1e' : '#1a1a3322', r() * 540, r() * 126, r() * 88, r() * 4, -.085);
    for(let j = 0; j < 3; j++)for(let x = -70; x < 570; x += 16 + r() * 60){
        let y = r() * 50 + 49 + j * 39;
        poly(c, j === 2 ? '#292838' : mid, x - 85, 230, x + 9, y + 2, x + 35, y + 40, x + 53, y + 32, x + 141, 230);
        poly(c, theme === 2 ? '#d7e9ef80' : '#fac1954d', x - 74, 190, x + 9, y + 2, x - 6, y + 46, x + 4, y + 59, x - 15, y + 52);
    }
    for(let j = 0; j < 128; j++)pine(c, r() * 540, 221, 26 + r() * 98, mid, r);
    oval(c, dark, 270, 244, 350, 77);
    if (theme === 0 || theme === 4) {
        for (let j of [
            0,
            1,
            2
        ]){
            let x = [
                348,
                228,
                293
            ][j], y = [
                110,
                93,
                67
            ][j], h = 184 - y;
            box(c, '#b47c50', x - 42, y + 32, 84, h - 32);
            box(c, '#33212b', x + 42, y + 32, 43, h - 32);
            box(c, dark, x + 32, y - 19, 15, 57);
            for(let a = 0; a < 19; a++)oval(c, '#bca29817', x + 40 + a * 1.25, y - 22 - a * 2.1, 7 + a, 3 + a * .41);
            poly(c, '#603629', x, y - 8, x + 57, y - 5, x + 97, y + 46, x - 49, y + 54);
            poly(c, '#d39a63', x - 44, y + 48, x, y, x + 44, y + 48);
            line(c, dark, 7, x - 50, y + 52, x, y - 5, x + 50, y + 52);
            for (let a of [
                -38,
                0,
                38
            ])line(c, dark, 5, x + a, y + Math.abs(a), x + a, 184);
            for(let a = 48; a < h; a += 36){
                box(c, dark, x - 42, y + a, 84, 5);
                for (let xx of [
                    x - 27,
                    x + 11
                ]){
                    box(c, '#31222b', xx - 2, y + a + 7, 19, 25);
                    box(c, '#ffda71', xx, y + a + 9, 15, 21);
                    box(c, '#6e362a', xx + 7, y + a + 9, 2, 21);
                    glow(c, xx + 6, y + a + 18, 23, '#ff902878');
                }
            }
        }
    } else if (theme === 1 || theme === 2) {
        let stone = grad(c, 196, 0, 342, 0, mid, '#322b35', dark);
        for (let x of [
            179,
            362
        ]){
            box(c, stone, x - 15, 59, 31, 146);
            poly(c, dark, x - 22, 71, x, 21, x + 22, 71);
            for(let y = 78; y < 176; y += 18)box(c, '#0b0e1744', x - 17, y, 35, 4);
        }
        poly(c, stone, 198, 183, 198, 93, 270, 38, 343, 93, 343, 182);
        for (let a of [
            66,
            56,
            41
        ]){
            let col = a === 41 ? '#111422' : a > 60 ? dark : mid;
            oval(c, col, 270, 151, a, a + 12);
            box(c, col, 270 - a, 150, 2 * a, 48);
        }
        if (theme === 1) {
            oval(c, sun, 270, 85, 18);
            for(let j = 0; j < 8; j++)line(c, dark, 2.5, 270, 85, 270 + Math.cos(j * tau / 8) * 20, 85 + Math.sin(j * tau / 8) * 20);
        }
        for (let x of [
            219,
            321
        ]){
            line(c, '#9c562f', 4, x, 132, x, 184);
            glow(c, x, 131, 50, '#ff9125aa');
            oval(c, '#ffe698', x, 129, 4, 9);
        }
        for(let i = 0; i < 6; i++)box(c, grad(c, 0, 178 + i * 7, 0, 185 + i * 7, mid, dark), 228 - i * 14, 178 + i * 7, 84 + i * 28, 7);
    } else {
        for(let i = 0; i < 12; i++){
            let x = 190 + r() * 170, y = 48 + r() * 75;
            box(c, dark, x, y, 29, 190 - y);
            poly(c, dark, x - 5, y + 2, x + 14, y - 45, x + 34, y + 2);
            for(let j = 0; j < 7; j++)box(c, sun, x + 6 + Math.floor(r() * 3) * 6, y + 9 + r() * 76, 2, 6);
        }
        for(let i = 0; i < 20; i++){
            let x = 90 + r() * 150, y = 49 + r() * 70;
            line(c, dark, 2, x - 7, y - 4, x, y, x + 6, y - 6);
        }
    }
    for (let side of [
        -1,
        1
    ])for(let j = 0; j < 30; j++){
        let x = 270 + side * (122 + r() * 170);
        pine(c, x, 237, 40 + (Math.abs(x - 270) - 118) * r() * 1.64, dark, r);
    }
    box(c, grad(c, 0, 166, 0, 231, '#0d101600', '#0b1018ed'), 0, 166, 540, 65);
    grain(c, 540, 230, 21, r);
}

function figForChar(c) {
    return {
        shape: 'humanoid',
        like: c.race,
        tall: small(c) ? 4.2 : 5.9,
        cls: c.cls,
        colors: {
            main: '#c5916d',
            second: c.color
        },
        gear: [
            item(c.eq.melee).base,
            c.eq.shield ? 'shield' : '',
            c.eq.armor ? 'armor' : ''
        ].filter(Boolean),
        hair: c.cls === 'M' ? '#e6d7bc' : c.cls === 'P' ? '#d2a454' : '#50362d'
    };
}

function drawFig(c, f, x, y, h, flip = 1, pose = 0, close = false) {
    let a = f.colors?.main || '#ad8263', b = f.colors?.second || '#6b4537', gear = f.gear || [], dark = '#161622', steel = grad, sh = f.shape;
    c.save();
    c.translate(x, y);
    c.scale(flip * h / 100, h / 100);
    c.lineJoin = c.lineCap = 'round';
    let metal = grad(c, -18, 0, 18, 0, '#374056', '#b8c8d0', '#545d72', '#222632', '#d0b890'), gold = grad(c, -12, 0, 12, 0, '#72422a', '#ffdd87', '#9b6736'), cloth = grad(c, -23, 0, 22, 0, dark, b, '#1b1721'), skin = grad(c, -10, 0, 12, 3, '#553027', a, a, '#33232a');
    let limb = (w, col, ...p)=>{
        line(c, dark, w + 1.5, ...p);
        line(c, col, w, ...p);
    };
    if (sh === 'humanoid') {
        let short = [
            'dwarf',
            'halfling',
            'gnome',
            'kobold',
            'skarrik'
        ].includes(f.like), armor = gear.includes('armor') || gear.includes('shield'), mage = f.cls === 'M' || gear.includes('staff'), skel = /skeleton|bones/.test(f.like);
        let giant=/grull|ogre|troll|giant/.test(f.like);
        if (skel) skin = '#d1c3a2';
        poly(c, cloth, -18, -74, 13, -72, 24, -10, -26, -6);
        for (let s of [
            -1,
            1
        ]){
            limb(9, cloth, s * 6, -49, s * 11, -26, s * 12, -9);
            limb(8, '#422c27', s * 12, -24, s * 13, -5, s * 13 + 5, -3);
            if (armor) limb(6, metal, s * 11, -26, s * 12, -12);
        }
        poly(c, armor ? metal : cloth, -18, -76, -5, -83, 13, -80, 20, -72, 11, -53, mage ? 23 : 14, mage ? -5 : -40, -16, mage ? -5 : -40, -12, -54);
        line(c, '#452a1f', 5, -12, -50, 12, -51);
        box(c, gold, -1, -54, 6, 6);
        line(c, '#593724', 4, -14, -76, 10, -54);
        if (giant) {
            poly(c,'#291d1f',-15,-65,-10,-52,11,-54,16,-72,6,-69,0,-62);
            for (let i=0;i<7;i++) {
                let x=-13+i*4.2;
                poly(c,i%2?'#694332':'#472f2a',x,-49,x+5,-49,x+4,-37-(i%3)*3,x+2,-34-(i%2)*3,x,-40);
                oval(c,gold,x+2,-47,.76);
            }
            for (let i=0;i<3;i++) line(c,'#c1a278',1,-10+i*2,-70,-7+i*2,-64);
            line(c,'#392726',4,-14,-53,13,-55);
            box(c,metal,-2,-57,6,6);
        }
        let hand = f.shot ? 33 : 23 + 25 * pose, hy = f.shot ? -68 : -55 - 16 * pose;
        limb(9, cloth, 14, -73, 20, -61, hand, hy);
        oval(c, skin, hand, hy, 5);
        c.save();
        c.translate(hand, hy);
        c.rotate(f.shot ? 0 : f.thrust ? 1.52 : .18 + pose * 1.5);
        if (f.shot) {
            if (/bow/i.test(f.shot)) {
                c.beginPath(); c.moveTo(-9,-36); c.quadraticCurveTo(17,0,-9,36);
                c.strokeStyle='#ae7549'; c.lineWidth=3; c.stroke();
                line(c,'#eee3ba',1.6,-9,-36,-23+pose*16,0,-9,36);
                line(c,'#fee096',2,-23+pose*16,0,19,0);
            } else if (/sling/i.test(f.shot)) {
                let a=pose*5;
                line(c,'#dbab78',2,0,0,Math.cos(a)*24,Math.sin(a)*24-13);
                oval(c,metal,Math.cos(a)*24,Math.sin(a)*24-13,4);
            } else line(c,metal,4,0,0,22*pose,-17);
        } else if (mage || gear.includes('spear')) {
            line(c, '#99603a', 3, 0, -40, 0, 51);
            poly(c, metal, 0, -50, -4, -39, 0, -33, 4, -39);
            if (mage) glow(c, 0, -43, 12, '#bc9aff', '#764bef00');
        } else if (gear.some((v)=>/club|mace|axe|hammer/.test(v))) {
            line(c, '#895636', 4, 0, 7, 0, -28);
            if (gear.includes('club')) {
                let wood=grad(c,-7,0,7,0,'#2a1916','#995537','#b97b4a','#573423','#271d1c');
                poly(c,wood,-2,-7,-7,-32,-6,-39,-2,-38,1,-41,7,-39,7,-30,2,-6);
                for (let j=-4;j<=4;j+=2) line(c,'#311c1870',.6,j,-36,j*.9,-27,j*.4,-14);
                for (let y of [-34,-22]) {
                    line(c,metal,3,-6,y,-1,y+.5,6,y);
                    for(let i of [-4,0,4]) oval(c,'#271a1c',i,y,.7);
                }
                for(let j of [-1,1]) poly(c,metal,j*6,-31,j*11,-32,j*6,-27);
            } else oval(c,metal,0,-28,7,11);
        } else {
            poly(c, metal, -2, -5, -2, -34, 0, -42, 2, -34, 2, -5);
            line(c, gold, 2, -7, -5, 7, -5);
        }
        c.restore();
        limb(9, cloth, -14, -72, -21, -60, -14, -48);
        oval(c, skin, -14, -48, 5);
        for (let s of [
            -1,
            1
        ])oval(c, armor ? metal : cloth, s * 15, -73, 8, 7);
        if (gear.includes('shield') && !f.shot) {
            oval(c, gold, -18, -53, 14, 18);
            oval(c, cloth, -18, -53, 12, 16);
            oval(c, metal, -18, -53, 5, 6);
            if (f.variant%2) line(c,'#eab746',2.3,-26,-45,-10,-61);
        }
        if (f.variant) {
            line(c,['#e8b54c','#7cbdb1','#ac4934'][f.variant%3],3,-11,-70,8,-64);
            oval(c,'#fff0c4',-10,-70,2);
        }
        c.translate(1+pose*3, -88+pose*1.8);
        if (close) c.scale(1.29, 1.29);
        if (short) c.scale(1.15, 1);
        let hair = f.hair || '#362924', hood = mage || f.cls === 'T' || f.cls === 'R';
        oval(c, hood ? cloth : hair, -1, 1, 10, 13);
        poly(c, skin, -7, -5, 6, -7, 9, 2, 6, 10, 1, 12, -6, 8, -8, -1);
        if ([
            'elf',
            'halfelf',
            'goblin',
            'kobold',
            'skarrik'
        ].includes(f.like)) poly(c, a, -6, 0, -16, -6, -9, 5, -6, 6);
        line(c, dark, .94, -5, -.6, 0, .2, 2, .2, 6, -.8);
        for (let s of [
            -1,
            1
        ]){
            oval(c, skel ? dark : '#37242a', 2 + s * 3.6, 1, skel ? 2.6 : 1.65, skel ? 2.6 : .8);
            oval(c, skel ? '#ee5525' : '#ffe8b0', 2 + s * 3.6, 1, .5);
        }
        poly(c, '#734434', 2, 1, 4, 5, 1, 5);
        line(c, '#612e2c', .85, 0, 7, 5, 7);
        if (f.like === 'dwarf' || f.cls === 'F') poly(c, hair, -7, 2, -3, 6, 4, 6, 8, 3, 6, short ? 18 : 10, 0, short ? 22 : 13, -6, 9);
        if (hood) {
            poly(c, cloth, -11, 9, -13, -6, 0, -15, 10, -9, 12, 6, 6, -4, -5, -3);
            line(c, b, 1, -11, 6, -6, -4, 5, -5, 11, 3);
        } else if (armor) {
            oval(c, metal, 0, -5, 10, 6);
            line(c, gold, 1.5, -10, -3, 9, -4);
        } else poly(c, hair, -9, 0, -9, -10, 4, -11, 9, -6, 3, -7, -4, -3);
        if (f.like === 'kobold' || f.like === 'skarrik') {
            poly(c, skin, -5, 4, 7, 2, 15, 6, 11, 10, 3, 11);
            oval(c, '#371d14', 13, 6, 2, 1.5);
            line(c, '#261623', 1, 6, 8, 12, 8);
            poly(c, 'ivory', 5, 8, 7, 12, 8, 8);
            oval(c, '#ffc430', 5, .7, 1.3, .8);
        }
        if (giant) {
            // Heavy brow, broad jaw and tusks. Keep the broken horn on the same individual.
            poly(c,skin,-8,3,-3,4,4,3,10,4,9,11,4,13,-5,12);
            poly(c,'#322021',-5,7,3,6,9,7,6,10,0,9);
            for(let side of [-1,1]) {
                let i=2+side*5;
                poly(c,'#d5c18f',i-1.3,9,i+1.2,9,i+side*1.45,4.1);
                line(c,'#382623',1.8,2+side*1.4,.2,2+side*6,-1.9);
                oval(c,'#f6a244',2+side*3.5,1.1,.68,.55);
                let broken=side===-1 && !(f.variant%2);
                poly(c,'#b8a582',side*7,-5,side*14,-7,side*16,broken?-10:-16,side*13,broken?-10:-12,side*7,-9);
                line(c,'#47342a',1,side*9,-6,side*10,-10);
            }
            poly(c,'#44372f',0,2,5,1,7,4.5,-1,4);
            line(c,'#c29672',.52,-5,-3,-2,0,-3,5);
        }
        if (f.like==='ironking' || f.like==='malvek') {
            poly(c,f.like==='ironking'?metal:gold,-11,-4,-13,-17,-5,-10,0,-19,5,-10,12,-16,10,-4);
            for (let i of [-1,1]) glow(c,2+i*3.5,1,4,f.like==='ironking'?'#c8faff':'#ff571f','#4fb2ff00');
        }
        if (gear.includes('kettle')) {
            box(c, metal, -11, -12, 21, 9);
            line(c, gold, 2, -14, -3, 14, -3);
            line(c, gold, 1, -4, -12, -3, -16, 4, -15, 5, -12);
            for (let i of [
                -9,
                -3,
                4,
                8
            ])oval(c, '#fff2a9', i, -9, 1);
            glow(c, -6, -10, 8, '#ffdb90');
        }
    } else {
        c.transform(1,0,-.18*pose,1-.12*pose,0,0);
        let hide = grad(c, 0, -95, 0, 0, a, b, dark);
        if ([
            'spider',
            'centipede',
            'insect'
        ].includes(sh)) {
            for(let i = 0; i < 6; i++){
                let u = (i - 3) * 17;
                for (let s of [
                    -1,
                    1
                ])limb(3, hide, u, -47, u + s * 21, -84 + i * 4, u + s * 54, -8);
                oval(c, hide, u, -52, 22, 31);
            }
            oval(c, skin, 48, -44, 21, 20);
            for(let i = 0; i < 4; i++)oval(c, '#ff642e', 42 + i * 6, -48, 2.3);
            limb(4, '#dac191', 55, -32, 67, -22, 62, -8);
        } else if ([
            'quadruped',
            'dragon',
            'hydra',
            'bird'
        ].includes(sh)) {
            let wing = sh === 'dragon' || sh === 'bird', rat = f.like?.includes('rat');
            if (wing) for (let s of [
                -1,
                1
            ])poly(c, hide, -10, -38, s * 70, -100, s * 95, -93, s * 78, -80, s * 93, -54, s * 61, -60, s * 50, -40);
            for (let s of [
                -1,
                1
            ])for(let i = 0; i < 2; i++){
                let a = s * 32 + i * 12;
                limb(11, hide, a, -48, a - 6, -23, a - 4, -5, a + 4, -4);
            }
            c.beginPath();
            c.moveTo(-29, -45);
            c.bezierCurveTo(-80, -52, -60, -9, -109, -18);
            c.strokeStyle = rat ? '#ad7866' : a;
            c.lineWidth = rat ? 4 : 10;
            c.stroke();
            oval(c, hide, 0, -48, 54, 29);
            limb(29, hide, 29, -51, 45, -72);
            for(let i = 0; i < (sh === 'hydra' ? 3 : 1); i++){
                c.save();
                c.translate(-i * 36, -i * 5);
                oval(c, hide, 48, -70, 22, 19);
                if (rat) oval(c, '#b87969', 36, -87, 10);
                else poly(c, a, 32, -78, 31, -100, 48, -82, 56, -98, 60, -77);
                poly(c, hide, 43, -74, 79 + pose * 7, -63, 72, -52, 38, -56);
                oval(c, dark, 78, -63, 4);
                line(c, dark, 2, 55, -59, 75, -57);
                oval(c, '#ffab27', 57, -73, 2.6);
                c.restore();
            }
        } else if ([
            'serpent',
            'worm'
        ].includes(sh)) {
            oval(c, hide, 0, -12, 46, 15);
            limb(18, hide, -23, -13, 12, -31, -12, -60, 6, -85);
            oval(c, skin, 13, -86, 19, 13);
            oval(c, 'gold', 18, -89, 3);
        } else {
            if (sh === 'cube') box(c, hide, -45, -98, 90, 98);
            else oval(c, hide, 0, -47, 48, 46);
            for(let i = 0; i < 18; i++){
                let a = i * 2.4;
                oval(c, '#fff2', Math.cos(a) * 32, -47 + Math.sin(a) * 32, 5);
            }
            oval(c, '#fac377', 0, -53, 19, 14);
            oval(c, dark, 3, -53, 6, 13);
        }
    }
    c.restore();
}

function portrait(f, size = 72) {
    let cv = canvas(size * 2, size * 2), c = cv.getContext('2d');
    c.scale(size / 50, size / 50);
    box(c, grad(c, 0, 0, 94, 94, '#11151e', f.colors?.second || '#786454', '#16151e'), 0, 0, 100, 100);
    glow(c, 46, 39, 60, '#fac78169');
    if (f.shape === 'humanoid') drawFig(c, f, 49, 227, 207, 1, 0, true);
    else drawFig(c, f, 45, 95, 82);
    cv.style.width = size + 'px';
    cv.className = 'portrait';
    return cv;
}
