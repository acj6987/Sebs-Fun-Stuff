// Makes the folder that Firebase Hosting uploads (.hosting).
// It is the game from safari-zoo/, without the files that are only for the Claude artifact or for set-up,
// and with the online zoo switched on (the game then talks to /api on the same web address).
// "firebase deploy" runs this by itself; you can also run:  node tools/build-hosting.js
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'safari-zoo'), out = path.join(__dirname, '..', '.hosting');
const skip = new Set(['game.html', 'webapp']);
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true, filter: p => {
  const rel = path.relative(src, p);
  return !rel || !(skip.has(rel.split(path.sep)[0]) || path.basename(p).startsWith('.'));
} });
fs.writeFileSync(path.join(out, 'cloud-config.js'), "// made by tools/build-hosting.js\nwindow.SAFARI_CLOUD={api:'/api'};\n");
console.log('Game copied to .hosting with the online zoo switched on.');
