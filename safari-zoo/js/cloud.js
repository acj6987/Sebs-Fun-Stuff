// Players and accounts. Every player on this device has their own zoo. When online accounts are switched on
// (cloud-config.js) a player can also make an account, so their zoo is saved online and follows them to any device.
// Privacy: an account is only a made-up username and a password. The game never asks for a real name, an email or a photo.
var CLOUD=(()=>{
const CFG=window.SAFARI_CLOUD||{},ON=!!(CFG.api||CFG.url&&CFG.key),PK='safariZooPlayers';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function players(){let p=null;try{p=JSON.parse(localStorage.getItem(PK)||'null')}catch(e){}
  if(!p||!Array.isArray(p.list)||!p.list.length)p={cur:'main',list:[{id:'main',name:'Ranger 1'}]};if(!p.list.some(x=>x.id===p.cur))p.cur=p.list[0].id;return p}
function store(p){try{localStorage.setItem(PK,JSON.stringify(p))}catch(e){}}
const P=players(),me=()=>P.list.find(x=>x.id===P.cur);
const keyOf=id=>id==='main'?'safariZoo1':'safariZoo1_'+id;
function peek(id){try{const s=id===P.cur?S:JSON.parse(localStorage.getItem(keyOf(id))||'null');if(!s)return{xp:0,n:0};return{xp:s.xp||0,n:Object.keys(s.dex||{}).length}}catch(e){return{xp:0,n:0}}}
// friendly made-up usernames, so nobody needs to type their real name
const ADJ=['Brave','Happy','Swift','Clever','Mighty','Gentle','Sunny','Lucky','Jolly','Bold','Cosmic','Dizzy','Fuzzy','Golden','Kind','Speedy','Wild','Zippy','Calm','Daring'],
  ANI=['Otter','Tiger','Panda','Falcon','Gecko','Lemur','Koala','Puffin','Rhino','Dolphin','Meerkat','Badger','Heron','Lynx','Bison','Gibbon','Okapi','Quokka','Narwhal','Wombat'];
const coolName=()=>ADJ[Math.floor(Math.random()*ADJ.length)]+ANI[Math.floor(Math.random()*ANI.length)]+(10+Math.floor(Math.random()*90));
const ERR={busy:'Lots of new players joined from here today. Please try again tomorrow.',taken:'That name is taken. Tap the dice for a new one!',bad_username:'That username will not work. Tap the dice for a new one.',bad_password:'The password needs 8 letters or numbers or more.',wrong:'The username or password is not right.',
  locked:'Too many wrong tries. Wait 10 minutes and try again.',signed_out:'You are signed out. Please sign in again.',too_big:'This zoo is too big to save online.'};
// One call to the online zoo. With Firebase (CFG.api) it is POST /api/<action>; with Supabase (CFG.url and CFG.key) it is a database function.
async function rpc(fn,args){let r;const small=fn==='zoo_save'&&JSON.stringify(args).length<60000;
  if(CFG.api){const body={};for(const k in args)body[k.replace(/^p_/,'')]=args[k];
    r=await fetch(CFG.api.replace(/\/$/,'')+'/'+fn.replace(/^zoo_/,''),{method:'POST',keepalive:small,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
  else r=await fetch(CFG.url.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',keepalive:small,headers:{'Content-Type':'application/json',apikey:CFG.key,Authorization:'Bearer '+CFG.key},body:JSON.stringify(args)});
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok||j&&j.error){const code=j&&(j.error||j.message)||'';const e=new Error(ERR[code]||'Could not reach the online zoo. Check the internet and try again.');e.code=code;throw e}return j}
/* ---------- saving online ---------- */
let timer=null,busy=false,dirty=false,status='';
function changed(){const m=me();if(!ON||!m||!m.token||!m.ok)return;dirty=true;clearTimeout(timer);timer=setTimeout(push,25000)}
async function push(){const m=me();if(!ON||!m||!m.token||!m.ok||busy||!dirty)return;busy=true;dirty=false;
  try{await rpc('zoo_save',{p_token:m.token,p_save:S,p_xp:S.xp||0,p_animals:Object.keys(S.dex||{}).length});m.sync=Date.now();store(P);status='☁️ Saved online just now'}
  catch(e){dirty=true;status='⚠️ '+e.message;if(e.code==='signed_out'){delete m.token;store(P)}}
  busy=false;paint()}
// on starting the game: if the online zoo is newer than the one on this device, offer to use it
// m.ok means this device's zoo and the online zoo have been matched up, so it is safe to save over the online one.
async function pull(){const m=me();if(!ON||!m||!m.token)return;
  try{const r=await rpc('zoo_load',{p_token:m.token});const cs=r&&r.save,blank=!(S.xp>0)&&!Object.keys(S.dex||{}).length;
    if(!cs){m.ok=1;store(P);dirty=true;push()}
    else if(!m.ok){if(blank)adopt(cs);else offer(cs)}            // just signed in on this device: never save over the online zoo without asking
    else if((cs.at||0)>(S.at||0)+60000&&(cs.xp||0)>=(S.xp||0))offer(cs);
    else if((S.at||0)>(cs.at||0)){dirty=true;push()}}
  catch(e){if(e.code==='signed_out'){delete m.token;store(P)}}}
function adopt(cs){const m=me();m.ok=1;store(P);try{localStorage.setItem(SAVE_KEY,JSON.stringify(cs))}catch(e){}location.reload()}
function offer(cs){pickPanel('☁️ Your online zoo is newer','You played on another device. Which zoo do you want to keep playing?',[
  {label:'☁️ The online zoo',sub:(cs.xp||0).toLocaleString()+' ranger points',val:'cloud'},{label:'📱 The zoo on this device',sub:(S.xp||0).toLocaleString()+' ranger points',val:'here'}],
  v=>{if(v==='cloud')adopt(cs);else{const m=me();m.ok=1;store(P);dirty=true;push()}})}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')push()});
/* ---------- the Players screen ---------- */
let el=null,view='home',pending='';
const grownUp=()=>{const a=3+Math.floor(Math.random()*6),b=4+Math.floor(Math.random()*6);return{q:a+' × '+b,a:a*b}};let gate=grownUp();
function open(){if(!el){el=document.createElement('div');el.className='rgOver';el.id='plUI';document.body.appendChild(el);el.addEventListener('click',click);
    addEventListener('keydown',e=>{if(el&&!el.hidden){if(e.code==='Escape')close();e.stopImmediatePropagation()}},true)}
  view='home';el.hidden=false;paint()}
function close(){if(el)el.hidden=true}
function paint(){const b=document.getElementById('plBtn');if(b)b.textContent='👤 '+me().name+(me().token?' ☁️':'');
  if(!el||el.hidden)return;const m=me();let h='<div class="rgBox wide" style="max-width:620px"><button class="rgX" data-x="1" aria-label="Close">×</button>';
  if(view==='home'){
    h+='<h2>👥 Players</h2><p>Everyone who plays on this device gets their own zoo.</p><div class="rgOpts">'+P.list.map(p=>{const k=peek(p.id),r=RANGER.RANKS[RANGER.rankOf(k.xp)];
      return`<button data-play="${p.id}" ${p.id===P.cur?'class="ok"':''}>${r[2]} <b>${esc(p.name)}</b> · ${r[1]} · ${k.n} animals found ${p.token?'· ☁️ '+esc(p.user):''} ${p.id===P.cur?'· ✅ playing now':''}</button>`}).join('')+'</div>'+
      '<button class="act green" data-v="new">➕ New player</button> <button class="act blue" data-v="rename">✏️ Change my name</button><hr style="margin:14px 0;border:0;border-top:2px solid #e0d4b0"><h2>☁️ Online zoo</h2>';
    if(!ON)h+='<p>Right now your zoo is saved on <b>this device only</b>. Online accounts are not switched on for this copy of the game yet.</p>';
    else if(m.token)h+=`<p>Signed in as <b>${esc(m.user)}</b>. Your zoo is saved online, so you can play it on any device.</p><p><small>${esc(status||(m.sync?'☁️ Last saved online '+new Date(m.sync).toLocaleString():''))}</small></p>
      <button class="act green" data-do="savenow">☁️ Save now</button> <button class="act blue" data-do="signout">Sign out</button> <button class="act" data-v="erase" style="background:#a03a2a">Delete online account</button>`;
    else h+='<p>Make an online account to keep your zoo safe and play it on any device.</p><button class="act green" data-v="signup">✨ Make an account</button> <button class="act blue" data-v="signin">I already have one</button>';
    h+='<p class="rgLock" style="margin-top:12px">🔒 <b>For grown-ups:</b> the game never asks for a real name, email address, birthday or photo, and there is no chat. An online account is only a made-up username, a password and the saved zoo. You can delete it at any time.</p>'}
  else if(view==='new'||view==='rename')h+=`<h2>${view==='new'?'➕ New player':'✏️ Change my name'}</h2><p>Pick a nickname. It only stays on this device.</p><input id="plName" maxlength="16" value="${view==='rename'?esc(m.name):''}" placeholder="Nickname" style="font:inherit;font-size:20px;padding:10px;border-radius:12px;border:2px solid #c8b88a;width:100%"><p></p><button class="act green" data-do="${view}">OK</button> <button class="act blue" data-v="home">Back</button>`;
  else if(view==='signup'){pending=pending||coolName();h+=`<h2>✨ Make an online account</h2><p>Your username is made up for you, so you never have to share your real name.</p>
      <div class="rgFact" style="font-size:22px;font-weight:800;text-align:center">${esc(pending)} <button class="btn" data-do="dice">🎲 Another</button></div>
      <p><b>Password</b> (8 or more letters and numbers)</p><input id="plPw" type="password" autocomplete="new-password" maxlength="72" style="font:inherit;font-size:20px;padding:10px;border-radius:12px;border:2px solid #c8b88a;width:100%">
      <p class="rgLock">✍️ Ask a grown-up to write down the username and password. A lost password cannot be sent to you, because we do not keep your email.</p>
      <p><b>Grown-up check:</b> what is ${gate.q}? <input id="plGate" inputmode="numeric" maxlength="3" style="font:inherit;font-size:18px;padding:6px;border-radius:10px;border:2px solid #c8b88a;width:80px"></p>
      <p id="plErr" style="color:#b0301a;font-weight:800"></p><button class="act green" data-do="signup">Make my account</button> <button class="act blue" data-v="home">Back</button>`}
  else if(view==='signin')h+=`<h2>☁️ Sign in</h2><p><b>Username</b></p><input id="plUser" autocomplete="username" maxlength="24" style="font:inherit;font-size:20px;padding:10px;border-radius:12px;border:2px solid #c8b88a;width:100%">
      <p><b>Password</b></p><input id="plPw" type="password" autocomplete="current-password" maxlength="72" style="font:inherit;font-size:20px;padding:10px;border-radius:12px;border:2px solid #c8b88a;width:100%">
      <p id="plErr" style="color:#b0301a;font-weight:800"></p><button class="act green" data-do="signin">Sign in</button> <button class="act blue" data-v="home">Back</button>`;
  else if(view==='erase')h+=`<h2>Delete online account</h2><p>This removes <b>${esc(m.user||'')}</b> and its online zoo for ever. The zoo on this device stays.</p><p><b>Grown-up check:</b> what is ${gate.q}? <input id="plGate" inputmode="numeric" maxlength="3" style="font:inherit;font-size:18px;padding:6px;border-radius:10px;border:2px solid #c8b88a;width:80px"></p>
      <p id="plErr" style="color:#b0301a;font-weight:800"></p><button class="act" data-do="erase" style="background:#a03a2a">Delete it</button> <button class="act blue" data-v="home">Back</button>`;
  el.innerHTML=h+'</div>'}
const val=id=>{const i=document.getElementById(id);return i?i.value.trim():''},err=t=>{const e=document.getElementById('plErr');if(e)e.textContent=t};
async function click(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset,m=me();
  if(d.x)return close();if(d.v){view=d.v;gate=grownUp();return paint()}
  if(d.play){if(d.play===P.cur)return;save();P.cur=d.play;store(P);location.reload();return}
  if(d.do==='new'||d.do==='rename'){const n=val('plName').replace(/[<>&"]/g,'').slice(0,16)||coolName();
    if(d.do==='rename'){m.name=n;store(P);view='home';return paint()}
    save();const id=Math.random().toString(36).slice(2,8);P.list.push({id,name:n});P.cur=id;store(P);location.reload();return}
  if(d.do==='dice'){pending=coolName();return paint()}
  if(d.do==='savenow'){dirty=true;status='☁️ Saving…';paint();return push()}
  if(d.do==='signout'){try{await rpc('zoo_signout',{p_token:m.token})}catch(e){}delete m.token;delete m.user;delete m.ok;store(P);return paint()}
  if(d.do==='signup'||d.do==='signin'||d.do==='erase'){
    if(d.do!=='signin'&&+val('plGate')!==gate.a)return err('Ask a grown-up to help with the sum.');
    b.disabled=true;try{
      if(d.do==='erase'){await rpc('zoo_delete',{p_token:m.token});delete m.token;delete m.user;delete m.ok;store(P);toast('Your online account was deleted.')}
      else{const pw=document.getElementById('plPw').value,u=d.do==='signup'?pending:val('plUser');if(pw.length<8){b.disabled=false;return err(ERR.bad_password)}
        const r=await rpc(d.do==='signup'?'zoo_signup':'zoo_signin',{p_username:u,p_password:pw});m.token=r.token;m.user=r.username;m.ok=d.do==='signup'?1:0;store(P);pending='';
        if(d.do==='signup'){dirty=true;push();toast('☁️ Welcome, '+r.username+'! Your zoo is now saved online.',5000)}else{toast('☁️ Signed in as '+r.username);pull()}}
      view='home';paint()}catch(x){b.disabled=false;err(x.message)}}}
function init(){const row=document.querySelector('#map .top > div:last-child');
  if(row){const b=document.createElement('button');b.className='btn';b.id='plBtn';b.style.cssText='background:#2a5a8a;color:#fff';b.onclick=open;row.appendChild(b)}paint();pull();
  // works offline and can be added to the home screen when it is served from its own web address
  try{if('serviceWorker'in navigator&&location.protocol==='https:'&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
return{init,changed,open,on:ON}})();
CLOUD.init();
