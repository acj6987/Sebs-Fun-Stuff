// 🎁 A gift of animals: half the animals of Africa, South America and Asia, one of each kind.
// Every player can take it once, from a box on the map, or say no thanks. It is there to help rebuild a zoo.
const GIFT={conts:['africa','samerica','asia']};
function giftReady(){return!S.gift3&&!NOSAVE}
// half of each place's animals: all the well-known ones first, then every other one of the rest
function giftList(){const out=[];
  for(const id of GIFT.conts){const c=CONT.find(x=>x.id===id);if(!c)continue;
    const all=c.animals.map((a,i)=>id+':'+i).filter(k=>{const d=SP[k].def;return!d.gone&&!d.mate&&!d.unique&&!d.lagoon&&!d.bornOnly&&!d.monthly}),half=Math.ceil(all.length/2);
    out.push(...all.filter(k=>!SP[k].def.x).concat(all.filter(k=>SP[k].def.x).filter((k,i)=>i%2===0)).slice(0,half))}
  return out}
function giftGive(){
  if(!giftReady())return null;const ks=giftList(),now=Date.now(),by={};
  for(const k of ks){S.holding.push({uid:S.uid++,k,wait:1,h:[[now,'was a gift']]});S.dex[k]=(S.dex[k]||0)+1;by[SP[k].cont]=(by[SP[k].cont]||0)+1}
  S.gift3=1;save();coins();if(curView==='map'&&typeof renderMap==='function')renderMap();
  const b=document.getElementById('giftBanner');if(b)b.remove();
  // if the zoo is on screen, get the new animals ready with a progress message instead of a long freeze
  if(zoo.built&&(curView==='zoo'||typeof world!=='undefined'&&world&&world.zoo))(async()=>{try{loading(true,'Bringing in your animals…');await nextFrame();await enterZoo(t=>$('#loadTxt').textContent=t);if(curView==='zoo')renderZooUI()}finally{loading(false)}})();
  return{n:ks.length,by}}
function giftCss(){if(document.getElementById('giftCss'))return;const st=document.createElement('style');st.id='giftCss';st.textContent='#giftPanel{position:fixed;inset:0;z-index:59;display:grid;place-items:center;background:rgba(20,30,22,.72)}#giftPanel .gBox{background:#fffaf0;color:#2a2418;border:6px solid #2f7a4a;border-radius:26px;padding:22px 24px;width:min(560px,92vw);max-height:88vh;overflow:auto;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}#giftPanel .em{font-size:84px;line-height:1.1}#giftPanel h2{margin:4px 0 8px;font-size:28px;color:#1f6a34}#giftPanel p{font-weight:700;margin:6px 0}#giftPanel button{border:0;border-radius:999px;padding:14px 26px;font:inherit;font-weight:800;font-size:20px;color:#fff;background:#2f7a4a;box-shadow:0 5px 0 #1b4a2c;cursor:pointer;margin-top:10px}#giftPanel button.q{background:#77706a;box-shadow:0 5px 0 #44403c;font-size:16px;padding:10px 20px}#giftBanner{background:#eefbe8;border:4px solid #2f7a4a;border-radius:18px;padding:12px 16px;margin:0 0 12px;font-weight:800;color:#2a2418;font-size:17px}#giftBanner button{border:0;border-radius:999px;padding:9px 18px;font:inherit;font-weight:800;color:#fff;background:#2f7a4a;cursor:pointer;margin-left:8px}';document.head.appendChild(st)}
function giftOpen(){
  giftCss();let el=document.getElementById('giftPanel');
  if(!el){el=document.createElement('div');el.id='giftPanel';el.hidden=true;document.body.appendChild(el);
    el.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===el||b&&b.dataset.x){el.hidden=true;RANGER.modal=false;return}
      if(b&&b.dataset.open){const r=giftGive();if(r)giftDraw(r);else{el.hidden=true;RANGER.modal=false}}});
    addEventListener('keydown',e=>{if(el.hidden)return;if(e.code==='Escape'){el.hidden=true;RANGER.modal=false}e.stopImmediatePropagation()},true)}
  el.hidden=false;RANGER.modal=true;giftDraw(null)}
function giftDraw(got){const el=document.getElementById('giftPanel'),name=id=>{const c=CONT.find(x=>x.id===id);return c?c.name:id},ic={africa:'🦁',samerica:'🦜',asia:'🐼'};
  if(got)el.innerHTML='<div class="gBox"><div class="em">🎉</div><h2>Here they are!</h2><p>You got <b>'+got.n.toLocaleString()+' animals</b>!</p><p>'+GIFT.conts.map(id=>ic[id]+' '+(got.by[id]||0)+' from '+name(id)).join(' · ')+'</p><p>They are waiting in the animal houses beside their domes. In your zoo, press <b>🔓 Release animals</b> to let them out. Let out a few kinds at a time if your game gets slow.</p><button data-x="1">👍 Thank you!</button></div>';
  else el.innerHTML='<div class="gBox"><div class="em">🎁</div><h2>A gift of animals</h2><p>Half the animals of <b>Africa</b>, <b>South America</b> and <b>Asia</b>: '+giftList().length.toLocaleString()+' animals, one of each kind.</p><p>You can take this gift once.</p><button data-open="1">🎁 Give me my animals</button><br><button class="q" data-x="1">Not yet</button></div>'}
// the box on the map, until the gift has been taken
(function(){const host=document.getElementById('conts');if(!host||!giftReady()||document.getElementById('giftBanner'))return;giftCss();
  const d=document.createElement('div');d.id='giftBanner';d.innerHTML='🎁 A gift is waiting for you: <b>half the animals of Africa, South America and Asia</b>. <button>🎁 Give me my animals</button><button data-no="1" style="background:#77706a">No thanks</button>';d.querySelector('button').onclick=giftOpen;d.querySelector('[data-no]').onclick=()=>{S.gift3=2;save();d.remove()};host.parentNode.insertBefore(d,host)})();
