// The animal encyclopedia. Each file in js/enc/ calls ENC('<region>', `…lines…`) with one animal per line:
//   Name | Scientific name | group | diet | status | size | where it lives | fun fact | look
// "look" is empty for animals the game already had; for new animals it is: emoji,body type,rarity,size,colour,colour2[,colour3][,extras]
// Lines that start with ! mark an older animal that is a double of another one, or that does not really live in that region.
// IMPORTANT: only ever add new lines at the END of a file. Saved games remember animals by their place in the list.
const ENC_DATA={};
function ENC(region,text){ENC_DATA[region]=text}
const ENC_GROUP={mammal:['🐾','Mammal'],bird:['🪶','Bird'],reptile:['🦎','Reptile'],amphibian:['🐸','Amphibian'],fish:['🐟','Fish'],invertebrate:['🐞','Minibeast'],dinosaur:['🦖','Dinosaur'],pterosaur:['🦅','Flying reptile'],
  'prehistoric reptile':['🦎','Ancient reptile'],'prehistoric mammal':['🦣','Ancient mammal'],'prehistoric bird':['🪶','Ancient bird'],'prehistoric fish':['🐟','Ancient fish'],'prehistoric amphibian':['🐸','Ancient amphibian'],'prehistoric invertebrate':['🐚','Ancient minibeast']};
const ENC_DIET={plants:['🌿','Plant eater'],meat:['🥩','Meat eater'],both:['🍽️','Eats plants and animals'],insects:['🐜','Insect eater'],fish:['🐟','Fish eater'],carrion:['🦴','Scavenger'],plankton:['💧','Plankton eater'],nectar:['🌸','Nectar drinker']};
const ENC_STATUS={LC:['Doing fine','#3a9a4a',0],NT:['Nearly in trouble','#8ab82e',1],VU:['Vulnerable','#e0b020',2],EN:['Endangered','#e8842a',3],CR:['Critically endangered','#d8402a',4],EW:['Only lives in zoos now','#7a4ab8',5],
  EX:['Extinct','#555555',0],DD:['Scientists are not sure','#8a8a8a',0],NE:['Not checked yet','#8a8a8a',0],PRE:['Prehistoric','#7a6a4a',0]};
