/* the three things they can see from the gate, drawn as they stand this year */
const SIGN = (()=>{const K="#1b2432",C="#f1f2ec";let s=7,o="",id=0;
const R=()=>(s=(s*16807)%2147483647)/2147483647,J=a=>(R()-.5)*a,f=n=>(+n).toFixed(1);
const P=(p,w=1.2,fill="none",z=0,j=1.1,c=K)=>{const q=[];for(let i=0;i<p.length-(z?0:1);i++){const a=p[i],b=p[(i+1)%p.length],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/11));for(let k=0;k<n;k++)q.push([a[0]+(b[0]-a[0])*k/n+J(j),a[1]+(b[1]-a[1])*k/n+J(j)])}if(!z)q.push(p[p.length-1]);o+=`<path d="M${q.map(v=>f(v[0])+" "+f(v[1])).join("L")}${z?"Z":""}" fill="${fill}" stroke="${c}" stroke-width="${f(w)}"/>`};
const H=(p,gap,ang,w=.7,c2=K)=>{const c="sg"+id++,x=p.map(v=>v[0]),y=p.map(v=>v[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),m=[(x0+x1)/2,(y0+y1)/2],r=Math.hypot(x1-x0,y1-y0)/2,ca=Math.cos(ang),sa=Math.sin(ang);o+=`<clipPath id="${c}"><path d="M${p.map(v=>v.join(" ")).join("L")}Z"/></clipPath><g clip-path="url(#${c})">`;for(let t=-r;t<r;t+=gap*(.7+R()*.6)){const a=-r+R()*5,b=r*(R()<.25?R():1);P([[m[0]-sa*t+ca*a,m[1]+ca*t+sa*a],[m[0]-sa*t+ca*b,m[1]+ca*t+sa*b]],w*(.7+R()*.6),"none",0,.7,c2)}o+="</g>"};
const L=(d,w,c=K)=>o+=`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`,F=(d,c=K,w=0)=>o+=`<path d="${d}" fill="${c}" stroke="${K}" stroke-width="${w}"/>`,O=(x,y,r,c=K)=>o+=`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"/>`;
const man=(x,y,k,c=K,arm="M5 -20L16 -12")=>{o+=`<g transform="translate(${x} ${y}) scale(${k})">`;L("M-3 0L-5 16M4 0L5 16",5,c);F("M-8 4Q-10 -22 1 -26Q12 -24 9 4Z",c);O(2,-33,6.6,c);L(arm,4,c);o+="</g>"};
const D={
 // lamps down the valley. n: how many towns have gone dark, out of six
 plague(n){F("M0 0H340V190H0Z");for(let i=0;i<26;i++)O(R()*340,R()*40,.7+R()*.5,C);
  P([[0,62],[50,38],[96,56],[150,26],[204,54],[262,34],[340,60]],1.3,"none",0,1.4,C);
  const T=[[150,60,.34],[196,71,.44],[138,86,.56],[214,104,.72],[116,126,.94],[236,150,1.2]];
  L("M170 50Q204 60 178 68T150 80T196 96T130 116T226 142T150 190",1.2,"#8b929c");
  T.forEach(([x,y,k],i)=>{const dark=i<n,c=dark?"#59616e":C;
   for(const[dx,h]of[[-26,15],[-4,19],[19,14]]){const X=x+dx*k,w=17*k,hh=h*k;P([[X,y],[X,y-hh],[X+w/2,y-hh-9*k],[X+w,y-hh],[X+w,y]],dark?.8:1.2,K,1,.5,c);
    if(!dark)F(`M${f(X+w*.3)} ${f(y-hh*.25)}h${f(w*.38)}v${f(-hh*.5)}h${f(-w*.38)}z`,C)}
   if(dark&&i>2)L(`M${f(x+32*k)} ${f(y)}v${f(-11*k)}m${f(-4*k)} ${f(3*k)}h${f(8*k)}`,1,c)});
  P([[0,178],[60,170],[130,177],[210,171],[340,180],[340,200],[0,200]],1.3,K,1,1,C);
  man(58,164,.72,C,"M5 -20L18 -30");man(82,168,.5,C)},
 // the marks on the rock. n: which mark the water has reached
 flood(n){const lv=[160,136,108,80,68][n];
  for(let i=0;i<3+n*9;i++){const x=R()*340,y=R()*60;L(`M${f(x)} ${f(y)}l-4 ${f(14+R()*16)}`,.7)}
  const rock=[[168,200],[176,120],[164,70],[186,22],[236,8],[300,16],[340,10],[340,200]];P(rock,1.8,C,1);H([[262,12],[340,8],[340,200],[284,200]],4,1.25,.8);H([[168,196],[176,120],[168,82],[186,90],[196,200]],4,1.9,.7);
  [136,108,80].forEach((y,i)=>{L(`M190 ${y}l${34+i*16} ${f(J(2))}`,3.4);for(let q=0;q<i+1;q++)L(`M${236+i*16+q*6} ${y-6}v10`,1.8)});
  P([[0,70],[40,58],[90,72],[140,60],[172,74]],1.1);
  P([[0,166],[40,158],[90,164],[150,174],[170,200],[0,200]],1.3,C,1);L("M44 162Q38 100 48 46M46 92L24 56M46 78L72 48",5);for(let i=0;i<22;i++)L(`M${f(16+R()*64)} ${f(38+R()*30)}l${f(J(10))} -6`,1);
  if(n>3)F("M12 30Q48 46 86 28L76 48Q48 56 24 49Z",C,1.8);
  F(`M0 ${lv+2}Q60 ${lv-3} 120 ${lv+1}T250 ${lv}T340 ${lv+1}V200H0Z`,K);for(let i=0;i<16;i++){const x=R()*300,y=lv+8+R()*(190-lv);L(`M${f(x)} ${f(y)}q10 -3 ${f(14+R()*18)} 0`,.9,C)}
  // the one who watches the rock
  const bx=130,by=lv;F(`M${bx-40} ${by-9}Q${bx} ${by+7} ${bx+36} ${by-10}L${bx+26} ${by+5}H${bx-28}Z`,C,1.5);man(bx-4,by-12,.72,K,"M5 -20L30 -24")},
 // the wall under the lake. n: how much of it there is
 drought(n){const lv=[92,104,124,168,188][n];O(286,30,15,C);o+=`<circle cx="286" cy="30" r="15" fill="none" stroke="${K}" stroke-width="1.5"/>`;if(n>2)for(let i=0;i<14;i++){const a=i/14*6.28;L(`M${f(286+Math.cos(a)*20)} ${f(30+Math.sin(a)*20)}l${f(Math.cos(a)*7)} ${f(Math.sin(a)*7)}`,1.2)}
  P([[0,70],[50,46],[104,66],[160,40],[222,64],[280,54],[340,72]],1.3);H([[104,66],[160,40],[222,64],[216,82],[112,82]],4,1.1,.7);
  P([[0,88],[90,84],[200,87],[340,84],[340,200],[0,200]],1.3,C,1);
  // the old wall, with a door in it
  P([[112,200],[114,118],[128,118],[128,110],[142,110],[142,118],[196,117],[196,109],[212,109],[212,117],[238,118],[240,200]],1.8,C,1);
  for(let y=128;y<196;y+=11)for(let x=116+((y/11|0)%2)*9;x<232;x+=18)P([[x,y],[x+17,y],[x+17,y+10],[x,y+10]],.8,"none",1,.5);
  F("M166 200V160Q176 146 187 160V200Z");
  if(n>1)for(let i=0;i<8+n*7;i++){const x=R()<.5?R()*100:246+R()*90,y=lv-26+R()*24;if(y>90)L(`M${f(x)} ${f(y)}l${f(8+R()*8)} ${f(J(6))}l${f(J(8))} 7`,.9)}
  F(`M0 ${lv}Q80 ${lv-3} 170 ${lv}T340 ${lv}V200H0Z`);for(let i=0;i<14;i++)L(`M${f(R()*310)} ${f(lv+7+R()*(192-lv))}h${f(10+R()*18)}`,.9,C);
  if(n<2){F(`M62 ${lv-7}Q86 ${lv+5} 110 ${lv-8}L104 ${lv+4}H70Z`,C,1.4);man(84,lv-10,.6,K,"M5 -20L26 -30")}else if(n<4){man(62,lv-14,.72,K,"M5 -20L28 -22")}else{man(62,160,.72,K,"M5 -20L28 -22");man(150,100,.5,K);man(204,99,.5,K)}}};
return(k,n)=>{const h=190;n=k==="plague"?[0,1,2,3,5][n]:n;s=7777+n*13+k.length*101;o="";D[k](n);return`<svg class="ink" viewBox="0 0 340 ${h}" stroke-linecap="round" stroke-linejoin="round"><rect width="340" height="${h}" fill="${C}"/>${o}</svg>`}})();
// what it looks like now, in a line
const see9 = (k) => {
  const n = lev9(S, k),
    V = VIEW9[k];
  return n ? V.up[n] : { drought: "The lake is full.", flood: "The river is well under the marks.", plague: "Every lamp up the valley is lit." }[k];
};
// somebody cuts a notch in the gatepost every year. It is as long as it was bad
const notch9 = (k) => {
  const h = S.sg?.h[k] || [],
    w = 320 / Math.max(40, h.length);
  return `<svg viewBox="0 0 320 42" role="img" aria-label="How it has been, every year" style="display:block;margin-top:4px">${h
    .map((n, i) => `<rect x="${(i * w).toFixed(1)}" y="${39 - (n ? 3 + n * 8.5 : 1.5)}" width="${Math.max(1, w - 1.2).toFixed(1)}" height="${n ? 3 + n * 8.5 : 1.5}" fill="var(--ink)"/>`)
    .join("")}<path d="M0 40.5H320" stroke="var(--ink)"/></svg>`;
};
const HAD9 = (q) =>
  typeof q.have === "number" && q.want > 1
    ? [`${fmt(Math.floor(q.have))} of ${fmt(q.want)}`, q.v < 0.35]
    : q.v > 0.97
      ? ["Done", 0]
      : q.v > 0.7
        ? ["Nearly", 0]
        : q.v > 0.4
          ? ["About half", 0]
          : q.v > 0.08
            ? ["A start", 1]
            : ["Nothing yet", 1];
// what there is to see of it now. It changes when it goes up or down, and when it gets close
const sign9 = (k) => [k, lev9(S, k), S.fate.k === k ? S.fate.said : 0, S.fate.on ? 1 : 0].join();
const sign = (k) => {
  S.sg = S.sg || newSigns(S);
  const c0 = S.fate.said > 1 && !S.fate.done ? S.fate.k : S.sg.say?.k;
  if (c0 === k) S.sg.read = sign9(k);
  const F = S.fate,
    it = F.said > 1 && F.k === k && !F.done,
    p = it ? (F.on ? F.p : ready(S)) : 0,
    f = it ? feel9(p) : null,
    care = it || (F.said < 2 && FEAR[k]());
  veil(
    `<div class="pic">${SIGN(k, lev9(S, k))}<h2>${it ? FATE[k].n : VIEW9[k].n}</h2><p class="q">${it ? (F.on ? FATE[k].on : when9(S)) : VIEW9[k].q}</p></div><p style="margin:0 0 2px">${see9(k)}</p>${notch9(k)}<p class="dim" style="margin:2px 0 0;font-size:15px">A notch for every year they have been here. The longer it is, the further it went.</p>${
      care
        ? `<h3 style="font-size:21px;margin-top:14px">${it ? "What they have against it" : "If it ever came to the worst"}</h3>${it ? `<p class="${f[1] ? "bad" : "good"}" style="margin:0">${f[0]}.</p>${lapsed()}` : ""}<ul class="rows">${needs(S, count(S), k)
            .sort((a, b) => b.w - a.w)
            .map((q) => [q, HAD9(q)])
            .map(([q, [t, b]]) => `<li><span style="flex:1;min-width:0;padding-right:12px">${q.n}</span><span${b ? ' class="bad"' : ""} style="flex:none;white-space:nowrap">${t}</span></li>`)
            .join("")}</ul><p class="dim">${it && F.on ? "There is nothing more to be done about it now." : "The ones at the top count for the most."}</p>`
        : ""
    }<div class="see9">${SIGNS.filter((q) => q !== k)
      .map((q) => `<button type="button" data-sign="${q}">${SIGN(q, lev9(S, q))}<span>${VIEW9[q].n}</span></button>`)
      .join("")}</div>${X}`,
    "coming",
  );
};
