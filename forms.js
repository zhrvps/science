/* Answer forms for questions that the paper asked to fill in, tick or draw. Master copy: science-src/shared/forms.js.
   FORMS[type](el, form) draws the form in el and returns
     get()      {missing:"message"} or {text, res:[{r:"yes"|"no", label, note}]}   (table: only text; the AI marks it)
     mark(res)  shows which parts are right, without giving the answer
     lock(show) no more changes; show = also show the right answer in the form */
(function(){
  const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const css=document.createElement("style");css.textContent=`
.ff{display:flex;flex-wrap:wrap;align-items:stretch;gap:8px}
.ff .st{border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--surface);display:flex;flex-direction:column;gap:8px;flex:1 1 170px}
.ff .st>b{font:700 15px/1.3 var(--display)} .ff .ar{align-self:center;font-size:22px;color:var(--muted)}
.ff .bx{display:flex;align-items:center;gap:6px;font-size:15px;color:var(--muted)}
.fin{font:inherit;font-size:17px;color:var(--ink,inherit);background:var(--bg,#fff);border:2px solid var(--line);border-radius:8px;padding:8px 10px;width:100%;min-width:0;box-sizing:border-box}
.fin:focus{outline:none;border-color:var(--blue)} .fin.yes{border-color:var(--good)} .fin.no{border-color:var(--bad)}
.ftab{width:100%;border-collapse:collapse;font-size:16px} .ftab th,.ftab td{border:1px solid var(--line);padding:8px;text-align:left;vertical-align:middle} .ftab textarea{display:block;resize:vertical;font-size:16px} .ftab{table-layout:fixed} .ftab th{font:700 15px/1.3 var(--display)}
.fsvg{display:block;width:100%;max-width:560px;height:auto;background:#fff;border:1px solid var(--line);border-radius:10px;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.fsvg .hit{cursor:pointer} .fsvg text{font-family:Arial,Helvetica,sans-serif}
.fbar{display:flex;gap:8px;flex-wrap:wrap}`;
  document.head.appendChild(css);
  const F=window.FORMS={};

  /* ---- energy boxes: stages with one or more boxes; the order inside a stage does not matter ---- */
  const clean=s=>s.toLowerCase().replace(/[^a-z ]/g," ").replace(/\benerg(y|ies)\b/g," ").replace(/\s+/g," ").trim();
  const near=(a,b)=>{if(a===b)return true;if(b.length<5||Math.abs(a.length-b.length)>1)return false;   // one typing mistake is fine
    let i=0;while(i<a.length&&a[i]===b[i])i++;let j=0;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;return Math.max(a.length,b.length)-i-j<=1||(a.length===b.length&&a.length-i-j===2&&a[i]===b[i+1]&&a[i+1]===b[i])};
  F.fill=(el,f)=>{
    el.innerHTML=`<div class="ff">${f.stages.map((s,i)=>`${i?`<span class="ar" aria-hidden="true">→</span>`:""}<div class="st"><b>${esc(s.label)}</b>${s.boxes.map((b,j)=>`<div class="bx">${j?"+ ":""}<input class="fin" type="text" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(s.label)}, box ${j+1}"> energy</div>`).join("")}</div>`).join("")}</div>`;
    const inp=[...el.querySelectorAll(".fin")];let n=0;const S=f.stages.map(s=>({s,at:s.boxes.map(()=>n++)}));
    return {
      get(){const v=inp.map(x=>x.value.trim());const e=v.findIndex(x=>!x);if(e>=0){inp[e].focus();return {missing:"Fill in every box."}}
        const res=[];S.forEach(({s,at})=>{const left=s.boxes.slice();at.forEach((k,j)=>{const w=clean(v[k]),m=left.findIndex(b=>b.some(a=>near(w,a)));if(m>=0)left.splice(m,1);
          const twice=m<0&&s.boxes.some(b=>b.some(a=>near(w,a)));
          res[k]={r:m>=0?"yes":"no",label:s.label+(at.length>1?`, box ${j+1}`:""),note:m>=0?`“${v[k]}” is right.`:twice?`You wrote “${v[k]}” twice.`:(s.part&&s.part[w])||`“${v[k]}” is not right here. ${s.hint||""}`.trim()}})});
        return {text:S.map(({s,at})=>`${s.label}: ${at.map(k=>v[k]).join(" + ")}`).join(" → "),res}},
      mark(res){inp.forEach((x,i)=>{x.classList.remove("yes","no");x.classList.add(res[i].r)});const b=inp.find((x,i)=>res[i].r==="no");b&&b.focus({preventScroll:true})},
      lock(){inp.forEach(x=>x.disabled=true)}}};

  /* ---- table with empty cells, marked by the AI ---- */
  F.table=(el,f)=>{
    let n=0;const names=[];
    el.innerHTML=`<table class="ftab"><thead><tr>${f.head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${f.rows.map(r=>`<tr>${r.map((c,i)=>{if(c!=="")return `<td>${esc(c)}</td>`;names[n]=`${r[0]}, ${f.head[i].toLowerCase()}`;return `<td><textarea class="fin" rows="3" maxlength="120" aria-label="${esc(names[n++])}"></textarea></td>`}).join("")}</tr>`).join("")}</tbody></table>`;
    const inp=[...el.querySelectorAll(".fin")];
    return {get(){const v=inp.map(x=>x.value.trim()),e=v.findIndex(x=>!x);if(e>=0){inp[e].focus();return {missing:"Fill in every empty cell."}}return {text:v.map((x,i)=>`${names[i]}: ${x}`).join("\n")}},
      mark(res){inp.forEach((x,i)=>{x.classList.remove("yes","no");x.classList.add(res[i].r==="yes"?"yes":"no")})},lock(){inp.forEach(x=>x.disabled=true)}}};

  /* ---- tick the boxes (one try) ---- */
  F.ticks=(el,f)=>{
    el.innerHTML=f.items.map((t,i)=>`<label class="chk"><input type="checkbox" value="${i}"> <span>${esc(t)}</span></label>`).join("");
    const inp=[...el.querySelectorAll("input")];
    return {get(){const on=inp.map(x=>x.checked);if(!on.includes(true))return {missing:"Tick at least one box."};
        return {text:"Ticked: "+f.items.filter((_,i)=>on[i]).join("; "),res:f.items.map((t,i)=>{const ok=on[i]===f.ok.includes(i);return {r:ok?"yes":"no",label:t,note:`You ${on[i]?"ticked":"did not tick"} this${ok?", and that is right.":f.ok.includes(i)?", but it must be kept the same.":", but it does not need to be the same."}`}})}},
      mark(){},lock(){inp.forEach(x=>x.disabled=true)}}};

  /* ---- line graph: tap to put points, the page joins them ---- */
  F.graph=(el,f)=>{
    const W=560,H=360,L=64,R=24,T=26,B=52,X=x=>L+x/f.x.max*(W-L-R),Y=y=>H-B-y/f.y.max*(H-T-B),I="#111";let P=[],off=false,good=false;
    el.innerHTML=`<p class="hint" style="margin:0">Tap the graph to put a point where the line starts, turns or stops. Tap a point again to remove it.</p><svg class="fsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph for your line"></svg><div class="fbar"><button type="button" class="btn ghost" data-g="undo">Undo</button><button type="button" class="btn ghost" data-g="clear">Clear</button><span class="hint" data-g="now" role="status" style="align-self:center"></span></div>`;
    const svg=el.querySelector("svg"),now=el.querySelector("[data-g=now]"),order=[];
    const line=(p,c,w,d)=>`<polyline points="${p.map(([x,y])=>X(x)+","+Y(y)).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${d?` stroke-dasharray="${d}"`:""}/>`;
    const draw=()=>{let s="";
      for(let x=0;x<=f.x.max;x+=f.x.step)s+=`<path d="M${X(x)},${Y(0)}V${Y(f.y.max)}" stroke="#e6e9ef"/>`;for(let y=0;y<=f.y.max;y+=f.y.step)s+=`<path d="M${X(0)},${Y(y)}H${X(f.x.max)}" stroke="#e6e9ef"/>`;
      f.x.ticks.forEach(x=>{s+=`${x?`<path d="M${X(x)},${Y(0)}V${Y(f.y.max)}" stroke="${I}" stroke-dasharray="5 5" opacity=".6"/>`:""}<text x="${X(x)}" y="${Y(0)+22}" font-size="16" text-anchor="middle" fill="${I}">${x}</text>`});
      f.y.ticks.forEach(y=>{s+=`<path d="M${X(0)-7},${Y(y)}H${X(0)+7}" stroke="${I}" stroke-width="2"/><text x="${X(0)-12}" y="${Y(y)+5}" font-size="16" text-anchor="end" fill="${I}">${y}</text>`});
      s+=`<path d="M${X(0)},${T-14}V${Y(0)}H${W-6}" fill="none" stroke="${I}" stroke-width="2.5"/><text x="${X(0)+10}" y="${T-8}" font-size="15" fill="${I}">${esc(f.y.label)}</text><text x="${W-8}" y="${H-8}" font-size="15" text-anchor="end" fill="${I}">${esc(f.x.label)}</text>`;
      if(good)s+=line(f.line,"#1E8A4C",9).replace("/>",' opacity=".35"/>');
      s+=line(P,"#1d4ed8",3.5)+P.map(([x,y])=>`<circle cx="${X(x)}" cy="${Y(y)}" r="7" fill="#1d4ed8" stroke="#fff" stroke-width="2"/>`).join("");svg.innerHTML=s;
      now.textContent=P.length?P.map(([x,y])=>`(${x}, ${y})`).join(" → "):""};
    svg.addEventListener("click",ev=>{if(off)return;const b=svg.getBoundingClientRect(),px=(ev.clientX-b.left)/b.width*W,py=(ev.clientY-b.top)/b.height*H;
      let x=(px-L)/(W-L-R)*f.x.max,y=(H-B-py)/(H-T-B)*f.y.max;if(x<-1.2||x>f.x.max+1||y<-10||y>f.y.max+8)return;
      const lim=(v,m)=>Math.max(0,Math.min(m,v)),snap=(v,t,st,d)=>{const n=t.find(k=>Math.abs(k-v)<=d);return n!==undefined?n:Math.round(v/st)*st};
      x=lim(snap(x,f.x.ticks,f.x.step,.9),f.x.max);y=lim(snap(y,f.y.ticks.concat(0),f.y.step,6),f.y.max);
      const i=P.findIndex(p=>p[0]===x);if(i>=0&&P[i][1]===y){P.splice(i,1);order.splice(order.indexOf(x),1)}else{if(i>=0){P.splice(i,1);order.splice(order.indexOf(x),1)}P.push([x,y]);order.push(x);P.sort((a,b)=>a[0]-b[0])}draw()});
    el.querySelector("[data-g=undo]").onclick=()=>{if(off||!order.length)return;const x=order.pop();P=P.filter(p=>p[0]!==x);draw()};
    el.querySelector("[data-g=clear]").onclick=()=>{if(off)return;P=[];order.length=0;draw()};
    draw();
    const at=(Q,x)=>{for(let i=1;i<Q.length;i++)if(x>=Q[i-1][0]&&x<=Q[i][0]){const [a,b]=[Q[i-1],Q[i]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return null};
    return {get(){if(P.length<2)return {missing:"Put at least two points on the graph."};
        const end=f.line[f.line.length-1][0],res=f.parts.map(p=>{let ok=true;for(let x=p.from;x<=p.to+1e-9;x+=.5){const m=at(P,x),w=at(f.line,x);if(m===null||Math.abs(m-w)>.6)ok=false}return {r:ok?"yes":"no",label:p.label,note:ok?"This part is right.":p.hint}});
        const last=P[P.length-1][0];res.push({r:last===end?"yes":"no",label:"Where the line stops",note:last===end?"This part is right.":f.endHint});
        return {text:"Line: "+P.map(([x,y])=>`(${x} min, ${y}°C)`).join(" → "),res}},
      mark(){},lock(show){off=true;good=!!show;draw();el.querySelectorAll("button").forEach(b=>b.disabled=true)}}};

  /* what makes a drawn circuit right. r(dot) = the piece of wire that the dot belongs to, after the new wires */
  const CHECK={
    /* Tao Nan 2025 P6 Q40d. t1 = battery to recorder, q1 = recorder to A, r1 = B to battery */
    toy(r){const N1=r("t1"),N2=r("q1"),N3=r("r1"),L=[["Bulb 1",r("a1"),r("b1")],["Bulb 2",r("a2"),r("b2")]];
      const res=L.map(([n,a,b],i)=>{const o=L[1-i],is=(x,y)=>(a===x&&b===y)||(a===y&&b===x),fixed=[N1,N2,N3],loose=[a,b].filter(x=>!fixed.includes(x));
        if(a!==b&&is(N1,N2)&&N1!==N2)return {r:"yes",label:n,note:"It lights up only when the toy is hugged, and it is as bright as possible."};
        let t;if(a===b)t="Both ends are joined to the same wire. Will any current flow through this bulb?";
        else if(loose.length&&loose.some(x=>x===o[1]||x===o[2])&&[a,b,o[1],o[2]].some(x=>fixed.includes(x)))t="It is in series with the other bulb. Are the bulbs then as bright as possible?";
        else if(loose.length)t="It is not joined to the circuit at both ends.";
        else if(is(N1,N3))t="Follow the current when nobody hugs the toy. Is this bulb on or off?";
        else t="Follow the current when nobody hugs the toy, and check how bright this bulb is.";
        return {r:"no",label:n,note:t}});
      const bad=N1===N3?"Your wires join the two sides of the battery directly. That is a short circuit.":N1===N2?"Your wires go round the voice recorder, so there is no sound.":N2===N3?"Your wires go round contacts A and B, so the voice plays all the time.":"";
      res.push({r:bad?"no":"yes",label:"The voice recorder still works as before",note:bad||"This part is right."});return res}};
  /* ---- circuit: tap two dots to join them with a wire; tap a wire to remove it ---- */
  F.wire=(el,f)=>{
    const D=f.dots,W=[];let sel=null,off=false,good=false;
    el.innerHTML=`<p class="hint" style="margin:0">Tap a blue dot, then tap another one: a wire joins them. Tap a wire to remove it.</p><svg class="fsvg" viewBox="${f.box}" role="img" aria-label="Circuit to complete"></svg><div class="fbar"><button type="button" class="btn ghost" data-g="undo">Undo</button><button type="button" class="btn ghost" data-g="clear">Clear</button><span class="hint" data-g="now" role="status" style="align-self:center"></span></div>`;
    const svg=el.querySelector("svg"),now=el.querySelector("[data-g=now]");
    const path=([a,b],i)=>{const p=D[a],q=D[b],dx=q.x-p.x,dy=q.y-p.y,n=Math.hypot(dx,dy)||1,k=Math.min(26,n*.14)*(i%2?-1:1);return `M${p.x},${p.y}Q${(p.x+q.x)/2-dy/n*k},${(p.y+q.y)/2+dx/n*k} ${q.x},${q.y}`};
    const draw=()=>{const L=good?f.show:W,c=good?"#1E8A4C":"#1d4ed8";
      svg.innerHTML=f.art+L.map((w,i)=>`<path d="${path(w,i)}" fill="none" stroke="${c}" stroke-width="4"/>${off?"":`<path class="hit" data-w="${i}" d="${path(w,i)}" fill="none" stroke="transparent" stroke-width="16"/>`}`).join("")
       +Object.entries(D).map(([k,d])=>`<circle cx="${d.x}" cy="${d.y}" r="${sel===k?9:6.5}" fill="${sel===k?"#f59e0b":c}" stroke="#fff" stroke-width="2"/>${off?"":`<circle class="hit" data-d="${k}" cx="${d.x}" cy="${d.y}" r="20" fill="transparent"/>`}`).join("");
      now.textContent=off?"":sel?"Now tap the other dot.":W.length?`${W.length} wire${W.length>1?"s":""}`:""};
    svg.addEventListener("click",ev=>{if(off)return;const d=ev.target.dataset.d,w=ev.target.dataset.w;
      if(d){if(sel===null)sel=d;else{if(sel!==d&&!W.some(x=>x.includes(sel)&&x.includes(d)))W.push([sel,d]);sel=null}}else if(w!==undefined&&sel===null)W.splice(+w,1);else sel=null;draw()});
    el.querySelector("[data-g=undo]").onclick=()=>{if(off)return;sel=null;W.pop();draw()};el.querySelector("[data-g=clear]").onclick=()=>{if(off)return;sel=null;W.length=0;draw()};
    draw();
    return {get(){if(!W.length)return {missing:"Draw the wires first."};sel=null;draw();
        const up={},root=k=>{while(up[k]!==undefined)k=up[k];return k},net=k=>D[k].net||k;W.forEach(([a,b])=>{const x=root(net(a)),y=root(net(b));if(x!==y)up[x]=y});
        return {text:"Wires: "+W.map(([a,b])=>`${D[a].name} – ${D[b].name}`).join("; "),res:CHECK[f.check](k=>root(net(k)))}},
      mark(){},lock(show){off=true;sel=null;good=!!show;draw();el.querySelectorAll("button").forEach(b=>b.disabled=true)}}};
})();
