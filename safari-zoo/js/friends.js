// 🌀 Friends. Your friends are the other players on this device (the 👤 Players list): brothers, sisters and friends
// who each have their own zoo here. Step through the Friends Portal to visit a friend's animals, say hi, swap an
// animal with them, or have a friendly battle between your animal teams.
//
// Nothing here goes over the internet. A hello, a swap offer or a battle result is put in the friend's post box,
// which they open the next time they play. Hellos are picked from a list, so nobody can type a message.
var FRIENDS=(()=>{
const PK='safariZooPlayers',esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const HELLOS=['👋 Hi!','🤩 Your zoo is amazing!','🦖 I love your animals!','🔁 Want to swap an animal?','⚔️ Let\'s have a battle!','🎉 Well done, ranger!'];
/* ---------- who is who, and reading a friend's zoo ---------- */
function roster(){try{const p=JSON.parse(localStorage.getItem(PK)||'null');if(p&&Array.isArray(p.list)&&p.list.length){if(!p.list.some(x=>x.id===p.cur))p.cur=p.list[0].id;return p}}catch(e){}return{cur:'main',list:[{id:'main',name:'Ranger 1'}]}}
const keyOf=id=>id==='main'?'safariZoo1':'safariZoo1_'+id;
function meP(){const p=roster();return p.list.find(x=>x.id===p.cur)}
function others(){const p=roster();return p.list.filter(x=>x.id!==p.cur)}
// friends on other devices: you add them with their zoo code. It is a picture of their zoo on the day they made the code.
function pals(){return Array.isArray(S.pals)?S.pals:(S.pals=[])}
const palOf=id=>pals().find(x=>x.id===id);
function nameOf(id){const f=roster().list.find(x=>x.id===id)||palOf(id);return f?f.name:'Your friend'}
function loadOf(id){const p=palOf(id);if(p){let u=1;const animals=[];for(const k in p.kinds)if(SP[k])for(let i=0;i<p.kinds[k];i++)animals.push({uid:u++,k});return{xp:p.xp||0,areas:[{animals,barn:[]}],holding:[],code:1}}
  try{return JSON.parse(localStorage.getItem(keyOf(id))||'null')}catch(e){return null}}
function change(id,fn){if(palOf(id))return false;const s=loadOf(id);if(!s)return false;fn(s);s.at=Date.now();try{localStorage.setItem(keyOf(id),JSON.stringify(s));return true}catch(e){return false}}
function post(id,item){return change(id,s=>{const me=meP();(s.inbox=s.inbox||[]).push(Object.assign({at:Date.now(),from:me.name,fromId:me.id},item));if(s.inbox.length>30)s.inbox.splice(0,s.inbox.length-30)})}
// every list in a saved zoo that holds animals living there
function lists(s){return[s.holding||[],...(s.areas||[]).flatMap(a=>[a.animals||[],a.barn||[]]),s.deadly||[]]}
function kindsOf(s,park){const c={};for(const l of park?[...lists(s),s.park||[]]:lists(s))for(const an of l)if(SP[an.k]&&SP[an.k].cont!=='mix')c[an.k]=(c[an.k]||0)+1;return c}
function canSwap(an){const sp=SP[an.k],d=sp&&sp.def;return!!d&&sp.cont!=='mix'&&!an.preg&&!an.born&&!d.mate&&!d.unique&&!d.lagoon&&!d.monthly}
function swapKinds(s){const c={};for(const l of lists(s))for(const an of l)if(canSwap(an))c[an.k]=(c[an.k]||0)+1;return c}
function takeOne(s,k){for(const l of lists(s)){const i=l.findIndex(an=>an.k===k&&canSwap(an));if(i>=0)return l.splice(i,1)[0]}return null}
const b64={to:t=>btoa(unescape(encodeURIComponent(t))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),from:t=>decodeURIComponent(escape(atob(t.replace(/-/g,'+').replace(/_/g,'/'))))};
// my zoo code: my player name, my ranger points and up to 90 kinds of my animals. Nothing else.
function myCode(){const c=kindsOf(S,1);let ks=Object.keys(c);if(ks.length>90){ks.sort(()=>Math.random()-.5);ks=ks.slice(0,90)}
  const g={};for(const k of ks){const[cont,i]=k.split(':');(g[cont]=g[cont]||[]).push(i+(c[k]>1?'*'+Math.min(c[k],20):''))}for(const k in g)g[k]=g[k].join(' ');
  return'SZD1.'+b64.to(JSON.stringify({n:meP().name.slice(0,20),x:Math.round(S.xp||0),k:g}))}
// reading a friend's code: only a name, a number and animals this game knows are kept
function readCode(text){try{const t=String(text||'').replace(/\s+/g,'');if(!t.startsWith('SZD1.')||t.length>6000)return null;const o=JSON.parse(b64.from(t.slice(5)));
    const name=String(o.n||'').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,20)||'Friend',kinds={};let n=0;
    for(const cont in o.k||{})for(const part of String(o.k[cont]).split(' ')){const[i,c]=part.split('*'),k=cont+':'+i;if(SP[k]&&SP[k].cont!=='mix'&&n<120){kinds[k]=clamp(parseInt(c)||1,1,20);n++}}
    return n?{id:'pal_'+name.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),name,xp:clamp(Math.round(+o.x)||0,0,1e7),kinds,at:Date.now()}:null}catch(e){return null}}
function addPal(text){const p=readCode(text);if(!p)return null;if(p.name===meP().name&&JSON.stringify(Object.keys(p.kinds).sort())===JSON.stringify(Object.keys(kindsOf(S,1)).filter(k=>p.kinds[k]).sort())&&Object.keys(p.kinds).length===Math.min(90,Object.keys(kindsOf(S,1)).length))return'me';
  const i=pals().findIndex(x=>x.id===p.id);if(i>=0)S.pals[i]=p;else S.pals.push(p);if(S.pals.length>30)S.pals.shift();save();return p}
function rankOf(xp){let r=RANGER.RANKS[0];for(const q of RANGER.RANKS)if((xp||0)>=q[0])r=q;return r}
const sortN=ks=>ks.sort((a,b)=>SP[a].n.localeCompare(SP[b].n));

/* ---------- the panel ---------- */
let el=null,view='home',fid=null,pick={give:null,want:null},team=[],B=null;
function build(){
  const st=document.createElement('style');st.textContent=`#frPanel{position:fixed;inset:0;z-index:58;display:grid;place-items:center;background:rgba(20,10,50,.62)}
#frPanel .frBox{position:relative;background:var(--paper,#fdf3dc);color:var(--ink,#222);border-radius:22px;padding:18px 20px;width:min(680px,94vw);max-height:90vh;overflow:auto;text-align:center;box-sizing:border-box}
#frPanel h2{margin:0 44px 6px}#frPanel h3{margin:14px 0 6px;font-size:17px}#frPanel p{margin:4px 0 8px;font-weight:700}
#frPanel .x{position:absolute;right:10px;top:10px;border:0;background:#00000028;width:40px;height:40px;border-radius:50%;font-size:22px;font-weight:800;cursor:pointer;color:inherit}
.frCard{border:3px solid #6a4ab8;background:#fff;border-radius:16px;padding:10px 12px;margin:8px 0;text-align:left}.frCard b.nm{font-size:19px}.frCard small{display:block;font-weight:700;opacity:.75;margin:2px 0 8px}
.frBtns{display:flex;gap:6px;flex-wrap:wrap}.frBtns button,.frGo{border:0;border-radius:999px;padding:8px 14px;font:inherit;font-weight:800;font-size:15px;color:#fff;background:#6a4ab8;cursor:pointer}.frBtns button:disabled,.frGo:disabled{opacity:.4}
.frBtns .hi{background:#2f7a4a}.frBtns .sw{background:#b8741a}.frBtns .bt{background:#b8201a}.frBtns .no{background:#77706a}
.frPost{border:3px solid #e0b020;background:#fff8dc;border-radius:14px;padding:8px 12px;margin:6px 0;text-align:left;font-weight:700}.frPost .frBtns{margin-top:6px}
.frGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:6px;max-height:34vh;overflow:auto;padding:2px}
.frT{border:2px solid #d8caa0;background:#fff;border-radius:12px;padding:6px 3px;font:inherit;cursor:pointer;color:#2a2418;display:flex;flex-direction:column;align-items:center;gap:1px}.frT .e{font-size:26px;line-height:1.1}.frT .n{font-size:12px;font-weight:800;line-height:1.1;text-align:center}.frT .s{font-size:11px;font-weight:700;opacity:.7}.frT.on{border-color:#2f7a4a;background:#c9f0c0}
.frCols{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:560px){.frCols{grid-template-columns:1fr}}
.frArena{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin:8px 0}.frSide{background:#fff;border:3px solid #d8caa0;border-radius:16px;padding:8px}.frSide .e{font-size:64px;line-height:1.1;display:block;transition:transform .15s}.frSide.hit .e{transform:translateX(10px) rotate(12deg)}.frSide.me.hit .e{transform:translateX(-10px) rotate(-12deg)}
.frSide .n{font-weight:800}.frHp{height:14px;background:#00000022;border-radius:999px;overflow:hidden;margin:4px 0}.frHp i{display:block;height:100%;border-radius:999px;transition:width .3s}.frDots{font-size:13px;font-weight:700}
.frLog{min-height:66px;background:#2a2440;color:#fff;border-radius:12px;padding:8px 10px;font-weight:700;text-align:left;font-size:15px}.frLog div{opacity:.6}.frLog div:last-child{opacity:1}
.frNote{font-size:13px;font-weight:700;opacity:.7;margin-top:10px}
.frRes{background:#fff8dc;border:3px solid #e0b020;border-radius:16px;padding:12px 16px;margin:0 0 12px;font-weight:700;color:#2a2418;font-size:16px}.frRes button{border:0;border-radius:999px;padding:8px 16px;font:inherit;font-weight:800;color:#fff;background:#6a4ab8;cursor:pointer;margin-left:6px}`;document.head.appendChild(st);
  el=document.createElement('div');el.id='frPanel';el.hidden=true;document.body.appendChild(el);
  el.addEventListener('click',onClick);
  addEventListener('keydown',e=>{if(!el||el.hidden)return;if(e.code==='Escape')close();e.stopImmediatePropagation()},true)}
function open(id,v){if(!el)build();fid=id||null;view=v||'home';pick={give:null,want:null};B=null;el.hidden=false;RANGER.modal=true;draw()}
function close(){if(!el)return;el.hidden=true;B=null;RANGER.modal=false;paint()}
function isOpen(){return!!el&&!el.hidden}
function frame(inner){el.innerHTML='<div class="frBox"><button class="x" data-close="1" aria-label="Close">×</button>'+inner+'</div>'}
function draw(){if(view==='find')drawFind();else if(view==='mycode')drawMyCode();else if(view==='addcode')drawAddCode();else if(view==='hi')drawHi();else if(view==='swap')drawSwap();else if(view==='team')drawTeam();else if(view==='battle')drawBattle();else drawHome()}

function postText(it){const f=esc(it.from||'A friend');
  if(it.t==='hi')return'👋 <b>'+f+'</b> says: '+esc(HELLOS[it.msg]||HELLOS[0]);
  if(it.t==='visit')return'👣 <b>'+f+'</b> came through the portal to see your animals!';
  if(it.t==='battle')return'⚔️ <b>'+f+'</b>\'s team battled your team. '+(it.won?'Your team won! 🏆':'Their team won this time. Your animals are fine, they just needed a nap.');
  if(it.t==='swap'&&SP[it.give]&&SP[it.want])return'🔁 <b>'+f+'</b> wants to swap: their '+SP[it.give].e+' <b>'+esc(SP[it.give].n)+'</b> for your '+SP[it.want].e+' <b>'+esc(SP[it.want].n)+'</b>.';
  return esc(it.msg||'')}
function drawHome(){
  const box=S.inbox||[],fr=others();
  let h='<h2>🌀 Friends</h2><p>Visit a friend\'s animals, say hi, swap an animal or have a friendly battle.</p>';
  if(box.length)h+='<h3>📬 Your post</h3>'+box.map((it,i)=>'<div class="frPost">'+postText(it)+(it.t==='swap'?'<div class="frBtns"><button class="hi" data-yes="'+i+'">✅ Swap</button><button class="no" data-no="'+i+'">❌ No thanks</button></div>':'')+'</div>').join('')+
    (box.some(it=>it.t!=='swap')?'<div class="frBtns" style="justify-content:center"><button class="no" data-clear="1">🧹 Tidy away the post I have read</button></div>':'');
  // say plainly who is playing, because a new player's empty zoo is easy to mistake for a lost zoo
  const me=meP(),mineN=Object.keys(kindsOf(S,1)).length,big=fr.map(f=>{const s=loadOf(f.id);return{f,n:s?Object.keys(kindsOf(s,1)).length:0}}).sort((a,b)=>b.n-a.n)[0];
  h+='<div class="frPost" style="border-color:#6a4ab8;background:#f1eaff">🙋 You are playing as <b>'+esc(me.name)+'</b>, with '+mineN+' kind'+(mineN===1?'':'s')+' of animal in your zoo.'+(fr.length?' <button class="frGo" data-players="1" style="padding:5px 12px;font-size:13px;margin-left:6px">👤 Change player</button>':'')+' <button class="frGo" data-view="find" style="padding:5px 12px;font-size:13px;margin-left:6px;background:#b8741a">🛟 Find a missing zoo</button></div>';
  if(big&&big.n>=3&&mineN*4<big.n&&(S.xp||0)<60)h+='<div class="frPost">🤔 <b>Looking for your own zoo?</b> You are playing as <b>'+esc(me.name)+'</b>, a new player who has hardly any animals yet. The zoo with '+big.n+' kinds of animal belongs to the player called <b>'+esc(big.f.name)+'</b>. If that is really you, switch back and all your animals will be yours again.<div class="frBtns"><button data-switch="'+big.f.id+'">👤 Play as '+esc(big.f.name)+'</button></div></div>';
  h+='<h3>👫 Friends on this device</h3>';
  if(!fr.length)h+='<div class="frCard"><b class="nm">Nobody else plays here yet</b><small>A brother, sister or friend can have their own zoo on this device. Press 👤 on the map and choose New player. A new player starts with no animals, so they need to go on safari and catch some before there is anything to visit.</small></div>';
  for(const f of fr){const s=loadOf(f.id),ks=s?Object.keys(kindsOf(s,1)):[],r=rankOf(s&&s.xp),bt=s&&s.bt||{};
    h+='<div class="frCard"><b class="nm">'+r[2]+' '+esc(f.name)+'</b><small>'+(ks.length?esc(r[1])+' · '+ks.length+' kind'+(ks.length===1?'':'s')+' of animal'+(bt.w?' · 🏆 '+bt.w+' battle win'+(bt.w>1?'s':''):''):'Has not caught any animals yet, so there is nothing to visit. Switch to '+esc(f.name)+' with the 👤 button and go on safari!')+'</small>'+
      '<div class="frBtns"><button data-visit="'+f.id+'" '+(ks.length?'':'disabled')+'>🌀 Visit</button><button class="hi" data-hi="'+f.id+'" '+(s?'':'disabled')+'>👋 Say hi</button><button class="sw" data-swap="'+f.id+'" '+(ks.length?'':'disabled')+'>🔁 Swap</button><button class="bt" data-team="'+f.id+'" '+(ks.length?'':'disabled')+'>⚔️ Battle</button></div></div>'}
  h+='<h3>🌍 Friends on other devices</h3>';
  for(const f of pals()){const ks=Object.keys(f.kinds).filter(k=>SP[k]),r=rankOf(f.xp);
    h+='<div class="frCard"><b class="nm">'+r[2]+' '+esc(f.name)+'</b><small>'+esc(r[1])+' · '+ks.length+' kind'+(ks.length===1?'':'s')+' of animal · from their zoo code</small>'+
      '<div class="frBtns"><button data-visit="'+f.id+'" '+(ks.length?'':'disabled')+'>🌀 Visit</button><button class="bt" data-team="'+f.id+'" '+(ks.length?'':'disabled')+'>⚔️ Battle</button><button class="no" data-drop="'+f.id+'">🗑️ Remove</button></div></div>'}
  h+='<div class="frCard" style="border-style:dashed"><small style="margin:0 0 8px">Swap zoo codes with a friend who plays on their own tablet or computer. Then you can step through the portal to see their animals and battle their team.</small><div class="frBtns"><button data-view="mycode">📤 My zoo code</button><button class="hi" data-view="addcode">📥 Add a friend\'s code</button></div></div>';
  h+='<div class="frNote">🔒 The game sends nothing over the internet. A zoo code holds only a player name and a list of animals. Hellos are picked from a list.</div>';
  frame(h)}
/* ---------- 🛟 find a missing zoo: every zoo saved on this device, with how many animals it holds ---------- */
function allZoos(){const out=[],pl=roster();
  for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i),m=/^safariZoo1(?:_([A-Za-z0-9]+))?(?:\.(spare|before|broken))?$/.exec(key||'');if(!m)continue;
    let z=null;try{z=JSON.parse(localStorage.getItem(key))}catch(e){}if(!z||typeof z!=='object'||!Array.isArray(z.areas))continue;
    const id=m[1]||'main',who=pl.list.find(x=>x.id===id);
    out.push({key,id,kind:m[2]||'zoo',name:who?who.name:'A zoo with no player name',known:!!who,n:zooCount(z),kinds:Object.keys(z.dex||{}).length,coins:z.coins||0,at:z.at||0,cur:id===pl.cur&&!m[2]})}
  return out.filter(z=>z.kind==='zoo'||z.n>0).sort((a,b)=>b.n-a.n||b.kinds-a.kinds)} // empty spare copies are not worth showing
function drawFind(){const zs=allZoos(),when=t=>t?new Date(t).toLocaleDateString()+' '+new Date(t).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'no date';
  frame('<h2>🛟 Find a missing zoo</h2><p>These are all the zoos saved on this device, biggest first. Zoos are saved inside this app or browser on this device, so a zoo made somewhere else will not be here.</p>'+
    (zs.map(z=>'<div class="frCard"'+(z.cur?' style="border-color:#2f7a4a;background:#e9f8e4"':'')+'><b class="nm">'+esc(z.name)+(z.kind==='spare'?' · spare copy':z.kind==='before'?' · copy from before a rescue':'')+'</b><small>'+z.n.toLocaleString()+' animal'+(z.n===1?'':'s')+' · '+z.kinds+' kind'+(z.kinds===1?'':'s')+' ever found · '+Number(z.coins).toLocaleString()+' coins · last saved '+when(z.at)+'</small>'+
      (z.cur?'<small style="margin:0">✅ This is the zoo you are playing now.</small>':'<div class="frBtns"><button data-usezoo="'+esc(z.key)+'">'+(z.kind==='zoo'?'👤 Play this zoo':'🛟 Use this copy')+'</button></div>')+'</div>').join('')||'<p>No saved zoos were found on this device.</p>')+
    '<div class="frBtns" style="justify-content:center"><button class="no" data-home="1">⬅ Back</button></div>')}
function useZoo(key){const z=allZoos().find(x=>x.key===key);if(!z||z.cur)return;const pl=roster();
  if(!pl.list.some(x=>x.id===z.id)){pl.list.push({id:z.id,name:'Found zoo'})}                    // a zoo whose player went missing from the list gets its player back
  save();
  if(z.kind!=='zoo'){const live=z.id==='main'?'safariZoo1':'safariZoo1_'+z.id;try{localStorage.setItem(live+'.before',localStorage.getItem(live)||'')}catch(e){}
    try{localStorage.setItem(live,localStorage.getItem(key))}catch(e){toast('Sorry, there was no room to copy that zoo.');return}}
  NOSAVE=true;pl.cur=z.id;try{localStorage.setItem(PK,JSON.stringify(pl))}catch(e){}location.reload()}
function drawMyCode(){frame('<h2>📤 My zoo code</h2><p>Copy this code and give it to your friend. A grown-up can help you send it. Your friend taps <b>Add a friend\'s code</b> and pastes it in.</p><textarea id="frCode" readonly style="width:100%;height:120px;box-sizing:border-box;font:13px monospace;border-radius:12px;border:2px solid #c8b88a;padding:8px;word-break:break-all">'+esc(myCode())+'</textarea><p class="frNote">It holds your player name ('+esc(meP().name)+') and your animals. Make a new code when you have new animals to show.</p><div class="frBtns" style="justify-content:center"><button class="no" data-home="1">⬅ Back</button><button data-copy="1">📋 Copy the code</button></div>');
  const t=document.getElementById('frCode');if(t)t.onclick=()=>t.select()}
function drawAddCode(){frame('<h2>📥 Add a friend\'s code</h2><p>Paste your friend\'s zoo code here.</p><textarea id="frPaste" placeholder="SZD1…" style="width:100%;height:120px;box-sizing:border-box;font:13px monospace;border-radius:12px;border:2px solid #c8b88a;padding:8px;word-break:break-all"></textarea><p id="frCodeErr" style="color:#b8201a;min-height:20px"></p><div class="frBtns" style="justify-content:center"><button class="no" data-home="1">⬅ Back</button><button class="hi" data-addpal="1">➕ Add friend</button></div>')}
function drawHi(){frame('<h2>👋 Say hi to '+esc(nameOf(fid))+'</h2><p>Pick a message. '+esc(nameOf(fid))+' will see it next time they play.</p><div class="frBtns" style="flex-direction:column;align-items:stretch">'+HELLOS.map((m,i)=>'<button class="hi" data-say="'+i+'" style="font-size:18px;padding:12px">'+m+'</button>').join('')+'</div><div class="frBtns" style="justify-content:center;margin-top:12px"><button class="no" data-home="1">⬅ Back</button></div>')}
const tile=(k,n,attr,on)=>'<button class="frT'+(on?' on':'')+'" '+attr+'><span class="e">'+SP[k].e+'</span><span class="n">'+esc(SP[k].n)+'</span><span class="s">'+n+'</span></button>';
function drawSwap(){const mine=swapKinds(S),s=loadOf(fid),theirs=s?swapKinds(s):{},nm=esc(nameOf(fid));
  frame('<h2>🔁 Swap with '+nm+'</h2><p>Pick one of your animals to give and one of '+nm+'\'s to get. '+nm+' has to say yes before the swap happens.</p><div class="frCols"><div><h3>You give</h3><div class="frGrid">'+
    (sortN(Object.keys(mine)).map(k=>tile(k,'×'+mine[k],'data-give="'+k+'"',pick.give===k)).join('')||'<p>You have no animals to swap yet.</p>')+'</div></div><div><h3>You get</h3><div class="frGrid">'+
    (sortN(Object.keys(theirs)).map(k=>tile(k,'×'+theirs[k],'data-want="'+k+'"',pick.want===k)).join('')||'<p>'+nm+' has no animals to swap yet.</p>')+'</div></div></div>'+
    '<p style="margin-top:10px">'+(pick.give&&pick.want?'Your '+SP[pick.give].e+' '+esc(SP[pick.give].n)+' for '+nm+'\'s '+SP[pick.want].e+' '+esc(SP[pick.want].n):'Tap one animal on each side.')+'</p>'+
    '<div class="frBtns" style="justify-content:center"><button class="no" data-home="1">⬅ Back</button><button class="sw" data-send="1" '+(pick.give&&pick.want?'':'disabled')+'>📨 Send swap offer</button></div>')}

/* ---------- swapping ---------- */
function has(s,k){return lists(s).some(l=>l.some(an=>an.k===k&&canSwap(an)))}
function swapYes(i){const it=(S.inbox||[])[i];if(!it||it.t!=='swap')return;const theirs=loadOf(it.fromId),me=meP().name;S.inbox.splice(i,1);
  if(!theirs||!SP[it.give]||!SP[it.want]||!has(S,it.want)||!has(theirs,it.give)){save();if(theirs)post(it.fromId,{t:'note',msg:'😕 The swap with '+me+' could not happen, because one of the animals has moved away.'});toast('😕 That swap cannot happen any more: one of the animals has moved away.',6000);return}
  takeOne(S,it.want);const fresh=!S.dex[it.give];S.dex[it.give]=(S.dex[it.give]||0)+1;S.holding.push({uid:S.uid++,k:it.give,h:[[Date.now(),'came from '+it.from+' in a swap']]});RANGER.caught(it.give,fresh);
  change(it.fromId,s=>{takeOne(s,it.give);s.uid=s.uid||1;(s.holding=s.holding||[]).push({uid:s.uid++,k:it.want,h:[[Date.now(),'came from '+me+' in a swap']]});(s.dex=s.dex||{})[it.want]=(s.dex[it.want]||0)+1;
    (s.inbox=s.inbox||[]).push({t:'note',at:Date.now(),from:me,msg:'✅ '+me+' said yes to your swap! Your '+SP[it.give].n+' went to live with '+me+', and a '+SP[it.want].n+' came to your zoo.'})});
  if(typeof zooAbsorb==='function')zooAbsorb();save();
  toast('🔁 Swapped! Your '+SP[it.want].n+' went to live with '+it.from+', and their '+SP[it.give].n+' is on its way to its dome in your zoo.',8000)}
function swapNo(i){const it=(S.inbox||[])[i];if(!it)return;S.inbox.splice(i,1);save();if(it.t==='swap'&&it.fromId)post(it.fromId,{t:'note',msg:'🙂 '+meP().name+' wants to keep their '+(SP[it.want]?SP[it.want].n:'animal')+' for now. Maybe another swap?'})}

/* ---------- battles: three animals each, taking turns. Nobody gets hurt: a tired animal just sits down for a rest ---------- */
const guess=k=>{const sp=SP[k],d=sp.def;return sp.r*2+(d.hunts||d.chase?3:0)+(sp.cont==='dino'?5:0)+Math.min(5,d.L||d.hip||1)};
function fighter(k){const sp=SP[k],m=ANIMALS.species(sp),len=clamp(m.len||1,.2,14),hunter=!!(sp.def.hunts||sp.def.chase),hp=Math.round(40+len*13+sp.r*10);
  return{k,n:sp.n,e:sp.e,hp,max:hp,atk:Math.round(8+len*2+(hunter?8:0)+sp.r*3),spd:sp.s||1,small:len<1,sup:1,move:hunter?'ROAR':len>5?'STOMP':(sp.s||1)>=2.2?'ZOOM':'SURPRISE'}}
function myKinds(){const c={};for(const l of[...lists(S),S.park||[]])for(const an of l)if(SP[an.k]&&!an.born)c[an.k]=(c[an.k]||0)+1;return c}
function drawTeam(){const mine=myKinds(),nm=esc(nameOf(fid));team=team.filter(k=>mine[k]);
  frame('<h2>⚔️ Battle '+nm+'\'s team</h2><p>Pick up to 3 of your animals. Big animals are strong, fast ones dodge, and hunters hit hard.</p><div class="frGrid">'+
    (Object.keys(mine).sort((a,b)=>guess(b)-guess(a)).map(k=>tile(k,'💪 '+Math.round(guess(k)),'data-pick="'+k+'"',team.includes(k))).join('')||'<p>You need an animal in your zoo first.</p>')+'</div>'+
    '<p style="margin-top:10px">'+(team.length?'Your team: '+team.map(k=>SP[k].e+' '+esc(SP[k].n)).join(', '):'Tap your animals.')+'</p><div class="frBtns" style="justify-content:center"><button class="no" data-home="1">⬅ Back</button><button class="bt" data-fight="1" '+(team.length?'':'disabled')+'>⚔️ Start the battle</button></div>')}
function startBattle(){const s=loadOf(fid);if(!s||!team.length)return;const theirs=Object.keys(kindsOf(s,1)).sort((a,b)=>guess(b)-guess(a)).slice(0,3);if(!theirs.length)return;
  frame('<h2>⚔️ Getting the teams ready…</h2><p>The animals are warming up!</p>');S.team=team.slice();
  setTimeout(()=>{try{B={me:team.map(fighter),them:theirs.map(fighter),mi:0,ti:0,log:['⚔️ '+esc(meP().name)+'\'s team against '+esc(nameOf(fid))+'\'s team. Go!'],over:null,g:{me:0,them:0},hit:''};view='battle';draw()}catch(e){console.error(e);view='home';draw()}},60)}
function drawBattle(){if(!B){view='home';return drawHome()}const a=B.me[B.mi],b=B.them[B.ti],nm=esc(nameOf(fid));
  const side=(f,who,list,idx)=>'<div class="frSide '+who+(B.hit===who?' hit':'')+'"><span class="e">'+f.e+'</span><div class="n">'+esc(f.n)+'</div><div class="frHp"><i style="width:'+Math.max(0,f.hp/f.max*100)+'%;background:'+(f.hp/f.max>.5?'#4ac86a':f.hp/f.max>.25?'#f0b020':'#e8442a')+'"></i></div><div class="frDots">'+Math.max(0,f.hp)+' / '+f.max+' · '+list.map((x,i)=>i<idx||x.hp<=0?'💤':i===idx?'🟢':'⚪').join('')+'</div></div>';
  let h='<h2>⚔️ '+esc(meP().name)+' against '+nm+'</h2><div class="frArena">'+side(a,'me',B.me,B.mi)+'<b>VS</b>'+side(b,'them',B.them,B.ti)+'</div><div class="frLog">'+B.log.slice(-3).map(l=>'<div>'+l+'</div>').join('')+'</div>';
  if(B.over)h+='<h3>'+(B.over==='win'?'🏆 Your team won! +'+B.prize.toLocaleString()+' coins':'😴 '+nm+'\'s team won this time. Your animals are fine, they just need a nap.')+'</h3><div class="frBtns" style="justify-content:center"><button class="bt" data-team="'+fid+'">🔁 Battle again</button><button class="no" data-home="1">Done</button></div>';
  else h+='<div class="frBtns" style="justify-content:center;margin-top:10px"><button class="bt" data-act="hit">💥 Attack</button><button class="hi" data-act="guard">🛡️ Guard and rest</button><button class="sw" data-act="super" '+(a.sup?'':'disabled')+'>⭐ '+a.move+'</button>'+
    B.me.map((x,i)=>i!==B.mi&&x.hp>0?'<button data-act="swap'+i+'">🔁 '+x.e+'</button>':'').join('')+'</div><div class="frNote">⭐ is your animal\'s big move. It can use it once.</div>';
  frame(h);if(B.hit){const was=B.hit;B.hit='';setTimeout(()=>{const q=el&&el.querySelector('.frSide.'+was);if(q)q.classList.remove('hit')},260)}}
function strike(att,def,mult,guarded,who){const dodge=clamp(.06+(def.spd-att.spd)*.1+(def.small?.12:0),.03,.4);
  if(Math.random()<dodge){B.log.push(def.e+' '+esc(def.n)+' dodged out of the way!');return}
  const dmg=Math.max(1,Math.round(att.atk*mult*(.85+Math.random()*.3)*(guarded?.5:1)));def.hp-=dmg;B.hit=who;
  B.log.push(mult>1?'⭐ '+att.e+' '+esc(att.n)+' used '+att.move+'! '+def.e+' '+esc(def.n)+' lost '+dmg+(guarded?' (guarded)':'')+'.':att.e+' '+esc(att.n)+' bumped '+def.e+' '+esc(def.n)+' for '+dmg+(guarded?' (guarded)':'')+'.')}
function act(kind){if(!B||B.over)return;const a=B.me[B.mi],b=B.them[B.ti];
  // what the other team does: rest when weak, sometimes the big move, mostly attack
  const foe=b.hp/b.max<.35&&Math.random()<.35?'guard':b.sup&&Math.random()<.3?'super':'hit';
  B.g={me:kind==='guard'?1:0,them:foe==='guard'?1:0}; // guarding and swapping happen before any bumping
  if(kind.startsWith('swap')){B.mi=+kind.slice(4);B.log.push('🔁 You sent in '+B.me[B.mi].e+' '+esc(B.me[B.mi].n)+'.')}
  else if(kind==='guard'){a.hp=Math.min(a.max,a.hp+Math.round(a.max*.12));B.log.push('🛡️ '+a.e+' '+esc(a.n)+' guards and gets its breath back.')}
  if(foe==='guard'){b.hp=Math.min(b.max,b.hp+Math.round(b.max*.12));B.log.push('🛡️ '+b.e+' '+esc(b.n)+' guards and gets its breath back.')}
  const mine=()=>{const me=B.me[B.mi];if(me.hp<=0||b.hp<=0)return;if(kind==='hit')strike(me,b,1,B.g.them,'them');else if(kind==='super'&&me.sup){me.sup=0;strike(me,b,2,B.g.them,'them')}};
  const theirs=()=>{const me=B.me[B.mi];if(b.hp<=0||me.hp<=0)return;if(foe==='super'){b.sup=0;strike(b,me,2,B.g.me,'me')}else if(foe==='hit')strike(b,me,1,B.g.me,'me')};
  if(B.me[B.mi].spd>=b.spd){mine();theirs()}else{theirs();mine()}
  // a tired animal sits down and the next one comes in
  if(b.hp<=0){B.log.push('💤 '+b.e+' '+esc(b.n)+' is tired out and sits down for a rest.');const n=B.them.findIndex(x=>x.hp>0);if(n<0)return finish(true);B.ti=n;B.log.push('➡️ '+esc(nameOf(fid))+' sends in '+B.them[n].e+' '+esc(B.them[n].n)+'!')}
  const cur=B.me[B.mi];if(cur.hp<=0){B.log.push('💤 '+cur.e+' '+esc(cur.n)+' is tired out and sits down for a rest.');const n=B.me.findIndex(x=>x.hp>0);if(n<0)return finish(false);B.mi=n;B.log.push('➡️ You send in '+B.me[n].e+' '+esc(B.me[n].n)+'!')}
  draw()}
function finish(win){B.over=win?'win':'lose';B.prize=win?100+60*B.them.reduce((t,f)=>t+SP[f.k].r,0):0;
  const bt=S.bt=S.bt||{w:0,l:0};if(win){bt.w++;S.coins+=B.prize}else bt.l++;save();coins();
  post(fid,{t:'battle',won:!win});draw()}

/* ---------- visiting: a world full of your friend's animals ---------- */
function visit(id){const s=loadOf(id),name=nameOf(id);if(!s)return;
  const c0=kindsOf(s,1),ks=Object.keys(c0).filter(k=>!(SP[k].cont==='ocean'&&SP[k].def.swim)&&!SP[k].def.lagoon&&SP[k].def.plan!=='person');
  if(!ks.length){toast(name+' has no animals to visit yet.');return}
  const pool=ks.sort(()=>Math.random()-.5).slice(0,24),tally={}; // a different mix of their animals each visit: common ones as well as rare ones
  for(const k of pool)tally[SP[k].cont]=(tally[SP[k].cont]||0)+c0[k];
  const best=Object.keys(tally).sort((a,b)=>tally[b]-tally[a])[0],base=CONT.find(c=>c.id===best&&!c.sea&&!c.kingdom&&c.id!=='dino')||CONT.find(c=>c.id==='europe')||CONT[0];
  const c={id:'friend_'+id,name:name+'\'s zoo',place:'through the Friends Portal',hab:base.hab,deco:base.deco,animals:[],friend:{id,name},pool,total:Math.min(50,Math.max(14,pool.reduce((t,k)=>t+c0[k],0)))};
  post(id,{t:'visit'});close();safari.running=false;if(typeof zoo!=='undefined')zoo.running=false; // stop the world you are in before the new one is built
  startSafari(c).then(()=>{if(world&&world.c===c)toast('🌀 Welcome to '+name+'\'s zoo! These are '+name+'\'s animals. Take photos, and press G to say hi, swap or battle.',9000)})}
// the swirling gateway
function portalMesh(label){
  const g=new T.Group(),stone=NATURE.rockMat('#8a8478');
  const base=new T.Mesh(new T.CylinderGeometry(5,5.4,.4,28),stone);base.position.y=.2;base.receiveShadow=true;g.add(base);
  const ring=new T.Mesh(new T.TorusGeometry(3.3,.42,14,44),new T.MeshStandardMaterial({color:'#7a4ae0',emissive:'#9a5aff',emissiveIntensity:1.4,roughness:.3,metalness:.4}));ring.position.y=3.9;ring.castShadow=true;g.add(ring);
  const [c,x]=NATURE.canvas(256);x.clearRect(0,0,256,256);for(let i=0;i<5;i++){x.strokeStyle=['#c9a8ff','#7ae0ff','#ffffff','#a070ff','#60c8ff'][i];x.lineWidth=7;x.beginPath();for(let t=0;t<200;t++){const a=t*.08+i*1.26,r=t*.6;x[t?'lineTo':'moveTo'](128+Math.cos(a)*r,128+Math.sin(a)*r)}x.stroke()}
  const swirl=new T.Mesh(new T.CircleGeometry(3.1,40),new T.MeshBasicMaterial({map:NATURE.toTex(c,true),transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false,fog:false}));swirl.position.y=3.9;g.add(swirl);
  const back=new T.Mesh(new T.CircleGeometry(3.1,40),new T.MeshBasicMaterial({color:'#1a0a40',transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}));back.position.set(0,3.9,-.02);g.add(back);
  if(typeof signTexture==='function'){const sm=new T.MeshStandardMaterial({map:signTexture(label,'#4a2a9a'),roughness:.7});for(const sd of[1,-1]){const sg=new T.Mesh(new T.PlaneGeometry(7,2.2),sm);sg.position.set(0,8.6,sd*.12);if(sd<0)sg.rotation.y=Math.PI;g.add(sg)}}
  const light=new T.PointLight('#9a6aff',1.2,30,2);light.position.y=4;g.add(light);
  return{g,ring,swirl}}
// in your own zoo: beside the road just inside the gate
const ZP={x:-24,z:19};
function buildZooPortal(){const p=portalMesh(['🌀 FRIENDS PORTAL','Visit, swap and battle']);p.g.position.set(ZP.x,0,ZP.z);p.g.rotation.y=Math.PI/2;zoo.scene.add(p.g);zoo.portal=Object.assign(p,{x:ZP.x,z:ZP.z,r:3.4,armed:true,go:()=>open()})}
function nearPortal(x,z){return Math.hypot(x-ZP.x,z-ZP.z)<9}
// in a friend's zoo: right behind where your truck starts, to go home again
function buildHomePortal(scene){const p=portalMesh(['🌀 PORTAL HOME','Back to your own zoo']),x=0,z=17;p.g.position.set(x,HW(x,z),z);scene.add(p.g);world.portal=Object.assign(p,{x,z,r:3.4,armed:true,go:()=>{toast('🌀 Whoosh! Back home to your zoo.');$('#toZoo2').click()}});
  const old=world.tick;world.tick=(dt,time)=>{if(old)old(dt,time);tick(dt,time)}}
function tick(dt,time){
  const zp=typeof zoo!=='undefined'&&zoo.portal,P=curView==='zoo'?zp:typeof world!=='undefined'&&world?(world.zoo?zp:world.portal):null;if(!P)return;
  P.swirl.rotation.z+=dt*1.6;P.ring.material.emissiveIntensity=1.3+Math.sin(time*3)*.5;
  if(curView!=='drive'||!safari.running||mode==='plane'||mode==='sub'||car.toss)return;
  const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z,d=Math.hypot(px-P.x,pz-P.z);
  if(d>P.r+5)P.armed=true;else if(d<P.r&&P.armed&&!RANGER.modal){P.armed=false;car.v=0;P.go()}}
function zooHint(){const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z;return nearPortal(px,pz)?'🌀 The Friends Portal · go into the ring, or press <b>G</b>':''}
function hint(){const f=world&&world.c&&world.c.friend;return f?'🌀 You are visiting '+esc(f.name)+'\'s zoo · <b>G</b> to say hi, swap or battle · the portal behind you goes home':''}

/* ---------- clicks ---------- */
function onClick(e){
  if(e.target===el){if(view!=='battle'||B&&B.over)close();return}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.close){close();return}
  if(d.home){view='home';B=null;draw();return}
  if(d.view){view=d.view;draw();return}
  if(d.usezoo){useZoo(d.usezoo);return}
  if(d.players){close();if(typeof CLOUD!=='undefined'&&CLOUD.open)CLOUD.open();return}
  if(d.switch){switchTo(d.switch);return}
  if(d.copy){const t=document.getElementById('frCode');if(t){t.select();const done=()=>toast('📋 Copied! Now give the code to your friend.',5000);
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.value).then(done,()=>{try{document.execCommand('copy');done()}catch(e){toast('Press and hold the code, then choose Copy.')}});else{try{document.execCommand('copy');done()}catch(e){toast('Press and hold the code, then choose Copy.')}}}return}
  if(d.addpal){const r=addPal((document.getElementById('frPaste')||{}).value);
    if(r==='me')document.getElementById('frCodeErr').textContent='That is your own zoo code! Ask your friend for theirs.';
    else if(!r)document.getElementById('frCodeErr').textContent='That does not look like a zoo code. Copy the whole code, starting with SZD1.';
    else{toast('🌍 '+r.name+' is now in your friends! Step through the portal to visit.',6000);view='home';draw()}return}
  if(d.drop){S.pals=pals().filter(x=>x.id!==d.drop);save();draw();return}
  if(d.visit){visit(d.visit);return}
  if(d.hi){fid=d.hi;view='hi';draw();return}
  if(d.say){post(fid,{t:'hi',msg:+d.say});toast('📮 Sent! '+nameOf(fid)+' will see "'+HELLOS[+d.say]+'" next time they play.',5000);view='home';draw();return}
  if(d.swap){fid=d.swap;pick={give:null,want:null};view='swap';draw();return}
  if(d.give){pick.give=d.give;draw();return}
  if(d.want){pick.want=d.want;draw();return}
  if(d.send&&pick.give&&pick.want){post(fid,{t:'swap',give:pick.give,want:pick.want});toast('📨 Swap offer sent! '+nameOf(fid)+' will say yes or no next time they play.',6000);view='home';draw();return}
  if(d.yes){swapYes(+d.yes);draw();return}
  if(d.no){swapNo(+d.no);draw();return}
  if(d.clear){S.inbox=(S.inbox||[]).filter(it=>it.t==='swap');save();draw();return}
  if(d.team){fid=d.team;team=(S.team||[]).slice(0,3);B=null;view='team';draw();return}
  if(d.pick){const i=team.indexOf(d.pick);if(i>=0)team.splice(i,1);else if(team.length<3)team.push(d.pick);else toast('Three animals is a full team! Tap one to take it out.');draw();return}
  if(d.fight){startBattle();return}
  if(d.act){act(d.act);return}}

/* ---------- buttons on the map and in the zoo, with a badge when there is post ---------- */
function paint(){const n=(S.inbox||[]).length;for(const id of['frMap','frZoo']){const b=document.getElementById(id);if(b)b.textContent='🌀 Friends'+(n?' 📬'+n:'')}}
// On the map: help for a zoo that seems to have gone missing. Either you are playing as a new, empty player and your
// real zoo is under another player's name, or there is a spare copy that is much bigger than the zoo you have now.
function rescue(){
  const host=document.getElementById('conts');if(!host||document.getElementById('frRescue'))return;const mine=zooCount(S),me=meP();let h='';
  const big=others().map(f=>({f,n:zooCount(loadOf(f.id))})).sort((a,b)=>b.n-a.n)[0];
  if(big&&big.n>=3&&mine*4<big.n&&(S.xp||0)<60)h+='<div class="frRes">🤔 <b>Looking for your zoo?</b> You are playing as <b>'+esc(me.name)+'</b>, a new player with '+mine+' animal'+(mine===1?'':'s')+'. A zoo with <b>'+big.n+' animals</b> is saved under the player called <b>'+esc(big.f.name)+'</b>. If that is you, switch back and it is all yours again. <button data-switch="'+big.f.id+'">👤 Play as '+esc(big.f.name)+'</button></div>';
  const sp=spareInfo();
  if(sp&&sp.n>mine*2+3)h+='<div class="frRes">🛟 <b>Animals gone missing?</b> Your zoo has '+mine+' animal'+(mine===1?'':'s')+' now, but a spare copy from '+new Date(sp.t).toLocaleDateString()+' has <b>'+sp.n+'</b>. <button data-spare="1">🛟 Bring back my zoo</button></div>';
  // kinds written in your catch book that are missing from the zoo's records (an old fault could lose them when part of the game did not load)
  const lostK=[...new Set(Object.values(S.caught||{}).flat())].filter(k=>SP[k]&&!S.dex[k]&&SP[k].cont!=='mix');
  if(lostK.length&&!NOSAVE)h+='<div class="frRes">📒 <b>Your catch book</b> lists '+lostK.length+' kind'+(lostK.length===1?'':'s')+' of animal that '+(lostK.length===1?'is':'are')+' missing from your zoo. <button data-book="1">📒 Bring them back</button></div>';
  const top=allZoos()[0];if(!h&&top&&!top.cur&&top.n>mine*2+3)h+='<div class="frRes">🛟 <b>Looking for your animals?</b> Another zoo saved on this device has <b>'+top.n+' animals</b>. Yours has '+mine+'. <button data-find="1">🛟 Find a missing zoo</button></div>';
  else if(h)h+='<div class="frRes" style="background:#fff;border-style:dashed">See every zoo saved on this device: <button data-find="1">🛟 Find a missing zoo</button></div>';
  if(!h)return;if(!el)build();
  const d=document.createElement('div');d.id='frRescue';d.innerHTML=h;host.parentNode.insertBefore(d,host);
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.find){open(null,'find');return}
    if(b.dataset.switch)switchTo(b.dataset.switch);
    else if(b.dataset.book){for(const k of lostK){S.dex[k]=1;S.holding.push({uid:S.uid++,k,h:[[Date.now(),'came back from the catch book']]})}save();b.parentNode.innerHTML='📒 '+lostK.length+' animal'+(lostK.length===1?' is':'s are')+' back! They will be in their domes when you open your zoo.';if(typeof renderMap==='function')renderMap()}
    else if(b.dataset.spare){if(b.dataset.sure){if(!spareRestore())toast('Sorry, the spare copy could not be read.')}else{b.dataset.sure=1;b.textContent='Tap again to swap your zoo for the spare copy'}}})}
function switchTo(id){const pl=roster();if(!pl.list.some(x=>x.id===id))return;save();pl.cur=id;try{localStorage.setItem(PK,JSON.stringify(pl))}catch(e){}location.reload()}
function init(){
  rescue();
  const row=document.querySelector('#map .top > div:last-child');if(row&&!document.getElementById('frMap')){const b=document.createElement('button');b.className='btn';b.id='frMap';b.style.cssText='background:#6a4ab8;color:#fff';b.onclick=()=>open();row.appendChild(b)}
  const z=document.getElementById('dzOpen')||document.getElementById('relOpen');if(z&&!document.getElementById('frZoo')){const b=document.createElement('button');b.className='act';b.id='frZoo';b.style.cssText='background:#6a4ab8;box-shadow:0 5px 0 #3a2470';b.onclick=()=>open();z.parentNode.insertBefore(b,z.nextSibling)}
  paint();const n=(S.inbox||[]).length;if(n)setTimeout(()=>toast('📬 You have post from your friends! Press 🌀 Friends to read it.',7000),2500)}
init();
return{open,close,isOpen,myCode,readCode,visit,tick,hint,zooHint,buildZooPortal,buildHomePortal,nearPortal,paint,post,others}})();
