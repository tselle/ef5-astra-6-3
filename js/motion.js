// Presentation only. All positions and outcomes come from the attack record.
// Particle variation is independent of the dice used to play the battle.
const BattleArt = (()=>{
    const tones = {
        mine: ['#604d42','#55483c','#6a5344'], crypt: ['#565763','#6d6d78','#63646a'],
        barrow: ['#5f6676','#707987','#616a79'], pit: ['#674044','#513539','#583840'],
        cave: ['#695946','#625948','#6f614d'], sanctum: ['#80584a','#93695b','#795342'],
        keep: ['#676275','#565160','#6f6779'], street: ['#9c826a','#87745d','#a58a68'],
        swamp: ['#41543c','#505c43','#546243'], hills: ['#706844','#7a714e','#7d764c']
    };
    function ground(w,h,arena,indoor,tiles,proj,diamond,n) {
        let image=canvas(w,h), c=image.getContext('2d'), r=seed(773);
        let colors=tones[arena] || (indoor ? ['#807065','#77665b','#88776c'] : ['#656c43','#647047','#717849']);
        box(c,'#090d12',0,0,w,h);
        box(c,grad(c,0,0,w,h,'#090e15',colors[0]+'80','#090c13'),0,0,w,h);
        for(let t of tiles) {
            let [x,y]=proj(t), road=arena==='road' && Math.abs(t.y-4-Math.sin(t.x*.45))<1.6;
            diamond(c,{x:t.x+.15,y:t.y+.15},'#332b28',1);
            diamond(c,t,road ? '#a48d68' : pick(colors,r));
            for(let i=0;i<11;i++) oval(c,'#241f2030',x+(r()-.5)*n,y+(r()-.5)*n*.42,n*r()*.055,n*.016);
            if (!indoor && !road && r()<.29) for(let i=-2;i<=2;i++) line(c,'#42542a88',1,x,y,x+i*n*.055,y-n*(.08+r()*.14));
            if (indoor && r()<.18) line(c,'#251e223a',1.4,x-n*.51,y+n*.23,x-n*.29,y+n*.04,x-n*.15,y+n*.06,x+n*.07,y-n*.22);
        }
        return image;
    }
    function zone(c,k,t,proj,diamond,n) {
        diamond(c,t,({web:'#c3c1a680',stinking:'#b5a04787',cloudkill:'#8fc35691',incendiary:'#f54f3580',bladebarrier:'#94d0f18a'})[k]||'#b69be988');
        let [x,y]=proj(t);
        if (k==='web') for(let i=-1;i<=1;i++) line(c,'#eeecd980',1.6,x-n*.5,y+i*n*.2,x+n*.5,y-i*n*.2);
        if (k==='bladebarrier') line(c,'#effcffc0',2,x-n*.23,y+n*.2,x+n*.26,y-n*.52);
    }
    function lightning(c,fx,n,proj) {
        let {k,p,cells,origin,t}=fx, r=seed(311), z=clamp((p-.22)*2.7,0,1);
        let path=k==='chain' ? cells : [cells.at(-1) || t];
        let start=proj(origin);
        start[1]-=n*.57;
        c.save();
        c.globalAlpha=clamp((.92-p)*3,0,1);
        for(let i=0;i<path.length;i++) {
            let progress=clamp(z*path.length-i,0,1);
            if (!progress) break;
            let target=proj(path[i]); target[1]-=n*.38;
            let points=[...start];
            for(let j=1;j<=12;j++) {
                let f=j*progress/12;
                points.push(start[0]+(target[0]-start[0])*f,start[1]+(target[1]-start[1])*f+(j===12?0:(r()-.5)*n*.35));
            }
            let width=n*.04*(p<.48 ? .75 : p<.67 ? 3 : 1.25)/(1+i*.25);
            line(c,'#6dacfe90',width*2.3,...points);
            line(c,'#efffff',width,...points);
            start=target;
        }
        c.restore();
    }
    function sigil(c,fx,tile,n,proj) {
        let {p,k}=fx, [x,y]=proj(tile), w=n*.04, z=clamp((p-.18)*2.5,0,1), rise=Math.sin(p*Math.PI);
        let target=fx.targets.find(v=>v.x===tile.x && v.y===tile.y);
        if (!target && k!=='turn') return true;
        if (k==='hands') {
            let cy=y-n*(.48+.1*rise);
            glow(c,x,cy,n*.65*rise,'#ffca58ae');
            oval(c,'#fff1c1',x,cy,n*.115,n*.14);
            for(let j=-2;j<=2;j++) line(c,'#fff1c1',w,x+w*j,cy,x+w*j*1.5,cy-w*(7-Math.abs(j)));
        } else if (['blindness','causeblind','cureblind','pwblind'].includes(k)) {
            let size=n*.28*(k==='cureblind' ? 1-z : z);
            line(c,'#151322',w*2.8,x-size,y-n*.69,x+size,y-n*.69);
            return false;
        } else if (['holdperson','holdpersonc','holdmonster','removepara','freeaction'].includes(k)) {
            let escape=k==='removepara'||k==='freeaction';
            for(let i=0;i<5;i++) {
                let half=n*(.18+(escape?z:1-z)*.39), cy=y-n*i*.17;
                line(c,'#ead185',w,x-half,cy,x,cy+n*.067,x+half,cy);
            }
        } else if (['scare','fear','spook','hide'].includes(k)) {
            let [source]=proj(fx.origin);
            oval(c,'#0a0516a0',x+(x-source)*z*.2,y-z*n*.3,n*.33,n*.56,-.45);
        } else if (['armor','shield','stoneskin','vestment','resist'].includes(k)) {
            for(let i=0;i<6;i++) {
                let theta=i*tau/6+p*2, tx=x+Math.cos(theta)*n*.44, ty=y+Math.sin(theta)*n*.18-n*z*.52;
                poly(c,k==='stoneskin'?'#a39585':'#c5e1f8cf',tx-3*w,ty-4*w,tx+3*w,ty-4*w,tx+3*w,ty+2*w,tx,ty+5*w,tx-3*w,ty+2*w);
            }
        } else if (['haste','slow','invisibility','mirror'].includes(k)) {
            for (let i of [-1,1]) {
                c.save(); c.globalAlpha=.38*rise;
                let sign=k==='mirror'?i:(k==='slow'?-1:1)*(i+2)/3;
                drawFig(c,target.f,x+n*.6*sign*rise,y,n*.134*target.f.tall,target.pc?1:-1);
                c.restore();
            }
        } else return false;
        return true;
    }
    function contact(c,fx,n,proj) {
        let {text,t,p,k}=fx, [a,b]=proj(t), hits=fx.changes.filter(v=>v.delta);
        c.save();
        c.globalAlpha=clamp((1-p)*6,0,1);
        if (['Image','Stone','Ward','Immune','Shield'].includes(text)) {
            let r=seed(571), f=(p-.6)*2.5;
            if (text==='Stone'||text==='Image') for(let j=0;j<16;j++) {
                let x=a+(r()-.5)*f*n*1.45, y=b-n*r()*.87+n*f*f*.5, w=n*.065;
                poly(c,text==='Stone'?'#b3ada8':'#cab3ff',x-w,y+w*2,x-w*1.3,y-w,x+w*1.7,y);
            } else {
                c.beginPath(); c.ellipse(a,b-n*.4,n*.37,n*.6,-.3,0,tau);
                c.strokeStyle='#b1d8ff'; c.lineWidth=n*.045; c.stroke();
            }
        }
        if (fx.drain && k==='melee') {
            let [x,y]=proj(fx.origin);
            for(let j=0;j<9;j++) {
                let f=clamp((p-.6)*3.6-j*.05,0,1);
                glow(c,a+(x-a)*f,b+(y-b)*f-n*(.5+Math.sin(f*Math.PI)*.55),n*.17,'#bcdbff','#769eff00');
            }
        }
        c.font=`bold ${clamp(n*.46,15,27)}px Georgia`;
        c.textAlign='center'; c.shadowBlur=4; c.shadowColor='#000';
        c.fillStyle='#fff3bf';
        if (!hits.length) c.fillText(text||'',a,b-n*1.4-p*22);
        for(let v of hits) {
            let [x,y]=proj(v);
            c.fillStyle=v.delta>0?'#98ffbd':fx.critical?'#ffe071':'#fff1d5';
            c.fillText((fx.critical?'✦ ':'')+bon(v.delta),x,y-n*1.19-p*20);
        }
        c.restore();
    }
    return {ground,zone,lightning,sigil,contact};
})();
