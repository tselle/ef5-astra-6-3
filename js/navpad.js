let padMode = loadText('emberfall.navpad') || (matchMedia('(pointer:coarse)').matches ? 'Right' : 'Off'), repeatTimer, padOwner;

function releasePad() {
    clearTimeout(repeatTimer);
    padOwner = null;
}

function cancelInput() {
    releasePad();
    for (let k of downKeys)blockedKeys.add(k);
    if (X) X.pending = null;
}

function cyclePad() {
    padMode = ({
        Off: 'Right',
        Right: 'Left',
        Left: 'Both',
        Both: 'Off'
    })[padMode] || 'Off';
    try {
        persist({
            'emberfall.navpad': padMode
        });
    } catch  {}
    pads();
}

function pads() {
    let a = $('pads');
    a.replaceChildren();
    if (!X || Combat.active) return;
    let wild = X.map.overland;
    for (let side of [
        'Left',
        'Right'
    ])if (padMode === 'Both' || padMode === side) {
        let pad = div('pad ' + side.toLowerCase());
        for (let [i, k] of [
            ...wild ? 'qweavdzsc' : 'awdqse'
        ].entries()){
            let b = btn((wild ? [
                '↖',
                '↑',
                '↗',
                '←',
                '◆',
                '→',
                '↙',
                '↓',
                '↘'
            ] : [
                '↶',
                '↑',
                '↷',
                '←',
                '↓',
                '→'
            ])[i], (e)=>{
                if (!e.detail) exploreKey(k);
            }, {
                title: (wild ? [
                    'NW',
                    'North',
                    'NE',
                    'West',
                    'Visit',
                    'East',
                    'SW',
                    'South',
                    'SE'
                ] : [
                    'Turn left',
                    'Forward',
                    'Turn right',
                    'Step left',
                    'Back',
                    'Step right'
                ])[i]
            });
            b.onpointerdown = (e)=>{
                e.preventDefault();
                if (padOwner || topPanel()) return;
                padOwner = b;
                b.setPointerCapture(e.pointerId);
                exploreKey(k);
                function repeat() {
                    if (padOwner === b && b.isConnected && !topPanel()) {
                        if (!X.busy) exploreKey(k);
                        repeatTimer = setTimeout(repeat, 60);
                    }
                }
                if (k !== 'v') repeatTimer = setTimeout(repeat, 220);
            };
            b.onpointerup = b.onpointercancel = b.onlostpointercapture = b.onpointerleave = ()=>{
                if (padOwner === b) releasePad();
            };
            b.onpointermove = (e)=>{
                if (padOwner === b && document.elementFromPoint(e.clientX, e.clientY) !== b) releasePad();
            };
            pad.append(b);
        }
        a.append(pad);
    }
}
