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

/* ---------- drawing the shop ---------- */
// returns true when it has drawn the Equipment or Animals shelf, so the old shop list is not drawn over it
function renderMarket(){
  const box=document.querySelector('#shopPanel .dnaBox'),list=document.getElementById('shopList');if(!box||!list)return false;
  let tabs=document.getElementById('shopTabs');
  if(!tabs){const st=document.createElement('style');st.textContent='#shopTabs{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:8px 0 0}#shopTabs button{border:3px solid #c2368a;background:#fff;color:#c2368a;border-radius:999px;padding:7px 14px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}#shopTabs button.on{background:#c2368a;color:#fff}#shopList button .mk{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px}#shopList button .mk i{font-style:normal;font-weight:700;font-size:13px;opacity:.75}#shopList button.got{border-color:#2f9a4a;background:#e4f6e0;opacity:1}#shopList .mkNote{font-weight:700;font-size:14px;margin:0}';document.head.appendChild(st);
    tabs=document.createElement('div');tabs.id='shopTabs';list.parentNode.insertBefore(tabs,list);
    document.getElementById('shopPanel').addEventListener('click',e=>{const b=e.target.closest('[data-tab],[data-gear],[data-ani],[data-fresh]');if(!b)return;
      if(b.dataset.tab){shopTab=b.dataset.tab;renderShop()}else if(b.dataset.gear)gearBuy(b.dataset.gear);else if(b.dataset.ani)mktBuy(b.dataset.ani);else if(b.dataset.fresh)mktFresh()})}
  tabs.innerHTML=[['zoo','🏗️ Zoo things'],['gear','🎒 Equipment'],['ani','🐾 Animals']].map(([t,l])=>`<button data-tab="${t}" class="${t===shopTab?'on':''}">${l}</button>`).join('');
  if(shopTab==='zoo')return false;
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  document.getElementById('shopCoins').textContent='🪙 '+S.coins.toLocaleString()+' coins';
  if(shopTab==='gear')list.innerHTML=GEAR.map(it=>gear(it.id)?`<button class="got" disabled><span class="mk">${it.e} ${it.n}<i>${it.d}</i></span><small>✅ Yours</small></button>`
    :`<button data-gear="${it.id}" ${S.coins<it.cost?'disabled':''}><span class="mk">${it.e} ${it.n}<i>${it.d}</i></span><small>🪙 ${it.cost.toLocaleString()}</small></button>`).join('');
  else{const m=mktState(),info=k=>{const sp=SP[k],i=sp.def.info,c=CONT.find(x=>x.id===sp.cont);return(c?c.name:'')+(i&&typeof ENC_DIET!=='undefined'&&ENC_DIET[i.diet]?' · '+ENC_DIET[i.diet][1]:'')+(sp.r===3?' · ⭐ rare':'')+(S.dex[k]?'':' · 🆕 new for you')};
    list.innerHTML='<p class="mkNote">Eight animals are for sale today. New ones arrive every day.</p>'+mktStock().map(k=>{const sp=SP[k],cost=mktPrice(sp);return m.sold.includes(k)?`<button class="got" disabled><span class="mk">${sp.e} ${esc(sp.n)}<i>${esc(info(k))}</i></span><small>✅ Bought</small></button>`
      :`<button data-ani="${k}" ${S.coins<cost?'disabled':''}><span class="mk">${sp.e} ${esc(sp.n)}<i>${esc(info(k))}</i></span><small>🪙 ${cost.toLocaleString()}</small></button>`}).join('')+
      `<button data-fresh="1" ${S.coins<100?'disabled':''} style="background:#ffe9b8"><span class="mk">🚚 Bring different animals<i>A new lorry comes to the market right now</i></span><small>🪙 100</small></button>`}
  return true}
// a Shop button on the map too
(function(){const row=document.querySelector('#map .top > div:last-child');if(!row||document.getElementById('shopMap'))return;const b=document.createElement('button');b.className='btn';b.id='shopMap';b.style.cssText='background:#c2368a;color:#fff';b.textContent='🛒 Shop';b.onclick=()=>openShop();row.appendChild(b)})();
