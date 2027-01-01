/* School pictures. They are NOT on this public site: they are in the private Supabase bucket "papers", folder "science".
   Only a signed-in family account can read them (checked by the database). Needs login.js.
   A page writes <img data-p="name">; the picture is loaded when it comes near the screen. Pictures that were seen, and the
   pictures of the current round, are kept on this device, so practice also works without a connection.
   Master copy: science-src/shared/pics.js (build.py copies it to the site). */
(function(){
  const BASE="https://yezqrwjtwwhnuawmjeod.supabase.co/storage/v1/object/authenticated/papers/science/",STORE="sci-pics",urls=new Map();
  const store=()=>window.caches?caches.open(STORE).catch(()=>null):Promise.resolve(null);
  if(!(window.FAMILY||{}).name){window.caches&&caches.delete(STORE).catch(()=>{});window.PICS={get:()=>Promise.reject(new Error("signed out")),warm(){}};return}
  /* v = version of the picture (IMGS[name].v): a changed picture is fetched again */
  function get(name){
    if(urls.has(name))return urls.get(name);
    const v=(window.PICV&&PICV(name))||"",own=/^img\//.test(v);   // own = our own drawing (not a school picture), on the public site
    const url=own?v:BASE+name+".webp",key=own?v:url+"?v="+v;
    const p=(async()=>{const c=await store(),old=c&&await c.match(key).catch(()=>null);if(old)return URL.createObjectURL(await old.blob());
      const r=await (own?fetch(url):FAMILY.fetch(url));if(!r.ok)throw new Error("picture "+r.status);
      const b=await r.blob();if(c)c.put(key,new Response(b,{headers:{"Content-Type":own?"image/svg+xml":"image/webp"}})).catch(()=>{});
      return URL.createObjectURL(b)})();
    urls.set(name,p);p.catch(()=>urls.delete(name));return p}
  async function fill(im){
    const box=im.closest(".pic");if(im.dataset.s==="1")return;im.dataset.s="1";box&&box.classList.remove("fail");
    try{im.src=await get(im.dataset.p)}catch(e){im.dataset.s="fail";box&&box.classList.add("fail")}}
  const io=new IntersectionObserver(L=>L.forEach(x=>{if(x.isIntersecting){io.unobserve(x.target);fill(x.target)}}),{rootMargin:"600px"});
  const scan=()=>document.querySelectorAll("img[data-p]:not([data-s])").forEach(i=>{i.dataset.s="0";io.observe(i)});
  document.addEventListener("DOMContentLoaded",()=>{new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan()});
  /* a picture that did not load: tap to try again */
  document.addEventListener("click",ev=>{const b=ev.target.closest(".pic.fail");if(b){ev.preventDefault();ev.stopImmediatePropagation();fill(b.querySelector("img"))}},true);
  addEventListener("online",()=>document.querySelectorAll('img[data-p][data-s="fail"]').forEach(fill));
  let turn=0;
  window.PICS={get,async warm(names){const t=++turn;for(const n of names){if(t!==turn)return;try{await get(n)}catch(e){return}}}};
})();
