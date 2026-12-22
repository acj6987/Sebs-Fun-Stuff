// Shared data, save game and small helpers.
THREE.ColorManagement.legacyMode=false;
const T=THREE;
const $=s=>document.querySelector(s);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function hash(s){let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h}
const MOBILE=matchMedia('(pointer:coarse)').matches;
const LOWQ=/[?&]low\b/.test(location.search);
// 🎨 Graphics: Normal, High or Super (saved), or the lightest with ?low
const GFX_LEVELS={normal:{grass:.45,trees:.55,pixel:1.25,shadow:1024,animalRes:64,animalCells:4e5,fur:6,furN:4,post:0,leaf:.7},
  high:{grass:1,grassThin:2,trees:1,pixel:1.6,shadow:2048,animalRes:80,animalCells:7e5,fur:12,furN:8,post:1,leaf:1},
  super:{grass:1.3,grassThin:2.6,trees:1.3,pixel:2,shadow:4096,animalRes:100,animalCells:1.2e6,fur:20,furN:14,post:2,leaf:1.25}};
let GFX_PICKED=null;try{GFX_PICKED=localStorage.getItem('safariZooGfx')}catch(e){}
const GFX=GFX_LEVELS[GFX_PICKED]?GFX_PICKED:MOBILE?'normal':'high';
const SKY_ALPHA={value:1}; // the camera effects set this to 0 while they draw, so they can tell sky from land
const QUALITY=LOWQ?{grass:.12,trees:.4,pixel:.75,shadow:512,animalRes:56,animalCells:2.5e5,fur:0,furN:0,leaf:.5}:Object.assign({},GFX_LEVELS[GFX]);

const HAB={
  savanna:{name:'Savanna',c:'#e3c46c',i:'🌾'},
  rainforest:{name:'Rainforest',c:'#3f9b55',i:'🌴'},
  jungle:{name:'Bamboo Jungle',c:'#86c062',i:'🎋'},
  woodland:{name:'Woodland',c:'#5e8f47',i:'🌲'},
  outback:{name:'Outback',c:'#dc8645',i:'🌵'},
  polar:{name:'Polar Ice',c:'#d6eef9',i:'🧊'},
  dino:{name:'Dino Zone',c:'#5a7a3a',i:'🦕'},
  carnivore:{name:'Carnivore Dino Zone',c:'#7a3a2a',i:'🦖'},
  ocean:{name:'Deep Blue Sea',c:'#2a9ad0',i:'🐠'},
  dream:{name:'Mummy Dream',c:'#ff7ac0',i:'💖'},
};
// how each habitat looks in 3D
const ENV={
  savanna:{zen:'#2f6cbc',hor:'#d8e0e3',fog:'#cfd6d3',ground:'#b39552',patch:'#8e8446',rock:'#8b7a62',water:'#3e7f92',grass:['#8a7a3a','#e0c878'],grassH:1.1,grassN:60000,sunEl:.55},
  rainforest:{zen:'#4f8fb8',hor:'#d6e6d2',fog:'#b5cdb5',ground:'#56732f',patch:'#3f5a24',rock:'#5b6650',water:'#355e4e',grass:['#2f5a1e','#6fa040'],grassH:.7,grassN:45000,sunEl:.75},
  jungle:{zen:'#5f9cd6',hor:'#e6eedb',fog:'#d5e2cb',ground:'#6f8f45',patch:'#587a35',rock:'#7d8576',water:'#4a8798',grass:['#4a7a2a','#9cc860'],grassH:.75,grassN:50000,sunEl:.6},
  woodland:{zen:'#4f86cc',hor:'#dfe9ee',fog:'#c9d8dc',ground:'#5b7d38',patch:'#46652a',rock:'#7a7c78',water:'#3f7896',grass:['#3c6a24','#88b850'],grassH:.55,grassN:55000,sunEl:.5},
  outback:{zen:'#2f74cc',hor:'#f2c99a',fog:'#e3b688',ground:'#b55f32',patch:'#9a4c26',rock:'#9a4a26',water:'#4f8a94',grass:['#8a8040','#d8c070'],grassH:.5,grassN:14000,sunEl:.6},
  dino:{zen:'#5d8fb8',hor:'#e2d8c0',fog:'#b8b8a0',ground:'#4f6a2c',patch:'#3a5222',rock:'#4a4440',water:'#3a6658',grass:['#2f5a1e','#7aa040'],grassH:.9,grassN:45000,sunEl:.5},
  ocean:{zen:'#2f86d8',hor:'#d8f0f4',fog:'#bfe2ea',ground:'#ead9a6',patch:'#d9c48a',rock:'#8a8478',water:'#1fa3b8',grass:null,grassN:0,sunEl:.7},
  dream:{zen:'#7a8ae8',hor:'#ffd8ec',fog:'#f4d6ea',ground:'#6aa84a',patch:'#5a9a3e',rock:'#b8a0b0',water:'#5ab8e8',grass:['#3f8a2e','#9ad860'],grassH:.6,grassN:50000,sunEl:.6},
  polar:{zen:'#6d9fd2',hor:'#eef4fa',fog:'#e4ecf3',ground:'#f2f6f9',patch:'#dde8f0',rock:'#4f5660',water:'#24557a',grass:null,grassN:0,sunEl:.25},
};
// [name, emoji, rarity, walk speed m/s, body plan + look]
const CONT=[
 {id:'africa',name:'Africa',place:'Serengeti savanna',hab:'savanna',deco:['🌳','🦓','🌾'],
  animals:[
   ['Zebra','🦓',1,2.2,{herd:[4,7],L:1.9,W:.68,Hb:.85,leg:.85,legW:.075,neck:.62,neckW:.16,neckAng:.55,headL:.62,headW:.24,headH:.27,real:1,dim:.9,resK:1.6,headType:'horse',earS:1.35,hoof:'#1e1a18',col:'#ecebe3',tex:'stripes',col2:'#17171a',freq:19,thin:.0,noBelly:1,mane:'#151515',snout:'#2a2626',nose:'#141212',ears:'pointy',tail:'tuft',graze:1}],
   ['Giraffe','🦒',1,1.8,{herd:[2,4],L:1.9,W:.72,Hb:.95,leg:1.75,legW:.07,neck:2.1,neckW:.13,neckAng:.28,headL:.58,headW:.2,headH:.24,real:1,resK:1.4,headType:'horse',col:'#e6cf9e',tex:'giraffe',giraF:6,col2:'#6a3412',lineCol:'#ece0c2',ossicones:1,ears:'long',tail:'tuft',tl:.8,graze:0}],
   ['Elephant','🐘',1,1.5,{herd:[3,5],L:3.2,W:1.6,Hb:2,leg:1.3,legW:.3,neck:.25,neckW:.62,neckAng:1.25,headL:1.05,headW:1,headH:1,real:1,heavy:1,dome:1,skin:1,col:'#5f5a55',dust:'#7e5c42',hoof:'#4e4a46',ears:'big',trunk:1,tusks:1,tail:'tuft',tl:1,eyeS:.7,noBelly:1}],
   ['Hippo','🦛',2,1.6,{herd:[2,3],L:2.9,W:1.45,Hb:1.25,leg:.45,legW:.24,neck:.25,neckW:.6,neckAng:1.35,headL:1.1,headW:.85,headH:.58,muzzle:1.8,real:1,heavy:1,topEyes:1,nearWater:1,amph:1,skin:'wet',col:'#665850',belly:'#7a645c',hoof:'#3e3436',snout:'#7c6660',ears:'round',tail:'short',hp:.2}],
   ['Rhino','🦏',2,1.8,{herd:[1,2],L:2.9,W:1.3,Hb:1.3,leg:.7,legW:.22,neck:.45,neckW:.5,neckAng:1.3,headL:1,headW:.5,headH:.55,hornL:1.5,real:1,heavy:1,shoulderHump:1,skin:1,col:'#6a655e',dust:'#86705a',hoof:'#4a4540',horn:1,ears:'pointy',tail:'tuft',tl:.5,noBelly:1,hp:.45}],
   ['Lion','🦁',2,2,{hunts:['Zebra','Giraffe','Gazelle','Wildebeest','Cape Buffalo','Warthog','Impala'],herd:[3,4],L:1.75,W:.58,Hb:.72,leg:.7,legW:.09,neck:.3,neckW:.24,neckAng:1.05,headL:.45,headW:.4,headH:.4,real:1,headType:'cat',lean:1,col:'#a8763a',back:'#8a5f2c',belly:'#e4cda4',lionMane:'#4e2e14',snout:'#e6d0aa',nose:'#7a4a42',cheeks:1,ears:'round',tail:'tuft',tl:.9,tuftCol:'#3a2210',paws:1}],
   ['Gorilla','🦍',3,1.4,{herd:[2,3],plan:'ape',real:1,col:'#1e1c1c',back:'#55524e',face:'#2c2726',s:1.6}],
   ['Cheetah','🐆',3,2.4,{hunts:['Gazelle','Impala','Zebra'],herd:[1,2],L:1.4,W:.42,Hb:.5,leg:.8,legW:.06,neck:.3,neckW:.13,neckAng:1,headL:.32,headW:.26,headH:.24,real:1,headType:'cat',lean:1,tears:1,resK:1.4,col:'#d7a656',back:'#c18d40',belly:'#f4ead4',tex:'dots',dotF:9,dotR:.33,col2:'#17110b',ears:'round',tail:'long',tl:.85,snout:'#ecd8b0',cheeks:1,paws:1}],
  ]},
 {id:'samerica',name:'South America',place:'Amazon rainforest',hab:'rainforest',deco:['🌴','🦜','🌺'],
  animals:[
   ['Parrot','🦜',1,1.5,{herd:[2,4],plan:'bird',s:.55,body:'#d8251f',wing:'#2a5bd7',head:'#d8251f',beak:'#efe6d0',leg:.14,neck:.06,fly:1,tailL:.6,tailCol:'#2a5bd7',sz:2}],
   ['Monkey','🐒',1,2,{herd:[3,5],plan:'ape',col:'#7a5232',face:'#d9b38c',s:.65,tail:1,sz:1.4}],
   ['Poison Frog','🐸',1,1.2,{plan:'frog',col:'#2d6fe0',col2:'#111',tex:'spots',s:.45}],
   ['Llama','🦙',1,1.6,{herd:[3,5],L:1.3,W:.55,Hb:.75,leg:.9,legW:.075,neck:.95,neckW:.14,neckAng:.12,headL:.42,headW:.21,headH:.24,col:'#efe4d0',ears:'long',tail:'short',graze:1,hp:.35}],
   ['Sloth','🦥',2,.5,{plan:'ape',col:'#8a7a62',face:'#e2d3b2',s:.75}],
   ['Anaconda','🐍',2,1.4,{plan:'snake',col:'#4d6b2a',col2:'#1c280e',tex:'spots',s:1.4,n:24}],
   ['Flamingo','🦩',2,1.4,{herd:[5,8],plan:'bird',s:.7,body:'#f49ab0',wing:'#e8607c',head:'#f49ab0',beak:'#222',leg:1,neck:.85,neckAng:.15,legCol:'#e98aa0',beakL:.9}],
   ['Jaguar','🐆',3,2.2,{hunts:['Llama', 'Monkey'],L:1.65,W:.56,Hb:.62,leg:.62,legW:.09,neck:.3,neckW:.19,neckAng:1.05,headL:.38,headW:.35,headH:.32,col:'#d29a46',belly:'#f0e2c4',tex:'rosette',col2:'#22150a',ears:'round',tail:'long',tl:.75,snout:'#ecd2a0',cheeks:1,paws:1}],
  ]},
 {id:'asia',name:'Asia',place:'Bamboo forests and plains',hab:'jungle',deco:['🎋','🐼','🌸'],
  animals:[
   ['Peacock','🦚',1,1.3,{herd:[2,3],plan:'bird',s:.7,body:'#1d5fbf',wing:'#6a5a3a',head:'#1d5fbf',beak:'#777',leg:.45,neck:.4,neckAng:.25,fan:1,crest:1,legCol:'#8a7a6a'}],
   ['Water Buffalo','🐃',1,1.5,{herd:[3,5],L:2.4,W:1,Hb:1.1,leg:.75,legW:.13,neck:.3,neckW:.45,neckAng:1.25,headL:.62,headW:.4,headH:.4,col:'#3a3737',horns:'buffalo',ears:'round',tail:'tuft',graze:1,noBelly:1}],
   ['Camel','🐫',1,1.6,{herd:[2,3],L:2.2,W:.8,Hb:1,leg:1.4,legW:.1,neck:1.1,neckW:.18,neckAng:.85,headL:.52,headW:.23,headH:.26,hp:.1,col:'#c49c66',hump:1,ears:'round',tail:'tuft',graze:1,hoof:'#7a6040'}],
   ['Snow Monkey','🐵',1,1.8,{herd:[3,4],plan:'ape',col:'#b8afa5',face:'#e07a7a',s:.75,sz:1.3}],
   ['Orangutan','🦧',2,1.2,{plan:'ape',col:'#b0501c',face:'#7a5a48',s:1.25,arm:1.25}],
   ['Tiger','🐅',2,2,{hunts:['Water Buffalo', 'Peacock', 'Camel'],L:2.05,W:.64,Hb:.78,leg:.75,legW:.1,neck:.35,neckW:.26,neckAng:1.05,headL:.46,headW:.43,headH:.4,col:'#dd7f26',belly:'#f4ecdf',tex:'stripes',col2:'#120d08',freq:13,thin:.35,ears:'round',tail:'long',tl:.95,snout:'#f4ecdf',cheeks:1,paws:1}],
   ['Red Panda','🦊',2,1.5,{L:.65,W:.32,Hb:.32,leg:.26,legW:.05,neck:.1,neckW:.14,neckAng:1.2,headL:.27,headW:.27,headH:.24,col:'#b5482a',legCol:'#2a1a12',belly:'#3a2014',snout:'#f2ece2',ears:'pointy',earCol:'#f2ece2',tail:'ringed',tl:.5,col2:'#6b2a14',sz:1.6,paws:1}],
   ['Giant Panda','🐼',3,1.2,{L:1.5,W:1,Hb:1,leg:.5,legW:.17,neck:.15,neckW:.45,neckAng:1.25,headL:.6,headW:.62,headH:.56,col:'#f1efe8',panda:1,ears:'round',earCol:'#161616',tail:'short',paws:1,noBelly:1}],
  ]},
 {id:'namerica',name:'North America',place:'Rocky Mountain forests',hab:'woodland',deco:['🌲','🦬','🏔️'],
  animals:[
   ['Bison','🦬',1,1.6,{herd:[4,6],L:2.6,W:1.1,Hb:1.4,leg:.8,legW:.14,neck:.3,neckW:.6,neckAng:1.3,headL:.62,headW:.55,headH:.5,col:'#4a3324',shag:'#2e1e14',hump:1,horns:'bison',ears:'round',tail:'tuft',graze:1}],
   ['Deer','🦌',1,2,{herd:[3,5],L:1.45,W:.45,Hb:.6,leg:1,legW:.055,neck:.6,neckW:.12,neckAng:.38,headL:.42,headW:.2,headH:.22,col:'#97653a',belly:'#e8dcc8',antlers:1,ears:'long',tail:'short',tailCol:'#f2ece2',graze:1}],
   ['Raccoon','🦝',1,1.4,{herd:[2,3],L:.62,W:.36,Hb:.36,leg:.25,legW:.055,neck:.08,neckW:.16,neckAng:1.2,headL:.27,headW:.27,headH:.24,col:'#7d7a76',mask:1,ears:'pointy',tail:'ringed',tl:.42,col2:'#2a2826',snout:'#e8e4dc',sz:1.5,paws:1}],
   ['Skunk','🦨',1,1.1,{L:.55,W:.32,Hb:.3,leg:.18,legW:.05,neck:.08,neckW:.13,neckAng:1.25,headL:.24,headW:.22,headH:.2,col:'#161616',stripe:1,ears:'round',tail:'bushy',tl:.55,tailCol:'#161616',tip:'#f4f4f4',sz:1.6,paws:1,noBelly:1}],
   ['Beaver','🦫',2,1,{L:.85,W:.48,Hb:.45,leg:.16,legW:.07,neck:.06,neckW:.2,neckAng:1.3,headL:.3,headW:.3,headH:.26,col:'#6b4528',ears:'round',tail:'flat',sz:1.4,paws:1}],
   ['Grizzly Bear','🐻',2,1.6,{hunts:['Deer'],L:2,W:1.1,Hb:1.1,leg:.7,legW:.19,neck:.3,neckW:.5,neckAng:1.2,headL:.55,headW:.5,headH:.48,col:'#6b4a2b',hump:1,ears:'round',tail:'short',paws:1}],
   ['Bald Eagle','🦅',3,1.4,{plan:'bird',s:.85,body:'#4a2e1a',wing:'#3b2414',head:'#f6f4ee',beak:'#f2c230',leg:.25,neck:.12,fly:1,tailCol:'#f6f4ee',legCol:'#f2c230'}],
   ['Grey Wolf','🐺',2,2.2,{hunts:['Deer', 'Bison', 'Wild Boar'],herd:[4,6],L:1.35,W:.42,Hb:.52,leg:.72,legW:.065,neck:.35,neckW:.17,neckAng:.9,headL:.42,headW:.26,headH:.25,col:'#6f6e6a',belly:'#d0cec8',snout:'#d0cec8',ears:'pointy',tail:'bushy',tl:.55,tip:'#2a2a28',paws:1}],
  ]},
 {id:'europe',name:'Europe',place:'Old woods and meadows',hab:'woodland',deco:['🌳','🦊','🍄'],
  animals:[
   ['Hedgehog','🦔',1,.8,{plan:'hedgehog',col:'#5a4430',col2:'#e8dcc8',tex:'spots',s:.5,sz:1.6}],
   ['Swan','🦢',1,1,{herd:[2,4],plan:'bird',s:.8,body:'#f7f6f2',wing:'#efede6',head:'#f7f6f2',beak:'#f07a20',leg:.15,neck:.75,neckAng:-.1,legCol:'#333'}],
   ['Badger','🦡',1,1.2,{L:.85,W:.48,Hb:.38,leg:.2,legW:.06,neck:.08,neckW:.2,neckAng:1.3,headL:.32,headW:.26,headH:.24,col:'#77767a',legCol:'#1d1d1d',head:'#f2f2ee',badger:1,ears:'round',tail:'short',sz:1.4,paws:1}],
   ['Fox','🦊',1,2,{L:.78,W:.3,Hb:.35,leg:.38,legW:.045,neck:.2,neckW:.12,neckAng:1,headL:.33,headW:.24,headH:.22,col:'#cc6128',legCol:'#3a2418',belly:'#f2ece2',snout:'#f2ece2',ears:'pointy',tail:'bushy',tl:.5,tip:'#f4f1ea',sz:1.4,paws:1}],
   ['Wild Boar','🐗',2,2,{herd:[3,4],L:1.45,W:.62,Hb:.72,leg:.45,legW:.08,neck:.2,neckW:.4,neckAng:1.35,headL:.62,headW:.38,headH:.4,col:'#4a3a2e',tusks:.5,ears:'pointy',snout:'#3a2c24',tail:'short',graze:1,hp:.5}],
   ['Owl','🦉',2,1.2,{plan:'bird',s:.5,body:'#8a6a45',wing:'#6e5233',head:'#8a6a45',beak:'#d9b25a',leg:.1,neck:0,upright:1,owl:1,fly:1,sz:1.6}],
   ['Grey Wolf','🐺',3,2.2,{hunts:['Deer', 'Bison', 'Wild Boar'],herd:[4,6],L:1.35,W:.42,Hb:.52,leg:.72,legW:.065,neck:.35,neckW:.17,neckAng:.9,headL:.42,headW:.26,headH:.25,col:'#878783',belly:'#d8d6d0',snout:'#d8d6d0',ears:'pointy',tail:'bushy',tl:.55,tip:'#3a3a38',paws:1}],
  ]},
 {id:'australia',name:'Australia',place:'Red outback',hab:'outback',deco:['🦘','🪨','🌿'],
  animals:[
   ['Kangaroo','🦘',1,2.5,{herd:[3,5],plan:'hopper',col:'#a8744a',belly:'#e0c4a0',s:1.3}],
   ['Frilled Lizard','🦎',1,1.4,{plan:'lizard',col:'#8a6a3a',col2:'#5a4428',tex:'spots',frill:'#e06a2a',s:.55,sz:1.8}],
   ['Black Swan','🦢',1,1,{herd:[2,4],plan:'bird',s:.75,body:'#1d1d22',wing:'#2a2a30',head:'#1d1d22',beak:'#d92a2a',leg:.15,neck:.72,neckAng:-.1,legCol:'#222'}],
   ['Crocodile','🐊',2,1,{hunts:['Kangaroo', 'Black Swan'],plan:'lizard',col:'#4b5a2c',col2:'#2f3a1a',tex:'spots',belly:'#c8c290',s:1.9,croc:1}],
   ['Taipan','🐍',2,1.6,{plan:'snake',col:'#8a6a3a',col2:'#6a4e28',tex:'spots',belly:'#e8d8a8',s:.9,n:20}],
   ['Koala','🐨',3,.7,{L:.62,W:.5,Hb:.52,leg:.26,legW:.09,neck:.08,neckW:.25,neckAng:1.1,headL:.42,headW:.46,headH:.4,col:'#8f9396',belly:'#e8e8e6',ears:'fluffy',nose:'#1d1d1d',muzzle:1.2,tail:'short',sz:1.5,paws:1}],
  ]},
 {id:'poles',name:'The Poles',place:'Arctic and Antarctic ice',hab:'polar',deco:['🧊','🐧','❄️'],
  animals:[
   ['Penguin','🐧',1,.8,{herd:[5,8],plan:'bird',s:.8,body:'#1b1d22',wing:'#1b1d22',head:'#1b1d22',beak:'#f08a20',leg:.08,neck:0,upright:1,penguin:1,legCol:'#f08a20',sz:1.2}],
   ['Seal','🦭',1,.8,{herd:[3,5],plan:'seal',col:'#7e7e88',col2:'#5e5e66',tex:'spots',s:1.6}],
   ['Arctic Fox','🦊',1,2,{herd:[1,2],L:.75,W:.32,Hb:.36,leg:.34,legW:.045,neck:.18,neckW:.13,neckAng:1,headL:.3,headW:.25,headH:.23,col:'#f4f4f2',ears:'pointy',tail:'bushy',tl:.5,sz:1.4,paws:1,noBelly:1}],
   ['Walrus','🦭',2,.8,{herd:[2,3],plan:'seal',col:'#9a644a',col2:'#8a5440',walrus:1,s:2.4}],
   ['Snowy Owl','🦉',2,1.2,{plan:'bird',s:.55,body:'#f6f6f2',wing:'#e8e8e2',head:'#f6f6f2',beak:'#333',leg:.1,neck:0,upright:1,owl:1,fly:1,sz:1.6}],
   ['Polar Bear','🐻‍❄️',3,1.6,{hunts:['Seal', 'Penguin', 'Walrus'],L:2.3,W:1.05,Hb:1.1,leg:.8,legW:.18,neck:.55,neckW:.36,neckAng:1,headL:.55,headW:.42,headH:.42,col:'#f0ece0',snout:'#f0ece0',ears:'round',tail:'short',paws:1,noBelly:1}],
  ]},
 {id:'dino',name:'🦖 Dino Zone',place:'Dinosaur island with a volcano',hab:'dino',deco:['🦖','🌋','🦕'],
  animals:[
   ['Velociraptor','🦖',1,2.6,{chase:1,home:'carnivore',hunts:['Parasaurolophus'],herd:[10,12],plan:'theropod',hip:.95,L:1.6,W:.42,Hb:.55,neck:.5,neckW:.13,headL:.48,headW:.18,headH:.2,tail:1.8,arm:.55,legW:.1,real:1,skin:1,col:'#5a4630',back:'#3a2c1c',col2:'#1e160e',belly:'#9a8460',tex:'stripes',freq:24,thin:.55,dim:.75,raptor:1,feathers:1,featherCol:'#5e4428',tipCol:'#c8a070'}],
   ['Triceratops','🦕',1,1.4,{herd:[3,4],L:4.4,W:2,Hb:2,leg:1.1,legW:.3,neck:.3,neckW:.7,neckAng:1.35,headL:1.6,headW:.9,headH:.9,hp:.45,real:1,heavy:1,skin:1,col:'#6e6252',col2:'#a0602e',belly:'#a89878',tri:1,ears:'none',tail:'dino',tl:2.6,scaly:1,graze:1,nose:'#5a4a38'}],
   ['Stegosaurus','🦕',1,1.2,{herd:[2,3],L:4.4,W:1.5,Hb:2,leg:1.25,legW:.27,neck:.6,neckW:.38,neckAng:1.5,headL:.6,headW:.28,headH:.3,hp:.6,real:1,heavy:1,skin:1,col:'#686a58',col2:'#c06a3a',belly:'#a8a888',plates:1,ears:'none',tail:'dino',tl:3,scaly:1,graze:1}],
   ['Pteranodon','🦅',2,1.5,{herd:[2,3],plan:'ptero',s:3.4,body:'#4a3a30',wing:'#5e3e2c',head:'#54402e',beak:'#c8b48a',crestCol:'#8a2a1a',legCol:'#3a2e26',fly:1}],
   ['Brachiosaurus','🦕',2,1.2,{herd:[2,3],L:5,W:2.2,Hb:2.6,leg:3,legW:.42,neck:6.5,neckW:.5,neckAng:.32,headL:1,headW:.45,headH:.5,hp:.6,real:1,heavy:1,skin:1,col:'#6f7466',back:'#5a5e52',belly:'#a8ab98',ears:'none',tail:'dino',tl:5,scaly:1,hoof:'#5a5a50'}],
   ['Parasaurolophus','🦕',1,1.4,{herd:[4,6],L:3.4,W:1.15,Hb:1.5,leg:1.5,legW:.24,neck:1.1,neckW:.32,neckAng:.65,headL:.8,headW:.3,headH:.34,hp:.55,real:1,heavy:1,skin:1,col:'#7a8456',col2:'#4a5a3a',belly:'#c8c8a0',tex:'stripes',freq:3,thin:.6,ears:'none',tail:'dino',tl:3,scaly:1,graze:1,crestTube:1}],
   ['Ankylosaurus','🦕',2,1,{herd:[1,2],L:4.2,W:2.3,Hb:1.4,leg:.75,legW:.3,neck:.3,neckW:.6,neckAng:1.45,headL:.7,headW:.6,headH:.45,hp:.4,real:1,heavy:1,skin:1,col:'#76684e',col2:'#5a4a38',belly:'#a89878',tex:'spots',ears:'none',tail:'dino',tl:3,scaly:1,armor:1,club:1}],
   ['Dilophosaurus','🦖',2,2.2,{home:'carnivore',hunts:['Parasaurolophus'],herd:[2,3],plan:'theropod',hip:1.35,L:2.2,W:.6,Hb:.8,neck:.8,neckW:.18,headL:.6,headW:.24,headH:.26,tail:2.6,arm:.6,legW:.16,real:1,skin:1,col:'#86884a',col2:'#2a4a6a',belly:'#d8d0a0',tex:'stripes',freq:7,thin:.4,dcrest:1}],
   ['Spinosaurus','🦖',2,2,{chase:1,home:'carnivore',hunts:['Velociraptor','Triceratops','Stegosaurus','Brachiosaurus','Parasaurolophus','Ankylosaurus','Dilophosaurus','Diplodocus'],plan:'theropod',hip:2.6,L:4.6,W:1.3,Hb:1.7,neck:1.2,neckW:.42,headL:1.9,headW:.38,headH:.46,tail:5,arm:1.2,legW:.36,real:1,skin:1,col:'#46503c',back:'#323a2c',col2:'#b0402c',belly:'#8a8670',dim:.75,sail:1,sailStripes:1,tailFin:1}],
   ['T-Rex','🦖',3,2.2,{home:'carnivore',hunts:['Velociraptor','Triceratops','Stegosaurus','Brachiosaurus','Parasaurolophus','Ankylosaurus','Dilophosaurus','Diplodocus','Spinosaurus'],plan:'theropod',hip:3,L:4.2,W:1.6,Hb:1.9,neck:1,neckW:.55,headL:1.5,headW:.8,headH:.9,tail:5.5,arm:.8,legW:.45,real:1,skin:1,col:'#2c2620',back:'#1c1814',col2:'#4a4034',belly:'#5e5446',tex:'stripes',freq:6,thin:.6,dim:.7,chase:1,bristles:1}],
   ['Diplodocus','🦕',2,1.1,{herd:[2,3],L:6,W:2.1,Hb:2.3,leg:2.5,legW:.4,neck:7.5,neckW:.45,neckAng:.62,headL:.8,headW:.32,headH:.34,hp:.25,real:1,heavy:1,skin:1,spines:1,col:'#545448',back:'#3e3e36',col2:'#34342e',belly:'#7a7a6c',tex:'stripes',freq:5,thin:.6,dim:.75,ears:'none',tail:'dino',tl:12,scaly:1,graze:1,hoof:'#5a5a50'}],
  ]},
];
// the Sub Ninja: tiger body, lion face, elephant trunk and eagle wings - the only one that flies
CONT.find(c=>c.id==='africa').animals.push(['Sub Ninja (boy)','🦅',3,2.6,{home:'dream',male:1,mate:'africa:9',monthly:1,soar:1,fly:1,eagle:1,L:1.9,W:.62,Hb:.78,leg:.78,legW:.1,neck:.35,neckW:.26,neckAng:1.05,headL:.48,headW:.42,headH:.42,col:'#e07a2a',tex:'stripes',col2:'#151515',freq:15,thin:.15,belly:'#f6eee0',lionMane:'#7a4a1a',snout:'#e8c49a',nose:'#5a3a2a',cheeks:1,trunk:1,ears:'round',tail:'long',tl:.9,paws:1}]);
// the famous film dinosaurs: only one of each in the world, and each has its own paddock in your Dino Kingdom
{const dz=CONT.find(c=>c.id==='dino').animals,raptor=dz[0][4],rex=dz[9][4],only=['Blue','Rexy','Indominus Rex','Indoraptor'];
 dz.push(['Blue','🦖',3,2.8,Object.assign({},raptor,{unique:1,herd:null,feathers:0,freq:5,thin:.55,col:'#7c858e',back:'#5e6670',col2:'#16328a',freq:5,thin:.55,belly:'#dcdcd4'})],
  ['Rexy','🦖',3,2.3,Object.assign({},rex,{unique:1,sz:1.15,col:'#6c5c46',back:'#4a3c2c',thin:.8})],
  ['Indominus Rex','🦖',3,2.2,Object.assign({},rex,{unique:1,chase:1,bristles:0,hip:3.4,L:5,W:1.8,Hb:2.1,neck:1.1,neckW:.6,headL:1.7,headW:.8,headH:.9,tail:6,arm:1.5,legW:.5,col:'#e6e4dc',back:'#c8c4ba',col2:'#a8a49a',belly:'#f2f0ea',tex:'stripes',freq:3,thin:.75,sz:1.2})],
  ['Indoraptor','🦖',3,3,Object.assign({},raptor,{unique:1,chase:1,feathers:0,herd:null,hip:1.6,L:2.6,W:.55,Hb:.8,neck:.8,neckW:.2,headL:.65,headW:.25,headH:.28,tail:3,arm:1.05,legW:.2,col:'#1c1c20',back:'#141416',col2:'#d8a020',belly:'#2a2a2e',freq:6,thin:.6})]);
 for(const d of dz)if(d[4].hunts&&!d[4].unique)for(const n of only)d[4].hunts=d[4].hunts.filter(x=>x!==n)}
// sea reptiles and the giant shark: they live in the Lagoon in your Dino Kingdom
CONT.find(c=>c.id==='dino').animals.push(
 ['Mosasaurus','🌊',3,1.6,{lagoon:1,swim:1,unique:1,len:17,plan:'lizard',croc:1,s:5,col:'#56677a',col2:'#3a4654',tex:'spots',belly:'#dfe3e8'}],
 ['Megalodon','🦈',3,1.8,{lagoon:1,swim:1,unique:1,len:18,plan:'fish',gw:1,sharpBelly:1,real:1,skin:1,s:4,tall:.26,wide:.15,col:'#5c6670',back:'#454e58',belly:'#f2f2ee',fin:'#4c5660'}],
 ['Shastasaurus','🐬',3,1.4,{lagoon:1,swim:1,unique:1,len:21,plan:'fish',s:4,tall:.18,wide:.11,col:'#5e7086',belly:'#e8eef2',beak:1,flukes:1,dorsalS:.1,fin2:1.3,fin:'#4a5a6e'}],
 ['Ichthyotitan severnensis','🐋',3,1.3,{lagoon:1,swim:1,unique:1,len:25,plan:'fish',s:4,tall:.2,wide:.12,col:'#46586a',belly:'#dfe6ec',beak:1,flukes:1,dorsalS:.12,fin2:1.4,fin:'#36485a'}]);
// there are only two Sub Ninjas in the world: the boy and the girl
{const af=CONT.find(c=>c.id==='africa').animals,boy=af[8];af.push(['Sub Ninja (girl)','🦅',3,2.6,Object.assign({},boy[4],{male:0,female:1,mate:'africa:8',col:'#f2a64a',col2:'#2a1020',lionMane:'#b0487a',belly:'#fff4ee'})])}
// Thomson's gazelle: small and fast, with a black stripe along its side and curvy ringed horns
CONT.find(c=>c.id==='africa').animals.push(['Gazelle','🦌',1,2.9,{herd:[5,9],real:1,headType:'horse',lean:1,L:1,W:.3,Hb:.4,leg:.62,legW:.032,neck:.36,neckW:.075,neckAng:.6,headL:.26,headW:.12,headH:.13,col:'#c38a4a',back:'#a8733a',belly:'#f7f3ec',flank:'#1e1712',rumpWhite:1,snout:'#c99a62',nose:'#1e1712',ears:'pointy',earS:1.2,horns:'gazelle',hoof:'#1e1712',tail:'tuft',tl:.22,tuftCol:'#1e1712',graze:1}]);
// nearly all the other animals that live in Africa
CONT.find(c=>c.id==='africa').animals.push(
 ['Wildebeest','🐃',1,2.4,{herd:[5,8],real:1,resK:1.2,headType:'horse',shoulderHump:1,L:2,W:.7,Hb:1,leg:.8,legW:.07,neck:.45,neckW:.2,neckAng:.95,headL:.62,headW:.22,headH:.26,col:'#6a6560',back:'#4e4a47',tex:'stripes',col2:'#3c3836',freq:11,thin:.75,noBelly:1,mane:'#1c1a1a',snout:'#2a2624',nose:'#141212',horns:'gnu',ears:'pointy',tail:'tuft',tl:.7,tuftCol:'#1c1a1a',hoof:'#1e1a18',graze:1}],
 ['Cape Buffalo','🐃',2,1.6,{herd:[4,6],real:1,heavy:1,skin:1,L:2.5,W:1.05,Hb:1.15,leg:.75,legW:.15,neck:.3,neckW:.48,neckAng:1.25,headL:.62,headW:.42,headH:.42,col:'#2f2b29',dust:'#5a4838',horns:'buffalo',ears:'round',tail:'tuft',hoof:'#1a1716',graze:1,noBelly:1}],
 ['Warthog','🐗',1,1.9,{herd:[2,4],real:1,L:1.25,W:.52,Hb:.6,leg:.4,legW:.065,neck:.15,neckW:.34,neckAng:1.35,headL:.6,headW:.36,headH:.34,col:'#625650',back:'#4e443f',mane:'#3a2c22',tusks:.55,ears:'pointy',snout:'#5a4c46',nose:'#2a2220',tail:'tuft',tl:.4,tuftCol:'#2a2220',hoof:'#1e1a18',graze:1,hp:.55}],
 ['Hyena','🐕',2,2.1,{hunts:['Gazelle','Wildebeest','Impala','Warthog'],herd:[3,5],real:1,L:1.3,W:.45,Hb:.62,leg:.68,legW:.06,neck:.36,neckW:.18,neckAng:.9,headL:.4,headW:.26,headH:.26,col:'#b09a72',back:'#8e7a58',tex:'dots',dotF:6,dotR:.3,col2:'#3a2e22',mane:'#5a4a36',snout:'#3a3028',nose:'#141212',ears:'round',tail:'tuft',tl:.4,tuftCol:'#2a2018',paws:1}],
 ['Leopard','🐆',3,2.1,{hunts:['Gazelle','Impala','Warthog','Baboon'],herd:[1,1],real:1,resK:1.4,headType:'cat',L:1.45,W:.48,Hb:.55,leg:.62,legW:.075,neck:.3,neckW:.16,neckAng:1,headL:.34,headW:.3,headH:.27,col:'#d9a650',back:'#c4903e',belly:'#f4ead6',tex:'rosette',col2:'#1e140c',snout:'#ecdcb8',nose:'#7a4a42',cheeks:1,ears:'round',tail:'long',tl:.95,paws:1}],
 ['Impala','🦌',1,2.7,{herd:[4,7],real:1,headType:'horse',lean:1,L:1.3,W:.38,Hb:.5,leg:.78,legW:.038,neck:.45,neckW:.09,neckAng:.6,headL:.32,headW:.14,headH:.16,col:'#b8733a',back:'#9a5c2c',belly:'#f6f1e8',rumpWhite:1,snout:'#c08050',nose:'#1e1712',ears:'pointy',earS:1.3,horns:'impala',hoof:'#1e1712',tail:'tuft',tl:.3,tuftCol:'#f6f1e8',graze:1}],
 ['Ostrich','🪶',1,2.6,{herd:[2,4],plan:'bird',s:1.45,body:'#1c1918',wing:'#2a2522',head:'#c9a59a',beak:'#d6b39a',leg:1.25,neck:1.1,neckAng:.12,legCol:'#d8a596',beakL:.45,tailCol:'#f2efe8'}],
 ['Nile Crocodile','🐊',2,1,{nearWater:1,amph:1,hunts:['Gazelle','Wildebeest','Zebra','Impala'],plan:'lizard',col:'#4f5634',col2:'#2f3420',tex:'spots',belly:'#c8c294',s:2.1,croc:1}],
 ['Baboon','🐒',1,1.9,{herd:[3,5],plan:'ape',col:'#8a7a58',face:'#3a2e2a',s:.8,tail:1}],
 ['Chimpanzee','🐒',2,1.6,{herd:[2,4],plan:'ape',col:'#1e1a18',face:'#c8a088',s:1}],
 ['Black Mamba','🐍',2,1.8,{plan:'snake',col:'#5c5a52',col2:'#4a4844',belly:'#c8c4b0',s:1,n:22}],
 ['Meerkat','🐾',1,1.6,{herd:[3,5],real:1,L:.32,W:.15,Hb:.15,leg:.13,legW:.025,neck:.08,neckW:.07,neckAng:1.1,headL:.13,headW:.1,headH:.09,col:'#bca07a',back:'#a08460',tex:'stripes',col2:'#7a6448',freq:30,thin:.6,belly:'#e8d8bc',snout:'#d8c4a0',nose:'#1e1712',ears:'round',tail:'long',tl:.25,paws:1,sz:1.8}],
 ['Vulture','🦅',1,1.4,{herd:[2,4],plan:'bird',s:.85,body:'#4c3c30',wing:'#3a2e26',head:'#d8c4b8',beak:'#d6c890',leg:.28,neck:.3,fly:1,tailCol:'#3a2e26',legCol:'#8a8a8a'}],
 ['Ring-tailed Lemur','🐒',2,1.8,{herd:[3,5],real:1,L:.45,W:.2,Hb:.2,leg:.2,legW:.035,neck:.08,neckW:.09,neckAng:1.1,headL:.17,headW:.13,headH:.12,col:'#9c9a98',back:'#8a7a6c',belly:'#f0eeea',head:'#9c9a98',snout:'#f0eeea',nose:'#141212',ears:'pointy',tail:'ringed',tl:.65,col2:'#1a1818',paws:1,sz:1.6}],
 ['Aardvark','🐽',2,1.2,{herd:[1,1],real:1,L:1.1,W:.45,Hb:.5,leg:.35,legW:.07,neck:.15,neckW:.2,neckAng:1.25,headL:.55,headW:.22,headH:.2,col:'#9a7a68',back:'#86685a',snout:'#b8988a',nose:'#d8a8a0',ears:'long',earS:1.6,tail:'long',tl:.6,paws:1,hp:.55}],
 ['Pangolin','🦎',3,.9,{herd:[1,1],L:.75,W:.32,Hb:.3,leg:.18,legW:.05,neck:.12,neckW:.14,neckAng:1.2,headL:.22,headW:.12,headH:.12,col:'#8c6a44',scaly:1,rough:.03,ears:'round',tail:'long',tl:.7,paws:1,noBelly:1,sz:1.5}],
 ['Lesser Flamingo','🦩',1,1.4,{herd:[4,6],nearWater:1,plan:'bird',s:.65,body:'#f2a6b8',wing:'#e05a7a',head:'#f2a6b8',beak:'#5a2a30',leg:1,neck:.85,neckAng:.15,legCol:'#e98aa0',beakL:.9}],
 // water creatures that live in Africa's waterholes and rivers
 ['Nile Tilapia','🐟',1,1.4,{swim:1,herd:[3,5],sz:2,plan:'fish',s:.45,tall:.45,wide:.16,col:'#7e8c7a',tex:'stripes',col2:'#5c6a5a',freq:8,thin:.55,belly:'#d8dccc',fin:'#c8705e'}],
 ['Nile Perch','🐟',2,1.2,{swim:1,herd:[1,2],sz:1.4,plan:'fish',s:1.5,tall:.34,wide:.16,col:'#a6aea6',belly:'#eef0ea',fin:'#8a948c',dorsalS:.12}],
 ['African Catfish','🐟',1,1,{swim:1,herd:[1,3],sz:1.6,plan:'fish',s:1,tall:.26,wide:.24,col:'#4c4c42',tex:'spots',col2:'#2e2e28',belly:'#c8c0a8',fin:'#3a3a32'}],
 ['African Clawed Frog','🐸',1,1,{swim:1,herd:[2,4],plan:'frog',col:'#6c6a4c',col2:'#4a4834',tex:'spots',belly:'#e8e0c8',s:.4,sz:1.6}]);
// the sea: islands, loads of fish, and the one and only Sparkle Zebraffe
const FISHES=['Clownfish','Blue Tang','Yellow Tang','Angelfish','Pufferfish'];
CONT.push({id:'ocean',name:'🌊 Deep Blue Sea',place:'Deep blue sea with islands',hab:'ocean',sea:1,deco:['🏝️','🐠','✨'],
  animals:[
   ['Clownfish','🐠',1,1.6,{swim:1,herd:[4,6],sz:2,plan:'fish',s:.5,tall:.42,wide:.17,col:'#ff7a12',tex:'stripes',col2:'#ffffff',freq:6,thin:.6,noBelly:1,fin:'#ff8a2a'}],
   ['Blue Tang','🐟',1,1.8,{swim:1,herd:[5,8],sz:2,plan:'fish',s:.55,tall:.5,wide:.15,col:'#2a5fe0',tex:'spots',col2:'#0e1a40',noBelly:1,fin:'#ffd23a'}],
   ['Yellow Tang','🐟',1,1.6,{swim:1,herd:[6,9],sz:2,plan:'fish',s:.5,tall:.6,wide:.14,col:'#ffd81f',noBelly:1,fin:'#ffe45a',fin2:1,belly2:1}],
   ['Angelfish','🐟',1,1.3,{swim:1,herd:[3,5],sz:2,plan:'fish',s:.5,tall:.75,wide:.12,col:'#f2ecc0',tex:'stripes',col2:'#1a1a1a',freq:9,thin:.5,noBelly:1,fin:'#e8d070',fin2:1.6,belly2:1}],
   ['Pufferfish','🐡',2,1.1,{swim:1,herd:[1,2],sz:2,plan:'fish',s:.6,tall:.7,wide:.32,col:'#d8c070',tex:'spots',col2:'#5a4a20',spikes:1,fin:'#c8b060',dorsalS:.15}],
   ['Dolphin','🐬',2,3.2,{swim:1,jump:1,herd:[3,5],plan:'fish',s:2.6,tall:.22,wide:.13,col:'#8a98a8',belly:'#eef2f4',beak:1,flukes:1,dorsalS:.14,fin2:1,fin:'#7a8898'}],
   ['Manta Ray','🐟',2,1.5,{swim:1,herd:[1,2],plan:'fish',ray:1,s:3,tall:.16,col:'#2a3038',belly:'#eaeaea'}],
   ['Sea Turtle','🐢',2,.8,{amph:1,plan:'lizard',s:1.1,col:'#7a8a5a',shell:'#6a5232',belly:'#d8c890'}],
   ['Seagull','🕊️',1,1.4,{herd:[3,5],plan:'bird',s:.45,body:'#f4f4f2',wing:'#9aa4ae',head:'#f4f4f2',beak:'#f2c12e',leg:.12,neck:.06,fly:1,tailL:.4,legCol:'#e8a04a'}],
   ['Shark','🦈',3,2.4,{swim:1,hunts:FISHES,plan:'fish',s:4,tall:.2,wide:.12,col:'#7d8a96',belly:'#eef2f4',dorsalS:.13,fin2:1.2,fin:'#6d7a86'}],
   ['Mummy Dream (girl)','💖',3,2,{home:'dream',female:1,mate:'ocean:11',amph:1,soar:1,fly:1,glam:1,L:1.9,W:.72,Hb:.95,leg:1.6,legW:.075,neck:1.7,neckW:.14,neckAng:.32,headL:.6,headW:.24,headH:.27,col:'#ffd83a',col2:'#ff4fa3',lineCol:'#ffd83a',belly:'#fff0a0',freq:16,thin:.1,mane:'#ff3d9a',ossicones:1,ears:'pointy',tail:'tuft',tuftCol:'#ff3d9a',tl:.8,hoof:'#ff2d8a',snout:'#ffc4dc',nose:'#ff6aa8',eyeS:1.8,top:'#9b3fd6',nails:['#ff2d8a','#a23cff'],graze:1}],
  ]});
// the Mummy Dreams: only two in the whole world, a girl and a boy who always stay together
{const girl=CONT.at(-1).animals[10];CONT.at(-1).animals.push(['Mummy Dream (boy)','💙',3,2,Object.assign({},girl[4],{female:0,male:1,mate:'ocean:10',top:'#2f6fe0',nails:['#2fd1ff','#2f6fe0'],tuftCol:'#2f8fff',mane:'#ff3d9a'})])}
// more to catch in the Deep Blue Sea
CONT.at(-1).animals.push(
  ['Seahorse','🦄',1,.8,{swim:1,herd:[2,3],plan:'seahorse',s:.6,sz:2,col:'#ff9a3a',tex:'dots',col2:'#ffd27a',noBelly:1,fin:'#ffd27a'}],
  ['Jellyfish','🪼',1,.6,{swim:1,herd:[3,5],plan:'jelly',s:.9,col:'#ff9ae0',col2:'#c47aff',glow:'#ff7ad8',noBelly:1}],
  ['Octopus','🐙',2,1,{swim:1,plan:'octo',s:1.3,col:'#e2553a',tex:'dots',col2:'#ffb08a',noBelly:1}],
  ['Starfish','⭐',1,.2,{herd:[2,4],plan:'star',s:.5,sz:1.6,col:'#ff7a3a',tex:'dots',col2:'#ffd0a0',noBelly:1}],
  ['Mermaid','🧜‍♀️',3,2.4,{home:'dream',swim:1,herd:[1,2],plan:'mermaid',s:2,sparkle:1,skin:'#f2c4a0',hair:'#ff5aa8',top:'#b45aff',col:'#2fd1c0',tex:'dots',col2:'#7affea',noBelly:1,fin:'#4af0d8'}],
  ['Great White Seal Bear','🦭',3,2.6,{home:'dream',amph:1,chase:1,hunts:[...FISHES,'Dolphin','Sea Turtle','Seagull','Seahorse'],plan:'seal',s:2.6,shark:1,col:'#4a5560',belly:'#f2f4f6',fin:'#3e4852'}]);
// the Great White Seal Bear and the Mummy Dreams can have babies together: Sparkle Seal Bears!
CONT.at(-1).animals.push(
  ['Sparkle Seal Bear','🌟',3,2.2,{bornOnly:1,home:'dream',amph:1,soar:1,fly:1,fairy:1,sparkle:1,plan:'seal',s:2,shark:1,col:'#ffd83a',belly:'#fff0f6',tex:'stripes',col2:'#ff4fa3',freq:9,thin:.4,fin:'#ff4fa3'}],
  ['White Jiggly Hippo','🦛',2,1.4,{home:'dream',amph:1,jiggle:1,herd:[2,3],L:2.9,W:1.45,Hb:1.25,leg:.45,legW:.24,neck:.2,neckW:.55,neckAng:1.35,headL:.95,headW:.8,headH:.6,muzzle:1.6,col:'#f6f4f2',belly:'#ffdbe4',hoof:'#e8c8d0',snout:'#ffe2ea',ears:'round',earCol:'#ffc0d0',tail:'short',hp:.2}],
  ['Bubble Dragon','🐉',3,2,{home:'dream',amph:1,soar:1,fly:1,fairy:1,sparkle:1,plan:'lizard',s:1.6,col:'#3ab8ff',tex:'spots',col2:'#b45aff',belly:'#c8f0ff',frill:'#ff7ad8'}]);
const DREAM=['ocean:10','ocean:11'],DREAM_PRIZE=2000000;
function owns(k){return S.cages.some(c=>c.k===k)||S.holding.some(c=>c.k===k)||S.areas.some(a=>a.animals.some(x=>x.k===k)||(a.barn||[]).some(x=>x.k===k))||!!(S.vet&&S.vet.animals.some(x=>x.k===k))||(S.fam||[]).some(p=>p.some(x=>x.k===k))||(S.park||[]).some(x=>x.k===k)||(S.deadly||[]).some(x=>x.k===k)}
// lots more real animals, and more prehistoric giants (always added at the end of each list)
{const P=(id,...l)=>CONT.find(c=>c.id===id).animals.push(...l);
 P('dino',
  ['Allosaurus','🦖',2,2.2,{home:'carnivore',chase:1,hunts:['Stegosaurus','Parasaurolophus','Iguanodon','Gallimimus'],herd:[1,2],plan:'theropod',hip:2.4,L:3.4,W:1.1,Hb:1.4,neck:.9,neckW:.4,headL:1.1,headW:.45,headH:.55,tail:4.5,arm:1,legW:.32,real:1,skin:1,dim:.8,col:'#6a5a44',back:'#4a3e30',col2:'#3a2e22',belly:'#a89a7a',tex:'stripes',freq:7,thin:.6}],
  ['Carnotaurus','🦖',2,2.4,{home:'carnivore',chase:1,hunts:['Gallimimus','Parasaurolophus','Iguanodon'],herd:[1,2],plan:'theropod',hip:2,L:3,W:.9,Hb:1.2,neck:.7,neckW:.35,headL:.8,headW:.4,headH:.5,tail:4,arm:.3,legW:.3,real:1,skin:1,dim:.8,bullHorns:1,col:'#7a3a2a',back:'#5a2a1e',col2:'#2e1a12',belly:'#a87a62',tex:'stripes',freq:9,thin:.5}],
  ['Baryonyx','🦖',2,1.9,{home:'carnivore',hunts:['Gallimimus'],herd:[1,2],plan:'theropod',hip:1.8,L:3,W:.8,Hb:1,neck:.9,neckW:.3,headL:1.3,headW:.28,headH:.34,tail:3.6,arm:1.1,legW:.26,real:1,skin:1,dim:.8,bigClaw:1,col:'#5a6a50',back:'#3e4a36',col2:'#2e3628',belly:'#b0aa8a',tex:'stripes',freq:10,thin:.6}],
  ['Gallimimus','🦖',1,3,{herd:[6,9],plan:'theropod',gentle:1,hip:1.6,L:1.4,W:.45,Hb:.55,neck:1.1,neckW:.12,headL:.35,headW:.14,headH:.14,tail:1.8,arm:.55,legW:.12,real:1,skin:1,col:'#8a7a5a',back:'#6a5a40',belly:'#d8ccb0'}],
  ['Pachycephalosaurus','🦖',2,1.8,{herd:[3,5],plan:'theropod',gentle:1,domeHead:1,hip:1.4,L:2,W:.7,Hb:.8,neck:.5,neckW:.2,headL:.5,headW:.3,headH:.35,tail:2,arm:.35,legW:.2,real:1,skin:1,col:'#8a6a4a',back:'#6a4a30',belly:'#c8b08a',tex:'stripes',freq:6,thin:.7,col2:'#5a3a22'}],
  ['Therizinosaurus','🦖',3,1.2,{herd:[1,2],plan:'theropod',gentle:1,giantClaws:1,feathers:1,featherCol:'#5a4a36',tipCol:'#9a8a6a',hip:3,L:3.4,W:1.4,Hb:1.8,neck:1.8,neckW:.35,headL:.6,headW:.25,headH:.28,tail:2.5,arm:2.2,legW:.4,real:1,col:'#6a5a4a',back:'#4a3e32',belly:'#a89a80'}],
  ['Iguanodon','🦕',1,1.4,{herd:[3,5],L:4.5,W:1.4,Hb:1.8,leg:1.8,legW:.3,neck:.9,neckW:.4,neckAng:.8,headL:.9,headW:.35,headH:.45,hp:.5,real:1,heavy:1,skin:1,col:'#6a7258',back:'#4e5640',belly:'#a8ac90',ears:'none',tail:'dino',tl:4,scaly:1,graze:1}],
  ['Dimetrodon','🦎',2,1.1,{hunts:['Gallimimus'],plan:'lizard',s:1.8,sail:1,col:'#7a5a3a',col2:'#b04a2a',tex:'spots',belly:'#b8a080'}],
  ['Woolly Mammoth','🦣',2,1.4,{herd:[2,4],real:1,heavy:1,dome:1,L:3.6,W:1.8,Hb:2.2,leg:1.5,legW:.34,neck:.3,neckW:.7,neckAng:1.2,headL:1.1,headW:1,headH:1.1,col:'#5a3a22',shag:'#4a2e1a',hump:1,ears:'round',trunk:1,tusks:1.8,tail:'tuft',tl:.6,noBelly:1,graze:1}],
  ['Sabre-tooth Tiger','🐅',2,2.2,{chase:1,hunts:['Gallimimus','Pachycephalosaurus'],herd:[1,2],real:1,headType:'cat',lean:1,sabre:1,L:1.8,W:.6,Hb:.72,leg:.65,legW:.1,neck:.32,neckW:.24,neckAng:1.05,headL:.45,headW:.42,headH:.4,col:'#b08a5a',back:'#8a6a40',belly:'#e2d2b0',tex:'spots',col2:'#7a5a34',ears:'round',tail:'short',paws:1,cheeks:1}],
  ['Woolly Rhino','🦏',2,1.4,{herd:[1,2],real:1,heavy:1,shoulderHump:1,horn:1,hornL:2,L:3,W:1.3,Hb:1.4,leg:.7,legW:.22,neck:.45,neckW:.5,neckAng:1.3,headL:1,headW:.5,headH:.55,col:'#5a3e26',shag:'#4a3220',ears:'pointy',tail:'tuft',tl:.5,noBelly:1,hp:.45,graze:1}]);
 P('samerica',
  ['Capybara','🐹',1,1.6,{herd:[3,6],real:1,L:.95,W:.45,Hb:.5,leg:.3,legW:.07,neck:.15,neckW:.25,neckAng:1.2,headL:.42,headW:.26,headH:.3,muzzle:1.3,col:'#8a6040',back:'#6e4a2e',ears:'round',tail:'short',graze:1,hp:.5}],
  ['Toucan','🦜',1,1.5,{herd:[2,3],plan:'bird',s:.5,body:'#111216',wing:'#111216',head:'#111216',beak:'#f29a1a',beakL:1.9,leg:.14,neck:.05,fly:1,tailL:.5,tailCol:'#111216',legCol:'#3a6ad8',sz:1.6}],
  ['Giant Anteater','🐾',2,1.6,{herd:[1,1],real:1,L:1.5,W:.45,Hb:.65,leg:.55,legW:.09,neck:.3,neckW:.2,neckAng:1.25,headL:.65,headW:.14,headH:.14,muzzle:.5,hp:.75,col:'#5a4a3a',back:'#3a2e24',belly:'#8a7a62',ears:'round',tail:'bushy',tl:.7,tailCol:'#3a2e24',paws:1}],
  ['Tapir','🐗',2,1.4,{herd:[1,2],real:1,L:1.8,W:.7,Hb:.85,leg:.55,legW:.12,neck:.3,neckW:.35,neckAng:1.25,headL:.55,headW:.3,headH:.35,hp:.5,col:'#2a2a2c',back:'#1e1e20',belly:'#3a3a3c',ears:'round',tail:'short',hoof:'#1a1a1a',graze:1}],
  ['Piranha','🐟',1,2.2,{swim:1,herd:[5,8],sz:2,plan:'fish',s:.4,tall:.6,wide:.16,col:'#7a8a8a',belly:'#e04a2a',fin:'#6a7a7a'}]);
 P('asia',
  ['Snow Leopard','🐆',3,2,{hunts:['Peacock'],herd:[1,1],real:1,headType:'cat',lean:1,L:1.4,W:.45,Hb:.55,leg:.55,legW:.08,neck:.3,neckW:.16,neckAng:1,headL:.34,headW:.3,headH:.27,col:'#d8d6d0',back:'#bcbab4',belly:'#f2f2ee',tex:'rosette',col2:'#3a3a3a',snout:'#ecebe6',nose:'#8a6a6a',cheeks:1,ears:'round',tail:'long',tl:1.15,paws:1}],
  ['Komodo Dragon','🦎',2,1.3,{hunts:['Peacock'],plan:'lizard',s:1.6,col:'#6a6250',col2:'#4a4436',tex:'spots',belly:'#8a8270'}],
  ['Asian Elephant','🐘',1,1.5,{herd:[2,4],real:1,heavy:1,dome:1,skin:1,L:2.8,W:1.4,Hb:1.8,leg:1.2,legW:.28,neck:.25,neckW:.55,neckAng:1.25,headL:.95,headW:.85,headH:.9,col:'#6a6460',dust:'#8a6448',hoof:'#4e4a46',ears:'round',trunk:1,tusks:.6,tail:'tuft',tl:.9,eyeS:.7,noBelly:1}],
  ['Yak','🐂',1,1.4,{herd:[3,5],real:1,L:2.4,W:1,Hb:1.2,leg:.6,legW:.13,neck:.3,neckW:.5,neckAng:1.3,headL:.55,headW:.45,headH:.45,col:'#2a2420',shag:'#1e1a16',hump:1,horns:'buffalo',ears:'round',tail:'tuft',graze:1,noBelly:1}]);
 P('namerica',
  ['Moose','🫎',2,1.6,{herd:[1,2],real:1,L:2.4,W:.8,Hb:1.1,leg:1.25,legW:.1,neck:.5,neckW:.25,neckAng:.85,headL:.75,headW:.3,headH:.38,muzzle:1.4,col:'#3e2e22',back:'#2e2218',belly:'#5a4a3a',antlers:1,ears:'long',tail:'short',hump:1,graze:1}],
  ['Mountain Lion','🐆',2,2.2,{hunts:['Deer','Raccoon'],herd:[1,1],real:1,headType:'cat',lean:1,L:1.6,W:.5,Hb:.6,leg:.6,legW:.08,neck:.3,neckW:.18,neckAng:1,headL:.36,headW:.32,headH:.28,col:'#b08a5a',back:'#966f42',belly:'#efe2c8',snout:'#efe2c8',nose:'#c08a7a',cheeks:1,ears:'round',tail:'long',tl:1,paws:1}],
  ['American Alligator','🐊',2,1,{hunts:['Deer'],nearWater:1,amph:1,plan:'lizard',s:2,col:'#2e3428',col2:'#1e2218',tex:'spots',belly:'#b8b49a',croc:1}],
  ['Coyote','🐺',1,2.2,{hunts:['Raccoon','Skunk'],herd:[1,3],real:1,L:1.1,W:.36,Hb:.42,leg:.6,legW:.05,neck:.3,neckW:.14,neckAng:.95,headL:.36,headW:.22,headH:.2,col:'#a8885a',back:'#7a6448',belly:'#e8dcc8',snout:'#d8c8a8',ears:'pointy',earS:1.2,tail:'bushy',tl:.5,tip:'#2a2a28',paws:1}],
  ['Pronghorn','🦌',1,2.9,{herd:[3,6],real:1,headType:'horse',lean:1,L:1.3,W:.4,Hb:.55,leg:.8,legW:.04,neck:.45,neckW:.1,neckAng:.6,headL:.32,headW:.15,headH:.17,col:'#c8945a',back:'#a8743a',belly:'#f6f1e8',rumpWhite:1,horns:'gazelle',ears:'pointy',hoof:'#1e1712',tail:'short',graze:1}]);
 P('australia',
  ['Platypus','🦆',3,1,{herd:[1,1],nearWater:1,amph:1,real:1,L:.5,W:.26,Hb:.2,leg:.1,legW:.04,neck:.05,neckW:.12,neckAng:1.3,headL:.28,headW:.15,headH:.1,muzzle:1.3,hp:.3,col:'#6a4a32',snout:'#2a2a2a',nose:'#2a2a2a',ears:'none',tail:'flat',paws:1,sz:1.6}],
  ['Wombat','🐻',1,1.2,{herd:[1,2],real:1,L:.9,W:.5,Hb:.45,leg:.2,legW:.08,neck:.1,neckW:.25,neckAng:1.25,headL:.35,headW:.3,headH:.28,col:'#7a6a5a',back:'#5e5044',ears:'round',tail:'short',paws:1}],
  ['Emu','🪶',1,2.6,{herd:[2,4],plan:'bird',s:1.15,body:'#4a3e32',wing:'#4a3e32',head:'#3a4a6a',beak:'#2a2a2a',leg:1.05,neck:.95,neckAng:.12,legCol:'#5a5048',beakL:.4,tailCol:'#4a3e32'}],
  ['Tasmanian Devil','🐾',2,1.8,{herd:[1,2],real:1,L:.65,W:.32,Hb:.32,leg:.2,legW:.05,neck:.1,neckW:.16,neckAng:1.15,headL:.3,headW:.26,headH:.24,col:'#1e1a18',back:'#141210',belly:'#2a2624',snout:'#3a2a28',nose:'#e8a8a0',ears:'round',earCol:'#e8a8a0',tail:'short',paws:1,sz:1.4}],
  ['Echidna','🦔',2,.7,{plan:'hedgehog',col:'#3a2e24',col2:'#e8dcb8',tex:'spots',s:.55,sz:1.6}],
  ['Dingo','🐕',1,2.2,{hunts:['Kangaroo'],herd:[2,3],real:1,L:1.1,W:.36,Hb:.45,leg:.6,legW:.055,neck:.3,neckW:.15,neckAng:.95,headL:.36,headW:.22,headH:.21,col:'#c8945a',back:'#a8743a',belly:'#f2e6d2',snout:'#f2e6d2',ears:'pointy',earS:1.2,tail:'bushy',tl:.45,tip:'#f2e6d2',paws:1}]);
 P('poles',
  ['Reindeer','🦌',1,2,{herd:[4,6],real:1,L:1.6,W:.55,Hb:.7,leg:.9,legW:.07,neck:.5,neckW:.16,neckAng:.5,headL:.42,headW:.2,headH:.24,col:'#7a6a5a',back:'#5e5044',belly:'#d8d0c0',mane:'#e8e2d8',antlers:1,ears:'long',tail:'short',tailCol:'#f2ece2',graze:1}],
  ['Musk Ox','🐂',2,1.4,{herd:[3,5],real:1,L:2.2,W:1,Hb:1.1,leg:.55,legW:.13,neck:.3,neckW:.5,neckAng:1.3,headL:.55,headW:.45,headH:.45,col:'#2a2018',shag:'#3a2a1e',hump:1,horns:'buffalo',ears:'round',tail:'short',graze:1,noBelly:1}],
  ['Arctic Hare','🐇',1,2.6,{herd:[1,3],plan:'hopper',col:'#f4f4f2',belly:'#ffffff',s:.5}]);
 P('europe',
  ['Lynx','🐈',2,2,{hunts:['Deer'],herd:[1,1],real:1,headType:'cat',lean:1,L:1.1,W:.38,Hb:.48,leg:.55,legW:.07,neck:.25,neckW:.15,neckAng:1,headL:.3,headW:.28,headH:.25,col:'#b8945e',back:'#9a7848',belly:'#efe4d0',tex:'dots',dotF:8,dotR:.28,col2:'#4a3826',snout:'#efe4d0',cheeks:1,ears:'pointy',earCol:'#2a2018',tail:'short',paws:1}],
  ['Brown Bear','🐻',2,1.6,{hunts:['Deer'],herd:[1,2],real:1,L:2.1,W:.95,Hb:1,leg:.7,legW:.17,neck:.45,neckW:.32,neckAng:1.05,headL:.5,headW:.4,headH:.4,col:'#5a3e26',back:'#4a321e',snout:'#7a5a3e',hump:1,ears:'round',tail:'short',paws:1,noBelly:1}],
  ['Red Deer','🦌',1,2,{herd:[3,6],real:1,headType:'horse',L:1.8,W:.55,Hb:.75,leg:1.05,legW:.065,neck:.65,neckW:.15,neckAng:.4,headL:.45,headW:.2,headH:.24,col:'#8a5a32',back:'#6e4626',belly:'#d8c8a8',mane:'#5a3a22',antlers:1,ears:'long',tail:'short',tailCol:'#e8dcc8',graze:1}],
  ['Golden Eagle','🦅',2,1.4,{plan:'bird',s:.8,body:'#5a3e24',wing:'#4a321c',head:'#b88a4a',beak:'#e8b830',leg:.22,neck:.1,fly:1,tailCol:'#4a321c',legCol:'#e8b830'}]);
 P('ocean',
  ['Orca','🐋',3,2.6,{swim:1,jump:1,herd:[2,4],hunts:FISHES,plan:'fish',s:5,tall:.24,wide:.14,col:'#121418',belly:'#f4f4f4',sharpBelly:1,flukes:1,dorsalS:.26,fin2:1.9,fin:'#121418'}],
  ['Humpback Whale','🐋',2,1.2,{swim:1,herd:[1,2],plan:'fish',s:9,tall:.24,wide:.16,col:'#3a4048',belly:'#d8dce0',flukes:1,dorsalS:.06,fin2:.6,fin:'#3a4048'}],
  ['Blue Whale','🐋',3,1,{swim:1,herd:[1,1],plan:'fish',s:14,tall:.18,wide:.13,col:'#5a6a80',belly:'#a8b4c4',flukes:1,dorsalS:.04,fin2:.5,fin:'#4a5a70'}],
  ['Hammerhead Shark','🦈',2,2,{swim:1,herd:[2,4],hunts:FISHES,plan:'fish',s:3.5,tall:.2,wide:.12,col:'#8a8e86',belly:'#eef0ea',dorsalS:.16,fin2:1.5,fin:'#7a7e76'}],
  ['Sea Otter','🦦',1,1.4,{herd:[2,4],amph:1,plan:'seal',col:'#4a3a2e',col2:'#6a5a4a',s:.9}]);}
if(typeof moreAnimals==='function')moreAnimals(CONT); // js/more.js adds lots more animals
const SP={};
ENV.carnivore=ENV.dino;
CONT.forEach(c=>c.animals.forEach((a,i)=>{SP[c.id+':'+i]={k:c.id+':'+i,n:a[0],e:a[1],r:a[2],s:a[3],def:a[4],cont:c.id,hab:a[4].home||c.hab}}));
const SP_N=Object.keys(SP).length; // how many kinds of animal the game knows this time (before your own made-up ones are added)
const VALUE=[0,20,60,150],RAR=['','Common','Rare','Super rare'],CAP={paddock:9999,dome:9999},PEN_SIZE=6;
let CAGES=6,PENS=2;
// the hay lorry from the shop has 16 spaces and no bars; every worker truck adds 4 more
function updateCaps(){CAGES=(S.shop.hayTruck?16:6)+4*(S.shop.helpers||0);PENS=S.shop.hayTruck?0:2}

/* ---- save game ---- */
function fresh(){return{coins:150,holding:[],cages:[],dex:{},uid:1,aid:4,areas:[
  {id:1,type:'dome',hab:'savanna',animals:[]},
  {id:2,type:'dome',hab:'rainforest',animals:[]},
  {id:3,type:'dome',hab:'polar',animals:[]}]}}
// every player on this device has their own zoo (see js/cloud.js). The first player keeps the original saved game.
const SAVE_KEY=(()=>{try{const p=JSON.parse(localStorage.getItem('safariZooPlayers')||'null');if(p&&p.cur&&p.cur!=='main')return'safariZoo1_'+p.cur}catch(e){}return'safariZoo1'})();
// a saved zoo that cannot be read is kept to one side, never thrown away
function load(){let t=null;try{t=localStorage.getItem(SAVE_KEY);return t?JSON.parse(t):null}catch(e){try{if(t&&!localStorage.getItem(SAVE_KEY+'.broken'))localStorage.setItem(SAVE_KEY+'.broken',t)}catch(e2){}return null}}
let saveNamesT=0;
function save(){if(NOSAVE)return;try{S.at=Date.now();S.spn=SP_N;if(S.at-saveNamesT>20000){saveNamesT=S.at;S.kn=keyNames()}localStorage.setItem(SAVE_KEY,JSON.stringify(S));if(typeof CLOUD!=='undefined')CLOUD.changed()}catch(e){}}
// saved games remember animals by their place in the list. They also remember the names, so a save still works if the lists ever change.
function keyNames(){const m={},t=JSON.stringify(S,(k,v)=>k==='kn'?undefined:v).match(/"[a-z]+:\d+"/g)||[];for(const q of t){const k=q.slice(1,-1);if(SP[k]&&SP[k].cont!=='mix')m[k]=SP[k].n}return m}
function fixKeys(o){if(!o||!o.kn)return o;const re={};
  for(const k in o.kn){if(SP[k]&&SP[k].n===o.kn[k])continue;const c=k.split(':')[0],nk=Object.keys(SP).find(x=>SP[x].cont===c&&SP[x].n===o.kn[k]);if(nk)re[k]=nk}
  if(!Object.keys(re).length)return o;delete o.kn;return JSON.parse(JSON.stringify(o).replace(/"([a-z]+:\d+)"/g,(m,k)=>re[k]?'"'+re[k]+'"':m))}
let S=fixKeys(load())||fresh();
// SAFETY: if the game knows fewer animals than when this zoo was last saved, part of the game did not load.
// Then nothing is saved this time, so a half-loaded game can never harm the zoo.
let NOSAVE=!!(S.spn&&SP_N<S.spn);
if(NOSAVE)setTimeout(()=>{try{toast('⚠️ Part of the game did not load, so nothing will be saved this time. Your zoo is safe. Please reload the page.',20000)}catch(e){}},2500);
S.cages=S.cages||[];S.deadly=S.deadly||[]; // deadly: meat-eaters you have locked up in the Deadly Zone
// 🧬 animals you make in the DNA Lab by mixing two animals' DNA
function mixDef(da,db){
  const d=Object.assign({},da),same=(da.plan||'quad')===(db.plan||'quad');
  for(const k of['herd','hunts','chase','home','mate','female','male','bornOnly'])delete d[k];
  if(same)for(const k of['L','W','Hb','leg','legW','neck','neckW','headL','headW','headH','s','hip','arm','tl','sz'])if(typeof da[k]==='number'&&typeof db[k]==='number')d[k]=(da[k]+db[k])/2;
  // the second animal gives its colours and patterns
  const c=db.col||db.body;if(c){d.col=c;if(d.body)d.body=c}for(const k of['col2','tex','belly','freq','thin','mane','tuftCol'])if(db[k]!=null)d[k]=db[k];else if(k!=='mane'&&k!=='tuftCol')delete d[k];
  if((da.plan||'quad')==='bird'){d.wing=db.col2||db.wing||c;d.head=c}
  if(same)for(const k of['horn','horns','tusks','trunk','lionMane','ossicones','plates','tri','sail','armor','club','crestTube','spikes','raptor','dcrest','shark','shell'])if(db[k]&&!d[k])d[k]=db[k];
  if(db.fly||db.soar||db.fairy){d.fly=1;d.soar=1;d.fairy=1}if(db.sparkle||db.glam)d.sparkle=1;if(db.jiggle)d.jiggle=1;
  if(da.swim!==db.swim){delete d.swim;d.amph=1}
  return d;
}
function mixName(a,b){const x=a.n.replace(/\s*\(.*\)/,'').split(' ').pop(),y=b.n.replace(/\s*\(.*\)/,'').split(' ').pop();return x.slice(0,Math.ceil(x.length/2))+y.slice(Math.floor(y.length/2)).toLowerCase()}
// 🧬 mix lots of animals at once: the more tubes of one animal you pour in, the more the new animal is like it
function mixRecipe(parts){const c={},o=[];for(const k of parts){if(!SP[k])continue;if(!c[k]){c[k]=0;o.push(k)}c[k]++}return o.sort((x,y)=>c[y]-c[x]).map(k=>({k,n:c[k]}))}
function recipeText(rec){return rec.map(r=>r.n+' '+SP[r.k].n).join(' + ')}
function blendHex(a,b,t){const p=h=>{h=String(h).replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))},A=p(a),B=p(b);
  if(A.concat(B).some(isNaN))return t>=.5?b:a;return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
const MIX_SIZE=['L','W','Hb','leg','legW','neck','neckW','headL','headW','headH','s','hip','arm','tl','sz'],MIX_BITS=['horn','horns','tusks','trunk','lionMane','ossicones','plates','tri','sail','armor','club','crestTube','spikes','raptor','dcrest','shark','shell'];
function mixDefMany(rec){
  const R=rec.map(r=>({d:SP[r.k].def,n:r.n})),b=R[0].d,plan=b.plan||'quad';
  if(R.length===2&&R[0].n===R[1].n)return mixDef(b,R[1].d);
  const d=mixDef(b,R[1].d); // body shape from the animal with the most tubes, colours from the next one
  const same=R.filter(r=>(r.d.plan||'quad')===plan);
  for(const k of MIX_SIZE)if(typeof b[k]==='number'){let s=0,w=0;for(const r of same)if(typeof r.d[k]==='number'){s+=r.d[k]*r.n;w+=r.n}d[k]=s/w}
  const c1=b.col||b.body,c2=R[1].d.col||R[1].d.body;
  if(c1&&c2){const c=blendHex(c1,c2,Math.pow(Math.min(1,R[1].n/R[0].n),1.6));d.col=c;if(d.body)d.body=c;if(plan==='bird')d.head=c}
  const pat=R.slice(1).find(r=>r.d.tex)||(R[0].n>R[1].n&&b.tex?R[0]:null);
  if(pat)for(const k of['tex','col2','freq','thin','giraF','lineCol'])if(pat.d[k]!=null)d[k]=pat.d[k];
  if(pat&&pat!==R[0]&&pat.n<R[0].n&&d.col&&pat.d.col2){const q=pat.n/R[0].n;d.col2=blendHex(d.col,pat.d.col2,.3+.7*q);d.thin=1-(1-(pat.d.thin||0))*q} // fewer tubes, thinner and fainter pattern
  // every other animal in the mix adds its horns, wings and other bits too
  for(const r of R.slice(2)){const o=r.d;
    if((o.plan||'quad')===plan)for(const k of MIX_BITS)if(o[k]&&!d[k])d[k]=o[k];
    if(o.fly||o.soar||o.fairy){d.fly=1;d.soar=1;d.fairy=1}if(o.sparkle||o.glam)d.sparkle=1;if(o.jiggle)d.jiggle=1;
    if(!!o.swim!==!!d.swim||o.amph){delete d.swim;d.amph=1}if(o.mane&&!d.mane)d.mane=o.mane}
  return d;
}
function mixNameMany(rec){
  if(rec.length===2)return mixName(SP[rec[0].k],SP[rec[1].k]);
  const w=rec.slice(0,4).map(r=>SP[r.k].n.replace(/\s*\(.*\)/,'').split(' ').pop()),L=w.length;
  return w.map((x,i)=>i===0?x.slice(0,Math.ceil(x.length/2)):i===L-1?x.slice(Math.floor(x.length/2)).toLowerCase():x.slice(Math.floor(x.length/3),Math.ceil(x.length*2/3)).toLowerCase()).join('')
}
function addMix(m,i){const k='mix:'+i;
  if(m.parts){const rec=mixRecipe(m.parts);if(rec.length<2)return;let s=0,t=0;for(const r of rec){s+=SP[r.k].s*r.n;t+=r.n}
    SP[k]={k,n:m.n,e:'🧬',r:3,s:s/t,def:mixDefMany(rec),cont:'mix',hab:'dream',recipe:recipeText(rec)};return}
  const a=SP[m.a],b=SP[m.b];if(!a||!b)return;SP[k]={k,n:m.n,e:'🧬',r:3,s:(a.s+b.s)/2,def:mixDef(a.def,b.def),cont:'mix',hab:'dream'}} // made-up animals all live in the Mummy Dream Dome
S.shop=S.shop||{shuttles:0,workers:0,paint:null};
if(!S.gift50){S.gift50=1;S.shop.helpers=Math.min(16,(S.shop.helpers||0)+2);S.shop.crew=(S.shop.crew||0)+50}
updateCaps();
S.mixes=S.mixes||[];S.mixes.forEach(addMix);S.dna=S.dna||{};
// An animal whose kind the game does not know right now is put safely to one side (S.limbo). It is never thrown away,
// and it comes straight back the next time the game knows its kind.
{const limbo=S.limbo=S.limbo||[],dl=S.dexLimbo=S.dexLimbo||{};
 for(const an of limbo.splice(0))(SP[an.k]?S.holding:limbo).push(an);
 for(const k in dl)if(SP[k]){S.dex[k]=Math.max(S.dex[k]||0,dl[k]);delete dl[k]}
 const keep=l=>(l||[]).filter(an=>SP[an.k]?true:(limbo.push(an),false));
 S.holding=keep(S.holding);S.cages=keep(S.cages);S.deadly=keep(S.deadly);S.areas.forEach(a=>{a.animals=keep(a.animals);if(a.barn)a.barn=keep(a.barn)});
 for(const k in S.dex)if(!SP[k]){dl[k]=S.dex[k];delete S.dex[k]}}
/* ---------- a spare copy of your zoo ---------- */
function zooCount(s){return s?[s.holding||[],...(s.areas||[]).flatMap(a=>[a.animals||[],a.barn||[]]),s.deadly||[],s.park||[],s.cages||[],s.limbo||[]].reduce((n,l)=>n+l.length,0):0}
const SPARE=SAVE_KEY+'.spare';
function spareInfo(){try{const m=JSON.parse(localStorage.getItem(SPARE+'.info')||'null');return m&&localStorage.getItem(SPARE)?m:null}catch(e){return null}}
// once a day, when the zoo has loaded properly, a spare copy is kept. A spare is never replaced by a much smaller zoo.
function spareKeep(){try{if(NOSAVE)return;const raw=localStorage.getItem(SAVE_KEY);if(!raw)return;const n=zooCount(S),old=spareInfo();if(!n)return;
  if(old&&Date.now()-old.t<20*3600e3)return;if(old&&old.n>5&&n<old.n*.5)return;
  localStorage.setItem(SPARE,raw);localStorage.setItem(SPARE+'.info',JSON.stringify({t:Date.now(),n,coins:S.coins}))}catch(e){}}
// bring the spare copy back: the zoo as it is now is kept as well, in case it is wanted after all
function spareRestore(){try{const raw=localStorage.getItem(SPARE);if(!raw)return false;JSON.parse(raw);try{localStorage.setItem(SAVE_KEY+'.before',localStorage.getItem(SAVE_KEY)||'')}catch(e){}
  NOSAVE=true;localStorage.setItem(SAVE_KEY,raw);location.reload();return true}catch(e){return false}}
spareKeep();
S.areas.forEach(a=>a.type='dome');
if(!S.barnOut){S.barnOut=1;S.areas.forEach(a=>{if((a.barn||[]).length){a.animals.push(...a.barn);a.barn=[]}})} // animals waiting in the animal houses go into their domes // every area is a big glass dome now
S.areas.forEach(a=>a.eggs=a.eggs||[]);
// reptiles, birds, frogs and dinosaurs lay eggs; mammals have babies
function laysEggs(sp){const p=sp.def.plan||'quad';return['bird','lizard','snake','frog','theropod','fish'].includes(p)||!!sp.def.scaly||sp.hab==='dino'}
const GROW=8*60*1000; // babies take 8 minutes to grow up
function happy(an,area){return SP[an.k].hab===area.hab}

let toastT;
function toast(m,ms=2800){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms)}
// catching both Mummy Dreams wins the giant prize
function checkDream(){
  if(S.dreamBonus||!DREAM.every(owns))return;
  S.dreamBonus=1;S.coins+=DREAM_PRIZE;S.freeDomes=(S.freeDomes||0)+60;save();coins();
  toast('💖💙 YOU CAUGHT BOTH MUMMY DREAMS! You win 2,000,000 coins (1 million for each!), 60 free domes, a giant Mummy Dream Dome where they can have babies, and 6 million visitors are coming to your zoo!',12000);
  bigAlert('💖💙','£2,000,000!','You caught both Mummy Dreams!<br>+ 60 free domes · the Mummy Dream Dome · 6 million visitors')}
// a big alert in the middle of the screen with confetti
function bigAlert(em,big,sm,ms=12000){const pz=$('#prize');if(!pz)return;pz.querySelector('.em').textContent=em;pz.querySelector('.big').textContent=big;pz.querySelector('.sm').innerHTML=sm;
  pz.hidden=false;clearTimeout(pz.t);pz.t=setTimeout(()=>pz.hidden=true,ms)}
function hist(an,txt){if(!an)return;(an.h=an.h||[]).push([Date.now(),txt]);if(an.h.length>6)an.h.shift()}
function pickPanel(title,info,items,onPick){
  let el=document.getElementById('pickPanel');
  if(!el){el=document.createElement('div');el.id='pickPanel';el.style.cssText='position:fixed;inset:0;z-index:56;display:grid;place-items:center;background:rgba(20,20,30,.55)';
    el.innerHTML='<div style="background:#fdf3dc;color:#222;border-radius:22px;padding:18px 20px;width:min(520px,92vw);max-height:86vh;overflow:auto;text-align:center"><h2 class="t" style="margin:4px 0"></h2><p class="i"></p><div class="l" style="display:flex;flex-direction:column;gap:8px;margin:12px 0"></div><button class="act blue c">Close</button></div>';
    document.body.appendChild(el);el.querySelector('.c').onclick=()=>el.style.display='none'}
  el.querySelector('.t').textContent=title;el.querySelector('.i').textContent=info;const l=el.querySelector('.l');l.innerHTML='';
  for(const it of items){const b=document.createElement('button');b.style.cssText='display:flex;justify-content:space-between;align-items:center;border:3px solid #b8741a;background:#fff;border-radius:14px;padding:10px 14px;font-weight:800;font-size:17px;cursor:pointer';
    b.innerHTML='<span>'+it.label+'</span><small>'+(it.sub||'')+'</small>';b.onclick=()=>{el.style.display='none';onPick(it.val)};l.appendChild(b)}
  el.style.display='grid'}
function smallUsed(){return S.cages.filter(c=>c.pen==null).length}
function pensUsed(){return new Set(S.cages.filter(c=>c.pen!=null).map(c=>c.pen)).size}
function coins(){document.querySelectorAll('.coinTxt').forEach(e=>e.textContent='🪙 '+S.coins);const c=$('#cagesTxt');if(c)c.textContent='🧺 '+smallUsed()+'/'+CAGES+' cages · '+pensUsed()+'/'+PENS+' pens'}
