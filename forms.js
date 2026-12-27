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

  /* ---- circuit: free drawing. Drag from a dot or a wire to draw a wire, drag a bulb to move it, tap a wire to remove it.
     The circuit is really calculated, so every correct way to draw it is right.
     f.nodes, f.wires, f.sources, f.loads, f.contact: the part of the circuit that is already there.
     f.parts: things that can be moved: bulb (symbol), lamp (side view: tip and side), battery (tap to turn round), switch, box. ---- */
  const KIND={bulb:{t:[[-36,0],[36,0]],r:10,hit:(x,y)=>Math.hypot(x,y)<24,m:[44,24,44,40]},lamp:{t:[[0,64],[17,40],[-17,40]],r:10,hit:(x,y)=>Math.abs(x)<29&&y>-30&&y<56,m:[34,34,34,72]},
    battery:{t:[[-50,0],[50,0]],hit:(x,y)=>Math.abs(x)<44&&Math.abs(y)<22,m:[58,24,58,24],tap:1},switch:{t:[[0,-28],[0,28]],hit:(x,y)=>Math.abs(x)<20&&Math.abs(y)<20,m:[34,36,24,36]},ball:{t:[[-26,0],[26,0]],hit:(x,y)=>Math.abs(x)<17&&y>-42&&y<16,m:[34,50,34,34]},box:{t:[[-38,0],[38,0]],r:100,hit:(x,y)=>Math.abs(x)<26&&Math.abs(y)<24,m:[46,28,70,28]}};
  F.circuit=(el,f)=>{
    const V=3,FULL=.97*V,ns="N",K_=i=>KIND[f.parts[i].k],isB=i=>/bulb|lamp/.test(f.parts[i].k),lights=f.parts.map((_,i)=>i).filter(isB),box=f.parts.findIndex(q=>q.k==="box"),load=box>=0||(f.loads||[]).length>0;let S,hist=[],hug=false,seen=false,off=false,right=null,showing=false,drag=null;
    const place=s=>s.B.forEach((b,i)=>K_(i).t.forEach(([dx,dy],j)=>{s.N["abc"[j]+i]={x:b.x+dx,y:b.y+dy,t:1}}));
    const fresh=()=>{const s={n:0,N:{},E:[],B:f.parts.map(b=>({x:b.x,y:b.y,f:b.f||0}))};
      for(const k in f.nodes)s.N[k]={x:f.nodes[k][0],y:f.nodes[k][1],t:1};
      place(s);
      f.wires.forEach(([a,b,...m])=>s.E.push({a,b,p:[f.nodes[a],...m,f.nodes[b]].map(p=>[...p]),fix:1}));return s};
    const G=()=>showing&&right?right:S,dist=(p,x,y)=>Math.hypot(p[0]-x,p[1]-y);
    const nearNode=(s,x,y,r,not)=>{let b=null,d=r;for(const k in s.N){if(k===not)continue;const e=Math.hypot(s.N[k].x-x,s.N[k].y-y);if(e<d){d=e;b=k}}return b};
    const nearEdge=(s,x,y,r)=>{let b=null,d=r;s.E.forEach((e,i)=>{for(let k=1;k<e.p.length;k++){const [ax,ay]=e.p[k-1],[bx,by]=e.p[k],L=(bx-ax)**2+(by-ay)**2||1,u=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/L)),px=ax+u*(bx-ax),py=ay+u*(by-ay),q=Math.hypot(px-x,py-y);if(q<d){d=q;b={i,k,x:px,y:py}}}});return b};
    const split=(s,h)=>{const e=s.E[h.i],id=ns+(++s.n);s.N[id]={x:h.x,y:h.y};s.E.splice(h.i,1,{a:e.a,b:id,p:[...e.p.slice(0,h.k),[h.x,h.y]],fix:e.fix,g:e.g},{a:id,b:e.b,p:[[h.x,h.y],...e.p.slice(h.k)],fix:e.fix,g:e.g});return id};
    const pick=(s,x,y,not)=>{const n=nearNode(s,x,y,17,not);if(n)return n;const h=nearEdge(s,x,y,14);return h?split(s,h):null};
    const thin=(p,eps)=>{if(p.length<3)return p;const [a,b]=[p[0],p[p.length-1]],L=dist(a,b[0],b[1])||1;let m=0,at=0;for(let i=1;i<p.length-1;i++){const d=dist(a,b[0],b[1])<1?dist(p[i],a[0],a[1]):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/L;if(d>m){m=d;at=i}}return m<=eps?[a,b]:[...thin(p.slice(0,at+1),eps).slice(0,-1),...thin(p.slice(at),eps)]};
    const add=(s,from,pts)=>{const [x,y]=pts[pts.length-1];let to=pick(s,x,y,from);if(!to){to=ns+(++s.n);s.N[to]={x,y}}
      const p=pts.slice();p[0]=[s.N[from].x,s.N[from].y];p[p.length-1]=[s.N[to].x,s.N[to].y];s.E.push({a:from,b:to,p:thin(p,p.every(q=>Math.abs((p[p.length-1][0]-p[0][0])*(p[0][1]-q[1])-(p[0][0]-q[0])*(p[p.length-1][1]-p[0][1]))/(dist(p[0],...p[p.length-1])||1)<9)?99:3.5),g:s.g=(s.g||0)+1})};

    /* what you see is what counts: a wire that runs through a dot is joined there */
    const weld=s=>{for(let again=1,n=0;again&&n<40;n++){again=0;const deg={};s.E.forEach(e=>{deg[e.a]=(deg[e.a]||0)+1;deg[e.b]=(deg[e.b]||0)+1});
      for(const k in s.N){if(!(/^[abc]\d/.test(k)||deg[k]>2))continue;const {x,y}=s.N[k],i=s.E.findIndex(e=>e.a!==k&&e.b!==k&&nearEdge({E:[e]},x,y,4.5));if(i<0)continue;
        const h=nearEdge({E:[s.E[i]]},x,y,4.5),e=s.E[i];s.E.splice(i,1,{a:e.a,b:k,p:[...e.p.slice(0,h.k),[x,y]],fix:e.fix,g:e.g},{a:k,b:e.b,p:[[x,y],...e.p.slice(h.k)],fix:e.fix,g:e.g});again=1;break}}};
    /* ---- the electricity ---- */
    const solve=(s,closed)=>{const up={},root=k=>{while(up[k]!==undefined)k=up[k];return k},join=(a,b)=>{a=root(a);b=root(b);if(a!==b)up[a]=b},ri=.03;
      s.E.forEach(e=>join(e.a,e.b));if(closed&&f.contact)join(...f.contact);f.parts.forEach((q,i)=>{if((q.k==="switch"&&closed)||(q.k==="ball"&&closed&&(closed===true||closed.includes(i))))join("a"+i,"b"+i);if(q.k==="lamp")join("b"+i,"c"+i)});
      const src=(f.sources||[]).map(([m,q,v])=>[root(m),root(q),v]);f.parts.forEach((q,i)=>{if(q.k==="battery")src.push([root((s.B[i].f?"b":"a")+i),root((s.B[i].f?"a":"b")+i),1.5])});
      const L=[...(f.loads||[]).map(([a,b,r])=>["L",a,b,r]),...f.parts.map((q,i)=>[i,"a"+i,"b"+i,KIND[q.k].r]).filter(x=>x[3])].map(([i,a,b,r])=>[i,root(a),root(b),r]);
      const K=[...new Set([...L.flatMap(x=>[x[1],x[2]]),...src.flatMap(x=>[x[0],x[1]])])],n=K.length,M=K.map((_,i)=>K.map((_,j)=>i===j?1e-7:0).concat(0)),ix=k=>K.indexOf(k);
      const res=(a,b,r)=>{const i=ix(a),j=ix(b);if(i===j)return;M[i][i]+=1/r;M[j][j]+=1/r;M[i][j]-=1/r;M[j][i]-=1/r};L.forEach(x=>res(x[1],x[2],x[3]));
      src.forEach(([m,q,v])=>{if(m===q)return;res(m,q,ri);M[ix(q)][n]+=v/ri;M[ix(m)][n]-=v/ri});
      for(let i=0;i<n;i++){let m=i;for(let k=i+1;k<n;k++)if(Math.abs(M[k][i])>Math.abs(M[m][i]))m=k;[M[i],M[m]]=[M[m],M[i]];for(let k=0;k<n;k++)if(k!==i){const c=M[k][i]/M[i][i];for(let j=i;j<=n;j++)M[k][j]-=c*M[i][j]}}
      const v=k=>M[ix(k)][n]/M[ix(k)][ix(k)],short=src.some(([m,q,e])=>m===q||Math.abs(e-(v(q)-v(m)))/ri>8),R={short,v:{},same:{},root};
      L.forEach(([i,a,b])=>{R.v[i]=short?0:Math.abs(v(a)-v(b));R.same[i]=a===b});return R};
    const loud=R=>R.v[box>=0?box:"L"]>.5&&!R.short,level=(R,i)=>{const p=R.v[i]/V;return p<.03?"off":p>.97?"bright":"dim"};

    /* ---- drawing ---- */
    const contact=c=>{if(f.deco!=="toy")return "";const x=c?293:345;return `<g><rect x="${x}" y="264" width="13" height="74" fill="${c?"#fde68a":"#fff"}" stroke="#111" stroke-width="2"/><path d="M${x+15},256V346" stroke="#111" stroke-width="5"/><text x="${x+26}" y="297" font-size="14" fill="#111">metal</text><text x="${x+26}" y="314" font-size="14" fill="#111">contact</text></g>`},
      sound=`<path d="M320,196q8,12 0,24M331,190q12,18 0,36M342,184q16,24 0,48" fill="none" stroke="#1E8A4C" stroke-width="3.5" stroke-linecap="round"/>`;
    el.innerHTML=`<p class="hint" style="margin:0"><b>Draw a wire:</b> press on a dot or a wire, and drag. <b>${f.parts.every((_,i)=>isB(i))?"Move a bulb":"Move a part"}:</b> drag it. ${f.parts.some(q=>q.k==="battery")?"<b>Turn a battery round:</b> tap it. ":""}<b>Remove a wire:</b> tap it. Wires join only where there is a dot.</p><svg class="fsvg" style="touch-action:none;max-width:640px" viewBox="${f.box}" role="img" aria-label="Circuit to complete"></svg><div class="fbar"><button type="button" class="btn ghost" data-g="undo">Undo</button><button type="button" class="btn ghost" data-g="clear">Start again</button><button type="button" class="btn" data-g="hug" hidden></button><button type="button" class="btn ghost" data-g="swap" hidden></button></div><p class="hint" data-g="now" role="status" style="margin:0;min-height:4.8em"></p>`;
    const svg=el.querySelector("svg"),B=k=>el.querySelector(`[data-g=${k}]`),[bx,by,bw,bh]=f.box.split(" ").map(Number);
    const curve=p=>p.length<3?`M${p.map(q=>q.join()).join("L")}`:`M${p[0].join()}`+p.slice(1,-1).map((q,i)=>{const r=p[i+2],e=i===p.length-3?r:[(q[0]+r[0])/2,(q[1]+r[1])/2];return `Q${q.join()} ${e.map(z=>z.toFixed(1)).join()}`}).join("");
    const draw=()=>{const s=G(),R=solve(s,hug),deg={};s.E.forEach(e=>{deg[e.a]=(deg[e.a]||0)+1;deg[e.b]=(deg[e.b]||0)+1});const c=showing?"#1E8A4C":"#1d4ed8";let h=f.art0+contact(hug);
      s.E.forEach(e=>{h+=e.fix?`<polyline points="${e.p.map(q=>q.join()).join(" ")}" fill="none" stroke="#111" stroke-width="3.5"/>`:`<path d="${curve(e.p)}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`});
      if(drag&&drag.pts)h+=`<path d="${curve(drag.pts)}" fill="none" stroke="#f59e0b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
      s.B.forEach((b,i)=>{const k=f.parts[i].k,I="#111",st=`stroke="${I}" stroke-width="3"`,name=f.parts[i].name||"",T=(x,y,s,z=13,a="middle")=>`<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}" fill="${I}">${s}</text>`;
        if(isB(i)){const p=Math.min(1,(R.v[i]/V)**2),on=seen&&p>.001,cy=k==="lamp"?b.y-2:b.y,fill=on?`rgba(253,224,71,${(.35+.65*p).toFixed(2)})`:"#fff";if(on)h+=`<circle cx="${b.x}" cy="${cy}" r="${(k==="lamp"?30:20)+22*p}" fill="#facc15" opacity="${.18+.4*p}"/>`;
          if(k==="bulb"){const d=17*.707;h+=`<path d="M${b.x-36},${b.y}H${b.x+36}" stroke="${I}" stroke-width="3.5"/><circle cx="${b.x}" cy="${b.y}" r="17" fill="${fill}" ${st}/><path d="M${b.x-d},${b.y-d}L${b.x+d},${b.y+d}M${b.x-d},${b.y+d}L${b.x+d},${b.y-d}" ${st}/>`+T(b.x,b.y+35,name)}
          else h+=`<circle cx="${b.x}" cy="${b.y-2}" r="27" fill="${fill}" ${st}/><rect x="${b.x-17}" y="${b.y+22}" width="34" height="32" fill="#fff" ${st}/><path d="M${b.x-10},${b.y+55}H${b.x+10}L${b.x+5},${b.y+64}H${b.x-5}Z" fill="${I}"/>`+T(b.x+34,b.y-14,name,14,"start")}
        if(k==="battery"){const l=b.f?"+":"−",q=b.f?"−":"+",nx=b.f?b.x-46:b.x+37;h+=`<path d="M${b.x-50},${b.y}H${b.x+50}" stroke="${I}" stroke-width="3.5"/><rect x="${b.x-37}" y="${b.y-18}" width="74" height="36" rx="6" fill="#fff" ${st}/><rect x="${nx}" y="${b.y-8}" width="9" height="16" fill="${I}"/>`+T(b.x-22,b.y+7,l,22)+T(b.x+22,b.y+7,q,22)}
        if(k==="switch")h+=`<path d="M${b.x},${b.y+28}L${hug?b.x:b.x-24},${b.y-(hug?28:16)}" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`+T(b.x+12,b.y+5,name,14,"start");
        if(k==="ball")h+=(hug||!seen?`<circle cx="${b.x}" cy="${b.y-26}" r="15" fill="#8a94a6" ${st}/>`:"")+`<path d="M${b.x-26},${b.y}H${b.x-12}M${b.x+12},${b.y}H${b.x+26}" stroke="${I}" stroke-width="3.5"/><rect x="${b.x-12}" y="${b.y-11}" width="9" height="22" fill="#fff" ${st}/><rect x="${b.x+3}" y="${b.y-11}" width="9" height="22" fill="#fff" ${st}/>`+T(b.x,b.y+29,name);
        if(k==="box"){h+=`<path d="M${b.x-38},${b.y}H${b.x+38}" stroke="${I}" stroke-width="3.5"/><rect x="${b.x-23}" y="${b.y-22}" width="46" height="44" fill="#fff" ${st}/>`+T(b.x,b.y+7,name,20);if(seen&&loud(R))h+=`<path d="M${b.x+30},${b.y-20}q7,8 2,16M${b.x+40},${b.y-26}q12,14 4,24" fill="none" stroke="#1E8A4C" stroke-width="3.5" stroke-linecap="round"/>`}});
      for(const k in s.N){const n=s.N[k],bulb=/^[abc]\d/.test(k);if(bulb||deg[k]>2||(n.t&&f.dots.includes(k)))h+=`<circle cx="${n.x}" cy="${n.y}" r="6" fill="${c}" stroke="#fff" stroke-width="1.5"/>`;else if(!n.t&&deg[k]===1)h+=`<circle cx="${n.x}" cy="${n.y}" r="6" fill="#fff" stroke="#C23B3B" stroke-width="3"/>`}
      if(seen&&f.deco==="toy"&&loud(R))h+=sound;if(seen&&R.short)h+=`<text x="${bx+bw/2}" y="${by+bh-8}" font-size="17" font-weight="700" text-anchor="middle" fill="#C23B3B">Short circuit! Too much current flows.</text>`;
      svg.innerHTML=h;B("hug").textContent=hug?f.release:f.press;if(seen)B("hug").hidden=false;B("hug").style.visibility=seen?"":"hidden";   /* keeps its place, so that the page does not jump while he draws */
      if(seen)B("now").textContent=`${hug?f.pressed:f.released}: ${lights.map(i=>`${f.parts[i].name} is ${level(R,i)}`).join(", ")}${load?`; ${loud(R)?f.loadOn:f.loadOff}`:""}.`;
      else B("now").textContent=drag&&drag.pts?"Let go on a dot or a wire to join it.":""};
    const at=ev=>{const r=svg.getBoundingClientRect();return [Math.max(bx+6,Math.min(bx+bw-6,bx+(ev.clientX-r.left)/r.width*bw)),Math.max(by+6,Math.min(by+bh-6,by+(ev.clientY-r.top)/r.height*bh))]};
    const keep=()=>{hist.push(JSON.stringify(S));if(hist.length>60)hist.shift()};
    svg.addEventListener("pointerdown",ev=>{if(off||drag||showing)return;const [x,y]=at(ev);ev.preventDefault();try{svg.setPointerCapture(ev.pointerId)}catch(e){}
      const n=nearNode(S,x,y,16),b=S.B.findIndex((q,i)=>K_(i).hit(x-q.x,y-q.y));
      if(n){keep();drag={id:ev.pointerId,from:n,pts:[[S.N[n].x,S.N[n].y]]}}
      else if(b>=0)drag={id:ev.pointerId,b,x,y,dx:S.B[b].x-x,dy:S.B[b].y-y}
      else{const h=nearEdge(S,x,y,15);if(h)drag={id:ev.pointerId,h,x,y}}});
    svg.addEventListener("pointermove",ev=>{if(!drag||ev.pointerId!==drag.id)return;const [x,y]=at(ev);
      if(drag.h){if(Math.hypot(x-drag.x,y-drag.y)<8)return;keep();const n=split(S,drag.h);drag={id:drag.id,from:n,pts:[[S.N[n].x,S.N[n].y]]}}
      if(drag.b!==undefined&&!drag.on){if(Math.hypot(x-drag.x,y-drag.y)<5)return;keep();drag.on=1}
      hug=false;seen=false;
      if(drag.pts){const l=drag.pts[drag.pts.length-1];if(dist(l,x,y)>5)drag.pts.push([x,y])}
      else{const b=S.B[drag.b],m=K_(drag.b).m,nx=Math.max(bx+m[0],Math.min(bx+bw-m[2],x+drag.dx)),ny=Math.max(by+m[1],Math.min(by+bh-m[3],y+drag.dy)),mx=nx-b.x,my=ny-b.y;b.x=nx;b.y=ny;
        ["a","b","c"].slice(0,K_(drag.b).t.length).forEach(t=>{const k=t+drag.b;S.N[k].x+=mx;S.N[k].y+=my;S.E.forEach(e=>{const m=e.p.length-1;if(e.a===k)e.p.forEach((q,i)=>{const w=1-i/m;q[0]+=mx*w;q[1]+=my*w});if(e.b===k)e.p.forEach((q,i)=>{const w=i/m;q[0]+=mx*w;q[1]+=my*w})})})}
      draw()});
    const up=ev=>{if(!drag||ev.pointerId!==drag.id)return;const d=drag;drag=null;
      if(d.h){const e=S.E[d.h.i];if(!e.fix){keep();S.E=S.E.filter(z=>z.g!==e.g);tidy();hug=seen=false}}
      else if(d.b!==undefined){if(d.on)weld(S);else if(K_(d.b).tap&&ev.type==="pointerup"){keep();S.B[d.b].f=1-S.B[d.b].f;hug=seen=false}}
      else if(d.pts){const len=d.pts.reduce((a,p,i)=>i?a+dist(p,...d.pts[i-1]):0,0);if(ev.type==="pointercancel"||len<16)S=JSON.parse(hist.pop());else{add(S,d.from,d.pts);weld(S)}}
      draw()};
    svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);
    /* loose points that no wire uses any more */
    const tidy=()=>{for(const k in S.N)if(!S.N[k].t&&!S.E.some(e=>e.a===k||e.b===k))delete S.N[k]};
    B("undo").onclick=()=>{if(off||!hist.length)return;S=JSON.parse(hist.pop());hug=seen=false;draw()};
    B("clear").onclick=()=>{if(off)return;keep();S=fresh();hug=seen=false;draw()};
    B("hug").onclick=()=>{hug=!hug;draw()};B("swap").onclick=()=>{showing=!showing;B("swap").textContent=showing?"Show my drawing":"Show a right answer";draw()};
    S=fresh();draw();
    return {get(){if(!S.E.some(e=>!e.fix))return {missing:"Draw the wires first."};const O=solve(S,false),C=solve(S,true);
        const say=R=>lights.map(i=>`${f.parts[i].name} ${level(R,i)}`).join(", ")+(load?`, ${loud(R)?f.loadOn:f.loadOff}`:"");
        return {key:JSON.stringify([S.E,S.B]),text:`Drew ${new Set(S.E.filter(e=>!e.fix).map(e=>e.g)).size} wires. ${f.pressed}: ${say(C)}. ${f.released}: ${say(O)}.${C.short||O.short?" Short circuit.":""}`,res:CHECK[f.check](O,C,V,S,solve)}},
      mark(){seen=true;hug=true;draw()},
      lock(show){off=true;seen=true;hug=true;B("undo").hidden=B("clear").hidden=true;if(show){right=fresh();right.B=f.show.parts.map(([x,y,z])=>({x,y,f:z||0}));place(right);f.show.wires.forEach(p=>add(right,pick(right,...p[0]),p.map(q=>[...q])));B("swap").hidden=false;B("swap").textContent="Show a right answer"}draw()}}};
  /* O, C: the circuit when the contacts or the switch are open / closed. v = voltage of "L" (fixed load) and of the parts */
  const SAME="Both ends are joined to the same wire. Will any current flow through this bulb?",SHORT="Your wires join the two sides of the battery without a bulb or anything else between them. That is a short circuit.";
  const CHECK={
    toy(O,C,V){const bad0=O.short||C.short,res=[0,1].map(i=>{const o=O.v[i],c=C.v[i],ok=!bad0&&o<.05&&c>.97*V;
        return {r:ok?"yes":"no",label:`Bulb ${i+1}`,note:ok?"It lights up only when the toy is hugged, and it is as bright as possible.":O.same[i]?SAME:bad0?"It cannot light up while there is a short circuit.":o>=.05?"Follow the current when nobody hugs the toy. Is this bulb on or off?":C.same[i]?"Both ends are on the same side of the battery when Ada hugs the toy. Will any current flow through this bulb?":c<.05?"No current flows through it. Is there a complete path through this bulb?":"It lights up, but it could be brighter. Do the two bulbs share one path?"}});
      const bad=bad0?SHORT:O.v.L>=.5?"The voice plays even when nobody hugs the toy.":C.v.L<.97*V?"The voice recorder does not get enough electricity now.":"";
      res.push({r:bad?"no":"yes",label:"Voice recorder",note:bad||"It still works as before."});return res},
    /* ACS Junior 2025 P5 Q41a. parts: 0 and 1 lamps A and B, 2 and 3 steel balls on their contacts, 4 and 5 batteries */
    balls(O,C,V,S,solve){const z=(i,plus)=>C.root((S.B[i].f?(plus?"a":"b"):(plus?"b":"a"))+i),p4=z(4,1),m4=z(4,0),p5=z(5,1),m5=z(5,0),line=(p4===m5&&m4!==p5)||(p5===m4&&m5!==p4),face=(p4===p5)!==(m4===m5);
      const turn=face?(()=>{const s=JSON.parse(JSON.stringify(S));s.B[5].f=1-s.B[5].f;return s})():S,o=solve(turn,false),c=solve(turn,true),only=[solve(turn,[2]),solve(turn,[3])],bad=o.short||c.short,on=i=>!bad&&c.v[i]>.97*V;
      const R=(ok,label,good,no)=>({r:ok?"yes":"no",label,note:ok?good:no}),bulb=i=>R(on(i),`Bulb ${"AB"[i]}`,"It has its own path, so it stays lit if the other bulb fuses.",c.same[i]?"Both wires touch the same part of the bulb. Which two parts of a bulb must be joined?":bad?"It cannot light up while there is a short circuit.":c.v[i]<.05?"No current flows through it. Is there a complete path through this bulb?":c.v[0]>.05&&c.v[1]>.05&&c.v[0]+c.v[1]<1.05*V&&line?"It shares one path with the other bulb. What happens if the other bulb fuses?":"It gets too little electricity. Look at how the batteries are joined.");
      const any=c.v[0]>.05||c.v[1]>.05,dark=o.v[0]<.05&&o.v[1]<.05&&!o.short,used=only.every(q=>q.v[0]<.97*V||q.v[1]<.97*V);
      return [R(line&&!bad,"Batteries","They are joined + to −.",bad?SHORT:face?"Look at the signs where the two batteries meet. Do they push the current the same way?":"Are both batteries in the circuit, joined one after the other?"),bulb(0),bulb(1),
        R(on(0)&&on(1)&&dark&&used,"Steel balls","The bulbs light up only when the steel balls are on the metal contacts.",!any?"First make a complete circuit. Then check what the steel balls do.":!dark?"Take the steel balls away: is a bulb still lit? The current must go through the metal contacts.":!used?"One pair of metal contacts does nothing. Use both pairs.":"First give each bulb its own path.")]},
    /* Henry Park 2025 P6 Q39a. parts: 0 lamp M, 1 sound box S, 2 switch, 3 and 4 batteries */
    car(O,C,V,S,solve){const z=(i,plus)=>C.root((S.B[i].f?(plus?"a":"b"):(plus?"b":"a"))+i),p3=z(3,1),m3=z(3,0),p4=z(4,1),m4=z(4,0);
      const line=(p3===m4&&m3!==p4)||(p4===m3&&m4!==p3),face=(p3===p4)!==(m3===m4);
      /* batteries facing each other: turn one round for the other checks, so that each part is judged by itself */
      let o=O,c=C;if(face){const s=JSON.parse(JSON.stringify(S));s.B[4].f=1-s.B[4].f;o=solve(s,false);c=solve(s,true)}
      const bad=o.short||c.short,on=i=>!bad&&c.v[i]>.97*V,off=i=>!o.short&&o.v[i]<.05,low="It gets too little electricity. Look at how the batteries are joined.";
      const R=(ok,label,good,no)=>({r:ok?"yes":"no",label,note:ok?good:no});
      return [R(line&&!bad,"Batteries","They are joined + to −.",bad?SHORT:face?"Look at the signs where the two batteries meet. Do they push the current the same way?":p3===p4&&m3===m4?"Join the two batteries in one line, one after the other.":"Are both batteries in the circuit, joined one after the other?"),
        R(on(0),"Bulb M","The current goes through the bulb.",c.same[0]?"Both wires touch the same part of the bulb. Which two parts of a bulb must be joined?":bad?"It cannot light up while there is a short circuit.":c.v[0]<.05?"No current flows through it. Which two parts of the bulb must be joined to the circuit?":c.v[1]>.05&&c.v[0]+c.v[1]<1.05*V&&line?"It shares one path with the sound box, so it is not bright.":low),
        R(on(1),"Sound box S","It has its own path.",c.same[1]?"Both ends of S are joined to the same wire. Will any current flow through it?":bad?"It cannot work while there is a short circuit.":c.v[1]<.05?"It is not in a complete circuit yet.":c.v[0]>.05&&c.v[0]+c.v[1]<1.05*V&&line?"It shares one path with the bulb. How were they joined in the question?":low),
        R(on(0)&&on(1)&&off(0)&&off(1),"Switch","It turns the bulb and the sound box on and off.",!(c.v[0]>.05||c.v[1]>.05)?"First make a complete circuit. Then check that the switch turns everything on and off.":!off(0)||!off(1)?"Open the switch: is everything off? The switch must be in the main path.":"Close the switch: do both the bulb and the sound box work?")]}};
})();
