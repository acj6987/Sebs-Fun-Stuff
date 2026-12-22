// The Ranger's Journey: spot animals, photograph and study them, bring them home, pass quizzes,
// finish a chapter of missions in every part of the world, and send threatened animals back to the wild.
const RANGER=(()=>{
const SPOT=1,PHOTO=2,QUIZ=4,WILD=8;
const XP={spot:2,photo:10,catch:25,quiz:15,mission:60,chapter:250,wild:80};
const RANKS=[[0,'Junior Ranger','🌱'],[120,'Trail Scout','🥾'],[350,'Animal Tracker','🐾'],[800,'Wildlife Ranger','🧭'],[1600,'Senior Ranger','🎖️'],[3200,'Park Warden','🏞️'],[6500,'Conservation Hero','🌍'],[13000,'Master Naturalist','🦉'],[26000,'Legend of the Wild','👑']];
const THREAT=['VU','EN','CR','EW'];
const MAIN=['mammal','bird','reptile','amphibian','fish','invertebrate'];
// one chapter for each part of the world. Missions are counted from your Field Guide, so they can never get stuck.
const CHAPTERS=[
 {id:'africa',icon:'🦁',title:'The Great Savanna',theme:'Who eats whom?',
  intro:'Every animal needs energy to live. Grass and trees catch energy from the sun. Plant eaters eat the plants, and hunters eat the plant eaters. That is called a food chain. Can you find every link?',
  lesson:'You found every link of the food chain: plants, plant eaters, hunters and the clean-up crew. If one link goes missing, every animal after it goes hungry. That is why rangers look after ALL the animals, not just the famous ones.',
  m:[{t:'photo',n:4,w:{diet:'plants'},txt:'Photograph 4 plant eaters'},{t:'photo',n:3,w:{diet:'meat'},txt:'Photograph 3 meat eaters'},{t:'photo',n:1,w:{diet:'carrion'},txt:'Photograph a scavenger, one of the clean-up crew'},{t:'catch',n:5,txt:'Bring 5 different animals home to your zoo'},{t:'quiz',n:3,txt:'Pass 3 animal quizzes'}]},
 {id:'samerica',icon:'🦜',title:'Secrets of the Rainforest',theme:'Hiding and showing off',
  intro:'More kinds of animal live in the rainforest than anywhere else on land. Some hide with camouflage. Others wear bright colours that shout "do not eat me, I am poisonous!" Look closely, the small ones are easy to miss.',
  lesson:'Camouflage helps animals hide, and warning colours tell hunters to stay away. Most rainforest animals are small: frogs, insects and spiders. When rainforest is cut down they lose their only home, so saving trees saves animals.',
  m:[{t:'photo',n:4,w:{grp:'amphibian'},txt:'Photograph 4 frogs or other amphibians'},{t:'photo',n:4,w:{grp:'invertebrate'},txt:'Photograph 4 minibeasts'},{t:'photo',n:5,w:{grp:'bird'},txt:'Photograph 5 birds'},{t:'catch',n:6,txt:'Bring 6 different animals home'},{t:'quiz',n:4,txt:'Pass 4 animal quizzes'}]},
 {id:'asia',icon:'🐼',title:'Rare and Precious',theme:'Animals in danger',
  intro:'Some animals are in danger of disappearing for ever. Scientists give each kind of animal a colour: green means doing fine, yellow and orange mean in trouble, red means nearly gone. Asia has many of the rarest. They need a ranger like you.',
  lesson:'Animals become endangered when their homes are lost, when too many are hunted, or when the weather changes. Zoos and reserves keep rare animals safe, help them have babies and send them back to the wild. You can do that too!',
  m:[{t:'photo',n:5,w:{threat:1},txt:'Photograph 5 animals that are in danger'},{t:'catch',n:3,w:{threat:1},txt:'Rescue 3 animals that are in danger'},{t:'photo',n:3,w:{grp:'reptile'},txt:'Photograph 3 reptiles'},{t:'catch',n:8,txt:'Bring 8 different animals home'},{t:'quiz',n:5,txt:'Pass 5 animal quizzes'}]},
 {id:'namerica',icon:'🦬',title:'Mountains, Forests and Rivers',theme:'Every animal has a home',
  intro:'A habitat is the kind of place an animal lives: a forest, a river, a desert or a mountain. Each animal is built for its own habitat. Beavers even build their own! See how many different homes you can find.',
  lesson:'Animals fit their homes. Fish eaters live by rivers and coasts, tree climbers in forests, diggers on the plains. When we keep rivers clean and forests standing, the animals look after themselves.',
  m:[{t:'photo',n:5,w:{grp:'mammal'},txt:'Photograph 5 mammals'},{t:'photo',n:4,w:{grp:'bird'},txt:'Photograph 4 birds'},{t:'photo',n:3,w:{diet:'fish'},txt:'Photograph 3 fish eaters'},{t:'catch',n:8,txt:'Bring 8 different animals home'},{t:'quiz',n:5,txt:'Pass 5 animal quizzes'}]},
 {id:'europe',icon:'🦊',title:'Wild Neighbours',theme:'Small animals matter',
  intro:'You do not need to travel far to find wildlife. Foxes, hedgehogs, owls, bees and beetles live close to people. The smallest ones do the biggest jobs: bees and butterflies carry pollen so plants can make fruit and seeds.',
  lesson:'Without insects there would be no apples, no strawberries and no food for birds, bats and hedgehogs. You can help at home: plant flowers, leave a wild corner in the garden and put out water.',
  m:[{t:'photo',n:5,w:{grp:'invertebrate'},txt:'Photograph 5 minibeasts'},{t:'photo',n:4,w:{diet:'insects'},txt:'Photograph 4 insect eaters'},{t:'photo',n:2,w:{diet:'nectar'},txt:'Photograph 2 nectar drinkers'},{t:'catch',n:8,txt:'Bring 8 different animals home'},{t:'quiz',n:5,txt:'Pass 5 animal quizzes'}]},
 {id:'australia',icon:'🦘',title:'Pouches, Eggs and Scales',theme:'Animal families',
  intro:'Scientists sort animals into groups. Mammals have fur and feed their babies milk. Birds have feathers. Reptiles have dry scales. Amphibians have wet skin. Australia has the strangest mammals of all: some carry babies in a pouch, and two kinds lay eggs!',
  lesson:'Kangaroos and koalas are marsupials: their tiny babies grow in a pouch. The platypus and echidna are monotremes, mammals that lay eggs. Knowing which group an animal belongs to tells you how it lives and what it needs.',
  m:[{t:'photo',n:5,w:{grp:'mammal'},txt:'Photograph 5 mammals'},{t:'photo',n:5,w:{grp:'reptile'},txt:'Photograph 5 reptiles'},{t:'photo',n:4,w:{grp:'bird'},txt:'Photograph 4 birds'},{t:'groups',n:4,txt:'Bring home animals from 4 different groups'},{t:'quiz',n:6,txt:'Pass 6 animal quizzes'}]},
 {id:'poles',icon:'🐧',title:'Life in the Cold',theme:'Built for the job',
  intro:'The top and bottom of the world are freezing. Animals here have special tricks called adaptations: thick fat called blubber, two layers of fur, feathers like a sleeping bag, and white coats to hide in the snow.',
  lesson:'Polar bears live in the Arctic at the top of the world. Penguins live far away in the south, so they never meet! Both need sea ice. As the world warms the ice melts, which is why saving energy at home helps animals here.',
  m:[{t:'photo',n:4,w:{grp:'bird'},txt:'Photograph 4 birds'},{t:'photo',n:4,w:{grp:'mammal'},txt:'Photograph 4 mammals'},{t:'photo',n:3,w:{diet:'fish'},txt:'Photograph 3 fish eaters'},{t:'catch',n:6,txt:'Bring 6 different animals home'},{t:'quiz',n:5,txt:'Pass 5 animal quizzes'}]},
 {id:'ocean',icon:'🐋',title:'The Deep Blue',theme:'The biggest food web',
  intro:'Most of our planet is sea. Ocean food chains start with plankton: living things too small to see. Tiny shrimps eat plankton, fish eat the shrimps, and so on, all the way up to sharks. And the biggest animal of all eats the smallest food!',
  lesson:'Blue whales, the biggest animals that ever lived, eat tiny krill. Corals, crabs, jellyfish and starfish have no backbone: they are invertebrates. Keeping plastic out of the sea keeps the whole food web healthy.',
  m:[{t:'photo',n:3,w:{diet:'plankton'},txt:'Photograph 3 plankton eaters'},{t:'photo',n:6,w:{grp:'fish'},txt:'Photograph 6 fish'},{t:'photo',n:5,w:{grp:'invertebrate'},txt:'Photograph 5 animals with no backbone'},{t:'catch',n:10,txt:'Bring 10 different sea animals home'},{t:'quiz',n:6,txt:'Pass 6 animal quizzes'}]},
 {id:'dino',icon:'🦖',title:'Lost Worlds',theme:'Fossils and extinction',
  intro:'Dinosaurs ruled the Earth for 165 million years. We know them from fossils: bones and footprints that turned to stone. Here they live again. Study them well, because extinct means gone for ever.',
  lesson:'Most dinosaurs died out 66 million years ago when a giant rock from space hit the Earth. One group survived: birds are living dinosaurs! Extinction still happens today, but this time people can choose to stop it.',
  m:[{t:'photo',n:5,w:{grp:'dinosaur'},txt:'Photograph 5 dinosaurs'},{t:'photo',n:2,w:{grp:'pterosaur'},txt:'Photograph 2 flying reptiles'},{t:'photo',n:3,w:{grp:['prehistoric mammal','prehistoric reptile','prehistoric bird','prehistoric fish','prehistoric amphibian','prehistoric invertebrate']},txt:'Photograph 3 other ancient animals'},{t:'catch',n:8,txt:'Bring 8 different ancient animals home'},{t:'quiz',n:6,txt:'Pass 6 animal quizzes'}]},
 {id:'world',icon:'🌍',title:'Guardian of the Wild',theme:'Giving back',
  intro:'The best zoos do more than show animals. They teach people, protect rare animals and send them back to the wild. When you have two or more of a threatened animal, open its page in your Field Guide and release one back to the wild.',
  lesson:'You have travelled the whole world, learned how animals live and helped rare ones return home. That is exactly what real conservation rangers do. The wild is a little safer because of you. Thank you, Guardian!',
  m:[{t:'chapters',n:9,txt:'Finish all 9 chapters around the world'},{t:'photo',n:150,txt:'Photograph 150 different animals'},{t:'quiz',n:60,txt:'Pass 60 animal quizzes'},{t:'catch',n:10,w:{threat:1},txt:'Rescue 10 animals that are in danger'},{t:'wild',n:5,txt:'Release 5 threatened animals back to the wild'}]}];
const DIET_ANS={plants:'🌿 Plants',meat:'🥩 Other animals',both:'🍽️ Plants and animals',insects:'🐜 Insects and other minibeasts',fish:'🐟 Fish',carrion:'🦴 Animals that have already died',plankton:'💧 Tiny plankton in the water',nectar:'🌸 Sweet nectar from flowers'};
const DIET_WRONG={plants:['meat','fish','insects'],meat:['plants','nectar','plankton'],both:['plankton','nectar','carrion'],insects:['plants','plankton','carrion'],fish:['plants','nectar','insects'],carrion:['plants','nectar','plankton'],plankton:['nectar','carrion','insects'],nectar:['meat','fish','carrion']};
const DIET_SAY={plants:'eats plants',meat:'eats other animals',both:'eats plants and animals',insects:'eats insects and other minibeasts',fish:'eats fish',carrion:'eats animals that have already died',plankton:'eats tiny plankton',nectar:'drinks nectar from flowers'};

const R={modal:false,open:false};
const inf=k=>SP[k]&&SP[k].def.info,has=(k,b)=>!!((S.fg[k]||0)&b),real=k=>SP[k]&&SP[k].cont!=='mix';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rankOf=(xp=S.xp)=>{let i=0;while(i<RANKS.length-1&&xp>=RANKS[i+1][0])i++;return i};
const keyCache={};
function keysOf(id){if(!keyCache[id])keyCache[id]=Object.keys(SP).filter(k=>real(k)&&(id==='world'||SP[k].cont===id));return keyCache[id]}
function match(i,w){if(!w)return true;if(!i)return false;
  if(w.grp&&!(Array.isArray(w.grp)?w.grp.includes(i.grp):w.grp===i.grp))return false;
  if(w.diet&&w.diet!==i.diet)return false;if(w.threat&&!THREAT.includes(i.st))return false;return true}
function prog(ch,m){
  if(m.t==='chapters')return CHAPTERS.filter(c=>c.id!=='world'&&done(c)).length;
  if(m.t==='groups'){const s=new Set();for(const k of keysOf(ch.id))if(S.dex[k]&&inf(k))s.add(inf(k).grp);return s.size}
  let n=0;for(const k of keysOf(ch.id)){if(m.w&&!match(inf(k),m.w))continue;
    if(m.t==='photo'?has(k,PHOTO):m.t==='catch'?S.dex[k]:m.t==='quiz'?has(k,QUIZ):m.t==='wild'?has(k,WILD):has(k,SPOT)||S.dex[k])n++}
  return n}
const claimed=(ch,i)=>!!((S.ch[ch.id]||0)&(1<<i)),done=ch=>ch.m.every((m,i)=>claimed(ch,i));
// the chapter to work on next: the one for the place you are in, or the first one not finished
function current(id){return CHAPTERS.find(c=>c.id===id&&!done(c))||CHAPTERS.find(c=>!done(c))||CHAPTERS[CHAPTERS.length-1]}

/* ---------- little messages that wait their turn ---------- */
const queue=[];let qBusy=false;
function note(msg,ms=4200){queue.push([msg,ms]);if(!qBusy)pump()}
function pump(){const n=queue.shift();if(!n){qBusy=false;return}qBusy=true;toast(n[0],n[1]);setTimeout(pump,n[1]+250)}

function addXP(n){const r0=rankOf();S.xp+=n;const r1=rankOf();
  if(r1>r0&&!R.quiet)setTimeout(()=>bigAlert(RANKS[r1][2],'New rank: '+RANKS[r1][1]+'!','You earned <b>'+S.xp.toLocaleString()+'</b> ranger points. Higher ranks earn more coins and meet more new animals on every trip.',9000),900);
  bar()}
function mark(k,b){if(!real(k)||has(k,b))return false;S.fg[k]=(S.fg[k]||0)|b;return true}
// look for finished missions and chapters
function check(){let any=false;
  for(const ch of CHAPTERS){const was=done(ch);
    ch.m.forEach((m,i)=>{if(!claimed(ch,i)&&prog(ch,m)>=m.n){S.ch[ch.id]=(S.ch[ch.id]||0)|(1<<i);S.coins+=200;any=true;addXP(XP.mission);
      if(!R.quiet)note('✅ Mission complete: '+m.txt+' · +200 🪙',4600)}});
    if(!was&&done(ch)){S.coins+=1000;addXP(XP.chapter);any=true;
      if(!R.quiet)setTimeout(()=>bigAlert('🏅','Chapter complete: '+ch.title,'<b>🦉 Professor Hoot says:</b> '+esc(ch.lesson)+'<br><b>+1,000 🪙</b>',20000),1500)}}
  if(any){save();if(typeof coins==='function')coins()}tracker();return any}

function init(){
  S.fg=S.fg||{};S.ch=S.ch||{};
  R.quiet=true;
  if(S.xp==null){S.xp=0;for(const k in S.dex)if(real(k)){S.fg[k]=(S.fg[k]||0)|SPOT;S.xp+=XP.catch}} // older saved games get points for the animals they already have
  check();R.quiet=false;build();bar();
  if(!S.rgIntro){S.rgIntro=1;save();setTimeout(()=>{if(curView==='map')show('journey')},500)}
}

/* ---------- things that happen out on safari ---------- */
function spot(sp){if(mark(sp.k,SPOT)){addXP(XP.spot);save()}}
function tagHint(sp){return real(sp.k)&&!has(sp.k,PHOTO)?' <b class="rgNew">📷 new</b>':''}
function photo(){
  if(typeof world==='undefined'||!world||curView!=='drive')return;
  const t=world.target;flash();
  if(!t||t.dist>(gear('lens')?160:80)){toast(t?'📷 Too far away. Get a little closer!':'📷 Point your camera at an animal first.');return}
  const sp=t.a.sp;if(!real(sp.k)){toast('📷 Lovely photo of your '+sp.n+'!');return}
  mark(sp.k,SPOT);
  if(mark(sp.k,PHOTO)){const c=5*sp.r;S.coins+=c;addXP(XP.photo);save();if(typeof coins==='function')coins();card(sp.k,'📷 New photo for your Field Guide! +'+c+' 🪙');check()}
  else card(sp.k,'📷 Already in your Field Guide')}
function flash(){let f=document.getElementById('rgFlash');if(!f){f=document.createElement('div');f.id='rgFlash';document.body.appendChild(f)}f.classList.remove('go');void f.offsetWidth;f.classList.add('go')}
let fresh=[];
function caught(k,first){if(!real(k))return;mark(k,SPOT);if(first){addXP(XP.catch);fresh.push(k)}}
// after the cages are loaded: a quick quiz about the most special new animal
function afterCatch(){const list=fresh.filter(k=>inf(k)&&!has(k,QUIZ)).sort((a,b)=>SP[b].r-SP[a].r);fresh=[];check();save();
  if(list.length&&Date.now()-(R.lastQuiz||0)>45000){R.lastQuiz=Date.now();setTimeout(()=>quiz(list[0]),1400)}}
function coinBonus(){return 1+rankOf()*.1}
// which of the extra animals come on this trip: animals the missions need first, then a mix of every group
function pickTrip(c,ex,n){n+=rankOf()*2;const ch=CHAPTERS.find(x=>x.id===c.id),want=[],rest=[];
  const needs=ch?ch.m.filter((m,i)=>!claimed(ch,i)&&m.w):[];
  for(const k of ex)(needs.some(m=>match(inf(k),m.w))&&want.length<Math.ceil(n*.45)?want:rest).push(k);
  const by={};for(const k of rest){const g=inf(k)?inf(k).grp:'x';(by[g]=by[g]||[]).push(k)}
  const out=want.slice(),gs=Object.keys(by);let go=true;
  while(out.length<n&&go){go=false;for(const g of gs){const k=by[g].shift();if(k){out.push(k);go=true;if(out.length>=n)break}}}
  return out}

/* ---------- the fact card that pops up after a photo ---------- */
function badges(k,full){const i=inf(k);if(!i)return'';const g=ENC_GROUP[i.grp]||['🐾',i.grp],d=ENC_DIET[i.diet],s=ENC_STATUS[i.st];
  return`<span class="rgB">${g[0]} ${g[1]}</span>`+(full&&d?`<span class="rgB">${d[0]} ${d[1]}</span>`:'')+(full&&s?`<span class="rgB" style="background:${s[1]};color:#fff">${s[0]}</span>`:'')}
function card(k,head){const sp=SP[k],i=inf(k);let el=document.getElementById('rgCard');
  if(!el){el=document.createElement('div');el.id='rgCard';document.body.appendChild(el);el.onclick=()=>el.hidden=true}
  el.innerHTML=`<div class="rgHead">${esc(head)}</div><div class="rgRow"><span class="rgEm">${sp.e}</span><div><b>${esc(sp.n)}</b>${i?`<i>${esc(i.sci)}</i>`:''}</div></div>
    <div>${badges(k,true)}</div>${i?`<p>📏 ${esc(i.size)} · 🗺️ ${esc(i.where)}</p><p class="rgFact">💡 ${esc(i.fact)}</p>`:'<p class="rgFact">💡 A one-of-a-kind animal. There is nothing else like it!</p>'}`;
  el.hidden=false;clearTimeout(el.t);el.t=setTimeout(()=>el.hidden=true,11000)}

/* ---------- quiz ---------- */
function makeQuiz(k){const sp=SP[k],i=inf(k);if(!i)return null;const qs=[],pick=(a,n)=>a.slice().sort(()=>Math.random()-.5).slice(0,n);
  if(DIET_ANS[i.diet])qs.push({q:'What does the '+sp.n+' mostly eat?',right:DIET_ANS[i.diet],wrong:pick(DIET_WRONG[i.diet],2).map(d=>DIET_ANS[d]),why:'The '+sp.n+' '+DIET_SAY[i.diet]+'.'});
  if(ENC_GROUP[i.grp]){const lab=g=>ENC_GROUP[g][0]+' '+ENC_GROUP[g][1],pool=(MAIN.includes(i.grp)?MAIN:Object.keys(ENC_GROUP).filter(g=>!MAIN.includes(g))).filter(g=>g!==i.grp&&ENC_GROUP[g][1]!==ENC_GROUP[i.grp][1]);
    qs.push({q:'What kind of animal is the '+sp.n+'?',right:lab(i.grp),wrong:pick(pool,2).map(lab),why:'The '+sp.n+' is '+(/^[aeiou]/i.test(ENC_GROUP[i.grp][1])?'an ':'a ')+ENC_GROUP[i.grp][1].toLowerCase()+'.'})}
  const st={LC:0,NT:0,VU:1,EN:1,CR:1,EW:1,EX:2,PRE:2}[i.st],SA=['🟢 Doing fine','🟠 In danger, it needs our help','⚫ Extinct, none are left alive'];
  if(st!=null)qs.push({q:'How is the '+sp.n+' doing in the wild today?',right:SA[st],wrong:SA.filter((x,j)=>j!==st),why:['Good news: there are still plenty of them.','It is in danger. Rangers and zoos are working to save it.','Sadly it is extinct. We only know it from '+(i.st==='PRE'?'fossils':'old stories, pictures and museums')+'.'][st]});
  const q=qs[Math.floor(Math.random()*qs.length)];q.opts=[q.right].concat(q.wrong).sort(()=>Math.random()-.5);return q}
function quiz(k,after){const q=makeQuiz(k);if(!q)return;const sp=SP[k],i=inf(k);
  let el=document.getElementById('rgQuiz');if(!el){el=document.createElement('div');el.id='rgQuiz';el.className='rgOver';document.body.appendChild(el)}
  R.modal=true;el.hidden=false;
  el.innerHTML=`<div class="rgBox"><div class="rgQh">🎓 Ranger quiz</div><div class="rgEm big">${sp.e}</div><h2>${esc(q.q)}</h2><div class="rgOpts">${q.opts.map((o,j)=>`<button data-j="${j}"><kbd>${j+1}</kbd> ${esc(o)}</button>`).join('')}</div><div class="rgAns" hidden></div></div>`;
  const ans=j=>{if(el.dataset.done)return;el.dataset.done=1;const ok=q.opts[j]===q.right;
    el.querySelectorAll('.rgOpts button').forEach((b,n)=>{b.disabled=true;b.classList.add(q.opts[n]===q.right?'ok':n===j?'bad':'dim')});
    let extra='';if(ok&&mark(k,QUIZ)){S.coins+=20;addXP(XP.quiz);extra=' +20 🪙';save();if(typeof coins==='function')coins()}
    const a=el.querySelector('.rgAns');a.hidden=false;
    a.innerHTML=`<b>${ok?'✅ Correct!'+extra:'❌ Not quite.'}</b> ${esc(q.why)}<p class="rgFact">💡 ${esc(i.fact)}</p><button class="act green">${ok?'Continue':'OK, I will remember that'}</button>`;
    a.querySelector('button').onclick=close};
  const close=()=>{el.hidden=true;delete el.dataset.done;R.modal=R.open;R.quizKey=null;check();if(after)after()};
  delete el.dataset.done;R.quizKey=ans;el.querySelector('.rgOpts').onclick=e=>{const b=e.target.closest('button');if(b)ans(+b.dataset.j)}}

/* ---------- sending a threatened animal back to the wild ---------- */
function ownedIn(k){let n=0;for(const a of S.areas)n+=a.animals.filter(x=>x.k===k).length+(a.barn||[]).filter(x=>x.k===k).length;return n}
function rewild(k){const i=inf(k);if(!i||!THREAT.includes(i.st)||ownedIn(k)<2)return;
  for(const a of S.areas){for(const list of[a.barn||[],a.animals]){const j=list.findIndex(x=>x.k===k);if(j>=0){list.splice(j,1);
    const first=mark(k,WILD);addXP(first?XP.wild:20);save();
    try{if(curView==='zoo'&&typeof syncZooAnimals==='function'){syncZooAnimals();renderZooUI()}}catch(e){}
    bigAlert('🌍',SP[k].n+' is going home!','You sent a '+esc(SP[k].n)+' back to the wild in '+esc(i.where)+'. There is now one more of these rare animals living free. <b>+'+(first?XP.wild:20)+' ranger points</b>',10000);
    check();entry(k);return}}}}

/* ---------- the Field Guide and Journey screens ---------- */
let ui=null,tab='journey',region='africa',grp='all',find='';
function build(){
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  ui=document.createElement('div');ui.id='rgUI';ui.className='rgOver';ui.hidden=true;document.body.appendChild(ui);
  ui.addEventListener('click',onClick);ui.addEventListener('input',e=>{if(e.target.id==='rgFind'){find=e.target.value.toLowerCase();grid()}});
  // while a ranger screen is open the game keys are switched off, and Escape closes the screen
  addEventListener('keydown',e=>{const qz=document.getElementById('rgQuiz');
    if(qz&&!qz.hidden){if(R.quizKey&&/^(Digit|Numpad)[123]$/.test(e.code))R.quizKey(+e.code.slice(-1)-1);e.stopImmediatePropagation();return}
    if(R.open){if(e.code==='Escape'){const en=document.getElementById('rgEntry');if(en&&!en.hidden)en.hidden=true;else hide()}e.stopImmediatePropagation();return}
    if(e.code==='KeyC'&&curView==='drive'&&!e.repeat&&!R.modal){photo();e.stopImmediatePropagation()}},true);
  // buttons on the map, on safari and in the zoo
  const mapTop=document.querySelector('#conts');if(mapTop){const b=document.createElement('div');b.id='rgBar';mapTop.parentNode.insertBefore(b,mapTop);b.addEventListener('click',onClick)}
  const acts=document.querySelector('#drive .acts');if(acts){const b=document.createElement('button');b.className='act';b.id='photoBtn';b.style.cssText='background:#6a4ab8;box-shadow:0 5px 0 #3a2470';b.innerHTML='📷 PHOTO<small>C</small>';b.onclick=photo;
    // the top row: choose your riding animal, next to the camera
    const c=document.createElement('button');c.className='act';c.id='ridePick';c.style.cssText='background:#b8741a;box-shadow:0 5px 0 #6e430c;font-size:15px';c.textContent='🐾 CHOOSE ANIMAL TO RIDE';c.onclick=()=>{if(typeof ridePicker==='function')ridePicker()};
    const row=document.createElement('div');row.id='topActs';row.style.cssText='display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap-reverse';row.appendChild(c);row.appendChild(b);acts.insertBefore(row,acts.firstChild)}
  for(const sel of['#drive .hud','#zoo .hud']){const h=document.querySelector(sel);if(h){const b=document.createElement('button');b.className='btn dark';b.textContent='📖 Field Guide';b.onclick=()=>show('guide');h.insertBefore(b,h.children[1]||null)}}
  const dr=document.querySelector('#drive');if(dr){const t=document.createElement('div');t.id='rgTrack';t.onclick=()=>show('journey');dr.appendChild(t)}
}
function bar(){const b=document.getElementById('rgBar');if(!b)return;const r=rankOf(),lo=RANKS[r][0],hi=RANKS[r+1]?RANKS[r+1][0]:null,ch=current();
  b.innerHTML=`<div class="rgRank"><span class="rgEm">${RANKS[r][2]}</span><div><b>${RANKS[r][1]}</b><div class="rgXp"><i style="width:${hi?Math.min(100,(S.xp-lo)/(hi-lo)*100):100}%"></i></div><small>${S.xp.toLocaleString()} ranger points${hi?' · '+(hi-S.xp).toLocaleString()+' to '+RANKS[r+1][1]:''}</small></div></div>
    <div class="rgNext"><small>🧭 Next mission · ${esc(ch.title)}</small><b>${esc(nextTxt(ch))}</b></div>
    <button class="btn" data-tab="journey" style="background:#2f7a4a;color:#fff">🧭 My Journey</button><button class="btn" data-tab="guide" style="background:#8a5a1a;color:#fff">📖 Field Guide</button>`}
function nextTxt(ch){const i=ch.m.findIndex((m,j)=>!claimed(ch,j));if(i<0)return'All done here! 🏅';const m=ch.m[i];return m.txt+' · '+Math.min(m.n,prog(ch,m))+'/'+m.n}
function tracker(){const t=document.getElementById('rgTrack');if(!t)return;const id=typeof world!=='undefined'&&world&&world.c&&!world.zoo?world.c.id:null,ch=current(id);t.innerHTML='🧭 '+esc(nextTxt(ch))}
function cardLine(c){const ch=CHAPTERS.find(x=>x.id===c.id);if(!ch)return'';const n=ch.m.filter((m,i)=>claimed(ch,i)).length;
  return`<div style="font-size:12px;font-weight:800;margin-top:3px">${n===ch.m.length?'🏅':'🧭'} ${esc(ch.title)} · ${n}/${ch.m.length} missions</div>`}
function show(t){tab=t||tab;if(typeof world!=='undefined'&&world&&world.c&&!world.zoo&&CHAPTERS.some(c=>c.id===world.c.id))region=world.c.id;R.open=R.modal=true;ui.hidden=false;draw()}
function hide(){if(!ui)return;ui.hidden=true;R.open=false;R.modal=false;bar();if(curView==='map'&&typeof renderMap==='function')renderMap()}
function draw(){const r=rankOf();
  ui.innerHTML=`<div class="rgPage"><div class="rgTop"><span class="rgEm">${RANKS[r][2]}</span><div class="rgWho"><b>${RANKS[r][1]}</b><small>${S.xp.toLocaleString()} ranger points</small></div>
    <div class="rgTabs"><button data-tab="journey" class="${tab==='journey'?'on':''}">🧭 My Journey</button><button data-tab="guide" class="${tab==='guide'?'on':''}">📖 Field Guide</button></div><button class="rgX" data-close="1" aria-label="Close">×</button></div>
    <div class="rgBody" id="rgBody"></div></div><div id="rgEntry" class="rgOver" hidden></div>`;
  if(tab==='journey')journey();else guide()}
function journey(){const cur=current();
  document.getElementById('rgBody').innerHTML=`<div class="rgHoot"><span class="rgEm big">🦉</span><div><b>Professor Hoot says:</b> Welcome, Ranger! Travel the world, <b>📷 photograph</b> animals to learn about them, <b>🥅 bring them home</b> to your zoo, pass <b>🎓 quizzes</b> and finish the missions in every chapter. Rare animals can go <b>🌍 back to the wild</b>.</div></div>`+
   CHAPTERS.map((ch,n)=>{const d=done(ch),c=CONT.find(x=>x.id===ch.id);
    return`<div class="rgCh ${d?'done':''} ${ch===cur?'cur':''}"><div class="rgChH"><span class="rgEm">${ch.icon}</span><div><small>Chapter ${n+1} · ${c?esc(c.name.replace(/^\S+ /,m=>/[A-Za-z]/.test(m)?m:'')):'All around the world'} · ${esc(ch.theme)}</small><h3>${esc(ch.title)} ${d?'🏅':''}</h3></div>${c?`<button class="btn" data-go="${ch.id}">🚙 Go there</button>`:''}</div>
      <p>${esc(d?ch.lesson:ch.intro)}</p><ul>${ch.m.map((m,i)=>{const p=Math.min(m.n,prog(ch,m)),ok=claimed(ch,i);return`<li class="${ok?'ok':''}"><span>${ok?'✅':'⬜'} ${esc(m.txt)}</span><span class="rgP"><i style="width:${p/m.n*100}%"></i></span><b>${p}/${m.n}</b></li>`}).join('')}</ul></div>`}).join('')}
function guide(){const ids=CONT.map(c=>c.id);if(!ids.includes(region))region=ids[0];
  document.getElementById('rgBody').innerHTML=`<div class="rgChips" id="rgReg">${CONT.map(c=>`<button data-reg="${c.id}" class="${c.id===region?'on':''}">${esc(c.name)}</button>`).join('')}</div>
    <div class="rgChips" id="rgGrp"></div><div class="rgTools"><input id="rgFind" placeholder="🔎 Find an animal…" value="${esc(find)}"><span id="rgCount"></span></div><div class="rgGrid" id="rgGrid"></div>`;
  grid()}
function grid(){const keys=keysOf(region).filter(k=>!SP[k].def.gone||S.dex[k]),groups=[...new Set(keys.map(k=>inf(k)?inf(k).grp:'other'))];
  if(grp!=='all'&&grp!=='danger'&&!groups.includes(grp))grp='all';
  document.getElementById('rgGrp').innerHTML=[['all','🌐 All']].concat(groups.map(g=>[g,ENC_GROUP[g]?ENC_GROUP[g][0]+' '+ENC_GROUP[g][1]+(/fish$/i.test(ENC_GROUP[g][1])?'':'s'):'✨ Special'])).concat([['danger','🟠 In danger']]).map(([g,l])=>`<button data-grp="${g}" class="${g===grp?'on':''}">${l}</button>`).join('');
  const list=keys.filter(k=>{const i=inf(k);if(grp==='danger'?!(i&&THREAT.includes(i.st)):grp!=='all'&&(i?i.grp:'other')!==grp)return false;return!find||SP[k].n.toLowerCase().includes(find)});
  const cnt=b=>keys.filter(k=>b?has(k,b):S.dex[k]).length;
  document.getElementById('rgCount').innerHTML=`👀 ${keys.filter(k=>has(k,SPOT)||S.dex[k]).length} seen · 📷 ${cnt(PHOTO)} photos · 🥅 ${cnt(0)} caught · 🎓 ${cnt(QUIZ)} quizzes · of <b>${keys.length}</b> animals`;
  document.getElementById('rgGrid').innerHTML=list.map(k=>{const sp=SP[k],seen=has(k,SPOT)||S.dex[k];
    return`<button class="rgT r${sp.r} ${seen?'':'un'}" data-k="${k}"><span class="e">${seen?sp.e:'❔'}</span><span class="n">${esc(sp.n)}</span><span class="s">${has(k,PHOTO)?'📷':''}${S.dex[k]?'🥅':''}${has(k,QUIZ)?'🎓':''}${has(k,WILD)?'🌍':''}</span></button>`}).join('')||'<p style="padding:20px">No animals match.</p>'}
function entry(k){const sp=SP[k],i=inf(k),el=document.getElementById('rgEntry'),seen=has(k,SPOT)||S.dex[k],know=has(k,PHOTO)||S.dex[k],c=CONT.find(x=>x.id===sp.cont),own=ownedIn(k);
  const stamp=(on,ic,t)=>`<span class="rgSt ${on?'on':''}">${ic}<small>${t}</small></span>`;
  el.hidden=false;
  el.innerHTML=`<div class="rgBox wide"><button class="rgX" data-entryclose="1" aria-label="Close">×</button>
    <div class="rgEnt"><div class="rgPic" id="rgPic"><span class="rgEm big">${seen?sp.e:'❔'}</span></div>
    <div class="rgInfo"><h2>${esc(sp.n)}</h2>${i?`<i>${esc(i.sci)}</i>`:''}<div>${badges(k,know)}<span class="rgB">${['','⚪ Common','🟠 Rare','🟡 Super rare'][sp.r]}</span></div>
      <div class="rgStamps">${stamp(seen,'👀','Seen')}${stamp(has(k,PHOTO),'📷','Photo')}${stamp(S.dex[k],'🥅','Caught')}${stamp(has(k,QUIZ),'🎓','Quiz')}${i&&THREAT.includes(i.st)?stamp(has(k,WILD),'🌍','Set free'):''}</div>
      ${!i?'<p class="rgFact">💡 A one-of-a-kind animal. There is nothing else like it!</p>':know?`<p>📏 <b>Size:</b> ${esc(i.size)}</p><p>🗺️ <b>Lives in:</b> ${esc(i.where)}</p><p>${ENC_DIET[i.diet]?ENC_DIET[i.diet][0]:''} <b>Food:</b> The ${esc(sp.n)} ${DIET_SAY[i.diet]||''}.</p><p class="rgFact">💡 ${esc(i.fact)}</p>`
        :`<p>🗺️ <b>Lives in:</b> ${esc(i.where)}</p><p class="rgLock">🔒 ${seen?'Take its <b>📷 photo</b> or bring it home to unlock its facts.':'You have not seen this animal yet. Look for it in <b>'+esc(c?c.name:'the wild')+'</b>. Different animals come out on every trip!'}</p>`}
      ${sp.def.gone?`<p class="rgLock">ℹ️ This one no longer appears in the wild here: ${esc(sp.def.goneWhy||'')}.</p>`:''}
      <div class="rgBtns">${i&&know&&!has(k,QUIZ)?`<button class="act green" data-quiz="${k}">🎓 Quiz me</button>`:''}${i&&THREAT.includes(i.st)&&own>=2?`<button class="act" data-wild="${k}" style="background:#2f7a4a">🌍 Release one to the wild</button>`:i&&THREAT.includes(i.st)&&S.dex[k]?`<small>🌍 When 2 or more live in your zoo you can release one back to the wild (you have ${own}).</small>`:''}</div>
    </div></div></div>`;
  if(seen)setTimeout(()=>{const u=portrait(k),p=document.getElementById('rgPic');if(u&&p&&!el.hidden)p.innerHTML='<img alt="" src="'+u+'">'},30)}
function onClick(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.close)hide();else if(d.entryclose)document.getElementById('rgEntry').hidden=true;
  else if(d.tab){if(R.open){tab=d.tab;draw()}else show(d.tab)}
  else if(d.reg){region=d.reg;grp='all';guide()}else if(d.grp){grp=d.grp;grid()}
  else if(d.k)entry(d.k);else if(d.quiz)quiz(d.quiz,()=>{R.modal=R.open;if(R.open){entry(d.quiz);grid()}});else if(d.wild)rewild(d.wild);
  else if(d.go){hide();const c=CONT.find(x=>x.id===d.go);if(c&&typeof startSafari==='function')startSafari(c)}}

/* ---------- a 3D picture of an animal for its Field Guide page ---------- */
let pr=null;const pics=new Map();
function portrait(k){if(pics.has(k))return pics.get(k);
  try{if(!pr){const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(360,300);r.outputEncoding=T.sRGBEncoding;
      const sc=new T.Scene();sc.add(new T.HemisphereLight('#ffffff','#8a7a5a',1.15));const dl=new T.DirectionalLight('#fff4e0',1.5);dl.position.set(3,6,5);sc.add(dl);
      const cam=new T.PerspectiveCamera(30,360/300,.05,200);pr={r,sc,cam,g:new T.Group()};sc.add(pr.g)}
    const a=ANIMALS.make(SP[k]);a.g.rotation.y=-.75;try{ANIMALS.animate(a,.016,0,1,{})}catch(e){}
    a.g.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(a.g),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3()),rad=Math.max(sz.x,sz.y*1.15,sz.z*.7)||1;
    pr.g.add(a.g);pr.cam.position.set(c.x,c.y+rad*.25,c.z+rad*2.25);pr.cam.lookAt(c.x,c.y,c.z);pr.r.render(pr.sc,pr.cam);pr.g.remove(a.g);
    const u=pr.r.domElement.toDataURL('image/png');if(pics.size>80)pics.delete(pics.keys().next().value);pics.set(k,u);return u}catch(e){return null}}

const CSS=`
.rgOver{position:fixed;inset:0;z-index:70;background:rgba(18,26,20,.72);display:grid;place-items:center;font-family:inherit;color:#2a2418}
.rgOver[hidden],#rgCard[hidden]{display:none}
.rgPage{width:min(1180px,96vw);height:min(92vh,900px);background:#fbf2dc;border-radius:22px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.rgTop{display:flex;align-items:center;gap:12px;padding:12px 16px;background:#2f5a3a;color:#fff}
.rgWho b{display:block;font-size:18px}.rgWho small{opacity:.85}
.rgTabs{display:flex;gap:8px;margin-left:auto}.rgTabs button{border:0;border-radius:14px;padding:10px 16px;font:inherit;font-weight:800;font-size:16px;background:#ffffff22;color:#fff;cursor:pointer}.rgTabs button.on{background:#ffd76a;color:#2a2418}
.rgX{border:0;background:#00000030;color:inherit;width:40px;height:40px;border-radius:50%;font-size:24px;font-weight:800;cursor:pointer;flex:none}
.rgBody{overflow:auto;padding:14px 16px 24px;flex:1}
.rgEm{font-size:34px;line-height:1}.rgEm.big{font-size:64px}
.rgHoot{display:flex;gap:12px;align-items:center;background:#fff;border-radius:16px;padding:10px 14px;margin-bottom:12px;font-size:15px}
.rgCh{background:#fff;border-radius:18px;padding:12px 16px;margin-bottom:12px;border:3px solid transparent}.rgCh.cur{border-color:#ffb62a}.rgCh.done{background:#eef8e6}
.rgChH{display:flex;gap:12px;align-items:center}.rgChH h3{margin:0;font-size:20px}.rgChH small{font-weight:700;color:#7a6a4a}.rgChH .btn{margin-left:auto}
.rgCh p{margin:8px 0;font-size:15px;line-height:1.4}.rgCh ul{list-style:none;margin:0;padding:0;display:grid;gap:5px}
.rgCh li{display:grid;grid-template-columns:1fr 120px 54px;gap:10px;align-items:center;font-weight:700;font-size:15px}.rgCh li.ok{color:#2f7a4a}.rgCh li b{text-align:right}
.rgP,.rgXp{display:block;height:10px;border-radius:6px;background:#e6dcc2;overflow:hidden}.rgP i,.rgXp i{display:block;height:100%;background:#3aa85a;border-radius:6px}
.rgChips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.rgChips button{border:2px solid #c8b88a;background:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;color:#2a2418}.rgChips button.on{background:#2f5a3a;border-color:#2f5a3a;color:#fff}
.rgTools{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:10px;font-size:14px;font-weight:700}.rgTools input{font:inherit;font-size:16px;padding:8px 12px;border-radius:12px;border:2px solid #c8b88a;min-width:220px}
.rgGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.rgT{position:relative;border:2px solid #d8caa0;background:#fff;border-radius:14px;padding:8px 4px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;cursor:pointer;color:#2a2418;min-height:96px}
.rgT .e{font-size:30px;line-height:1.1}.rgT .n{font-size:12px;font-weight:800;line-height:1.15;text-align:center}.rgT .s{font-size:11px;min-height:14px}
.rgT.un{background:#efe6cc;border-style:dashed}.rgT.un .n{color:#8a7a5a}.rgT.r3{border-color:#e0b020}.rgT.r2{border-color:#d88a4a}
.rgBox{position:relative;background:#fbf2dc;border-radius:22px;padding:18px 22px;width:min(560px,94vw);max-height:92vh;overflow:auto;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}.rgBox.wide{width:min(860px,96vw);text-align:left}
.rgBox .rgX{position:absolute;right:10px;top:10px}.rgBox input{box-sizing:border-box;max-width:100%}.rgBox h2{margin:6px 0 4px;font-size:24px}
.rgQh{font-weight:800;color:#2f5a3a}.rgOpts{display:grid;gap:8px;margin:14px 0}
.rgOpts button{border:3px solid #b8741a;background:#fff;border-radius:14px;padding:12px 14px;font:inherit;font-weight:800;font-size:18px;cursor:pointer;text-align:left;color:#2a2418}
.rgOpts kbd{display:inline-block;background:#eee2c0;border-radius:6px;padding:0 7px;margin-right:6px;font:inherit}
.rgOpts button.ok{background:#c8f0c0;border-color:#2f8a3a}.rgOpts button.bad{background:#f8c8c0;border-color:#c83a2a}.rgOpts button.dim{opacity:.55}
.rgAns{font-size:16px;line-height:1.4}.rgAns .act{margin-top:8px}
.rgFact{background:#fff6c8;border-radius:12px;padding:8px 12px;font-size:15px;line-height:1.4;margin:8px 0}.rgLock{background:#e8e0c8;border-radius:12px;padding:8px 12px;font-size:15px}
.rgB{display:inline-block;background:#e6dcc2;border-radius:999px;padding:3px 10px;margin:3px 4px 3px 0;font-size:13px;font-weight:800}
.rgEnt{display:grid;grid-template-columns:minmax(200px,340px) 1fr;gap:18px;align-items:start}@media(max-width:700px){.rgEnt{grid-template-columns:1fr}.rgCh li{grid-template-columns:1fr 60px 48px}.rgTabs button{padding:8px 10px;font-size:14px}}
.rgPic{background:linear-gradient(180deg,#bfe3f5,#e8f4d8 70%,#cfe0a8);border-radius:18px;aspect-ratio:6/5;display:grid;place-items:center;overflow:hidden}.rgPic img{width:100%;height:100%;object-fit:contain}
.rgInfo i{display:block;color:#7a6a4a;margin-bottom:4px}.rgInfo p{margin:6px 0;font-size:15px;line-height:1.4}
.rgStamps{display:flex;gap:8px;margin:8px 0;flex-wrap:wrap}.rgSt{display:flex;flex-direction:column;align-items:center;font-size:24px;width:58px;padding:5px 0;border-radius:12px;background:#e8e0c8;filter:grayscale(1);opacity:.45}.rgSt.on{filter:none;opacity:1;background:#fff}.rgSt small{font-size:11px;font-weight:800}
.rgBtns{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px}
#rgBar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:#ffffffd0;border-radius:18px;padding:10px 14px;margin:10px 0;color:#2a2418}
.rgRank{display:flex;gap:10px;align-items:center;min-width:240px}.rgRank b{font-size:17px}.rgRank small{font-weight:700;font-size:12px}.rgXp{width:220px;margin:3px 0}
.rgNext{flex:1;min-width:200px}.rgNext small{display:block;font-weight:800;color:#7a6a4a;font-size:12px}.rgNext b{font-size:15px}
#rgTrack{position:fixed;left:14px;top:calc(var(--hudH,58px) + 8px);z-index:6;background:rgba(20,30,22,.72);color:#fff;border-radius:999px;padding:6px 14px;font-weight:800;font-size:14px;cursor:pointer;max-width:60vw}
#rgCard{position:fixed;left:14px;bottom:150px;z-index:40;width:min(360px,86vw);background:#fbf2dc;color:#2a2418;border-radius:18px;padding:10px 14px;box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14px;cursor:pointer}
#rgCard .rgHead{font-weight:800;color:#2f5a3a;margin-bottom:4px}#rgCard .rgRow{display:flex;gap:10px;align-items:center}#rgCard .rgRow b{font-size:18px;display:block}#rgCard i{color:#7a6a4a}#rgCard p{margin:5px 0}
#rgFlash{position:fixed;inset:0;z-index:45;background:#fff;opacity:0;pointer-events:none}#rgFlash.go{animation:rgFl .35s ease-out}@keyframes rgFl{0%{opacity:.85}100%{opacity:0}}
.rgNew{color:#ffd76a}`;

Object.assign(R,{init,spot,tagHint,photo,caught,afterCatch,coinBonus,pickTrip,cardLine,show,hide,tracker,check,quiz,entry,portrait,CHAPTERS,RANKS,rankOf,prog});
return R})();
