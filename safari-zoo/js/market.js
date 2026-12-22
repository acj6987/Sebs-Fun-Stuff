// 🛒 The bigger Zoo Shop: an Animal Market and an Equipment shelf, next to the zoo things you could already buy.
let shopTab='zoo';

/* ---------- equipment: you buy each thing once and it works for ever ---------- */
const GEAR=[
  {id:'armor',e:'🛡️',n:'Truck armour',d:'Animals only do half the damage to your truck',cost:1500},
  {id:'mech',e:'🔧',n:'Speedy mechanic',d:'After a wreck your new truck comes 3 times faster',cost:800},
  {id:'turbo',e:'🚀',n:'Turbo engine',d:'Your truck goes a lot faster',cost:2500},
  {id:'shoes',e:'👟',n:'Running shoes',d:'You run faster on foot',cost:600},
  {id:'net',e:'🥅',n:'Giant net',d:'Throw your net nearly twice as far',cost:1200},
  {id:'lens',e:'📷',n:'Zoom lens',d:'Spot and photograph animals from twice as far away',cost:700},
  {id:'treats',e:'🍬',n:'Animal treats',d:'Shy animals let you get much closer before they run',cost:900}];
function gear(id){return!!(S.gear&&S.gear[id])}
function gearBuy(id){const it=GEAR.find(g=>g.id===id);if(!it||gear(id)||S.coins<it.cost)return;S.coins-=it.cost;(S.gear=S.gear||{})[id]=1;save();coins();renderShop();toast('🛒 You bought the '+it.n+'! '+it.d+'.',6000)}

/* ---------- the Animal Market: eight animals for sale, and new ones every day ---------- */
const mktDay=()=>Math.floor(Date.now()/864e5);
function mktState(){const m=S.mkt||(S.mkt={});if(m.day!==mktDay()){m.day=mktDay();m.n=0;m.sold=[]}m.sold=m.sold||[];return m}
// not for sale: animals you made, extinct ones, and the special story animals
function mktOK(k){const sp=SP[k],d=sp.def;return sp.cont!=='mix'&&!d.gone&&!d.mate&&!d.unique&&!d.lagoon&&!d.bornOnly&&!d.monthly&&d.plan!=='person'}
function mktPrice(sp){return[0,200,600,2000][sp.r]*(sp.cont==='dino'?3:1)}
function mktStock(){
  const m=mktState(),r=rng(m.day*31+m.n*7+1),all=Object.keys(SP).filter(mktOK),pick=[],land=k=>SP[k].cont!=='dino';
  const take=f=>{const list=all.filter(f);for(let t=0;t<60&&list.length;t++){const k=list[Math.floor(r()*list.length)];if(!pick.includes(k)){pick.push(k);return}}};
  take(k=>!land(k));take(k=>!land(k));take(k=>land(k)&&SP[k].r===3);take(k=>land(k)&&SP[k].r===3);take(k=>land(k)&&SP[k].r===2);take(k=>land(k)&&SP[k].r===2);take(k=>land(k)&&SP[k].r===1);take(k=>land(k)&&SP[k].r===1);
  return pick}
// bring a new animal into the zoo straight away if the zoo is open
function zooAbsorb(){if(typeof zoo==='undefined'||!zoo.built||!(curView==='zoo'||typeof world!=='undefined'&&world&&world.zoo))return;
  const made=autoHome();S.areas.forEach((a,i)=>{if(!zoo.areas.has(a.id))buildArea(a,i)});if(made.length)rebuildPaths();syncVisitors();syncZooAnimals();if(curView==='zoo')renderZooUI()}
function mktBuy(k){
  const sp=SP[k],m=mktState();if(!sp||m.sold.includes(k)||!mktStock().includes(k))return;const cost=mktPrice(sp);if(S.coins<cost)return;
  S.coins-=cost;m.sold.push(k);const fresh=!S.dex[k];S.dex[k]=(S.dex[k]||0)+1;S.holding.push({uid:S.uid++,k,wait:1,h:[[Date.now(),'came from the Animal Market']]});RANGER.caught(k,fresh);
  zooAbsorb();save();coins();renderShop();
  toast('🛒 You bought a '+sp.n+'! '+(typeof dzKinds==='function'&&dzKinds().includes(k)?'It went to its cage in the Deadly Zone.':'It is waiting in the animal house by its dome. Press Release animals to let it out.'),7000)}
function mktFresh(){const m=mktState();if(S.coins<100)return;S.coins-=100;m.n++;m.sold=[];save();coins();renderShop();toast('🚚 A lorry of new animals just arrived at the market!')}

/* ---------- 🃏 animal packets: three animal cards in each. Bought with coins you earn in the game, never with real money ---------- */
const PACKS={common:{e:'🃏',n:'Common packet',d:'3 animal cards. One free packet every 5 hours!',cost:0},
  rare:{e:'🌟',n:'Rare packet',d:'3 cards, and at least one is super rare',cost:3000},
  dino:{e:'🦖',n:'Dino packet',d:'3 dinosaur cards',cost:5000}};
const PACK_WAIT=5*3600e3;
function packWait(){return Math.max(0,(S.pk&&S.pk.free||0)+PACK_WAIT-Date.now())}
const waitText=ms=>{const m=Math.ceil(ms/60000);return m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+' min'};
function packDraw(type){
  const all=Object.keys(SP).filter(mktOK),pick=[],R=r=>all.filter(k=>SP[k].r===r&&SP[k].cont!=='dino'),dinos=all.filter(k=>SP[k].cont==='dino');
  const one=list=>{for(let t=0;t<60&&list.length;t++){const k=list[Math.floor(Math.random()*list.length)];if(!pick.includes(k)){pick.push(k);return}}};
  if(type==='dino')for(let i=0;i<3;i++)one(dinos);
  else if(type==='rare'){one(R(3));for(let i=0;i<2;i++)one(Math.random()<.5?R(3):R(2))}
  else for(let i=0;i<3;i++){const x=Math.random();one(x<.03?R(3):x<.22?R(2):R(1))}
  return pick}
function packOpen(type){
  const P=PACKS[type];if(!P)return;
  if(type==='common'){if(packWait()>0)return;(S.pk=S.pk||{}).free=Date.now()}else{if(S.coins<P.cost)return;S.coins-=P.cost}
  const now=Date.now(),cards=packDraw(type).map(k=>{const fresh=!S.dex[k];S.dex[k]=(S.dex[k]||0)+1;S.holding.push({uid:S.uid++,k,wait:1,h:[[now,'came out of a '+P.n.toLowerCase()]]});RANGER.caught(k,fresh);return{k,fresh}});
  zooAbsorb();save();coins();renderShop();packShow(P,cards)}
// the cards lie face down: tap each one to turn it over
function packShow(P,cards){
  let el=document.getElementById('pkPanel');
  if(!el){const st=document.createElement('style');st.textContent=`#pkPanel{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(20,10,40,.8)}
#pkPanel .pkBox{text-align:center;color:#fff;width:min(820px,96vw);max-height:94vh;overflow:auto}#pkPanel h2{margin:0 0 4px;font-size:28px}#pkPanel p{font-weight:700;margin:4px 0 14px}
.pkRow{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.pkCard{width:210px;height:300px;border:0;padding:0;background:none;cursor:pointer;perspective:900px;font:inherit}
.pkIn{position:relative;width:100%;height:100%;transition:transform .5s;transform-style:preserve-3d}.pkCard.up .pkIn{transform:rotateY(180deg)}
.pkF{position:absolute;inset:0;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.45);box-sizing:border-box}
.pkBack{background:repeating-linear-gradient(45deg,#6a4ab8 0 14px,#7a5ad0 14px 28px);border:6px solid #ffd23a;font-size:70px;color:#ffd23a}
.pkFront{transform:rotateY(180deg);background:#fffaf0;color:#2a2418;border:6px solid #d8caa0;padding:10px 12px;justify-content:flex-start;gap:3px}
.pkFront.r2{border-color:#d88a4a}.pkFront.r3{border-color:#e0b020;background:linear-gradient(160deg,#fffbe6,#ffe9a8)}
.pkFront .e{font-size:66px;line-height:1.15}.pkFront .n{font-weight:800;font-size:18px;line-height:1.15}.pkFront .r{font-weight:800;font-size:13px}.pkFront .w{font-size:12px;font-weight:700;opacity:.75}.pkFront .f{font-size:12px;font-weight:700;line-height:1.25;margin-top:4px;overflow:hidden}
.pkNew{position:absolute;top:8px;right:8px;background:#2f9a4a;color:#fff;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:800}
#pkPanel .pkGo{border:0;border-radius:999px;padding:13px 26px;font:inherit;font-weight:800;font-size:19px;color:#fff;background:#2f7a4a;box-shadow:0 5px 0 #1b4a2c;cursor:pointer;margin-top:16px}#pkPanel .pkGo:disabled{opacity:.45}`;document.head.appendChild(st);
    el=document.createElement('div');el.id='pkPanel';el.hidden=true;document.body.appendChild(el);
    el.addEventListener('click',e=>{const c=e.target.closest('.pkCard');if(c){c.classList.add('up');const left=el.querySelectorAll('.pkCard:not(.up)').length,go=el.querySelector('.pkGo');go.disabled=left>0;if(!left)el.querySelector('p').textContent='They are yours! They are waiting in the animal houses beside their domes.';return}
      if(e.target.closest('.pkGo:not(:disabled)'))el.hidden=true});
    addEventListener('keydown',e=>{if(el.hidden)return;if(e.code==='Escape'||e.code==='Enter'){el.querySelectorAll('.pkCard').forEach(c=>c.classList.add('up'));const go=el.querySelector('.pkGo');if(go)go.disabled=false;if(e.code==='Escape')el.hidden=true}e.stopImmediatePropagation()},true)}
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  el.innerHTML='<div class="pkBox"><h2>'+P.e+' '+P.n+'</h2><p>Tap each card to turn it over!</p><div class="pkRow">'+cards.map(({k,fresh})=>{const sp=SP[k],i=sp.def.info,c=CONT.find(x=>x.id===sp.cont);
    return'<button class="pkCard"><div class="pkIn"><div class="pkF pkBack">🐾</div><div class="pkF pkFront r'+sp.r+'">'+(fresh?'<span class="pkNew">🆕 New!</span>':'')+'<span class="e">'+sp.e+'</span><span class="n">'+esc(sp.n)+'</span><span class="r">'+'⭐'.repeat(sp.r)+' '+RAR[sp.r]+'</span><span class="w">'+esc(c?c.name:'')+(i&&typeof ENC_DIET!=='undefined'&&ENC_DIET[i.diet]?' · '+ENC_DIET[i.diet][0]+' '+ENC_DIET[i.diet][1]:'')+'</span>'+(i&&i.fact?'<span class="f">'+esc(i.fact.length>120?i.fact.slice(0,117)+'…':i.fact)+'</span>':'')+'</div></div></button>'}).join('')+'</div><button class="pkGo" disabled>👍 Brilliant!</button></div>';
  el.hidden=false}

/* ---------- drawing the shop ---------- */
// returns true when it has drawn the Equipment or Animals shelf, so the old shop list is not drawn over it
function renderMarket(){
  const box=document.querySelector('#shopPanel .dnaBox'),list=document.getElementById('shopList');if(!box||!list)return false;
  let tabs=document.getElementById('shopTabs');
  if(!tabs){const st=document.createElement('style');st.textContent='#shopTabs{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:8px 0 0}#shopTabs button{border:3px solid #c2368a;background:#fff;color:#c2368a;border-radius:999px;padding:7px 14px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}#shopTabs button.on{background:#c2368a;color:#fff}#shopList button .mk{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px}#shopList button .mk i{font-style:normal;font-weight:700;font-size:13px;opacity:.75}#shopList button.got{border-color:#2f9a4a;background:#e4f6e0;opacity:1}#shopList .mkNote{font-weight:700;font-size:14px;margin:0}';document.head.appendChild(st);
    tabs=document.createElement('div');tabs.id='shopTabs';list.parentNode.insertBefore(tabs,list);
    document.getElementById('shopPanel').addEventListener('click',e=>{const b=e.target.closest('[data-tab],[data-gear],[data-ani],[data-fresh],[data-pack]');if(!b)return;if(b.dataset.pack){packOpen(b.dataset.pack);return}
      if(b.dataset.tab){shopTab=b.dataset.tab;renderShop()}else if(b.dataset.gear)gearBuy(b.dataset.gear);else if(b.dataset.ani)mktBuy(b.dataset.ani);else if(b.dataset.fresh)mktFresh()})}
  tabs.innerHTML=[['zoo','🏗️ Zoo things'],['gear','🎒 Equipment'],['ani','🐾 Animals'],['pk','🃏 Packets'+(packWait()?'':' 🆓')]].map(([t,l])=>`<button data-tab="${t}" class="${t===shopTab?'on':''}">${l}</button>`).join('');
  if(shopTab==='zoo')return false;
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  document.getElementById('shopCoins').textContent='🪙 '+S.coins.toLocaleString()+' coins';
  if(shopTab==='pk'){const w=packWait();
    list.innerHTML='<p class="mkNote">Every packet has 3 animal cards. Turn them over and the animals are yours!</p>'+Object.keys(PACKS).map(t=>{const P=PACKS[t],free=t==='common';
      return`<button data-pack="${t}" ${free?(w?'disabled':''):(S.coins<P.cost?'disabled':'')}><span class="mk">${P.e} ${P.n}<i>${P.d}</i></span><small ${free?'id="pkWait"':''}>${free?(w?'⏳ '+waitText(w):'🆓 Free now!'):'🪙 '+P.cost.toLocaleString()}</small></button>`}).join('')+
      '<p class="mkNote" style="margin-top:8px">🔒 Packets are only ever bought with coins you earn in the game. Nothing here costs real money.</p>'}
  else if(shopTab==='gear')list.innerHTML=GEAR.map(it=>gear(it.id)?`<button class="got" disabled><span class="mk">${it.e} ${it.n}<i>${it.d}</i></span><small>✅ Yours</small></button>`
    :`<button data-gear="${it.id}" ${S.coins<it.cost?'disabled':''}><span class="mk">${it.e} ${it.n}<i>${it.d}</i></span><small>🪙 ${it.cost.toLocaleString()}</small></button>`).join('');
  else{const m=mktState(),info=k=>{const sp=SP[k],i=sp.def.info,c=CONT.find(x=>x.id===sp.cont);return(c?c.name:'')+(i&&typeof ENC_DIET!=='undefined'&&ENC_DIET[i.diet]?' · '+ENC_DIET[i.diet][1]:'')+(sp.r===3?' · ⭐ rare':'')+(S.dex[k]?'':' · 🆕 new for you')};
    list.innerHTML='<p class="mkNote">Eight animals are for sale today. New ones arrive every day.</p>'+mktStock().map(k=>{const sp=SP[k],cost=mktPrice(sp);return m.sold.includes(k)?`<button class="got" disabled><span class="mk">${sp.e} ${esc(sp.n)}<i>${esc(info(k))}</i></span><small>✅ Bought</small></button>`
      :`<button data-ani="${k}" ${S.coins<cost?'disabled':''}><span class="mk">${sp.e} ${esc(sp.n)}<i>${esc(info(k))}</i></span><small>🪙 ${cost.toLocaleString()}</small></button>`}).join('')+
      `<button data-fresh="1" ${S.coins<100?'disabled':''} style="background:#ffe9b8"><span class="mk">🚚 Bring different animals<i>A new lorry comes to the market right now</i></span><small>🪙 100</small></button>`}
  return true}
// a Shop button on the map too
(function(){const row=document.querySelector('#map .top > div:last-child');if(!row||document.getElementById('shopMap'))return;const b=document.createElement('button');b.className='btn';b.id='shopMap';b.style.cssText='background:#c2368a;color:#fff';b.onclick=()=>openShop();row.appendChild(b);
  // a little 🃏 on the button when the free packet is ready, and a ticking clock on the Packets shelf
  const paint=()=>{b.textContent='🛒 Shop'+(packWait()?'':' 🃏');const w=document.getElementById('pkWait');if(w&&!document.getElementById('shopPanel').hidden){const ms=packWait();if(ms)w.textContent='⏳ '+waitText(ms);else if(shopTab==='pk'&&w.textContent.startsWith('⏳'))renderShop()}};paint();setInterval(paint,15000)})();
